/* =============================================
   SKILLGATE – app.js  (v3 – signup + full auth)
   + Sign Up  |  Role Picker  |  Chat  |  Budget Cap  |  Theme
   ============================================= */
'use strict';

const SEED_DATA = {
  users: [
    { id: 'u1', email: 'freelancer@skillgate.com', password: 'freelancer123',
      role: 'freelancer', name: 'Alex Freelancer', title: 'Full-Stack Developer',
      skills: ['React', 'Node.js', 'TypeScript'], rate: 75, maxBudget: 5000, plan: 'basic',
      tips: 0, totalEarned: 0, balance: 0 },
    { id: 'u2', email: 'client@skillgate.com', password: 'client123',
      role: 'client', name: 'Jordan Client', title: 'Client' },
    { id: 'u3', email: 'admin@skillgate.com', password: 'admin123',
      role: 'admin', name: 'Admin', title: 'Admin' },
    { id: 'fl1', email: 'alex.chen@skillgate.com', password: 'demo',
      role: 'freelancer', name: 'Alex Chen', title: 'Full-Stack Developer',
      skills: ['React', 'Node.js', 'TypeScript'], rate: 95, maxBudget: 8000, plan: 'gold', tips: 0, totalEarned: 0, balance: 0 },
    { id: 'fl2', email: 'sara.kim@skillgate.com', password: 'demo',
      role: 'freelancer', name: 'Sara Kim', title: 'UI/UX Designer',
      skills: ['Figma', 'Prototyping', 'Design Systems'], rate: 85, maxBudget: 4000, plan: 'basic', tips: 0, totalEarned: 0, balance: 0 },
    { id: 'fl3', email: 'james.wright@skillgate.com', password: 'demo',
      role: 'freelancer', name: 'James Wright', title: 'DevOps Engineer',
      skills: ['AWS', 'Docker', 'Kubernetes'], rate: 110, maxBudget: 12000, plan: 'platinum', tips: 0, totalEarned: 0, balance: 0 },
    { id: 'fl4', email: 'mia.patel@skillgate.com', password: 'demo',
      role: 'freelancer', name: 'Mia Patel', title: 'Data Scientist',
      skills: ['Python', 'ML', 'TensorFlow'], rate: 120, maxBudget: 10000, plan: 'gold', tips: 0, totalEarned: 0, balance: 0 },
    { id: 'fl5', email: 'carlos.ruiz@skillgate.com', password: 'demo',
      role: 'freelancer', name: 'Carlos Ruiz', title: 'Mobile Developer',
      skills: ['React Native', 'Swift', 'Kotlin'], rate: 90, maxBudget: 6000, plan: 'basic', tips: 0, totalEarned: 0, balance: 0 },
    { id: 'fl6', email: 'lena.muller@skillgate.com', password: 'demo',
      role: 'freelancer', name: 'Lena Müller', title: 'Blockchain Developer',
      skills: ['Solidity', 'Web3', 'Rust'], rate: 130, maxBudget: 15000, plan: 'platinum', tips: 0, totalEarned: 0, balance: 0 }
  ],
  projects: [
    { id: 'p1', name: 'adgsfdg', clientId: 'u2', freelancerId: 'u1',
      clientName: 'Jordan Client', freelancerName: 'Alex Freelancer',
      amount: 435345, status: 'active', createdAt: Date.now() - 86400000 }
  ],
  notifications: []
};

const DB = {
  get(key)    { try { return JSON.parse(localStorage.getItem('sg_' + key)); } catch { return null; } },
  set(key, v) { localStorage.setItem('sg_' + key, JSON.stringify(v)); },
  init() {
    if (!DB.get('seeded')) {
      DB.set('users', SEED_DATA.users);
      DB.set('projects', SEED_DATA.projects);
      DB.set('notifications', SEED_DATA.notifications);
      DB.set('seeded', true);
    }
  },
  getUsers()      { return DB.get('users')         || []; },
  getProjects()   { return DB.get('projects')      || []; },
  getNotifs()     { return DB.get('notifications') || []; },
  saveUsers(u)    { DB.set('users', u); },
  saveProjects(p) { DB.set('projects', p); },
  saveNotifs(n)   { DB.set('notifications', n); },
  findUser(email) { return DB.getUsers().find(u => u.email === email); },
  currentUser: null,
  setCurrentUser(u)  { DB.currentUser = u; DB.set('currentUser', u); },
  loadCurrentUser()  { DB.currentUser = DB.get('currentUser'); return DB.currentUser; },
  clearCurrentUser() { DB.currentUser = null; localStorage.removeItem('sg_currentUser'); },
  refreshCurrentUser() {
    if (!DB.currentUser) return;
    const fresh = DB.getUsers().find(x => x.id === DB.currentUser.id);
    if (fresh) { DB.currentUser = fresh; DB.set('currentUser', fresh); }
  },
  getChat(projectId)        { return DB.get('chat_' + projectId) || []; },
  saveChat(projectId, msgs) { DB.set('chat_' + projectId, msgs); },
  pushMessage(projectId, msg) {
    const msgs = DB.getChat(projectId);
    msgs.push(msg);
    DB.saveChat(projectId, msgs);
  }
};

