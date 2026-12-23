
/* ============================================================
   FINWISE — COMPLETE FRONTEND
   Smarter Money. Better Tomorrow.
   Premium dark SaaS design
   ============================================================ */

const $ = s => document.querySelector(s);
const app = $('#app');

let currentUser = null;
let currentPage = 'overview';
let dashboardData = null;
let chatOpen = false;
let currentMonth = new Date().toISOString().slice(0, 7);

/* ============================================================
   HELPERS
   ============================================================ */

const money = n => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0
}).format(Number(n || 0));

const today = () => new Date().toISOString().slice(0, 10);

const monthNow = () => new Date().toISOString().slice(0, 7);

const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#039;'
}[char]));

const initials = name => String(name || 'U')
  .trim()
  .split(/\s+/)
  .map(part => part[0])
  .join('')
  .slice(0, 2)
  .toUpperCase();

function toast(message, type = 'success') {
  const el = $('#toast');
  if (!el) return;

  el.textContent = message;
  el.className = `toast show ${type}`;

  clearTimeout(window.finwiseToastTimer);
  window.finwiseToastTimer = setTimeout(() => {
    el.className = 'toast';
  }, 3000);
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    }
  });

  const contentType = response.headers.get('content-type') || '';

  let data;

  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    throw new Error(
      typeof data === 'object'
        ? data.error || data.message || 'Something went wrong'
        : data || 'Something went wrong'
    );
  }

  return data;
}

