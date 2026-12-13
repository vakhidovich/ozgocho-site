'use strict';

/*
 * API bazasi (server manzili).
 * - Oddiy sayt (PWA)da: '' — ma'lumotlar shu saytning o'zidan olinadi.
 * - Telefon ilovasida (Capacitor): foydalanuvchi "Sozlamalar"dan
 *   server manzilini kiritadi (masalan http://192.168.1.10:3000),
 *   u localStorage da saqlanadi va shu yerda o'qiladi.
 */
window.BARBER_API_BASE = (() => {
  try {
    return String(localStorage.getItem('usta_server_url') || '').replace(/\/+$/, '');
  } catch (_) {
    return '';
  }
})();