let currentView = null;
let hireTargetId = null;
let activeChatProjectId = null;
let selectedSignUpRole = 'freelancer';

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(pageId)?.classList.add('active');
}

function showView(viewId) {
  document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
  document.getElementById(viewId)?.classList.remove('hidden');
  currentView = viewId;
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === viewId));
  renderView(viewId);
}

function renderView(id) {
  const map = {
    'view-earnings':        renderEarnings,
    'view-portfolio':       renderPortfolio,
    'view-services':        renderServices,
    'view-fl-transactions': renderFLTransactions,
    'view-marketplace':     renderMarketplace,
    'view-cl-transactions': renderCLTransactions,
    'view-admin':           renderAdmin
  };
  map[id]?.();
}

/* =============================================
   AUTH
   ============================================= */
function login(email, pw) {
  const user = DB.findUser(email);
  if (!user)              return { ok: false, msg: 'No account found with that email.' };
  if (user.password !== pw) return { ok: false, msg: 'Incorrect password.' };
  //if (user.role === 'admin') return { ok: false, msg: 'Admin login not available.' };
  DB.setCurrentUser(user);
  return { ok: true, user };
}

function signup(name, email, pw, pwConfirm, role) {
  const errors = [];
  if (!name.trim())       errors.push('Name is required.');
  if (!email.trim())      errors.push('Email is required.');
  if (pw.length < 6)      errors.push('Password must be at least 6 characters.');
  if (pw !== pwConfirm)   errors.push('Passwords do not match.');
  if (!role)              errors.push('Please select a role.');

  if (DB.findUser(email)) errors.push('An account with this email already exists.');

  if (errors.length > 0) return { ok: false, msg: errors[0] };

  const newUser = {
    id: 'u_' + Date.now(),
    email, password: pw, role, name,
    ...(role === 'freelancer' ? { title: '', skills: [], rate: 50, maxBudget: 5000, plan: 'basic', tips: 0, totalEarned: 0, balance: 0 } : {}),
    ...(role === 'client' ? { title: 'Client' } : {})
  };

  const users = DB.getUsers();
  users.push(newUser);
  DB.saveUsers(users);
  DB.setCurrentUser(newUser);

  return { ok: true, user: newUser };
}

function logout() {
  DB.clearCurrentUser();
  closeChat();
  showPage('page-login');
  resetAuthForms();
}

function bootApp(user) {
  showPage('page-app');
  buildSidebar(user);
  updateNotifBadge();
  applyTheme(DB.get('theme') || 'dark');
  const defaults = { freelancer: 'view-earnings', client: 'view-marketplace', admin: 'view-admin' };
  showView(defaults[user.role] || 'view-earnings');
}

function resetAuthForms() {
  document.getElementById('login-email').value = '';
  document.getElementById('login-password').value = '';
  document.getElementById('reg-name').value = '';
  document.getElementById('reg-email').value = '';
  document.getElementById('reg-password').value = '';
  document.getElementById('reg-confirm').value = '';
  document.getElementById('reg-title').value = '';
  document.getElementById('login-error').classList.add('hidden');
  document.getElementById('signup-error').classList.add('hidden');
  document.getElementById('signup-success').classList.add('hidden');
}

/* =============================================
   SIDEBAR
   ============================================= */
const NAV_CONFIGS = {
  freelancer: [
    { view: 'view-earnings',        label: 'Earnings',     icon: '💰' },
    { view: 'view-portfolio',       label: 'Portfolio',    icon: '🗂'  },
    { view: 'view-services',        label: 'Services',     icon: '🏷'  },
    { view: 'view-fl-transactions', label: 'Transactions', icon: '📄' }
  ],
  client: [
    { view: 'view-marketplace',     label: 'Marketplace',  icon: '🛍'  },
    { view: 'view-cl-transactions', label: 'Transactions', icon: '📄' }
  ],
  admin: [
    { view: 'view-admin',           label: 'Admin Panel',  icon: '🛡'  }
  ]
};

function buildSidebar(user) {
  const badge = document.getElementById('sidebar-role-badge');
  badge.textContent = cap(user.role);
  badge.className = 'role-badge';
  if (user.role === 'client') badge.classList.add('client-badge');

  const nav = document.getElementById('sidebar-nav');
  nav.innerHTML = '';
  (NAV_CONFIGS[user.role] || []).forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'nav-item';
    btn.dataset.view = item.view;
    btn.innerHTML = `<span class="nav-icon">${item.icon}</span>${item.label}`;
    btn.addEventListener('click', () => showView(item.view));
    nav.appendChild(btn);
  });

  document.getElementById('user-avatar-initials').textContent = initials(user.name);
  document.getElementById('sidebar-user-name').textContent    = user.name;
  document.getElementById('sidebar-user-role').textContent    = cap(user.role);
}

/* =============================================
   THEME
   ============================================= */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  DB.set('theme', theme);
  const label = document.getElementById('theme-label');
  if (label) label.textContent = theme === 'dark' ? '🌙 Dark Mode' : '☀️ Light Mode';
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

/* =============================================
   EARNINGS
   ============================================= */
