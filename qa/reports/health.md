# Ma7fath QA — feature health

Generated 2026-12-08T18:55:20.291Z from 4 run(s). Only executed tests count; nothing is estimated.

Features: 36 · 🟡 partial 8 · ⚫ untested 8 · 🟢 passing 5 · ⚪ not-run 15
Executed tests: 47 passed, 0 failed, 0 blocked · Open bugs: critical 1, high 3, medium 3, low 1

| ID | Feature | Priority | Health | Risk (worst open bug) | Passed | Failed | Blocked | Not run | Last executed | Open bugs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AUTH-01 | إنشاء حساب والدخول بالبريد / Email sign-up and sign-in | critical | 🟡 partial | none | 1 | 0 | 0 | 1 | 2026-12-08 | — |
| AUTH-02 | الدخول بحساب جوجل / Google sign-in (desktop, mobile browser, installed PWA) | critical | ⚫ untested | high | 0 | 0 | 0 | 0 | — | BUG-004 |
| AUTH-03 | معالج البداية / Onboarding wizard | high | ⚫ untested | none | 0 | 0 | 0 | 0 | — | — |
| AUTH-04 | الأدوار والتبديل بينها / Roles and role switching | critical | 🟡 partial | none | 2 | 0 | 0 | 1 | 2026-12-08 | — |
| AUTH-05 | حذف الحساب / Account deletion | high | 🟢 passing | none | 2 | 0 | 0 | 0 | 2026-12-08 | — |
| QURAN-01 | المصحف التفاعلي / Interactive Mushaf (604 pages) | critical | 🟡 partial | none | 1 | 0 | 0 | 1 | 2026-12-08 | — |
| QURAN-02 | سلامة نص المصحف / Quran text integrity | critical | 🟡 partial | none | 1 | 0 | 0 | 1 | 2026-12-08 | — |
| REC-01 | محرك تصحيح التسميع / Recitation grading engine | critical | 🟢 passing | none | 18 | 0 | 0 | 0 | 2026-12-08 | — |
| REC-02 | التسميع الصوتي / Voice recitation with Gemini / Whisper and fallback | critical | 🟢 passing | critical | 2 | 0 | 0 | 0 | 2026-12-08 | BUG-001 |
| REC-03 | حفظ جلسات التسميع وسجلها / Practice sessions, history and stats | high | 🟡 partial | none | 1 | 0 | 0 | 2 | 2026-12-08 | — |
| REC-04 | إرسال الجلسة للمعلمة ومراجعتها / Send session to teacher and teacher review | high | ⚪ not-run | medium | 0 | 0 | 0 | 1 | — | BUG-006 |
| MAP-01 | خريطة القرآن / Quran memorization map | high | 🟢 passing | none | 4 | 0 | 0 | 0 | 2026-12-08 | — |
| PLAN-01 | الحصون الخمسة / Five Fortresses plan | medium | ⚪ not-run | none | 0 | 0 | 0 | 1 | — | — |
| PLAN-02 | خطتي / My plan and daily goal | medium | ⚪ not-run | none | 0 | 0 | 0 | 1 | — | — |
| STUDY-01 | الخرائط الذهنية / Mind maps | low | ⚫ untested | none | 0 | 0 | 0 | 0 | — | — |
| STUDY-02 | المتشابهات / Similar verses (mutashabihat) | low | ⚫ untested | none | 0 | 0 | 0 | 0 | — | — |
| STUDY-03 | تحديد نمط التعلم / Learning style profiler and quiz | low | ⚪ not-run | none | 0 | 0 | 0 | 1 | — | — |
| AI-01 | المساعد الذكي / AI assistant chat | medium | 🟡 partial | critical | 1 | 0 | 0 | 2 | 2026-12-08 | BUG-001 |
| PROG-01 | الإنجازات والأوسمة والأيام المتتالية / Achievements, badges and streak | medium | 🟡 partial | none | 2 | 0 | 0 | 1 | 2026-12-08 | — |
| PROG-02 | إحصاءات الطالبة / Student analytics | medium | ⚪ not-run | none | 0 | 0 | 0 | 1 | — | — |
| COMM-01 | المجتمع / Community posts, comments, likes and leaderboard | medium | ⚪ not-run | none | 0 | 0 | 0 | 1 | — | — |
| NOTIF-01 | الإشعارات / Notifications (in-app and push) | medium | ⚪ not-run | medium | 0 | 0 | 0 | 1 | — | BUG-005, BUG-006 |
| PROF-01 | الملف الشخصي والصورة / Profile and photo | medium | ⚪ not-run | none | 0 | 0 | 0 | 1 | — | — |
| GRP-01 | الحلقات ورموز الدعوة / Groups and invitation codes | high | ⚪ not-run | none | 0 | 0 | 0 | 3 | — | — |
| TCH-01 | لوحة المعلمة وطالباتها / Teacher dashboard and students list | high | 🟡 partial | none | 1 | 0 | 0 | 2 | 2026-12-08 | — |
| ADM-01 | لوحة المشرفة والمستخدمون / Admin dashboard, users and roles | high | ⚪ not-run | medium | 0 | 0 | 0 | 2 | — | BUG-007, BUG-008 |
| ADM-02 | إنشاء الحلقات وتوزيع الطالبات / Group creation and student distribution | high | ⚪ not-run | none | 0 | 0 | 0 | 1 | — | — |
| ADM-03 | تقرير أداء الحفظ / Memorization performance report | medium | ⚪ not-run | none | 0 | 0 | 0 | 1 | — | — |
| ADM-04 | إعدادات التجربة والأوسمة / Experience settings and badges | low | ⚪ not-run | none | 0 | 0 | 0 | 2 | — | — |
| ADM-05 | مختبر المخارج والصفات / Tajweed lab (makharij & sifat) | low | ⚫ untested | none | 0 | 0 | 0 | 0 | — | — |
| PUB-01 | الصفحة العامة والتنقل / Landing page and routing | medium | ⚪ not-run | none | 0 | 0 | 0 | 2 | — | — |
| X-01 | اللغتان والاتجاه / Arabic/English localization and RTL/LTR | medium | ⚫ untested | none | 0 | 0 | 0 | 0 | — | — |
| X-02 | تصميم الجوال والتنقل / Responsive mobile layout and navigation | high | ⚪ not-run | none | 0 | 0 | 0 | 1 | — | — |
| X-03 | تثبيت التطبيق والعمل دون اتصال / PWA install, offline and updates | medium | ⚫ untested | none | 0 | 0 | 0 | 0 | — | — |
| X-04 | تطبيقات الجوال الأصلية / Native apps (Capacitor Android/iOS) | medium | ⚫ untested | high | 0 | 0 | 0 | 0 | — | BUG-004, BUG-005 |
| SEC-01 | قواعد Firestore وصلاحيات الخادم / Firestore security rules and API authorization | critical | 🟢 passing | critical | 17 | 0 | 0 | 0 | 2026-12-08 | BUG-001, BUG-002, BUG-003 |
