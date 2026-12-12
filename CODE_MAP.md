# CODE_MAP — خريطة كود محفظ AI

> مولّدة آليًا (AST) + شرح يدوي. اقرأ هذا الملف **قبل** فتح الكود: يكفي غالبًا لمعرفة أين تعدّل.
> الأسهم حقيقية من الكود (imports / re_exports / calls_api). آخر تحديث: 2026-12-09. إن تغيّر الكود كثيرًا أعد توليدها.

## ملخص المعمارية
- **العميل**: React 19 + Vite في `src/`. الدخول `src/main.jsx` → `App.jsx` → صفحات/تبويبات. الحالة عبر Contexts (`AuthContext`, `LanguageContext`, `ThemeContext`, `NotificationContext`).
- **الخادم**: Express 5 في `server/index.js` (منفذ 3000؛ Vite middleware في التطوير؛ Vercel عبر `api/index.js`). كل `/api` محمي بـ `server/middleware/auth.js` (Firebase ID token).
- **البيانات**: Firebase Auth/Firestore/Storage/FCM. مسارات JSON القديمة متوقفة بـ 410 وحُذفت ملفاتها.
- **الذكاء**: Gemini (`@google/genai`) + HuggingFace Whisper للتسميع.

## العيوب المكتشفة
### 🐞 خلل (0)
- أُغلقت في 2026-12-09 (سجل QA): BUG-001 تمرير import.meta.env كاملًا كشف مفتاح Gemini في الملفات العامة (firebase.js)، BUG-006 لا إشعار للمعلمة عند إرسال جلسة، BUG-007 حماية آخر مشرف في الواجهة فقط، BUG-008 تبويب التحليلات بلا بيانات. ⚠️ BUG-001 يحتاج أيضًا إلغاء المفتاح القديم وحذف VITE_GEMINI_API_KEY من Vercel، وBUG-007 يحتاج نشر قواعد Firestore.
- أُغلقت في 2026-12-06 (فحص 5 ديسمبر، MFT-101..114): المحرك لا يوحّد ترتيب الشدة والحركة (النص الصحيح بصيغة NFC كان 81–89%)، الصوت يفشل كليًا عند تعطّل Gemini/Whisper مع وجود نص المتصفح، «لم تبدأ التسميع بعد» مع وجود تدريب، خيار «بدون معلمة» في إنشاء حلقة يرجع 400، ملف الطالبة عند المعلمة بلا dialog/Escape وتبويباته تنضغط، قائمة التوزيع تضم المعلمات، الاسم غير موحّد (سَفَر/محفظ AI ← المحفظ)، المعالج يحدد الجزء 1 و30 افتراضيًا، طلب الخطة يرجع 404 ويتكرر، التفسير يقرأ الرد دون res.ok، صيغ الأعداد، معرّف المنشور في اسم زر الإعجاب، أصفار الرسم فوق التواريخ.
- أُغلقت في 2026-12-02 (فحصا 26 و29 نوفمبر): خطأ الدخول يغلق النافذة (AuthContext)، قراءة رموز الحلقات لأي حساب (firestore.rules)، أصفار وهمية في لوحة المشرف، صفحة بيضاء لأي رابط غير موجود (NotFound)، خانة رقم الصفحة ترفض الأرقام العربية وتتجاهل خارج المدى، حد «غير نشطة» عند اليوم 7، og:image نسبي، صورة dicebear الخارجية، تباين الأزرار الخضراء، إطار التركيز المخفي، نافذة الملف الشخصي بلا dialog، قوائم select بلا اسم.

### ⧉ تكرار (0)
- أُغلقت في 2026-11-15: المستند الافتراضي للمستخدم صار `defaultUserFields()` واحدًا في AuthContext؛ قيم الهدف اليومي الافتراضية مشتركة في `src/lib/planDefaults.js` (الشاشتان تكتبان نفس حقول preferences)؛ درجة مسار Gemini المباشر صارت من الخوارزمية نفسها (درجة النموذج في `modelAccuracy`).

### ☠ ميت (0)
- حُذفت في 2026-11-15 كل الملفات الميتة (16 ملفًا + AdminPanel + NotificationManager + `server/db.json` و`safar_data.json` وسكربت حصر العضويات القديم + `public/mock-google-login.html`).

### 🌐 غير مترجم (معروف)
- تُرجمت في 2026-12-06 بوابتا المعلمة والمشرف وMyPlanManager وFiveFortressesPlan وLearningStyleProfiler عبر tx('عربي', 'English'). يبقى عربيًا عمدًا: الأسماء والبيانات المخزنة (قيم الخيارات، أوصاف الأوسمة، نص طلب المساعد) وأسماء الأجزاء والسور. أي نص عربي جديد في الواجهة يُكتب داخل tx().

## خريطة طلبات API (عميل → ملف الخادم)
- `src/components/AiAssistant.jsx` → `server/index.js`
- `src/components/AnalyticsView.jsx` → `server/routes/groups.js`
- `src/components/Community.jsx` → `server/routes/community.js`
- `src/components/FiveFortressesPlan.jsx` → `server/index.js`
- `src/components/QuranInteractiveView.jsx` → `server/index.js`
- `src/components/SimilaritiesView.jsx` → `server/index.js`
- `src/components/admin/AdminCommunityView.jsx` → `server/routes/community.js`
- `src/components/admin/AdminDashboard.jsx` → `server/routes/groups.js`
- `src/components/admin/AdminDistributionView.jsx` → `server/routes/groups.js`
- `src/components/admin/AdminPerformanceDashboard.jsx` → `server/routes/groups.js`
- `src/components/admin/AdminPerformanceDashboard.jsx` → `server/index.js`
- `src/components/onboarding/JoinGroupModal.jsx` → `server/routes/groups.js`
- `src/components/teacher/TeacherGroupsView.jsx` → `server/routes/groups.js`
- `src/components/teacher/TeacherReportsView.jsx` → `server/routes/groups.js`
- `src/components/teacher/TeacherStudentProfileModal.jsx` → `server/routes/groups.js`
- `src/components/teacher/TeacherStudentsView.jsx` → `server/routes/groups.js`
- `src/context/NotificationContext.jsx` → `server/routes/community.js`
- `src/hooks/useRecitationRecorder.js` → `server/index.js`
- `src/lib/firebase.js` → `server/routes/community.js`
- `src/lib/fortressService.js` → `server/index.js`
- `src/lib/learningProfileService.js` → `server/index.js`
- `src/pages/OnboardingWizard.jsx` → `server/routes/groups.js`

## طبقة: مشترك (Cross-cutting)
_سياقات، Firebase، api، ترجمة، عناصر UI عامة — يستخدمها الجميع_

### `src/components/SafeBoundary.jsx`
- **يفعل:** يلتقط أي خطأ عرض في الشجرة ويعرض بطاقة مطمئنة (عربي أو إنجليزي حسب `<html lang>` الذي يضبطه LanguageContext) مع نص الخطأ وزرين: استئناف (يصفّر الحالة) أو الذهاب إلى /dashboard.
- **لماذا:** في React الخطأ غير الملتقط يفرّغ الشاشة كلها؛ هذا يمنع الشاشة البيضاء.
- **متى:** يلف التطبيق كله في main.jsx، ويُستخدم أيضًا داخل Dashboard حول التبويبات.
- **إن تعطّل:** أي خطأ عرض = شاشة بيضاء.
- **انتبه:** زر الاستئناف يعيد عرض نفس الشجرة، فإن كان الخطأ ثابتًا سيظهر مجددًا فورًا. | مكوّن class فلا يستخدم useLanguage؛ يقرأ document.documentElement.lang.
- **يستخدمه:** main.jsx, Dashboard.jsx

### `src/components/ThemeToggle.jsx`
- **يفعل:** زر تبديل الثيم بحركة framer-motion، touchTarget يكبّره لـ 44px على الجوال.
- **لماذا:** إمكانية الوصول (حجم لمس 44px).
- **متى:** في الهيدر.
- **إن تعطّل:** لا تبديل للثيم.
- **يستخدم:** ThemeContext.jsx, LanguageContext.jsx
- **يستخدمه:** LandingNavbar.jsx, Dashboard.jsx

### `src/components/ui/Button.jsx`
- **يفعل:** زر بأصناف btn-{variant} مع أيقونة اختيارية وحركة hover/tap.
- **لماذا:** توحيد شكل الأزرار.
- **إن تعطّل:** الأزرار التي تستخدمه تختفي.
- **يستخدمه:** OnboardingWizard.jsx

### `src/components/ui/Card.jsx`
- **يفعل:** div بصنف glass-card يرتفع 5px عند المرور (يمكن تعطيله بـ hover=false).
- **لماذا:** بطاقة زجاجية موحدة.
- **إن تعطّل:** البطاقات التي تستخدمه تختفي.
- **يستخدمه:** AnalyticsView.jsx, MindMapsView.jsx, SimilaritiesView.jsx, VisualProgressTracker.jsx, Dashboard.jsx, OnboardingWizard.jsx

### `src/components/ui/Logo.jsx`
- **يفعل:** شعار SVG (شكل كتاب/قلب بتدرج أخضر تركوازي ونقاط بنفسجية من هوية سفر) يُرسم بحركة framer-motion، مع نص اختياري.
- **لماذا:** هوية بصرية موحدة.
- **متى:** في نافذة الدخول، المعالج، وشريط وتذييل الصفحة التعريفية.
- **إن تعطّل:** يختفي الشعار.
- **يستخدمه:** AuthModal.jsx, LandingFooter.jsx, LandingNavbar.jsx, OnboardingWizard.jsx

### `src/context/AuthContext.jsx`
- **يفعل:** يستمع لـ onAuthStateChanged ويحمّل users/{uid} من Firestore (أو ينشئ مستندًا افتراضيًا إن لم يوجد)، مع منع تحميلين متزامنين لنفس المستخدم. يوفر: user، activeRole/availableRoles/setActiveRole (الدور النشط محفوظ في localStorage لكل مستخدم)، login/signup (Firebase Auth بريد+كلمة مرور، رسائل خطأ عربية)، getRedirectResult عند التحميل (يحفظ رمز فشل redirect جوجل في sessionStorage لتعرضه AuthModal)، loginWithGoogle (ينتظر loadAuthenticatedProfile ويرجع الملف الكامل حتى يكون user في السياق قبل التنقل)، logout، deleteAccount، updateUserData (يسمح فقط بـ name/photoURL/preferences/favorites/fortressPlan/hasCompletedWizard ويرفض حقول الحفظ)، applyConfirmedUser (يقبل ملفًا فقط إن كان persisted ولنفس المستخدم)، refreshUserData (من الخادم مباشرة getDocFromServer، يرفض الكاش والكتابات المعلقة)، hasRole.
- **لماذا:** قائمة الحقول المسموحة تطابق firestore.rules (isSafeProfileUpdate) حتى لا تُرفض الكتابة. الحماية من السباق (التحقق أن auth.currentUser لم يتغير قبل setUser) تمنع ظهور بيانات مستخدم سابق بعد تبديل الحساب.
- **متى:** يغلف التطبيق كله؛ لا يعرض أي شيء حتى ينتهي loading الأول. كل شاشة تقرأ user منه.
- **انتبه (حي):** بعد الدخول يستمع onSnapshot لـ users/{uid} ويدمج التغييرات في user (من جهاز آخر أو من الخادم: streak، الصفحات المصرّحة، الأدوار)؛ يتجاهل الكتابات المعلّقة والمستند المحذوف.
- **انتبه (loading):** loading العام للتحميل الأول فقط. login/signup لا يضبطانه إلى true، لأن `{!loading && children}` يمسح الشجرة كلها فتنغلق AuthModal قبل عرض الخطأ؛ AuthModal يستخدم isLoading المحلي.
- **إن تعطّل:** التطبيق كله — 50+ ملفًا يستخدم useAuth.
- **انتبه:** الحقول الافتراضية لحساب جديد في `defaultUserFields()` (يستخدمها signup وloadAuthenticatedProfile) — أي تعديل عليها يجب أن تقبله قاعدة isSafeInitialUser. | hasRole('teacher') يرجع true للمشرف، لكن grantedRoles لا يعطيه دور المعلم في مبدّل الأدوار. | deleteAccount يستدعي DELETE /api/user/me (server/accountDeletion.js يحذف كل البيانات ثم حساب Auth بصلاحية Admin — لا حاجة لإعادة الدخول)، ثم signOut ومسح ma7fath_user وسجلات المحادثة المحلية. Dashboard لا ينتقل لـ / إلا عند النجاح. | signup لا يضبط activeRole (يبقى من الحالة السابقة). | login يستدعي loadAuthenticatedProfile بينما onAuthStateChanged يستدعيها أيضًا — منع التكرار عبر profileLoadsRef. | logout يمسح مفاتيح ma7fath_active_tab:* من sessionStorage حتى يبدأ الدخول التالي من الرئيسية.
- **يستخدم:** firebase.js
- **يستخدمه:** AiAssistant.jsx, AuthModal.jsx, BottomNavBar.jsx, Community.jsx, FiveFortressesPlan.jsx, FiveFortressesVisualMap.jsx, LearningStyleProfiler.jsx, MindMapsView.jsx, MyPlanManager.jsx, ProtectedRoute.jsx, QuickSettingsMenu.jsx, QuranInteractiveView.jsx, QuranMapPage.jsx, RoleSwitcherMenu.jsx, Sidebar.jsx, SimplifiedFortressPlan.jsx, UserProfileModal.jsx, LandingFooter.jsx, LandingHero.jsx, LandingNavbar.jsx, JoinGroupModal.jsx, TeacherDashboard.jsx, TeacherGroupsView.jsx, TeacherReportsView.jsx, TeacherStudentProfileModal.jsx, TeacherStudentsView.jsx, NotificationContext.jsx, useRecitationRecorder.js, main.jsx, Dashboard.jsx, LandingPage.jsx, OnboardingWizard.jsx

### `src/context/LanguageContext.jsx`
- **يفعل:** يحفظ اللغة (ar افتراضيًا) في localStorage مفتاح ma7fath_lang، ويضبط dir/lang على <html> (الخط من CSS: --font-body/--font-heading = IBM Plex Sans Arabic، و--font-quran = Noto Naskh Arabic للآيات والأحاديث)، ويوفر t(key) من قواميس i18n/ar وen.
- **لماذا:** التطبيق ثنائي اللغة وعربي أولًا؛ اتجاه RTL يجب أن يُضبط على مستوى المستند لا المكوّن.
- **متى:** عند الإقلاع وعند كل تغيير لغة.
- **إن تعطّل:** useLanguage ترمي خطأ خارج المزوّد → تنهار أي شاشة تستخدمه.
- **انتبه:** يصدّر tx(ar, en) للنص الثنائي داخل المكوّنات؛ يقرأ متغيرًا يُحدَّث أثناء رسم المزوّد، فلا تستدعه على مستوى الوحدة (ثابت خارج الدوال) لأنه يُقيَّم مرة واحدة باللغة الأولى. | بعض المكوّنات ما زالت تكتب ternary (isRTL ? 'عربي' : 'English') — كلاهما صحيح.
- **يستخدم:** ar.js, en.js
- **يستخدمه:** AppUpdatePrompt.jsx, AuthModal.jsx, BottomNavBar.jsx, CelebrationOverlay.jsx, DocumentationModal.jsx, FiveFortressesPlan.jsx, FiveFortressesVisualMap.jsx, JuzMultiSelector.jsx, LearningStyleProfiler.jsx, MindMapsView.jsx, MoreToolsModal.jsx, MyPlanManager.jsx, NotificationCenter.jsx, PresentationModal.jsx, PullToRefresh.jsx, QuickSettingsMenu.jsx, QuranInteractiveView.jsx, QuranMapPage.jsx, ReviewReminderAlert.jsx, RoleSwitcherMenu.jsx, Sidebar.jsx, ThemeToggle.jsx, UserProfileModal.jsx, AdminDashboard.jsx, AdminDistributionView.jsx, AdminPerformanceDashboard.jsx, LandingFAQ.jsx, LandingFeatures.jsx, LandingFooter.jsx, LandingHero.jsx, LandingNavbar.jsx, LandingScreens.jsx, JoinGroupModal.jsx, TeacherDashboard.jsx, TeacherGroupsView.jsx, TeacherReportsView.jsx, TeacherStudentProfileModal.jsx, TeacherStudentsView.jsx, main.jsx, Dashboard.jsx, OnboardingWizard.jsx

### `src/context/NotificationContext.jsx`
- **يفعل:** يجمع ثلاثة أشياء: (1) إشعارات الخادم (/api/notifications: جلب، مقروء، حذف) مدموجة مع إشعارات محلية (تذكير/إنجاز) معلّمة بـ source، وتسجيل الجهاز لإشعارات الدفع (requestFcmToken) عند الدخول إن كان الإذن ممنوحًا وعند تفعيل إشعارات المتصفح. (2) تذكير المراجعة اليومي: إعدادات في localStorage (ma7fath_daily_reminder، الافتراضي 20:30)، فحص كل 20 ثانية، تأجيل، نغمة Web Audio، إشعار نظام عبر Service Worker، ونافذة تنبيه داخلية. (3) الاحتفالات والـ toast والصوت (notifyAndCelebrate، triggerCelebration بنغمة arpeggio).
- **لماذا:** مكان واحد لكل ما 'ينبّه' المستخدم، لأن التذكير والاحتفال والإشعار يتشاركون إعداد الصوت.
- **متى:** يُحمَّل بعد AuthProvider؛ يجلب إشعارات الخادم عند تغير المستخدم؛ مؤقت التذكير يعمل طالما التطبيق مفتوح.
- **إن تعطّل:** NotificationCenter وReviewReminderAlert وCelebrationOverlay وDashboard وكل من يستدعي notifyAndCelebrate.
- **انتبه:** التنبيه داخل التطبيق يعمل والتطبيق مفتوح (setInterval)، والتذكير نفسه يُرسل أيضًا كإشعار دفع من الخادم: كل تغيير في enabled/time/focusArea يُحفظ بعد 800ms عبر PUT /api/notifications/reminder (enabled يُرسل true فقط إن كان الإذن ممنوحًا أو على تطبيق أصلي). حين ينجح الحفظ (serverReminderRef) لا يعرض الجهاز إشعار المتصفح المحلي حتى لا يتكرر (التجربة isTest تعرضه دائمًا). | lastTriggeredDate تاريخ محلي (localDateKey) مثل وقت التذكير — لا تستخدم toISOString (UTC). | markAllAsRead وclearAll يستدعيان الخادم فقط إن وُجدت إشعارات خادم متأثرة، فالمحلية تُعلَّم/تُمسح حتى دون اتصال. | الإشعارات المحلية تضيع عند تحديث الصفحة.
- **يستخدم:** AuthContext.jsx, api.js, firebase.js, community.js, utils/platform.js
- **يستخدمه:** CelebrationOverlay.jsx, FiveFortressesVisualMap.jsx, MindMapsView.jsx, NotificationCenter.jsx, QuranMapPage.jsx, ReviewReminderAlert.jsx, SimplifiedFortressPlan.jsx, main.jsx, Dashboard.jsx, OnboardingWizard.jsx

### `src/context/ThemeContext.jsx`
- **يفعل:** isDark من localStorage('theme') أو تفضيل النظام، ويضيف/يزيل class 'dark' على body.
- **لماذا:** الثيم الليلي الزمردي مطبق عبر CSS variables مرتبطة بـ body.dark.
- **متى:** عند الإقلاع وعند الضغط على ThemeToggle.
- **إن تعطّل:** الثيم يعلق على وضع واحد.
- **يستخدمه:** ThemeToggle.jsx, main.jsx, Dashboard.jsx

### `src/i18n/ar.js`
- **يفعل:** مفاتيح النصوص العربية للصفحة التعريفية والتنقل (nav_*, hero_*, stats_*, showcase_*...).
- **لماذا:** مصدر t() في LanguageContext.
- **إن تعطّل:** تظهر المفاتيح بدل النصوص.
- **انتبه:** يغطي أساسًا الصفحة التعريفية؛ معظم اللوحة نصوصها مكتوبة مباشرة في المكونات.
- **يستخدمه:** LanguageContext.jsx

### `src/i18n/en.js`
- **يفعل:** نفس مفاتيح ar.js بالإنجليزية.
- **لماذا:** دعم اللغة الإنجليزية.
- **إن تعطّل:** تظهر المفاتيح عند اختيار الإنجليزية.
- **يستخدمه:** LanguageContext.jsx

### `src/lib/api.js`
- **يفعل:** fetchWithAuth(url, options): تأخذ ID Token من auth.currentUser وتضيفه كـ Authorization: Bearer، وتحوّل body الكائن إلى JSON تلقائيًا، ثم ترجع Response الخام (لا تفحص res.ok ولا تحلل JSON).
- **لماذا:** هي الباب الوحيد الموحّد لكل طلبات /api المحمية؛ الخادم (middleware/auth.js) يرفض أي طلب بلا توكن. بدونها كل مكوّن سيكرر منطق التوكن.
- **متى:** تُستدعى عند كل طلب محمي للخادم. إن لم يكن هناك مستخدم مسجل ترمي خطأ فورًا قبل الإرسال.
- **إن تعطّل:** كل استدعاءات calls_api في الخريطة (~20 ملفًا) تتوقف.
- **انتبه:** ترمي استثناء (لا ترجع Response) إذا لم يكن المستخدم مسجلًا — يجب لفّها بـ try/catch. | تُعدّل options.body في مكانها (mutation) عند تحويله لـ JSON. | بعض الطلبات تستخدم fetch العادي بدلها عمدًا (lookup، quran/reference) لأنها عامة.
- **يستخدم:** firebase.js
- **يستخدمه:** AiAssistant.jsx, AnalyticsView.jsx, Community.jsx, FiveFortressesPlan.jsx, QuranInteractiveView.jsx, QuranMapPage.jsx, SimilaritiesView.jsx, AdminDashboard.jsx, AdminDistributionView.jsx, AdminPerformanceDashboard.jsx, JoinGroupModal.jsx, TeacherDashboard.jsx, TeacherGroupsView.jsx, TeacherReportsView.jsx, TeacherStudentProfileModal.jsx, TeacherStudentsView.jsx, NotificationContext.jsx, useRecitationRecorder.js, fortressService.js, learningProfileService.js, OnboardingWizard.jsx

