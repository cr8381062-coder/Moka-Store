// ====== Moka Store - Admin Dashboard ======

// Must match index.html credentials
const ADMIN_USER = "admin";
let ADMIN_PASS = localStorage.getItem("moka_admin_pass") || "moka2026";

// ====== FULL OWNER (أعلى صلاحية) ======
const OWNER_EMAIL = "cr8381062@gmail.com";   // الإيميل صاحب الملكية الكاملة
const DISCORD_LINK = "https://discord.gg/qgETDPeRUc";
const GOOGLE_CLIENT_ID = "REPLACE_WITH_YOUR_CLIENT_ID.apps.googleusercontent.com"; // ضع Client ID هنا

let products = loadData("moka_products", null) || [...DEFAULT_PRODUCTS];
let orders = loadData("moka_orders", []) || [];
let users = loadData("moka_users", []) || [];
let messages = loadData("moka_messages", []) || [];
let adminEmails = loadData("moka_admins", []) || [];
const CURRENCY = "ر.س";
const STATUS_KEYS = {
  pending: "قيد الانتظار",
  confirmed: "مؤكد",
  processing: "قيد المعالجة",
  completed: "مكتمل",
  delivered: "تم التسليم",
  cancelled: "ملغي"
};

function loadData(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return fallback; }
}
function saveData(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = String(str ?? '');
  return div.innerHTML;
}

// ====== AUTH ======
function enterDashboard() {
  document.getElementById('adminLogin').style.display = 'none';
  document.getElementById('adminDash').style.display = 'flex';
  sessionStorage.setItem('moka_admin_session', '1');
  // عرض اسم الداخل (المالك إن وُجد)
  const cur = loadData("moka_current_user", null);
  const nameEl = document.getElementById('topbarName');
  if (nameEl) nameEl.textContent = (cur && cur.name) ? (cur.isOwner ? cur.name + ' ⭐' : cur.name) : 'المدير';
  renderAll();
  applyRoleUI();
}

function adminLogin() {
  const u = document.getElementById('adminLoginUser').value.trim();
  const p = document.getElementById('adminLoginPass').value;
  const msg = document.getElementById('adminLoginMsg');
  adminEmails = loadData("moka_admins", []) || [];
  users = loadData("moka_users", []) || [];

  // تسجيل الدخول بحساب المالك بالبريد وكلمة المرور (بشرط تطابق إيميل الملكية)
  const ownerAccount = users.find(uu => uu.email === OWNER_EMAIL);
  if (u.toLowerCase() === OWNER_EMAIL && ownerAccount && p !== '' && (ownerAccount.password === p || p === ADMIN_PASS)) {
    enterDashboard();
    return;
  }
  if (u === ADMIN_USER && p === ADMIN_PASS) {
    enterDashboard();
    return;
  }
  // تسجيل دخول أي مدير مساعد (أُضيف من المالك) بكلمة مروره الشخصية
  const adminUser = users.find(uu =>
    (uu.username === u || (uu.email && uu.email.toLowerCase() === u.toLowerCase())) &&
    uu.password === p &&
    isAdminEmail(uu.email));
  if (adminUser) {
    localStorage.setItem('moka_current_user', JSON.stringify({ name: adminUser.username, email: adminUser.email, isAdmin: true, isOwner: false }));
    enterDashboard();
  } else {
    msg.textContent = 'اسم المستخدم أو كلمة المرور غير صحيحة';
  }
}

// ====== GOOGLE LOGIN (Owner / Admin) ======
function handleCredentialResponse(response) {
  try {
    const payload = JSON.parse(decodeURIComponent(escape(atob(response.credential.split('.')[1]))));
    const email = (payload.email || '').toLowerCase();
    adminEmails = loadData("moka_admins", []) || [];
    const isOwner = email === OWNER_EMAIL;
    const isAdmin = isOwner || isAdminEmail(email);
    if (isAdmin) {
      localStorage.setItem('moka_current_user', JSON.stringify({
        name: payload.name || (isOwner ? 'المالك' : email), email: payload.email, isAdmin: true, isOwner: isOwner, provider: 'google', picture: payload.picture || ''
      }));
      enterDashboard();
    } else {
      document.getElementById('adminLoginMsg').textContent = 'هذا الحساب ليس مديراً في المتجر';
    }
  } catch (err) {
    document.getElementById('adminLoginMsg').textContent = 'تعذر تسجيل الدخول عبر جوجل';
  }
}

