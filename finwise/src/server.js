require('dotenv').config();
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3000;
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const db = new Database(path.join(dataDir, 'finwise.sqlite'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL, phone TEXT DEFAULT '', occupation TEXT DEFAULT 'Other',
 income_range TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS transactions (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 type TEXT NOT NULL CHECK(type IN ('income','expense')), amount REAL NOT NULL CHECK(amount > 0),
 category TEXT NOT NULL, description TEXT DEFAULT '', date TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS budgets (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 month TEXT NOT NULL, category TEXT NOT NULL, amount REAL NOT NULL CHECK(amount > 0),
 UNIQUE(user_id, month, category)
);
CREATE TABLE IF NOT EXISTS goals (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 name TEXT NOT NULL, target REAL NOT NULL CHECK(target > 0), saved REAL NOT NULL DEFAULT 0,
 target_date TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS chat_messages (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 role TEXT NOT NULL CHECK(role IN ('user','assistant')), content TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  store: new SQLiteStore({ db: 'sessions.sqlite', dir: dataDir }),
  secret: process.env.SESSION_SECRET || 'dev-only-change-this-session-secret',
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 24 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, '..', 'public')));
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });
const requireAuth = (req, res, next) => req.session.user ? next() : res.status(401).json({ error: 'Please log in to continue.' });
const clean = (v, max=120) => String(v ?? '').trim().slice(0, max);
const num = v => Number(v);
const validDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v));
const userSafe = u => ({ id:u.id, name:u.name, email:u.email, phone:u.phone, occupation:u.occupation, incomeRange:u.income_range });

