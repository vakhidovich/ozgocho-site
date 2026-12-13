'use strict';

/*
 * Sayt fayllarini (../barbershop/public) telefon ilovasi ichiga (www/) ko'chiradi.
 * Admin fayllari ilovaga kirmaydi. Ishlashi uchun: npm run sync-www
 */

const fs = require('fs');
const path = require('path');

const mobileRoot = path.resolve(__dirname, '..');
const sitePublic = path.resolve(mobileRoot, '..', 'barbershop', 'public');
const wwwDir = path.join(mobileRoot, 'www');

if (!fs.existsSync(sitePublic)) {
  console.error(`Sayt topilmadi: ${sitePublic}`);
  process.exit(1);
}

const SKIP = new Set(['admin.html', path.join('js', 'admin.js'), path.join('css', 'admin.css')]);

function copyRecursive(src, dest) {
  let count = 0;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const relative = path.relative(sitePublic, path.join(src, entry.name));
    if (SKIP.has(relative)) continue;
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(to, { recursive: true });
      count += copyRecursive(from, to);
    } else {
      fs.copyFileSync(from, to);
      count += 1;
    }
  }
  return count;
}

fs.rmSync(wwwDir, { recursive: true, force: true });
fs.mkdirSync(wwwDir, { recursive: true });

const copied = copyRecursive(sitePublic, wwwDir);

/* Telefon ilovasi sozlamalari (server manzili tugmasi) */
fs.copyFileSync(path.join(mobileRoot, 'mobile-settings.js'), path.join(wwwDir, 'js', 'mobile-settings.js'));

const indexPath = path.join(wwwDir, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
if (!html.includes('js/mobile-settings.js')) {
  html = html.replace('</body>', '  <script src="js/mobile-settings.js"></script>\n</body>');
  fs.writeFileSync(indexPath, html, 'utf8');
}

console.log(`www tayyor: ${copied + 1} fayl ko'chirildi (${wwwDir})`);
console.log('Keyingi qadam: npx cap sync');