function renderEarnings() {
  DB.refreshCurrentUser();
  const u = DB.currentUser;
  const projs   = DB.getProjects();
  const active  = projs.filter(p => p.freelancerId === u.id && p.status === 'active');
  const done    = projs.filter(p => p.freelancerId === u.id && p.status === 'completed');

  document.getElementById('fl-balance').textContent        = '$' + fmt(u.balance || 0);
  document.getElementById('fl-active-projects').textContent = active.length;
  document.getElementById('fl-tips').textContent           = '$' + fmt(u.tips || 0);
  document.getElementById('fl-total-earned').textContent   = '$' + fmt(u.totalEarned || 0);

  const pct = (done.length + active.length) === 0 ? 100 : done.length === 0 ? 0 : Math.round(done.length / (done.length + active.length) * 100);
  document.getElementById('success-pct').textContent = pct + '%';

  drawEarningsChart();
  drawSuccessChart(pct);
}

function drawEarningsChart() {
  const canvas = document.getElementById('earnings-chart');
  if (!canvas) return;
  const W = canvas.offsetWidth || 800, H = 200;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const months = ['Nov','Dec','Jan','Feb','Mar','Apr'];
  const data   = [0,0,0,0,0,0];
  const pad = { t:30, r:30, b:40, l:50 };
  const cW = W - pad.l - pad.r, cH = H - pad.t - pad.b;

  ctx.clearRect(0,0,W,H);
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + cH - (i/4)*cH;
    ctx.strokeStyle = 'rgba(128,128,160,0.1)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W-pad.r, y); ctx.stroke();
    ctx.fillStyle = 'rgba(128,128,160,0.45)'; ctx.font = '11px DM Sans'; ctx.textAlign = 'right';
    ctx.fillText('$'+i, pad.l-8, y+4);
  }
  months.forEach((m,i) => {
    const x = pad.l + (i/(months.length-1))*cW;
    ctx.fillStyle = 'rgba(128,128,160,0.45)'; ctx.font = '11px DM Sans'; ctx.textAlign = 'center';
    ctx.fillText(m, x, H-10);
  });

  ctx.beginPath();
  data.forEach((v,i) => {
    const x = pad.l + (i/(data.length-1))*cW;
    const y = pad.t + cH - (v/4)*cH;
    i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
  });
  ctx.strokeStyle = '#8b5cf6'; ctx.lineWidth = 2; ctx.stroke();
  ctx.lineTo(pad.l+cW, pad.t+cH); ctx.lineTo(pad.l, pad.t+cH); ctx.closePath();
  const g = ctx.createLinearGradient(0,pad.t,0,pad.t+cH);
  g.addColorStop(0,'rgba(139,92,246,0.25)'); g.addColorStop(1,'rgba(139,92,246,0)');
  ctx.fillStyle = g; ctx.fill();
}

function drawSuccessChart(pct) {
  const canvas = document.getElementById('success-chart');
  if (!canvas) return;
  canvas.width = 110; canvas.height = 110;
  const ctx = canvas.getContext('2d');
  const cx=55, cy=55, r=44, start=-Math.PI/2, end=start+(pct/100)*2*Math.PI;
  ctx.clearRect(0,0,110,110);
  ctx.beginPath(); ctx.arc(cx,cy,r,0,2*Math.PI);
  ctx.strokeStyle='rgba(128,128,160,0.15)'; ctx.lineWidth=8; ctx.stroke();
  if (pct > 0) {
    ctx.beginPath(); ctx.arc(cx,cy,r,start,end);
    ctx.strokeStyle='#8b5cf6'; ctx.lineWidth=8; ctx.lineCap='round'; ctx.stroke();
  }
}

/* =============================================
   PORTFOLIO
   ============================================= */
function renderPortfolio() {
  DB.refreshCurrentUser();
  const u = DB.currentUser;
  const rateInp = document.getElementById('service-rate-input');
  const capInp  = document.getElementById('max-budget-input');
  if (rateInp) rateInp.value = u.rate || '';
  if (capInp)  capInp.value  = u.maxBudget || '';

  const key   = 'portfolio_' + u.id;
  const items = DB.get(key) || [];
  const grid  = document.getElementById('portfolio-projects-grid');
  const empty = document.getElementById('portfolio-empty');

  if (items.length === 0) {
    grid.innerHTML = ''; grid.classList.add('hidden'); empty.classList.remove('hidden');
  } else {
    empty.classList.add('hidden'); grid.classList.remove('hidden');
    grid.innerHTML = items.map(it => `
      <div class="portfolio-item">
        <h4>${esc(it.title)}</h4>
        <p>${esc(it.desc)}</p>
        <div class="skill-tags">
          ${it.skills.split(',').map(s=>`<span class="skill-tag">${esc(s.trim())}</span>`).join('')}
        </div>
      </div>`).join('');
  }
}

/* =============================================
   SERVICES
   ============================================= */