### `src/lib/nativeApi.js` و`src/lib/nativePush.js`
- **يفعل:** nativeApi يغلّف window.fetch في تطبيق Capacitor فقط ليرسل /api/... إلى https://al-mahfath.vercel.app (أو VITE_NATIVE_API_ORIGIN)، ويُستدعى أول main.jsx (BUG-010). nativePush يسجّل رمز FCM الأصلي عبر @capacitor/push-notifications على أندرويد ويرسله لـ /api/notifications/register-token، ويستقبل الإشعارات في المقدمة والضغط عليها (BUG-005).
- **انتبه:** iOS يعطي رمز APNs لا يقبله FCM — متروك حتى يوجد مشروع iOS بـ Firebase Messaging. الدخول بجوجل في التطبيق عبر @capacitor-firebase/authentication في AuthModal (BUG-004) ويحتاج google-services.json وبصمة SHA-1 في Firebase.

### `src/lib/firebase.js`
- **يفعل:** تهيئ تطبيق Firebase مرة واحدة (على al-mahfath.vercel.app يصبح authDomain هو نفس النطاق، وvercel.json يمرّر /__/auth/* إلى firebaseapp.com) وتصدّر auth وdb (Firestore) وstorage وgoogleProvider وusesSameSiteAuth. تربط المحاكيات المحلية إذا اختار firebaseEmulatorConfig ذلك. توفر requestFcmToken (طلب إذن الإشعارات، أخذ توكن FCM، حفظه في localStorage، وتسجيله في الخادم عبر POST /api/notifications/register-token بتوكن الدخول) وonForegroundMessage. تجري testConnection عند التحميل.
- **لماذا:** نقطة الاتصال الوحيدة بـ Firebase لكل الواجهة؛ الإعدادات تأتي من firebase-applet-config.json في الجذر.
- **متى:** تُنفَّذ عند تحميل أول ملف يستوردها (AuthContext عبر main.jsx) قبل ظهور أي شاشة.
- **إن تعطّل:** AuthContext وكل من يقرأ Firestore مباشرة (لوحات المعلم والمشرف، الخدمات) ينكسرون.
- **انتبه:** requestFcmToken تستدعي Notification.requestPermission — لا تستدعها تلقائيًا إلا إن كان الإذن granted مسبقًا وإلا ظهرت نافذة الإذن فجأة. | FCM للويب لا يعمل داخل WebView تطبيق Capacitor (أندرويد/iOS) — الإشعارات الأصلية تحتاج @capacitor/push-notifications. | مفتاح VAPID مكتوب داخل الكود. | مهلة إعادة محاولة Storage مضبوطة على 30 ثانية (الافتراضي 10 دقائق كان يعلّق نافذة رفع الصورة). | كل نطاق في SAME_SITE_AUTH_HOSTS يجب إضافة https://<host>/__/auth/handler له في Authorized redirect URIs لعميل Google OAuth، وإلا يفشل الدخول بجوجل بخطأ redirect_uri_mismatch.
- **يستخدم:** firebaseEmulatorConfig.js, community.js
- **يستخدمه:** AuthModal.jsx, FiveFortressesPlan.jsx, UserProfileModal.jsx, AdminDashboard.jsx, AuthContext.jsx, api.js, fortressService.js, learningProfileService.js, portfolioService.js, uiConfiguration.js, OnboardingWizard.jsx, NotificationContext.jsx

- **انتبه (BUG-001):** لا تمرّر import.meta.env كاملًا لأي دالة — Vite يضمّن حينها كل متغيرات VITE_* في الملفات العامة (هكذا انكشف مفتاح Gemini). مرّر المفاتيح المطلوبة بالاسم فقط؛ tests/env-exposure.test.js يفشل إن عاد ذلك.
### `src/lib/firebaseEmulatorConfig.js`
- **يفعل:** resolveFirebaseTarget: ترجع إعدادات الإنتاج دائمًا ما لم يكن VITE_MA7FATH_EMULATOR=1، وعندها تشترط وضع emulator + DEV + مضيف محلي وإلا ترمي خطأ، وترجع إعدادات مشروع demo.
- **لماذا:** حاجز أمان: يمنع أي بناء إنتاجي من الاتصال بالمحاكي بالخطأ، ويمنع اختبارات المحاكي من لمس قاعدة الإنتاج (يقابله server/emulatorSafety.js).
- **متى:** مرة واحدة عند تحميل firebase.js.
- **إن تعطّل:** إما أن يتصل الإنتاج بمحاكي غير موجود، أو تكتب الاختبارات في بيانات حقيقية.
- **يستخدمه:** firebase.js

### `src/lib/avatar.js`
- **يفعل:** defaultAvatar(name) يرجع data URL لصورة SVG محلية: أول حرف من الاسم على لون محسوب من الاسم.
- **لماذا:** بديل api.dicebear.com (صورة واحدة للجميع، وتنكسر بدون نت أو إن انحجب الموقع).
- **يستخدمه:** Sidebar.jsx, Dashboard.jsx, UserProfileModal.jsx, AdminDashboard.jsx, AdminDistributionView.jsx

### `src/lib/arabicCount.js`
- **يفعل:** arCount(n, unit) يصوغ العدد مع المعدود بالعربية: 0 يوم، يوم واحد، يومان، 3 أيام، 11 يومًا (الوحدات: day, page, juz, fortress, level, attempt).
- **لماذا:** كانت الواجهة تعرض «1 أجزاء» و«5 يوم» و«0 أيام» (MFT-112).
- **يستخدمه:** AchievementsView.jsx, Community.jsx, JuzMultiSelector.jsx, QuranMapPage.jsx, QuranInteractiveView.jsx, Dashboard.jsx, AdminDashboard.jsx, AdminDistributionView.jsx, TeacherStudentsView.jsx, TeacherStudentProfileModal.jsx

### `src/lib/planDefaults.js`
- **يفعل:** DEFAULT_DAILY_TARGET وDEFAULT_OLD_REVIEW_TARGET.
- **لماذا:** MyPlanManager وFiveFortressesPlan وAiAssistant تقرأ نفس حقول preferences؛ قيمة افتراضية واحدة تمنع اختلاف الشاشتين.
- **يستخدمه:** MyPlanManager.jsx, FiveFortressesPlan.jsx, AiAssistant.jsx

### `src/lib/navigation.js`
- **يفعل:** getNavigation(role, lang, configuration) يرجع { sections, primary }: أقسام القائمة حسب الدور (admin/teacher/طالب) بعناوين عربية/إنجليزية وأيقونات lucide، وprimary = المعرّفات الأربعة المثبتة في الشريط السفلي. للطالب يطبّق ظهور وترتيب المجتمع والأوسمة من uiConfiguration. isNavItemActive يعامل admin-panel كـ admin-dashboard وmushaf كـ daily-session.
- **لماذا:** مصدر واحد للتنقل بدل ثلاث قوائم مكررة — إضافة تبويب = تعديل هذا الملف فقط.
- **متى:** عند كل عرض لـ Sidebar وBottomNavBar وMoreToolsModal.
- **إن تعطّل:** كل التنقل على سطح المكتب والجوال.
- **انتبه:** قائمة المشرف فيها قسم «قيد التطوير» (admin-tajweed) للميزات التي لم تُفتح للمعلم أو الطالب بعد. | تبويب جديد يجب أن يكون له case في switch داخل Dashboard وإلا يظهر 'قيد التفعيل'. | قائمتا المعلم والمشرف تحويان قسم «مساري القرآني (طالب)» (home/quran-map/five-fortresses) لحفظهما الشخصي. لا تحذفه: RoleSwitcherMenu لا يظهر إلا لحساب له دوران أو أكثر، فالمعلمة صاحبة دور واحد تفقد خريطة المصحف (حدث في 2026-10-08 وأُرجع في 2026-12-05). باقي أدوات الطالب (المجتمع، تحليلاتي، خطتي…) تبقى للتبديل لدور الطالب.
- **يستخدمه:** Sidebar.jsx, BottomNavBar.jsx, MoreToolsModal.jsx

### `src/utils/platform.js`
- **يفعل:** isNativeMobile (Capacitor أصلي)، isStandalonePWA (مثبت كتطبيق)، isMobileEnvironment (أيهما)، getPlatform.
- **لماذا:** التطبيق يُنشر كويب وكتطبيق Android/iOS عبر Capacitor وكـ PWA؛ هذه الدوال تقرر أي واجهة تظهر (مثلًا تخطي صفحة الهبوط على الجوال).
- **متى:** عند العرض في LandingPage وDashboard وغيرها لاختيار التخطيط.
- **إن تعطّل:** يظهر مسار الويب داخل التطبيق الأصلي.
- **يستخدمه:** AppUpdatePrompt.jsx, AuthModal.jsx, LandingPage.jsx

## طبقة: الهيكل والصفحات
_نقطة الدخول، التوجيه، الصفحات، التنقل، النوافذ العامة_

### `src/App.jsx`
- **يفعل:** يعرض AppUpdatePrompt فوق كل المسارات. ثلاثة مسارات: / (LandingPage عام)، /wizard (OnboardingWizard، محمي ويشترط عدم إكمال المعالج)، /dashboard (Dashboard، محمي ويشترط إكمال المعالج)، و`*` لأي رابط آخر (NotFound).
- **لماذا:** كل التنقل الداخلي يحدث داخل Dashboard عبر تبويبات (state) لا عبر مسارات URL.
- **متى:** عند كل تغيير مسار.
- **إن تعطّل:** لا تنقل بين الصفحات الثلاث.
- **انتبه:** لا مسارات للتبويبات (Dashboard يحفظ التبويب في sessionStorage).
- **يستخدم:** LandingPage.jsx, Dashboard.jsx, OnboardingWizard.jsx, NotFound.jsx, ProtectedRoute.jsx, AppUpdatePrompt.jsx
- **يستخدمه:** main.jsx

### `src/pages/NotFound.jsx`
- **يفعل:** صفحة «الصفحة غير موجودة» ثنائية اللغة مع رابط للرئيسية (/dashboard للمسجّل، / للضيف).
- **لماذا:** بدونها أي رابط خاطئ يعرض صفحة بيضاء (vercel.json يعيد كل شيء إلى index.html).
- **يستخدم:** LanguageContext.jsx, AuthContext.jsx
- **يستخدمه:** App.jsx


### `src/components/AppUpdatePrompt.jsx`
- **يفعل:** في التطبيق الأصلي فقط (Capacitor) يسأل المتجر عبر @capawesome/capacitor-app-update عند فتح التطبيق؛ إن وُجد إصدار أحدث يعرض نافذة "يتوفر تحديث جديد" (عربي/إنجليزي). "تحديث الآن": على أندرويد شاشة Google Play للتحديث الفوري إن كانت مسموحة وإلا فتح صفحة المتجر؛ على iOS فتح App Store. "لاحقًا" تخفيها لهذا الإصدار 24 ساعة (localStorage ma7fath_update_snooze).
- **لماذا:** التطبيق الأصلي يحمل نسخة dist داخله، فأي تعديل لا يصل للمستخدم إلا بتحديث من المتجر.
- **متى:** مرة عند تركيب App (بداية تشغيل التطبيق).
- **إن تعطّل:** لا يُنبَّه المستخدم بوجود تحديث؛ لا يؤثر على الويب.
- **انتبه:** على iOS لا تظهر إلا إذا ضُبط VITE_IOS_APP_STORE_ID (رقم Apple ID للتطبيق) لأن openAppStore يتطلبه. | على أندرويد تعمل فقط إذا ثُبّت التطبيق من Google Play (نسخ debug/APK يدوي تفشل بصمت). | المقارنة تعتمد versionCode/versionName في android/app/build.gradle وCFBundleShortVersionString في iOS — يجب رفعها مع كل إصدار. | لا تحديث إجباري: المستخدم يستطيع دائمًا الضغط على "لاحقًا".
- **يستخدم:** LanguageContext.jsx, platform.js
- **يستخدمه:** App.jsx

### `src/components/AuthModal.jsx`
- **يفعل:** تسجيل دخول/إنشاء حساب بالبريد عبر useAuth، أو Google بـ signInWithPopup (redirect إن حُظرت النافذة: auth/popup-blocked، ودائمًا في الـ PWA المثبّتة على al-mahfath.vercel.app لأن النافذة المنبثقة تُفتح خارج التطبيق فيضيع الدخول). خطأ redirect يُعرض عند فتح النافذة من sessionStorage (ma7fath_google_redirect_error). بعد النجاح يوجّه لـ /dashboard أو /wizard حسب isAccountReady (بـ replace حتى لا يعيد زر الرجوع لصفحة الدخول).
- **لماذا:** signInWithRedirect لا يعمل على Safari وChrome في الجوال: authDomain هو firebaseapp.com والتطبيق على Vercel، فالمتصفح يحجب التخزين عبر المواقع ويعود المستخدم للصفحة دون دخول. لذلك popup حتى على الجوال.
- **متى:** عند نقر 'تسجيل الدخول/ابدأ' في الصفحة التعريفية.
- **إن تعطّل:** لا يمكن الدخول.
- **انتبه:** لا ترجع إلى redirect للجوال في المتصفح العادي أو على نطاق غير SAME_SITE_AUTH_HOSTS — يكسر الدخول بجوجل هناك. أما الـ PWA المثبّتة فتحتاج redirect (usesSameSiteAuth && isStandalonePWA). رسالة الخطأ تعرض رمز Firebase (مثل auth/popup-closed-by-user) للتشخيص. | isAccountReady نسخة من منطق ProtectedRoute. | يُغلق بـ Escape والرجوع (معطّل أثناء الإرسال) ويدير التركيز عبر useDialogFocus.
- **يستخدم:** AuthContext.jsx, LanguageContext.jsx, firebase.js, Logo.jsx, platform.js, useDialogDismiss.js, useDialogFocus.js
- **يستخدمه:** LandingPage.jsx

### `src/components/BottomNavBar.jsx`
- **يفعل:** شريط سفلي ثابت بالتبويبات الأربعة primary من navigation.js حسب الدور النشط + زر 'المزيد' (يفتح MoreToolsModal). اهتزاز خفيف عند النقر. hidden=true ينزلق للأسفل ويصبح inert (Dashboard يمرّره أثناء فتح الكيبورد).
- **لماذا:** نمط تنقل التطبيقات على الجوال بدل الدرج.
- **متى:** عندما يكون عرض الشاشة ≤ 768px.
- **إن تعطّل:** تنقل الجوال.
- **انتبه:** زر 'المزيد' يبدو نشطًا لأي تبويب غير موجود في الشريط. | اكتشاف الكيبورد في useSoftKeyboard لا هنا.
- **يستخدم:** LanguageContext.jsx, AuthContext.jsx, uiConfiguration.js, navigation.js
- **يستخدمه:** Dashboard.jsx

### `src/components/DocumentationModal.jsx`
- **يفعل:** دليل داخل التطبيق بتسعة أقسام قابلة للبحث: الرؤية، الحصون الخمسة، محرك الذكاء وGemini، أنماط الحفظ، خريطة المصحف، التسميع والقراء، المعمارية، مرجع REST API، التجاوب. زر طباعة وإغلاق بـ Escape.
- **لماذا:** توثيق للمستخدمين والمطورين ولعرض المشروع.
- **متى:** من تذييل الصفحة التعريفية، ومن 'المزيد' في اللوحة.
- **إن تعطّل:** لا توثيق (لا يؤثر على الوظائف).
- **انتبه:** المحتوى التقني قديم: يذكر SQLite3 (database.sqlite) وsafarEcosystem و/api/quran/pages كمسارات أساسية، بينما البيانات الحقيقية الآن في Firestore — لا تعتمد عليه كمرجع للمعمارية.
- **يستخدم:** LanguageContext.jsx
- **يستخدمه:** Dashboard.jsx, LandingPage.jsx

### `src/components/MoreToolsModal.jsx`
- **يفعل:** يعرض أقسام getNavigation للدور النشط بعد حذف التبويبات الأربعة الموجودة في الشريط السفلي؛ النقر يضبط activeTab ويُغلق.
- **لماذا:** ما لا يتسع في الشريط السفلي.
- **متى:** عند نقر 'المزيد' على الجوال.
- **إن تعطّل:** لا وصول لهذه الأدوات على الجوال.
- **يستخدم:** LanguageContext.jsx, AuthContext.jsx, uiConfiguration.js, navigation.js
- **يستخدمه:** Dashboard.jsx

### `src/components/PWAInstallButton.jsx`
- **يفعل:** زر أخضر 'تثبيت التطبيق على جهازك'. إن وُجد prompt التثبيت (Chrome/Android/سطح المكتب) يستدعي install؛ وعلى آيفون أو أندرويد بلا prompt يفتح دليلًا بالخطوات (Safari: مشاركة ← إضافة للشاشة الرئيسية؛ Chrome: القائمة ⋮ ← تثبيت التطبيق). لا يظهر إن كان التطبيق مثبتًا أو على سطح مكتب بلا prompt.
- **لماذا:** iOS لا يدعم التثبيت البرمجي، وبعض متصفحات أندرويد لا تطلق beforeinstallprompt.
- **متى:** في الصفحة التعريفية (Hero)، وأعلى قائمة 'المزيد' على الجوال، وأسفل الـ Sidebar.
- **إن تعطّل:** لا طريقة واضحة للتثبيت على الهاتف.
- **يستخدم:** usePWAInstall.js
- **يستخدمه:** Sidebar.jsx, MoreToolsModal.jsx, LandingHero.jsx


### `src/components/PresentationModal.jsx`
- **يفعل:** عرض تقديمي من 8 شرائح (المنصة، أزمة التفلت، أتمتة الحصون، سير العمل، الأدوات، التحفيز، المعمارية، الرؤية) مع تنقل بالأسهم، ملء الشاشة، ملاحظات المتحدث، نسخ النص، وطباعة.
- **لماذا:** عرض المشروع (pitch deck) من داخل التطبيق.
- **متى:** من قائمة 'المزيد' (presentation).
- **إن تعطّل:** لا عرض (لا يؤثر على الوظائف).
- **يستخدم:** LanguageContext.jsx
- **يستخدمه:** Dashboard.jsx

### `src/components/ProtectedRoute.jsx`
- **يفعل:** ينتظر loading، ثم إن لم يوجد مستخدم (في السياق أو احتياطًا في localStorage ma7fath_user) يحوّل لـ '/'. يعتبر المعالج مكتملًا إن كان hasCompletedWizard صحيحًا (true/1/'true') أو التفضيلات غير فارغة أو المستخدم معلم/مشرف. requireWizard=true ← يحوّل غير المكتمل لـ /wizard، وfalse ← يحوّل المكتمل لـ /dashboard.
- **لماذا:** الاحتياط من localStorage يمنع ارتدادًا للصفحة الرئيسية في لحظة تحديث الحالة بعد الدخول.
- **متى:** عند كل دخول لـ /wizard أو /dashboard.
- **إن تعطّل:** إما وصول بلا تسجيل أو حلقة تحويل.
- **انتبه:** منطق 'هل أكمل المعالج' مكرر حرفيًا في AuthModal.isAccountReady. | أي كتابة في preferences قبل إكمال المعالج تجعله يُعتبر مكتملًا.
- **يستخدم:** AuthContext.jsx
- **يستخدمه:** App.jsx

### `src/components/PullToRefresh.jsx`
- **يفعل:** سحب للأسفل (عتبة 65px، أقصى 110، تخميد ×0.46) يستدعي onRefresh ويتوقع {success:true} وإلا يعرض خطأ وزر إعادة. يتجاهل السحب الأفقي.
- **لماذا:** إحساس التطبيق الأصلي على الجوال.
- **متى:** في Dashboard على الجوال.
- **إن تعطّل:** لا تحديث بالسحب.
- **يستخدم:** LanguageContext.jsx
- **يستخدمه:** Dashboard.jsx

### `src/components/QuickSettingsMenu.jsx`
- **يفعل:** زر ⚙️ واحد في الشريط العلوي (ويب وجوال) يفتح قائمة: الاسم والبريد، الملف الشخصي، الوضع الليلي (.mobile-theme-toggle)، الأصوات، اللغة، تحديث بيانات الحساب (data-testid=dashboard-refresh؛ يبتلع الخطأ لأن Dashboard يعرضه)، دليل المنصة وعن المنصة (إن مُرّرت onOpenDocs/onOpenPresentation)، تسجيل الخروج، حذف الحساب (إن مُرّر onDeleteAccount). يغلق بالنقر خارجه أو Escape أو زر الرجوع (useBackHandler).
- **لماذا:** كل الخيارات الثانوية في مكان واحد حتى يبقى الشريط العلوي بثلاثة عناصر فقط.
- **متى:** دائمًا في الشريط العلوي للوحة.
- **إن تعطّل:** لا وصول للثيم واللغة والخروج وحذف الحساب.
- **يستخدم:** LanguageContext.jsx, AuthContext.jsx, ThemeContext.jsx, useBackHandler.js
- **يستخدمه:** Dashboard.jsx

### `src/components/Sidebar.jsx`
- **يفعل:** قائمة جانبية تعرض sections من getNavigation للدور النشط (المشرف، المعلم، الطالب — المجتمع والأوسمة حسب uiConfiguration). زر تثبيت PWA، وبطاقة المستخدم (#sidebar-user-profile-card، صورة data-testid=sidebar-profile-photo) تفتح الملف الشخصي. قابل للطي (76px/248px).
- **لماذا:** التنقل الأساسي على سطح المكتب.
- **متى:** داخل Dashboard على الشاشات > 768px فقط؛ الجوال يستخدم BottomNavBar وMoreToolsModal (لا يوجد درج).
- **إن تعطّل:** لا تنقل على سطح المكتب.
- **انتبه:** تبويبات admin-distribution/performance/experience غير موجودة هنا (تُفتح من داخل AdminDashboard).
- **يستخدم:** AuthContext.jsx, LanguageContext.jsx, PWAInstallButton.jsx, uiConfiguration.js, navigation.js
- **يستخدمه:** Dashboard.jsx

### `src/components/UserProfileModal.jsx`
- **يفعل:** تعديل الاسم ورفع صورة (jpeg/png/webp/gif ≤ 2MB) إلى Storage avatars/{uid}/، ثم حفظ الرابط عبر updateUserData؛ يحذف الملف المرفوع إن فشل الحفظ. يعرض المستوى والـ streak. نافذة حقيقية: role=dialog وaria-modal، والتركيز ينتقل لحقل الاسم ويبقى داخلها مع Tab ويرجع لمن فتحها عند الإغلاق، وزر الإغلاق 44px بـ aria-label.
- **لماذا:** الحدود تطابق storage.rules (2MB، image/*).
- **متى:** من الهيدر أو الشريط السفلي.
- **إن تعطّل:** لا تعديل للملف.
- **انتبه:** يتطلب تفعيل Firebase Storage في المشروع — حتى 2026-10-07 الحاوية gen-lang-client-0651186360.firebasestorage.app ترد 404 فكل رفع يفشل. مهلة الرفع 30 ثانية (firebase.js) ورسالة الخطأ تعرض رمز Firebase. | خانة 'الحصون' تعرض 5 ثابتة دائمًا. | الصور القديمة لا تُحذف عند رفع جديدة.
- **يستخدم:** AuthContext.jsx, LanguageContext.jsx, firebase.js, avatar.js, useDialogDismiss.js, useDialogFocus.js
- **يستخدمه:** Dashboard.jsx

### `src/components/mobile/MobileWelcomeView.jsx`
- **يفعل:** شعار، ميزتان (الحصون الخمسة، التسميع الذكي)، زر 'ابدأ' (signup) وزر 'لدي حساب' (login).
- **لماذا:** تطبيق مثبت لا يحتاج صفحة تسويقية طويلة.
- **متى:** LandingPage على الجوال بلا تسجيل.
- **إن تعطّل:** لا دخول من الجوال.
- **يستخدمه:** LandingPage.jsx

### `src/components/onboarding/JoinGroupModal.jsx`
- **يفعل:** prompt ← enter_code ← confirm_group ← success. للعضو تعرض خطوة prompt بطاقة حلقته ومعلمته (data-testid=join-modal-current-group) وزر 'الانتقال إلى حلقة أخرى (رمز دعوة)' بدل سؤال رمز الدعوة؛ تُغلق بـ Escape والرجوع (useDialogDismiss) إلا أثناء طلب جارٍ. يبحث بالرمز عبر /api/groups/lookup (عام)، ينضم عبر /api/groups/join. 'المتابعة كحافظ مستقل': لغير العضو يغلق النافذة فقط؛ للعضو (isSafarMember) يصبح 'الخروج من الحلقة…' ويعرض خطوة confirm_leave باسم الحلقة ('البقاء في الحلقة' / 'نعم، الخروج') ثم /api/groups/leave وrefreshUserData.
- **لماذا:** الانضمام لحلقة اختياري؛ يمكن البقاء مستقلًا.
- **متى:** من بطاقة الحلقة في رئيسية الطالب.
- **إن تعطّل:** لا انضمام من اللوحة (المعالج له منطقه الخاص).
- **انتبه:** نصوص الأزرار يعتمد عليها tests/firebase-browser.test.js. | بطاقة الحلقة تعرض فقط ما يرجعه lookup العام (الاسم، المعلمة بحرفها الأول، المقرر إن وُجد) — لا عدد طالبات ولا صور عمدًا. | منطق lookup/join مكرر في OnboardingWizard.
- **يستخدم:** AuthContext.jsx, api.js, LanguageContext.jsx, groups.js
- **يستخدمه:** Dashboard.jsx

### `src/hooks/usePWAInstall.js`
- **يفعل:** يلتقط beforeinstallprompt وappinstalled على مستوى الوحدة (عند الإقلاع، لأن main.jsx يستورده) ويشاركه بين كل الأزرار عبر مشتركين. يوفر isInstallable وisInstalled (standalone) وisIOS وisAndroid وinstall().
- **لماذا:** Chrome يطلق الحدث مرة واحدة مبكرًا — غالبًا في الصفحة التعريفية قبل تركيب أي زر — فالمستمع داخل المكوّن كان يضيّعه على الجوال.
- **متى:** من أول تحميل للتطبيق.
- **إن تعطّل:** زر التثبيت لا يستدعي نافذة التثبيت.
- **انتبه:** لا تنقل الاستماع إلى useEffect داخل المكوّن — يعود الحدث للضياع.
- **يستخدمه:** PWAInstallButton.jsx, main.jsx

### `src/hooks/useBackHandler.js`
- **يفعل:** useBackHandler(active, onBack): أثناء وجود معالج نشط واحد على الأقل يضيف مدخل history إضافيًا (pushState مع حالة الراوتر نفسها، فلا يتغير الـ URL)؛ عند الرجوع (popstate) ينفّذ أحدث معالج مسجّل بدل مغادرة الصفحة ثم يعيد التسليح إن بقيت معالجات. إن أُغلق كل شيء من الواجهة وبقي المدخل الإضافي، الضغطة التالية تكمل الرجوع (history.back).
- **لماذا:** زر الرجوع في المتصفح وPWA وزر أندرويد (WebView goBack) كان يخرج من اللوحة بدل إغلاق النافذة المفتوحة.
- **متى:** عند فتح أي نافذة/قائمة مسجّلة أو الابتعاد عن التبويب الرئيسي.
- **إن تعطّل:** الرجوع يخرج من /dashboard مباشرة.
- **انتبه:** الأولوية للأحدث تسجيلًا — نافذة فوق نافذة يجب أن تُسجَّل بعدها. | مستمع popstate على مستوى الوحدة (مرة واحدة). | النوافذ غير المسجّلة لا تُغلق بالرجوع.
- **يستخدمه:** Dashboard.jsx, NotificationCenter.jsx, QuickSettingsMenu.jsx, useDialogDismiss.js

### `src/hooks/useDialogDismiss.js`
- **يفعل:** useDialogDismiss(active, onClose): أثناء active يغلق النافذة/القائمة بمفتاح Escape وبزر الرجوع (عبر useBackHandler)، ويستخدم أحدث onClose دائمًا.
- **لماذا:** نوافذ كثيرة كانت لا تُغلق إلا بزر X؛ هوك واحد بدل تكرار مستمع Escape + useBackHandler في كل نافذة.
- **متى:** عند فتح نافذة أو قائمة تستخدمه.
- **إن تعطّل:** تلك النوافذ لا تُغلق بـ Escape أو الرجوع.
- **انتبه:** يُستدعى قبل أي return null مبكر في المكوّن (قاعدة الهوكس). | نوافذ لم تُنقل إليه بعد ولا تُغلق بـ Escape: نافذة الملف وتأكيد تغيير الدور في AdminDashboard.
- **يستخدم:** useBackHandler.js
- **يستخدمه:** RoleSwitcherMenu.jsx, JoinGroupModal.jsx, AiAssistant.jsx (نافذة مفتاح Gemini), QuranMapPage.jsx (نافذة تعديل التصريح), UserProfileModal.jsx, CelebrationOverlay.jsx, AuthModal.jsx

### `src/hooks/useDialogFocus.js`
- **يفعل:** useDialogFocus(active, containerRef, initialRef?): عند الفتح ينقل التركيز إلى initialRef أو أول عنصر قابل للتركيز، يُبقي Tab وShift+Tab داخل النافذة، ويعيد التركيز لمن فتحها عند الإغلاق.
- **لماذا:** مستخدمو لوحة المفاتيح وقارئ الشاشة كانوا يبقون على الصفحة خلف النافذة (فحص 29 نوفمبر).
- **انتبه:** يُستدعى قبل أي return null مبكر. يُقرن بـ useDialogDismiss لإغلاق Escape. أضِفه لأي نافذة جديدة.
- **يستخدمه:** UserProfileModal.jsx, AuthModal.jsx

### `src/hooks/useSoftKeyboard.js`
- **يفعل:** يرجع true ما دام حقل نصي (input نصي/textarea/contentEditable) في التركيز على جهاز لمس (pointer: coarse)، وبعد 320ms يمرّر الحقل لمنتصف الشاشة إن غطّاه الكيبورد (visualViewport).
- **لماذا:** إخفاء الشريط السفلي فوق الكيبورد وإظهار الحقل المغطى.
- **متى:** Dashboard على الجوال.
- **إن تعطّل:** الشريط السفلي يغطي الحقول أثناء الكتابة.
- **انتبه:** لا يعتمد على ارتفاع الشاشة عمدًا (التدوير يبدو ككيبورد) — كيبورد خارجي مع شاشة لمس يعطي true أيضًا. | يكمّله windowSoftInputMode=adjustResize في AndroidManifest وinteractive-widget=resizes-content في index.html.
- **يستخدمه:** Dashboard.jsx


### `src/main.jsx`
- **يفعل:** يركّب React داخل #root بترتيب المزوّدات: SafeBoundary ← Auth ← Language ← Theme ← Notification ← App، ويستورد index.css.
- **انتبه (index.css):** لا تكتب ألوان نص ثابتة مثل #1D4ED8 أو #64748B (تفشل في الوضع الداكن)؛ استخدم var(--link-blue) أو var(--text-secondary). ألوان هوية سفر (2026-12-06): الأخضر المائل للتركواز #377d71 هو الأساسي، والبنفسجي #7a4069 (`--accent`/`--brand-plum`) لمسات قليلة فقط، والكحلي #163849 للأسطح الداكنة والتدرجات؛ الوضع الداكن أسطح كحلية (#0e1a22/#13232d) ونص أبيض مطفي #e6edef. لا ترجع للزمردي #10b981/#059669 ولا تجعل البنفسجي أساسيًا (رفضته المستخدمة). متغيرات `--primary-strong` (#2c6a5f، خلفية خلف نص أبيض بتباين 6.3) و`--focus-ring` و`--link-blue`؛ قاعدة `*:focus-visible` بـ !important تتغلب على `outline: 'none'` المضمّنة في المكوّنات؛ صنف `.skip-link`. استخدم `var(--primary-strong)` لا `var(--primary)` لأي خلفية عليها نص أبيض.
- **لماذا:** ترتيب المزودات مهم: NotificationContext يحتاج useAuth، وAuth يحجب العرض حتى يُحمَّل المستخدم.
- **متى:** مرة واحدة عند فتح الصفحة.
- **إن تعطّل:** التطبيق كله لا يعمل.
- **انتبه:** AuthProvider خارج LanguageProvider، فلا يستطيع استخدام الترجمة.
- **يستخدم:** App.jsx, ThemeContext.jsx, AuthContext.jsx, LanguageContext.jsx, NotificationContext.jsx, SafeBoundary.jsx

### `src/components/RoleSwitcherMenu.jsx`
- **يفعل:** زر في الشريط العلوي (#active-role-switcher، data-active-role = الدور النشط) يعرض الدور الحالي بأيقونة، ويفتح قائمة (#active-role-menu) بالأدوار الممنوحة (#role-option-user/teacher/admin، menuitemradio مع وصف قصير و✓ للنشط). الاختيار يستدعي setActiveRole من AuthContext. يغلق بالنقر خارجه أو Escape أو زر الرجوع.
- **لماذا:** الحساب متعدد الأدوار يختار دورًا واحدًا فتظهر أقسامه فقط، بدل عرض أقسام كل الأدوار معًا.
- **متى:** فقط إن كان للحساب أكثر من دور (availableRoles.length > 1)؛ وإلا لا يرسم شيئًا.
- **إن تعطّل:** لا طريقة لتبديل الدور — يبقى الحساب على الدور المحفوظ في localStorage (ma7fath_active_role_{uid}).
- **انتبه:** اختبارات المتصفح تبدّل الدور عبر chooseRole (نقر الزر ثم #role-option-*) — لا تغيّر هذه المعرّفات دون تحديثها.
- **يستخدم:** AuthContext.jsx, LanguageContext.jsx, useBackHandler.js
- **يستخدمه:** Dashboard.jsx

### `src/pages/Dashboard.jsx`
- **يفعل:** الحاوية المركزية بعد الدخول. activeTab (حالة، لا URL) يختار المحتوى: للطالب home (بطاقة الحلقة، ورد اليوم، الصفحات المصرّح بها، الـ streak، الحصون الخمسة بنقرة، حديث متغير كل 6 ثوانٍ)، quran-map، daily-session (المصحف التفاعلي + أذكار)، my-plan، five-fortresses، ai-assistant، community، achievements (AchievementsView بشارات uiConfiguration)، analytics، mind-maps، similarities؛ للمعلم teacher-*؛ للمشرف admin-* (ومنها admin-tajweed ← TajweedLab، يُعرض للمشرف فقط). يدير الشريط العلوي نفسه للويب والجوال (#header-user-profile-card: الصورة على الجوال + الاسم + streak يفتح الملف؛ ثم RoleSwitcherMenu إن تعدّدت الأدوار، الجرس، وQuickSettingsMenu)، Sidebar على سطح المكتب فقط وBottomNavBar على الجوال وكل النوافذ (الملف، العرض، التوثيق، الحلقة، ملف الطالب، التذكير، الاحتفال). التبويب النشط يُحفظ في sessionStorage (ma7fath_active_tab:{uid}:{role}) ويُسترجع إن كان موجودًا في navigation؛ لكل تبويب موضع تمرير محفوظ؛ تلاشٍ قصير بين التبويبات (opacity فقط، يحترم reducedMotion). زر الرجوع (useBackHandler) يغلق النافذة العليا ثم يعيد للتبويب الرئيسي للدور. الشريط السفلي يختفي أثناء الكيبورد (useSoftKeyboard). الأوسمة المخصصة تُفتح حسب criterion.
- **لماذا:** تبديل التبويب الافتراضي حسب الدور النشط عند تغيّر المستخدم أو الدور. تعليم الحصن من الرئيسية يقرأ الخطة المحفوظة أولًا ثم يعدّل علامة واحدة (لا يستبدل الخطة).
- **متى:** طوال جلسة المستخدم بعد المعالج.
- **إن تعطّل:** كل شيء بعد تسجيل الدخول.
- **انتبه:** كل تبويب داخلي في AdminDashboard يستدعي onNavigateTab ← setActiveTab('admin-' + id)، فأي تبويب جديد هناك يحتاج case 'admin-<id>' هنا وإلا يظهر 'قسم … قيد التفعيل' (community وbadges كانا ناقصين). | التبويبات ليست في الـ URL — لا يمكن مشاركة رابط لتبويب (التحديث يسترجع التبويب من sessionStorage في نفس النافذة فقط). | لا تضف transform لحركة التبويب — يكسر العناصر fixed داخل التبويبات. | بعض الواردات غير مستخدمة (ThemeProvider، VisualProgressTracker). | ~1200 سطر بأنماط inline — أكبر ملف في الهيكل. | SimilaritiesView وMindMapsView وTajweedLab تُحمَّل بـ React.lazy داخل Suspense (MindMapsView يسحب JSON بحجم 2.6MB)؛ لا تستوردها استيرادًا عاديًا في ملف آخر وإلا يرجع الحجم للملف الرئيسي. | رابط «تخطَّ إلى المحتوى» (.skip-link) يقفز إلى main#main-content.
- **يستخدم:** memorization.js, Card.jsx, Sidebar.jsx, AchievementsView.jsx, RoleSwitcherMenu.jsx, ThemeContext.jsx, AuthContext.jsx, PullToRefresh.jsx, LanguageContext.jsx, AiAssistant.jsx, Community.jsx, QuranMapPage.jsx, PostSessionDhikr.jsx, AnalyticsView.jsx, VisualProgressTracker.jsx, QuranInteractiveView.jsx, SafeBoundary.jsx, LearningStyleProfiler.jsx, MyPlanManager.jsx, FiveFortressesPlan.jsx, quranData.js, NotificationCenter.jsx, NotificationContext.jsx, ReviewReminderAlert.jsx, CelebrationOverlay.jsx, BottomNavBar.jsx, MoreToolsModal.jsx, UserProfileModal.jsx, PresentationModal.jsx, DocumentationModal.jsx, QuickSettingsMenu.jsx, SimilaritiesView.jsx, MindMapsView.jsx, JoinGroupModal.jsx, TeacherDashboard.jsx, TeacherStudentsView.jsx, TeacherStudentProfileModal.jsx, TeacherGroupsView.jsx, TeacherReportsView.jsx, AdminDashboard.jsx, TajweedLab.jsx, uiConfiguration.js, fortressService.js, navigation.js, useBackHandler.js, useSoftKeyboard.js
- **يستخدمه:** App.jsx

### `src/pages/LandingPage.jsx`
- **يفعل:** يحوّل المستخدم المسجل لـ /dashboard. على الجوال/PWA بلا تسجيل يعرض MobileWelcomeView المختصرة؛ وعلى الويب صفحة بسيطة من 5 مكوّنات (Navbar، Hero، Features، FAQ، Footer) مع نوافذ التوثيق وتسجيل الدخول.
- **لماذا:** فصل تجربة التطبيق المثبت (دخول مباشر) عن موقع التعريف.
- **متى:** عند فتح الجذر.
- **إن تعطّل:** لا صفحة رئيسية.
- **يستخدم:** AuthContext.jsx, AuthModal.jsx, LandingNavbar.jsx, LandingHero.jsx, LandingFeatures.jsx, LandingScreens.jsx, LandingFAQ.jsx, LandingFooter.jsx, DocumentationModal.jsx, MobileWelcomeView.jsx, platform.js
- **يستخدمه:** App.jsx

### `src/pages/OnboardingWizard.jsx`
- **يفعل:** 5 خطوات: (1) الاسم والصورة واختيار المسار: رمز حلقة (تحقق عبر /api/groups/lookup) أو حافظ مستقل؛ (2) اختبار النمط التعليمي (learningQuizData) أو اختيار يدوي؛ (3) الدافع؛ (4) وحدة التتبع (صفحات/أجزاء/سور)، الأجزاء المحفوظة مسبقًا (JuzMultiSelector)، معدل المراجعة، والخطة آليًا أو يدويًا؛ (5) شاشة 'تحليل' ثم ملخص. عند الإنهاء: يحوّل الأجزاء المختارة إلى قائمة صفحات studentDeclaredPages، ويحفظ name/photoURL/preferences/hasCompletedWizard=true عبر updateUserData، ثم ينضم للحلقة عبر /api/groups/join إن تحقق الرمز، ثم /dashboard.
- **لماذا:** قاعدة isSafeOnboardingUpdate في Firestore تسمح بقلب hasCompletedWizard من false إلى true مرة واحدة فقط مع حقول الملف — لذلك كل شيء يُحفظ في كتابة واحدة. الانضمام للحلقة لاحقًا عبر الخادم لأن العضويات ممنوعة على العميل.
- **متى:** مرة واحدة لكل مستخدم جديد، يفرضها ProtectedRoute.
- **إن تعطّل:** المستخدم الجديد عالق — لا يصل للوحة أبدًا.
- **انتبه:** رفع الصورة يكتب في avatars/{uid}/{time}.{ext} ويتحقق من النوع والحجم (≤ 2MB) قبل الرفع، مطابقًا لـ storage.rules وUserProfileModal؛ يحتاج تفعيل Firebase Storage (انظر UserProfileModal). | الإنهاء: فشل حفظ الملف يعرض رسالة داخل المعالج ويسمح بإعادة المحاولة (الزر معطّل أثناء الحفظ)؛ بعد نجاحه لا يُعاد (profileSavedRef، لأن قاعدة isSafeOnboardingUpdate تسمح بقلب hasCompletedWizard مرة واحدة)؛ فشل الانضمام للحلقة لا يمنع الدخول بل يظهر toast (يُرسم في NotificationCenter داخل اللوحة) والطالب ينضم لاحقًا. | لا أجزاء محددة افتراضيًا (selectedJuzList: [])؛ المحفوظ القديم = ما تختاره الطالبة فقط. | خطوة 'التحليل بالذكاء الاصطناعي' مجرد مؤقت 2.5 ثانية. | منطق lookup/join مكرر مع JoinGroupModal.
- **يستخدم:** AuthContext.jsx, LanguageContext.jsx, NotificationContext.jsx, Button.jsx, Card.jsx, Logo.jsx, JuzMultiSelector.jsx, quranData.js, learningQuizData.js, firebase.js, api.js, groups.js
- **يستخدمه:** App.jsx

## طبقة: الصفحة التعريفية
_أقسام Landing للزوار — صفحة واحدة بسيطة: Navbar ← Hero ← المميزات ← جولة بالصور ← الحصون ← الأسئلة ← CTA وتذييل. التنسيق في أصناف lp-* داخل index.css._

### `src/components/landing/LandingFAQ.jsx`
- **يفعل:** خمسة أسئلة (مجاني؟ كيف يعمل التسميع؟ هل أحتاج حلقة؟ هل يُحفظ تقدمي؟ الأجهزة) بعناصر <details> الأصلية، الأول مفتوح.
- **لماذا:** <details> يعمل بلوحة المفاتيح وقارئ الشاشة دون JavaScript أو framer-motion. الإجابات تصف ما يفعله التطبيق فعلًا (التسميع تدريب لا اعتماد، ولا XP).
- **متى:** القسم #faq.
- **إن تعطّل:** قسم فارغ.
- **يستخدم:** LanguageContext.jsx
- **يستخدمه:** LandingPage.jsx

### `src/components/landing/LandingFeatures.jsx`
- **يفعل:** قسمان: #features (3 بطاقات: التسميع الصوتي، الحصون الخمسة، الحلقة والمعلمة) و#method (خطوات الحصون الخمسة مرقمة مع نسبة المنهجية لد. سعيد أبو العلا حمزة).
- **لماذا:** يختصر ما كان موزعًا على Showcase وMethodology وFeatures القديمة.
- **متى:** بعد Hero.
- **إن تعطّل:** قسمان فارغان؛ روابط Navbar لـ #features و#method لا تجد هدفًا.
- **يستخدم:** LanguageContext.jsx
- **يستخدمه:** LandingPage.jsx

### `src/components/landing/LandingFooter.jsx`
- **يفعل:** شريط دعوة أخضر داكن ('ابدأ وردك اليوم' → signup، أو لوحة الحفظ للمسجل)، ثم سطر سفلي: الشعار، إهداء وسنة، زر 'دليل المنصة' (onOpenDocs).
- **لماذا:** يدمج CTA القديم والتذييل في مكوّن واحد.
- **متى:** أسفل الصفحة.
- **إن تعطّل:** لا تذييل ولا دعوة ختامية.
- **يستخدم:** Logo.jsx, LanguageContext.jsx, AuthContext.jsx
- **يستخدمه:** LandingPage.jsx

### `src/components/landing/LandingHero.jsx`
- **يفعل:** إهداء قصير، العنوان، وصف بجملة واحدة، زران ('ابدأ مجانًا' → signup، 'لدي حساب' → login؛ أو 'متابعة لوحة الحفظ' للمسجل)، ثلاث نقاط (مجاني، الجوال والكمبيوتر، لغتان)، وصورة /quran_holy_book.jpg.
- **لماذا:** الانطباع الأول وزر التحويل الأساسي، بلا أرقام أو شارات مختلقة.
- **متى:** أول قسم (#top).
- **إن تعطّل:** قسم فارغ.
- **انتبه:** اختبار المتصفح (tests/firebase-browser.test.js) يضغط زر 'ابدأ مجانًا' بالاسم الحرفي — غيّر الاختبار إن غيّرت النص.
- **يستخدم:** LanguageContext.jsx, AuthContext.jsx
- **يستخدمه:** LandingPage.jsx

### `src/components/landing/LandingScreens.jsx`
- **يفعل:** قسم #screens 'جولة في المنصة': 5 تبويبات (التسميع، خريطة المصحف، الخرائط الذهنية، الحصون الخمسة، لوحة المعلمة) تعرض صورة واحدة كبيرة مع تعليق: voice_recitation_preview.png، quran_map_preview.png، mind_maps_preview.png، five_fortresses_preview.png، admin_analytics_preview.png من public/.
- **لماذا:** يُبقي لقطات المنصة ظاهرة بعد حذف LandingShowcase. صورة واحدة في كل مرة (مع loading=lazy) حتى لا تُحمَّل ~3MB دفعة واحدة.
- **متى:** يُمرَّر كـ children إلى LandingFeatures فيظهر بين المميزات والحصون.
- **إن تعطّل:** تختفي لقطات المنصة من الصفحة التعريفية.
- **انتبه:** الصور في public/ مطلوبة — لا تحذفها؛ هذا المكوّن هو المستخدم الوحيد لها.
- **يستخدم:** LanguageContext.jsx
- **يستخدمه:** LandingPage.jsx

### `src/components/landing/LandingNavbar.jsx`
- **يفعل:** الشعار (رابط #top)، 3 روابط أقسام (المميزات، الحصون الخمسة، الأسئلة)، تبديل اللغة (#landing-language-toggle) والثيم، وزر 'ابدأ الآن' (signup) أو 'لوحة الحفظ' و'خروج' للمسجل. على الجوال تظهر الروابط في .nav-links-mobile.
- **لماذا:** مدخل الزائر لكل الإجراءات.
- **متى:** أعلى الصفحة، ثابت عند التمرير.
- **إن تعطّل:** لا تنقل في الصفحة التعريفية.
- **انتبه:** الاختبارات تعتمد على نص 'ابدأ الآن' و#landing-language-toggle وعدد روابط .nav-links-mobile (3). لا تضف زرًا باسم 'تسجيل الدخول' هنا — يتعارض مع زر الإرسال في AuthModal داخل الاختبار.
- **يستخدم:** Logo.jsx, ThemeToggle.jsx, LanguageContext.jsx, AuthContext.jsx
- **يستخدمه:** LandingPage.jsx


## طبقة: ميزات الحافظ
_المصحف والتسميع، الحصون الخمسة، الخريطة، المتشابهات، المساعد، المجتمع_

### `src/components/AchievementsView.jsx`
- **يفعل:** شاشة الأوسمة: ملخص (حصلت على X من Y + شريط تقدم + 'الأقرب إليك' مع المتبقي)، ثم قسم 'أوسمتك' (المكتسبة) وقسم 'في الطريق إليها' (المقفلة بقفل وشريط تقدم '4 من 7 أيام'). الأوسمة الست الثابتة لها أيقونة وهدف (streak 7، xp 500، حصون اليوم 3، level 5)؛ baqarah وstability_95 تُفتح فقط من earnedBadges بلا شريط؛ الأوسمة المخصصة تستخدم criterion (streak/xp/level/pages).
- **لماذا:** فصلها من Dashboard وإظهار التقدم نحو كل وسام بدل بطاقات متشابهة لا يُعرف المكتسب منها.
- **متى:** تبويب achievements (إن لم يخفه المشرف).
- **إن تعطّل:** تبويب الأوسمة فقط.
- **انتبه:** شروط الأوسمة الست في lib/badgeRules.js (مشتركة مع شاشة المشرف). | data-testid=achievement-{id} مستخدم في اختبار المتصفح.
- **يستخدم:** memorization.js, badgeRules.js
- **يستخدمه:** Dashboard.jsx

### `src/components/AiAssistant.jsx`
- **يفعل:** يحمّل سجل المحادثة من GET /api/ai/chat عند تغير المستخدم، يرسل الرسائل إلى POST /api/ai/chat مع userContext (الصفحة/السورة/الجزء من التصريح الذاتي، النمط، الحصون اليوم، الهدف) ومهلة 12 ثانية، يمسح عبر DELETE. 6 أسئلة جاهزة حسب موقع المستخدم. نافذة لإدخال مفتاح Gemini شخصي يُحفظ في localStorage ويُرسل للخادم مع كل رسالة. يعرض Markdown بسيط (**عريض** وأسطر).
- **لماذا:** الخادم هو المرجع للسجل (تعليق: لا يُعرض كاش حساب آخر). المفتاح الشخصي يسمح بـ Gemini حقيقي إن لم يكن للخادم مفتاح؛ وإلا يرد الخادم بقوالب جاهزة.
- **متى:** عند فتح تبويب المساعد أو الزر العائم.
- **إن تعطّل:** لا مساعد.
- **انتبه:** مفتاح Gemini الشخصي يُرسل للخادم في جسم كل طلب ويبقى في localStorage نصًا صريحًا. | إذا رجع الخادم fallback:true يظهر تنبيه ai-fallback-notice (لا مفتاح / تعذر الوصول لـ Gemini) حتى لا يُعرض رد المحرك الداخلي كأنه ذكاء اصطناعي. | الأسئلة السريعة تُرسل بالعربية دائمًا؛ العناوين فقط مترجمة. | عند فشل الإرسال تُستعاد الرسائل السابقة ويعود النص لمربع الإدخال.
- **يستخدم:** memorization.js, api.js, AuthContext.jsx, quranData.js, server/index.js
- **يستخدمه:** Dashboard.jsx

### `src/components/AnalyticsView.jsx`
- **يفعل:** تجلب /api/student/analytics وتعرض 6 مؤشرات (آيات مسجلة ذاتيًا، محاولات آخر 7 أيام، متوسط الدقة، 'صفحات معتمدة: غير متاح'، الـ streak، بانتظار مراجعة المعلم) ثم VisualProgressTracker.
- **لماذا:** فصل صريح بين ثلاثة مقاييس مستقلة: التصريح الذاتي، التدريب، مراجعة المعلم — ولا شيء منها 'حفظ معتمد'.
- **متى:** تبويب 'تحليلاتي'.
- **إن تعطّل:** التبويب يعرض خطأ.
- **يستخدم:** api.js, Card.jsx, VisualProgressTracker.jsx, groups.js
- **يستخدمه:** Dashboard.jsx

### `src/components/CelebrationOverlay.jsx`
- **يفعل:** تظهر عندما يضبط NotificationContext قيمة activeCelebration: قصاصات ملونة متحركة (canvas)، أيقونة حسب النوع (ورد/خريطة ذهنية/شارة)، العنوان والرسالة، 'مكافأة الخبرة' (+XP)، آية ﴿وفي ذلك فليتنافس المتنافسون﴾، وزر مشاركة ينسخ نصًا للحافظة.
- **لماذا:** تحفيز عاطفي عند الإنجاز.
- **متى:** بعد notifyAndCelebrate/triggerCelebration (إتمام محور خريطة ذهنية، آية، إلخ) أو النقر على إشعار إنجاز.
- **إن تعطّل:** لا احتفال (لا يؤثر على البيانات).
- **انتبه:** يعرض '+XP' لكن لا شيء يُضاف فعليًا للحساب — الخادم يرفض منح XP (rewardedXp=0) والعميل لا يستطيع كتابة xp. | أزرار الإعجاب والتعليق اسمها يذكر الكاتب (لا معرّف المنشور)؛ المعرّف في data-post-id لاختبارات المتصفح.
- **يستخدم:** NotificationContext.jsx, LanguageContext.jsx
- **يستخدمه:** Dashboard.jsx

### `src/components/Community.jsx`
- **يفعل:** رأس مختصر (العنوان + زر 'شارك إنجازك' الذي يملأ صندوق النشر بنص الإنجاز للمراجعة بدل النشر فورًا) وتبويبان (role=tab): (1) المنشورات: صندوق نشر بتصنيفات (أزرار aria-pressed، ومنها 'إنجاز الحصون') وخيار 'انشر بدون اسمي'، فلتر تصنيفات فوق المنشورات، بطاقة منشور بوقت نسبي (منذ…)، تعديل بـ textarea وحذف بتأكيد داخلي (زر 'تأكيد حذف المنشور')، إعجاب، تعليقات مع حذف التعليق لصاحبه/المشرف (DELETE /api/community/posts/:id/comments/:cid) — كله عبر /api/community/*. رسالة التغذية الراجعة تميّز الخطأ (يبدأ بـ'تعذر') وتختفي رسائل النجاح بعد 5 ثوانٍ. (2) 'لوحة الالتزام': يجلب /api/community/leaderboard عند كل فتح، يعرض الثلاثة الأوائل كمنصة ثم البقية، ويضيف صف المستخدم بترتيب '—' إن لم يكن ضمنهم. الصور الرمزية: photoURL أو الحرف الأول (لا خدمة خارجية).
- **لماذا:** المجتمع للتحفيز وتبادل الفوائد بين الحفاظ.
- **متى:** تبويب المجتمع (إن لم يخفه المشرف).
- **إن تعطّل:** المجتمع فارغ.
- **انتبه:** الترتيب يُظهر أسماء الطلاب الحقيقية لكل المستخدمين المسجلين (لا يوجد خيار إخفاء من الترتيب). | Dashboard ما زال يمرّر setActiveTab لكن المكوّن لم يعد يستخدمه. | اختبار المتصفح يضغط 'حذف المنشور' ثم 'تأكيد حذف المنشور'.
- **يستخدم:** memorization.js, AuthContext.jsx, api.js, quranData.js, community.js
- **يستخدمه:** Dashboard.jsx

### `src/components/FiveFortressesPlan.jsx`
- **يفعل:** تبويب 'الحصون الخمسة' بستة أقسام: خريطة الحصون البصرية (FiveFortressesVisualMap)، الخطة المبسطة (SimplifiedFortressPlan)، خطة اليوم التفصيلية (بطاقات الحصون مع خطوات وقاعدة ذهبية وزر 'تحديد كمنجز' + توليد خطة بالمساعد وحفظها في aiPlanText)، معمل التكرار (عداد محلي 20/20/40/15 مع مؤقت)، الدليل والمنهجية، وتخصيص الخطة (5 تفضيلات تُحفظ عبر PUT /api/user/:uid). يقرأ الخطة المحفوظة عند كل تغيير تبويب. السورة والجزء الحاليان من utils/quranData. أزرار 'المصحف'/'التسميع' في الخريطة والخطة المبسطة تستدعي onSelectPageForRecitation(page) فيفتح Dashboard تبويب daily-session على تلك الصفحة.
- **لماذا:** المنهجية الكاملة للحصون الخمسة (د. سعيد أبو العلا حمزة) في مكان واحد؛ كل تعليم إنجاز يمر عبر saveFortressPlanToFirestore ليبقى متطابقًا مع رئيسية اللوحة.
- **متى:** تبويب five-fortresses أو من روابط اللوحة والمجتمع.
- **إن تعطّل:** لا خطة حصون.
- **انتبه:** توليد الخطة بالمساعد يمر عبر /api/ai/chat فيُضاف لسجل المحادثة. | منطق تعليم الحصن وحفظه مكرر في هذا الملف وفي VisualMap وSimplified وDashboard.
- **يستخدم:** memorization.js, AuthContext.jsx, LanguageContext.jsx, api.js, firebase.js, SimplifiedFortressPlan.jsx, FiveFortressesVisualMap.jsx, fortressService.js, quranData.js, server/index.js
- **يستخدمه:** Dashboard.jsx

### `src/components/FiveFortressesVisualMap.jsx`
- **يفعل:** يحسب نقطة البداية (بعد أعلى صفحة مصرّح بها)، ويحمّل الخطة المحفوظة. شريط 30 جزءًا ملوّنًا (الحالي/الماضي/الختمة)، اختيار الجزء والصفحة يحفظ الخطة فورًا بعد إعادة توليدها. 5 'محطات' لكل حصن: الحصن 1 مع مشغّل سورة كاملة من mp3quran.net (الحصري/العفاسي/الدوسري)، الحصن 2 التحضير الثلاثي، الحصن 3 عداد تكرار بنغمة ونقلة للتسميع الصوتي، الحصن 4 صفحات المراجعة القريبة، الحصن 5 جدول المراجعة البعيدة.
- **لماذا:** تعليق المؤلف: القراءة الفاشلة لا تتحول أبدًا لحفظ مؤكد؛ الإنجاز يُطبّق فقط بعد التزام الخطة في الخادم.
- **متى:** التبويب الافتراضي داخل الحصون الخمسة.
- **إن تعطّل:** التبويب الافتراضي للحصون فارغ.
- **انتبه:** حقل رقم الصفحة يحفظ الخطة مع كل ضغطة مفتاح (onChange) — كتابة '125' ترسل ثلاث عمليات حفظ (1، 12، 125) والأولى فقط تمر لأن saveInFlight يتجاهل الباقي. | روابط الصوت تعتمد على اسم السورة النصي للعثور على رقمها.
- **يستخدم:** memorization.js, AuthContext.jsx, LanguageContext.jsx, NotificationContext.jsx, quranData.js, fortressService.js
- **يستخدمه:** FiveFortressesPlan.jsx

### `src/components/JuzMultiSelector.jsx`
- **يفعل:** شبكة 30 جزءًا قابلة للتحديد المتعدد مع أسماء الأجزاء، واختيارات سريعة (عمّ، عمّ وتبارك، أول 5، الجزء 1 و30، الكل، لا شيء)، وملخص '~ عدد × 20 صفحة'.
- **لماذا:** المحفوظ غالبًا أجزاء متفرقة غير متتالية.
- **متى:** في المعالج وMyPlanManager.
- **إن تعطّل:** لا يمكن تحديد المحفوظ المسبق.
- **انتبه:** عند قيمة غير صالحة يرجع افتراضيًا [1, 30]. | عدد الصفحات تقريبي (×20).
- **يستخدم:** LanguageContext.jsx
- **يستخدمه:** MyPlanManager.jsx, OnboardingWizard.jsx

### `src/components/LearningStyleProfiler.jsx`
- **يفعل:** يعرض النمط المحفوظ ونسبه (أو 'غير متاح')، وزر 'إعادة تشخيص النمط' يفتح الاختبار سؤالًا سؤالًا؛ عند آخر إجابة يحسب الملف ويحفظه عبر saveLearningProfile ثم applyConfirmedUser، مع زر إعادة محاولة إن فشل.
- **لماذا:** تعليق المؤلف: النسب تأتي فقط من نتيجة محفوظة — لا قيم افتراضية مختلقة.
- **متى:** داخل MyPlanManager.
- **إن تعطّل:** لا إعادة للاختبار.
- **انتبه:** قسم 'كيف تكيّف المنصة تجربتك' يصف ميزات (اختبارات سحب الكلمات، المسبحة) غير موجودة فعليًا.
- **يستخدم:** AuthContext.jsx, LanguageContext.jsx, learningQuizData.js, learningProfileService.js
- **يستخدمه:** MyPlanManager.jsx, Dashboard.jsx

### `src/components/MindMapsView.jsx`
- **يفعل:** خرائط ذهنية لـ114 سورة من quranMindMapsData: بحث (مع تطبيع عربي)، فلترة مكية/مدنية/مفضلة/جزء، وصول سريع لسور شائعة، بطاقة السورة (المقصد الكلي، مفتاح الربط الذهني، المحاور المتسلسلة بنطاق الآيات والنقاط والتلميح)، تعليم كل محور 'مستوعب' مع احتفال، مفضلة السور (favorites في الملف)، وزر 'تسميع في المصحف' لصفحة بداية السورة.
- **لماذا:** الفهم الموضوعي يساعد الحفظ (المصدر: المختصر في التفسير).
- **متى:** تبويب mind-maps.
- **إن تعطّل:** لا خرائط ذهنية.
- **انتبه:** تقدم المحاور محفوظ في localStorage فقط (ma7fath_{uid}_completed_mindmap_nodes) — يضيع على جهاز آخر. | المفضلة مشتركة في نفس مصفوفة favorites مع صفحات المصحف (type: surah/page). | عدد مكية (86) ومدنية (28) مكتوبان ثابتين.
- **يستخدم:** Card.jsx, AuthContext.jsx, NotificationContext.jsx, LanguageContext.jsx, quranMindMapsData.js
- **يستخدمه:** Dashboard.jsx

### `src/components/MyPlanManager.jsx`
- **يفعل:** تعديل إعدادات الخطة المحفوظة في preferences: وحدة التتبع (صفحات/أجزاء/سور)، الأجزاء المحفوظة سابقًا (JuzMultiSelector) أو نص السور، معدل المراجعة القديمة، وضع الخطة (آلي بمعدل يومي أو يدوي بمستهدفين نصيين)، ثم LearningStyleProfiler أسفلها. الحفظ عبر updateUserData (Firestore مباشرة). مع وحدة الأجزاء/الصفحات يطبّق فرق الأجزاء فقط على studentDeclaredPages (جزء مضاف ← تُضاف صفحاته، جزء محذوف ← تُحذف صفحاته وحالاتها) فتبقى الصفحات المصرّح بها منفردة من خريطة المصحف.
- **لماذا:** تعديل ما اختير في المعالج لاحقًا.
- **متى:** تبويب my-plan ('تعديل الخطة' من الرئيسية).
- **إن تعطّل:** لا تعديل للخطة بعد المعالج.
- **انتبه:** إن لم يكن selectedJuzList محفوظًا تبدأ القائمة بالأجزاء المصرّح بكل صفحاتها (لا افتراضي [1، 30]). | dailyTarget وoldReviewDailyTarget تُعدَّل أيضًا من 'تخصيص الخطة' داخل FiveFortressesPlan — الشاشتان تكتبان نفس حقول preferences (الخادم يدمج)، والقيم الافتراضية من src/lib/planDefaults.js. | وضع 'الذكاء الاصطناعي' مجرد تسمية — لا يستدعي أي ذكاء اصطناعي.
- **يستخدم:** AuthContext.jsx, LanguageContext.jsx, LearningStyleProfiler.jsx, JuzMultiSelector.jsx, memorization.js, quranData.js
- **يستخدمه:** Dashboard.jsx

### `src/components/NotificationCenter.jsx`
- **يفعل:** جرس بعدد غير المقروء يحدّث من الخادم عند الفتح. تبويبات: الكل، التذكير اليومي (تفعيل، وقت مع أوقات جاهزة: الفجر/الضحى/العصر/العشاء/قبل النوم، التركيز، الصوت، إذن المتصفح، زر تجربة)، الإنجازات، غير المقروء. النقر على إنجاز يعيد الاحتفال؛ على تذكير يعيد التنبيه. يغلق بالنقر/اللمس خارجه أو بزر الرجوع. اللوحة بصنف notification-center-panel في index.css (منسدلة على سطح المكتب، بعرض الشاشة تحت الشريط العلوي على الجوال). يعرض أيضًا الـ toast العام للتطبيق.
- **لماذا:** واجهة NotificationContext كلها في مكان واحد.
- **متى:** في الهيدر دائمًا.
- **إن تعطّل:** لا إشعارات ولا إعداد تذكير ولا toast.
- **انتبه:** الـ toast العام للتطبيق كله يُرسم هنا — إن لم يُعرض NotificationCenter لا تظهر رسائل showToast.
- **يستخدم:** NotificationContext.jsx, LanguageContext.jsx, useBackHandler.js
- **يستخدمه:** Dashboard.jsx

### `src/components/PostSessionDhikr.jsx`
- **يفعل:** مسبحة بعد التلاوة: 4 أذكار (استغفار 33، تسبيح 33، صلاة على النبي ﷺ 10، دعاء ختم الورد 1) بعدّاد لكل ذكر وعلامة إكمال.
- **لماذا:** ختام جلسة التلاوة بالذكر.
- **متى:** أسفل صفحة المصحف التفاعلي.
- **إن تعطّل:** تختفي المسبحة.
- **انتبه:** العدّاد لا يُحفظ ويُصفّر بتغيير الصفحة.
- **يستخدمه:** Dashboard.jsx

### `src/components/MushafPage.jsx`
- **يفعل:** يرسم صفحة مصحف المدينة سطرًا سطرًا بخط صفحة مجمع الملك فهد (QPC V2) من mushafLayout: رأس (السورة والجزء)، أشرطة أسماء السور والبسملة، كلمات كل سطر موزعة على العرض (الأسطر القصيرة < 80% من أعرض سطر تُوسَّط، وصفحتا 1-2 موسطتان)، ورقم الصفحة. حجم الخط يُحسب بقياس أعرض سطر عبر canvas ليملأ الإطار (حد أقصى 34px) ويُعاد عند تغيّر العرض. النقر على أي كلمة يستدعي onAyahClick برقم الآية العام، وكلمات الآية النشطة تُظلَّل. يحمّل الصفحتين المجاورتين مسبقًا.
- **لماذا:** الحافظ يثبّت الحفظ بصورة الصفحة المطبوعة نفسها (مواضع الأسطر والآيات).
- **متى:** داخل QuranInteractiveView بدل قائمة الآيات.
- **إن تعطّل:** يُعرض fallback (النص المتصل) — مثلًا بلا إنترنت أو إن تعطّل quran.com.
- **انتبه:** أول كلمة من كل آية تحمل data-testid=quran-display-{رقم الآية} وdata-quran-text بالنص المرجعي من الخادم (اختبار المتصفح يتحقق منها ومن أن font-family يحوي Noto Naskh كبديل). | العرض فقط من quran.com؛ التصحيح ما زال على النص المرجعي المحلي. | أشرطة السور والبسملة نص بخط --font-quran لا خط QPC.
- **يستخدم:** mushafLayout.js, quranData.js
- **يستخدمه:** QuranInteractiveView.jsx

### `src/components/QuranInteractiveView.jsx`
- **يفعل:** المصحف التفاعلي: يجلب آيات الصفحة من /api/quran/reference/page/:n (نفس النص العثماني المستخدم في التصحيح) مع كاش داخلي. تنقل بالسورة/الجزء/رقم الصفحة/الأسهم/روابط سريعة. الصفحة تُعرض بـ MushafPage كصفحة مصحف المدينة الحقيقية (15 سطرًا بنفس توزيع المطبوع)؛ إن تعذّر تحميلها يُعرض البديل: نص متصل مضبوط بعلامات أرقام الآيات وعنوان السورة والبسملة (splitBasmala للعرض فقط؛ data-quran-text يبقى النص الكامل)، وشريط فوق الصفحة للآية النشطة (الدقة، تسميع الآية، تم التسميع). مشغّل صوت لكل آية من 7 قراء (cdn.islamic.network، والدوسري من everyayah.com) مع تكرار 1/3/5/∞ واستمرار تلقائي للآية التالية ثم للصفحة التالية، مع تمرير الآية المسموعة إلى مجال الرؤية. التفسير الميسر لكل آية من api.alquran.cloud. المفضلة (favorites عبر updateUserData). مساحة التسميع: صفحة كاملة أو آية، صوتي أو كتابي، إخفاء النص للتسميع غيبًا، ثم عرض النتيجة: الدقة، تقرير الأخطاء (المنطوق مقابل الصواب ونصيحة)، تلوين كل كلمة، تفصيل دقة كل آية، وزر 'إرسال الجلسة للمعلم'. بطاقة إحصاءات الصفحة وسجل المحاولات من /api/recitation/*.
- **لماذا:** التسميع يرسل userId فيصبح autoSave=true فيحفظ الخادم المحاولة (idempotent بـ sessionId). أمثلة جاهزة للصفحة 2 (صحيحة وبخطأ 'للمتقون') لعرض كشف اللحن الجلي.
- **متى:** تبويب daily-session/mushaf، أو من الخريطة والخرائط الذهنية والمتشابهات عبر onSelectPageForRecitation.
- **إن تعطّل:** الميزة الأساسية للتطبيق تتوقف.
- **انتبه:** الآيات المعلّمة 'تم التسميع' يدويًا (recitedAyahs) محلية فقط وتضيع عند التنقل. | شارة دقة كل آية تُبنى من السجل بمفتاح ayahNumber — محاولات الصفحة الكاملة لها ayahNumber=null فلا تظهر على الآيات. | يعتمد على خدمات خارجية: التفسير والصوت بلا بديل عند تعطلها (رد التفسير غير الناجح يُعامل «غير موجود» دون خطأ console)، وشكل الصفحة من quran.com (له بديل نصي). | activeAyahNum يبدأ بـ 8 قبل تحميل الصفحة. | المتصفح يطلق pause قبل ended؛ onPause يتجاهله إن كان audio.ended وإلا يتوقف التشغيل بعد آية واحدة. | خانة رقم الصفحة type=text مع inputMode=numeric وrole=spinbutton: submitPageInput يحوّل الأرقام العربية ٠-٩ والفارسية، ويعرض «رقم الصفحة من 1 إلى 604» ويعيد الخانة للصفحة الحالية عند قيمة خارج المدى. | أزرار التكرار 44px مع aria-label وaria-pressed. | قوائم السورة/الجزء/القارئ مربوطة بـ label (ids: quran-surah-select, quran-juz-select, quran-reciter-select).
- **يستخدم:** LanguageContext.jsx, AuthContext.jsx, useRecitationRecorder.js, api.js, quranData.js, MushafPage.jsx, server/index.js
- **يستخدمه:** Dashboard.jsx

### `src/components/QuranMapPage.jsx`
- **يفعل:** شبكة 604 مربعًا ملونًا (أخضر ممتاز، أصفر مراجعة، أحمر حرج، رمادي غير محفوظ). لون كل صفحة = الأحدث من: تصريح الطالبة الذاتي (preferences.studentDeclaredPages وstudentDeclaredPageStatuses) وآخر تسميع للصفحة كاملة (page_progress.lastFullPageAccuracy: ≥85 أخضر، 70–84 أصفر، أقل أحمر — PRACTICE_THRESHOLDS في pageMapRules.js). ✓ على المربع = قبلت المعلمة مراجعة التسميع. بحث، فلترة، تعليم جزء كامل، 'تعديل التصريح' بعدد صفحات، لوحة تفاصيل فيها نتيجة التسميع وتاريخها وقرار المعلمة وأزرار التصريح، ومحرر 'تسجيل تقدم آية' (ayah_progress). مؤشرات: صفحات مصرّحة، أجزاء كاملة، ممتاز/مراجعة، صفحات سمّعتها كاملة.
- **لماذا:** الطالبة ترى أثر تسميعها ومراجعة معلمتها على الخريطة، مع بقاء التصريح الذاتي ممكنًا.
- **متى:** تبويب quran-map. يتحدث لحظيًا: page_progress عبر subscribeToPageProgress، والتصريح عبر onSnapshot في AuthContext.
- **إن تعطّل:** لا خريطة ولا طريقة لتعديل الصفحات المحفوظة بعد المعالج.
- **انتبه:** الحفظ عبر applyDeclaredPageChanges (transaction يغيّر الصفحات المعدّلة فقط على آخر نسخة من الخادم) — كان يرسل preferences كاملًا فيضيع تعديل جهاز آخر. | lastReviewed يُحفظ ISO ويُعرض تاريخًا؛ القيم القديمة 'اليوم' تظهر «غير مسجّل» وتُعتبر أقدم من أي تسميع. | محاولات الآية الواحدة لا تغيّر اللون (تظهر في التفاصيل فقط). | الحاوية الجذرية flex أفقية على سطح المكتب — ضع النصوص داخل العمود الرئيسي. | لا تستورد quranMap/QuranSurahAyahsModal ولا QuranMapSurahCard (بقيا يتيمين).
- **يستخدم:** memorization.js, quranData.js, AuthContext.jsx, NotificationContext.jsx, LanguageContext.jsx, api.js, portfolioService.js, pageMapService.js, arabicCount.js
- **يستخدمه:** Dashboard.jsx

### `src/lib/pageMapService.js`
- **يفعل:** applyDeclaredPageChanges(uid, {page: status|'unmemorized'}) في runTransaction بحقول 'preferences.studentDeclaredPages' و'preferences.studentDeclaredPageStatuses'؛ subscribeToPageProgress(uid) يستمع لـ users/{uid}/page_progress؛ يعيد تصدير قواعد pageMapRules.
- **يستخدمه:** QuranMapPage.jsx

### `src/lib/pageMapRules.js`
- **يفعل:** PRACTICE_THRESHOLDS، practiceStatus(accuracy)، mergePagePractice(page, progress) — دوال نقية بلا Firebase. اختبارها: tests/page-map.test.js (ضمن npm run test:engine).
- **يستخدمه:** pageMapService.js
### `src/components/ReviewReminderAlert.jsx`
- **يفعل:** تظهر عند activeReminderAlert: العنوان، الموعد، التركيز، الرسالة، وثلاثة أزرار: بدء المراجعة (يفتح تبويب الحصون)، تأجيل 15 دقيقة، إغلاق فقط (مع toast يوضح أنه لم يُحفظ شيء).
- **لماذا:** تحويل التذكير مباشرة إلى فعل.
- **متى:** عند حلول وقت التذكير اليومي أو انتهاء التأجيل أو زر التجربة.
- **إن تعطّل:** التذكير يرن بلا نافذة.
- **يستخدم:** NotificationContext.jsx, LanguageContext.jsx
- **يستخدمه:** Dashboard.jsx

### `src/components/SimilaritiesView.jsx`
- **يفعل:** مرشد المتشابهات: يعرض MUTASHABIHAT_DATA مع بحث مطبّع عربيًا في العنوان/القاعدة/الآيات/الكلمة المميزة، فلترة بنوع القاعدة والسورة، إشارات مرجعية، نسخ البطاقة، وزر لفتح صفحة الآية في المصحف. زر 'استخراج متشابهات بالذكاء الاصطناعي' يرسل طلبًا لـ /api/ai/chat يطلب JSON ويضيف النتائج للقائمة.
- **لماذا:** ضبط المتشابهات اللفظية من أكبر صعوبات الحافظ.
- **متى:** تبويب similarities.
- **إن تعطّل:** لا مرشد متشابهات.
- **انتبه:** المتشابهات المولّدة بالذكاء الاصطناعي (بما فيها نص الآيات) تُحفظ في localStorage وتُعرض بجانب البيانات الموثقة بشارة صغيرة فقط — نص الآية من نموذج لغوي قد يكون غير دقيق. | إن لم يكن للخادم مفتاح Gemini يرجع ردًا قالبيًا بلا JSON فلا يُضاف شيء. | كل طلب توليد يُحفظ في سجل محادثة المساعد. | الإشارات المرجعية في localStorage فقط وبمفتاح غير مرتبط بالمستخدم (almahfath_mutashabihat_bookmarks).
- **يستخدم:** api.js, Card.jsx, mutashabihatData.js, server/index.js
- **يستخدمه:** Dashboard.jsx

### `src/components/SimplifiedFortressPlan.jsx`
- **يفعل:** نسخة مختصرة: اختيار الجزء (يعيد توليد الخطة من بداية الجزء ويحفظها)، 5 بطاقات بزر 'تحديد كمكتمل' لكل حصن، شريط تفعيل التذكير اليومي وتجربته، وزر 'استشر المعلم الذكي'. يستمع لتغييرات الخطة الحية عبر subscribeToFortressPlan.
- **لماذا:** واجهة سريعة لمن لا يريد التفاصيل، متزامنة لحظيًا مع الأجهزة الأخرى.
- **متى:** تبويب 'الخطة اليومية المبسطة'.
- **إن تعطّل:** التبويب المبسط فارغ.
- **انتبه:** onAskAi يستقبل نص سؤال جاهز لكن الأب يتجاهله ويكتفي بفتح تبويب المساعد. | اختيار الجزء يعيد الصفحة لبداية الجزء دائمًا.
- **يستخدم:** memorization.js, AuthContext.jsx, NotificationContext.jsx, fortressService.js, quranData.js
- **يستخدمه:** FiveFortressesPlan.jsx

### `src/components/VisualProgressTracker.jsx`
- **يفعل:** أعمدة محاولات التدريب لآخر 7 أيام (بتوقيت عمّان) من analytics.practice.dailyPractice، مع عدد الآيات المصرّح بها ومراجعات المعلم. العدد فوق العمود (لا داخله) والأيام الصفرية خط رمادي، حتى لا يغطي الصفر التاريخ.
- **لماذا:** عرض صادق: محاولات تدريب لا صفحات حفظ معتمدة.
- **متى:** داخل AnalyticsView.
- **إن تعطّل:** الرسم يختفي.
- **يستخدم:** Card.jsx
- **يستخدمه:** AnalyticsView.jsx, Dashboard.jsx

### `src/hooks/useRecitationRecorder.js`
- **يفعل:** startRecording: يولّد sessionId (UUID)، يشغّل Web Speech Recognition بالعربية (ar-SA) للنص الحي، ويسجّل الصوت بـ MediaRecorder (webm/opus أو mp4). stopAndAnalyze: يوقف، يحوّل الصوت إلى base64، ويرسل لـ /api/ai/recitation-check (مع fetchWithAuth وautoSave إن مُرّر userId، وإلا fetch عادي بلا حفظ). evaluateTextRecitation: نفس الشيء لنص مكتوب، ويعيد استخدام نفس sessionId لنفس المدخل (لمنع التكرار). submitCurrentResultForReview → /api/recitation/sessions/:id/submit. saveCurrentResult → /api/recitation/save (تأكيد فقط). بعد كل حفظ: refreshUserData (لتحديث الـ streak).
- **لماذا:** الصوت + النص الحي معًا: إن فشل رفع الصوت أو كان قصيرًا (< 200 بايت) يُستخدم نص التعرف الصوتي بديلًا. sessionId الثابت يجعل إعادة الإرسال آمنة.
- **متى:** عند ضغط 'ابدأ التسميع' و'إيقاف وفحص' أو 'فحص التسميع الكتابي'.
- **إن تعطّل:** التسميع في المصحف (ونافذة السورة الميتة).
- **انتبه:** يكتب كاش ma7fath_{uid}_quran_page_reviews في localStorage بعد كل حفظ، لكن لا يوجد أي ملف يقرأه (كتابة ميتة) — خريطة المصحف لا تعكس نتائج التسميع. | saveCurrentResult لا يستخدمه أي مكوّن. | منطق تحديث الكاش مكرر 3 مرات داخل الملف. | Web Speech Recognition غير مدعوم في Firefox وبعض متصفحات iOS — يعتمد حينها على الصوت فقط.
- **يستخدم:** api.js, AuthContext.jsx, server/index.js
- **يستخدمه:** QuranInteractiveView.jsx

## طبقة: المعلم والمشرف
_لوحات المعلم والإدارة_

### `src/components/admin/AdminCommunityView.jsx`
- **يفعل:** تبويب 'إدارة المنتدى': يجلب منشورات المجتمع (/api/community/posts) ويعرض 4 بطاقات إحصاء (المنشورات، هذا الأسبوع، التعليقات، الإعجابات)، بحثًا محليًا في النص/الكاتب/التعليقات، فلتر تصنيفات، وترتيبًا (الأحدث/الأكثر تفاعلًا). التعليقات مطوية خلف 'عرض التعليقات (n)'. حذف منشور أو تعليق بخطوتين داخل الصفحة (حذف ← تأكيد الحذف، بلا window.confirm) عبر DELETE /api/community/posts/:id و/comments/:commentId.
- **لماذا:** المنشورات تُنشر فورًا بلا موافقة، فالإشراف يكون بالمراجعة والحذف اللاحق.
- **متى:** تبويب admin-community.
- **إن تعطّل:** لا إشراف على المجتمع.
- **انتبه:** يعتمد على أن الخادم يعطي المشرف صلاحية الحذف (hasRole admin). | يرى آخر 100 منشور فقط (حد المسار).
- **يستخدم:** api.js, server/routes/community.js
- **يستخدمه:** AdminDashboard.jsx

### `src/components/admin/AdminDashboard.jsx`
- **يفعل:** عشرة تبويبات: لوحة القيادة (إحصاءات /api/admin/overview)، تحليلات الحفظ (AdminPerformanceDashboard)، التوزيع (AdminDistributionView)، المستخدمون/المعلمات (بحث وفلاتر في الخادم، 10 مستخدمين لكل طلب مع السابق/التالي والإجمالي، ترقية/إلغاء مشرف بكتابة Firestore مباشرة، تعيين/إلغاء معلم عبر /api/admin/assign|remove-teacher)، المجموعات، التحليلات، المنتدى (AdminCommunityView)، الأوسمة (AdminExperienceSettings view=badges)، ظهور الأقسام (AdminExperienceSettings view=sections).
- **لماذا:** دور المعلم يمر عبر الخادم (لأنه يتحقق من ملكية الحلقات)، بينما دور المشرف يُكتب مباشرة (قواعد Firestore تسمح للمشرف).
- **متى:** التبويب الافتراضي للدور 'مشرف'.
- **إن تعطّل:** لا إدارة.
- **انتبه:** إنشاء الحلقة موجود في تبويب التوزيع (AdminDistributionView) فقط؛ تبويب المجموعات فيه زر 'إنشاء حلقة جديدة' (admin-groups-create) ينقل إليه. | تبويب 'التحليلات والنمو' فيه جدول نمو أسبوعي لـ12 أسبوعًا (محاولات، من سمّعن، حسابات جديدة، رُوجع/أُرسل) من growth في /api/admin/overview (BUG-008). | حالة المستخدم 'نشط' = تدريب مؤكد خلال آخر 7 أيام بتوقيت عمّان (status من /api/admin/users، نفس تعريف 'النشطون هذا الأسبوع')، وعليها يعمل فلترا 'نشطون/غير نشطين'. | الإحصاءات والحلقات تُجلب عند تغيير التبويب؛ قائمة المستخدمين تُجلب صفحة صفحة من /api/admin/users?page&search&filter (البحث بعد 300ms، وأي بحث/فلتر/تبويب جديد يعود للصفحة 1، ورد الطلب الأقدم يُهمل). تبويب المعلمات يفرض filter=teacher. فحص 'آخر مشرف' يعتمد adminCount من الخادم لا الصفحة المعروضة. | كل تغييرات الأدوار (معلمة ومشرفة) عبر /api/admin/assign|remove-teacher|admin؛ الخادم يرفض إلغاء الإدارة عن النفس أو عن آخر مشرف، وقواعد Firestore تمنع المشرف من كتابة role/roles مباشرة (BUG-007). رسالة رفض الخادم تظهر كما هي. | فشل /api/groups أو /api/admin/overview يضبط adminDataError فيعرض تبويبا لوحة القيادة والمجموعات بطاقة «تعذر تحميل الإحصائيات» مع زر إعادة المحاولة بدل أصفار وهمية.
- **يستخدم:** memorization.js, LanguageContext.jsx, AdminPerformanceDashboard.jsx, AdminDistributionView.jsx, firebase.js, api.js, AdminExperienceSettings.jsx, AdminCommunityView.jsx, groups.js
- **يستخدمه:** Dashboard.jsx

### `src/components/admin/AdminDistributionView.jsx`
- **يفعل:** إنشاء حلقة (/api/admin/groups/create)، قائمة طلبات الانتساب مع 'توزيع' (/api/admin/enrollment-requests/approve)، وقائمة كل المستخدمين غير المشرفين مع 'نقل' لحلقة (/api/admin/distribute-student) في نافذة اختيار الحلقة والمعلمة.
- **لماذا:** المشرف يتحكم بتوزيع الطلاب على الحلقات؛ الخادم يضمن عضوية واحدة وعدادات صحيحة.
- **متى:** تبويب admin-distribution.
- **إن تعطّل:** لا توزيع للطلاب ولا إنشاء حلقات.
- **انتبه:** لا يوجد في الواجهة الحالية أي مكان يرسل طلب انتساب (/api/safar/enrollment-request) — قائمة الطلبات ستبقى فارغة إلا من بيانات قديمة. | قائمة 'الطالبات' تستثني المشرفين والمعلمات. | إنشاء حلقة يتطلب اختيار معلمة (الخادم يرفض بدونها)؛ لا يوجد خيار «بدون معلمة».
- **يستخدم:** memorization.js, LanguageContext.jsx, api.js, groups.js
- **يستخدمه:** AdminDashboard.jsx

### `src/components/admin/AdminExperienceSettings.jsx`
- **يفعل:** يحمّل uiConfiguration ويعرض أحد وجهين حسب prop view: 'sections' (تبويب ظهور المجتمع والأوسمة: لكل قسم مفتاح ظاهر/مخفي ورقم ترتيب) أو 'badges' (تبويب الأوسمة والمكافآت: قائمة بطاقات فيها معاينة الأيقونة، العنوان والوصف للتعديل، شرط الفتح من badgeRuleText، مفتاح الظهور، أسهم أعلى/أسفل تعيد ترقيم order بـ10/20/30، وحذف بتأكيد للأوسمة المخصصة فقط؛ ونموذج 'وسام جديد' قابل للطي مع معاينة). شريط حفظ لاصق يظهر عند وجود تعديلات غير محفوظة (حفظ/تراجع)، ثم saveUiConfiguration.
- **لماذا:** تحكم المشرف بالواجهة لكل المستخدمين دون نشر جديد.
- **متى:** تبويب admin-badges أو admin-experience.
- **إن تعطّل:** لا تحكم بالظهور ولا إضافة أوسمة.
- **انتبه:** الأوسمة الست الأصلية لا تُحذف (تُخفى فقط) وشروطها في lib/badgeRules.js. | الإضافة/الحذف تحفظ كل المسودة، بما فيها تعديلات لم يُضغط لها 'حفظ' (الرسالة تذكر ذلك). | زر الحفظ معطّل ما لم توجد تعديلات. | مفتاح Switch هو checkbox حقيقي شفاف فوق المسار (الاختبارات تستخدم getByRole('checkbox') داخل section-setting-*/badge-setting-*).
- **يستخدم:** uiConfiguration.js, badgeRules.js
- **يستخدمه:** AdminDashboard.jsx

