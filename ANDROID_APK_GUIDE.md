# دليل تجهيز وبناء وتثبيت نسخة Android Debug APK — تطبيق فرصة (FORSA)

> **حالة البناء داخل بيئة التطوير الحالية:** تم تجهيز **Capacitor v7** ومشروع **Android الكامل (`/android/`)** وتحديث إعدادات التوافق ومزامنة ملفات الواجهة المبنية (`dist/`) والصور بنجاح، **لكن لم يتم إنشاء ملف `.apk` فعلياً داخل هذه البيئة** لأنها لا تحتوي على **Java JDK أو Android SDK أو Gradle**. يمكنك الآن استخراج ملف `app-debug.apk` القابل للتثبيت بسهولة عبر إحدى الطريقتين بالأسفل.

---

## الملفات والإعدادات التي تمت إضافتها/تحديثها
- **`capacitor.config.json`**: معرف التطبيق `com.forsa.egypt`، الاسم `فرصة - FORSA`، مجلد الويب `dist`، نظام `https` داخل WebView، وإعدادات `SplashScreen` و`StatusBar` بألوان الهوية (`#0B2545`).
- **`index.html`**: إضافة `viewport-fit=cover` لدعم الحواف الآمنة (Notch / Edge-to-Edge) على شاشات Android.
- **`package.json`**: تثبيت `@capacitor/core` و`@capacitor/cli` و`@capacitor/android` و`@capacitor/app` و`@capacitor/status-bar` و`@capacitor/splash-screen` (الإصدار 7 المتوافق مع Node 22)، وإضافة أوامر `cap:sync` و`cap:android` و`build:android-sync`.
- **`/android/`**: مشروع Android Gradle كامل (AGP `8.7.2`، Gradle `8.11.1`، `minSdkVersion 23`، `compileSdkVersion 35`، `targetSdkVersion 35`) مع:
  - دعم اللغة العربية وRTL (`android:supportsRtl="true"`).
  - أذونات `INTERNET` و`ACCESS_NETWORK_STATE`.
  - الاسم العربي `فرصة - FORSA` في `strings.xml`.
  - ألوان الهوية في `colors.xml`.
  - إعداد `buildTypes.debug` جاهز لبناء نسخة تجريبية (`debuggable true`).
  - نسخ ملفات الواجهة المبنية والصور الـ 6 داخل `android/app/src/main/assets/public`.
- **`.github/workflows/android-debug-apk.yml`**: سير عمل GitHub Actions جاهز لبناء ملف `app-debug.apk` تلقائياً ورفعه للتحميل.

---

## ملاحظات توافق مهمة مع Android وFirebase
1. **تسجيل الدخول بحساب Google داخل APK (مهم جداً):**
   - يعمل `signInWithPopup` في متصفحات الويب بشكل طبيعي، لكن داخل تطبيق Android (WebView) قد تُحظر النوافذ المنبثقة.
   - لاختبار **تسجيل الدخول بحساب Google** بسلاسة داخل ملف APK الفعلي مستقبلاً، ستحتاج لتفعيل إضافة Google Sign-In الأصلية لـ Android وإضافة **بصمة SHA-1** الخاصة بـ Debug Keystore في لوحة Firebase Console، مع تنزيل `google-services.json` ووضعه داخل `android/app/google-services.json`.
2. **Firebase Storage:**
   - لا يزال يحتاج تفعيل خدمة Storage يدوياً من لوحة Firebase Console ونشر محتوى `/storage.rules` كما هو موضح سابقاً.
3. **نطاق WebView:**
   - يعمل التطبيق داخل Capacitor على `https://localhost`؛ تأكد من بقاء `localhost` ضمن **Authorized domains** في **Firebase Authentication → Settings**.

---

## الطريقة الأولى (الأسهل بدون Android Studio): بناء APK عبر GitHub Actions
1. ارفع المشروع إلى مستودع GitHub (من زر GitHub / Export في AI Studio).
2. بعد رفع الملفات على فرع `main` أو `master`، افتح تبويب **Actions** في GitHub.
3. اختر **`Build FORSA Android Debug APK`** (إذا لم يبدأ تلقائياً اضغط **Run workflow**).
4. بعد انتهاء البناء (حوالي 3–5 دقائق)، افتح المهمة المكتملة وانزل إلى قسم **Artifacts**.
5. حمّل الملف **`forsa-debug-apk`** ثم فك الضغط عنه لتحصل على **`app-debug.apk`**.

---

## الطريقة الثانية (محلياً): بناء APK عبر Android Studio أو الطرفية
المتطلبات على جهازك: **Node.js 22 LTS**، **Java JDK 21**، و**Android Studio** (مع Android SDK 35).

1. نزّل المشروع أو استنسخه على جهازك وافتح الطرفية داخله.
2. نفّذ الأوامر التالية بالترتيب:
   ```bash
   npm install
   npm run build
   npx cap sync android
   ```
3. **عبر Android Studio:**
   ```bash
   npx cap open android
   ```
   انتظر انتهاء **Gradle Sync** ثم من القائمة العلوية:
   **Build → Build Bundle(s) / APK(s) → Build APK(s)**
   بعد الانتهاء اضغط **locate** للحصول على ملف **`app-debug.apk`**.
4. **أو عبر سطر الأوامر مباشرة:**
   - على Windows:
     ```bat
     cd android
     gradlew.bat assembleDebug
     ```
   - على macOS / Linux:
     ```bash
     cd android
     chmod +x gradlew
     ./gradlew assembleDebug
     ```
   ستجد ملف APK جاهزاً في المسار:
   ```
   android/app/build/outputs/apk/debug/app-debug.apk
   ```

---

## طريقة تثبيت `app-debug.apk` على هاتف Android
1. انقل ملف `app-debug.apk` إلى هاتفك (عبر USB أو تحميله من GitHub Artifacts / Google Drive).
2. اضغط على الملف من مدير الملفات لبدء التثبيت.
3. إذا ظهرت رسالة أمان عن التطبيقات من مصادر غير معروفة، افتح **الإعدادات → السماح من هذا المصدر** (Allow from this source).
4. أكمل التثبيت واضغط **فتح** لتجربة تطبيق **فرصة — FORSA**.
5. عند أي تعديل مستقبلي على واجهة التطبيق أو Firebase، كرر فقط `npm run build && npx cap sync android` قبل إعادة بناء APK.