function renderServices() {
  DB.refreshCurrentUser();
  const plan = DB.currentUser.plan || 'basic';
  ['basic','gold','platinum'].forEach(p => {
    const badge = document.getElementById('plan-'+p+'-badge');
    const card  = document.getElementById('plan-'+p);
    const btn   = document.getElementById('btn-plan-'+p);
    if (!badge||!card||!btn) return;
    if (p === plan) {
      badge.classList.remove('hidden'); card.classList.add('active-plan');
      btn.textContent='Active'; btn.disabled=true; btn.className='btn-ghost plan-btn';
    } else {
      badge.classList.add('hidden'); card.classList.remove('active-plan');
      btn.disabled=false; btn.className='btn-primary plan-btn';
      btn.textContent='Upgrade to '+cap(p);
    }
  });
}

/* =============================================
   FREELANCER TRANSACTIONS
   ============================================= */
function renderFLTransactions() {
  DB.refreshCurrentUser();
  const u = DB.currentUser;
  const projs   = DB.getProjects();
  const active  = projs.filter(p => p.freelancerId===u.id && p.status==='active');
  const done    = projs.filter(p => p.freelancerId===u.id && p.status==='completed');

  document.getElementById('fl-active-count').textContent    = active.length;
  document.getElementById('fl-completed-count').textContent = done.length;
  document.getElementById('fl-active-list').innerHTML    = active.length ? active.map(p=>flCard(p,true)).join('') : emptyMsg('No active projects yet.');
  document.getElementById('fl-completed-list').innerHTML = done.length   ? done.map(p=>flCard(p,false)).join('') : emptyMsg('No completed projects yet.');
}

function flCard(p, showDeliver) {
  return `
    <div class="project-card">
      <div class="project-card-top">
        <div class="project-card-info">
          <h4>${esc(p.name)}</h4>
          <div class="sub">Client: ${esc(p.clientName)}</div>
        </div>
        <div class="project-card-right">
          <span class="status-badge ${p.status==='active'?'in-progress':'completed'}">${p.status==='active'?'In Progress':'Completed'}</span>
          <span class="project-price">$${fmt(p.amount)}</span>
          <button class="chat-icon" title="Open chat" onclick="openChat('${p.id}')">💬</button>
        </div>
      </div>
      <div class="escrow-badge">✅ Payment held in escrow</div>
      ${showDeliver ? `<div class="project-card-actions"><button class="btn-deliver" onclick="submitDelivery('${p.id}')">⬆ Submit Delivery</button></div>` : ''}
    </div>`;
}

function submitDelivery(pid) {
  const projs = DB.getProjects();
  const idx   = projs.findIndex(p=>p.id===pid);
  if (idx===-1) return;
  const proj  = projs[idx];
  projs[idx].status = 'completed';
  DB.saveProjects(projs);

  const users = DB.getUsers();
  const fi    = users.findIndex(u=>u.id===proj.freelancerId);
  if (fi!==-1) {
    const fee = Math.round(proj.amount*0.1);
    const earned = proj.amount - fee;
    users[fi].totalEarned = (users[fi].totalEarned||0)+earned;
    users[fi].balance     = (users[fi].balance||0)+earned;
    DB.saveUsers(users); DB.refreshCurrentUser();
  }
  showToast('Delivery submitted! Payment released. 🎉','success');
  addNotif(`Project "${proj.name}" completed – payment released.`);
  renderFLTransactions(); renderEarnings();
}

/* =============================================
   MARKETPLACE
   ============================================= */
function renderMarketplace() {
  DB.refreshCurrentUser();
  const u     = DB.currentUser;
  const projs = DB.getProjects();
  const hired = projs.filter(p=>p.clientId===u.id&&p.status==='active');
  const done  = projs.filter(p=>p.clientId===u.id&&p.status==='completed');
  const unique = [...new Set(hired.map(p=>p.freelancerId))];

  document.getElementById('cl-hired').textContent     = unique.length;
  document.getElementById('cl-active').textContent    = hired.length;
  document.getElementById('cl-completed').textContent = done.length;

  const total = hired.length + done.length;
  let disc=0, hint='';
  if      (total>=10) { disc=15; hint='Max discount unlocked!'; }
  else if (total>=5)  { disc=10; hint=`${10-total%10} more for 15% off`; }
  else if (total>=3)  { disc=5;  hint=`${5-total} more for 10% off`; }
  else                { hint=`Hire ${3-total} more this month for 5% off`; }
  document.getElementById('cl-discount').textContent  = disc+'%';
  document.getElementById('cl-discount-hint').textContent = hint;

  const users = DB.getUsers().filter(u=>u.role==='freelancer');
  const COLORS = ['#8b5cf6','#3b82f6','#ec4899','#10b981','#f59e0b','#06b6d4'];
  document.getElementById('freelancer-grid').innerHTML = users.map(fl => {
    const col  = COLORS[Math.abs(hash(fl.id)) % COLORS.length];
    const col2 = COLORS[(Math.abs(hash(fl.id))+2) % COLORS.length];
    const capTag = fl.maxBudget ? `<span class="cap-tag">Max $${fmt(fl.maxBudget)}</span>` : '';
    return `
      <div class="fl-card">
        <div class="fl-card-header">
          <div class="fl-avatar" style="background:linear-gradient(135deg,${col},${col2})">${initials(fl.name)}</div>
          <div><div class="fl-name">${esc(fl.name)}</div><div class="fl-role">${esc(fl.title||'Freelancer')}</div></div>
        </div>
        <div class="fl-tags">${(fl.skills||[]).map(s=>`<span class="fl-tag">${esc(s)}</span>`).join('')}</div>
        <div class="fl-meta">
          <span>☆ New</span>
          <span>⏱ $${fl.rate||50}/hr</span>
          ${capTag}
        </div>
        <button class="btn-primary" onclick="openHireModal('${fl.id}')">Hire →</button>
      </div>`;
  }).join('');
}