function post(url, data) {
  return api(url, {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

function patch(url, data) {
  return api(url, {
    method: 'PATCH',
    body: JSON.stringify(data)
  });
}

function remove(url) {
  return api(url, { method: 'DELETE' });
}

function icon(name) {
  const icons = {
    home: '⌂',
    wallet: '◈',
    chart: '▥',
    target: '◎',
    receipt: '▤',
    settings: '⚙',
    book: '▧',
    shield: '◇',
    logout: '↗',
    plus: '+',
    arrow: '→',
    spark: '✦',
    menu: '☰',
    close: '×',
    bell: '♧',
    search: '⌕',
    trend: '↗',
    down: '↘',
    calendar: '▦',
    users: '♙',
    send: '➤'
  };

  return icons[name] || '•';
}

function formatDate(date) {
  if (!date) return '—';

  return new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

/* ============================================================
   FINWISE DESIGN SYSTEM
   ============================================================ */

(function addFinWiseStyles() {
  if ($('#finwise-complete-styles')) return;

  const style = document.createElement('style');
  style.id = 'finwise-complete-styles';

  style.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');

    :root {
      --navy: #0B1220;
      --blue: #2563EB;
      --green: #22C55E;
      --slate: #172033;
      --white: #FFFFFF;
      --muted: #94A3B8;
      --panel: #111c2f;
      --panel2: #14213a;
      --line: rgba(148,163,184,.15);
      --red: #ef4444;
      --text: #f8fafc;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      background: #080e19;
      color: var(--text);
      font-family: 'DM Sans', sans-serif;
    }

    button, input, select, textarea {
      font: inherit;
    }

    button {
      cursor: pointer;
    }

    a {
      color: inherit;
      text-decoration: none;
    }

    #app {
      min-height: 100vh;
    }

    .fw-landing {
      min-height: 100vh;
      overflow: hidden;
      background:
        radial-gradient(ellipse at 75% 10%, #18365a 0%, transparent 38%),
        #080e19;
    }

    .fw-container {
      width: min(1160px, calc(100% - 48px));
      margin: auto;
    }

    .fw-nav {
      height: 78px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--line);
      position: relative;
      z-index: 10;
      padding: 0 max(24px, calc((100vw - 1160px)/2));
      background: rgba(8,14,25,.75);
      backdrop-filter: blur(18px);
    }

    .fw-brand {
      display: flex;
      align-items: center;
      gap: 11px;
      font-family: Manrope, sans-serif;
      font-weight: 800;
      font-size: 21px;
    }

    .fw-brand-mark {
      width: 38px;
      height: 38px;
      border-radius: 12px;
      display: grid;
      place-items: center;
      background: linear-gradient(135deg,#2563eb,#22c55e);
      color: white;
      font-weight: 800;
      box-shadow: 0 6px 22px #2563eb44;
    }

    .fw-brand small {
      display: block;
      font-size: 10px;
      font-weight: 500;
      color: var(--muted);
      letter-spacing: .5px;
    }

    .fw-nav-links {
      display: flex;
      align-items: center;
      gap: 32px;
      color: #b6c2d4;
      font-size: 13px;
    }

    .fw-nav-links a:hover {
      color: var(--green);
    }

    .fw-nav-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .fw-btn {
      border: 0;
      padding: 12px 20px;
      border-radius: 9px;
      font-weight: 700;
      font-size: 13px;
      transition: .2s ease;
    }

    .fw-btn-primary {
      background: var(--blue);
      color: white;
      box-shadow: 0 8px 25px #2563eb35;
    }

    .fw-btn-primary:hover {
      background: #3978f7;
      transform: translateY(-2px);
    }

    .fw-btn-secondary {
      color: white;
      background: #172033;
      border: 1px solid #334155;
    }

    .fw-btn-secondary:hover {
      border-color: #64748b;
      background: #1d2b43;
    }

    .fw-btn-green {
      background: var(--green);
      color: #06210e;
    }

    .fw-hero {
      padding: 105px 0 90px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      align-items: center;
      gap: 65px;
    }

    .fw-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      border: 1px solid #2563eb55;
      background: #2563eb18;
      color: #7db1ff;
      padding: 8px 13px;
      border-radius: 30px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: .6px;
      text-transform: uppercase;
    }

    .fw-hero h1 {
      font-family: Manrope, sans-serif;
      font-size: clamp(42px,5.4vw,68px);
      line-height: 1.08;
      letter-spacing: -2.8px;
      margin: 25px 0 22px;
    }

    .fw-gradient {
      background: linear-gradient(100deg,#60a5fa,#22c55e);
      color: transparent;
      background-clip: text;
      -webkit-background-clip: text;
    }

    .fw-hero-copy {
      color: #a0aec0;
      font-size: 16px;
      line-height: 1.85;
      max-width: 490px;
    }

    .fw-hero-buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 13px;
      margin-top: 32px;
    }

    .fw-trust {
      margin-top: 27px;
      font-size: 12px;
      color: #8292a9;
    }

    .fw-preview {
      position: relative;
      padding: 22px;
      border-radius: 19px;
      background: linear-gradient(145deg,#1a2b45,#0d1728);
      border: 1px solid #64748b40;
      box-shadow: 0 35px 100px #0009;
      transform: perspective(1000px) rotateY(-5deg) rotateX(2deg);
    }

    .fw-preview-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
      color: #cbd5e1;
      font-size: 12px;
    }

    .fw-preview-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--green);
      display: inline-block;
      margin-right: 6px;
    }

    .fw-preview-card {
      background: #ffffff09;
      border: 1px solid #ffffff16;
      border-radius: 13px;
      padding: 19px;
      margin-bottom: 13px;
    }

    .fw-preview-label {
      color: #9baac0;
      font-size: 11px;
    }

    .fw-preview-value {
      font-family: Manrope;
      font-size: 28px;
      font-weight: 800;
      margin-top: 9px;
    }

    .fw-preview-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .fw-preview-grid .fw-preview-value {
      font-size: 20px;
    }

    .fw-chart {
      height: 105px;
      display: flex;
      align-items: end;
      gap: 10px;
      padding-top: 15px;
    }

    .fw-chart span {
      flex: 1;
      border-radius: 5px 5px 0 0;
      background: linear-gradient(180deg,#3b82f6,#22c55e);
      opacity: .85;
    }

    .fw-float {
      position: absolute;
      background: #17263d;
      border: 1px solid #64748b66;
      border-radius: 12px;
      padding: 14px 18px;
      box-shadow: 0 15px 35px #0007;
      font-size: 12px;
    }

    .fw-float-one {
      right: -35px;
      top: 80px;
    }

    .fw-float-two {
      left: -35px;
      bottom: 40px;
    }

    .fw-section {
      padding: 85px 0;
    }

    .fw-section-heading {
      text-align: center;
      max-width: 650px;
      margin: 0 auto 43px;
    }

    .fw-section-heading h2 {
      font-family: Manrope;
      font-size: 36px;
      letter-spacing: -1.2px;
      margin: 0 0 15px;
    }

    .fw-section-heading p {
      color: var(--muted);
      line-height: 1.8;
      font-size: 14px;
    }

    .fw-feature-grid {
      display: grid;
      grid-template-columns: repeat(3,1fr);
      gap: 17px;
    }

    .fw-feature {
      padding: 26px;
      border-radius: 15px;
      background: linear-gradient(145deg,#172033,#101a2b);
      border: 1px solid var(--line);
      transition: .25s;
    }

    .fw-feature:hover {
      transform: translateY(-5px);
      border-color: #2563eb88;
      box-shadow: 0 20px 45px #0005;
    }

    .fw-feature-icon {
      width: 43px;
      height: 43px;
      border-radius: 12px;
      display: grid;
      place-items: center;
      background: #2563eb25;
      color: #7db1ff;
      font-size: 20px;
      margin-bottom: 20px;
    }

    .fw-feature h3 {
      font-family: Manrope;
      font-size: 17px;
      margin: 0 0 10px;
    }

    .fw-feature p {
      color: #94a3b8;
      font-size: 13px;
      line-height: 1.8;
      margin: 0;
    }

    .fw-steps {
      display: grid;
      grid-template-columns: repeat(3,1fr);
      gap: 20px;
    }

    .fw-step {
      padding: 23px;
      border-left: 1px solid #334155;
    }

    .fw-step-number {
      color: #60a5fa;
      font-size: 12px;
      font-weight: 800;
      margin-bottom: 17px;
    }

    .fw-step h3 {
      font-family: Manrope;
      font-size: 18px;
    }

    .fw-step p {
      color: var(--muted);
      font-size: 13px;
      line-height: 1.8;
    }

    .fw-scheme-banner,
    .fw-cta {
      padding: 48px;
      border-radius: 20px;
      background:
        radial-gradient(circle at 90% 10%,#1d4774,transparent 40%),
        linear-gradient(135deg,#172033,#0b1220);
      border: 1px solid #64748b40;
    }

    .fw-scheme-banner h2,
    .fw-cta h2 {
      font-family: Manrope;
      font-size: 30px;
      margin: 0 0 12px;
    }

    .fw-scheme-banner p,
    .fw-cta p {
      color: #a9b6ca;
      line-height: 1.8;
      max-width: 680px;
    }

    .fw-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin: 23px 0;
    }

    .fw-tags span {
      border: 1px solid #ffffff25;
      background: #ffffff0b;
      padding: 9px 13px;
      border-radius: 30px;
      font-size: 11px;
      color: #dbeafe;
    }

    .fw-cta {
      text-align: center;
      background:
        radial-gradient(circle at 50% 0%,#1e4772,transparent 55%),
        #111c2f;
    }

    .fw-cta p {
      margin: 0 auto 23px;
    }

    .fw-footer {
      padding: 35px 0;
      border-top: 1px solid var(--line);
      color: #8190a6;
      font-size: 12px;
    }

    .fw-footer-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
    }

    /* AUTH */

    .fw-auth-wrap {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 25px;
      background:
        radial-gradient(ellipse at 50% 0%,#18375d 0%,transparent 50%),
        #080e19;
    }

    .fw-auth-card {
      width: min(450px,100%);
      background: linear-gradient(145deg,#172033,#101a2b);
      border: 1px solid #64748b44;
      border-radius: 18px;
      padding: 35px;
      box-shadow: 0 25px 80px #0007;
    }

    .fw-auth-card h1 {
      font-family: Manrope;
      font-size: 27px;
      margin: 27px 0 7px;
    }

    .fw-auth-card > p {
      color: var(--muted);
      font-size: 13px;
      margin-bottom: 25px;
    }

    .fw-field {
      margin-bottom: 17px;
    }

    .fw-field label {
      display: block;
      color: #cbd5e1;
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 8px;
    }

    .fw-field input,
    .fw-field select,
    .fw-field textarea {
      width: 100%;
      padding: 13px 14px;
      border-radius: 9px;
      border: 1px solid #334155;
      outline: none;
      background: #0b1423;
      color: white;
      font-size: 13px;
    }

    .fw-field input:focus,
    .fw-field select:focus,
    .fw-field textarea:focus {
      border-color: #3b82f6;
      box-shadow: 0 0 0 3px #2563eb25;
    }

    .fw-field input::placeholder,
    .fw-field textarea::placeholder {
      color: #64748b;
    }

    .fw-field select option {
      background: #111c2f;
    }

    .fw-full {
      width: 100%;
    }

    .fw-auth-foot {
      color: var(--muted);
      text-align: center;
      font-size: 12px;
      margin-top: 23px;
    }

    .fw-link {
      color: #60a5fa;
      cursor: pointer;
      font-weight: 700;
    }

    /* APPLICATION */

    .fw-app {
      min-height: 100vh;
      background: #080e19;
      display: flex;
    }

    .fw-sidebar {
      width: 245px;
      flex-shrink: 0;
      background: #0b1220;
      border-right: 1px solid var(--line);
      min-height: 100vh;
      padding: 24px 15px;
      position: fixed;
      inset: 0 auto 0 0;
      z-index: 20;
      overflow-y: auto;
      transition: transform .25s;
    }

    .fw-side-brand {
      padding: 0 10px 28px;
      border-bottom: 1px solid var(--line);
      margin-bottom: 22px;
    }

    .fw-nav-label {
      color: #64748b;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.2px;
      padding: 14px 11px 9px;
      text-transform: uppercase;
    }

    .fw-side-link {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 13px;
      border: 0;
      background: transparent;
      color: #94a3b8;
      padding: 12px;
      border-radius: 8px;
      text-align: left;
      font-size: 13px;
      margin-bottom: 4px;
      transition: .2s;
    }

    .fw-side-link:hover,
    .fw-side-link.active {
      background: #172b47;
      color: white;
    }

    .fw-side-link.active {
      box-shadow: inset 3px 0 var(--green);
    }

    .fw-side-icon {
      width: 19px;
      text-align: center;
      font-size: 17px;
    }

    .fw-sidebar-bottom {
      margin-top: 35px;
      border-top: 1px solid var(--line);
      padding-top: 18px;
    }

    .fw-main {
      margin-left: 245px;
      width: calc(100% - 245px);
      min-width: 0;
    }

    .fw-topbar {
      height: 76px;
      border-bottom: 1px solid var(--line);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 32px;
      background: #0b1220;
      position: sticky;
      top: 0;
      z-index: 10;
    }

    .fw-topbar h2 {
      font-family: Manrope;
      font-size: 17px;
      margin: 0;
    }

    .fw-topbar p {
      margin: 4px 0 0;
      font-size: 11px;
      color: var(--muted);
    }

    .fw-top-actions {
      display: flex;
      align-items: center;
      gap: 15px;
    }

    .fw-avatar {
      width: 37px;
      height: 37px;
      border-radius: 50%;
      background: #1d3150;
      color: #8dbdff;
      display: grid;
      place-items: center;
      font-size: 12px;
      font-weight: 800;
    }

    .fw-content {
      padding: 30px 32px 55px;
      max-width: 1500px;
      margin: auto;
    }

    .fw-page-title {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
      margin-bottom: 27px;
    }

    .fw-page-title h1 {
      font-family: Manrope;
      font-size: 25px;
      margin: 0 0 6px;
      letter-spacing: -.5px;
    }

    .fw-page-title p {
      color: var(--muted);
      font-size: 12px;
      margin: 0;
    }

    .fw-stats {
      display: grid;
      grid-template-columns: repeat(4,minmax(0,1fr));
      gap: 15px;
      margin-bottom: 20px;
    }

    .fw-stat {
      padding: 20px;
      border-radius: 13px;
      background: linear-gradient(145deg,#172033,#111c2f);
      border: 1px solid var(--line);
      min-width: 0;
      transition: .2s;
    }

    .fw-stat:hover {
      transform: translateY(-3px);
      border-color: #2563eb77;
    }

    .fw-stat-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .fw-stat-label {
      color: #94a3b8;
      font-size: 11px;
    }

    .fw-stat-icon {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      display: grid;
      place-items: center;
      color: #60a5fa;
      background: #2563eb25;
      font-size: 16px;
    }

    .fw-stat-value {
      font-family: Manrope;
      font-size: 24px;
      font-weight: 800;
      margin: 15px 0 5px;
      overflow-wrap: anywhere;
    }

    .fw-stat-note {
      color: #94a3b8;
      font-size: 10px;
    }

    .fw-positive {
      color: #4ade80;
    }

    .fw-negative {
      color: #f87171;
    }

    .fw-grid-2 {
      display: grid;
      grid-template-columns: 1.4fr 1fr;
      gap: 17px;
      margin-bottom: 18px;
    }

    .fw-grid-3 {
      display: grid;
      grid-template-columns: repeat(3,1fr);
      gap: 15px;
    }

    .fw-panel {
      padding: 22px;
      border-radius: 13px;
      background: #111c2f;
      border: 1px solid var(--line);
      min-width: 0;
    }

    .fw-panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 22px;
    }

    .fw-panel-head h3 {
      font-family: Manrope;
      font-size: 14px;
      margin: 0;
    }

    .fw-muted {
      color: var(--muted);
      font-size: 11px;
    }

    .fw-table-wrap {
      width: 100%;
      overflow-x: auto;
    }

    .fw-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      min-width: 540px;
    }

    .fw-table th {
      text-align: left;
      padding: 12px 10px;
      color: #94a3b8;
      font-weight: 600;
      border-bottom: 1px solid #26354a;
      white-space: nowrap;
    }

    .fw-table td {
      padding: 14px 10px;
      border-bottom: 1px solid #202e42;
      color: #dbe4f0;
      white-space: nowrap;
    }

    .fw-table td strong {
      color: white;
    }

    .fw-pill {
      display: inline-block;
      padding: 5px 9px;
      border-radius: 30px;
      font-size: 10px;
      font-weight: 700;
    }

    .fw-income {
      color: #4ade80;
      background: #22c55e20;
    }

    .fw-expense {
      color: #f87171;
      background: #ef444420;
    }

    .fw-progress {
      height: 7px;
      border-radius: 20px;
      background: #26354a;
      overflow: hidden;
      margin: 12px 0;
    }

    .fw-progress span {
      display: block;
      height: 100%;
      background: linear-gradient(90deg,#2563eb,#22c55e);
      border-radius: inherit;
    }

    .fw-category-row {
      margin: 18px 0;
    }

    .fw-category-info {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      gap: 10px;
    }

    .fw-empty {
      padding: 30px 12px;
      text-align: center;
      color: #94a3b8;
      font-size: 12px;
    }

    .fw-form-grid {
      display: grid;
      grid-template-columns: repeat(2,minmax(0,1fr));
      gap: 0 15px;
    }

    .fw-actions {
      display: flex;
      gap: 9px;
      align-items: center;
    }

    .fw-action {
      border: 0;
      padding: 9px 13px;
      border-radius: 8px;
      background: var(--blue);
      color: white;
      font-size: 11px;
      font-weight: 700;
    }

    .fw-action.secondary {
      background: #1e2c41;
      color: #dbeafe;
      border: 1px solid #334155;
    }

    .fw-action.danger {
      background: #ef44441a;
      color: #f87171;
      border: 1px solid #ef444433;
    }

    .fw-card-grid {
      display: grid;
      grid-template-columns: repeat(2,minmax(0,1fr));
      gap: 15px;
    }

    .fw-info-card {
      padding: 21px;
      border: 1px solid var(--line);
      border-radius: 13px;
      background: linear-gradient(145deg,#172033,#111c2f);
    }

    .fw-info-card h3 {
      font-family: Manrope;
      font-size: 15px;
      margin: 0 0 10px;
    }

    .fw-info-card p {
      font-size: 12px;
      line-height: 1.8;
      color: #94a3b8;
    }

    .fw-info-card a {
      color: #60a5fa;
      font-size: 11px;
      font-weight: 700;
    }

    .fw-month {
      border: 1px solid #334155;
      background: #0b1423;
      color: white;
      border-radius: 8px;
      padding: 9px;
      font-size: 12px;
    }

    .fw-mobile-menu {
      display: none;
      background: transparent;
      color: white;
      border: 0;
      font-size: 22px;
    }

    /* AI CHAT */

    .fw-chat-fab {
      position: fixed;
      right: 25px;
      bottom: 25px;
      width: 54px;
      height: 54px;
      border: 0;
      border-radius: 50%;
      background: linear-gradient(135deg,#2563eb,#22c55e);
      color: white;
      font-size: 23px;
      box-shadow: 0 10px 35px #2563eb66;
      z-index: 40;
    }

    .fw-chat-window {
      position: fixed;
      right: 25px;
      bottom: 90px;
      width: min(360px,calc(100vw - 35px));
      height: 450px;
      border: 1px solid #334155;
      border-radius: 15px;
      background: #111c2f;
      z-index: 40;
      display: flex;
      flex-direction: column;
      box-shadow: 0 25px 70px #0009;
      overflow: hidden;
    }

    .fw-chat-head {
      background: #0b1220;
      padding: 15px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid #26354a;
    }

    .fw-chat-head strong {
      font-family: Manrope;
      font-size: 13px;
    }

    .fw-chat-head small {
      display: block;
      color: #94a3b8;
      font-size: 10px;
      margin-top: 4px;
    }

    .fw-chat-body {
      flex: 1;
      overflow-y: auto;
      padding: 15px;
      background: #0e1828;
    }

    .fw-chat-message {
      max-width: 88%;
      border-radius: 11px;
      padding: 11px 13px;
      font-size: 12px;
      line-height: 1.7;
      margin-bottom: 11px;
      white-space: pre-wrap;
    }

    .fw-chat-message.assistant {
      background: #17263e;
      color: #e2e8f0;
      border: 1px solid #334155;
    }

    .fw-chat-message.user {
      background: #2563eb;
      color: white;
      margin-left: auto;
    }

    .fw-chat-form {
      padding: 12px;
      display: flex;
      gap: 8px;
      background: #111c2f;
      border-top: 1px solid #26354a;
    }

    .fw-chat-form input {
      min-width: 0;
      flex: 1;
      background: #0b1423;
      border: 1px solid #334155;
      color: white;
      padding: 10px;
      border-radius: 8px;
      outline: none;
      font-size: 12px;
    }

    .fw-hidden {
      display: none !important;
    }

    .fw-loading {
      color: #94a3b8;
      padding: 20px;
      font-size: 12px;
    }

    .fw-error {
      padding: 16px;
      background: #ef444414;
      border: 1px solid #ef444433;
      border-radius: 10px;
      color: #fca5a5;
      font-size: 12px;
    }

    .toast {
      position: fixed;
      right: 20px;
      top: 20px;
      z-index: 100;
      padding: 13px 18px;
      background: #172033;
      border: 1px solid #334155;
      border-radius: 9px;
      color: white;
      font-size: 12px;
      opacity: 0;
      transform: translateY(-10px);
      pointer-events: none;
      transition: .25s;
    }

    .toast.show {
      opacity: 1;
      transform: translateY(0);
    }

    .toast.error {
      border-color: #ef4444;
    }

    @media(max-width:1050px) {
      .fw-hero {
        gap: 35px;
      }

      .fw-stats {
        grid-template-columns: repeat(2,minmax(0,1fr));
      }

      .fw-grid-2 {
        grid-template-columns: 1fr;
      }
    }

    @media(max-width:760px) {
      .fw-nav {
        padding: 0 18px;
      }

      .fw-nav-links {
        display: none;
      }

      .fw-hero {
        grid-template-columns: 1fr;
        padding: 65px 0;
      }

      .fw-preview {
        transform: none;
        margin: 10px 15px;
      }

      .fw-float-one {
        right: -12px;
      }

      .fw-float-two {
        left: -12px;
      }

      .fw-feature-grid,
      .fw-steps {
        grid-template-columns: 1fr;
      }

      .fw-section {
        padding: 60px 0;
      }

      .fw-section-heading h2 {
        font-size: 28px;
      }

      .fw-scheme-banner,
      .fw-cta {
        padding: 28px;
      }

      .fw-footer-inner {
        flex-direction: column;
        align-items: flex-start;
      }

      .fw-sidebar {
        transform: translateX(-100%);
      }

      .fw-sidebar.open {
        transform: translateX(0);
        box-shadow: 15px 0 45px #0008;
      }

      .fw-main {
        margin-left: 0;
        width: 100%;
      }

      .fw-topbar {
        padding: 0 17px;
        height: 68px;
      }

      .fw-mobile-menu {
        display: block;
      }

      .fw-content {
        padding: 22px 16px 45px;
      }

      .fw-page-title {
        align-items: flex-start;
        flex-direction: column;
      }

      .fw-card-grid,
      .fw-form-grid {
        grid-template-columns: 1fr;
      }

      .fw-stat {
        padding: 16px;
      }

      .fw-stat-value {
        font-size: 20px;
      }

      .fw-panel {
        padding: 16px;
      }
    }

    @media(max-width:400px) {
      .fw-stats {
        grid-template-columns: 1fr;
      }

      .fw-nav-actions .fw-btn {
        padding: 10px 12px;
      }

      .fw-hero h1 {
        font-size: 40px;
      }
    }
  `;

  document.head.appendChild(style);
})();

/* ============================================================
   LANDING PAGE
   ============================================================ */

function renderHome() {
  currentPage = 'home';

  app.innerHTML = `
    <div class="fw-landing">

      <nav class="fw-nav">
        <a href="#" class="fw-brand">
          <span class="fw-brand-mark">F</span>
          <span>FinWise<small>SMARTER MONEY. BETTER TOMORROW.</small></span>
        </a>

        <div class="fw-nav-links">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href="#schemes">Government schemes</a>
        </div>

        <div class="fw-nav-actions">
          <button class="fw-btn fw-btn-secondary" data-action="login">Log in</button>
          <button class="fw-btn fw-btn-primary" data-action="register">Get started ${icon('arrow')}</button>
        </div>
      </nav>

      <section class="fw-container fw-hero">
        <div>
          <span class="fw-eyebrow">${icon('spark')} YOUR PERSONAL FINANCE COMPANION</span>

          <h1>
            Take control of<br>
            your money.<br>
            <span class="fw-gradient">Build your future.</span>
          </h1>

          <p class="fw-hero-copy">
            One simple platform to track your income, manage expenses,
            plan budgets and achieve your financial goals.
            Make every rupee count with FinWise.
          </p>

          <div class="fw-hero-buttons">
            <button class="fw-btn fw-btn-primary" data-action="register">
              Start managing your money ${icon('arrow')}
            </button>
            <button class="fw-btn fw-btn-secondary" data-action="login">
              Explore your dashboard
            </button>
          </div>

          <div class="fw-trust">
            ✓ Simple money management &nbsp; ✓ Personalised insights &nbsp; ✓ Financial planning
          </div>
        </div>

        <div class="fw-preview">
          <div class="fw-preview-top">
            <strong>Financial overview</strong>
            <span><i class="fw-preview-dot"></i> Dashboard preview</span>
          </div>

          <div class="fw-preview-card">
            <div class="fw-preview-label">Total balance</div>
            <div class="fw-preview-value">₹84,250</div>
            <div class="fw-positive" style="font-size:11px;margin-top:8px">
              ↗ Your money, organised
            </div>
          </div>

          <div class="fw-preview-grid">
            <div class="fw-preview-card">
              <div class="fw-preview-label">Income</div>
              <div class="fw-preview-value fw-positive">₹65,000</div>
            </div>
            <div class="fw-preview-card">
              <div class="fw-preview-label">Expenses</div>
              <div class="fw-preview-value fw-negative">₹28,500</div>
            </div>
          </div>

          <div class="fw-preview-card">
            <div class="fw-preview-label">Monthly activity</div>
            <div class="fw-chart">
              ${[35,55,43,76,50,90,66,100,72,84,60,94].map(h =>
                `<span style="height:${h}%"></span>`
              ).join('')}
            </div>
          </div>

          <div class="fw-float fw-float-one">
            <span class="fw-positive">✦ Savings goal</span>
            <strong style="display:block;margin-top:6px">On your way!</strong>
          </div>

          <div class="fw-float fw-float-two">
            <span style="color:#94a3b8">Smart money habits</span>
            <strong style="display:block;margin-top:6px">Start today →</strong>
          </div>
        </div>
      </section>

      <section class="fw-section" id="features">
        <div class="fw-container">
          <div class="fw-section-heading">
            <span class="fw-eyebrow">WHAT FINWISE OFFERS</span>
            <h2>Everything your money needs.<br><span class="fw-gradient">All in one place.</span></h2>
            <p>
              Take the guesswork out of managing money.
              FinWise gives you the tools to understand your finances
              and make better decisions.
            </p>
          </div>

          <div class="fw-feature-grid">
            <div class="fw-feature">
              <div class="fw-feature-icon">◈</div>
              <h3>Expense tracking</h3>
              <p>Record your income and expenses. Understand where your money goes every month.</p>
            </div>

            <div class="fw-feature">
              <div class="fw-feature-icon">▥</div>
              <h3>Smart budgeting</h3>
              <p>Set category-wise budgets and monitor your spending before it gets out of control.</p>
            </div>

            <div class="fw-feature">
              <div class="fw-feature-icon">◎</div>
              <h3>Savings goals</h3>
              <p>Create financial goals, track your progress and stay motivated to save consistently.</p>
            </div>

            <div class="fw-feature">
              <div class="fw-feature-icon">✦</div>
              <h3>FinWise AI</h3>
              <p>Get assistance with everyday financial questions and understand your money better.</p>
            </div>

            <div class="fw-feature">
              <div class="fw-feature-icon">▤</div>
              <h3>Financial reports</h3>
              <p>Review your monthly financial activity and understand your income and spending.</p>
            </div>

            <div class="fw-feature">
              <div class="fw-feature-icon">◇</div>
              <h3>Government schemes</h3>
              <p>Discover useful Indian government financial schemes and available opportunities.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="fw-section" id="how">
        <div class="fw-container">
          <div class="fw-section-heading">
            <span class="fw-eyebrow">GETTING STARTED</span>
            <h2>Three steps to <span class="fw-gradient">financial clarity.</span></h2>
            <p>Start with the basics. Build better habits one step at a time.</p>
          </div>

          <div class="fw-steps">
            <div class="fw-step">
              <div class="fw-step-number">01 / CREATE ACCOUNT</div>
              <h3>Set up your profile</h3>
              <p>Create your FinWise account and add your basic financial information.</p>
            </div>

            <div class="fw-step">
              <div class="fw-step-number">02 / TRACK YOUR MONEY</div>
              <h3>Record your activity</h3>
              <p>Add your income, expenses and budgets to understand your financial position.</p>
            </div>

            <div class="fw-step">
              <div class="fw-step-number">03 / BUILD YOUR FUTURE</div>
              <h3>Reach your goals</h3>
              <p>Review your progress, improve your habits and work towards your savings goals.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="fw-section" id="schemes">
        <div class="fw-container">
          <div class="fw-scheme-banner">
            <span class="fw-eyebrow">FINANCIAL AWARENESS</span>
            <h2>Know your opportunities.<br><span class="fw-gradient">Make informed decisions.</span></h2>
            <p>
              Explore financial awareness resources and selected Indian
              government schemes that may help you understand savings,
              insurance, pensions and financial inclusion.
            </p>

            <div class="fw-tags">
              <span>Financial inclusion</span>
              <span>Insurance awareness</span>
              <span>Saving schemes</span>
              <span>Financial education</span>
            </div>

            <button class="fw-btn fw-btn-primary" data-action="register">
              Explore FinWise ${icon('arrow')}
            </button>
          </div>
        </div>
      </section>

      <section class="fw-section">
        <div class="fw-container">
          <div class="fw-cta">
            <h2>Your financial journey starts here.</h2>
            <p>
              Build awareness, manage your money and move towards
              a more confident financial future.
            </p>
            <button class="fw-btn fw-btn-primary" data-action="register">
              Create your free account ${icon('arrow')}
            </button>
          </div>
        </div>
      </section>

      <footer class="fw-footer">
        <div class="fw-container fw-footer-inner">
          <a href="#" class="fw-brand">
            <span class="fw-brand-mark">F</span>
            <span>FinWise<small>SMARTER MONEY. BETTER TOMORROW.</small></span>
          </a>
          <span>© ${new Date().getFullYear()} FinWise. All rights reserved.</span>
          <span>Built for smarter financial habits.</span>
        </div>
      </footer>

    </div>
  `;
}

/* ============================================================
   AUTHENTICATION
   ============================================================ */

function renderAuth(mode = 'login') {
  const register = mode === 'register';

  app.innerHTML = `
    <div class="fw-auth-wrap">
      <div class="fw-auth-card">

        <a href="#" class="fw-brand" data-action="home">
          <span class="fw-brand-mark">F</span>
          <span>FinWise<small>SMARTER MONEY. BETTER TOMORROW.</small></span>
        </a>

        <h1>${register ? 'Create your account' : 'Welcome back'}</h1>

        <p>
          ${register
            ? 'Start building better financial habits today.'
            : 'Log in to continue your financial journey.'}
        </p>

        <form id="authForm">

          ${register ? `
            <div class="fw-field">
              <label>Full name</label>
              <input name="name" placeholder="Enter your name" required>
            </div>
          ` : ''}

          <div class="fw-field">
            <label>Email address</label>
            <input name="email" type="email" placeholder="you@example.com" required>
          </div>

          ${register ? `
            <div class="fw-field">
              <label>Phone number</label>
              <input name="phone" placeholder="Enter phone number">
            </div>

            <div class="fw-field">
              <label>Occupation</label>
              <select name="occupation">
                <option value="">Select occupation</option>
                <option>Student</option>
                <option>Employed</option>
                <option>Self-employed</option>
                <option>Business owner</option>
                <option>Other</option>
              </select>
            </div>

            <div class="fw-field">
              <label>Monthly income range</label>
              <select name="incomeRange">
                <option value="">Select income range</option>
                <option>Below ₹10,000</option>
                <option>₹10,000 – ₹25,000</option>
                <option>₹25,000 – ₹50,000</option>
                <option>₹50,000 – ₹1,00,000</option>
                <option>Above ₹1,00,000</option>
              </select>
            </div>
          ` : ''}

          <div class="fw-field">
            <label>Password</label>
            <input name="password" type="password"
              placeholder="Enter password" required minlength="6">
          </div>

          <button class="fw-btn fw-btn-primary fw-full" type="submit">
            ${register ? 'Create account' : 'Log in'} ${icon('arrow')}
          </button>
        </form>

        <div class="fw-auth-foot">
          ${register
            ? `Already have an account? <span class="fw-link" data-action="login">Log in</span>`
            : `Don't have an account? <span class="fw-link" data-action="register">Create one</span>`
          }
        </div>

        <div class="fw-auth-foot">
          <span class="fw-link" data-action="home">← Back to home</span>
        </div>

      </div>
    </div>
  `;
}

/* ============================================================
   APPLICATION SHELL
   ============================================================ */

const navigation = [
  {
    label: 'OVERVIEW',
    items: [
      ['overview', 'Dashboard', 'home']
    ]
  },
  {
    label: 'MONEY MANAGEMENT',
    items: [
      ['transactions', 'Transactions', 'receipt'],
      ['budgets', 'Budgets', 'wallet'],
      ['goals', 'Savings goals', 'target'],
      ['reports', 'Reports', 'chart']
    ]
  },
  {
    label: 'EXPLORE',
    items: [
      ['schemes', 'Government schemes', 'shield'],
      ['learn', 'Financial learning', 'book']
    ]
  }
];

function renderApp(page = 'overview') {
  currentPage = page;

  app.innerHTML = `
    <div class="fw-app">

      <aside class="fw-sidebar" id="fwSidebar">
        <div class="fw-side-brand">
          <a href="#" class="fw-brand" data-action="overview">
            <span class="fw-brand-mark">F</span>
            <span>FinWise<small>YOUR FINANCIAL SPACE</small></span>
          </a>
        </div>

        ${navigation.map(group => `
          <div class="fw-nav-label">${group.label}</div>
          ${group.items.map(item => `
            <button class="fw-side-link ${page === item[0] ? 'active' : ''}"
              data-page="${item[0]}">
              <span class="fw-side-icon">${icon(item[2])}</span>
              ${item[1]}
            </button>
          `).join('')}
        `).join('')}

        ${currentUser?.role === 'admin' ? `
          <div class="fw-nav-label">ADMINISTRATION</div>
          <button class="fw-side-link ${page === 'admin' ? 'active' : ''}" data-page="admin">
            <span class="fw-side-icon">${icon('users')}</span>
            Admin panel
          </button>
        ` : ''}

        <div class="fw-sidebar-bottom">
          <button class="fw-side-link ${page === 'settings' ? 'active' : ''}" data-page="settings">
            <span class="fw-side-icon">${icon('settings')}</span>
            Settings
          </button>

          <button class="fw-side-link" data-action="logout">
            <span class="fw-side-icon">${icon('logout')}</span>
            Log out
          </button>
        </div>
      </aside>

      <main class="fw-main">

        <header class="fw-topbar">
          <div style="display:flex;align-items:center;gap:13px">
            <button class="fw-mobile-menu" data-action="toggle-sidebar">☰</button>
            <div>
              <h2>${pageTitle(page)}</h2>
              <p>${new Date().toLocaleDateString('en-IN', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric'
              })}</p>
            </div>
          </div>

          <div class="fw-top-actions">
            <div style="text-align:right">
              <strong style="display:block;font-size:12px">${escapeHTML(currentUser?.name || 'User')}</strong>
              <span class="fw-muted">Personal account</span>
            </div>
            <div class="fw-avatar">${initials(currentUser?.name)}</div>
          </div>
        </header>

        <section class="fw-content" id="fwPageContent">
          <div class="fw-loading">Loading your financial information...</div>
        </section>

      </main>
    </div>

    <button class="fw-chat-fab" data-action="toggle-chat" title="FinWise AI">✦</button>
    <div id="fwChatContainer"></div>
  `;

  loadPage(page);
  setupChat();
}

function pageTitle(page) {
  const titles = {
    overview: 'Dashboard',
    transactions: 'Transactions',
    budgets: 'Budgets',
    goals: 'Savings goals',
    reports: 'Financial reports',
    schemes: 'Government schemes',
    learn: 'Financial learning',
    settings: 'Account settings',
    admin: 'Administration'
  };

  return titles[page] || 'Dashboard';
}

/* ============================================================
   PAGE LOADER
   ============================================================ */

async function loadPage(page) {
  currentPage = page;

  const content = $('#fwPageContent');
  if (!content) return;

  content.innerHTML = '<div class="fw-loading">Loading...</div>';

  try {
    if (page === 'overview') await renderOverview(content);
    else if (page === 'transactions') await renderTransactions(content);
    else if (page === 'budgets') await renderBudgets(content);
    else if (page === 'goals') await renderGoals(content);
    else if (page === 'reports') await renderReports(content);
    else if (page === 'schemes') await renderSchemes(content);
    else if (page === 'learn') renderLearn(content);
    else if (page === 'settings') renderSettings(content);
    else if (page === 'admin') await renderAdmin(content);
    else await renderOverview(content);
  } catch (error) {
    content.innerHTML = `
      <div class="fw-error">
        <strong>Unable to load this page.</strong>
        <p>${escapeHTML(error.message)}</p>
        <button class="fw-action" data-action="reload-page">Try again</button>
      </div>
    `;
  }
}

/* ============================================================
   DASHBOARD
   ============================================================ */

async function renderOverview(content) {
  const data = await api(`/api/dashboard?month=${encodeURIComponent(currentMonth)}`);
  dashboardData = data;

  const recent = Array.isArray(data.recent) ? data.recent : [];
  const category = Array.isArray(data.category) ? data.category : [];
  const goals = Array.isArray(data.goals) ? data.goals : [];
  const budgets = Array.isArray(data.budgets) ? data.budgets : [];

  content.innerHTML = `
    <div class="fw-page-title">
      <div>
        <h1>Financial overview</h1>
        <p>Here's what's happening with your money.</p>
      </div>
      <div class="fw-actions">
        <input class="fw-month" type="month" id="dashboardMonth" value="${escapeHTML(currentMonth)}">
        <button class="fw-action" data-action="add-transaction">+ Add transaction</button>
      </div>
    </div>

    <div class="fw-stats">
      ${statCard('Total balance', money(data.balance), '◈', 'Your available balance')}
      ${statCard('Total income', money(data.income), '↗', 'Income this month', 'fw-positive')}
      ${statCard('Total expenses', money(data.expenses), '↘', 'Expenses this month', 'fw-negative')}
      ${statCard('Total savings', money(data.savings), '◎', 'Your savings')}
    </div>

    <div class="fw-grid-2">

      <div class="fw-panel">
        <div class="fw-panel-head">
          <h3>Spending by category</h3>
          <span class="fw-muted">${escapeHTML(currentMonth)}</span>
        </div>

        ${category.length ? category.map((item, index) => {
          const amount = Number(item.amount || item.total || 0);
          const total = Math.max(Number(data.expenses || 0), 1);
          const percent = Math.min(100, amount / total * 100);

          return `
            <div class="fw-category-row">
              <div class="fw-category-info">
                <span>${escapeHTML(item.category || 'Other')}</span>
                <strong>${money(amount)}</strong>
              </div>
              <div class="fw-progress">
                <span style="width:${percent}%"></span>
              </div>
            </div>
          `;
        }).join('') : '<div class="fw-empty">Your spending categories will appear here.</div>'}
      </div>

      <div class="fw-panel">
        <div class="fw-panel-head">
          <h3>Budget overview</h3>
          <button class="fw-action secondary" data-page="budgets">View all</button>
        </div>

        ${budgets.length ? budgets.slice(0, 5).map(budget => {
          const spent = Number(budget.spent || 0);
          const amount = Number(budget.amount || 0);
          const percent = amount > 0 ? Math.min(100, spent / amount * 100) : 0;

          return `
            <div class="fw-category-row">
              <div class="fw-category-info">
                <span>${escapeHTML(budget.category)}</span>
                <strong>${money(spent)} / ${money(amount)}</strong>
              </div>
              <div class="fw-progress">
                <span style="width:${percent}%"></span>
              </div>
            </div>
          `;
        }).join('') : '<div class="fw-empty">No budgets created yet.</div>'}
      </div>

    </div>

    <div class="fw-grid-2">

      <div class="fw-panel">
        <div class="fw-panel-head">
          <h3>Recent transactions</h3>
          <button class="fw-action secondary" data-page="transactions">View all</button>
        </div>

        ${transactionTable(recent.slice(0, 6))}
      </div>

      <div class="fw-panel">
        <div class="fw-panel-head">
          <h3>Savings goals</h3>
          <button class="fw-action secondary" data-page="goals">View all</button>
        </div>

        ${goals.length ? goals.slice(0, 4).map(goal => {
          const target = Number(goal.target || 0);
          const saved = Number(goal.saved || 0);
          const percent = target > 0 ? Math.min(100, saved / target * 100) : 0;

          return `
            <div class="fw-category-row">
              <div class="fw-category-info">
                <strong>${escapeHTML(goal.name)}</strong>
                <span>${Math.round(percent)}%</span>
              </div>
              <div class="fw-progress">
                <span style="width:${percent}%"></span>
              </div>
              <div class="fw-muted">${money(saved)} saved of ${money(target)}</div>
            </div>
          `;
        }).join('') : '<div class="fw-empty">Create your first savings goal.</div>'}
      </div>

    </div>
  `;
}

function statCard(label, value, symbol, note, color = '') {
  return `
    <div class="fw-stat">
      <div class="fw-stat-top">
        <span class="fw-stat-label">${label}</span>
        <span class="fw-stat-icon">${symbol}</span>
      </div>
      <div class="fw-stat-value ${color}">${value}</div>
      <div class="fw-stat-note">${note}</div>
    </div>
  `;
}

function transactionTable(items) {
  if (!items.length) {
    return '<div class="fw-empty">No transactions found.</div>';
  }

  return `
    <div class="fw-table-wrap">
      <table class="fw-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Category</th>
            <th>Date</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => {
            const income = item.type === 'income';

            return `
              <tr>
                <td><strong>${escapeHTML(item.description || item.category || 'Transaction')}</strong></td>
                <td>${escapeHTML(item.category || 'Other')}</td>
                <td>${formatDate(item.date)}</td>
                <td>
                  <span class="${income ? 'fw-positive' : 'fw-negative'}">
                    ${income ? '+' : '-'}${money(item.amount)}
                  </span>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

/* ============================================================
   TRANSACTIONS
   ============================================================ */

async function renderTransactions(content) {
  const items = await api(`/api/transactions?month=${encodeURIComponent(currentMonth)}`);

  content.innerHTML = `
    <div class="fw-page-title">
      <div>
        <h1>Transactions</h1>
        <p>Manage and review your income and expenses.</p>
      </div>
      <button class="fw-action" data-action="add-transaction">+ Add transaction</button>
    </div>

    <div class="fw-panel">
      <div class="fw-panel-head">
        <h3>All transactions</h3>
        <input class="fw-month" type="month" id="transactionMonth" value="${escapeHTML(currentMonth)}">
      </div>

      ${transactionTableWithActions(items)}
    </div>
  `;
}

function transactionTableWithActions(items) {
  if (!items.length) {
    return '<div class="fw-empty">No transactions found. Add your first transaction.</div>';
  }

  return `
    <div class="fw-table-wrap">
      <table class="fw-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Type</th>
            <th>Category</th>
            <th>Date</th>
            <th>Amount</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td><strong>${escapeHTML(item.description || 'Transaction')}</strong></td>
              <td><span class="fw-pill ${item.type === 'income' ? 'fw-income' : 'fw-expense'}">${escapeHTML(item.type)}</span></td>
              <td>${escapeHTML(item.category)}</td>
              <td>${formatDate(item.date)}</td>
              <td>${money(item.amount)}</td>
              <td>
                <button class="fw-action danger" data-action="delete-transaction" data-id="${item.id}">
                  Delete
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function showTransactionForm() {
  showModal(`
    <h2 style="font-family:Manrope;margin-top:0">Add transaction</h2>
    <p class="fw-muted">Record your income or expense.</p>

    <form id="transactionForm">
      <div class="fw-field">
        <label>Transaction type</label>
        <select name="type" required>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
      </div>

      <div class="fw-field">
        <label>Amount (₹)</label>
        <input name="amount" type="number" min="1" step="0.01" placeholder="Enter amount" required>
      </div>

      <div class="fw-field">
        <label>Category</label>
        <select name="category" required>
          <option value="">Select category</option>
          <option>Food</option>
          <option>Transport</option>
          <option>Shopping</option>
          <option>Education</option>
          <option>Rent</option>
          <option>Health</option>
          <option>Entertainment</option>
          <option>Salary</option>
          <option>Business</option>
          <option>Investment</option>
          <option>Other</option>
        </select>
      </div>

      <div class="fw-field">
        <label>Description</label>
        <input name="description" placeholder="What was this transaction for?">
      </div>

      <div class="fw-field">
        <label>Date</label>
        <input name="date" type="date" value="${today()}" required>
      </div>

      <button class="fw-btn fw-btn-primary fw-full" type="submit">Save transaction</button>
    </form>
  `);
}

/* ============================================================
   BUDGETS
   ============================================================ */

async function renderBudgets(content) {
  const budgets = await api(`/api/budgets?month=${encodeURIComponent(currentMonth)}`);

  content.innerHTML = `
    <div class="fw-page-title">
      <div>
        <h1>Budgets</h1>
        <p>Set spending limits and stay within your plan.</p>
      </div>
      <button class="fw-action" data-action="add-budget">+ Create budget</button>
    </div>

    <div class="fw-panel">
      <div class="fw-panel-head">
        <h3>Your monthly budgets</h3>
        <input class="fw-month" type="month" id="budgetMonth" value="${escapeHTML(currentMonth)}">
      </div>

      ${budgets.length ? `
        <div class="fw-card-grid">
          ${budgets.map(item => {
            const amount = Number(item.amount || 0);
            const spent = Number(item.spent || 0);
            const percent = amount > 0 ? Math.min(100, spent / amount * 100) : 0;

            return `
              <div class="fw-info-card">
                <div style="display:flex;justify-content:space-between;gap:10px">
                  <h3>${escapeHTML(item.category)}</h3>
                  <button class="fw-action danger" data-action="delete-budget" data-id="${item.id}">Delete</button>
                </div>

                <div style="font-family:Manrope;font-size:23px;font-weight:800">
                  ${money(spent)}
                </div>

                <div class="fw-muted">of ${money(amount)} budget</div>

                <div class="fw-progress">
                  <span style="width:${percent}%"></span>
                </div>

                <div class="fw-muted">${Math.round(percent)}% used</div>
              </div>
            `;
          }).join('')}
        </div>
      ` : '<div class="fw-empty">You have not created any budgets yet.</div>'}
    </div>
  `;
}

function showBudgetForm() {
  showModal(`
    <h2 style="font-family:Manrope;margin-top:0">Create budget</h2>
    <p class="fw-muted">Set a monthly spending limit.</p>

    <form id="budgetForm">
      <div class="fw-field">
        <label>Category</label>
        <select name="category" required>
          <option value="">Select category</option>
          <option>Food</option>
          <option>Transport</option>
          <option>Shopping</option>
          <option>Education</option>
          <option>Rent</option>
          <option>Health</option>
          <option>Entertainment</option>
          <option>Other</option>
        </select>
      </div>

      <div class="fw-field">
        <label>Monthly budget (₹)</label>
        <input type="number" name="amount" min="1" required placeholder="Enter amount">
      </div>

      <div class="fw-field">
        <label>Month</label>
        <input type="month" name="month" value="${currentMonth}" required>
      </div>

      <button class="fw-btn fw-btn-primary fw-full" type="submit">Save budget</button>
    </form>
  `);
}

/* ============================================================
   SAVINGS GOALS
   ============================================================ */

async function renderGoals(content) {
  const goals = await api('/api/goals');

  content.innerHTML = `
    <div class="fw-page-title">
      <div>
        <h1>Savings goals</h1>
        <p>Turn your financial plans into achievable milestones.</p>
      </div>
      <button class="fw-action" data-action="add-goal">+ Create goal</button>
    </div>

    ${goals.length ? `
      <div class="fw-card-grid">
        ${goals.map(goal => {
          const target = Number(goal.target || 0);
          const saved = Number(goal.saved || 0);
          const percent = target > 0 ? Math.min(100, saved / target * 100) : 0;

          return `
            <div class="fw-info-card">
              <div style="display:flex;justify-content:space-between;gap:10px">
                <h3>${escapeHTML(goal.name)}</h3>
                <button class="fw-action danger" data-action="delete-goal" data-id="${goal.id}">Delete</button>
              </div>

              <div style="font-size:25px;font-family:Manrope;font-weight:800">
                ${Math.round(percent)}%
              </div>

              <div class="fw-progress">
                <span style="width:${percent}%"></span>
              </div>

              <div class="fw-muted">
                ${money(saved)} saved of ${money(target)}
              </div>

              <div class="fw-muted" style="margin-top:8px">
                Target date: ${formatDate(goal.target_date)}
              </div>

              <button class="fw-action secondary"
                style="margin-top:17px"
                data-action="update-goal"
                data-id="${goal.id}"
                data-saved="${saved}">
                Update savings
              </button>
            </div>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="fw-panel">
        <div class="fw-empty">
          <div style="font-size:30px;margin-bottom:10px">◎</div>
          <strong style="color:white">No savings goals yet</strong>
          <p>Create a goal and start tracking your progress.</p>
        </div>
      </div>
    `}
  `;
}

function showGoalForm() {
  showModal(`
    <h2 style="font-family:Manrope;margin-top:0">Create savings goal</h2>
    <p class="fw-muted">What are you saving for?</p>

    <form id="goalForm">
      <div class="fw-field">
        <label>Goal name</label>
        <input name="name" placeholder="Example: New laptop" required>
      </div>

      <div class="fw-field">
        <label>Target amount (₹)</label>
        <input name="target" type="number" min="1" required>
      </div>

      <div class="fw-field">
        <label>Already saved (₹)</label>
        <input name="saved" type="number" min="0" value="0">
      </div>

      <div class="fw-field">
        <label>Target date</label>
        <input name="target_date" type="date">
      </div>

      <button class="fw-btn fw-btn-primary fw-full" type="submit">Create goal</button>
    </form>
  `);
}

function showUpdateGoal(id, saved) {
  showModal(`
    <h2 style="font-family:Manrope;margin-top:0">Update savings</h2>
    <p class="fw-muted">Enter your updated saved amount.</p>

    <form id="updateGoalForm" data-id="${id}">
      <div class="fw-field">
        <label>Total amount saved (₹)</label>
        <input name="saved" type="number" min="0" value="${saved}" required>
      </div>

      <button class="fw-btn fw-btn-primary fw-full" type="submit">Update progress</button>
    </form>
  `);
}

/* ============================================================
   REPORTS
   ============================================================ */

async function renderReports(content) {
  const data = await api(`/api/dashboard?month=${encodeURIComponent(currentMonth)}`);
  dashboardData = data;

  const categories = Array.isArray(data.category) ? data.category : [];

  content.innerHTML = `
    <div class="fw-page-title">
      <div>
        <h1>Financial reports</h1>
        <p>Understand your monthly financial performance.</p>
      </div>
      <div class="fw-actions">
        <input type="month" class="fw-month" id="reportMonth" value="${escapeHTML(currentMonth)}">
        <button class="fw-action" data-action="export-report">Export CSV</button>
      </div>
    </div>

    <div class="fw-stats">
      ${statCard('Income', money(data.income), '↗', 'Selected month', 'fw-positive')}
      ${statCard('Expenses', money(data.expenses), '↘', 'Selected month', 'fw-negative')}
      ${statCard('Balance', money(data.balance), '◈', 'Current balance')}
      ${statCard('Savings', money(data.savings), '◎', 'Total savings')}
    </div>

    <div class="fw-panel">
      <div class="fw-panel-head">
        <h3>Expense breakdown</h3>
        <span class="fw-muted">${escapeHTML(currentMonth)}</span>
      </div>

      ${categories.length ? categories.map(item => {
        const amount = Number(item.amount || item.total || 0);
        const total = Math.max(Number(data.expenses || 0), 1);
        const percent = Math.min(100, amount / total * 100);

        return `
          <div class="fw-category-row">
            <div class="fw-category-info">
              <span>${escapeHTML(item.category || 'Other')}</span>
              <strong>${money(amount)}</strong>
            </div>
            <div class="fw-progress">
              <span style="width:${percent}%"></span>
            </div>
            <div class="fw-muted">${percent.toFixed(1)}% of total expenses</div>
          </div>
        `;
      }).join('') : '<div class="fw-empty">No expense data available for this month.</div>'}
    </div>
  `;
}

/* ============================================================
   GOVERNMENT SCHEMES
   ============================================================ */

async function renderSchemes(content) {
  const schemes = await api('/api/schemes');

  content.innerHTML = `
    <div class="fw-page-title">
      <div>
        <h1>Government schemes</h1>
        <p>Explore financial schemes and public resources in India.</p>
      </div>
    </div>

    <div class="fw-error" style="margin-bottom:20px">
      Scheme information is provided for general awareness.
      Check the official government website for current eligibility,
      benefits, application rules and deadlines.
    </div>

    <div class="fw-card-grid">
      ${schemes.map(item => `
        <div class="fw-info-card">
          <span class="fw-eyebrow">${escapeHTML(item.category || 'FINANCIAL SCHEME')}</span>
          <h3 style="margin-top:17px">${escapeHTML(item.name)}</h3>
          <p>${escapeHTML(item.description || '')}</p>
          ${item.benefits ? `<p><strong style="color:#dbeafe">Benefits:</strong> ${escapeHTML(item.benefits)}</p>` : ''}
          ${item.eligibility ? `<p><strong style="color:#dbeafe">Eligibility:</strong> ${escapeHTML(item.eligibility)}</p>` : ''}
          ${item.link ? `<a href="${escapeHTML(item.link)}" target="_blank" rel="noopener noreferrer">Official information →</a>` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

/* ============================================================
   FINANCIAL LEARNING
   ============================================================ */

function renderLearn(content) {
  const lessons = [
    {
      title: 'Understanding personal finance',
      category: 'BASICS',
      description: 'Learn how income, expenses, savings and financial planning work together.',
      points: [
        'Understand your monthly income.',
        'Separate needs from wants.',
        'Track your spending regularly.',
        'Build a habit of saving.'
      ]
    },
    {
      title: 'The 50/30/20 budgeting rule',
      category: 'BUDGETING',
      description: 'A simple budgeting approach to organise your monthly income.',
      points: [
        '50% for needs such as rent and food.',
        '30% for wants and lifestyle expenses.',
        '20% for savings and debt repayment.',
        'Adjust the percentages to suit your situation.'
      ]
    },
    {
      title: 'Emergency funds',
      category: 'SAVINGS',
      description: 'Understand why an emergency fund can help manage unexpected expenses.',
      points: [
        'Start with a small achievable target.',
        'Keep emergency money accessible.',
        'Save consistently.',
        'Use it for genuine emergencies.'
      ]
    },
    {
      title: 'Understanding credit',
      category: 'CREDIT',
      description: 'Learn about responsible borrowing and credit management.',
      points: [
        'Borrow only what you can repay.',
        'Pay bills on time.',
        'Understand interest and fees.',
        'Review your credit information.'
      ]
    },
    {
      title: 'Introduction to investing',
      category: 'INVESTING',
      description: 'Learn basic investment concepts before making financial decisions.',
      points: [
        'Understand risk and return.',
        'Learn about diversification.',
        'Know your investment time horizon.',
        'Avoid decisions based only on promises of high returns.'
      ]
    },
    {
      title: 'Financial safety',
      category: 'SECURITY',
      description: 'Protect your money and personal financial information.',
      points: [
        'Never share your OTP or PIN.',
        'Use strong passwords.',
        'Verify payment requests.',
        'Report suspicious activity quickly.'
      ]
    }
  ];

  content.innerHTML = `
    <div class="fw-page-title">
      <div>
        <h1>Financial learning</h1>
        <p>Build your financial knowledge one lesson at a time.</p>
      </div>
    </div>

    <div class="fw-card-grid">
      ${lessons.map((lesson, index) => `
        <div class="fw-info-card">
          <span class="fw-eyebrow">${lesson.category}</span>
          <h3 style="margin-top:17px">${lesson.title}</h3>
          <p>${lesson.description}</p>

          <button class="fw-action secondary"
            data-action="lesson"
            data-index="${index}">
            Read lesson →
          </button>
        </div>
      `).join('')}
    </div>
  `;
}

function showLesson(index) {
  const lessons = [
    {
      title: 'Understanding personal finance',
      points: [
        'Understand your monthly income.',
        'Separate needs from wants.',
        'Track your spending regularly.',
        'Build a habit of saving.'
      ]
    },
    {
      title: 'The 50/30/20 budgeting rule',
      points: [
        '50% for needs such as rent and food.',
        '30% for wants and lifestyle expenses.',
        '20% for savings and debt repayment.',
        'Adjust the percentages to suit your situation.'
      ]
    },
    {
      title: 'Emergency funds',
      points: [
        'Start with a small achievable target.',
        'Keep emergency money accessible.',
        'Save consistently.',
        'Use it for genuine emergencies.'
      ]
    },
    {
      title: 'Understanding credit',
      points: [
        'Borrow only what you can repay.',
        'Pay bills on time.',
        'Understand interest and fees.',
        'Review your credit information.'
      ]
    },
    {
      title: 'Introduction to investing',
      points: [
        'Understand risk and return.',
        'Learn about diversification.',
        'Know your investment time horizon.',
        'Avoid promises of guaranteed high returns.'
      ]
    },
    {
      title: 'Financial safety',
      points: [
        'Never share your OTP or PIN.',
        'Use strong passwords.',
        'Verify payment requests.',
        'Report suspicious activity quickly.'
      ]
    }
  ];

  const lesson = lessons[index];
  if (!lesson) return;

  showModal(`
    <h2 style="font-family:Manrope;margin-top:0">${lesson.title}</h2>
    <p class="fw-muted">Key points to remember</p>
    <ul style="color:#cbd5e1;font-size:13px;line-height:2.2;padding-left:20px">
      ${lesson.points.map(point => `<li>${escapeHTML(point)}</li>`).join('')}
    </ul>
    <button class="fw-btn fw-btn-primary fw-full" data-action="close-modal">Done</button>
  `);
}

/* ============================================================
   SETTINGS
   ============================================================ */

function renderSettings(content) {
  content.innerHTML = `
    <div class="fw-page-title">
      <div>
        <h1>Account settings</h1>
        <p>Manage your personal information.</p>
      </div>
    </div>

    <div class="fw-panel" style="max-width:650px">
      <div class="fw-panel-head">
        <h3>Personal information</h3>
      </div>

      <form id="settingsForm">
        <div class="fw-field">
          <label>Full name</label>
          <input name="name" value="${escapeHTML(currentUser?.name || '')}" required>
        </div>

        <div class="fw-field">
          <label>Email address</label>
          <input value="${escapeHTML(currentUser?.email || '')}" disabled>
        </div>

        <div class="fw-field">
          <label>Phone number</label>
          <input name="phone" value="${escapeHTML(currentUser?.phone || '')}">
        </div>

        <div class="fw-field">
          <label>Occupation</label>
          <select name="occupation">
            ${['Student','Employed','Self-employed','Business owner','Other'].map(option => `
              <option ${currentUser?.occupation === option ? 'selected' : ''}>${option}</option>
            `).join('')}
          </select>
        </div>

        <button class="fw-btn fw-btn-primary" type="submit">Save changes</button>
      </form>
    </div>
  `;
}

/* ============================================================
   ADMIN
   ============================================================ */

async function renderAdmin(content) {
  const data = await api('/api/admin/stats');

  content.innerHTML = `
    <div class="fw-page-title">
      <div>
        <h1>Admin overview</h1>
        <p>Platform statistics and administration.</p>
      </div>
    </div>

    <div class="fw-stats">
      ${statCard('Total users', data.totalUsers ?? data.users ?? 0, '♙', 'Registered accounts')}
      ${statCard('Transactions', data.totalTransactions ?? data.transactions ?? 0, '▤', 'Recorded transactions')}
      ${statCard('Total income', money(data.totalIncome || 0), '↗', 'Platform income')}
      ${statCard('Total expenses', money(data.totalExpenses || 0), '↘', 'Platform expenses')}
    </div>

    <div class="fw-panel">
      <h3 style="font-family:Manrope">Platform administration</h3>
      <p class="fw-muted">
        This area displays the statistics returned by the server.
        Additional administrative controls can be added through the backend.
      </p>
    </div>
  `;
}

/* ============================================================
   MODAL SYSTEM
   ============================================================ */

function showModal(content) {
  closeModal();

  const modal = document.createElement('div');
  modal.id = 'fwModal';

  modal.style.cssText = `
    position:fixed;
    inset:0;
    z-index:80;
    background:#000a;
    display:grid;
    place-items:center;
    padding:18px;
  `;

  modal.innerHTML = `
    <div style="
      width:min(460px,100%);
      max-height:90vh;
      overflow:auto;
      background:#111c2f;
      border:1px solid #334155;
      border-radius:16px;
      padding:26px;
      box-shadow:0 25px 80px #0009;
      color:white;
      position:relative;
    ">
      <button data-action="close-modal" style="
        position:absolute;
        top:13px;
        right:16px;
        background:transparent;
        border:0;
        color:#94a3b8;
        font-size:24px;
      ">×</button>
      ${content}
    </div>
  `;

  document.body.appendChild(modal);
}

function closeModal() {
  $('#fwModal')?.remove();
}

/* ============================================================
   FINWISE AI CHAT
   ============================================================ */

function setupChat() {
  const container = $('#fwChatContainer');
  if (!container) return;

  container.innerHTML = `
    <div class="fw-chat-window ${chatOpen ? '' : 'fw-hidden'}" id="fwChatWindow">
      <div class="fw-chat-head">
        <div>
          <strong>✦ FinWise AI</strong>
          <small>Your financial assistant</small>
        </div>
        <button data-action="toggle-chat" style="
          background:transparent;border:0;color:white;font-size:22px
        ">×</button>
      </div>

      <div class="fw-chat-body" id="fwChatBody">
        <div class="fw-chat-message assistant">
          Hello! I'm FinWise AI. I can help you understand budgeting,
          savings and everyday financial concepts. How can I help you?
        </div>
      </div>

      <form class="fw-chat-form" id="chatForm">
        <input name="message" placeholder="Ask FinWise AI..." required autocomplete="off">
        <button class="fw-action" type="submit">${icon('send')}</button>
      </form>
    </div>
  `;
}

async function loadChatHistory() {
  const body = $('#fwChatBody');
  if (!body) return;

  try {
    const history = await api('/api/chat/history');

    const messages = Array.isArray(history)
      ? history
      : Array.isArray(history.messages)
        ? history.messages
        : [];

    if (!messages.length) return;

    body.innerHTML = messages.map(message => `
      <div class="fw-chat-message ${message.role === 'user' ? 'user' : 'assistant'}">
        ${escapeHTML(message.content || message.message || '')}
      </div>
    `).join('');

    body.scrollTop = body.scrollHeight;
  } catch (error) {
    console.error('Chat history:', error);
  }
}

function addChatMessage(message, role) {
  const body = $('#fwChatBody');
  if (!body) return;

  const element = document.createElement('div');
  element.className = `fw-chat-message ${role}`;
  element.textContent = message;

  body.appendChild(element);
  body.scrollTop = body.scrollHeight;
}

async function sendChatMessage(message) {
  addChatMessage(message, 'user');

  try {
    const response = await post('/api/chat', { message });

    addChatMessage(
      response.answer || response.message || 'I could not generate a response.',
      'assistant'
    );
  } catch (error) {
    addChatMessage(error.message || 'Unable to connect right now.', 'assistant');
  }
}

/* ============================================================
   FORM HANDLING
   ============================================================ */

function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

async function handleAuthSubmit(form) {
  const data = formData(form);
  const register = Boolean(data.name);

  const button = form.querySelector('button[type="submit"]');
  if (button) button.disabled = true;

  try {
    const response = register
      ? await post('/api/auth/register', data)
      : await post('/api/auth/login', {
          email: data.email,
          password: data.password
        });

    currentUser = response.user || response;

    toast(register ? 'Account created successfully!' : 'Welcome back!');

    renderApp('overview');
  } catch (error) {
    toast(error.message, 'error');
    if (button) button.disabled = false;
  }
}

async function handleTransactionSubmit(form) {
  const data = formData(form);
  data.amount = Number(data.amount);

  try {
    await post('/api/transactions', data);
    closeModal();
    toast('Transaction added successfully!');
    await loadPage(currentPage);
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function handleBudgetSubmit(form) {
  const data = formData(form);
  data.amount = Number(data.amount);

  try {
    await post('/api/budgets', data);
    closeModal();
    toast('Budget created successfully!');
    await loadPage('budgets');
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function handleGoalSubmit(form) {
  const data = formData(form);
  data.target = Number(data.target);
  data.saved = Number(data.saved || 0);

  try {
    await post('/api/goals', data);
    closeModal();
    toast('Savings goal created!');
    await loadPage('goals');
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function handleUpdateGoalSubmit(form) {
  const id = form.dataset.id;
  const data = formData(form);

  try {
    await patch(`/api/goals/${id}`, {
      saved: Number(data.saved)
    });

    closeModal();
    toast('Savings progress updated!');
    await loadPage('goals');
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function handleSettingsSubmit(form) {
  const data = formData(form);

  try {
    const response = await patch('/api/me', data);
    currentUser = response.user || { ...currentUser, ...data };

    toast('Profile updated successfully!');
    renderApp('settings');
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function handleChatSubmit(form) {
  const data = formData(form);
  if (!data.message?.trim()) return;

  form.reset();
  await sendChatMessage(data.message.trim());
}

/* ============================================================
   GLOBAL CLICK HANDLERS
   ============================================================ */

document.addEventListener('click', async event => {
  const pageButton = event.target.closest('[data-page]');

  if (pageButton) {
    const page = pageButton.dataset.page;

    if (currentUser) {
      renderApp(page);
    }

    return;
  }

  const actionButton = event.target.closest('[data-action]');
  if (!actionButton) return;

  const action = actionButton.dataset.action;

  try {
    switch (action) {
      case 'home':
        renderHome();
        break;

      case 'login':
        renderAuth('login');
        break;

      case 'register':
        renderAuth('register');
        break;

      case 'overview':
        if (currentUser) renderApp('overview');
        break;

      case 'logout':
        await api('/api/auth/logout', { method: 'POST' });
        currentUser = null;
        dashboardData = null;
        chatOpen = false;
        toast('Logged out successfully');
        renderHome();
        break;

      case 'add-transaction':
        showTransactionForm();
        break;

      case 'add-budget':
        showBudgetForm();
        break;

      case 'add-goal':
        showGoalForm();
        break;

      case 'delete-transaction':
        if (confirm('Are you sure you want to delete this transaction?')) {
          await remove(`/api/transactions/${actionButton.dataset.id}`);
          toast('Transaction deleted');
          await loadPage('transactions');
        }
        break;

      case 'delete-budget':
        if (confirm('Delete this budget?')) {
          await remove(`/api/budgets/${actionButton.dataset.id}`);
          toast('Budget deleted');
          await loadPage('budgets');
        }
        break;

      case 'delete-goal':
        if (confirm('Delete this savings goal?')) {
          await remove(`/api/goals/${actionButton.dataset.id}`);
          toast('Goal deleted');
          await loadPage('goals');
        }
        break;

      case 'update-goal':
        showUpdateGoal(
          actionButton.dataset.id,
          actionButton.dataset.saved
        );
        break;

      case 'export-report':
        window.location.href = '/api/reports.csv';
        break;

      case 'toggle-sidebar':
        $('#fwSidebar')?.classList.toggle('open');
        break;

      case 'toggle-chat':
        chatOpen = !chatOpen;
        $('#fwChatWindow')?.classList.toggle('fw-hidden', !chatOpen);

        if (chatOpen) {
          loadChatHistory();
        }
        break;

      case 'close-modal':
        closeModal();
        break;

      case 'reload-page':
        await loadPage(currentPage);
        break;

      case 'lesson':
        showLesson(Number(actionButton.dataset.index));
        break;
    }
  } catch (error) {
    toast(error.message || 'Something went wrong', 'error');
  }
});

/* ============================================================
   GLOBAL FORM HANDLERS
   ============================================================ */

document.addEventListener('submit', async event => {
  const form = event.target;

  if (form.id === 'authForm') {
    event.preventDefault();
    await handleAuthSubmit(form);
  }

  if (form.id === 'transactionForm') {
    event.preventDefault();
    await handleTransactionSubmit(form);
  }

  if (form.id === 'budgetForm') {
    event.preventDefault();
    await handleBudgetSubmit(form);
  }

  if (form.id === 'goalForm') {
    event.preventDefault();
    await handleGoalSubmit(form);
  }

  if (form.id === 'updateGoalForm') {
    event.preventDefault();
    await handleUpdateGoalSubmit(form);
  }

  if (form.id === 'settingsForm') {
    event.preventDefault();
    await handleSettingsSubmit(form);
  }

  if (form.id === 'chatForm') {
    event.preventDefault();
    await handleChatSubmit(form);
  }
});

/* ============================================================
   MONTH FILTERS
   ============================================================ */

document.addEventListener('change', async event => {
  const target = event.target;

  if (
    target.id === 'dashboardMonth' ||
    target.id === 'transactionMonth' ||
    target.id === 'budgetMonth' ||
    target.id === 'reportMonth'
  ) {
    currentMonth = target.value || monthNow();
    await loadPage(currentPage);
  }
});

/* ============================================================
   INITIALIZATION
   ============================================================ */

(async function init() {
  try {
    const data = await api('/api/me');

    currentUser = data.user || data;

    if (currentUser) {
      renderApp('overview');
    } else {
      renderHome();
    }
  } catch (error) {
    renderHome();
  }
})();
