'use strict';

/* USTA BARBER — admin panel */

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const TOKEN_KEY = 'usta_barber_admin_token';

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  try { localStorage.setItem('usta_theme', theme); } catch (_) { /* ignore */ }
  const light = theme !== 'dark';

  /* Ranglarni faqat CSS (data-theme) boshqarsin — eski inline ranglarni tozalaymiz */
  [document.body, $('loginScreen'), $('sidebar'), document.querySelector('.topbar')].forEach((el) => {
    if (!el) return;
    el.style.backgroundColor = '';
    el.style.background = '';
    el.style.color = '';
  });
  document.querySelectorAll('.panel, .stat-card').forEach((el) => {
    el.style.backgroundColor = '';
  });

  const label = $('modeText');
  const icon = $('modeIcon');
  if (label && icon) {
    label.textContent = light ? 'Qora rejim' : 'Oq rejim';
    icon.textContent = light ? '🌙' : '☀️';
  }
  const loginToggle = $('loginThemeToggle');
  if (loginToggle) loginToggle.textContent = light ? '🌙 Qora rejim' : '☀️ Oq rejim';
}

function toggleTheme() {
  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
}

const state = {
  token: sessionStorage.getItem(TOKEN_KEY),
  bookings: [],
  services: [],
  barbers: [],
  styles: [],
  settings: null,
  editingService: null,
  editingBarber: null,
  editingStyle: null
};

const TITLES = {
  dashboard: ['Bosh sahifa', 'Sartaroshxona holati bir qarashda'],
  bookings: ['Bronlar', 'Barcha mijoz bronlarini boshqaring'],
  services: ['Xizmatlar', 'Xizmatlar va narxlarni tahrirlang'],
  styles: ['Soch uslublari', 'Soch turmagi uslublari va narxlarini boshqaring'],
  barbers: ['Ustalar', 'Jamoa a\'zolarini boshqaring'],
  settings: ['Sozlamalar', 'Sartaroshxona ma\'lumotlarini o\'zgartiring']
};

const STATUS = {
  pending: 'Kutilayotgan',
  confirmed: 'Tasdiqlangan',
  completed: 'Bajarilgan',
  cancelled: 'Bekor qilingan'
};

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function money(value) {
  return Number(value || 0).toLocaleString('uz-UZ') + " so'm";
}