### `src/components/admin/AdminPerformanceDashboard.jsx`
- **يفعل:** يجلب /api/admin/memorization-performance ويتحقق من شكل الرد، ثم يعرض 11 مؤشرًا (المتعلمون، طلاب المجموعات، المستقلون، المعلمون، الجلسات الكلية والأسبوعية، متوسط المطابقة، المجموعات، سجلات الآيات...) وسجل كل مجموعة، وحاسبة افتراضية (طلاب × صفحات يومية → مدة الختم).
- **لماذا:** أي قيمة غير رقمية تُعرض 'غير متاح' بدل 0 حتى لا يُظن أنها صفر حقيقي.
- **متى:** تبويب admin-performance.
- **إن تعطّل:** لا تقرير أداء.
- **يستخدم:** LanguageContext.jsx, api.js, groups.js, server/index.js
- **يستخدمه:** AdminDashboard.jsx

### `src/components/tajweed/TajweedLab.jsx`
- **يفعل:** مختبر مخارج الحروف وصفاتها (معاينة للمشرف فقط). شبكة الحروف بترتيب النورانية (+ الغنة) مع فلتر بالمخارج الخمسة. لكل حرف يعرض: رسم ArticulationDiagram، اسم المخرج، خطوات وضع اللسان، تدريب «أَ + الحرف ساكنًا»، الصفات (قوية أحمر، ضعيفة أزرق، بلا ضد أخضر)، حروف نفس المخرج، والحروف التي يُخلط بها. يمكن مقارنة الحرف بالسابق (خط متقطع).
- **لماذا:** لتجربة التصميم قبل فتحه للطلاب. المحتوى ينتظر مراجعة معلم تجويد مُجاز.
- **متى:** تبويب admin-tajweed (قسم «قيد التطوير» في قائمة المشرف).
- **إن تعطّل:** يختفي المختبر فقط.
- **انتبه:** لا يوجد صوت بعد، والتسجيلات يجب أن تكون بصوت قارئ مُجاز لا صوتًا مولّدًا. | Dashboard يتحقق من activeRole === 'admin' قبل العرض.
- **يستخدم:** LanguageContext.jsx, tajweedLetters.js, ArticulationDiagram.jsx
- **يستخدمه:** Dashboard.jsx

