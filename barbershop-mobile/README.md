# USTA BARBER — telefon ilovasi (Android + iPhone)

Sartaroshxonaga onlayn yozilish ilovasi. Bitta loyiha — ikkala tizim uchun.
Ichidagi sayt `../barbershop` dan olinadi, ma'lumotlar o'sha serverdan keladi
(xizmatlar, ustalar, bo'sh vaqtlar, bron qilish).

## Eng oson yo'l — telefonga hozir o'rnatish (PWA)

Android Studio / Xcode kerak emas:

1. Kompyuterda serverni yoqing: `barbershop/` papkasida `npm start`
2. Telefonda shu Wi-Fi ga ulaning va brauzerda oching:
   `http://<kompyuter-IP>:3000` (masalan `http://192.168.1.10:3000`)
3. Brauzer menyusida **"Ilovani o'rnatish" / "Add to Home Screen"** ni bosing.
   Ilova telefonda o'z ikonkasi bilan paydo bo'ladi.

iPhone'da: Safari → **Ulashish** → **"Ekranga qo'shish"**.

> Internetga chiqarilgan sayt (https) bo'lsa, xuddi shu yo'l bilan istalgan telefonda ishlaydi.

## To'liq ilova (APK / IPA) yig'ish

Texnologiya: **Capacitor 7** (bir kod — Android va iOS). Node.js 20+ kerak.

## Tayyor APK

**`dist/usta-barber.apk`** (5,8 MB) — telefonga yuborib, ustiga bosib
o'rnatish mumkin (debug kalit bilan imzolangan, Play Store uchun release
kalit alohida kerak). O'rnatgach, birinchi ochilishda server manzilini
kiriting (pastga qarang).

### Avval har safar

```bash
cd barbershop-mobile
npm install
npm run sync-www   # sayt fayllarini www/ ga ko'chiradi
npx cap sync       # www ni android/ (va ios/) loyihasiga nusxalaydi
```

### Android (APK)

Kerak: [Android Studio](https://developer.android.com/studio) (SDK bilan birga keladi)
va **JDK 21** (Capacitor 7 shuni talab qiladi; JDK 17 bilan `invalid source release: 21` xatosi chiqadi).

```bash
npm run sync-www
npx cap add android   # birinchi marta (bu yerda allaqachon yaratilgan)
npx cap sync android
npx cap open android  # Android Studio ochiladi
```

Android Studio'da: **Build → Build App Bundle(s) / APK(s) → Build APK(s)**
yoki telefonga to'g'ridan-to'g'ri: USB kabel + **Run**.

Buyruq satridan (Android SDK o'rnatilgach):

```bash
cd android && gradlew assembleDebug   # test APK: app/build/outputs/apk/debug/app-debug.apk
```

> **Eslatma (Windows):** loyiha yo'li arab/kirill belgilari va bo'shliqlarni
> o'z ichiga olsa, Gradle `javac` xato beradi (`Illegal char`). Bunday holda
> loyihani `C:\bapp\mobile` kabi qisqa ASCII manzilga ko'chirib yig'ing va
> `GRADLE_USER_HOME` ni ham ASCII papkaga (`C:\btools\gradle-home`) qo'ying.

### iPhone (IPA) — faqat Mac'da

`ios/` loyihasi tayyor (Capacitor 7 SPM shablonidan Windows'da yig'ilgan:
bundle id `com.ustabarber.app`, nom "USTA BARBER", ikonka/splash joylangan,
Wi-Fi dagi lokal serverga `http://` ulanish ruxsatlari — `NSAllowsLocalNetworking`
va `NSLocalNetworkUsageDescription` — Info.plist ga qo'shilgan).
Windows'da IPAning o'zi yig'ilmaydi, shuning uchun Mac'da faqat yakuniy qadamlar qoladi:

```bash
npm install
npm run sync-www
npx cap sync ios     # web fayllar + plaginlar ulanadi (SPM paketlar GitHub'dan yuklanadi — internet kerak)
npx cap open ios     # Xcode ochiladi
```

Xcode'da: Apple ID jamoasini tanlang (**Signing & Capabilities → Team**),
iPhone ulab **Run** bosing. Eslatma: bepul Apple ID imzosi bilan ilova
telefonga o'rnatiladi (cheklovlar bilan); App Store'ga chiqarish uchun
Apple Developer Program ($99/yil) kerak — **Product → Archive**.

## Ilova ishga tushganda server manzili

Ilova birinchi ochilishda **"Sartaroshxona serveri"** manzilini so'raydi:

- Test (kompyuter + telefon bir Wi-Fi da): `http://192.168.1.10:3000`
  (kompyuter IP sini `ipconfig` buyrug'i bilan ko'ring)
- Internet sayt: `https://sizning-saytingiz.uz`

Manzilni keyin ham o'zgartirish mumkin — ekrandagi **⚙** tugma.
Manzil telefonda saqlanadi; server o'zgarsa ilovani qayta yig'ish shart emas.

> **Eslatma:** `http://` (LAN test) uchun Android'da `usesCleartextTraffic`,
> iPhone'da esa `NSAllowsLocalNetworking` + lokal tarmoq tavsifi yoqilgan.
> Internetga (https) chiqarishda Android'dagisini o'chirish tavsiya etiladi.

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `capacitor.config.json` | appId (`com.ustabarber.app`), nom, splash/status ranglari |
| `scripts/sync-www.js` | `../barbershop/public` → `www/` nusxalaydi (admin kirmaydi) |
| `mobile-settings.js` | Ilovadagi ⚙ tugma + server manzili oynasi |
| `resources/icon.png`, `splash.png` | Ikonka manbalari (1024 / 2732) |
| `www/` | Yig'ladigan sayt (avtomatik yaratiladi, `npm run sync-www`) |
| `android/` | Android Studio loyihasi (ikonka va splash bilan) |
| `ios/` | Xcode loyihasi (SPM, ikonka/splash, lokal tarmoq ruxsatlari bilan) — Mac'da `cap sync ios` dan keyin ochiladi |
| `dist/usta-barber.apk` | Tayyor Android APK (telefonga o'rnatish uchun) |

Ikonkani almashtirish: `resources/icon.png` ni yangilab,
`npx capacitor-assets generate` buyrug'ini bajaring.
