'use strict';

/* USTA BARBER — mijoz tomoni */

const $ = (id) => document.getElementById(id);
const root = document.documentElement;

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  try { localStorage.setItem('usta_theme', theme); } catch (_) { /* ignore */ }
  const label = $('themeLabel');
  if (label) label.textContent = theme === 'dark' ? 'Oq rejim' : 'Qora rejim';
}

function applyBW(enabled) {
  document.body.classList.toggle('bw', enabled);
  localStorage.setItem('usta_bw', enabled ? '1' : '0');
}

function initReveal() {
  const elements = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('visible'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  elements.forEach((el) => observer.observe(el));
}

const state = {
  services: [],
  barbers: [],
  styles: [],
  settings: null,
  serviceId: null,
  selectedStyleId: '',
  selectedStyleName: '',
  barberId: 'any',
  date: '',
  time: null,
  slots: []
};

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function money(value) {
  return Number(value || 0).toLocaleString('uz-UZ') + " so'm";
}

/* Telefon ilovasida server boshqa manzilda bo'lishi mumkin (api-config.js ga qarang). */
const API_BASE = String(window.BARBER_API_BASE || '').replace(/\/+$/, '');

function assetUrl(value) {
  const pathValue = String(value || '');
  if (!pathValue || !API_BASE || /^https?:\/\//i.test(pathValue)) return pathValue;
  return API_BASE + '/' + pathValue.replace(/^\/+/, '');
}

function api(path, options = {}) {
  return fetch(API_BASE + path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  }).then(async (response) => {
    let data;
    try { data = await response.json(); } catch (_) { data = {}; }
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

function localDateString(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function telHref(phone) {
  return 'tel:' + String(phone || '').replace(/[^\d+]/g, '');
}

function updateBusinessSchema(s) {
  const script = $('businessSchema');
  if (!script) return;
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BarberShop',
    name: s.shopName || 'Usta Barber',
    telephone: String(s.phone || '').replace(/[^\d+]/g, ''),
    address: { '@type': 'PostalAddress', streetAddress: s.address || '' },
    openingHoursSpecification: [{
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: (s.workingDays || []).map((d) => dayNames[Number(d)]).filter(Boolean),
      opens: s.openTime,
      closes: s.closeTime
    }],
    priceRange: "so'm",
    url: location.origin
  };
  script.textContent = JSON.stringify(data);
}

function applySettings(s) {
  state.settings = s;
  const hours = `${s.openTime} – ${s.closeTime}`;
  document.title = `${s.shopName || 'Usta Barber'} — sartaroshxona va onlayn bron`;
  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription) {
    metaDescription.setAttribute('content', `${s.shopName} — ${s.address}. Soch turmagi uslublari, narxlar va onlayn bron qilish. Ish vaqti: ${hours}.`);
  }
  updateBusinessSchema(s);
  $('heroHours').textContent = hours;

  ['headerPhone', 'asidePhone', 'footerPhone'].forEach((id) => {
    const el = $(id);
    el.textContent = s.phone;
    el.setAttribute('href', telHref(s.phone));
  });

  ['asideAddress', 'footerAddress'].forEach((id) => { $(id).textContent = s.address; });
  $('asideHours').textContent = `Ish vaqti: ${hours}`;
  $('footerHours').textContent = `${hours}`;

  const locationAddress = $('locationAddress');
  if (locationAddress) {
    locationAddress.textContent = s.address;
    $('locationHours').textContent = `Ish vaqti: ${hours}`;
    const query = encodeURIComponent(`${s.shopName}, ${s.address}`);
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;
    $('mapLink').href = mapsUrl;
    $('mapFrame').href = mapsUrl;
    $('mapLabel').textContent = s.shopName;
  }
}

function renderServices() {
  const grid = $('servicesGrid');
  if (!state.services.length) {
    grid.innerHTML = '<p class="loading">Hozircha xizmatlar mavjud emas.</p>';
    return;
  }
  grid.innerHTML = state.services.map((s, i) => `
    <article class="service-card">
      <span class="service-num">${String(i + 1).padStart(2, '0')}</span>
      <h3>${esc(s.name)}</h3>
      <p>${esc(s.description || '')}</p>
      <div class="service-foot">
        <span class="service-price">${esc(money(s.price))}</span>
        <span class="service-dur">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
          ${Number(s.duration)} daqiqa
        </span>
      </div>
    </article>
  `).join('');
}

function renderMasters() {
  const grid = $('mastersGrid');
  if (!state.barbers.length) {
    grid.innerHTML = '<p class="loading">Hozircha ustalar mavjud emas.</p>';
    return;
  }
  grid.innerHTML = state.barbers.map((b) => `
    <article class="master-card">
      <div class="master-avatar" style="background:${esc(b.color || '#0d9488')}">${esc(b.initials || b.name.slice(0, 2))}</div>
      <h3>${esc(b.name)}</h3>
      <p>${esc(b.specialty || '')}</p>
      <span class="master-tag">Usta</span>
    </article>
  `).join('');
}

function renderStyles() {
  const grid = $('stylesGrid');
  if (!state.styles.length) {
    grid.innerHTML = '<p class="loading">Hozircha uslublar mavjud emas.</p>';
    return;
  }
  grid.innerHTML = state.styles.map((s) => {
    const selected = state.selectedStyleId === s.id;
    return `
    <article class="style-card reveal ${selected ? 'is-selected' : ''}">
      <div class="style-image"><img src="${esc(assetUrl(s.image || 'images/style-fade.jpg'))}" alt="${esc(s.name)} uslubi" loading="lazy" width="400" height="500"></div>
      <div class="style-body">
        <span class="style-tag">${esc(s.tag || 'Uslub')}</span>
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.description || '')}</p>
        <div class="style-foot">
          <strong>${esc(money(s.price))}</strong>
          <button type="button" class="btn ${selected ? 'btn-primary' : 'btn-outline'} btn-sm" data-style-book="${esc(s.id)}">${selected ? '✓ Tanlandi' : 'Bron qilish'}</button>
        </div>
      </div>
    </article>
  `;
  }).join('');
  initReveal();
}

function renderChoices() {
  $('serviceChoices').innerHTML = state.services.map((s) => `
    <button type="button" class="choice" data-service="${esc(s.id)}">
      <span class="check">✓</span>
      <strong>${esc(s.name)}</strong>
      <small>${Number(s.duration)} daqiqa · ${esc(money(s.price))}</small>
    </button>
  `).join('') || '<p class="muted">Xizmatlar topilmadi.</p>';

  const barberButtons = [`
    <button type="button" class="choice choice-barber selected" data-barber="any">
      <span class="check">✓</span>
      <span class="mini-avatar" style="background:#171717">★</span>
      <strong>Istalgan usta</strong>
      <small>Birinchisi bo'sh usta</small>
    </button>
  `].concat(state.barbers.map((b) => `
    <button type="button" class="choice choice-barber" data-barber="${esc(b.id)}">
      <span class="check">✓</span>
      <span class="mini-avatar" style="background:${esc(b.color || '#0d9488')}">${esc(b.initials || b.name.slice(0, 2))}</span>
      <strong>${esc(b.name)}</strong>
      <small>${esc(b.specialty || 'Usta')}</small>
    </button>
  `));
  $('barberChoices').innerHTML = barberButtons.join('');
}

function updateSummary() {
  const parts = [];
  const service = state.services.find((s) => s.id === state.serviceId);
  const barber = state.barbers.find((b) => b.id === state.barberId);
  if (service) parts.push(service.name);
  if (state.selectedStyleName) parts.push(state.selectedStyleName);
  parts.push(barber ? barber.name : 'Istalgan usta');
  if (state.date) parts.push(state.date);
  if (state.time) parts.push(state.time);
  $('summaryText').textContent = parts.join(' · ');
}

async function loadAvailability() {
  const grid = $('timeGrid');
  if (!state.date) {
    state.slots = [];
    grid.innerHTML = '<p class="muted">Avval sanani tanlang.</p>';
    $('timeHint').textContent = 'Avval sanani tanlang';
    return;
  }

  $('timeHint').textContent = 'Yuklanmoqda...';
  grid.innerHTML = '<p class="muted">Vaqtlar yuklanmoqda...</p>';
  state.time = null;

  try {
    const params = new URLSearchParams({ date: state.date, barberId: state.barberId });
    if (state.serviceId) params.set('serviceId', state.serviceId);
    const data = await api('/api/availability?' + params.toString());
    state.slots = data.slots || [];
    if (!data.open) {
      grid.innerHTML = `<p class="muted">${esc(data.message || 'Bu kun yopiq')}. Boshqa sanani tanlang.</p>`;
      $('timeHint').textContent = 'Dam olish kuni';
      updateSummary();
      return;
    }
    const free = state.slots.filter((s) => s.available).length;
    $('timeHint').textContent = free ? `${free} ta bo'sh vaqt` : 'Bo\'sh vaqt qolmadi';
    grid.innerHTML = state.slots.map((slot) => `
      <button type="button" class="time-slot" data-time="${esc(slot.time)}" ${slot.available ? '' : 'disabled'}>
        ${esc(slot.time)}
      </button>
    `).join('');
    updateSummary();
  } catch (err) {
    $('timeHint').textContent = 'Xatolik';
    grid.innerHTML = `<p class="muted">${esc(err.message)}</p>`;
  }
}

function resetBooking() {
  state.serviceId = null;
  state.selectedStyleId = '';
  state.selectedStyleName = '';
  if (state.styles.length) renderStyles();
  state.barberId = 'any';
  state.date = '';
  state.time = null;
  state.slots = [];

  $('bookingForm').reset();
  $('bookDate').value = '';
  $('bookDate').min = localDateString();
  $('bookDate').max = localDateString(60);

  document.querySelectorAll('.choice').forEach((el) => {
    el.classList.toggle('selected', el.dataset.barber === 'any');
  });
  document.querySelectorAll('.time-slot').forEach((el) => el.classList.remove('selected'));
  document.querySelectorAll('.invalid').forEach((el) => el.classList.remove('invalid'));

  $('bookingForm').hidden = false;
  $('successCard').hidden = true;
  $('timeHint').textContent = 'Avval sanani tanlang';
  $('timeGrid').innerHTML = '<p class="muted">Avval sanani tanlang.</p>';
  updateSummary();
}

async function submitBooking(event) {
  event.preventDefault();

  const name = $('bookName').value.trim();
  const phone = $('bookPhone').value.trim();

  $('bookName').classList.toggle('invalid', name.length < 2);
  $('bookPhone').classList.toggle('invalid', phone.replace(/\D/g, '').length < 9);

  if (!state.serviceId) return toast('Xizmatni tanlang', true);
  if (name.length < 2) return toast('Ismingizni kiriting', true);
  if (phone.replace(/\D/g, '').length < 9) return toast('Telefon raqamini to\'g\'ri kiriting', true);
  if (!state.date) return toast('Sanani tanlang', true);
  if (!state.time) return toast('Vaqtni tanlang', true);

  const btn = $('submitBtn');
  btn.disabled = true;
  btn.textContent = 'Yuborilmoqda...';

  try {
    const booking = await api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        serviceId: state.serviceId,
        styleId: state.selectedStyleId || undefined,
        barberId: state.barberId,
        date: state.date,
        time: state.time,
        name,
        phone,
        note: $('bookNote').value
      })
    });

    $('successCode').textContent = booking.code;
    $('successDetails').innerHTML = `
      ${esc(booking.serviceName)}${booking.styleName ? ` · ${esc(booking.styleName)}` : ''}<br>
      ${esc(booking.barberName)} · ${esc(booking.date)} · ${esc(booking.time)}<br>
      ${esc(booking.name)} · ${esc(booking.phone)}
    `;
    $('bookingForm').hidden = true;
    $('successCard').hidden = false;
    $('successCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
    await loadAvailability();
  } catch (err) {
    toast(err.message, true);
    if (err.message.includes('band')) await loadAvailability();
  } finally {
    btn.disabled = false;
    btn.textContent = 'Bronni tasdiqlash';
  }
}

