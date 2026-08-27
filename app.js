// ====== Moka Store - Main App ======

// ====== ADMIN CREDENTIALS ======
const ADMIN_USER = "admin";
const ADMIN_PASS = "moka2026";

// ====== FULL OWNER (أعلى صلاحية) ======
const OWNER_EMAIL = "cr8381062@gmail.com";   // الإيميل صاحب الملكية الكاملة
const DISCORD_LINK = "https://discord.gg/qgETDPeRUc";
const GOOGLE_CLIENT_ID = "REPLACE_WITH_YOUR_CLIENT_ID.apps.googleusercontent.com"; // ضع Client ID هنا

// ====== STATE ======
let products = loadData("moka_products", null) || [...DEFAULT_PRODUCTS];
let cart = loadData("moka_cart", []) || [];
let users = loadData("moka_users", []) || [];
let orders = loadData("moka_orders", []) || [];
let currentUser = loadData("moka_current_user", null) || null;
let currentCategory = "all";

// ====== STORAGE HELPERS ======
function loadData(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return fallback; }
}
function saveData(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

// Currency formatting
const CURRENCY = "ر.س";

// ====== ADMIN ======
function openAdmin() {
  if (!currentUser || !currentUser.isAdmin) {
    showToast('هذه الصفحة مخصصة للمدير فقط', 'error');
    return;
  }
  // Mark admin session so admin.html auto-authenticates
  sessionStorage.setItem('moka_admin_session', '1');
  window.location.href = 'admin.html';
}
function openAdminLink() { window.location.href = 'admin.html'; }

// ====== NAVIGATION ======
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelectorAll('.nav-links a').forEach(a => {
    a.classList.toggle('active', a.dataset.page === page);
  });
  const navLinks = document.getElementById('navLinks');
  navLinks.classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (page === 'shop') renderShop();
  if (page === 'orders') renderOrders();
}

