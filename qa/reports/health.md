# Ma7fath QA — feature health

Generated 2026-12-09T04:43:20.993Z from 14 run(s). Only executed tests count; nothing is estimated.

Features: 36 · 🟢 passing 20 · ⚫ untested 8 · 🟡 partial 2 · 🔴 failing 5 · ⚪ not-run 1
Executed tests: 99 passed, 12 failed, 0 blocked · Open bugs: critical 2, high 3, medium 2

| ID | Feature | Priority | Health | Risk (worst open bug) | Passed | Failed | Blocked | Not run | Last executed | Open bugs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AUTH-01 | إنشاء حساب والدخول بالبريد / Email sign-up and sign-in | critical | 🟢 passing | none | 3 | 0 | 0 | 0 | 2026-12-09 | — |
| AUTH-02 | الدخول بحساب جوجل / Google sign-in (desktop, mobile browser, installed PWA) | critical | ⚫ untested | critical | 0 | 0 | 0 | 0 | — | BUG-004, BUG-010 |
| AUTH-03 | معالج البداية / Onboarding wizard | high | ⚫ untested | none | 0 | 0 | 0 | 0 | — | — |
| AUTH-04 | الأدوار والتبديل بينها / Roles and role switching | critical | 🟢 passing | none | 3 | 0 | 0 | 0 | 2026-12-09 | — |
| AUTH-05 | حذف الحساب / Account deletion | high | 🟢 passing | none | 2 | 0 | 0 | 0 | 2026-12-09 | — |
| QURAN-01 | المصحف التفاعلي / Interactive Mushaf (604 pages) | critical | 🟡 partial | none | 1 | 0 | 0 | 1 | 2026-12-09 | — |
| QURAN-02 | سلامة نص المصحف / Quran text integrity | critical | 🟢 passing | none | 2 | 0 | 0 | 0 | 2026-12-09 | — |
| REC-01 | محرك تصحيح التسميع / Recitation grading engine | critical | 🟢 passing | none | 18 | 0 | 0 | 0 | 2026-12-09 | — |
| REC-02 | التسميع الصوتي / Voice recitation with Gemini / Whisper and fallback | critical | 🟢 passing | critical | 2 | 0 | 0 | 0 | 2026-12-09 | BUG-001 |
| REC-03 | حفظ جلسات التسميع وسجلها / Practice sessions, history and stats | high | 🟢 passing | medium | 3 | 0 | 0 | 0 | 2026-12-09 | BUG-011 |
| REC-04 | إرسال الجلسة للمعلمة ومراجعتها / Send session to teacher and teacher review | high | 🟢 passing | none | 1 | 0 | 0 | 0 | 2026-12-09 | — |
| MAP-01 | خريطة القرآن / Quran memorization map | high | 🟢 passing | none | 4 | 0 | 0 | 0 | 2026-12-09 | — |
| PLAN-01 | الحصون الخمسة / Five Fortresses plan | medium | 🟢 passing | none | 1 | 0 | 0 | 0 | 2026-12-09 | — |
| PLAN-02 | خطتي / My plan and daily goal | medium | 🔴 failing | medium | 0 | 1 | 0 | 0 | 2026-12-09 | BUG-011 |
| STUDY-01 | الخرائط الذهنية / Mind maps | low | ⚫ untested | none | 0 | 0 | 0 | 0 | — | — |
| STUDY-02 | المتشابهات / Similar verses (mutashabihat) | low | ⚫ untested | none | 0 | 0 | 0 | 0 | — | — |
| STUDY-03 | تحديد نمط التعلم / Learning style profiler and quiz | low | 🔴 failing | medium | 0 | 1 | 0 | 0 | 2026-12-09 | BUG-011 |
| AI-01 | المساعد الذكي / AI assistant chat | medium | 🟢 passing | critical | 4 | 0 | 0 | 0 | 2026-12-09 | BUG-001 |
| PROG-01 | الإنجازات والأوسمة والأيام المتتالية / Achievements, badges and streak | medium | 🟢 passing | none | 3 | 0 | 0 | 0 | 2026-12-09 | — |
| PROG-02 | إحصاءات الطالبة / Student analytics | medium | 🟢 passing | medium | 1 | 0 | 0 | 0 | 2026-12-09 | BUG-011 |
| COMM-01 | المجتمع / Community posts, comments, likes and leaderboard | medium | 🟢 passing | none | 1 | 0 | 0 | 0 | 2026-12-09 | — |
| NOTIF-01 | الإشعارات / Notifications (in-app and push) | medium | 🔴 failing | critical | 0 | 1 | 0 | 0 | 2026-12-09 | BUG-005, BUG-010, BUG-011 |
| PROF-01 | الملف الشخصي والصورة / Profile and photo | medium | ⚪ not-run | none | 0 | 0 | 0 | 1 | — | — |
| GRP-01 | الحلقات ورموز الدعوة / Groups and invitation codes | high | 🟢 passing | medium | 3 | 0 | 0 | 0 | 2026-12-09 | BUG-011 |
| TCH-01 | لوحة المعلمة وطالباتها / Teacher dashboard and students list | high | 🟡 partial | medium | 2 | 0 | 0 | 1 | 2026-12-09 | BUG-011 |
| ADM-01 | لوحة المشرفة والمستخدمون / Admin dashboard, users and roles | high | 🟢 passing | medium | 3 | 0 | 0 | 0 | 2026-12-09 | BUG-011 |
| ADM-02 | إنشاء الحلقات وتوزيع الطالبات / Group creation and student distribution | high | 🟢 passing | none | 1 | 0 | 0 | 0 | 2026-12-09 | — |
| ADM-03 | تقرير أداء الحفظ / Memorization performance report | medium | 🟢 passing | none | 1 | 0 | 0 | 0 | 2026-12-09 | — |
| ADM-04 | إعدادات التجربة والأوسمة / Experience settings and badges | low | 🔴 failing | medium | 1 | 1 | 0 | 0 | 2026-12-09 | BUG-011 |
| ADM-05 | مختبر المخارج والصفات / Tajweed lab (makharij & sifat) | low | ⚫ untested | none | 0 | 0 | 0 | 0 | — | — |
| PUB-01 | الصفحة العامة والتنقل / Landing page and routing | medium | 🟢 passing | none | 10 | 0 | 0 | 0 | 2026-12-09 | — |
| X-01 | اللغتان والاتجاه / Arabic/English localization and RTL/LTR | medium | ⚫ untested | none | 0 | 0 | 0 | 0 | — | — |
| X-02 | تصميم الجوال والتنقل / Responsive mobile layout and navigation | high | 🟢 passing | medium | 1 | 0 | 0 | 0 | 2026-12-09 | BUG-011 |
| X-03 | تثبيت التطبيق والعمل دون اتصال / PWA install, offline and updates | medium | ⚫ untested | none | 0 | 0 | 0 | 0 | — | — |
| X-04 | تطبيقات الجوال الأصلية / Native apps (Capacitor Android/iOS) | medium | ⚫ untested | critical | 0 | 0 | 0 | 0 | — | BUG-004, BUG-005, BUG-010 |
| SEC-01 | قواعد Firestore وصلاحيات الخادم / Firestore security rules and API authorization | critical | 🔴 failing | critical | 25 | 1 | 0 | 0 | 2026-12-09 | BUG-001, BUG-003, BUG-009 |