/* =============================================
   CLIENT TRANSACTIONS
   ============================================= */
function renderCLTransactions() {
  DB.refreshCurrentUser();
  const u     = DB.currentUser;
  const projs = DB.getProjects();
  const active = projs.filter(p=>p.clientId===u.id&&p.status==='active');
  const done   = projs.filter(p=>p.clientId===u.id&&p.status==='completed');

  document.getElementById('cl-active-count').textContent    = active.length;
  document.getElementById('cl-completed-count').textContent = done.length;
  document.getElementById('cl-active-list').innerHTML    = active.length ? active.map(p=>clCard(p)).join('') : emptyMsg('No active projects yet.');
  document.getElementById('cl-completed-list').innerHTML = done.length   ? done.map(p=>clCard(p)).join('') : emptyMsg('No completed projects yet.');
}

function clCard(p) {
  return `
    <div class="project-card">
      <div class="project-card-top">
        <div class="project-card-info">
          <h4>${esc(p.name)}</h4>
          <div class="sub">Freelancer: ${esc(p.freelancerName)}</div>
        </div>
        <div class="project-card-right">
          <span class="status-badge ${p.status==='active'?'in-progress':'completed'}">${p.status==='active'?'In Progress':'Completed'}</span>
          <span class="project-price">$${fmt(p.amount)}</span>
          <button class="chat-icon" title="Open chat" onclick="openChat('${p.id}')">💬</button>
        </div>
      </div>
      <div class="escrow-badge">✅ Payment held in escrow</div>
    </div>`;
}

/* =============================================
   ADMIN
   ============================================= */
function renderAdmin() {
  const users   = DB.getUsers();
  const projs   = DB.getProjects();
  const fls     = users.filter(u=>u.role==='freelancer');
  const done    = projs.filter(p=>p.status==='completed');
  const revenue = done.reduce((s,p)=>s+Math.round(p.amount*0.1),0);

  document.getElementById('admin-total-fl').textContent = fls.length;
  document.getElementById('admin-total-tx').textContent = `${projs.length} (${done.length} done)`;
  document.getElementById('admin-revenue').textContent  = '$'+fmt(revenue);

  document.getElementById('admin-fl-list').innerHTML = fls.map(fl => `
    <div class="admin-fl-row" id="admin-row-${fl.id}">
      <div class="admin-fl-avatar">${initials(fl.name)}</div>
      <div class="admin-fl-info">
        <div class="name">${esc(fl.name)}</div>
        <div class="role">${esc(fl.title||'Freelancer')}</div>
      </div>
      <div class="admin-fl-stats">
        <div>☆ No ratings</div>
        <div class="earned">$${fmt(fl.totalEarned||0)} earned</div>
      </div>
      <button class="delete-btn" title="Remove user" onclick="deleteFreelancer('${fl.id}')">🗑</button>
    </div>`).join('');
}

function deleteFreelancer(uid) {
  if (!confirm('Remove this freelancer from the platform?')) return;
  DB.saveUsers(DB.getUsers().filter(u=>u.id!==uid));
  showToast('Freelancer removed.','success');
  renderAdmin();
}

/* =============================================
   HIRE MODAL + BUDGET CAP
   ============================================= */
function openHireModal(flId) {
  hireTargetId = flId;
  const fl = DB.getUsers().find(u=>u.id===flId);
  if (!fl) return;

  document.getElementById('hire-name').textContent = fl.name;

  const notice = document.getElementById('hire-cap-notice');
  const hint   = document.getElementById('hire-budget-hint');
  const budgetInput = document.getElementById('hire-budget');

  if (fl.maxBudget) {
    notice.classList.remove('hidden');
    document.getElementById('hire-cap-text').textContent =
      `${fl.name} has set a maximum project budget of $${fmt(fl.maxBudget)}. You cannot exceed this amount.`;
    hint.textContent = `Max: $${fmt(fl.maxBudget)}`;
    budgetInput.max  = fl.maxBudget;
    budgetInput.placeholder = `Up to $${fmt(fl.maxBudget)}`;
  } else {
    notice.classList.add('hidden');
    hint.textContent = '';
    budgetInput.removeAttribute('max');
    budgetInput.placeholder = 'e.g. 1500';
  }

  document.getElementById('hire-project-name').value = '';
  budgetInput.value = '';
  document.getElementById('hire-desc').value = '';
  document.getElementById('hire-budget-error').classList.add('hidden');

  openModal('modal-hire');
}