function initGoogleAdminButton() {
  if (typeof google === 'undefined' || !GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.startsWith('REPLACE_WITH')) return;
  const btn = document.getElementById('googleAdminBtn');
  if (!btn) return;
  try {
    google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleCredentialResponse });
    google.accounts.id.renderButton(btn, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with' });
  } catch (e) {}
}

function goToStore() {
  sessionStorage.removeItem('moka_admin_session');
  // الرجوع إلى المتجر بحسب المسار إن وُجد
  const base = document.querySelector('base');
  const storeUrl = base && base.href ? base.href + 'index.html' : 'index.html';
  window.location.href = storeUrl;
}

function logoutAdmin() {
  sessionStorage.removeItem('moka_admin_session');
  if (confirm('هل تريد تسجيل الخروج؟')) {
    location.href = 'index.html';
  }
}

// ====== TOAST ======
let toastTimer;
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}

// ====== TABS ======
function switchTab(tab, btn) {
  document.querySelectorAll('.nav-item[data-tab]').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  const titles = { overview: 'نظرة عامة', products: 'المنتجات', orders: 'الطلبات', users: 'العملاء', messages: 'الرسائل', settings: 'الإعدادات' };
  document.getElementById('tabTitle').textContent = titles[tab];
}

// ====== RENDER ALL ======
function renderAll() {
  products = loadData("moka_products", null) || [...DEFAULT_PRODUCTS];
  orders = loadData("moka_orders", []) || [];
  users = loadData("moka_users", []) || [];
  messages = loadData("moka_messages", []) || [];
  renderOverview();
  renderProducts();
  renderOrdersBoard();
  renderUsers();
  renderMessages();
  adminEmails = loadData("moka_admins", []) || [];
  renderAdmins();
}

// ====== GLOBAL SEARCH ======
function adminSearch(value) {
  const q = (value || '').trim().toLowerCase();
  const normalize = (s) => String(s || '').toLowerCase();

  // البحث في المنتجات
  if (canManageProducts()) {
    const prods = !q ? products : products.filter(p =>
      normalize(p.name).includes(q) || normalize(p.category).includes(q));
    document.getElementById('productsTbody').innerHTML = prods.length ? prods.map(p => `
      <tr>
        <td><div class="pname"><div class="pname-icon"><i class="fa-solid ${escapeHTML(p.icon || 'fa-box')}"></i></div>${escapeHTML(p.name)}</div></td>
        <td>${escapeHTML(p.category)}</td>
        <td class="price">${p.price} ${CURRENCY}</td>
        <td>${p.stock ?? 0}</td>
        <td><span class="badge ${p.featured ? 'yes' : 'no'}">${p.featured ? 'مميز' : 'عادي'}</span></td>
        <td><div class="action-btns">
          <button class="icon-btn edit" title="تعديل" onclick="openProductForm(${p.id})"><i class="fa-solid fa-pen"></i></button>
          <button class="icon-btn del" title="حذف" onclick="deleteProduct(${p.id})"><i class="fa-solid fa-trash"></i></button>
        </div></td>
      </tr>`).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--text-dim);padding:30px;">لا توجد نتائج</td></tr>';
  }

  // البحث في الطلبات
  const ords = !q ? orders : orders.filter(o =>
    normalize(o.id).includes(q) || normalize(o.userId).includes(q));
  const byStatus = (s) => ords.filter(o => o.status === s).map(orderCard).join('') || '<p style="color:var(--text-dim);font-size:13px;text-align:center;">لا توجد طلبات</p>';
  document.getElementById('boardPending').innerHTML = byStatus('pending');
  document.getElementById('boardProcessing').innerHTML = byStatus('processing');
  document.getElementById('boardCompleted').innerHTML = byStatus('completed') + byStatus('delivered');
  document.getElementById('boardCancelled').innerHTML = byStatus('cancelled');

  // البحث في العملاء
  const us = !q ? users : users.filter(u =>
    normalize(u.username).includes(q) || normalize(u.email).includes(q));
  const ubody = document.getElementById('usersTbody');
  ubody.innerHTML = us.length ? us.map(u => {
    const userOrders = orders.filter(o => o.userId === u.username);
    const total = userOrders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + (o.total || 0), 0);
    return `<tr>
      <td><div class="pname"><div class="pname-icon"><i class="fa-solid fa-user"></i></div>${escapeHTML(u.username)}</div></td>
      <td>${escapeHTML(u.email)}</td>
      <td>${userOrders.length}</td>
      <td class="price">${total} ${CURRENCY}</td>
    </tr>`;
  }).join('') : '<tr><td colspan="4" style="text-align:center;color:var(--text-dim);padding:30px;">لا توجد نتائج</td></tr>';
}