function localDateString(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDate(value) {
  const parts = String(value || '').split('-');
  return parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}` : value;
}

function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = 'Bearer ' + state.token;
  return fetch(path, { headers, ...options }).then(async (response) => {
    let data;
    try { data = await response.json(); } catch (_) { data = {}; }
    if (response.status === 401) {
      state.token = null;
      sessionStorage.removeItem(TOKEN_KEY);
      showLogin('Sessiya tugadi. Qaytadan kiring.');
      throw new Error('Avtorizatsiya talab qilinadi');
    }
    if (!response.ok) throw new Error(data.error || 'Xatolik yuz berdi');
    return data;
  });
}

let toastTimer;
function toast(message, isError = false) {
  const el = $('toast');
  el.textContent = message;
  el.classList.toggle('error', isError);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

function showLogin(error) {
  $('appShell').hidden = true;
  $('loginScreen').hidden = false;
  const box = $('loginError');
  if (error) { box.textContent = error; box.hidden = false; }
}

function showApp() {
  $('loginScreen').hidden = true;
  $('appShell').hidden = false;
}

function setView(name) {
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + name));
  document.querySelectorAll('.side-link[data-view]').forEach((l) => l.classList.toggle('active', l.dataset.view === name));
  $('viewTitle').textContent = TITLES[name][0];
  $('todayLabel').textContent = TITLES[name][1];
  $('sidebar').classList.remove('open');
}

/* ---------- Render: dashboard & bookings ---------- */

function statusBadge(status) {
  return `<span class="badge ${esc(status)}">${esc(STATUS[status] || status)}</span>`;
}

function renderStats() {
  const today = localDateString();
  $('statTotal').textContent = state.bookings.length;
  $('statPending').textContent = state.bookings.filter((b) => b.status === 'pending').length;
  $('statConfirmed').textContent = state.bookings.filter((b) => b.status === 'confirmed').length;
  $('statToday').textContent = state.bookings.filter((b) => b.date === today && b.status !== 'cancelled').length;
  $('statTodayDate').textContent = formatDate(today);
  $('navBadge').textContent = state.bookings.filter((b) => b.status === 'pending').length;
}

function renderToday() {
  const today = localDateString();
  const list = state.bookings.filter((b) => b.date === today).sort((a, b) => a.time.localeCompare(b.time));
  $('todayTable').innerHTML = list.length ? list.map((b) => `
    <tr>
      <td><strong>${esc(b.time)}</strong></td>
      <td><strong>${esc(b.name)}</strong><small>${esc(b.phone)}</small></td>
      <td>${esc(b.serviceName)}</td>
      <td>${esc(b.barberName)}</td>
      <td>${statusBadge(b.status)}</td>
    </tr>
  `).join('') : '<tr><td colspan="5" class="empty">Bugun uchun bron yo\'q</td></tr>';
}

function filteredBookings() {
  const filter = $('bookingFilter').value;
  const query = $('bookingSearch').value.trim().toLowerCase();
  const today = localDateString();
  return state.bookings.filter((b) => {
    if (filter === 'today' && b.date !== today) return false;
    if (filter === 'upcoming' && (b.date < today || b.status === 'cancelled')) return false;
    if (!['all', 'today', 'upcoming'].includes(filter) && b.status !== filter) return false;
    if (!query) return true;
    return [b.code, b.name, b.phone, b.serviceName, b.barberName]
      .some((v) => String(v || '').toLowerCase().includes(query));
  });
}

function renderBookings() {
  const list = filteredBookings();
  $('bookingsTable').innerHTML = list.length ? list.map((b) => `
    <tr>
      <td><span class="code">${esc(b.code)}</span></td>
      <td><strong>${formatDate(b.date)} · ${esc(b.time)}</strong></td>
      <td><strong>${esc(b.name)}</strong><small>${esc(b.phone)}</small></td>
      <td>${esc(b.serviceName)}</td>
      <td>${esc(b.barberName)}</td>
      <td>${esc(money(b.price))}</td>
      <td>
        <select class="status-select" data-status-id="${esc(b.id)}">
          ${Object.keys(STATUS).map((s) => `<option value="${s}" ${s === b.status ? 'selected' : ''}>${STATUS[s]}</option>`).join('')}
        </select>
      </td>
      <td><div class="row-actions"><button class="btn-danger" data-delete="${esc(b.id)}">O'chirish</button></div></td>
    </tr>
  `).join('') : '<tr><td colspan="8" class="empty">Bronlar topilmadi</td></tr>';
}

/* ---------- Render: services & barbers ---------- */

function renderServices() {
  $('serviceCount').textContent = state.services.length;
  $('servicesTable').innerHTML = state.services.length ? state.services.map((s) => `
    <tr>
      <td><strong>${esc(s.name)}</strong><small>${esc(s.description || '')}</small></td>
      <td>${Number(s.duration)} daqiqa</td>
      <td>${esc(money(s.price))}</td>
      <td><div class="row-actions">
        <button class="icon-btn" data-edit-service="${esc(s.id)}">Tahrir</button>
        <button class="btn-danger" data-delete-service="${esc(s.id)}">O'chirish</button>
      </div></td>
    </tr>
  `).join('') : '<tr><td colspan="4" class="empty">Xizmatlar yo\'q</td></tr>';
}

function renderBarbers() {
  $('barberCount').textContent = state.barbers.length;
  $('barbersTable').innerHTML = state.barbers.length ? state.barbers.map((b) => `
    <tr>
      <td><strong><span class="mini-avatar" style="background:${esc(b.color || '#0d9488')}">${esc(b.initials || b.name.slice(0, 2))}</span>${esc(b.name)}</strong></td>
      <td>${esc(b.specialty || '—')}</td>
      <td><div class="row-actions">
        <button class="icon-btn" data-edit-barber="${esc(b.id)}">Tahrir</button>
        <button class="btn-danger" data-delete-barber="${esc(b.id)}">O'chirish</button>
      </div></td>
    </tr>
  `).join('') : '<tr><td colspan="3" class="empty">Ustalar yo\'q</td></tr>';
}

function renderStylesTable() {
  $('styleCount').textContent = state.styles.length;
  $('stylesTable').innerHTML = state.styles.length ? state.styles.map((s) => `
    <tr>
      <td><strong><img src="${esc(s.image || 'images/style-fade.jpg')}" alt="" class="style-thumb">${esc(s.name)}</strong><small>${esc(s.tag || '')}</small></td>
      <td>${esc(s.description || '—')}</td>
      <td>${esc(money(s.price))}</td>
      <td><div class="row-actions">
        <button class="icon-btn" data-edit-style="${esc(s.id)}">Tahrir</button>
        <button class="btn-danger" data-delete-style="${esc(s.id)}">O'chirish</button>
      </div></td>
    </tr>
  `).join('') : '<tr><td colspan="4" class="empty">Uslublar yo\'q</td></tr>';
}

function fillSettings(s) {
  $('setShopName').value = s.shopName || '';
  $('setPhone').value = s.phone || '';
  $('setAddress').value = s.address || '';
  $('setOpen').value = s.openTime || '09:00';
  $('setClose').value = s.closeTime || '20:00';
  $('setSlot').value = String(s.slotMinutes || 30);
  const days = (s.workingDays || []).map(Number);
  document.querySelectorAll('#setDays input').forEach((input) => { input.checked = days.includes(Number(input.value)); });
}

function renderAll() {
  renderStats();
  renderToday();
  renderBookings();
  renderServices();
  renderStylesTable();
  renderBarbers();
  if (state.settings) fillSettings(state.settings);
}

async function loadData() {
  try {
    const [bookings, services, styles, barbers, settings] = await Promise.all([
      api('/api/bookings'), api('/api/services'), api('/api/styles'), api('/api/barbers'), api('/api/settings')
    ]);
    state.bookings = bookings;
    state.services = services;
    state.styles = styles;
    state.barbers = barbers;
    state.settings = settings;
    renderAll();
  } catch (err) {
    toast(err.message, true);
  }
}

/* ---------- Form helpers ---------- */

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Suratni o\'qib bo\'lmadi'));
    reader.readAsDataURL(file);
  });
}

async function uploadStyleImage(file) {
  if (file.size > 2 * 1024 * 1024) throw new Error('Surat 2 MB dan katta bo\'lmasligi kerak');
  const dataUrl = await readFileAsDataUrl(file);
  const result = await api('/api/uploads/images', {
    method: 'POST',
    body: JSON.stringify({ dataUrl, fileName: file.name, contentType: file.type })
  });
  return result.url;
}

function resetServiceForm() {
  state.editingService = null;
  $('serviceForm').reset();
  $('serviceDuration').value = 30;
  $('servicePrice').value = 120000;
  $('serviceFormTitle').textContent = "Yangi xizmat qo'shish";
  $('serviceSubmit').textContent = 'Qo\'shish';
  $('serviceCancel').hidden = true;
}

function resetStyleForm() {
  state.editingStyle = null;
  $('styleForm').reset();
  $('stylePrice').value = 120000;
  $('styleImage').value = 'images/style-fade.jpg';
  $('styleFormTitle').textContent = "Yangi uslub qo'shish";
  $('styleSubmit').textContent = 'Qo\'shish';
  $('styleCancel').hidden = true;
}

function resetBarberForm() {
  state.editingBarber = null;
  $('barberForm').reset();
  $('barberColor').value = '#0d9488';
  $('barberFormTitle').textContent = "Yangi usta qo'shish";
  $('barberSubmit').textContent = 'Qo\'shish';
  $('barberCancel').hidden = true;
}

/* ---------- Events ---------- */

function bindEvents() {
  $('adminThemeToggle')?.addEventListener('click', () => {
    toggleTheme();
    toast(root.getAttribute('data-theme') === 'dark' ? 'Qora mavzu yoqildi' : 'Oq mavzu yoqildi');
  });

  $('loginThemeToggle')?.addEventListener('click', toggleTheme);

  const bw = $('adminBw');
  bw.checked = localStorage.getItem('usta_bw_admin') === '1';
  document.body.classList.toggle('bw-admin', bw.checked);
  bw.addEventListener('change', () => {
    document.body.classList.toggle('bw-admin', bw.checked);
    localStorage.setItem('usta_bw_admin', bw.checked ? '1' : '0');
  });

  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('loginBtn');
    btn.disabled = true;
    btn.textContent = 'Kirish...';
    $('loginError').hidden = true;
    try {
      const res = await api('/api/login', {
        method: 'POST',
        body: JSON.stringify({ password: $('loginPassword').value })
      });
      state.token = res.token;
      sessionStorage.setItem(TOKEN_KEY, res.token);
      $('loginPassword').value = '';
      showApp();
      setView('dashboard');
      await loadData();
    } catch (err) {
      $('loginError').textContent = err.message;
      $('loginError').hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Kirish';
    }
  });

  $('logoutBtn').addEventListener('click', async () => {
    try { await api('/api/logout', { method: 'POST' }); } catch (_) { /* ignore */ }
    state.token = null;
    sessionStorage.removeItem(TOKEN_KEY);
    showLogin();
  });

  $('sideNav').addEventListener('click', (e) => {
    const link = e.target.closest('[data-view]');
    if (!link) return;
    setView(link.dataset.view);
  });

  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.goto));
  });

  $('mobileMenu').addEventListener('click', () => $('sidebar').classList.toggle('open'));

  $('bookingFilter').addEventListener('change', renderBookings);
  $('bookingSearch').addEventListener('input', renderBookings);

  $('bookingsTable').addEventListener('change', async (e) => {
    const select = e.target.closest('[data-status-id]');
    if (!select) return;
    try {
      await api('/api/bookings/' + encodeURIComponent(select.dataset.statusId), {
        method: 'PATCH',
        body: JSON.stringify({ status: select.value })
      });
      toast('Holat yangilandi');
      await loadData();
    } catch (err) { toast(err.message, true); await loadData(); }
  });

  $('bookingsTable').addEventListener('click', async (e) => {
    const del = e.target.closest('[data-delete]');
    if (!del || !window.confirm('Bu bronni o\'chirishni tasdiqlaysizmi?')) return;
    try {
      await api('/api/bookings/' + encodeURIComponent(del.dataset.delete), { method: 'DELETE' });
      toast('Bron o\'chirildi');
      await loadData();
    } catch (err) { toast(err.message, true); }
  });

  /* Xizmatlar */
  $('serviceForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      name: $('serviceName').value.trim(),
      description: $('serviceDesc').value.trim(),
      duration: Number($('serviceDuration').value),
      price: Number($('servicePrice').value)
    };
    const editing = state.editingService;
    try {
      await api(editing ? '/api/services/' + encodeURIComponent(editing) : '/api/services', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(body)
      });
      toast(editing ? 'Xizmat yangilandi' : 'Xizmat qo\'shildi');
      resetServiceForm();
      await loadData();
    } catch (err) { toast(err.message, true); }
  });

  $('serviceCancel').addEventListener('click', resetServiceForm);

  $('servicesTable').addEventListener('click', (e) => {
    const edit = e.target.closest('[data-edit-service]');
    const del = e.target.closest('[data-delete-service]');
    if (edit) {
      const item = state.services.find((s) => s.id === edit.dataset.editService);
      if (!item) return;
      state.editingService = item.id;
      $('serviceName').value = item.name;
      $('serviceDesc').value = item.description || '';
      $('serviceDuration').value = item.duration;
      $('servicePrice').value = item.price;
      $('serviceFormTitle').textContent = 'Xizmatni tahrirlash';
      $('serviceSubmit').textContent = 'Saqlash';
      $('serviceCancel').hidden = false;
      $('serviceName').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (del && window.confirm('Bu xizmatni o\'chirishni tasdiqlaysizmi?')) {
      api('/api/services/' + encodeURIComponent(del.dataset.deleteService), { method: 'DELETE' })
        .then(() => { toast('Xizmat o\'chirildi'); resetServiceForm(); return loadData(); })
        .catch((err) => toast(err.message, true));
    }
  });

  /* Soch uslublari */
  $('styleForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = $('styleSubmit');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    try {
      let image = $('styleImage').value.trim() || 'images/style-fade.jpg';
      const file = $('styleFile')?.files?.[0];
      if (file) {
        submitBtn.textContent = 'Surat yuklanmoqda...';
        image = await uploadStyleImage(file);
        $('styleImage').value = image;
      }
      const body = {
        name: $('styleName').value.trim(),
        description: $('styleDesc').value.trim(),
        price: Number($('stylePrice').value),
        tag: $('styleTag').value.trim(),
        image
      };
      const editing = state.editingStyle;
      submitBtn.textContent = 'Saqlanmoqda...';
      await api(editing ? '/api/styles/' + encodeURIComponent(editing) : '/api/styles', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(body)
      });
      toast(editing ? 'Uslub yangilandi' : 'Uslub qo\'shildi');
      resetStyleForm();
      await loadData();
    } catch (err) {
      toast(err.message, true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });

  $('styleCancel').addEventListener('click', resetStyleForm);

  $('stylesTable').addEventListener('click', (e) => {
    const edit = e.target.closest('[data-edit-style]');
    const del = e.target.closest('[data-delete-style]');
    if (edit) {
      const item = state.styles.find((s) => s.id === edit.dataset.editStyle);
      if (!item) return;
      state.editingStyle = item.id;
      $('styleName').value = item.name;
      $('styleDesc').value = item.description || '';
      $('stylePrice').value = item.price;
      $('styleTag').value = item.tag || '';
      $('styleImage').value = item.image || '';
      $('styleFormTitle').textContent = 'Uslubni tahrirlash';
      $('styleSubmit').textContent = 'Saqlash';
      $('styleCancel').hidden = false;
      $('styleName').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (del && window.confirm('Bu uslubni o\'chirishni tasdiqlaysizmi?')) {
      api('/api/styles/' + encodeURIComponent(del.dataset.deleteStyle), { method: 'DELETE' })
        .then(() => { toast('Uslub o\'chirildi'); resetStyleForm(); return loadData(); })
        .catch((err) => toast(err.message, true));
    }
  });

  /* Ustalar */
  $('barberForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      name: $('barberName').value.trim(),
      specialty: $('barberSpecialty').value.trim(),
      initials: $('barberInitials').value.trim().toUpperCase(),
      color: $('barberColor').value
    };
    const editing = state.editingBarber;
    try {
      await api(editing ? '/api/barbers/' + encodeURIComponent(editing) : '/api/barbers', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(body)
      });
      toast(editing ? 'Usta yangilandi' : 'Usta qo\'shildi');
      resetBarberForm();
      await loadData();
    } catch (err) { toast(err.message, true); }
  });

  $('barberCancel').addEventListener('click', resetBarberForm);

  $('barbersTable').addEventListener('click', (e) => {
    const edit = e.target.closest('[data-edit-barber]');
    const del = e.target.closest('[data-delete-barber]');
    if (edit) {
      const item = state.barbers.find((b) => b.id === edit.dataset.editBarber);
      if (!item) return;
      state.editingBarber = item.id;
      $('barberName').value = item.name;
      $('barberSpecialty').value = item.specialty || '';
      $('barberInitials').value = item.initials || '';
      $('barberColor').value = item.color || '#0d9488';
      $('barberFormTitle').textContent = 'Ustani tahrirlash';
      $('barberSubmit').textContent = 'Saqlash';
      $('barberCancel').hidden = false;
      $('barberName').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (del && window.confirm('Bu ustani o\'chirishni tasdiqlaysizmi?')) {
      api('/api/barbers/' + encodeURIComponent(del.dataset.deleteBarber), { method: 'DELETE' })
        .then(() => { toast('Usta o\'chirildi'); resetBarberForm(); return loadData(); })
        .catch((err) => toast(err.message, true));
    }
  });

  /* Sozlamalar */
  $('settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      shopName: $('setShopName').value.trim(),
      phone: $('setPhone').value.trim(),
      address: $('setAddress').value.trim(),
      openTime: $('setOpen').value,
      closeTime: $('setClose').value,
      slotMinutes: Number($('setSlot').value),
      workingDays: [...document.querySelectorAll('#setDays input:checked')].map((i) => Number(i.value))
    };
    try {
      state.settings = await api('/api/settings', { method: 'PUT', body: JSON.stringify(body) });
      toast('Sozlamalar saqlandi');
    } catch (err) { toast(err.message, true); }
  });

  $('passwordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: $('currentPassword').value,
          newPassword: $('newPassword').value
        })
      });
      $('passwordForm').reset();
      toast('Parol o\'zgartirildi');
    } catch (err) { toast(err.message, true); }
  });
}

async function init() {
  applyTheme(localStorage.getItem('usta_theme') === 'dark' ? 'dark' : 'light');
  bindEvents();
  if (!state.token) return showLogin();
  try {
    await api('/api/bookings');
    showApp();
    setView('dashboard');
    await loadData();
  } catch (_) {
    showLogin();
  }
}

init();