function confirmHire() {
  const name   = document.getElementById('hire-project-name').value.trim();
  const budget = parseFloat(document.getElementById('hire-budget').value);
  const errEl  = document.getElementById('hire-budget-error');
  errEl.classList.add('hidden');

  if (!name)              return showToast('Please enter a project name.','error');
  if (!budget||budget<=0) return showToast('Please enter a valid budget.','error');

  const fl = DB.getUsers().find(u=>u.id===hireTargetId);
  if (!fl) return;

  if (fl.maxBudget && budget > fl.maxBudget) {
    errEl.textContent = `⚠ Budget exceeds ${fl.name}'s maximum of $${fmt(fl.maxBudget)}.`;
    errEl.classList.remove('hidden');
    document.getElementById('hire-budget').focus();
    return;
  }

  const client = DB.currentUser;
  const proj = {
    id: 'p_'+Date.now(), name, clientId: client.id, freelancerId: fl.id,
    clientName: client.name, freelancerName: fl.name,
    amount: budget, status: 'active', createdAt: Date.now()
  };

  DB.saveProjects([...DB.getProjects(), proj]);
  addNotif(`You hired ${fl.name} for "${name}".`);
  closeModal('modal-hire');
  showToast(`${fl.name} hired! Payment held in escrow. 🎉','success`);
  renderMarketplace();
}

function wireBudgetCapLive() {
  document.getElementById('hire-budget').addEventListener('input', function () {
    if (!hireTargetId) return;
    const fl  = DB.getUsers().find(u=>u.id===hireTargetId);
    if (!fl||!fl.maxBudget) return;
    const val = parseFloat(this.value);
    const errEl = document.getElementById('hire-budget-error');
    if (val && val > fl.maxBudget) {
      errEl.textContent = `⚠ Exceeds max budget of $${fmt(fl.maxBudget)}`;
      errEl.classList.remove('hidden');
    } else {
      errEl.classList.add('hidden');
    }
  });
}

/* =============================================
   PORTFOLIO ADD
   ============================================= */
function savePortfolioProject() {
  const title  = document.getElementById('proj-title').value.trim();
  const desc   = document.getElementById('proj-desc').value.trim();
  const skills = document.getElementById('proj-skills').value.trim();
  if (!title) return showToast('Please enter a project title.','error');

  const u   = DB.currentUser;
  const key = 'portfolio_'+u.id;
  const items = DB.get(key)||[];
  items.push({ id:'port_'+Date.now(), title, desc, skills });
  DB.set(key, items);
  closeModal('modal-portfolio');
  showToast('Project added to portfolio!','success');
  renderPortfolio();
}

function saveServiceRate() {
  const rate = parseFloat(document.getElementById('service-rate-input').value);
  const cap  = parseFloat(document.getElementById('max-budget-input').value);
  if (!rate||rate<=0) return showToast('Enter a valid hourly rate.','error');

  const users = DB.getUsers();
  const idx   = users.findIndex(u=>u.id===DB.currentUser.id);
  if (idx!==-1) {
    users[idx].rate = rate;
    if (cap && cap > 0) users[idx].maxBudget = cap;
    DB.saveUsers(users); DB.refreshCurrentUser();
  }
  const msg = document.getElementById('rate-saved-msg');
  msg.classList.remove('hidden');
  setTimeout(()=>msg.classList.add('hidden'),2500);
  showToast('Service rate & budget cap saved!','success');
}

function upgradePlan(plan) {
  const users = DB.getUsers();
  const idx   = users.findIndex(u=>u.id===DB.currentUser.id);
  if (idx!==-1) { users[idx].plan=plan; DB.saveUsers(users); DB.refreshCurrentUser(); }
  showToast(`Upgraded to ${cap(plan)} plan! 🎉`,'success');
  addNotif(`Your plan was upgraded to ${plan}.`);
  renderServices();
}

function handleSponsor(days,price) {
  showToast(`Sponsored for ${days} days ($${price}) – payment simulated! 📣`,'success');
}
window.handleSponsor = handleSponsor;

/* =============================================
   CHAT
   ============================================= */
function openChat(projectId) {
  const projs = DB.getProjects();
  const proj  = projs.find(p=>p.id===projectId);
  if (!proj) return;

  activeChatProjectId = projectId;
  const u = DB.currentUser;

  let otherName, otherInitials;
  if (u.role === 'freelancer') {
    otherName     = proj.clientName;
    otherInitials = initials(proj.clientName);
  } else {
    otherName     = proj.freelancerName;
    otherInitials = initials(proj.freelancerName);
  }

  document.getElementById('chat-avatar').textContent      = otherInitials;
  document.getElementById('chat-with-name').textContent   = otherName;
  document.getElementById('chat-project-label').textContent = `📁 ${proj.name}`;

  renderChatMessages();
  document.getElementById('chat-panel').classList.remove('hidden');
  document.getElementById('chat-backdrop').classList.remove('hidden');
  document.getElementById('chat-input').focus();
}

function closeChat() {
  activeChatProjectId = null;
  document.getElementById('chat-panel')?.classList.add('hidden');
  document.getElementById('chat-backdrop')?.classList.add('hidden');
}