// ====== OVERVIEW ======
function renderOverview() {
  document.getElementById('ovProducts').textContent = products.length;
  document.getElementById('ovOrders').textContent = orders.length;
  document.getElementById('ovUsers').textContent = users.length;
  const revenue = orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + (o.total || 0), 0);
  document.getElementById('ovRevenue').textContent = revenue + ' ' + CURRENCY;

  document.getElementById('ovPending').textContent = orders.filter(o => o.status === 'pending').length;
  document.getElementById('ovCompleted').textContent = orders.filter(o => o.status === 'completed' || o.status === 'delivered').length;
  document.getElementById('ovCancelled').textContent = orders.filter(o => o.status === 'cancelled').length;
  document.getElementById('ovProcessing').textContent = orders.filter(o => o.status === 'processing').length;

  const recent = [...orders].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  document.getElementById('ovRecentOrders').innerHTML = recent.length ? recent.map(o => `
    <div class="recent-item">
      <div>
        <div class="rid"><i class="fa-solid fa-receipt"></i> ${o.id}</div>
        <div class="ridate">${new Date(o.date).toLocaleDateString('ar-SA')}</div>
      </div>
      <div class="rprice">${o.total} ${CURRENCY}</div>
    </div>
  `).join('') : '<p style="color:var(--text-dim)">لا توجد طلبات بعد.</p>';
}

// ====== PRODUCTS ======
function renderProducts() {
  document.getElementById('productsTbody').innerHTML = products.length ? products.map(p => `
    <tr>
      <td><div class="pname"><div class="pname-icon"><i class="fa-solid ${escapeHTML(p.icon || 'fa-box')}"></i></div>${escapeHTML(p.name)}</div></td>
      <td>${escapeHTML(p.category)}</td>
      <td class="price">${p.price} ${CURRENCY}</td>
      <td>${p.stock ?? 0}</td>
      <td><span class="badge ${p.featured ? 'yes' : 'no'}">${p.featured ? 'مميز' : 'عادي'}</span></td>
      <td><div class="action-btns">
        <button class="icon-btn edit" title="تعديل" onclick="openProductForm(${p.id})"><i class="fa-solid fa-pen"></i></button>
        <button class="icon-btn del" title="حذف" onclick="deleteProduct(${p.id})"><i class="fa-solid fa-trash"></i></button>
      </div></td>
    </tr>
  `).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--text-dim);padding:30px;">لا توجد منتجات</td></tr>';
}

function openProductForm(id = null) {
  if (!canManageProducts()) { showToast('لا تملك صلاحية إدارة المنتجات', 'error'); return; }
  document.getElementById('productFormTitle').textContent = id ? 'تعديل المنتج' : 'إضافة منتج جديد';
  const formModal = document.getElementById('productFormModal');
  formModal.classList.add('show');

  if (id) {
    const p = products.find(x => x.id === id);
    document.getElementById('pfId').value = p.id;
    document.getElementById('pfName').value = p.name;
    document.getElementById('pfCategory').value = p.category;
    document.getElementById('pfPrice').value = p.price;
    document.getElementById('pfStock').value = p.stock || 0;
    document.getElementById('pfIcon').value = p.icon || 'fa-box';
    document.getElementById('pfDesc').value = p.description;
    document.getElementById('pfFeatures').value = (p.features || []).join(', ');
    document.getElementById('pfFeatured').checked = p.featured;
  } else {
    document.getElementById('pfId').value = '';
    document.getElementById('pfName').value = '';
    document.getElementById('pfCategory').value = '';
    document.getElementById('pfPrice').value = '';
    document.getElementById('pfStock').value = '';
    document.getElementById('pfIcon').value = 'fa-box';
    document.getElementById('pfDesc').value = '';
    document.getElementById('pfFeatures').value = '';
    document.getElementById('pfFeatured').checked = false;
  }
}
function closeProductForm() { document.getElementById('productFormModal').classList.remove('show'); }