### `src/components/tajweed/ArticulationDiagram.jsx`
- **يفعل:** SVG لمقطع جانبي للرأس (الوجه لليسار). يرسم اللسان والشفتين واللهاة من نقاط، وframer-motion يحرّكها بين الأوضاع. POSES تحدد لكل مخرج: نقاط اللسان، حالة الشفتين، اللهاة (مرفوعة/منخفضة)، مجرى الهواء (فم/أنف)، ونقطة التماس. resolvePose يرفع مؤخرة اللسان لحروف الإطباق الأمامية (ص ض ط ظ) ويخفض اللهاة للحروف الأنفية. مجرى الهواء الفموي يُحسب بين ظهر اللسان والحنك.
- **انتبه:** يجب أن يبقى عدد النقاط وبنية الأوامر في tonguePath وupperLipPath وlowerLipPath وVELUM ثابتًا، وإلا لا يتحرك الشكل بل يقفز. | الإحداثيات تقريبية تعليمية وليست تشريحية دقيقة. | الضاد جانبية فلا تظهر في المقطع الجانبي إلا بعلامة «الأضراس العليا».
- **يستخدم:** framer-motion
- **يستخدمه:** TajweedLab.jsx

### `src/components/teacher/TeacherDashboard.jsx`
- **يفعل:** يجلب /api/teacher/:uid/dashboard ويعرض: ملخص الحلقات، 6 مؤشرات (الطلاب النشطون، من تدرب آخر 7 أيام، نسبة النشاط، محاولات الأسبوع، مراجعات معلقة، بحاجة لمتابعة)، قائمة 'بحاجة لمتابعة' (تفتح ملف الطالب)، وآخر 8 نشاطات. يتحدث تلقائيًا كل 30 ثانية.
- **لماذا:** كل رقم معرّف بجملة بسيطة تحت البطاقة (بلا مصطلحات تقنية) لتجنب مؤشرات مضللة. requestVersion يمنع ظهور رد قديم بعد طلب أحدث.
- **متى:** التبويب الافتراضي للدور النشط 'معلم'.
- **إن تعطّل:** المعلم بلا لوحة.
- **انتبه:** 'بحاجة لمتابعة' يشمل فقط من له نشاط سابق ثم توقف — الطالب الذي لم يتدرب أبدًا لا يظهر.
- **يستخدم:** AuthContext.jsx, LanguageContext.jsx, useTeacherRefresh.js, api.js
- **يستخدمه:** Dashboard.jsx