function toggleMenu() {
  document.getElementById('navLinks').classList.toggle('open');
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

// ====== RENDER PRODUCTS ======
function productHTML(p, isCard = true) {
  return `
    <div class="product-card${p.featured ? ' featured' : ''}">
      <div class="product-thumb"><i class="fa-solid ${p.icon || 'fa-box'}"></i></div>
      <div class="product-body">
        <span class="product-cat">${escapeHTML(p.category)}</span>
        <h3 class="product-title">${escapeHTML(p.name)}</h3>
        <p class="product-desc">${escapeHTML(p.description)}</p>
        <div class="product-footer">
          <span class="product-price">${p.price} <small>${CURRENCY}</small></span>
          <button class="add-cart" title="أضف للسلة" onclick="event.stopPropagation();openProduct(${p.id});"><i class="fa-solid fa-eye"></i></button>
        </div>
      </div>
    </div>`;
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = String(str ?? '');
  return div.innerHTML;
}

function renderFeatured() {
  const feats = products.filter(p => p.featured).slice(0, 4);
  document.getElementById('featuredProducts').innerHTML =
    feats.length ? feats.map(productHTML).join('') :
    '<p class="no-products">لا توجد منتجات بعد.</p>';
}

function renderShop() {
  const shopEl = document.getElementById('allProducts');
  const catEl = document.getElementById('categoryFilter');
  const noEl = document.getElementById('noProducts');

  // Build category filter
  const cats = [...new Set(products.map(p => p.category))];
  catEl.innerHTML = cats.map(c =>
    `<button class="filter-btn${currentCategory === c ? ' active' : ''}" data-cat="${c}" onclick="filterShop('${c}',this)">${c}</button>`
  ).join('');

  const query = (document.getElementById('searchInput').value || '').toLowerCase();
  let filtered = [...products];
  if (currentCategory !== 'all') filtered = filtered.filter(p => p.category === currentCategory);
  if (query) filtered = filtered.filter(p => p.name.toLowerCase().includes(query) || p.category.toLowerCase().includes(query));

  shopEl.innerHTML = filtered.map(productHTML).join('');
  noEl.style.display = filtered.length ? 'none' : 'block';
}

function filterShop(cat, btn) {
  if (btn) currentCategory = cat;
  renderShop();
}

function renderFooterCats() {
  const cats = [...new Set(products.map(p => p.category))];
  document.getElementById('footerCats').innerHTML = cats.map(c =>
    `<a href="#" onclick="showPage('shop');setCat('${c}');return false;">${c}</a>`
  ).join('');
}

function setCat(c) {
  currentCategory = c;
  showPage('shop');
}

// ====== STATS ======
function updateStats() {
  document.getElementById('statProducts').textContent = products.length;
  document.getElementById('statOrders').textContent = orders.length;
}

// ====== PRODUCT MODAL ======
function openProduct(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  document.getElementById('productContent').innerHTML = `
    <div class="pm-wrap">
      <div class="pm-thumb"><i class="fa-solid ${p.icon || 'fa-box'}"></i></div>
      <div class="pm-info">
        <span class="pm-cat">${escapeHTML(p.category)}</span>
        <h2>${escapeHTML(p.name)}</h2>
        <div class="pm-price">${p.price} <small>${CURRENCY}</small></div>
        <p class="pm-desc">${escapeHTML(p.description)}</p>
        <ul class="pm-features">
          ${(p.features || []).map(f => `<li><i class="fa-solid fa-circle-check"></i> ${escapeHTML(f)}</li>`).join('')}
        </ul>
        <div class="pm-actions">
          <button class="btn btn-primary" onclick="addToCart(${p.id})"><i class="fa-solid fa-cart-plus"></i> أضف للسلة</button>
          <button class="btn btn-outline" onclick="buyNow(${p.id})"><i class="fa-solid fa-bolt"></i> اشتري الآن</button>
        </div>
      </div>
    </div>`;
  document.getElementById('productModal').classList.add('show');
}
function closeProduct() { document.getElementById('productModal').classList.remove('show'); }

// ====== CART ======
function updateCartCount() {
  document.getElementById('cartCount').textContent = cart.reduce((s, i) => s + i.qty, 0);
}

function addToCart(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  const existing = cart.find(i => i.id === id);
  if (existing) existing.qty++;
  else cart.push({ id, qty: 1, name: p.name, price: p.price, icon: p.icon });
  saveData('moka_cart', cart);
  updateCartCount();
  showToast(`تمت إضافة "${p.name}" إلى السلة`, 'success');
  closeProduct();
}

function buyNow(id) {
  addToCart(id);
  openCart();
}

function changeQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
  saveData('moka_cart', cart);
  updateCartCount();
  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveData('moka_cart', cart);
  updateCartCount();
  renderCart();
  showToast('تم حذف المنتج من السلة');
}

function renderCart() {
  const el = document.getElementById('cartItems');
  if (!cart.length) {
    el.innerHTML = `<div class="cart-empty"><i class="fa-solid fa-cart-shopping"></i><p>سلة المشتريات فارغة</p></div>`;
    document.getElementById('cartTotal').textContent = '0 ' + CURRENCY;
    return;
  }
  el.innerHTML = cart.map(i => `
    <div class="cart-item">
      <div class="cart-item-thumb"><i class="fa-solid ${i.icon || 'fa-box'}"></i></div>
      <div class="cart-item-info">
        <div class="cart-item-title">${escapeHTML(i.name)}</div>
        <div class="cart-item-price">${i.price * i.qty} ${CURRENCY}</div>
        <div class="cart-item-controls">
          <button class="qty-btn" onclick="changeQty(${i.id},-1)"><i class="fa-solid fa-minus"></i></button>
          <span style="min-width:24px;text-align:center;font-weight:700;">${i.qty}</span>
          <button class="qty-btn" onclick="changeQty(${i.id},1)"><i class="fa-solid fa-plus"></i></button>
          <button class="remove-item" onclick="removeFromCart(${i.id})"><i class="fa-solid fa-trash"></i></button>
        </div>
      </div>
    </div>
  `).join('');
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  document.getElementById('cartTotal').textContent = total + ' ' + CURRENCY;
}

function openCart() { renderCart(); document.getElementById('cartOverlay').classList.add('show'); document.getElementById('cartDrawer').classList.add('show'); }
function closeCart() { document.getElementById('cartOverlay').classList.remove('show'); document.getElementById('cartDrawer').classList.remove('show'); }