app.get('/api/health', (req,res)=>res.json({ ok:true, app:'FinWise' }));
app.post('/api/auth/register', authLimiter, async (req,res)=>{
  const name=clean(req.body.name,80), email=clean(req.body.email,160).toLowerCase(), password=String(req.body.password||'');
  const phone=clean(req.body.phone,30), occupation=clean(req.body.occupation,60), income=clean(req.body.incomeRange,60);
  if(name.length<2 || !/^\S+@\S+\.\S+$/.test(email) || password.length<8) return res.status(400).json({error:'Enter a name, valid email and password with at least 8 characters.'});
  try {
    const hash=await bcrypt.hash(password,12);
    const result=db.prepare('INSERT INTO users(name,email,password_hash,phone,occupation,income_range) VALUES(?,?,?,?,?,?)').run(name,email,hash,phone,occupation,income);
    req.session.user={id:Number(result.lastInsertRowid)};
    const u=db.prepare('SELECT * FROM users WHERE id=?').get(req.session.user.id);
    res.status(201).json({user:userSafe(u)});
  } catch(e) { res.status(409).json({error:'An account with this email may already exist.'}); }
});
app.post('/api/auth/login', authLimiter, async (req,res)=>{
  const email=clean(req.body.email,160).toLowerCase(), password=String(req.body.password||'');
  const u=db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if(!u || !(await bcrypt.compare(password,u.password_hash))) return res.status(401).json({error:'Email or password is incorrect.'});
  req.session.user={id:u.id}; res.json({user:userSafe(u)});
});
app.post('/api/auth/logout',(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get('/api/me',requireAuth,(req,res)=>{const u=db.prepare('SELECT * FROM users WHERE id=?').get(req.session.user.id); if(!u)return res.status(401).json({error:'Session expired'});res.json({user:userSafe(u)});});
app.patch('/api/me',requireAuth,(req,res)=>{
 const name=clean(req.body.name,80), phone=clean(req.body.phone,30), occupation=clean(req.body.occupation,60);
 if(name.length<2)return res.status(400).json({error:'Name is required.'});
 db.prepare('UPDATE users SET name=?,phone=?,occupation=? WHERE id=?').run(name,phone,occupation,req.session.user.id);
 res.json({user:userSafe(db.prepare('SELECT * FROM users WHERE id=?').get(req.session.user.id))});
});

app.get('/api/dashboard',requireAuth,(req,res)=>{
 const uid=req.session.user.id, month=clean(req.query.month,7)||new Date().toISOString().slice(0,7);
 const totals=db.prepare(`SELECT type, COALESCE(SUM(amount),0) total FROM transactions WHERE user_id=? AND substr(date,1,7)=? GROUP BY type`).all(uid,month);
 const income=totals.find(x=>x.type==='income')?.total||0, expenses=totals.find(x=>x.type==='expense')?.total||0;
 const allSaved=db.prepare('SELECT COALESCE(SUM(saved),0) n FROM goals WHERE user_id=?').get(uid).n;
 const category=db.prepare(`SELECT category, SUM(amount) amount FROM transactions WHERE user_id=? AND type='expense' AND substr(date,1,7)=? GROUP BY category ORDER BY amount DESC`).all(uid,month);
 const recent=db.prepare('SELECT * FROM transactions WHERE user_id=? ORDER BY date DESC,id DESC LIMIT 8').all(uid);
 const goals=db.prepare('SELECT * FROM goals WHERE user_id=? ORDER BY id DESC LIMIT 5').all(uid);
 const budgets=db.prepare(`SELECT b.category,b.amount limit_amount,COALESCE(SUM(t.amount),0) spent FROM budgets b LEFT JOIN transactions t ON t.user_id=b.user_id AND t.category=b.category AND t.type='expense' AND substr(t.date,1,7)=b.month WHERE b.user_id=? AND b.month=? GROUP BY b.id ORDER BY b.category`).all(uid,month);
 res.json({month,income,expenses,balance:income-expenses,savings:allSaved,category,recent,goals,budgets});
});
app.get('/api/transactions',requireAuth,(req,res)=>{
 const uid=req.session.user.id, month=clean(req.query.month,7), type=clean(req.query.type,10), search=clean(req.query.search,80);
 let sql='SELECT * FROM transactions WHERE user_id=?', args=[uid];
 if(month){sql+=' AND substr(date,1,7)=?';args.push(month)} if(['income','expense'].includes(type)){sql+=' AND type=?';args.push(type)}
 if(search){sql+=' AND (category LIKE ? OR description LIKE ?)';args.push('%'+search+'%','%'+search+'%')}
 sql+=' ORDER BY date DESC,id DESC LIMIT 250'; res.json({transactions:db.prepare(sql).all(...args)});
});
app.post('/api/transactions',requireAuth,(req,res)=>{
 const type=clean(req.body.type,10), amount=num(req.body.amount), category=clean(req.body.category,50), description=clean(req.body.description,180), date=clean(req.body.date,10);
 if(!['income','expense'].includes(type)||!Number.isFinite(amount)||amount<=0||!category||!validDate(date))return res.status(400).json({error:'Enter a valid type, amount, category and date.'});
 const r=db.prepare('INSERT INTO transactions(user_id,type,amount,category,description,date) VALUES(?,?,?,?,?,?)').run(req.session.user.id,type,amount,category,description,date);
 res.status(201).json({transaction:db.prepare('SELECT * FROM transactions WHERE id=? AND user_id=?').get(r.lastInsertRowid,req.session.user.id)});
});
app.put('/api/transactions/:id',requireAuth,(req,res)=>{
 const id=num(req.params.id), type=clean(req.body.type,10), amount=num(req.body.amount), category=clean(req.body.category,50), description=clean(req.body.description,180), date=clean(req.body.date,10);
 if(!['income','expense'].includes(type)||!Number.isFinite(amount)||amount<=0||!category||!validDate(date))return res.status(400).json({error:'Invalid transaction details.'});
 const r=db.prepare('UPDATE transactions SET type=?,amount=?,category=?,description=?,date=? WHERE id=? AND user_id=?').run(type,amount,category,description,date,id,req.session.user.id);
 if(!r.changes)return res.status(404).json({error:'Transaction not found.'});res.json({ok:true});
});
app.delete('/api/transactions/:id',requireAuth,(req,res)=>{const r=db.prepare('DELETE FROM transactions WHERE id=? AND user_id=?').run(num(req.params.id),req.session.user.id);if(!r.changes)return res.status(404).json({error:'Transaction not found.'});res.json({ok:true});});

app.get('/api/budgets',requireAuth,(req,res)=>{const month=clean(req.query.month,7)||new Date().toISOString().slice(0,7);res.json({budgets:db.prepare(`SELECT b.*,COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.user_id=b.user_id AND t.type='expense' AND t.category=b.category AND substr(t.date,1,7)=b.month),0) spent FROM budgets b WHERE b.user_id=? AND b.month=? ORDER BY b.category`).all(req.session.user.id,month)});});
app.post('/api/budgets',requireAuth,(req,res)=>{const month=clean(req.body.month,7),category=clean(req.body.category,50),amount=num(req.body.amount);if(!/^\d{4}-\d{2}$/.test(month)||!category||!Number.isFinite(amount)||amount<=0)return res.status(400).json({error:'Enter a valid month, category and limit.'});db.prepare('INSERT INTO budgets(user_id,month,category,amount) VALUES(?,?,?,?) ON CONFLICT(user_id,month,category) DO UPDATE SET amount=excluded.amount').run(req.session.user.id,month,category,amount);res.json({ok:true});});
app.delete('/api/budgets/:id',requireAuth,(req,res)=>{db.prepare('DELETE FROM budgets WHERE id=? AND user_id=?').run(num(req.params.id),req.session.user.id);res.json({ok:true});});

app.get('/api/goals',requireAuth,(req,res)=>res.json({goals:db.prepare('SELECT * FROM goals WHERE user_id=? ORDER BY id DESC').all(req.session.user.id)}));
app.post('/api/goals',requireAuth,(req,res)=>{const name=clean(req.body.name,80),target=num(req.body.target),saved=num(req.body.saved||0),date=clean(req.body.target_date,10);if(!name||!Number.isFinite(target)||target<=0||!Number.isFinite(saved)||saved<0||saved>target)return res.status(400).json({error:'Enter a valid goal and amounts.'});const r=db.prepare('INSERT INTO goals(user_id,name,target,saved,target_date) VALUES(?,?,?,?,?)').run(req.session.user.id,name,target,saved,validDate(date)?date:'');res.status(201).json({goal:db.prepare('SELECT * FROM goals WHERE id=?').get(r.lastInsertRowid)});});
app.patch('/api/goals/:id',requireAuth,(req,res)=>{const saved=num(req.body.saved),id=num(req.params.id);if(!Number.isFinite(saved)||saved<0)return res.status(400).json({error:'Enter a valid saved amount.'});const goal=db.prepare('SELECT * FROM goals WHERE id=? AND user_id=?').get(id,req.session.user.id);if(!goal)return res.status(404).json({error:'Goal not found.'});db.prepare('UPDATE goals SET saved=? WHERE id=? AND user_id=?').run(Math.min(saved,goal.target),id,req.session.user.id);res.json({ok:true});});
app.delete('/api/goals/:id',requireAuth,(req,res)=>{db.prepare('DELETE FROM goals WHERE id=? AND user_id=?').run(num(req.params.id),req.session.user.id);res.json({ok:true});});

const schemes=[
 {name:'Pradhan Mantri Jan-Dhan Yojana',tag:'Banking access',desc:'A national financial inclusion programme supporting access to basic banking services.',eligibility:'Individuals who do not have a bank account can enquire at a participating bank.',benefits:'Basic savings account and access to eligible scheme-linked benefits, subject to current rules.',url:'https://pmjdy.gov.in/'},
 {name:'Atal Pension Yojana',tag:'Retirement',desc:'A pension programme aimed primarily at workers in the unorganised sector.',eligibility:'Generally available to eligible Indian citizens aged 18–40; tax-payer restrictions apply under current rules.',benefits:'A government-administered pension with contribution and eligibility conditions.',url:'https://www.npscra.nsdl.co.in/scheme-details.php'},
 {name:'Sukanya Samriddhi Account',tag:'Savings',desc:'A small-savings scheme designed to support the future needs of a girl child.',eligibility:'Account may be opened by a guardian for an eligible girl child under the scheme rules.',benefits:'Government-notified interest and tax treatment, subject to current rules.',url:'https://www.indiapost.gov.in/'},
 {name:'Public Provident Fund',tag:'Long-term savings',desc:'A long-term government-backed small savings instrument.',eligibility:'Eligible resident individuals; account rules apply.',benefits:'Long-term savings with government-notified interest and tax treatment.',url:'https://www.indiapost.gov.in/'},
 {name:'PM Jeevan Jyoti Bima Yojana',tag:'Life insurance',desc:'A renewable group life insurance scheme offered through participating banks and insurers.',eligibility:'Generally for eligible bank account holders aged 18–50 at entry.',benefits:'Life cover subject to scheme terms, premium and exclusions.',url:'https://jansuraksha.gov.in/'},
 {name:'PM Suraksha Bima Yojana',tag:'Accident insurance',desc:'An affordable accident insurance scheme for eligible bank account holders.',eligibility:'Generally for eligible bank account holders aged 18–70.',benefits:'Accidental death and disability cover subject to scheme terms.',url:'https://jansuraksha.gov.in/'},
 {name:'National Pension System',tag:'Retirement',desc:'A regulated defined-contribution retirement savings framework.',eligibility:'Available to eligible Indian citizens and other permitted categories under NPS rules.',benefits:'Market-linked retirement savings with tax provisions subject to prevailing law.',url:'https://www.npscra.nsdl.co.in/'}
];
app.get('/api/schemes',(req,res)=>res.json({schemes}));
app.get('/api/reports.csv',requireAuth,(req,res)=>{const rows=db.prepare('SELECT date,type,category,description,amount FROM transactions WHERE user_id=? ORDER BY date DESC').all(req.session.user.id);const esc=x=>'"'+String(x??'').replace(/"/g,'""')+'"';const csv=['Date,Type,Category,Description,Amount (INR)',...rows.map(r=>[r.date,r.type,r.category,r.description,r.amount].map(esc).join(','))].join('\n');res.setHeader('Content-Type','text/csv');res.setHeader('Content-Disposition','attachment; filename="finwise-transactions.csv"');res.send(csv);});

app.get('/api/chat/history',requireAuth,(req,res)=>res.json({messages:db.prepare('SELECT role,content,created_at FROM chat_messages WHERE user_id=? ORDER BY id DESC LIMIT 30').all(req.session.user.id).reverse()}));
app.post('/api/chat',requireAuth,async(req,res)=>{
 const message=clean(req.body.message,1200);if(!message)return res.status(400).json({error:'Please enter a message.'});const uid=req.session.user.id;
 db.prepare('INSERT INTO chat_messages(user_id,role,content) VALUES(?,?,?)').run(uid,'user',message);
 let answer,mode='demo';
 if(process.env.OPENAI_API_KEY){try{
   const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY});
   const context=db.prepare(`SELECT type,category,SUM(amount) amount FROM transactions WHERE user_id=? AND substr(date,1,7)=? GROUP BY type,category`).all(uid,new Date().toISOString().slice(0,7));
   const history=db.prepare('SELECT role,content FROM chat_messages WHERE user_id=? ORDER BY id DESC LIMIT 12').all(uid).reverse();
   const completion=await client.chat.completions.create({model:process.env.OPENAI_MODEL||'gpt-4o-mini',messages:[{role:'system',content:'You are FinWise AI, a friendly financial literacy assistant for Indian users. Explain concepts simply, use INR, do not claim to be a licensed adviser, do not guarantee investment returns, and tell users to verify current government scheme rules through official sources. User monthly transaction summary: '+JSON.stringify(context)},...history]});
   answer=completion.choices[0]?.message?.content||'I could not generate a response. Please try again.';mode='ai';
 }catch(e){answer='I could not reach the AI service right now. Please try again later. You can still use the budget and learning tools.';}}
 else {answer=demoReply(message);}
 db.prepare('INSERT INTO chat_messages(user_id,role,content) VALUES(?,?,?)').run(uid,'assistant',answer);
 res.json({answer,mode});
});
function demoReply(message){const m=message.toLowerCase();if(m.includes('budget')||m.includes('save'))return 'A practical starting point is to list your take-home income, fixed expenses and variable spending. Set aside a realistic savings amount first, then divide the remainder into needs and wants. Track spending for a full month before making large changes. This is demo guidance; connect an AI API for personalised conversations.';if(m.includes('scheme')||m.includes('government'))return 'You can explore the Government Schemes section for official links to Jan-Dhan Yojana, APY, PMJJBY, PMSBY and other programmes. Eligibility and benefits can change, so confirm the latest rules on the linked government website before applying.';if(m.includes('expense')||m.includes('spend'))return 'Start by grouping your expenses into essentials, commitments and discretionary spending. Look at the largest categories first and compare them with your monthly budget. Add your transactions in FinWise to see a category-wise breakdown. This is a demo response.';if(m.includes('interest')||m.includes('compound'))return 'Compound interest means you earn returns on both your original amount and previously accumulated returns. For example, if interest remains invested, the base can grow over time. Actual rates and outcomes depend on the product and are not guaranteed.';return 'Hi! I’m FinWise AI in demo mode. I can help with budgeting, savings habits, banking basics and financial literacy. For personalised AI answers, add an OPENAI_API_KEY to your server environment. What would you like to understand?';}

const adminEmail=(process.env.ADMIN_EMAIL||'').toLowerCase();
app.get('/api/admin/stats',requireAuth,(req,res)=>{const u=db.prepare('SELECT email FROM users WHERE id=?').get(req.session.user.id);if(!adminEmail||u.email!==adminEmail)return res.status(403).json({error:'Admin access is not enabled for this account.'});res.json({users:db.prepare('SELECT COUNT(*) n FROM users').get().n,transactions:db.prepare('SELECT COUNT(*) n FROM transactions').get().n,volume:db.prepare('SELECT COALESCE(SUM(amount),0) n FROM transactions').get().n});});

app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'..','public','index.html')));
app.listen(PORT,()=>console.log(`FinWise running at http://localhost:${PORT}`));