### `src/components/teacher/TeacherGroupsView.jsx`
- **يفعل:** يجلب /api/groups?teacherId ويعرض بطاقة لكل حلقة: الاسم، المعلمة، الوصف، رمز الدعوة مع نسخ، إحصاءات، وزر 'عرض طالبات الحلقة'.
- **لماذا:** المعلم يوزّع رمز الدعوة على طالباته.
- **متى:** تبويب teacher-groups.
- **إن تعطّل:** المعلم لا يرى رموز الدعوة.
- **انتبه:** المعلم لا يستطيع إنشاء حلقة من هنا — الإنشاء للمشرف فقط.
- **يستخدم:** AuthContext.jsx, LanguageContext.jsx, useTeacherRefresh.js, api.js, groups.js
- **يستخدمه:** Dashboard.jsx

### `src/components/teacher/TeacherReportsView.jsx`
- **يفعل:** يجلب /api/teacher/:uid/reports ويعرض الإجماليات (طلاب، جلسات، معلقة، مقبولة، مرفوضة، ملاحظات) وسطرًا لكل طالب مع متوسط التطابق.
- **لماذا:** متابعة المعلم لأداء حلقته بأرقام Firestore الفعلية.
- **متى:** تبويب teacher-reports.
- **إن تعطّل:** لا تقارير.
- **يستخدم:** AuthContext.jsx, LanguageContext.jsx, useTeacherRefresh.js, api.js, groups.js
- **يستخدمه:** Dashboard.jsx