function saveProduct() {
  if (!canManageProducts()) { showToast('لا تملك صلاحية إدارة المنتجات', 'error'); return; }
  const id = document.getElementById('pfId').value;
  const name = document.getElementById('pfName').value.trim();
  const category = document.getElementById('pfCategory').value.trim();
  const price = parseFloat(document.getElementById('pfPrice').value);
  const stock = parseInt(document.getElementById('pfStock').value) || 0;
  const icon = document.getElementById('pfIcon').value.trim() || 'fa-box';
  const desc = document.getElementById('pfDesc').value.trim();
  const features = document.getElementById('pfFeatures').value.split(',').map(f => f.trim()).filter(Boolean);
  const featured = document.getElementById('pfFeatured').checked;

  if (!name || !category || isNaN(price)) { showToast('يرجى إدخال اسم، تصنيف، وسعر صحيح', 'error'); return; }

  if (id) {
    const p = products.find(x => x.id == id);
    Object.assign(p, { name, category, price, stock, icon, description: desc, features, featured });
  } else {
    const newId = products.length ? Math.max(...products.map(p => p.id)) + 1 : 1;
    products.push({ id: newId, name, category, price, stock, icon, description: desc, features, featured });
  }
  saveData('moka_products', products);
  closeProductForm();
  renderProducts();
  renderOverview();
  showToast('تم حفظ المنتج بنجاح', 'success');
}

function deleteProduct(id) {
  if (!canManageProducts()) { showToast('لا تملك صلاحية إدارة المنتجات', 'error'); return; }
  if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;
  products = products.filter(p => p.id !== id);
  saveData('moka_products', products);
  renderProducts();
  renderOverview();
  showToast('تم حذف المنتج', 'success');
}

// ====== ORDERS ======
function orderCard(o) {
  return `
    <div class="board-order">
      <div class="boid">${o.id}</div>
      <div class="bouser"><i class="fa-solid fa-user"></i> ${escapeHTML(o.userId || 'ضيف')}</div>
      <div class="boitems">${o.items.map(i => `${escapeHTML(i.name)} ×${i.qty}`).join('، ')}</div>
      <div class="boprice">${o.total} ${CURRENCY}</div>
      <div class="board-actions">${orderActions(o)}</div>
    </div>`;
}

function orderActions(o) {
  // الأدمن (رتبة admin) يشاهد الطلبات فقط دون أي أزرار إجراء
  if (!canUpdateOrderStatus()) return '';
  let btns = '';
  if (o.status === 'pending' || o.status === 'confirmed') {
    btns += `<button class="board-btn advance" onclick="setOrderStatus('${o.id}','processing')"><i class="fa-solid fa-play"></i> بدء المعالجة</button>`;
    btns += `<button class="board-btn cancel" onclick="setOrderStatus('${o.id}','cancelled')"><i class="fa-solid fa-ban"></i> إلغاء</button>`;
  } else if (o.status === 'processing') {
    btns += `<button class="board-btn deliver" onclick="setOrderStatus('${o.id}','delivered')"><i class="fa-solid fa-truck"></i> تم التسليم</button>`;
    btns += `<button class="board-btn cancel" onclick="setOrderStatus('${o.id}','cancelled')"><i class="fa-solid fa-ban"></i> إلغاء</button>`;
  } else if (o.status === 'cancelled') {
    btns += `<button class="board-btn reactivate" onclick="setOrderStatus('${o.id}','pending')"><i class="fa-solid fa-rotate"></i> إعادة تفعيل</button>`;
  } else if (o.status === 'delivered') {
    btns += `<button class="board-btn advance" onclick="setOrderStatus('${o.id}','completed')"><i class="fa-solid fa-check"></i> تأكيد كتم</button>`;
  }
  return btns;
}

