'use strict';

/*
 * Faqat telefon ilovasida (Capacitor) ishlaydi:
 *  - Birinchi ochilishda server manzilini so'raydi
 *  - Ekrandagi "⚙" tugmasi server manzilini keyin ham o'zgartirishga ruxsat beradi
 * Manzil localStorage ga saqlanadi, api-config.js uni o'qib API so'rovlariga qo'shadi.
 */

(function () {
  const isNative =
    (typeof window !== 'undefined' && !!window.Capacitor) ||
    location.protocol === 'capacitor:' ||
    location.protocol === 'file:';
  if (!isNative) return;

  const STORAGE_KEY = 'usta_server_url';

  function style(el, css) { Object.assign(el.style, css); return el; }

  function showSettings(autoOpened) {
    if (document.getElementById('usta-server-modal')) return;

    const overlay = style(document.createElement('div'), {
      position: 'fixed', inset: '0', zIndex: '10000', display: 'flex',
      alignItems: 'center', justifyContent: 'center', padding: '20px',
      background: 'rgba(0,0,0,.55)'
    });
    overlay.id = 'usta-server-modal';

    const card = style(document.createElement('div'), {
      background: '#fff', color: '#171717', borderRadius: '16px', padding: '24px',
      width: '100%', maxWidth: '420px', boxShadow: '0 20px 50px rgba(0,0,0,.3)'
    });

    const title = document.createElement('h2');
    title.textContent = 'Sartaroshxona serveri';
    style(title, { margin: '0 0 8px', fontSize: '20px' });

    const text = document.createElement('p');
    text.textContent = autoOpened
      ? 'Bronlar ishlashi uchun server manzilini kiriting. Kompyuterdagi server: http://192.168.x.x:3000 (telefon bilan bir Wi-Fi da). Internet sayt bo\'lsa: https://sizning-saytingiz.uz'
      : 'Server manzili o\'zgartirilsa, ilova qayta yuklanadi.';
    style(text, { margin: '0 0 14px', fontSize: '14px', lineHeight: '1.5', color: '#555' });

    const input = document.createElement('input');
    input.type = 'url';
    input.inputMode = 'url';
    input.placeholder = 'http://192.168.1.10:3000';
    input.value = '';
    try { input.value = localStorage.getItem(STORAGE_KEY) || ''; } catch (_) { /* ignore */ }
    style(input, {
      width: '100%', boxSizing: 'border-box', padding: '12px', fontSize: '16px',
      border: '1px solid #ccc', borderRadius: '10px', marginBottom: '12px'
    });

    const error = style(document.createElement('p'), { margin: '0 0 10px', color: '#dc2626', fontSize: '13px', display: 'none' });

    const row = style(document.createElement('div'), { display: 'flex', gap: '10px' });
    const save = document.createElement('button');
    save.type = 'button';
    save.textContent = 'Saqlash';
    style(save, {
      flex: '1', padding: '12px', fontSize: '16px', fontWeight: '700', border: '0',
      borderRadius: '10px', background: '#0d9488', color: '#fff', cursor: 'pointer'
    });
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = 'Bekor qilish';
    style(cancel, {
      flex: '1', padding: '12px', fontSize: '16px', fontWeight: '600', borderRadius: '10px',
      background: '#fff', color: '#171717', border: '1px solid #ccc', cursor: 'pointer'
    });

    function close() { overlay.remove(); }

    save.addEventListener('click', () => {
      const value = input.value.trim().replace(/\/+$/, '');
      if (!/^https?:\/\/[^\s/$.?#].+\.[^\s]+$/i.test(value) && !/^https?:\/\/\d{1,3}(\.\d{1,3}){3}(:\d+)?$/i.test(value) && !/^https?:\/\/localhost(:\d+)?$/i.test(value)) {
        error.textContent = 'Manzilni to\'g\'ri kiriting. Masalan: http://192.168.1.10:3000';
        error.style.display = 'block';
        return;
      }
      try { localStorage.setItem(STORAGE_KEY, value); } catch (_) { /* ignore */ }
      location.reload();
    });

    cancel.addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

    card.append(title, text, input, error, row);
    row.append(save, cancel);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    setTimeout(() => input.focus(), 300);
  }

  function addGearButton() {
    if (document.getElementById('usta-server-gear')) return;
    const btn = style(document.createElement('button'), {
      position: 'fixed', right: '14px', bottom: '14px', zIndex: '9999',
      width: '48px', height: '48px', borderRadius: '50%', border: '0', cursor: 'pointer',
      background: '#0d9488', color: '#fff', fontSize: '22px',
      boxShadow: '0 6px 18px rgba(0,0,0,.3)'
    });
    btn.id = 'usta-server-gear';
    btn.type = 'button';
    btn.textContent = '⚙';
    btn.title = 'Server manzili';
    btn.setAttribute('aria-label', 'Server manzili');
    btn.addEventListener('click', () => showSettings(false));
    document.body.appendChild(btn);
  }

  function init() {
    addGearButton();
    let saved = '';
    try { saved = localStorage.getItem(STORAGE_KEY) || ''; } catch (_) { /* ignore */ }
    if (!saved) showSettings(true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