// ====== AUTH ======
function renderAuthArea() {
  const area = document.getElementById('authArea');
  if (currentUser) {
    const isOwner = currentUser.email === OWNER_EMAIL;
    const userName = escapeHTML(currentUser.name || currentUser.email);

    let inner = '';
    if (currentUser.isAdmin) {
      // أيقونات المدير مجمّعة بجنب بعض مع tooltip لكل أيقونة
      inner = `
        <div class="auth-icons">
          ${isOwner
            ? `<a href="#" class="icon-btn-nav owner" onclick="openAdmin();return false;" data-tip="المالك"><i class="fa-solid fa-crown"></i></a>`
            : `<a href="#" class="icon-btn-nav admin" onclick="openAdmin();return false;" data-tip="لوحة الإدارة"><i class="fa-solid fa-gauge-high"></i></a>`}
          <span class="user-chip" title="${userName}"><i class="fa-solid fa-user"></i> ${userName}</span>
          <button class="icon-btn-nav logout" onclick="logout()" data-tip="تسجيل الخروج"><i class="fa-solid fa-right-from-bracket"></i></button>
        </div>`;
    } else {
      inner = `
        <div class="auth-icons">
          <span class="user-chip" title="${userName}"><i class="fa-solid fa-user"></i> ${userName}</span>
          <button class="icon-btn-nav logout" onclick="logout()" data-tip="تسجيل الخروج"><i class="fa-solid fa-right-from-bracket"></i></button>
        </div>`;
    }
    area.innerHTML = inner;
  } else {
    area.innerHTML = `<button class="user-btn" onclick="openAuth()"><i class="fa-solid fa-user"></i> دخول</button>`;
  }
}

function openAuth() { document.getElementById('authModal').classList.add('show'); }
function closeAuth() { document.getElementById('authModal').classList.remove('show'); }

function switchAuth(form, btn) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('loginForm').classList.toggle('active', form === 'login');
  document.getElementById('registerForm').classList.toggle('active', form === 'register');
}

// ====== GOOGLE LOGIN ======
// يُستدعى تلقائياً عند نجاح تسجيل الدخول عبر Google
function handleCredentialResponse(response) {
  try {
    // فك ترميز JWT payload
    const payload = JSON.parse(decodeURIComponent(escape(atob(response.credential.split('.')[1]))));
    authGoogleUser(payload);
  } catch (err) {
    showToast('تعذر تسجيل الدخول عبر جوجل', 'error');
  }
}

function authGoogleUser(g) {
  const email = (g.email || '').toLowerCase();
  const isOwner = email === OWNER_EMAIL;

  // المالك يحصل على الملكية الكاملة (صلاحيات المدير) بدون شروط
  if (isOwner) {
    currentUser = {
      name: g.name || 'المالك',
      email: g.email,
      isAdmin: true,
      isOwner: true,
      provider: 'google',
      picture: g.picture || ''
    };
    if (!users.some(u => u.email === email)) {
      users.push({ username: g.name || 'owner', email: g.email, password: '', provider: 'google' });
      saveData('moka_users', users);
    }
    saveData('moka_current_user', currentUser);
    renderAuthArea();
    closeAuth();
    showToast('أهلاً بك، مالك المتجر!', 'success');
    openAdmin();
    return;
  }

  // المستخدم العادي عبر جوجل
  const admins = loadData("moka_admins", []) || [];
  const isAdmin = admins.some(a => a.email === email) || users.some(u => u.email === email && u.isAdmin);
  currentUser = {
    name: g.name || g.email.split('@')[0],
    email: g.email,
    isAdmin: isAdmin,
    provider: 'google',
    picture: g.picture || ''
  };
  if (!users.some(u => u.email === email)) {
    users.push({ username: g.name || g.email.split('@')[0], email: g.email, password: '', provider: 'google' });
    saveData('moka_users', users);
  }
  saveData('moka_current_user', currentUser);
  renderAuthArea();
  closeAuth();
  showToast('تم تسجيل الدخول عبر جوجل بنجاح', 'success');
}

function initGoogleButton() {
  if (typeof google === 'undefined' || !GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.startsWith('REPLACE_WITH')) return;
  try {
    google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleCredentialResponse });
    google.accounts.id.renderButton(document.getElementById('googleBtn'), { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with' });
    google.accounts.id.prompt();
  } catch (e) { /* ignore */ }
}