function setOrderStatus(id, status) {
  const o = orders.find(x => x.id === id);
  if (o) {
    o.status = status;
    o.statusHistory = o.statusHistory || [];
    o.statusHistory.push({ status, date: new Date().toISOString() });
    saveData('moka_orders', orders);
    renderOrdersBoard();
    renderOverview();
    showToast('تم تحديث حالة الطلب', 'success');
  }
}

function renderOrdersBoard() {
  const byStatus = (s) => orders.filter(o => o.status === s).map(orderCard).join('') || '<p style="color:var(--text-dim);font-size:13px;text-align:center;">لا توجد طلبات</p>';
  document.getElementById('boardPending').innerHTML = byStatus('pending');
  document.getElementById('boardProcessing').innerHTML = byStatus('processing');
  document.getElementById('boardCompleted').innerHTML = byStatus('completed') + byStatus('delivered');
  document.getElementById('boardCancelled').innerHTML = byStatus('cancelled');
}

// ====== USERS ======
function renderUsers() {
  const tbody = document.getElementById('usersTbody');
  if (!users.length) { tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-dim);padding:30px;">لا يوجد عملاء مسجلون</td></tr>'; return; }
  tbody.innerHTML = users.map(u => {
    const userOrders = orders.filter(o => o.userId === u.username);
    const total = userOrders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + (o.total || 0), 0);
    return `<tr>
      <td><div class="pname"><div class="pname-icon"><i class="fa-solid fa-user"></i></div>${escapeHTML(u.username)}</div></td>
      <td>${escapeHTML(u.email)}</td>
      <td>${userOrders.length}</td>
      <td class="price">${total} ${CURRENCY}</td>
    </tr>`;
  }).join('');
}

// ====== MESSAGES ======
function renderMessages() {
  const el = document.getElementById('messagesList');
  if (!messages.length) { el.innerHTML = '<p style="color:var(--text-dim);padding:20px;">لا توجد رسائل.</p>'; return; }
  el.innerHTML = [...messages].reverse().map((m, i) => `
    <div class="msg-card">
      <div class="msg-head"><b><i class="fa-solid fa-user"></i> ${escapeHTML(m.name)}</b><span>${new Date(m.date).toLocaleString('ar-SA')}</span></div>
      <div class="msg-body"><i class="fa-solid fa-envelope" style="color:var(--primary-light);margin-left:6px;"></i>${escapeHTML(m.email)}<br>${escapeHTML(m.body)}</div>
      <button class="msg-delete" onclick="deleteMessage(${i})"><i class="fa-solid fa-trash"></i> حذف الرسالة</button>
    </div>
  `).join('');
}

function deleteMessage(index) {
  const realIdx = messages.length - 1 - index;
  messages.splice(realIdx, 1);
  saveData('moka_messages', messages);
  renderMessages();
  showToast('تم حذف الرسالة');
}