### `src/components/teacher/TeacherStudentProfileModal.jsx`
- **يفعل:** يجلب /api/teacher/:uid/student/:id: الخطة (الوحدة، النمط، الهدف)، تقدم الآيات المسجل، آخر 10 محاولات بأزرار 'قبول/رفض' للمعلقة، وإرسال ملاحظة للطالب (تُنشئ إشعارًا). تبويبا 'المراجعة' و'الالتزام' يقولان صراحة 'غير متاح بعد'.
- **لماذا:** المعلم يراجع جلسات التدريب المرسلة له؛ القبول لا يعتمد الحفظ ولا يمنح XP.
- **متى:** عند النقر على طالب من اللوحة أو القائمة.
- **إن تعطّل:** لا مراجعة للجلسات ولا ملاحظات.
- **انتبه:** فشل المراجعة أو الملاحظة بـ 403/404 (فقدت المعلمة الوصول، مثل نقل الطالبة) يمسح بيانات الطالب من النافذة — تعتمد عليه اختبارات المتصفح؛ أي فشل آخر يبقي البيانات ونص الملاحظة لإعادة المحاولة. | أزرار القبول/الرفض ونموذج الملاحظة يظهران فقط إن أعاد الخادم student.canManage (المعلمة نفسها بدور teacher وعضوية فعّالة في حلقتها — لا يُعتمد على users.teacherId لأنه قد يكون ناقصًا أو قديمًا)؛ المشرف يرى رسالة توضيحية. | role=dialog مع useDialogFocus وEscape يغلق (زر الرجوع تتولاه Dashboard)؛ شريط التبويبات role=tablist وflexShrink:0 — بدونه يضغطه العمود القابل للتمرير وتنقص العناوين. | الوحدة والنمط معروضان مترجمين، والقيمة الخام في data-value (يستخدمها اختبار المتصفح). | نسبة إنجاز الهدف والهدف الحالي لا يرسلها الخادم فتظهر '—' دائمًا. | تاريخ الانضمام = joinedDate من الخادم (memberships.joinedAt، وللعضويات القديمة updatedAt ثم createdAt للحساب).
- **يستخدم:** memorization.js, LanguageContext.jsx, AuthContext.jsx, useTeacherRefresh.js, api.js, groups.js
- **يستخدمه:** Dashboard.jsx

### `src/components/teacher/TeacherStudentsView.jsx`
- **يفعل:** يجلب طلاب المعلم (/api/teacher/:uid/students مع بحث وفلتر وترتيب) ورمز الحلقة (/api/groups?teacherId)، يعرض بطاقات الطلاب (تفتح الملف)، ونسخ رمز الدعوة، ونافذة 'نقل طالبة من حلقاتي': تجلب /api/teacher/:uid/available-students وتعرض فقط الطالبات في حلقة أخرى للمعلمة (اختيار الحلقة الهدف إن كان لها أكثر من حلقة ولم يُحدَّد groupId)، وترسل {studentUid, groupId} إلى /api/teacher/:uid/add-student؛ وتذكّر برمز الدعوة لإضافة طالبة جديدة.
- **لماذا:** المعلم يرى فقط من له عضوية نشطة في حلقاته (الخادم يفرض ذلك).
- **متى:** تبويب teacher-students، أو من 'عرض طالبات الحلقة'.
- **إن تعطّل:** لا قائمة طلاب.
- **انتبه:** يجلب القائمة كاملة (filter=all) ويفلتر محليًا حتى تبقى أعداد التبويبات صحيحة؛ الحالة مشتقة في الخادم من آخر يوم تدريب والـ streak (شرحها تحت الفلاتر). البطاقة تعرض الصفحات المصرّح بها، الأيام المتتالية، وآخر تدريب؛ السطر تحت الاسم: السورة الحالية، وإلا «لم تُحدَّد سورة حالية بعد» إن وُجد نشاط، وإلا «لم تبدأ التسميع بعد». | المعلمة لا تستطيع إضافة طالبة جديدة مباشرة — setMembership يسمح لها فقط بنقل طالبة لها عضوية نشطة في حلقاتها (حماية للخصوصية)؛ الطالبة الجديدة تنضم برمز الدعوة. | كل حرف في البحث يعيد طلبين للخادم. | إن لم تكن للمعلمة حلقة (الإنشاء للمشرف فقط) يعرض رسالة بدل رمز فارغ ويعطّل زر النسخ (data-testid=teacher-no-group-code). | رمز الدعوة يُحمَّل بطلب مستقل عن قائمة الطالبات (مهلة 20 ثانية لكل طلب)، والتحديث كل 30 ثانية يُبقي البيانات المعروضة ولا يمسحها إلا عند رفض الخادم.
- **يستخدم:** memorization.js, AuthContext.jsx, LanguageContext.jsx, useTeacherRefresh.js, api.js, groups.js
- **يستخدمه:** Dashboard.jsx

### `src/hooks/useTeacherRefresh.js`
- **يفعل:** يستدعي load() فورًا، وعند العودة للتبويب، وكل 30 ثانية ما دام التبويب ظاهرًا.
- **لماذا:** تعليق المؤلف: إعادة فحص صلاحيات الخادم باستمرار — إن نُقل طالب أو أُزيل دور المعلم تختفي البيانات القديمة. التحديث ليس تفويضًا.
- **متى:** طوال فتح شاشات المعلم.
- **إن تعطّل:** بيانات قديمة قد تبقى ظاهرة بعد سحب الصلاحية.
- **انتبه:** load يجب أن يكون مستقرًا (useCallback) وإلا يُعاد تسجيل المؤقت مع كل render.
- **يستخدمه:** TeacherDashboard.jsx, TeacherGroupsView.jsx, TeacherReportsView.jsx, TeacherStudentProfileModal.jsx, TeacherStudentsView.jsx