function bindEvents() {
  $('themeToggle').addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    toast(next === 'dark' ? 'Qora mavzu yoqildi' : 'Oq mavzu yoqildi');
  });

  const bwToggle = $('bwToggle');
  if (bwToggle) {
    bwToggle.checked = localStorage.getItem('usta_bw') === '1';
    document.body.classList.toggle('bw', bwToggle.checked);
    bwToggle.addEventListener('change', () => applyBW(bwToggle.checked));
  }

  $('navToggle').addEventListener('click', () => {
    const nav = $('mainNav');
    const open = nav.classList.toggle('open');
    $('navToggle').setAttribute('aria-expanded', String(open));
  });
  $('mainNav').addEventListener('click', (e) => {
    if (e.target.tagName === 'A') {
      $('mainNav').classList.remove('open');
      $('navToggle').setAttribute('aria-expanded', 'false');
    }
  });

  $('serviceChoices').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-service]');
    if (!btn) return;
    state.serviceId = btn.dataset.service;
    document.querySelectorAll('#serviceChoices .choice').forEach((el) => el.classList.toggle('selected', el === btn));
    updateSummary();
    if (state.date) loadAvailability();
  });

  $('barberChoices').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-barber]');
    if (!btn) return;
    state.barberId = btn.dataset.barber;
    document.querySelectorAll('#barberChoices .choice').forEach((el) => el.classList.toggle('selected', el === btn));
    updateSummary();
    if (state.date) loadAvailability();
  });

  $('bookDate').addEventListener('change', (e) => {
    state.date = e.target.value;
    loadAvailability();
  });

  $('timeGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-time]');
    if (!btn || btn.disabled) return;
    state.time = btn.dataset.time;
    document.querySelectorAll('.time-slot').forEach((el) => el.classList.toggle('selected', el === btn));
    updateSummary();
  });

  $('stylesGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-style-book]');
    if (!btn) return;
    const style = state.styles.find((s) => s.id === btn.dataset.styleBook);
    if (!style) return;
    state.selectedStyleId = style.id;
    state.selectedStyleName = style.name;
    renderStyles();
    if (!state.serviceId && state.services.length) {
      state.serviceId = state.services[0].id;
      document.querySelectorAll('#serviceChoices .choice').forEach((el) => {
        el.classList.toggle('selected', el.dataset.service === state.serviceId);
      });
    }
    updateSummary();
    document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });
    toast(`${style.name} uslubi tanlandi. Xizmatni tasdiqlang.`);
  });

  $('bookingForm').addEventListener('submit', submitBooking);
  $('newBookingBtn').addEventListener('click', resetBooking);
}

async function init() {
  applyTheme(localStorage.getItem('usta_theme') === 'dark' ? 'dark' : 'light');
  $('year').textContent = new Date().getFullYear();
  bindEvents();
  resetBooking();
  initReveal();

  try {
    const [services, barbers, styles, settings] = await Promise.all([
      api('/api/services'), api('/api/barbers'), api('/api/styles'), api('/api/settings')
    ]);
    state.services = services;
    state.barbers = barbers;
    state.styles = styles;
    renderServices();
    renderMasters();
    renderStyles();
    renderChoices();
    applySettings(settings);
    updateSummary();
  } catch (err) {
    toast('Ma\'lumotlarni yuklab bo\'lmadi: ' + err.message, true);
  }

  /* PWA: ilovani telefonga o'rnatish (internet bo'lmasa ham ochiladi) */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* ignore */ });
    });
  }
}

init();