// ====== SETTINGS ======
function changeAdminPass() {
  const p1 = document.getElementById('newAdminPass').value;
  const p2 = document.getElementById('newAdminPass2').value;
  const msg = document.getElementById('passMsg');
  if (!p1 || p1.length < 6) { msg.textContent = 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'; return; }
  if (p1 !== p2) { msg.textContent = 'كلمتا المرور غير متطابقتين'; return; }
  localStorage.setItem('moka_admin_pass', p1);
  ADMIN_PASS = p1;
  msg.textContent = 'تم تغيير كلمة المرور بنجاح';
  msg.style.color = 'var(--success)';
  document.getElementById('newAdminPass').value = '';
  document.getElementById('newAdminPass2').value = '';
}

function resetStore() {
  if (!confirm('سيتم حذف جميع البيانات وإعادة المتجر للوضع الافتراضي. هل أنت متأكد؟')) return;
  localStorage.removeItem('moka_products');
  localStorage.removeItem('moka_orders');
  localStorage.removeItem('moka_users');
  localStorage.removeItem('moka_messages');
  localStorage.removeItem('moka_cart');
  localStorage.removeItem('moka_admins');
  location.reload();
}

// ====== ADMIN MANAGEMENT (إدارة الأدمنز) ======
// بيانات الأدمنز: قائمة { email, role } ; role = 'supervisor' | 'admin'
// المالك (owner) دائماً صاحب كل الصلاحيات ولا يظهر في القائمة

const ROLE_OWNER = 'owner';
const ROLE_SUPERVISOR = 'supervisor';
const ROLE_ADMIN = 'admin';

function isOwnerEmail(email) { return email && email.toLowerCase() === OWNER_EMAIL; }

function getAdminRole(email) {
  if (!email) return null;
  const e = email.toLowerCase();
  if (e === OWNER_EMAIL) return ROLE_OWNER;
  const rec = adminEmails.find(a => a.email === e);
  return rec ? rec.role : null;
}

function isAdminEmail(email) {
  return getAdminRole(email) !== null;
}

// ====== صلاحيات وفق الرتبة ======
// المالك: كل شيء
// السوبر فايزر: كل شيء عدا تعديل الأسعار / إضافة / تعديل المنتجات
// الأدمن: يشوف الطلبات فقط
function getCurrentRole() {
  const cur = loadData("moka_current_user", null);
  if (cur && cur.isOwner) return ROLE_OWNER;
  return getAdminRole(cur ? cur.email : null);
}

function canManageProducts() {
  const r = getCurrentRole();
  return r === ROLE_OWNER;
}
function canViewOrders() {
  const r = getCurrentRole();
  return r === ROLE_OWNER || r === ROLE_SUPERVISOR || r === ROLE_ADMIN;
}
function canUpdateOrderStatus() {
  const r = getCurrentRole();
  return r === ROLE_OWNER || r === ROLE_SUPERVISOR;
}
function canViewUsers() {
  const r = getCurrentRole();
  return r === ROLE_OWNER || r === ROLE_SUPERVISOR;
}
function canManageSettings() {
  return getCurrentRole() === ROLE_OWNER;
}

// ====== تطبيق صلاحيات الرتبة على واجهة لوحة الإدارة ======
function applyRoleUI() {
  const role = getCurrentRole();

  // التحكم في أزرار القائمة الجانبية حسب الرتبة
  const navBtns = { products: canManageProducts(), users: canViewUsers(), settings: canManageSettings() };
  document.querySelectorAll('.sidebar-nav .nav-item[data-tab]').forEach(btn => {
    const tab = btn.dataset.tab;
    if (tab in navBtns) {
      btn.style.display = navBtns[tab] ? '' : 'none';
    }
  });

  // زر إضافة منتج (للمالك فقط)
  const addBtn = document.querySelector('[data-add-product]');
  if (addBtn) addBtn.style.display = canManageProducts() ? '' : 'none';

  // لو ما يملك صلاحية تبويب الحالي، وجّهه للطلبات
  if (role === ROLE_ADMIN) {
    const activeTab = document.querySelector('.nav-item.active[data-tab]');
    const tab = activeTab ? activeTab.dataset.tab : '';
    if (tab !== 'orders') {
      const ordersBtn = document.querySelector('.nav-item[data-tab="orders"]');
      if (ordersBtn) switchTab('orders', ordersBtn);
    }
  }
}

function addAdminFromUsers() {
  const email = (document.getElementById('adminPick').value || '').trim().toLowerCase();
  const role = document.getElementById('adminPickRole').value;
  if (!email) { showToast('يرجى إدخال البريد الإلكتروني', 'error'); return; }
  if (!/^\S+@\S+\.\S+$/.test(email)) { showToast('البريد الإلكتروني غير صحيح', 'error'); return; }
  if (isOwnerEmail(email)) { showToast('هذا البريد هو المالك أصلاً', 'error'); return; }
  if (isAdminEmail(email)) { showToast('هذا البريد مدير بالفعل', 'error'); return; }
  // يجب أن يكون مسجّلاً في المتجر
  const u = users.find(x => x.email && x.email.toLowerCase() === email);
  if (!u) { showToast('هذا البريد غير مسجّل في المتجر', 'error'); return; }
  assignAdminRole(email, role);
  renderAdmins();
  document.getElementById('adminPick').value = '';
  showToast('تمت إضافة المدير بنجاح', 'success');
}

// إسناد رتبة لمدير
function assignAdminRole(email, role) {
  adminEmails = adminEmails.filter(a => a.email !== email.toLowerCase());
  adminEmails.push({ email: email.toLowerCase(), role: role || ROLE_ADMIN });
  saveData('moka_admins', adminEmails);
  const u = users.find(x => x.email && x.email.toLowerCase() === email.toLowerCase());
  if (u) {
    u.isAdmin = true;
    u.role = role || ROLE_ADMIN;
    saveData('moka_users', users);
  }
}

function changeAdminRole(email, newRole) {
  const rec = adminEmails.find(a => a.email === email.toLowerCase());
  if (rec) {
    rec.role = newRole;
    saveData('moka_admins', adminEmails);
    const u = users.find(x => x.email && x.email.toLowerCase() === email.toLowerCase());
    if (u) { u.role = newRole; saveData('moka_users', users); }
    renderAdmins();
    showToast('تم تحديث رتبة المدير', 'success');
  }
}

function removeAdmin(email) {
  if (isOwnerEmail(email)) { showToast('لا يمكن إزالة المالك', 'error'); return; }
  adminEmails = adminEmails.filter(a => a.email !== email.toLowerCase());
  saveData('moka_admins', adminEmails);
  const u = users.find(x => x.email && x.email.toLowerCase() === email.toLowerCase());
  if (u) { u.isAdmin = false; u.role = null; saveData('moka_users', users); }
  renderAdmins();
  showToast('تمت إزالة المدير', 'success');
}

// ====== رتب الأدمنز ======
const ROLE_LABELS = { [ROLE_OWNER]: 'المالك', [ROLE_SUPERVISOR]: 'سوبر فايزر', [ROLE_ADMIN]: 'أدمن' };

function renderAdmins() {
  const el = document.getElementById('adminsList');
  if (!el) return;
  const entries = [];
  // المالك أولاً دائماً
  entries.push({ name: 'المالك', email: OWNER_EMAIL, role: ROLE_OWNER });
  adminEmails.forEach(rec => {
    const u = users.find(x => x.email && x.email.toLowerCase() === rec.email);
    entries.push({ name: (u && u.username) || rec.email, email: rec.email, role: rec.role });
  });
  el.innerHTML = entries.map(a => `
    <div class="admin-item">
      <div>
        <div class="aname">
          ${a.role === ROLE_OWNER ? '<i class="fa-solid fa-crown"></i>' : a.role === ROLE_SUPERVISOR ? '<i class="fa-solid fa-user-gear"></i>' : '<i class="fa-solid fa-user-shield"></i>'}
          ${escapeHTML(a.name)}
          <span class="role-tag ${a.role}">${ROLE_LABELS[a.role] || a.role}</span>
        </div>
        <div class="aemail">${escapeHTML(a.email)}</div>
      </div>
      <div class="admin-actions">
        ${a.role === ROLE_OWNER ? '' : `
          <select class="role-select${a.role === ROLE_SUPERVISOR ? ' sup' : ''}" onchange="changeAdminRole('${escapeHTML(a.email)}',this.value)">
            <option value="${ROLE_SUPERVISOR}" ${a.role === ROLE_SUPERVISOR ? 'selected' : ''}>سوبر فايزر</option>
            <option value="${ROLE_ADMIN}" ${a.role === ROLE_ADMIN ? 'selected' : ''}>أدمن</option>
          </select>
          <button class="admin-del" onclick="removeAdmin('${escapeHTML(a.email)}')" title="إزالة"><i class="fa-solid fa-user-minus"></i></button>`}
      </div>
    </div>
  `).join('');
}

// ====== INIT ======
document.addEventListener('DOMContentLoaded', () => {
  initGoogleAdminButton();
  // Auto login if already admin in store
  const cur = loadData("moka_current_user", null);
  const adminSession = sessionStorage.getItem("moka_admin_session");
  if (cur && cur.isAdmin && adminSession === "1") {
    document.getElementById('adminLogin').style.display = 'none';
    document.getElementById('adminDash').style.display = 'flex';
    renderAll();
    applyRoleUI();
  }
});