function renderChatMessages() {
  if (!activeChatProjectId) return;
  const msgs  = DB.getChat(activeChatProjectId);
  const u     = DB.currentUser;
  const box   = document.getElementById('chat-messages');

  if (msgs.length === 0) {
    box.innerHTML = '<div class="chat-empty-msg">No messages yet.<br/>Start the conversation! 👋</div>';
    return;
  }

  box.innerHTML = msgs.map(m => {
    const mine = m.senderId === u.id;
    return `
      <div class="chat-bubble-row ${mine?'mine':'theirs'}">
        <div class="chat-sender">${mine?'You':esc(m.senderName)}</div>
        <div class="chat-bubble">${esc(m.text)}</div>
        <div class="chat-time">${timeAgo(m.ts)}</div>
      </div>`;
  }).join('');

  box.scrollTop = box.scrollHeight;
}

function sendChatMessage() {
  const input = document.getElementById('chat-input');
  const text  = input.value.trim();
  if (!text || !activeChatProjectId) return;

  const u = DB.currentUser;
  DB.pushMessage(activeChatProjectId, {
    id:         'msg_'+Date.now(),
    senderId:   u.id,
    senderName: u.name,
    text,
    ts:         Date.now()
  });

  input.value = '';
  renderChatMessages();

  const projs = DB.getProjects();
  const proj  = projs.find(p=>p.id===activeChatProjectId);
  if (proj) addNotif(`New message on project "${proj.name}"`);
}

function timeAgo(ts) {
  const diff = Date.now() - ts;
  if (diff < 60000)   return 'just now';
  if (diff < 3600000) return Math.floor(diff/60000)+'m ago';
  if (diff < 86400000)return Math.floor(diff/3600000)+'h ago';
  return Math.floor(diff/86400000)+'d ago';
}

/* =============================================
   NOTIFICATIONS
   ============================================= */
function addNotif(msg) {
  const n = DB.getNotifs();
  n.unshift({ id:'n_'+Date.now(), msg, read:false, ts:Date.now() });
  DB.saveNotifs(n);
  updateNotifBadge();
}

function updateNotifBadge() {
  const unread = DB.getNotifs().filter(n=>!n.read).length;
  const badge  = document.getElementById('notif-badge');
  if (!badge) return;
  badge.textContent = unread;
  badge.classList.toggle('hidden', unread===0);
}

function renderNotifDropdown() {
  const n    = DB.getNotifs();
  const list = document.getElementById('notif-list');
  if (!list) return;
  list.innerHTML = n.length
    ? n.slice(0,8).map(x=>`<div class="notif-item">${esc(x.msg)}</div>`).join('')
    : '<p class="secondary-text p-10">No new notifications</p>';
  n.forEach(x=>x.read=true);
  DB.saveNotifs(n);
  updateNotifBadge();
}

/* =============================================
   MODALS
   ============================================= */
function openModal(id) { document.getElementById(id)?.classList.remove('hidden'); }
function closeModal(id){ document.getElementById(id)?.classList.add('hidden'); }

function showToast(msg, type='') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className   = 'toast'+(type?' '+type:'');
  t.classList.remove('hidden');
  if (window.toastTimer) clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(()=>t.classList.add('hidden'), 3200);
}

function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', function () {
      const tab  = this.dataset.tab;
      const view = this.closest('.view') || document;
      view.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
      this.classList.add('active');
      view.querySelectorAll('.tab-content').forEach(c=>{ c.classList.remove('active'); c.classList.add('hidden'); });
      const target = document.getElementById(tab+'-list');
      if (target) { target.classList.remove('hidden'); target.classList.add('active'); }
    });
  });
}

/* =============================================
   UTILITIES
   ============================================= */
function fmt(n)     { return Number(n).toLocaleString('en-US'); }
function cap(s)     { return s ? s.charAt(0).toUpperCase()+s.slice(1) : ''; }
function initials(name) { return String(name).split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase(); }
function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function emptyMsg(msg) { return `<div class="empty-state"><p class="secondary-text">${esc(msg)}</p></div>`; }
function hash(s) { let h=0; for(let i=0;i<s.length;i++) h=((h<<5)-h)+s.charCodeAt(i); return h; }

/* =============================================
   EVENT WIRING
   ============================================= */