function handleLogin() {
  const user = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPass').value;
  const msg = document.getElementById('loginMsg');

  // Admin login
  if (user === ADMIN_USER && pass === ADMIN_PASS) {
    currentUser = { name: 'Admin', email: 'admin@moka.store', isAdmin: true };
    saveData('moka_current_user', currentUser);
    renderAuthArea();
    closeAuth();
    showToast('أهلاً بك يا مدير!', 'success');
    openAdmin();
    return;
  }
  const found = users.find(u => (u.username === user || u.email === user) && u.password === pass);
  if (found) {
    const isOwner = found.email && found.email.toLowerCase() === OWNER_EMAIL;
    currentUser = { name: found.username, email: found.email, isAdmin: isOwner || found.isAdmin, isOwner: isOwner };
    saveData('moka_current_user', currentUser);
    renderAuthArea();
    closeAuth();
    if (isOwner) { showToast('أهلاً بك، مالك المتجر!', 'success'); openAdmin(); }
    else showToast('تم تسجيل الدخول بنجاح', 'success');
  } else {
    msg.textContent = 'بيانات الدخول غير صحيحة';
  }
}

function handleRegister() {
  const username = document.getElementById('regUser').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const pass = document.getElementById('regPass').value;
  const pass2 = document.getElementById('regPass2').value;
  const msg = document.getElementById('regMsg');

  if (!username || !email || !pass) { msg.textContent = 'يرجى ملء جميع الحقول'; return; }
  if (pass.length < 6) { msg.textContent = 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'; return; }
  if (pass !== pass2) { msg.textContent = 'كلمتا المرور غير متطابقتين'; return; }
  if (users.some(u => u.username === username)) { msg.textContent = 'اسم المستخدم موجود مسبقاً'; return; }
  if (users.some(u => u.email === email)) { msg.textContent = 'البريد الإلكتروني موجود مسبقاً'; return; }

  users.push({ username, email, password: pass });
  saveData('moka_users', users);
  currentUser = { name: username, email: email, isAdmin: false };
  saveData('moka_current_user', currentUser);
  renderAuthArea();
  closeAuth();
  showToast('تم إنشاء الحساب بنجاح', 'success');
}

function logout() {
  currentUser = null;
  localStorage.removeItem('moka_current_user');
  sessionStorage.removeItem('moka_admin_session');
  renderAuthArea();
  showPage('home');
  showToast('تم تسجيل الخروج');
}

// Require login helper
function requireLogin(cb) {
  if (!currentUser) {
    showToast('يرجى تسجيل الدخول أولاً', 'error');
    openAuth();
    return false;
  }
  return true;
}

// ====== CHECKOUT ======
function proceedCheckout() {
  if (!cart.length) { showToast('سلة المشتريات فارغة', 'error'); return; }
  if (!requireLogin()) return;
  renderCheckoutSummary();
  changePay();
  openCheckout();
}

function openCheckout() {
  renderCheckoutSummary();
  changePay();
  document.getElementById('checkoutModal').classList.add('show');
}
function closeCheckout() { document.getElementById('checkoutModal').classList.remove('show'); }

function cartTotal() { return cart.reduce((s, i) => s + i.price * i.qty, 0); }

function renderCheckoutSummary() {
  document.getElementById('checkoutSummary').innerHTML = `
    ${cart.map(i => `<div class="row"><span>${escapeHTML(i.name)} × ${i.qty}</span><span>${i.price * i.qty} ${CURRENCY}</span></div>`).join('')}
    <div class="row total"><span>الإجمالي</span><span>${cartTotal()} ${CURRENCY}</span></div>
  `;
}

function changePay() {
  const m = document.getElementById('payMethod').value;
  const fields = document.getElementById('payFields');
  let html = '';
  if (m === 'stc') html = `<label>رقم STC Pay</label><input type="text" placeholder="05xxxxxxxx" required>`;
  else if (m === 'bank') html = `<label>رقم الحساب البنكي</label><input type="text" placeholder="SA00 0000 0000 0000 0000" required><label>اسم صاحب الحساب</label><input type="text" placeholder="الاسم" required>`;
  else if (m === 'paypal') html = `<label>البريد الإلكتروني الخاص بـ PayPal</label><input type="email" placeholder="you@email.com" required>`;
  else if (m === 'card') html = `<label>رقم البطاقة</label><input type="text" placeholder="0000 0000 0000 0000" required><label>تاريخ الانتهاء</label><input type="text" placeholder="MM/YY" required><label>CVV</label><input type="text" placeholder="123" required>`;
  fields.innerHTML = html;
}

function submitOrder(e) {
  e.preventDefault();
  const note = document.getElementById('orderNote').value;
  const method = document.getElementById('payMethod').value;
  const methods = { stc: 'STC Pay', bank: 'تحويل بنكي', paypal: 'PayPal', card: 'بطاقة ائتمانية' };
  const order = {
    id: 'ORD-' + Date.now().toString().slice(-8),
    userId: currentUser.name,
    email: currentUser.email,
    items: cart.map(i => ({ name: i.name, qty: i.qty, price: i.price, icon: i.icon })),
    total: cartTotal(),
    method: methods[method],
    note: note,
    date: new Date().toISOString(),
    status: 'pending'
  };
  orders.push(order);
  saveData('moka_orders', orders);
  cart = [];
  saveData('moka_cart', cart);
  updateCartCount();
  closeCheckout();
  closeCart();
  document.getElementById('successModal').classList.add('show');
  updateStats();
  renderOrders();
}
function closeSuccess() { document.getElementById('successModal').classList.remove('show'); }

// ====== ORDERS ======
function orderStatusBadge(status) {
  const labels = { pending: 'قيد الانتظار', confirmed: 'مؤكد', processing: 'قيد المعالجة', completed: 'مكتمل', cancelled: 'ملغي', delivered: 'تم التسليم' };
  return `<span class="order-status ${status}">${labels[status] || status}</span>`;
}

function renderOrders() {
  const el = document.getElementById('ordersContent');

  if (!currentUser) {
    el.innerHTML = `<div class="cart-empty" style="padding:60px;"><i class="fa-solid fa-box-open"></i><p>سجل دخول لعرض طلباتك</p><button class="btn btn-primary" style="margin-top:16px;" onclick="openAuth()">تسجيل الدخول</button></div>`;
    return;
  }

  // Admin sees all orders, regular user sees only their own
  const visible = currentUser.isAdmin ? orders : orders.filter(o => o.userId === currentUser.name);

  if (!visible.length) {
    el.innerHTML = `<div class="cart-empty" style="padding:60px;"><i class="fa-solid fa-receipt"></i><p>لا توجد طلبات بعد</p></div>`;
    return;
  }

  el.innerHTML = `<div class="orders-list">` + visible.map(o => `
    <div class="order-card">
      <div class="order-head">
        <span class="order-id"><i class="fa-solid fa-receipt"></i> ${o.id}</span>
        <span class="order-date">${new Date(o.date).toLocaleDateString('ar-SA')} | ${escapeHTML(o.method)}</span>
        ${orderStatusBadge(o.status)}
      </div>
      <div class="order-items">
        ${o.items.map(i => `<div class="order-item"><span>${escapeHTML(i.name)} × ${i.qty}</span><span>${i.price * i.qty} ${CURRENCY}</span></div>`).join('')}
      </div>
      <div class="order-total">إجمالي: ${o.total} ${CURRENCY}</div>
    </div>
  `).join('') + `</div>`;
}

// ====== CONTACT ======
function sendMessage(e) {
  e.preventDefault();
  const name = document.getElementById('msgName').value;
  const email = document.getElementById('msgEmail').value;
  const body = document.getElementById('msgBody').value;
  const msgs = loadData('moka_messages', []) || [];
  msgs.push({ name, email, body, date: new Date().toISOString() });
  saveData('moka_messages', msgs);
  e.target.reset();
  showToast('تم إرسال رسالتك بنجاح، سنتواصل معك قريباً', 'success');
}

// ====== INIT ======
document.addEventListener('DOMContentLoaded', () => {
  renderAuthArea();
  renderFeatured();
  renderShop();
  renderFooterCats();
  updateCartCount();
  updateStats();
  renderOrders();
  initGoogleButton();
});