## طبقة: خدمات وبيانات العميل
_lib/*Service، محرك الذكاء، بيانات القرآن_

### `src/data/mutashabihatData.js`
- **يفعل:** RULE_CATEGORIES (قواعد الضبط: الترتيب الهجائي، اسم السورة، زيادة المبنى، السياق، البلاغي...) وMUTASHABIHAT_DATA (أزواج آيات متشابهة بالسورة والآية والصفحة والكلمة المميزة والقاعدة الذهبية والمصدر)، normalizeArabicText، getSurahListInDataset.
- **لماذا:** محتوى ميزة المتشابهات، مأخوذ من كتب التوجيه (درة التنزيل، البرهان للكرماني، الضبط بالتقعيد).
- **متى:** عند فتح تبويب المتشابهات.
- **إن تعطّل:** SimilaritiesView فارغ.
- **يستخدمه:** SimilaritiesView.jsx

### `src/data/tajweedLetters.js`
- **يفعل:** REGIONS (المخارج العامة الخمسة)، MAKHARIJ (المخارج الـ17 لابن الجزري: الاسم، المنطقة، pose، وخطوات وضع اللسان)، LETTERS (29 حرفًا بترتيب النورانية + الغنة، مع المخرج وكلمة التدريب والحروف التي يُخلط بها)، getSifat (الصفات المتضادة الخمس + الصفات التي لا ضد لها)، isEmphatic (حروف الاستعلاء).
- **لماذا:** مصدر واحد لمحتوى المخارج والصفات تقرأ منه كل الشاشات.
- **متى:** عند فتح تبويب admin-tajweed.
- **إن تعطّل:** TajweedLab فارغ أو يتعطل.
- **انتبه:** الهاء مخزّنة 'هـ' (بالتطويل) وgetSifat يزيل التطويل قبل المطابقة. | المحتوى لم يراجعه مختص بعد.
- **يستخدمه:** TajweedLab.jsx

### `src/lib/fortressService.js`
- **يفعل:** generateFiveFortressesPlan(juz, page, target): يبني محليًا خطة الحصون الخمسة (الختمة = قراءة الجزء، التحضير الثلاثي لصفحة اليوم والغد، الحفظ الجديد 20×/40×، المراجعة القريبة = آخر 20 صفحة، البعيدة = الأجزاء السابقة بالتدوير). أدوات الإنجاز اليومي (fortressDay بتوقيت عمّان، تطبيع المفاتيح النصية↔الرقمية 1..5). saveFortressPlanToFirestore وgetFortressPlanFromFirestore عبر /api/user/fortress-plan (404 ← مسودة مولّدة محليًا). subscribeToFortressPlan يستمع لـ users/{uid}/five_fortresses_plans/current متجاهلًا الكاش والكتابات المعلقة.
- **لماذا:** قواعد Firestore تمنع العميل من كتابة الخطة مباشرة (write: false) لأن الخطة وحالة اللوحة يجب أن تُحفظا معًا في الخادم؛ القراءة الحية مسموحة للمالك. كل دالة تتحقق أن المستخدم لم يتغير أثناء الطلب.
- **متى:** عند فتح خطة الحصون أو لوحة اليوم، وعند تعليم حصن كمنجز.
- **إن تعطّل:** FiveFortressesPlan وSimplifiedFortressPlan وDashboard وMyPlanManager.
- **انتبه:** المفاتيح النصية (khatmah...) والرقمية (1..5) كلاهما مستخدم؛ normalizeFortressCompletion يقبل الاثنين — لا تضف شكلًا ثالثًا. | منطق 'يوم عمّان' مكرر هنا وفي server/quranActivityStreak.js. | getFortressPlanFromFirestore يشارك طلبًا واحدًا لمدة ثانيتين بين الشاشات (Dashboard والحصون والخريطة)، وsaveFortressPlanToFirestore يمسح هذا التخزين؛ plan:null (أو 404 القديم) = مسودة مولّدة.
- **يستخدم:** firebase.js, api.js, quranData.js, server/index.js
- **يستخدمه:** FiveFortressesPlan.jsx, FiveFortressesVisualMap.jsx, SimplifiedFortressPlan.jsx, Dashboard.jsx

### `src/lib/learningProfileService.js`
- **يفعل:** saveLearningProfile: يرسل PUT /api/user/{uid} بـ preferences.learningProfile وlearningStyle كـ patch، ثم يتحقق أن الرد يحتوي نفس القيم بالضبط (مقارنة JSON مرتبة المفاتيح).
- **لماذا:** تأكيد أن الحفظ وصل فعلًا للخادم قبل إظهار النجاح — نمط 'persisted: true' المتبع في كل المشروع.
- **متى:** عند إنهاء اختبار النمط التعليمي.
- **إن تعطّل:** LearningStyleProfiler وOnboardingWizard لا يحفظان النمط.
- **يستخدم:** firebase.js, api.js, server/index.js
- **يستخدمه:** LearningStyleProfiler.jsx

### `src/lib/memorization.js`
- **يفعل:** declaredPages(user): يقرأ preferences.studentDeclaredPages وينظفها (أعداد صحيحة 1..604 بلا تكرار، مرتبة). nextDeclaredPage: أول صفحة غير مصرّح بها.
- **لماذا:** تعليق المؤلف: التصريح الذاتي مدخل للتخطيط فقط وليس شهادة معلم. يحل محل memorizedPagesCount الذي صار الخادم يرجعه null.
- **متى:** عند حساب 'أين وصلت' في اللوحة والمساعد والخطة.
- **إن تعطّل:** الصفحة الحالية تعود 1 في كل مكان.
- **يستخدمه:** AiAssistant.jsx, Community.jsx, FiveFortressesPlan.jsx, FiveFortressesVisualMap.jsx, QuranMapPage.jsx, SimplifiedFortressPlan.jsx, AdminDashboard.jsx, AdminDistributionView.jsx, TeacherStudentProfileModal.jsx, TeacherStudentsView.jsx, Dashboard.jsx, MyPlanManager.jsx

### `src/lib/portfolioService.js`
- **يفعل:** محفظة الآيات: كل آية مستند users/{uid}/ayah_progress/{سورة_آية} بحالة (unmemorized/learning/review/memorized) وتكرار ودرجة. fetchUserPortfolio (Firestore ثم كاش ma7fath_portfolio_{uid} عند الفشل)، saveAyahToPortfolio، saveBulkPortfolio (دفعات 300)، subscribeToUserPortfolio، getSurahMemorizationStats وgetGlobalPortfolioStats (نسبة من 6236 آية، صفحات ≈ آيات/10.3).
- **لماذا:** الكتابة المباشرة من العميل مسموحة هنا بقواعد Firestore صارمة على الحقول، لأنها تصريح ذاتي لا يحتاج تحققًا من الخادم.
- **متى:** عند فتح خريطة المصحف ونافذة السورة وتعليم آيات/سور كمحفوظة.
- **إن تعطّل:** QuranMapPage.
- **انتبه:** subscribeToUserPortfolio لا يستدعي onUpdate إذا كانت المحفظة فارغة — حذف آخر آية لا يظهر حتى إعادة التحميل. | generateInitialPortfolioFromPages ترجع {} دائمًا (محفوظة للتوافق فقط). | الخادم ما زال فيه مسارات /api/user/:uid/portfolio على ملف JSON — مسار مختلف تمامًا لا تستخدمه الواجهة. | يستورد utils/quranSurahsList.json (غير ممثل في الخريطة لأنه JSON).
- **يستخدم:** firebase.js
- **يستخدمه:** QuranMapPage.jsx

### `src/lib/badgeRules.js`
- **يفعل:** BUILT_IN_BADGE_RULES (أيقونة ومقياس وهدف لكل من الأوسمة الست؛ baqarah وstability_95 بلا مقياس = تُمنح فقط من earnedBadges)، badgeRule(badge) لأي وسام (المخصص من criterion)، badgeRuleText للعرض للمشرف.
- **لماذا:** مصدر واحد لشروط الأوسمة بين شاشة الطالب وشاشة المشرف.
- **متى:** عند عرض تبويب الأوسمة أو إدارة الأوسمة.
- **إن تعطّل:** الشاشتان لا تعرفان الأيقونات ولا التقدم.
- **انتبه:** تعديل هدف هنا يغيّر متى يُفتح الوسام للطلاب فورًا؛ الوصف الظاهر في uiConfiguration لا يتغير تلقائيًا.
- **يستخدم:** uiConfiguration.js
- **يستخدمه:** AchievementsView.jsx, AdminExperienceSettings.jsx

### `src/lib/mushafLayout.js`
- **يفعل:** loadMushafPage(page): يجلب كلمات الصفحة مع رقم سطر كل كلمة ورمز خطها (api.quran.com v4 verses/by_page, code_v2) ويحمّل خط الصفحة (verses.quran.com woff2 عبر FontFace)، ثم يبني الأسطر: words أو surah (عنوان) أو basmala — الأسطر الخالية قبل الآية الأولى = عنوان ثم بسملة (عنوان فقط للفاتحة والتوبة)، وفي أسفل الصفحة للسورة التالية. كاش بالذاكرة؛ prefetchMushafPage للصفحات المجاورة.
- **لماذا:** بيانات مجمع الملك فهد هي الوحيدة التي تعطي توزيع الأسطر المطابق للمطبوع.
- **متى:** عند فتح أي صفحة في المصحف التفاعلي.
- **إن تعطّل:** MushafPage يعرض البديل النصي.
- **انتبه:** الصفحات 1-2 فيها 8 أسطر والباقي 15. | per_page=50 يكفي لأي صفحة. | لا يمر عبر الخادم ولا يعمل دون إنترنت.
- **يستخدمه:** MushafPage.jsx

### `src/lib/uiConfiguration.js`
- **يفعل:** defaultUiConfiguration: ظهور/ترتيب قسمي المجتمع والإنجازات و6 شارات ثابتة. badgeCriteria: شروط الأوسمة المخصصة (streak، xp، level، pages) — normalize يضيف الأوسمة المخصصة (custom:true مع criterion) بعد الست ويتجاهل غير الصالح منها، وDashboard يفتحها تلقائيًا عند بلوغ الحد. useUiConfiguration يستمع لـ app_config/navigation ويدمجها مع الافتراضي. saveUiConfiguration يكتبها (القواعد: المشرف فقط).
- **لماذا:** يسمح للمشرف بإخفاء أقسام أو شارات لكل المستخدمين فورًا دون نشر جديد.
- **متى:** عند تحميل اللوحة (قراءة حية)، وعند الحفظ من إعدادات المشرف.
- **إن تعطّل:** يرجع للافتراضي (كل شيء ظاهر).
- **يستخدم:** firebase.js
- **يستخدمه:** Sidebar.jsx, BottomNavBar.jsx, MoreToolsModal.jsx, AdminExperienceSettings.jsx, Dashboard.jsx, badgeRules.js

### `src/utils/learningQuizData.js`
- **يفعل:** أسئلة اختبار النمط التعليمي (عربي/إنجليزي) بأوزان لأربعة أنماط (سمعي، بصري، حركي، تحليلي)، وcalculateLearningProfile: يجمع الأوزان ويحسب النسب والنمط الغالب (فرق ≤1 بين الأول والثاني = مختلط) مع توصية.
- **لماذا:** تخصيص النصائح حسب طريقة الحافظ في التذكر.
- **متى:** عند إنهاء الاختبار.
- **إن تعطّل:** LearningStyleProfiler والمعالج.
- **يستخدمه:** LearningStyleProfiler.jsx, OnboardingWizard.jsx

### `src/utils/quranData.js`
- **يفعل:** surahs (اسم وصفحة بداية لـ114 سورة بمصحف المدينة)، juzStarts، getSurahNameForPage (يدمج الأسماء إن بدأت أكثر من سورة في الصفحة)، getJuzForPage، getPageRangeForJuz، getJuzStartPage.
- **لماذا:** تحويلات صفحة↔سورة↔جزء في الواجهة دون طلب للخادم.
- **متى:** عند بناء الخطة وعرض الموقع الحالي.
- **إن تعطّل:** الخطة واللوحة تعرض أسماء خاطئة.
- **انتبه:** بيانات السور مكررة أيضًا في utils/quranSurahsList.json وserver/data/quran-uthmani.json.
- **يستخدمه:** AiAssistant.jsx, Community.jsx, FiveFortressesPlan.jsx, FiveFortressesVisualMap.jsx, QuranInteractiveView.jsx, QuranMapPage.jsx, SimplifiedFortressPlan.jsx, fortressService.js, Dashboard.jsx, OnboardingWizard.jsx, MyPlanManager.jsx

### `src/utils/quranMindMapsData.js`
- **يفعل:** getSurahMindMap(رقم أو اسم): يطابق الاسم بعد تطبيع عربي ويرجع سجل السورة من data/quran114MindMaps.json (1MB). getAllSurahsList للقوائم. MIND_MAPS_SOURCE_INFO للمصادر (المختصر في التفسير وأطلس السور).
- **لماذا:** فصل بيانات الخرائط الذهنية الضخمة عن مكوّن العرض.
- **متى:** عند فتح الخرائط الذهنية أو نافذة السورة.
- **إن تعطّل:** MindMapsView وأجزاء من خريطة المصحف.
- **انتبه:** إن لم يُعثر على السورة يرجع الفاتحة بصمت. | دالة normalizeArabic مكررة بصيغ مختلفة في mutashabihatData وserver/recitationEngine.
- **يستخدمه:** MindMapsView.jsx

## طبقة: الخادم: المداخل والحماية
_Express index، routes، middleware، صلاحيات_

### `server/accessControl.js`
- **يفعل:** hasRole (role أو roles map)، isAdmin، isTeacher، canActAsTeacher (المشرف أو المعلم نفسه)، teacherOwnsGroup، isActiveTeacherMembership (فحص صارم: العضوية نشطة، groupId نظيف بلا '/'، المجموعة نشطة، ومعلمها الحالي = teacherId في العضوية والطلب)، teacherCanAccessStudent.
- **لماذا:** مصدر الحقيقة الوحيد لقواعد الوصول في الخادم؛ الفحص الصارم يمنع معلمًا سابقًا من رؤية طالب انتقل لحلقة أخرى.
- **متى:** داخل كل middleware ومسار يحتاج قرار صلاحية.
- **إن تعطّل:** إما تسريب بيانات طلاب أو منع المعلمين من طلابهم.
- **انتبه:** على عكس hasRole في AuthContext (الواجهة)، هنا admin لا يعني teacher تلقائيًا — لكن canActAsTeacher تسمح للمشرف.
- **يستخدمه:** firestoreGroups.js, firestoreRecitation.js, auth.js, community.js, groups.js, teacherScope.js

### `server/emulatorSafety.js`
- **يفعل:** validateEmulatorEnvironment: إن وُجد أي متغير محاكي، يشترط NODE_ENV=test وMA7FATH_EMULATOR_TEST=1 ومشروع demo-* ومضيفين loopback، وإلا يرمي.
- **لماذا:** يمنع تشغيل الخادم على المحاكي بالخطأ أو تشغيل الاختبارات على مشروع حقيقي (نظير firebaseEmulatorConfig في الواجهة).
- **متى:** مرة عند تحميل middleware/auth.js.
- **إن تعطّل:** خطر كتابة بيانات اختبار في الإنتاج.
- **يستخدمه:** auth.js

### `server/index.js`
- **يفعل:** يعرّف مسارات: الصحة، نص المصحف (/api/quran/reference/page|surah — عامة)، الملف الشخصي (/api/user/:uid GET/PUT)، خطة الحصون (/api/user/fortress-plan)، مسارات قديمة متوقفة بـ 410 (/api/user/:uid/portfolio*، PUT/DELETE /api/admin/user/:uid، GET /api/quran/pages — كانت تكتب في db.json لا في Firestore)، المساعد (/api/ai/chat GET/POST/DELETE مع Gemini وردود احتياطية مكتوبة يدويًا)، التسميع (/api/ai/recitation-check، /api/recitation/*)، تقرير الأداء للمشرف. يركّب routes/groups وroutes/community تحت /api. في التطوير يشغّل Vite كـ middleware (npm run dev = node server/index.js)، وفي الإنتاج يخدم dist/.
- **لماذا:** خادم واحد يخدم الواجهة والـ API معًا. كل ما يتطلب ثقة (حساب دقة التسميع، نص المصحف المرجعي، الكتابة في Firestore بصلاحيات Admin) يحدث هنا لا في المتصفح.
- **متى:** يعمل طوال الوقت؛ كل طلب /api يمر عبر logger ثم requireAuth حسب المسار.
- **إن تعطّل:** كل حواف calls_api (22 حافة) تنقطع.
- **انتبه:** مسارات المحفظة تتحقق من الملكية (403) قبل 410؛ المحفظة الحقيقية في Firestore users/{uid}/ayah_progress عبر portfolioService. | POST /api/ai/chat يقبل apiKey من جسم الطلب ويفضّله على مفتاح الخادم. | /api/ai/recitation-check يقبل token لـ HuggingFace من العميل. | قائمة نماذج Gemini من GEMINI_MODELS في recitationEngine.js. | /api/ai/chat و/api/ai/recitation-check عليهما rateLimit (20 و15 طلبًا/دقيقة لكل مستخدم أو IP). | /api/ai/chat يرجع fallback وfallbackReason عندما لم يجب أي نموذج. | DELETE /api/user/me يحذف حساب المتصل بالكامل (accountDeletion.js). | review القديم (/api/quran/pages/:n/review) يرجع 410 عمدًا. | Vite يُحمَّل بـ import() داخل startServer فقط (devDependency) — استيراده في أعلى الملف أسقط دالة Vercel كلها (FUNCTION_INVOCATION_FAILED لكل /api). | package.json يثبّت jwks-rsa على ^3 عبر overrides: الإصدار 4 (اعتماد firebase-admin) يعمل require() لـ jose 6 (ESM فقط) ومحمّل Vercel لا يدعمه فيسقط الخادم بـ ERR_REQUIRE_ESM — لا تحذف الـ override. | على Vercel يجب ضبط FIREBASE_SERVICE_ACCOUNT_JSON، وإلا تفشل كل قراءات Firestore في الخادم (503). | /api/ai/recitation-check: الصوت (audioBase64) يتطلب تسجيل الدخول (401 للضيف) لأنه يستهلك مفاتيح Whisper/Gemini؛ النص المكتوب يبقى متاحًا للضيف. | عند TRANSCRIPTION_UNAVAILABLE ومع spokenText (نص المتصفح المرسل مع الصوت) يقارن النص بدل الفشل ويعيد transcriptionSource='browser-speech'. | GET /api/user/fortress-plan/:uid يرجع 200 مع plan:null حين لا توجد خطة (كان 404).
- **يستخدم:** recitationEngine.js, firestoreRecitation.js, quranReference.js, auth.js, rateLimit.js, accountDeletion.js, groups.js, community.js, privateUserData.js, fortressPlanPersistence.js
- **يستخدمه:** api/index.js, AiAssistant.jsx, FiveFortressesPlan.jsx, QuranInteractiveView.jsx, SimilaritiesView.jsx, AdminPerformanceDashboard.jsx, useRecitationRecorder.js, fortressService.js, learningProfileService.js

### `server/middleware/rateLimit.js`
- **يفعل:** rateLimit({ windowMs, max, name }): عدّاد في الذاكرة لكل uid (أو IP) يرجع 429 مع Retry-After عند تجاوز الحد.
- **لماذا:** يمنع استهلاك مفتاح GEMINI_API_KEY الخاص بالخادم بلا حد من أي حساب.
- **متى:** على /api/ai/chat و/api/ai/recitation-check.
- **إن تعطّل:** الطلبات تمر بلا حد (لا يكسر الميزة).
- **انتبه:** على Vercel لكل نسخة دافئة عدادها — يحد الدفعات لا حصة عالمية دقيقة. | للزائر غير المسجل المفتاح هو req.ip، ويعتمد على app.set('trust proxy', 1) في index.js وإلا يتشارك كل الزوار عدادًا واحدًا. | اختبار: tests/rate-limit.test.js.
- **يستخدمه:** server/index.js

### `server/middleware/auth.js`
- **يفعل:** يهيئ firebase-admin (حساب خدمة من FIREBASE_SERVICE_ACCOUNT_JSON أو GOOGLE_APPLICATION_CREDENTIALS أو المحاكي) ويصدّر db (Firestore Admin). requireAuth: يتحقق من Bearer ID token، ثم يقرأ users/{uid} ويضع req.user = التوكن + role/roles/profile (403 إن لم يوجد ملف، 503 إن فشلت القراءة). optionalAuth، requireAdmin (يستخدم accessControl.isAdmin).
- **لماذا:** الصلاحيات تُقرأ من مستند المستخدم في Firestore وليس من التوكن (لا custom claims)، فتغيير الدور يسري فورًا.
- **متى:** عند تحميل الخادم (تهيئة)، ثم قبل كل مسار محمي.
- **إن تعطّل:** كل ملفات الخادم التي تستورد db منه (11 ملفًا) وكل المسارات المحمية.
- **انتبه:** بدون بيانات اعتماد يطبع تحذيرًا فقط ويستمر — يبدو الخادم شغالًا لكن كل التحقق يفشل. | كل طلب محمي = قراءة Firestore إضافية لملف المستخدم.
- **يستخدم:** accessControl.js, emulatorSafety.js
- **يستخدمه:** firestoreGroups.js, firestoreRecitation.js, fortressPlanPersistence.js, server/index.js, privateUserData.js, community.js, groups.js, teacherScope.js

### `server/privateUserData.js`
- **يفعل:** ownsRequestedIdentity: يرفض (403) أي طلب يحمل uid/userId في params/query/body لا يطابق المستخدم الموثّق. chatRef/planRef: مسارا users/{uid}/private_ai_chat/current وfive_fortresses_plans/current. appendChat: يضيف زوج رسالة/رد داخل transaction ويحتفظ بآخر 100.
- **لماذا:** الهوية تأتي من التوكن فقط؛ الحقول القديمة التي يرسلها العميل مسموحة فقط إن طابقت، لمنع قراءة بيانات مستخدم آخر.
- **متى:** في مسارات الدردشة وخطة الحصون.
- **إن تعطّل:** الدردشة وخطة الحصون لا تُحفظ أو تتسرب.
- **يستخدم:** auth.js
- **يستخدمه:** fortressPlanPersistence.js, server/index.js

### `server/routes/community.js`
- **يفعل:** ترتيب المجتمع (GET /community/leaderboard: أعلى 10 طلاب بالـ xp — يستبعد المعلمين والمشرفين ويعيد فقط name/photoURL/xp/streak/rank/isMe، مع صف المستخدم إن لم يكن ضمنهم). منشورات المجتمع في Firestore (community_posts): قائمة آخر 100، إنشاء (مع إخفاء الهوية)، تعديل/حذف للمالك أو المشرف (الحذف يمسح التعليقات والإعجابات وإشعارات صاحب المنشور المرتبطة)، إعجاب toggle، تعليق، حذف تعليق (لكاتبه أو المشرف، ينقص commentsCount ويحذف إشعاره). وإشعارات المستخدم: تسجيل توكن الدفع (POST /notifications/register-token)، حفظ وقت تذكير المراجعة (PUT /notifications/reminder → reviewReminders.js)، ومسار المجدول POST /cron/review-reminders (بلا requireAuth؛ يتطلب Authorization: Bearer CRON_SECRET، و503 إن لم يُضبط CRON_SECRET)، قائمة، تعليم كمقروء، الكل كمقروء، حذف واحد/الكل. الإعجاب والتعليق ينشئان إشعارًا لصاحب المنشور داخل transaction، ثم يرسلان إشعار دفع عبر sendPush بعد نجاحها.
- **لماذا:** الكتابة تمر عبر الخادم (Admin SDK) لا من العميل مباشرة لضمان عدّاد الإعجابات والتعليقات وإنشاء الإشعار ذريًا.
- **متى:** عند فتح تبويب المجتمع ومركز الإشعارات، وعند كل تفاعل.
- **إن تعطّل:** Community.jsx وNotificationContext (وبالتالي NotificationCenter وجرس الإشعارات).
- **انتبه:** لا تستخدم collectionGroup('notifications') — تحتاج فهرس collection-group غير موجود فيفشل الطلب بـ 503. | الترتيب يقرأ أعلى 50 مستخدمًا بالـ xp ثم يستبعد الطاقم — إن كان في الخمسين الأوائل أكثر من 40 معلمًا/مشرفًا تقصر القائمة. | serializePost يقرأ كل التعليقات + إعجاب المشاهد لكل منشور (حتى 100 منشور × 2 قراءة) في كل تحميل.
- **يستخدم:** auth.js, accessControl.js, pushNotifications.js, reviewReminders.js
- **يستخدمه:** server/index.js, Community.jsx, NotificationContext.jsx, firebase.js, AdminCommunityView.jsx

### `server/routes/groups.js`
- **يفعل:** مسارات الحلقات والمعلم والمشرف وتحليلات الطالب: /groups (قائمة/lookup عام/join/leave)، /admin/* (إنشاء حلقة، users مع status نشط/غير نشط من daysSinceQuranActivity (مع ?page: بحث/فلتر/ترتيب الأحدث أولًا و10 لكل صفحة + total/totalPages/adminCount؛ بدون page: القائمة كاملة لـ AdminDistributionView)، safar-users، overview بإحصاءات الأسبوع بتوقيت عمّان، assign/remove-teacher، create-teacher لحساب موجود فقط، distribute-student، enrollment-requests)، /teacher/:teacherId/* (students، student/:id مع إحصاءات وتقدم وjoinedDate، مراجعة جلسة، ملاحظات + إشعار للطالب + إشعار دفع، reports، dashboard، enroll/add-student)، /student/analytics، /safar/enrollment-request.
- **لماذا:** استبدل منطق safarEcosystem.js (JSON وهمي) بمنطق Firestore حقيقي عبر firestoreGroups.js. كل مسار محمي بـ requireAuth + requireAdmin أو teacherScope (canActAsTeacher).
- **متى:** عند فتح لوحات المعلم/المشرف، الانضمام لحلقة من المعالج أو JoinGroupModal، وفتح شاشة التحليلات.
- **إن تعطّل:** TeacherDashboard وTeacherStudents/Groups/Reports وAdminDashboard وAdminDistributionView وJoinGroupModal وOnboardingWizard (خطوة الحلقة) وAnalyticsView.
- **انتبه:** مراجعة الجلسة وكتابة الملاحظات تشترط أن يكون المستخدم هو المعلم نفسه — المشرف (admin) لا يستطيع رغم أن teacherScope يسمح له بالقراءة. GET /teacher/:id/student/:id يعيد canManage بنفس هذا الشرط لتقرر الواجهة إظهار الأزرار. | /teacher/:id/dashboard و/reports تقرأ كل جلسات كل طالب بلا ترقيم — بطيء مع كثرة البيانات. | GET /groups/lookup عام بلا مصادقة (مقصود: يعرض بيانات الحلقة فقط). | ترقيم /admin/users يقلل حجم الرد فقط: الخادم ما زال يقرأ كل مستندات users من Firestore في كل طلب (البحث الجزئي غير مدعوم في Firestore).
- **يستخدم:** auth.js, accessControl.js, firestoreRecitation.js, quranActivityStreak.js, firestoreGroups.js, teacherScope.js, pushNotifications.js
- **يستخدمه:** server/index.js, AnalyticsView.jsx, AdminDashboard.jsx, AdminDistributionView.jsx, AdminPerformanceDashboard.jsx, JoinGroupModal.jsx, TeacherGroupsView.jsx, TeacherReportsView.jsx, TeacherStudentProfileModal.jsx, TeacherStudentsView.jsx, OnboardingWizard.jsx

- **يفعل أيضًا:** POST /api/admin/assign-admin و/remove-admin (requireAdmin → changeAdminRole). /api/admin/overview يعيد growth: 12 أسبوعًا بتوقيت عمّان (weekStart، newUsers، sessions، reciters، submitted، reviewed) (BUG-008).
### `server/teacherScope.js`
- **يفعل:** requireTeacherStudent: يقرأ memberships/{studentId} ثم groups/{groupId} ويرمي 403 إن لم يكن الطالب عضوًا نشطًا في حلقة يملكها هذا المعلم حاليًا. activeTeacherMembers: كل الأعضاء النشطين لمعلم (اختياريًا لحلقة واحدة).
- **لماذا:** تعليق المؤلف: العضوية والمالك الحالي للحلقة هما المرجع؛ مؤشرات الملف الشخصي (teacherId في users) أو معرّف المعلم في جلسات قديمة لا تمنح وصولًا أبدًا.
- **متى:** قبل عرض ملف طالب للمعلم، مراجعة جلسة، إضافة ملاحظة، التقارير، ونقل طالب.
- **إن تعطّل:** المعلم يرى طلابًا ليسوا له أو لا يرى طلابه.
- **يستخدم:** auth.js, accessControl.js
- **يستخدمه:** firestoreGroups.js, firestoreRecitation.js, groups.js

### `server/pushNotifications.js`
- **يفعل:** registerPushToken يحفظ توكن FCM في pushTokens/{token} = {uid, userAgent, updatedAt}. sendPush(uid, {title, body, url, tag}) يرسل لكل أجهزة المستخدم عبر firebase-admin/messaging (sendEachForMulticast) ويحذف التوكنات المنتهية.
- **لماذا:** التوكنات في مجموعة خاصة بالخادم لا في users/{uid} حتى لا تتسرب عبر publicUser، وحتى ينتقل الجهاز للحساب الجديد إن بدّل المستخدم حسابه.
- **متى:** التسجيل عند الدخول/تفعيل الإشعارات؛ الإرسال بعد إعجاب، تعليق، أو ملاحظة معلم.
- **إن تعطّل:** لا إشعارات دفع؛ الإشعارات داخل التطبيق تبقى تعمل.
- **انتبه:** sendPush لا يرمي أبدًا (يسجل تحذيرًا فقط). | يحتاج اعتماد Firebase Admin حقيقي (FIREBASE_SERVICE_ACCOUNT_JSON) وتفعيل Cloud Messaging API في المشروع. | الحمولة notification + data {url, tag} يعرضها sw.js بنفسه. | تذكير المراجعة اليومي يُرسل من reviewReminders.js.
- **يستخدم:** auth.js
- **يستخدمه:** community.js, groups.js, reviewReminders.js

### `server/reviewReminders.js`
- **يفعل:** تذكير المراجعة اليومي كإشعار دفع يصل والتطبيق مغلق. saveReminderSchedule يحفظ reminderSchedules/{uid} = {uid, enabled, time 'HH:MM' بتوقيت عمّان, focusArea}. sendDueReminders يقرأ الجداول المفعّلة ويرسل لكل من حان وقته اليوم (من وقته حتى 120 دقيقة بعده) مرة واحدة: يكتب lastSentDate داخل transaction قبل sendPush فلا يرسل تشغيلان متزامنان مرتين. ammanClock يحسب التاريخ والدقيقة بتوقيت Asia/Amman. cronAuthorized يقارن Bearer CRON_SECRET بـ timingSafeEqual.
- **لماذا:** التذكير القديم كان setInterval داخل المتصفح فلا يعمل إلا والتطبيق مفتوح.
- **متى:** كل 30 دقيقة من .github/workflows/review-reminders.yml؛ والحفظ عند تغيير إعدادات التذكير.
- **إن تعطّل:** لا يصل تذكير الدفع؛ التنبيه داخل التطبيق يبقى.
- **انتبه:** يحتاج CRON_SECRET على Vercel وسرًّا بنفس القيمة في GitHub (CRON_SECRET). | reminderSchedules للخادم فقط (القاعدة العامة تمنع القراءة والكتابة). | دقة الوقت حتى 30 دقيقة، وGitHub قد يؤخر الجدولة. | اختبارات: tests/review-reminders.test.js وtest المحاكي 'daily review reminder'.
- **يستخدم:** pushNotifications.js
- **يستخدمه:** community.js

## طبقة: الخادم: المنطق والتخزين
_safarEcosystem، database، Firestore، محرك التسميع_

### `server/firestoreGroups.js`
- **يفعل:** GroupError، publicUser (يحذف كلمات المرور ويُصفّر حقول الحفظ المعتمد)، listUsers، listGroups (عدد الطلاب يُحسب من العضويات لا من العدّاد المخزن)، findGroup بالرمز، createFirestoreGroup (رمز عشوائي + groupInvites)، setMembership (العملية المركزية: عضوية واحدة نشطة لكل طالب، joinedAt يُضبط عند دخول حلقة جديدة ويُحفظ عند إعادة الكتابة لنفس الحلقة، تحدّث مؤشرات المستخدم وعدّادات الحلقتين وحالة الطلب في transaction واحدة، مع فحص السعة وصلاحية الفاعل)، submitRequest، listRequests، changeTeacherRole (يمنع إزالة الدور إن كان يملك حلقات)، teacherStudents (بحث/فلترة/ترتيب؛ status مشتق بـ studentActivityStatus وlastRecitationDate = lastQuranActivityDate، لا يُخزَّنان).
- **لماذا:** يضمن الاتساق: لا يمكن أن يكون الطالب في حلقتين، ولا أن يختلف العدّاد عن الواقع بعد نقل.
- **متى:** عند الانضمام/المغادرة/النقل/القبول/إنشاء حلقة/تعيين معلم.
- **إن تعطّل:** كل عمليات الحلقات في routes/groups.js.
- **انتبه:** memorizedPages وtotalJuz وmemoryScore تُرجع null دائمًا عمدًا ('unavailable_no_page_approval_workflow') — أي واجهة تعرضها ستُظهر فراغًا أو 0. | في sort: الخيار 'memorization' يرتّب بالاسم فعليًا. | consistencyRate وthisWeekSessions لا يكتبهما أي كود — يرجعان null دائمًا.
- **يستخدم:** auth.js, teacherScope.js, accessControl.js, quranActivityStreak.js
- **يستخدمه:** groups.js

- **يفعل أيضًا:** changeAdminRole(actorUid, uid, enabled) — ترقية/إلغاء مشرف في معاملة؛ يرفض (409) إلغاء الإدارة عن النفس أو عن آخر مشرف (BUG-007).
### `server/firestoreRecitation.js`
- **يفعل:** preparePracticeRequest: يتحقق من sessionId والحدود، يأخذ النص المرجعي من quranReference (لا من العميل) ويحسب fingerprint. findPracticeAttempt/savePracticeAttempt: حفظ المحاولة مرة واحدة لكل sessionId (نفس المعرف بمدخل مختلف = 409)، مع تحديث recitation_stats/summary وpage_progress/{page} والـ streak. confirmPracticeAttempt، submitPracticeForReview (يرسلها لمعلم الحلقة الحالي)، reviewPracticeSession (قبول/رفض من المعلم)، readPracticeHistory/Stats/PageStats، practicePerformanceReport للمشرف.
- **لماذا:** التسميع 'تدريب' وليس اعتمادًا: rewardedXp=0 دائمًا وحالة الآيات تُستبدل بـ 'practice'. التكرار الآمن (idempotency) يمنع احتساب نفس المحاولة مرتين عند إعادة الإرسال.
- **متى:** بعد كل تسميع محفوظ (autoSave)، وعند فتح سجل/إحصاءات الصفحة، وعند إرسال/مراجعة جلسة.
- **إن تعطّل:** حفظ التسميع وتاريخه ومراجعة المعلم وتقرير الأداء.
- **انتبه:** readPracticeHistory يقرأ كل الجلسات ثم يفلتر في الذاكرة (تعليق المؤلف: يجب إضافة ترقيم/فهارس قبل الإنتاج الواسع). | readPracticePageStats يحسب من السجل ثم يستبدل بالقيم المخزنة في page_progress إن وُجدت. | page_progress يُكتب بـ merge ويحفظ lastAccuracy وlastSessionId، وlastFullPageAccuracy/lastFullPageAt لمحاولات الصفحة الكاملة فقط؛ reviewPracticeSession يكتب teacherReview {decision, reviewedAt, sessionId, accuracy} على صفحة الجلسة — خريطة القرآن تقرأ هذه الحقول لحظيًا. الوثائق القديمة بلا هذه الحقول لا تلوّن الخريطة حتى التسميع التالي.
- **يستخدم:** teacherScope.js, auth.js, accessControl.js, recitationStats.js, quranReference.js, quranActivityStreak.js
- **يستخدمه:** server/index.js, groups.js

- **انتبه (BUG-006):** submitPracticeForReview يكتب داخل نفس المعاملة إشعارًا للمعلمة users/{teacherId}/notifications/review_request_{uid}_{sessionId} (type review_request) ثم sendPush بعد نجاحها؛ إعادة الإرسال لنفس المعلمة لا تكرر الإشعار.
### `server/fortressPlanPersistence.js`
- **يفعل:** profilePreferences (يقبل JSON نصي قديم)، confirmedProfile (ينظف الملف ويصفّر حقول الحفظ)، persistProfilePatch (دمج التفضيلات لا استبدالها)، persistFortressPlan: يحفظ الخطة في five_fortresses_plans/current ويُسقط حالة الإنجاز اليومية في users.preferences.fortressesToday بمفاتيح 1..5، ويصفّر الإنجاز إذا تغيّر اليوم بتوقيت عمّان.
- **لماذا:** الخطة وحالة اللوحة يجب أن تُحفظا معًا وإلا تختلف اللوحة عن الخطة. تعليق المؤلف: هذه قائمة شخصية — لا اعتماد معلم ولا XP.
- **متى:** عند حفظ الخطة أو تعليم حصن كمنجز، وعند تحديث الملف الشخصي (PUT /api/user/:uid).
- **إن تعطّل:** خطة الحصون وتحديث الملف الشخصي من المعالج.
- **يستخدم:** auth.js, privateUserData.js, quranActivityStreak.js
- **يستخدمه:** server/index.js

### `server/quranActivityStreak.js`
- **يفعل:** ammanDateKey (YYYY-MM-DD بتوقيت Asia/Amman)، nextQuranActivityStreak (+1 إن كان النشاط السابق أمس، يبقى إن كان اليوم، وإلا يعود 1)، activityNow (يسمح بتثبيت الوقت في الاختبارات عبر MA7FATH_TEST_NOW). daysSinceQuranActivity وstudentActivityStatus: حالة الطالب لفلاتر المعلمة — منقطعة (لا نشاط أو 7 أيام فأكثر، نفس حد قائمة المشرف في routes/groups.js)، بحاجة لمتابعة (3–6 أيام)، متميزة (خلال يومين وstreak ≥ 3)، وإلا نشطة.
- **لماذا:** اليوم يُحسب بتوقيت عمّان لا UTC حتى لا ينكسر الـ streak بعد منتصف الليل UTC (الثالثة فجرًا بتوقيت عمّان).
- **متى:** عند حفظ كل محاولة تسميع، وفي إحصاءات المشرف والتحليلات وخطة الحصون.
- **إن تعطّل:** الـ streak يُحسب خطأ أو يُصفّر.
- **يستخدمه:** firestoreRecitation.js, fortressPlanPersistence.js, groups.js, firestoreGroups.js

### `server/quranReference.js`
- **يفعل:** يحمّل server/data/quran-uthmani.json (1.7MB) ويتحقق أنه 114 سورة و6236 آية وإلا يرمي عند الإقلاع. quranPageReference(page)، quranSurahReference(n)، trustedQuranReference: يبني النص المتوقع للمقارنة من رقم السورة/الآية/الصفحة ويتحقق من تطابقها.
- **لماذا:** تعليق في index.js: العرض والتسميع يستخدمان نفس النص العثماني الثابت — النص المرجعي لا يُقبل من العميل أبدًا حتى لا يُزوَّر.
- **متى:** عند الإقلاع (تحميل)، وعند عرض صفحة/سورة، وعند كل فحص تسميع.
- **إن تعطّل:** الخادم لا يقلع أصلًا إن كان الملف ناقصًا؛ لا عرض للآيات ولا تسميع.
- **يستخدمه:** firestoreRecitation.js, server/index.js

### `server/accountDeletion.js`
- **يفعل:** deleteAccountData(db, uid): يحذف منشورات المستخدم في المجتمع (recursiveDelete)، تعليقاته وإعجاباته على منشورات الآخرين (مع إنقاص العدادات)، يعطّل حلقاته كمعلمة (active=false)، يحذف memberships/{uid} وenrollmentRequests/{uid} وreminderSchedules/{uid} وتوكنات pushTokens الخاصة به وusers/{uid} بكل مجموعاته الفرعية، صور avatars/{uid}/ من Storage، ثم حساب Auth.
- **لماذا:** قواعد Firestore تمنع المستخدم من حذف مستنده، وحذف Auth وحده كان يترك البيانات الشخصية؛ متاجر التطبيقات تشترط حذف البيانات فعليًا.
- **متى:** DELETE /api/user/me.
- **إن تعطّل:** حذف الحساب يفشل برسالة ولا يُحذف حساب الدخول (البيانات أولًا ثم Auth، فيمكن إعادة المحاولة).
- **انتبه:** التعليقات والإعجابات تُمسح بالمرور على كل community_posts (بدون فهرس collectionGroup) — إن كبر المجتمع كثيرًا استبدله باستعلام collectionGroup مع فهرس. | طلاب حلقات المعلمة المحذوفة يبقون بعضوية لحلقة معطلة حتى يعيد المشرف توزيعهم. | firebase-admin/storage يُحمَّل داخل الدالة (اعتماده @google-cloud/storage اختياري)، وفي اختبارات المحاكي لا يُلمس Storage إلا مع FIREBASE_STORAGE_EMULATOR_HOST. | اختبار: tests/account-deletion.test.js.
- **يستخدم:** firebase-admin (auth, storage), firebase-applet-config.json
- **يستخدمه:** server/index.js

### `server/recitationEngine.js`
- **يفعل:** تنظيف وتطبيع النص القرآني (إزالة التشكيل، توحيد الألف، ٱ، ألف خنجرية، الحروف المقطعة المنطوقة 'ألف لام ميم'←'الم'). compareRecitation وcomparePageRecitation: محاذاة كلمات بخوارزمية LCS ثم تصنيف كل كلمة (صحيح، لحن جلي ون/ين وان/ين، ال التعريف، الضمائر، حروف العطف، تشكيل، ناقصة، زائدة) ودقة = (الكلمات − العقوبات)/الكلمات. analyzeRecitation للصوت: (1) Gemini يستمع ويقيّم مباشرة، (2) وإلا Gemini يفرّغ، (3) وإلا ffmpeg→WAV ثم HuggingFace Whisper (tarteel-ai أولًا)، ثم المقارنة.
- **لماذا:** قلب ميزة التسميع: كشف اللحن الجلي (المؤمنون/المؤمنين) لا مجرد تطابق نصي. البسملة لا تُحتسب ناقصة إن لم يقرأها. العقوبات: كلمة خاطئة/ناقصة/لحن = 1، تشكيل = 0.4، زيادة = 0.3.
- **متى:** عند كل طلب /api/ai/recitation-check (صوت أو نص).
- **إن تعطّل:** التسميع كله.
- **انتبه:** في المسار الأول (Gemini مباشر) الدرجة المعروضة من الخوارزمية نفسها التي تلوّن الكلمات؛ تقدير النموذج في modelAccuracy للمرجع فقط. | البسملة تُتجاوز إن لم تُقرأ إلا في الفاتحة (هي الآية 1) — compareRecitation وcomparePageRecitation. | قوائم النماذج GEMINI_MODELS وWHISPER_MODELS مصدر واحد يستخدمه index.js أيضًا. | اختبارات: tests/recitation-engine.test.js (npm run test:engine). | عتبات التقييم (95/85/70) مكررة 3 مرات: getRatingColor وcompareRecitation وcomparePageRecitation. | compareRecitation وcomparePageRecitation يمرّران النصين على canonicalizeMarks (NFC ثم الشدة قبل الحركة كما في المرجع) — بدونه كان النص الصحيح المكتوب بترتيب يونيكود القياسي يأخذ 81–89%؛ NFC وحده يكسر مطابقة المقطّعات. | analyzeRecitation يرمي خطأ code=TRANSCRIPTION_UNAVAILABLE (status 503) عندما لا ينجح أي نموذج تفريغ. | convertTo16kHzWav يحتاج ffmpeg؛ إن غاب يرفض الـ Promise (معالجات error على العملية وstdin) ويُرسل الصوت الخام — قبل 2026-11-15 كان غيابه يُسقط الخادم كله. | مهلة HuggingFace 6 ثوانٍ لكل نموذج.
- **يستخدمه:** server/index.js

### `server/recitationStats.js`
- **يفعل:** calculatePageRecitationStats: من قائمة جلسات، يحسب لمستخدم وصفحة: عدد المحاولات، المتوسط، الأفضل، آخر وقت، آخر 10.
- **لماذا:** منطق إحصاءات الصفحة يستخدمه firestoreRecitation (واختبارات الأمان).
- **متى:** عند قراءة إحصاءات صفحة.
- **إن تعطّل:** إحصاءات الصفحة.
- **انتبه:** lastRecitedAt = أول عنصر؛ يفترض أن القائمة مرتبة تنازليًا مسبقًا.
- **يستخدمه:** firestoreRecitation.js

## طبقة: نظام الفحص (QA) — `qa/`
منفصل عن كود التطبيق ولا يستورد منه شيئًا. التفاصيل في `qa/README.md` والتصميم في `qa/ARCHITECTURE.md` (البيانات ملفات JSON في المستودع، واللوحة صفحة منفصلة).

### `qa/registry/features.json`
- **يفعل:** سجل الميزات (36 ميزة): المعرف، الأدوار، الأولوية، المسارات وتبويبات Dashboard، الملفات، نقاط API، السيناريوهات، روابط الاختبارات (ملف + جزء من اسم الاختبار)، والمشاكل المفتوحة.
- **انتبه:** openBugs = معرّفات من `qa/bugs/bugs.json` فقط. لا يخزّن الصحة ولا تاريخ آخر تشغيل — تُحسب من `qa/results/`. أي ميزة أو ملف أو نقطة API جديدة تُضاف هنا، و`check-registry` يفشل إن ذُكر شيء غير موجود في الكود.

### `qa/bugs/bugs.json`
- **يفعل:** سجل المشاكل المركزي (BUG-###): الخطورة والأولوية والحالة، الميزات المتأثرة، خطوات إعادة الإنتاج، المتوقع/الفعلي، الأدلة، السبب المحتمل، الحل المقترح، والتحقق.
- **انتبه:** fingerprint يمنع التكرار؛ الحالة verified تحتاج تشغيلًا ناجحًا في verification.evidence. أي مشكلة open يجب أن تظهر في openBugs لكل ميزة تذكرها (validate يفحص الاتجاهين).

### `qa/schema/` و`qa/lib/schema.mjs` و`qa/scripts/validate.mjs`
- **يفعل:** مخططات features/bugs/run، ومدقق JSON Schema مصغّر بلا حزم، وسكربت يتحقق من كل ملفات البيانات والروابط بينها (ميزة↔مشكلة، تكرار المعرفات والبصمات). اختباراته في `qa/tests/schema.test.js`.

### `qa/scripts/check-registry.mjs`
- **يفعل:** يتحقق أن كل ملف وتبويب ومسار ونقطة API واسم اختبار في السجل موجود فعلًا (نقاط API المسجّلة في حلقة مثل `/admin/${endpoint}` تُقبل بتحذير). يكتب `qa/reports/registry-check.json`.

### `qa/scripts/run-node-tests.mjs`
- **يفعل:** يشغّل ملفات node:test واحدًا واحدًا بمخرجات TAP ويحفظ نتيجة كل اختبار في `qa/results/<وقت>-<بيئة>.json`. ما لا يبدأ لنقص حزمة = blocked، لا passed ولا failed.

### `qa/lib/tap.mjs` و`qa/scripts/run-checks.mjs` و`qa/scripts/run-playwright.mjs`
- **يفعل:** tap.mjs يحلل مخرجات node:test (TAP). run-node-tests يقبل `--command --files --runner` لتشغيل أمر واحد يغطي عدة ملفات (Emulator) ويوزّع الاختبارات على الملفات حسب عنوانها. run-checks: `vite build` + فحص الحزمة من متغيرات VITE_ السرية ومفاتيح API غير مفتاح Firebase العام + `npm audit --omit=dev` (يسمّي الحزم). run-playwright: يشغّل Playwright بمخرجات JSON ويسجّل كل اختبار لكل مشروع (سطح مكتب/جوال) مع مرفقات الفشل.
- **انتبه:** عند الفشل تطبع السكربتات التفاصيل في سجل GitHub. اختبارات Playwright في الـ workflow تعمل على خادم محلي (BASE_URL=http://localhost:3000) لا على الموقع المنشور.

### `qa/scripts/health.mjs`
- **يفعل:** يجمع السجل مع آخر تشغيل لكل ملف اختبار ويحسب صحة كل ميزة، والخطر (أسوأ مشكلة مفتوحة) بجانبها (passing/partial/failing/blocked/not-run/untested) → `qa/reports/health.json` و`health.md`.

### `qa/dashboard/template.html` و`qa/scripts/build-dashboard.mjs`
- **يفعل:** يبني `qa/dashboard/index.html` صفحة واحدة مستقلة (RTL، فاتح وداكن) تضمّ البيانات من registry وbugs وhealth.json وresults: العنوان من النتيجة، أرقام رئيسية، خريطة مربعات الميزات (اللون=الصحة، الإطار=الخطر)، جدول بفلاتر (دور، صحة، خطورة، نوع اختبار، بيئة، تاريخ)، تغطية الأدوار، آخر التشغيلات، طبقات الاختبار، الجوال، الوكلاء، المشاكل، وصفحة لكل ميزة عبر #f-ID.
- **انتبه:** الصفحة لا تحسب أي رقم بنفسها؛ أي رقم جديد يُحسب في health.mjs أو build-dashboard.mjs. شغّل health.mjs قبل build-dashboard. القيم تُدرج عبر esc() دائمًا.

### `.github/workflows/review-reminders.yml`
- **يفعل:** كل 30 دقيقة (ويدويًا) يستدعي POST $SITE_URL/api/cron/review-reminders بـ Authorization: Bearer CRON_SECRET. إن لم يُضبط السر يتخطى بلا فشل. SITE_URL متغير مستودع اختياري (الافتراضي al-mahfath.vercel.app).

### `.github/workflows/qa.yml`
- **يفعل:** على كل PR: npm ci ثم validate وcheck-registry وnode:test وrun-checks (بناء + أسرار + audit) وFirebase Emulator (API والقواعد) وEmulator في متصفح حقيقي وPlaywright محليًا، ثم health وbuild-dashboard. كل خطوات الاختبار continue-on-error فلا يمنع الدمج بعد. ورفع `qa/results` و`qa/reports` كـ artifact وعرض جدول الصحة في ملخص التشغيل. لا يمنع الدمج حاليًا.

## طبقة: النشر و Service Workers
_Vercel، PWA، إشعارات الخلفية_

### `api/index.js`
- **يفعل:** يعيد تصدير تطبيق Express من server/index.js.
- **لماذا:** Vercel يشغّل الخادم كدالة من مجلد api/ (انظر vercel.json).
- **متى:** عند كل طلب /api على Vercel.
- **إن تعطّل:** كل الخادم على Vercel يتوقف.
- **انتبه:** لا تخزين محلي في الخادم بعد حذف db.json وsafar_data.json؛ كل البيانات في Firestore. | ffmpeg غير موجود على Vercel افتراضيًا — تحويل الصوت لـ Whisper يُتجاوز بأمان.
- **يستخدم:** server/index.js

### `public/firebase-messaging-sw.js`
- **يفعل:** يحمّل Firebase compat 10.8.0 من gstatic، يهيئ إعدادات المشروع (مكتوبة داخله)، ويعرض الرسائل الواردة في الخلفية كإشعار مع النقر لفتح /dashboard.
- **لماذا:** المسار الافتراضي الذي يبحث عنه Firebase Messaging لإشعارات الخلفية.
- **متى:** فقط إن سجّله Firebase تلقائيًا (عندما لا يُمرَّر serviceWorkerRegistration).
- **إن تعطّل:** لا شيء غالبًا.
- **انتبه:** على الأرجح لا يُستخدم: requestFcmToken تمرّر تسجيل sw.js صراحة. | إصدار Firebase هنا (10.8) مختلف عن الحزمة في package.json (12.x).

### `public/sw.js`
- **يفعل:** يُسجَّل من index.html. عند التثبيت يخزّن الصفحة الرئيسية والأيقونات؛ يحذف الكاش القديم عند التفعيل؛ لكل طلب GET غير /api وغير /__/ (صفحات دخول Firebase لا تُخزَّن): الشبكة أولًا ثم الكاش (والتنقل يرجع index.html دون اتصال). يستقبل push (حمولة FCM من server/pushNotifications.js: notification + data.url/data.tag) ويعرض إشعارًا عربيًا بزري 'فتح المصحف' و'لاحقًا'، والنقر يركّز نافذة مفتوحة أو يفتح /dashboard.
- **لماذا:** تثبيت التطبيق كـ PWA وعمله الأساسي دون اتصال، واستقبال إشعارات الخلفية.
- **متى:** عند أول زيارة (تسجيل) ثم مع كل طلب.
- **إن تعطّل:** لا تثبيت PWA ولا عمل دون اتصال.
- **انتبه:** اسم الكاش 'almahfath-cache-v2' (رُفع مع استثناء /__/) — لا يتغير مع النشر، لكن استراتيجية الشبكة أولًا تقلل خطر الملفات القديمة. | هذا هو الـ SW الذي تستخدمه requestFcmToken (navigator.serviceWorker.ready)، لا firebase-messaging-sw.js.
