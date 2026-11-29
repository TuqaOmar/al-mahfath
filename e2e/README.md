# اختبارات Playwright وإمكانية الوصول

## التشغيل لأول مرة
```bash
npm install
npx playwright install chromium
```

## الاختبارات العامة (بدون تسجيل دخول)
```bash
npm run test:e2e
```
تفحص الموقع المنشور افتراضيًا. لفحص نسخة محلية: `BASE_URL=http://localhost:3000 npm run test:e2e`

## اختبارات التطبيق (بعد تسجيل الدخول)
تحتاج حساب اختبار مخصص (ليس حساب طالبة حقيقية):
```bash
TEST_USER_EMAIL=test@example.com TEST_USER_PASSWORD=... npm run test:e2e
```

## إمكانية الوصول فقط
```bash
npm run test:a11y
```

## ملاحظة
بعض الاختبارات **حمراء عمدًا** (عليها تعليق `QA 2026-11-29 F#`): كل واحد منها يمثل مشكلة حقيقية من فحص 29 نوفمبر، ويصير أخضر لما تنصلح المشكلة، فيحميها من الرجوع.