document.addEventListener('DOMContentLoaded', () => {
  DB.init();
  applyTheme(DB.get('theme') || 'dark');

  /* ── Auth Tabs ── */
  document.getElementById('tab-signin').addEventListener('click', () => {
    document.querySelector('#form-signin').classList.remove('hidden');
    document.querySelector('#form-signup').classList.add('hidden');
    document.getElementById('tab-signin').classList.add('active');
    document.getElementById('tab-signup').classList.remove('active');
  });

  document.getElementById('tab-signup').addEventListener('click', () => {
    document.querySelector('#form-signup').classList.remove('hidden');
    document.querySelector('#form-signin').classList.add('hidden');
    document.getElementById('tab-signup').classList.add('active');
    document.getElementById('tab-signin').classList.remove('active');
  });

  document.getElementById('go-signup').addEventListener('click', e => {
    e.preventDefault();
    document.getElementById('tab-signup').click();
  });

  document.getElementById('go-signin').addEventListener('click', e => {
    e.preventDefault();
    document.getElementById('tab-signin').click();
  });

  /* ── Role Picker ── */
  document.querySelectorAll('.role-picker-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.role-picker-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      selectedSignUpRole = card.dataset.role;

      const titleGroup = document.getElementById('reg-title-group');
      if (selectedSignUpRole === 'freelancer') {
        titleGroup.classList.remove('hidden');
      } else {
        titleGroup.classList.add('hidden');
      }
    });
  });

  /* ── Login ── */
  document.getElementById('btn-login').addEventListener('click', () => {
    const email = document.getElementById('login-email').value.trim();
    const pw    = document.getElementById('login-password').value;
    const err   = document.getElementById('login-error');
    const res   = login(email, pw);
    if (!res.ok) { err.textContent=res.msg; err.classList.remove('hidden'); }
    else         { err.classList.add('hidden'); bootApp(res.user); }
  });

  document.getElementById('login-password').addEventListener('keydown', e => {
    if (e.key==='Enter') document.getElementById('btn-login').click();
  });

  /* ── Sign Up ── */
  document.getElementById('btn-signup').addEventListener('click', () => {
    const name    = document.getElementById('reg-name').value.trim();
    const email   = document.getElementById('reg-email').value.trim();
    const pw      = document.getElementById('reg-password').value;
    const pwConf  = document.getElementById('reg-confirm').value;
    const err     = document.getElementById('signup-error');
    const success = document.getElementById('signup-success');

    err.classList.add('hidden');
    success.classList.add('hidden');

    const res = signup(name, email, pw, pwConf, selectedSignUpRole);
    if (!res.ok) {
      err.textContent = res.msg;
      err.classList.remove('hidden');
    } else {
      success.textContent = '✓ Account created! Logging you in...';
      success.classList.remove('hidden');
      setTimeout(() => bootApp(res.user), 1500);
    }
  });

  document.getElementById('reg-confirm').addEventListener('keydown', e => {
    if (e.key==='Enter') document.getElementById('btn-signup').click();
  });

  /* ── Password eyes ── */
  document.getElementById('toggle-pw').addEventListener('click', () => {
    const inp = document.getElementById('login-password');
    inp.type = inp.type==='password'?'text':'password';
  });

  document.getElementById('toggle-reg-pw').addEventListener('click', () => {
    const inp = document.getElementById('reg-password');
    inp.type = inp.type==='password'?'text':'password';
  });

  /* ── Demo cards ── */
  document.querySelectorAll('.demo-card').forEach(card => {
    card.addEventListener('click', () => {
      const res = login(card.dataset.email, card.dataset.pw);
      if (res.ok) bootApp(res.user);
      else {
        document.getElementById('login-error').textContent = res.msg;
        document.getElementById('login-error').classList.remove('hidden');
      }
    });
  });

  /* ── Theme ── */
  document.getElementById('btn-theme-toggle').addEventListener('click', toggleTheme);

  /* ── Logout ── */
  document.getElementById('btn-logout').addEventListener('click', logout);

  /* ── Portfolio ── */
  document.getElementById('btn-save-rate').addEventListener('click', saveServiceRate);
  document.getElementById('btn-add-first-project')?.addEventListener('click', ()=>openModal('modal-portfolio'));
  document.getElementById('btn-add-portfolio-project')?.addEventListener('click', ()=>openModal('modal-portfolio'));
  document.getElementById('btn-save-portfolio-project').addEventListener('click', savePortfolioProject);

  /* ── Services ── */
  document.getElementById('btn-plan-gold')?.addEventListener('click',     ()=>upgradePlan('gold'));
  document.getElementById('btn-plan-platinum')?.addEventListener('click', ()=>upgradePlan('platinum'));
  document.getElementById('btn-plan-basic')?.addEventListener('click',    ()=>upgradePlan('basic'));

  /* ── Hire ── */
  document.getElementById('btn-confirm-hire').addEventListener('click', confirmHire);
  wireBudgetCapLive();

  /* ── Modals ── */
  document.querySelectorAll('.modal-close, [data-modal]').forEach(btn => {
    btn.addEventListener('click', () => { if(btn.dataset.modal) closeModal(btn.dataset.modal); });
  });
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => { if(e.target===overlay) overlay.classList.add('hidden'); });
  });

  /* ── Chat ── */
  document.getElementById('btn-close-chat').addEventListener('click', closeChat);
  document.getElementById('chat-backdrop').addEventListener('click', closeChat);
  document.getElementById('btn-send-chat').addEventListener('click', sendChatMessage);
  document.getElementById('chat-input').addEventListener('keydown', e => {
    if (e.key==='Enter' && !e.shiftKey) { e.preventDefault(); sendChatMessage(); }
  });

  /* ── Notifications ── */
  document.querySelector('.bell-icon')?.addEventListener('click', e => {
    e.stopPropagation();
    const dd = document.getElementById('notif-dropdown');
    dd.classList.toggle('hidden');
    if (!dd.classList.contains('hidden')) renderNotifDropdown();
  });
  document.addEventListener('click', () => document.getElementById('notif-dropdown')?.classList.add('hidden'));

  /* ── Tabs ── */
  initTabs();

  /* ── Auto-login ── */
  const saved = DB.loadCurrentUser();
  if (saved && saved.role !== 'admin') bootApp(saved); else showPage('page-login');
});

/* Expose globals */
window.openHireModal    = openHireModal;
window.submitDelivery   = submitDelivery;
window.deleteFreelancer = deleteFreelancer;
window.openChat         = openChat;
