import { DEFAULT_DAILY_TARGET, DEFAULT_OLD_REVIEW_TARGET } from '../lib/planDefaults';
import { declaredPages, nextDeclaredPage } from '../lib/memorization';
import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, 
  ShieldCheck,
  CheckCircle2, 
  Play, 
  Sparkles, 
  BookOpen, 
  Layers, 
  Clock, 
  Repeat, 
  Calendar, 
  Award, 
  HelpCircle, 
  ChevronDown, 
  ChevronUp, 
  Volume2, 
  Sun, 
  Moon, 
  Compass, 
  Flame, 
  RotateCcw,
  Sliders,
  Check,
  Zap,
  ArrowRight,
  Heart
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage, tx } from '../context/LanguageContext';
import { fetchWithAuth } from '../lib/api';
import { auth } from '../lib/firebase';
import { SimplifiedFortressPlan } from './SimplifiedFortressPlan';
import { FiveFortressesVisualMap } from './FiveFortressesVisualMap';
import { getFortressPlanFromFirestore, saveFortressPlanToFirestore, currentFortressCompletion, numericFortressCompletion } from '../lib/fortressService';
import { getSurahNameForPage, getJuzForPage } from '../utils/quranData';

// onSelectPageForRecitation(page): open the interactive mushaf (daily-session) on that page.
export const FiveFortressesPlan = ({ setActiveTab, onSelectPageForRecitation }) => {
  const { user, applyConfirmedUser } = useAuth();
  const { isRTL, lang } = useLanguage();
  const openQuranPage = (page) => {
    if (onSelectPageForRecitation) onSelectPageForRecitation(Number(page) || nextDeclaredPage(user));
    else if (setActiveTab) setActiveTab('daily-session');
  };

  const [activeSubTab, setActiveSubTab] = useState('visual-map'); // 'visual-map' | 'simplified-plan' | 'daily-plan' | 'methodology' | 'repetition-studio' | 'plan-customizer'
  const [expandedFortress, setExpandedFortress] = useState(null);

  // User state
  const [confirmedPlan, setConfirmedPlan] = useState(null);
  const [planStatus, setPlanStatus] = useState('loading');
  const [actionError, setActionError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const actionInFlight = useRef(false);
  const fortressesToday = numericFortressCompletion(currentFortressCompletion(confirmedPlan));
  const userPage = nextDeclaredPage(user);
  const currentSurah = getSurahNameForPage(userPage);
  const currentJuz = getJuzForPage(userPage);

  // AI Plan Generator State
  const [aiPlanLoading, setAiPlanLoading] = useState(false);
  const [aiPlanResult, setAiPlanResult] = useState(null);
  const [aiPlanDraft, setAiPlanDraft] = useState(false);

  // Customizer preferences
  const [customDailyTarget, setCustomDailyTarget] = useState(user?.preferences?.dailyTarget || DEFAULT_DAILY_TARGET);
  const [customReadingWird, setCustomReadingWird] = useState(user?.preferences?.readingWirdTarget || 'جزء كامل يومياً (20 صفحة)');
  const [customNearReview, setCustomNearReview] = useState(user?.preferences?.nearReviewTarget || 'آخر 20 صفحة تم حفظها');
  const [customOldReview, setCustomOldReview] = useState(user?.preferences?.oldReviewDailyTarget || DEFAULT_OLD_REVIEW_TARGET);
  const [customRestDay, setCustomRestDay] = useState(user?.preferences?.restDay || 'يوم الجمعة (مراجعة وتثبيت + سورة الكهف)');
  const [isPlanSaved, setIsPlanSaved] = useState(false);
  const [isCustomSaving, setIsCustomSaving] = useState(false);
  const [customDraft, setCustomDraft] = useState(false);
  useEffect(() => {
    setConfirmedPlan(null);
    setAiPlanResult(null);
    setAiPlanDraft(false);
    setActionError('');
    setIsPlanSaved(false);
    setCustomDraft(false);
  }, [user?.uid]);

  useEffect(() => {
    let active = true;
    setPlanStatus('loading');
    getFortressPlanFromFirestore(user?.uid, currentJuz, userPage).then(plan => {
      if (!active) return;
      setConfirmedPlan(plan);
      setPlanStatus(plan.persistenceStatus === 'draft' ? 'draft' : 'confirmed');
      setActionError('');
      if (!aiPlanDraft) setAiPlanResult(plan.aiPlanText || null);
    }).catch(error => {
      if (active) { setActionError(error.message); setPlanStatus('failed'); }
    });
    return () => { active = false; };
  }, [user?.uid, activeSubTab, loadAttempt]);

  // Repetition Studio State
  const [repMode, setRepMode] = useState('verse'); // 'verse' (20x), 'passage' (20x), 'page' (40x), 'near-prep' (15x)
  const [targetReps, setTargetReps] = useState(20);
  const [currentReps, setCurrentReps] = useState(0);
  const [repActiveTimer, setRepActiveTimer] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);

  // Handle AI Plan Generation
  const handleGenerateAiPlan = async () => {
    setAiPlanLoading(true);
    setActionError('');
    try {
      const userContext = {
        name: user?.name || 'حافظ القرآن',
        currentPage: userPage,
        currentSurah,
        currentJuz,
        declaredPagesCount: declaredPages(user).length,
        fortressesToday,
        dailyTarget: customDailyTarget
      };
      const prompt = `أرجو إعداد خطة يومية دقيقة ومحكمة بنظام الحصون الخمسة (طريقة د. سعيد أبو العلا حمزة) بناءً على موقعي الحالي: الصفحة ${userPage} من سورة ${currentSurah} (الجزء ${currentJuz}). فصّل لي ورد الختمة والاستماع بالحدر، والتحضير الثلاثي (الأسبوعي والليلي والقريب)، وخطوات الحفظ الجديد مع التكرار، ومراجعة القريب لآخر 20 صفحة، ومراجعة البعيد والصلاة به.`;

      const res = await fetchWithAuth('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: prompt, userContext })
      });
      const data = await res.json();
      if (auth.currentUser?.uid !== user?.uid) throw new Error('Authentication changed while generating the draft');
      if (!res.ok || data.success !== true) throw new Error(data.message || tx('تعذر حفظ طلب المساعد', "Could not save the assistant request"));
      if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error(tx('لم يُرجع المساعد خطة', "The assistant did not return a plan"));
      setAiPlanResult(data.reply);
      setAiPlanDraft(true);
    } catch (e) {
      setActionError(e.message || 'تعذر توليد الخطة');
    } finally {
      setAiPlanLoading(false);
    }
  };

  const handleSaveAiPlan = async () => {
    if (actionInFlight.current || !confirmedPlan || !aiPlanResult) return;
    actionInFlight.current = true;
    setActionError('');
    setPlanStatus('saving');
    try {
      const result = await saveFortressPlanToFirestore(user.uid, { ...confirmedPlan, aiPlanText: aiPlanResult, completionStatus: currentFortressCompletion(confirmedPlan) });
      if (result.user && applyConfirmedUser(result).success !== true) throw new Error('Authentication changed while applying the saved plan');
      setConfirmedPlan(result.plan);
      setAiPlanDraft(false);
      setPlanStatus('saved');
    } catch (error) {
      setActionError(error.message);
      setPlanStatus('failed');
    } finally {
      actionInFlight.current = false;
    }
  };

  // Timer Effect
  useEffect(() => {
    let interval = null;
    if (repActiveTimer) {
      interval = setInterval(() => {
        setTimerSeconds(s => s + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [repActiveTimer]);

  const handleRepModeChange = (mode) => {
    setRepMode(mode);
    setCurrentReps(0);
    if (mode === 'verse') setTargetReps(20);
    else if (mode === 'passage') setTargetReps(20);
    else if (mode === 'page') setTargetReps(40);
    else if (mode === 'near-prep') setTargetReps(15);
  };

  const handleIncrementRep = () => setCurrentReps(count => count + 1);

  const handleResetRep = () => {
    setCurrentReps(0);
    setTimerSeconds(0);
    setRepActiveTimer(false);
  };

  const handleSaveCustomPlan = async () => {
    const updatedPreferences = {
      dailyTarget: customDailyTarget,
      readingWirdTarget: customReadingWird,
      nearReviewTarget: customNearReview,
      oldReviewDailyTarget: customOldReview,
      restDay: customRestDay
    };

    if (actionInFlight.current) return;
    actionInFlight.current = true;
    setIsCustomSaving(true);
    setIsPlanSaved(false);
    setActionError('');
    try {
      const response = await fetchWithAuth(`/api/user/${encodeURIComponent(user.uid)}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferences: updatedPreferences })
      });
      const result = await response.json();
      if (!response.ok || result.success !== true || result.persisted !== true || result.user?.uid !== user.uid) throw new Error(result.message || tx('تعذر تأكيد حفظ تفضيلات الخطة', "Could not confirm the plan preferences were saved"));
      const confirmed = applyConfirmedUser(result);
      if (!confirmed.success) throw new Error(confirmed.message || tx('تعذر تحديث ملف الحساب', "Could not update the account profile"));
      setIsPlanSaved(true);
      setCustomDraft(false);
    } catch (error) {
      setActionError(error.message);
      setCustomDailyTarget(user?.preferences?.dailyTarget || DEFAULT_DAILY_TARGET);
      setCustomReadingWird(user?.preferences?.readingWirdTarget || 'جزء كامل يومياً (20 صفحة)');
      setCustomNearReview(user?.preferences?.nearReviewTarget || 'آخر 20 صفحة تم حفظها');
      setCustomOldReview(user?.preferences?.oldReviewDailyTarget || DEFAULT_OLD_REVIEW_TARGET);
      setCustomRestDay(user?.preferences?.restDay || 'يوم الجمعة (مراجعة وتثبيت + سورة الكهف)');
      setCustomDraft(false);
    } finally {
      actionInFlight.current = false;
      setIsCustomSaving(false);
    }
  };

  // All fortress controls persist to the same plan and server-side profile projection.
  const handleToggleFort = async (id) => {
    if (actionInFlight.current || !confirmedPlan || planStatus === 'loading') return;
    actionInFlight.current = true;
    setActionError('');
    setPlanStatus('saving');
    try {
      const status = { ...fortressesToday, [id]: !fortressesToday[id] };
      const result = await saveFortressPlanToFirestore(user.uid, { ...confirmedPlan, completionStatus: status });
      if (result.user && applyConfirmedUser(result).success !== true) throw new Error('Authentication changed while applying the saved plan');
      setConfirmedPlan(result.plan);
      setPlanStatus('saved');
    } catch (error) {
      setActionError(error.message);
      setPlanStatus('failed');
    } finally {
      actionInFlight.current = false;
    }
  };

  // Detailed 5-Fortresses Definition
  const detailedFortresses = [
    {
      id: 1,
      number: tx('الحصن الأول', "Fortress 1"),
      name: tx('قراءة الاستماع والتلاوة المستمرة (الورد نظراً)', "Listening and continuous recitation (reading wird)"),
      summary: tx('قراءة جزء كامل يومياً من المصحف نظراً بتأنٍ وخشوع لتثبيت الذاكرة البصرية ومواضع الآيات.', "Read a full juz daily from the mushaf, slowly and attentively, to fix the visual memory and positions of the ayahs."),
      todayTarget: tx(`قراءة الجزء ${currentJuz} (الصفحات ${(currentJuz - 1) * 20 + 1} إلى ${currentJuz * 20}) نظراً من مصحفك الخاص`, `Read juz ${currentJuz} (pages ${(currentJuz - 1) * 20 + 1} to ${currentJuz * 20}) by sight from your own mushaf`),
      timing: tx('بعد صلاة الفجر أو الصباح الباكر (15-20 دقيقة)', "After Fajr or early morning (15–20 minutes)"),
      goldenRule: tx('لا يمر عليك يوم دون قراءة جزء نظراً. المصحف الواحد لا تغيّره أبداً لترتسم أماكن الآيات في ذهنك.', "Never let a day pass without reading a juz by sight. Keep the same mushaf so the ayah positions stay printed in your mind."),
      detailedSteps: [
        tx('افتح مصحفك الورقي أو الإلكتروني المعتمد دائماً (مصحف المدينة).', "Always open the same paper or approved digital mushaf (Madinah mushaf)."),
        tx('اقرأ بصوت مسموع معتدل وبترتيل وتأنٍ دون استعجال.', "Read aloud at a moderate volume, with tarteel and without rushing."),
        tx('تأمل رؤوس الآيات ومواضع الأرباع وبدايات الصفحات.', "Notice the ayah endings, the quarter markers and the start of each page."),
        tx('إذا لم يتيسر لك قراءة جزء كامل دفعة واحدة، قسّمه على الصلوات الخمس (4 صفحات بعد كل صلاة).', "If you cannot read a full juz at once, split it over the five prayers (4 pages after each prayer).")
      ],
      color: '#3B82F6',
      badge: tx('الذاكرة البصرية', "Visual memory")
    },
    {
      id: 2,
      number: tx('الحصن الثاني', "Fortress 2"),
      name: tx('التحضير الثلاثي (الأسبوعي، الليلي، والقريب)', "Threefold preparation (weekly, nightly and immediate)"),
      summary: tx('تهيئة العقل واستيعاب الآيات وسماعها قبل الحفظ الفعلي لإزالة أي صعوبة في الألفاظ.', "Prepare the mind by understanding and listening to the ayahs before memorizing, to remove any difficulty with the words."),
      todayTarget: tx(`التحضير الليلي لصفحة الغد (${userPage + 1}) + التحضير القريب لصفحة اليوم (${userPage})`, `Nightly preparation for tomorrow's page (${userPage + 1}) + immediate preparation for today's page (${userPage})`),
      timing: tx('التحضير الأسبوعي (يوم الجمعة) - الليلي (قبل النوم) - القريب (قبل الحفظ بـ 15 دقيقة)', "Weekly (Friday) – nightly (before sleep) – immediate (15 minutes before memorizing)"),
      goldenRule: tx('التحضير يختصر 70% من وقت الحفظ! الحفظ بلا تحضير كالبناء على أرض هشة.', "Preparation saves 70% of memorization time! Memorizing without preparation is like building on weak ground."),
      detailedSteps: [
        tx('1️⃣ التحضير الأسبوعي: سماع سورة الأسبوع (سورة ', "1️⃣ Weekly preparation: listen to the surah of the week (Surah ") + currentSurah + tx(') 3-5 مرات من قارئ متقن وتدبر موضوعاتها.', ") 3–5 times from a skilled reciter and reflect on its themes."),
        tx('2️⃣ التحضير الليلي: تلاوة صفحة الغد 5 إلى 10 مرات قبل النوم مباشرة لتستقر في العقل أثناء النوم.', "2️⃣ Nightly preparation: recite tomorrow's page 5 to 10 times right before sleep so it settles in your mind overnight."),
        tx('3️⃣ التحضير القريب: تلاوة الصفحة المستهدفة 15 مرة قبل جلسة الحفظ بـ 15 دقيقة وفهم الكلمات الغريبة.', "3️⃣ Immediate preparation: recite the target page 15 times, 15 minutes before memorizing, and understand unfamiliar words.")
      ],
      color: '#8B5CF6',
      badge: tx('التهيئة الذهنية', "Mental preparation")
    },
    {
      id: 3,
      number: tx('الحصن الثالث', "Fortress 3"),
      name: tx('الحفظ الجديد (حفظ الوجه اليومي بتكرار متقن)', "New memorization (today's page with careful repetition)"),
      summary: tx('إدخال الصفحة الجديدة في الذاكرة طويلة المدى بالتكرار والتجزئة المنهجية لتكون كالفاتحة.', "Move the new page into long-term memory through methodical repetition and chunking, until it is as firm as Al-Fatiha."),
      todayTarget: tx(`حفظ الصفحة ${userPage} من سورة ${currentSurah} بالتكرار المتسلسل (20x للآية، 40x للصفحة غيباً)`, `Memorize page ${userPage} of Surah ${currentSurah} with chained repetition (20x per ayah, 40x for the page by heart)`),
      timing: tx('وقت الصفاء الذهني (بعد الفجر أو الصباح الباكر)', "Time of mental clarity (after Fajr or early morning)"),
      goldenRule: tx('التكرار يصنع القرار! لا تنتقل من آية إلى آية حتى تنطق الأولى بطلاقة دون أي تردد.', "Repetition builds retention! Do not move to the next ayah until you recite the first fluently without hesitation."),
      detailedSteps: [
        tx('الخطوة 1: فهم المعنى الإجمالي وربط الآيات بالسياق.', "Step 1: Understand the overall meaning and link the ayahs to their context."),
        tx('الخطوة 2: قسّم الصفحة إلى مقاطع (كل مقطع 2-3 آيات).', "Step 2: Split the page into segments (2–3 ayahs each)."),
        tx('الخطوة 3: كرّر الآية الأولى 20 مرة غيباً حتى تستقر على لسانك.', "Step 3: Repeat the first ayah 20 times by heart until it settles on your tongue."),
        tx('الخطوة 4: كرّر الآية الثانية 20 مرة، ثم اربط الأولى بالثانية وكرّرهما معاً 20 مرة.', "Step 4: Repeat the second ayah 20 times, then link the first and second and repeat them together 20 times."),
        tx('الخطوة 5: بعد إتمام الصفحة كاملة، اسردها غيباً من 20 إلى 40 مرة متتالية.', "Step 5: After finishing the whole page, recite it by heart 20 to 40 times in a row.")
      ],
      color: '#46A08E',
      badge: tx('الحفظ الراسخ', "Firm memorization"),
      interactiveAction: true
    },
    {
      id: 4,
      number: tx('الحصن الرابع', "Fortress 4"),
      name: tx('المراجعة القريبة (حفظ آخر 30 يوماً / آخر 20 صفحة)', "Near revision (last 30 days / last 20 pages)"),
      summary: tx('تثبيت ومراجعة الصفحات المحفوظة حديثاً يومياً لمنع تفلتها قبل استقرارها في الذاكرة الدائمة.', "Review recently memorized pages daily so they do not slip before they settle in long-term memory."),
      todayTarget: tx(`مراجعة الصفحات من ${Math.max(1, userPage - 20)} إلى ${Math.max(1, userPage - 1)} غيباً`, `Review pages ${Math.max(1, userPage - 20)} to ${Math.max(1, userPage - 1)} by heart`),
      timing: tx('في المساء أو بين المغرب والعشاء (20 دقيقة)', "In the evening or between Maghrib and Isha (20 minutes)"),
      goldenRule: tx('المحفوظ الجديد كالنبتة الغضة يحتاج رعاية وسقياً يومياً لمدة شهر حتى يشتد عوده.', "New memorization is like a young plant: it needs daily care for a month until it grows strong."),
      detailedSteps: [
        tx('راجع يومياً آخر 20 صفحة تم حفظها (أو ما تم حفظه خلال آخر 30 يوماً).', "Review the last 20 memorized pages every day (or what you memorized in the last 30 days)."),
        tx('تُقرأ المراجعة القريبة غيباً وسرداً متصلاً.', "Near revision is recited by heart, continuously."),
        tx('سجّل أي موضع توقفت فيه لتكراره 10 مرات وتثبيته.', "Note any place where you stopped and repeat it 10 times to fix it."),
        tx('يمكنك مراجعة نصفها بعد الظهر والنصف الآخر بعد العصر.', "You can review half after Dhuhr and the other half after Asr.")
      ],
      color: '#EC4899',
      badge: tx('حماية الجديد', "Protecting the new")
    },
    {
      id: 5,
      number: tx('الحصن الخامس', "Fortress 5"),
      name: tx('المراجعة البعيدة وتثبيت القديم (المعاهدة الدائمة والصلاة به)', "Far revision and keeping old memorization (constant review and reciting in prayer)"),
      summary: tx('مراجعة دورية منتظمة لكامل محفوظك القديم وتلاوته في الصلوات المكتوبة والسنن والنوافل.', "Regular, scheduled review of all your old memorization, and reciting it in obligatory, sunnah and voluntary prayers."),
      todayTarget: tx(`مراجعة ${customOldReview} من قديم المحفوظ + القراءة بما حفظت في صلوات اليوم`, `Review ${customOldReview} of old memorization + recite what you memorized in today's prayers`),
      timing: tx('موزعة على ركعات السنن، الضحى، والوتر وقيام الليل', "Spread over sunnah prayers, Duha, Witr and night prayer"),
      goldenRule: tx('من قرأ القرآن في صلاته ثَبَت، ومن قرأه في غير صلاته كَثُر ثوابه وتفلت حفظه.', "Whoever recites the Quran in prayer keeps it; whoever recites it only outside prayer earns reward but it slips away."),
      detailedSteps: [
        tx('قسّم كامل محفوظك القديم على جدول منتظم (ختمة مراجعة كل 10 إلى 30 يوماً).', "Divide all your old memorization into a regular schedule (a revision khatma every 10 to 30 days)."),
        tx('راجع نصف جزء إلى جزء يومياً من السور التي أتممتها مسبقاً.', "Review half a juz to a full juz daily from surahs you completed before."),
        tx('صلِّ بسنتك الراتبة والوتر والتهجد بما حفظته هذا اليوم لتسكبه في صلاتك.', "Pray your regular sunnah, Witr and Tahajjud with what you memorized today."),
        tx('شارك في جلسات التسميع مع الأصدقاء أو في منتدى المجتمع لتعزيز الاستقرار.', "Join recitation sessions with friends or in the community to strengthen retention.")
      ],
      color: '#F59E0B',
      badge: tx('المعاهدة والبركة', "Constant review and blessing")
    }
  ];

  const completedCount = Object.values(fortressesToday).filter(Boolean).length;
  const progressPercent = Math.round((completedCount / 5) * 100);
  const handleChildPlanSaved = plan => {
    setConfirmedPlan(plan);
    setPlanStatus('saved');
    setActionError('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      <div role="status" data-testid="fortress-plan-status">{planStatus === 'loading' ? tx('جاري تحميل الخطة...', "Loading the plan...") : planStatus === 'saving' ? tx('جاري حفظ الخطة...', "Saving the plan...") : planStatus === 'failed' ? tx('تعذر تحميل أو حفظ الخطة؛ لم يتغير آخر سجل مؤكد', "Could not load or save the plan; the last confirmed record is unchanged") : planStatus === 'draft' ? tx('مسودة خطة غير محفوظة', "Unsaved draft plan") : planStatus === 'saved' ? tx('تم حفظ الخطة', "Plan saved") : tx('الخطة محفوظة', "The plan is saved")}</div>
      {actionError && <div role="alert" data-testid="fortress-action-error">{actionError}</div>}
      {planStatus === 'failed' && <button data-testid="fortress-plan-reload" onClick={() => setLoadAttempt(n => n + 1)}>{tx("إعادة تحميل الخطة", "Reload the plan")}</button>}
      <p>{tx("موقع البداية مبني على تصريحات الطالب وخيارات الخطة، وليس حفظًا معتمدًا.", "The starting point is based on the student's own declarations and plan choices, not approved memorization.")}</p>
      {/* 1. Header Banner */}
      <div style={{
        padding: '28px',
        borderRadius: '24px',
        background: 'linear-gradient(135deg, #163849 0%, #1D4A42 100%)',
        color: 'white',
        border: '1px solid rgba(70, 160, 142, 0.3)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.15)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '16px', background: 'rgba(70, 160, 142, 0.2)', color: '#6CC2AE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Shield size={28} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>{tx("🏰 نظام ومنهجية الحصون الخمسة", "🏰 The Five Fortresses system and method")}</h1>
                <span style={{ fontSize: '12px', padding: '3px 10px', borderRadius: '12px', background: 'rgba(108, 194, 174, 0.2)', color: '#6CC2AE', fontWeight: 'bold' }}>
                  {tx("طريقة د. سعيد أبو العلا حمزة", "Method of Dr. Saeed Abul-Ela Hamza")}
                </span>
              </div>
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#94A3B8' }}>
                {tx("المنهجية العلمية الأقوى لرسوخ القرآن الكريم ومنع التفلت والنسيان بتكامل الورد والتحضير والحفظ والمراجعة.", "A strong, structured method for firm Quran memorization that prevents forgetting by combining reading, preparation, memorization and revision.")}
              </p>
            </div>
          </div>

          <div style={{ textAlign: isRTL ? 'left' : 'right' }}>
            <span style={{ fontSize: '12px', color: '#94A3B8', display: 'block' }}>{tx("إنجاز حصون اليوم:", "Today's fortresses done:")}</span>
            <div data-testid="fortress-header-count" style={{ fontSize: '20px', fontWeight: 'bold', color: '#6CC2AE' }}>
              {completedCount} {tx("من 5 حصون (", "of 5 fortresses (")}{progressPercent}%)
            </div>
          </div>
        </div>

        {/* Global Progress Bar */}
        <div style={{ width: '100%', height: '8px', background: 'rgba(255, 255, 255, 0.1)', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{ width: `${progressPercent}%`, height: '100%', background: 'linear-gradient(90deg, #46A08E, #6CC2AE)', transition: 'width 0.4s ease' }} />
        </div>
      </div>

      {/* 2. Navigation Tabs */}
      <div style={{
        display: 'flex',
        gap: '8px',
        padding: '6px',
        borderRadius: '16px',
        background: 'var(--bg-surface)',
        border: '1px solid var(--glass-border)',
        overflowX: 'auto'
      }}>
        {[
          { id: 'visual-map', label: isRTL ? '🗺️ خريطة الحصون البصرية' : '🗺️ 5-Fortresses Map', icon: Compass },
          { id: 'simplified-plan', label: isRTL ? '⚡ الخطة اليومية المبسطة' : '⚡ Daily Fortress Plan', icon: ShieldCheck },
          { id: 'daily-plan', label: isRTL ? '📅 خطة اليوم التفصيلية' : '📅 Detailed Daily Plan', icon: Calendar },
          { id: 'repetition-studio', label: isRTL ? '🔢 معمل التكرار الذكي (20x)' : '🔢 20x Repetition Studio', icon: Repeat },
          { id: 'methodology', label: isRTL ? '📖 الدليل والمنهجية الشاملة' : '📖 Comprehensive Guide', icon: BookOpen },
          { id: 'plan-customizer', label: isRTL ? '⚙️ تخصيص وحاسبة الخطة' : '⚙️ Plan Customizer', icon: Sliders }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              data-testid={`fortress-tab-${tab.id}`}
              onClick={() => setActiveSubTab(tab.id)}
              style={{
                flex: 1,
                minWidth: '170px',
                padding: '12px 16px',
                borderRadius: '12px',
                border: 'none',
                background: isActive ? 'var(--primary-strong)' : 'transparent',
                color: isActive ? 'white' : 'var(--text-secondary)',
                fontWeight: 'bold',
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.2s ease',
                boxShadow: isActive ? '0 4px 12px rgba(70, 160, 142, 0.2)' : 'none'
              }}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 2.4 SUB-VIEW: Interactive 5-Fortresses Visual Map */}
      {activeSubTab === 'visual-map' && (
        <FiveFortressesVisualMap 
          onPlanSaved={handleChildPlanSaved}
          onNavigateToVoiceRecitation={openQuranPage}
          onNavigateToQuran={openQuranPage}
        />
      )}

      {/* 2.5 SUB-VIEW: Simplified Fortress Plan */}
      {activeSubTab === 'simplified-plan' && (
        <SimplifiedFortressPlan 
          onPlanSaved={handleChildPlanSaved}
          onNavigateToQuran={openQuranPage}
          onAskAi={(prompt) => setActiveTab && setActiveTab('ai-assistant')} 
        />
      )}

      {/* 3. SUB-VIEW A: Daily Plan Detailed Tracker */}
      {activeSubTab === 'daily-plan' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Milestone Status Bar */}
          <div style={{
            padding: '18px 24px',
            borderRadius: '20px',
            background: 'var(--bg-surface)',
            border: '1.5px solid var(--primary)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
            boxShadow: 'var(--shadow-soft)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Compass size={24} />
              </div>
              <div>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block' }}>{tx("موقعك المسجل في المصحف:", "Your recorded position in the mushaf:")}</span>
                <h3 style={{ margin: '2px 0 0 0', fontSize: '17px', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                  {tx("الصفحة", "Page")} {userPage} {tx("— سورة", "— Surah")} {currentSurah} {tx("(الجزء", "(Juz")} {currentJuz})
                </h3>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                data-testid="fortress-ai-generate"
                onClick={handleGenerateAiPlan}
                disabled={aiPlanLoading}
                style={{
                  padding: '10px 18px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #46A08E 0%, #377d71 100%)',
                  color: 'white',
                  border: 'none',
                  fontWeight: 'bold',
                  fontSize: '13px',
                  cursor: aiPlanLoading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 12px rgba(55, 125, 113, 0.35)'
                }}
              >
                <Sparkles size={16} />
                {aiPlanLoading ? tx('جاري إعداد الخطة...', "Preparing the plan...") : tx('توليد خطة الحصون بالذكاء الاصطناعي 🤖', "Generate the fortress plan with AI 🤖")}
              </button>

              {setActiveTab && (
                <button
                  type="button"
                  onClick={() => setActiveTab('community')}
                  style={{
                    padding: '10px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--glass-border)',
                    background: 'var(--bg-color)',
                    color: 'var(--text-primary)',
                    fontWeight: 'bold',
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Award size={16} color="var(--primary)" />
                  {tx("المجتمع القرآني", "Quran community")}
                </button>
              )}
            </div>
          </div>

          {/* AI Plan Result Box if Generated */}
          {aiPlanResult && (
            <div style={{
              padding: '24px',
              borderRadius: '20px',
              background: 'linear-gradient(135deg, rgba(70, 160, 142, 0.1) 0%, rgba(55, 125, 113, 0.04) 100%)',
              border: '1.5px solid var(--primary)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ margin: 0, fontSize: '17px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={18} color="var(--primary)" />
                  {aiPlanDraft ? tx('مسودة مقترحة من المساعد؛ لم تُحفظ كخطة بعد', "Draft suggested by the assistant; not saved as a plan yet") : tx('اقتراح مساعد محفوظ ضمن خطتك', "Assistant suggestion saved in your plan")}
                </h4>
                <button
                  type="button"
                  onClick={() => setAiPlanResult(null)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }}
                >
                  {tx("إغلاق ✕", "Close ✕")}
                </button>
              </div>

              <div style={{
                background: 'var(--bg-surface)',
                padding: '20px',
                borderRadius: '14px',
                border: '1px solid var(--glass-border)',
                lineHeight: 1.8,
                fontSize: '14px',
                color: 'var(--text-primary)',
                whiteSpace: 'pre-line'
              }}>
                {aiPlanResult}
              </div>
              {aiPlanDraft && <button data-testid="fortress-ai-save" disabled={planStatus === 'saving' || planStatus === 'loading' || !confirmedPlan} onClick={handleSaveAiPlan}>{tx("حفظ اقتراح المساعد ضمن الخطة", "Save the assistant's suggestion in the plan")}</button>}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
            <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Flame size={20} color="#F59E0B" /> {tx("قائمة مهام الحصون الخمسة لليوم (", "Today's Five Fortresses checklist (")}{new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })})
            </h3>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              {tx("اضغط على أي حصن لعرض تفاصيله وخطواته العملية 👇", "Tap any fortress to see its details and practical steps 👇")}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {detailedFortresses.map((fort) => {
              const isDone = !!fortressesToday[fort.id];
              const isExpanded = expandedFortress === fort.id;

              return (
                <div
                  key={fort.id}
                  style={{
                    borderRadius: '20px',
                    background: isDone ? 'linear-gradient(135deg, rgba(70, 160, 142, 0.08) 0%, rgba(55, 125, 113, 0.02) 100%)' : 'var(--bg-surface)',
                    border: `1.5px solid ${isDone ? 'var(--primary)' : 'var(--glass-border)'}`,
                    overflow: 'hidden',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {/* Card Header & Summary */}
                  <div style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                    <div style={{ flex: 1, minWidth: '280px', display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                      <div style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '14px',
                        background: `${fort.color}15`,
                        color: fort.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <Shield size={24} fill={isDone ? fort.color : 'none'} />
                      </div>

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 'bold', color: fort.color, background: `${fort.color}15`, padding: '2px 8px', borderRadius: '6px' }}>
                            {fort.number}
                          </span>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)', background: 'var(--bg-color)', padding: '2px 8px', borderRadius: '6px', border: '1px solid var(--glass-border)' }}>
                            {fort.badge}
                          </span>
                        </div>

                        <h4 style={{ margin: '0 0 6px 0', fontSize: '17px', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                          {fort.name}
                        </h4>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', fontSize: '13px' }}>
                          <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>
                            {tx("🎯 المطلوب اليوم:", "🎯 Required today:")} {fort.todayTarget}
                          </span>
                          <span style={{ color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={13} /> {fort.timing}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions and toggle */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {fort.interactiveAction && !isDone && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('daily-session')}
                          style={{
                            padding: '10px 16px',
                            borderRadius: '12px',
                            background: 'var(--primary-strong)',
                            color: 'white',
                            border: 'none',
                            fontWeight: 'bold',
                            fontSize: '13px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            boxShadow: '0 4px 12px rgba(70, 160, 142, 0.2)'
                          }}
                        >
                          <Play size={14} /> {tx("جلسة الحفظ والتسميع 🎤", "Memorization & recitation session 🎤")}
                        </button>
                      )}

                      <button
                        type="button"
                        data-testid={`daily-fortress-complete-${fort.id}`}
                        disabled={!confirmedPlan || planStatus === 'saving' || planStatus === 'loading'}
                        onClick={() => handleToggleFort(fort.id)}
                        style={{
                          padding: '10px 18px',
                          borderRadius: '12px',
                          border: `1.5px solid ${isDone ? 'var(--primary)' : 'var(--glass-border)'}`,
                          background: isDone ? 'var(--primary-light)' : 'var(--bg-color)',
                          color: isDone ? 'var(--primary)' : 'var(--text-secondary)',
                          fontWeight: 'bold',
                          fontSize: '13px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.2s'
                        }}
                      >
                        {isDone ? (
                          <>
                            <CheckCircle2 size={16} color="var(--primary)" />
                            {tx("تم الإنجاز", "Done")}
                          </>
                        ) : (
                          tx('تحديد كـ منجز ✓', "Mark as done ✓")
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedFortress(isExpanded ? null : fort.id)}
                        style={{
                          padding: '10px',
                          borderRadius: '12px',
                          border: '1px solid var(--glass-border)',
                          background: 'var(--bg-color)',
                          color: 'var(--text-secondary)',
                          cursor: 'pointer'
                        }}
                        title={isExpanded ? tx('طي التفاصيل', "Hide details") : tx('عرض التفاصيل والخطوات', "Show details and steps")}
                      >
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    </div>
                  </div>

                  {/* Expandable Deep Details */}
                  {isExpanded && (
                    <div style={{
                      padding: '20px 24px',
                      background: 'var(--bg-color)',
                      borderTop: '1px solid var(--glass-border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px'
                    }}>
                      {/* Golden Rule Note */}
                      <div style={{
                        padding: '12px 16px',
                        borderRadius: '12px',
                        background: `${fort.color}10`,
                        border: `1px solid ${fort.color}30`,
                        color: fort.color,
                        fontSize: '13px',
                        fontWeight: 'bold',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}>
                        <Sparkles size={16} /> {tx("القاعدة الذهبية للحصن:", "The fortress's golden rule:")} {fort.goldenRule}
                      </div>

                      {/* Step by Step instructions */}
                      <div>
                        <h5 style={{ margin: '0 0 8px 0', fontSize: '14px', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                          {tx("📝 الخطوات العملية لإتقان هذا الحصن اليوم:", "📝 Practical steps to master this fortress today:")}
                        </h5>
                        <ul style={{ margin: 0, paddingRight: '20px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                          {fort.detailedSteps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Quick Action in Card */}
                      <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                        {fort.id === 3 && (
                          <button
                            type="button"
                            onClick={() => setActiveSubTab('repetition-studio')}
                            style={{
                              padding: '8px 14px',
                              borderRadius: '10px',
                              background: 'var(--primary-light)',
                              color: 'var(--primary)',
                              border: '1px solid var(--primary)',
                              fontSize: '12px',
                              fontWeight: 'bold',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            <Repeat size={14} /> {tx("فتح معمل التكرار الذكي (20x)", "Open the smart repetition lab (20x)")}
                          </button>
                        )}
                        {fort.id === 1 && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('daily-session')}
                            style={{
                              padding: '8px 14px',
                              borderRadius: '10px',
                              background: 'rgba(59, 130, 246, 0.1)',
                              color: '#3B82F6',
                              border: '1px solid rgba(59, 130, 246, 0.3)',
                              fontSize: '12px',
                              fontWeight: 'bold',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            <BookOpen size={14} /> {tx("فتح المصحف التفاعلي للقراءة", "Open the interactive mushaf for reading")}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. SUB-VIEW B: Comprehensive Methodology & Book Guide */}
      {activeSubTab === 'methodology' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div style={{
            padding: '24px',
            borderRadius: '20px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--glass-border)'
          }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '20px', color: 'var(--text-primary)', fontWeight: 'bold' }}>
              {tx("📚 ما هي طريقة الحصون الخمسة ولماذا هي الأنجح عالمياً؟", "📚 What is the Five Fortresses method and why does it work so well?")}
            </h3>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.8, margin: 0 }}>
              {tx("ابتكر هذه الطريقة فضيلة الشيخ الدكتور", "This method was created by Sheikh Dr.")} <strong>{tx("سعيد أبو العلا حمزة", "Saeed Abul-Ela Hamza")}</strong>{tx("، لمعالجة المشكلة الكبرى التي يعاني منها 90% من طلاب القرآن:", ", to solve the biggest problem facing 90% of Quran students:")} <em>{tx("(الحفظ السريع مع التفلت السريع)", "(memorizing fast and forgetting fast)")}</em>{tx(". تقوم المنهجية على فكرة أن الحفظ ليس مجرد جلسة تسميع، بل هو", ". The method is based on the idea that memorization is not just a recitation session, but")} <strong>{tx("قلعة محصنة بخمسة أسوار دفاعية", "a castle protected by five defensive walls")}</strong> {tx("تمنع الشيطان والنسيان من النيل من الآيات.", "that keep forgetfulness away from the ayahs.")}
            </p>
          </div>

          {/* 6 Golden Rules */}
          <div style={{
            padding: '24px',
            borderRadius: '20px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--glass-border)'
          }}>
            <h4 style={{ margin: '0 0 16px 0', fontSize: '18px', color: 'var(--primary)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={20} /> {tx("القواعد الذهبية الست لحافظ الحصون الخمسة:", "The six golden rules of the Five Fortresses memorizer:")}
            </h4>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              {[
                { title: tx('1. الإخلاص والدعاء بالثبات', "1. Sincerity and praying for steadfastness"), desc: tx('استحضر نية التقرب إلى الله وطلب رضاه في كل آية تكررها.', "Keep the intention of drawing closer to Allah in every ayah you repeat."), icon: Heart, color: '#EF4444' },
                { title: tx('2. وحدة المصحف (الذاكرة الصورية)', "2. One mushaf (photographic memory)"), desc: tx('استخدم طبعة واحدة من المصحف طوال رحلتك لترتسم الصفحات في خيالك.', "Use one printing of the mushaf throughout your journey so its pages are printed in your mind."), icon: BookOpen, color: '#3B82F6' },
                { title: tx('3. قانون التكرار (20x للآية)', "3. The law of repetition (20x per ayah)"), desc: tx('لا تنتقل لأي آية جديدة حتى تكرر الآية 20 مرة والمقطع 20 مرة.', "Do not move to a new ayah until you have repeated the ayah 20 times and the segment 20 times."), icon: Repeat, color: '#46A08E' },
                { title: tx('4. التحضير المسبق (سرعة الحفظ)', "4. Preparation first (faster memorization)"), desc: tx('قراءة الصفحة وسماعها قبل الحفظ يزيل عثرات اللسان وصعوبة المعنى.', "Reading and listening to the page before memorizing removes slips of the tongue and difficulty with meaning."), icon: Zap, color: '#8B5CF6' },
                { title: tx('5. الصلاة بالمحفوظ (أعلى درجات التثبيت)', "5. Praying with what you memorized (the strongest fixing)"), desc: tx('صلِّ بما حفظت اليوم في السنن والنوافل وقيام الليل ليثبت كالفاتحة.', "Pray with what you memorized today in sunnah, voluntary and night prayers so it becomes as firm as Al-Fatiha."), icon: Moon, color: '#F59E0B' },
                { title: tx('6. الاستمرار وعدم الانقطاع', "6. Consistency without breaks"), desc: tx('قليل دائم خير من كثير منقطع. الورد اليومي التزام لا يسقط أبداً.', "A little done constantly is better than a lot done occasionally. The daily wird is a commitment that never drops."), icon: Flame, color: '#EC4899' }
              ].map((rule, idx) => {
                const Icon = rule.icon;
                return (
                  <div key={idx} style={{ padding: '16px', borderRadius: '14px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: `${rule.color}15`, color: rule.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Icon size={18} />
                      </div>
                      <h5 style={{ margin: 0, fontSize: '15px', color: 'var(--text-primary)', fontWeight: 'bold' }}>{rule.title}</h5>
                    </div>
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{rule.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Daily Schedule breakdown */}
          <div style={{
            padding: '24px',
            borderRadius: '20px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--glass-border)'
          }}>
            <h4 style={{ margin: '0 0 16px 0', fontSize: '18px', color: 'var(--text-primary)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sun size={20} color="#F59E0B" /> {tx("الجدول اليومي النموذجي لتوزيع الحصون الخمسة:", "A model daily schedule for the five fortresses:")}
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[
                { time: tx('🌅 بعد صلاة الفجر (40 دقيقة)', "🌅 After Fajr (40 minutes)"), task: tx('الحصن 1 (قراءة جزء نظراً) + الحصن 3 (الحفظ الجديد للصفحة بالتكرار المتقن).', "Fortress 1 (read a juz by sight) + Fortress 3 (new page with careful repetition).") },
                { time: tx('☀️ الضحى / بعد الظهر (15 دقيقة)', "☀️ Duha / after Dhuhr (15 minutes)"), task: tx('الحصن 4 (المراجعة القريبة لآخر 20 صفحة تم حفظها).', "Fortress 4 (near revision of the last 20 memorized pages).") },
                { time: tx('🌇 بعد العصر أو المغرب (20 دقيقة)', "🌇 After Asr or Maghrib (20 minutes)"), task: tx('الحصن 5 (المراجعة البعيدة من قديم المحفوظ - نصف جزء).', "Fortress 5 (far revision of old memorization – half a juz).") },
                { time: tx('🌙 بعد العشاء وقبل النوم (15 دقيقة)', "🌙 After Isha, before sleep (15 minutes)"), task: tx('الحصن 2 (التحضير الليلي لصفحة الغد بقراءتها 10 مرات قبل النوم).', "Fortress 2 (nightly preparation: read tomorrow's page 10 times before sleep).") },
                { time: tx('🌌 قيام الليل والسنن', "🌌 Night prayer and sunnah prayers"), task: tx('التلاوة بالوجه الجديد ومراجعة اليوم في ركعات الصلاة.', "Recite the new page and today's revision in your prayer.") }
              ].map((slot, idx) => (
                <div key={idx} style={{ padding: '14px 18px', borderRadius: '12px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                  <strong style={{ fontSize: '14px', color: 'var(--primary)' }}>{slot.time}</strong>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{slot.task}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. SUB-VIEW C: Repetition Studio (20x-40x Counter) */}
      {activeSubTab === 'repetition-studio' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div style={{
            padding: '24px',
            borderRadius: '20px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--glass-border)',
            textAlign: 'center'
          }}>
            <h3 style={{ margin: '0 0 6px 0', fontSize: '22px', color: 'var(--text-primary)', fontWeight: 'bold' }}>
              {tx("🔢 معمل التكرار الذكي (عداد الحصن الثالث)", "🔢 Smart repetition lab (Fortress 3 counter)")}
            </h3>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: '0 auto 20px', maxWidth: '600px' }}>
              {tx("عداد تدريب محلي غير محفوظ؛ لا يمنح نقاطًا أو حفظًا معتمدًا. وفق منهجية الحصون الخمسة، التكرار الصوتي المسموع هو سر انتقال الآية للذاكرة الدائمة. اختر الوضع واضغط على العداد مع كل تكرار!", "A local practice counter that is not saved; it gives no points or approved memorization. In the Five Fortresses method, audible repetition is what moves an ayah into long-term memory. Choose a mode and tap the counter with each repetition!")}
            </p>

            {/* Mode Selector */}
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '24px' }}>
              {[
                { id: 'verse', label: tx('تكرار الآية الواحدة (20x)', "Repeat one ayah (20x)"), target: 20 },
                { id: 'passage', label: tx('تكرار المقطع والربط (20x)', "Repeat and link a segment (20x)"), target: 20 },
                { id: 'page', label: tx('سرد الصفحة كاملة غيباً (40x)', "Recite the whole page by heart (40x)"), target: 40 },
                { id: 'near-prep', label: tx('التحضير القريب (15x)', "Immediate preparation (15x)"), target: 15 }
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => handleRepModeChange(m.id)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '12px',
                    border: `1.5px solid ${repMode === m.id ? 'var(--primary)' : 'var(--glass-border)'}`,
                    background: repMode === m.id ? 'var(--primary-light)' : 'var(--bg-color)',
                    color: repMode === m.id ? 'var(--primary)' : 'var(--text-secondary)',
                    fontWeight: 'bold',
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Big Interactive Click Counter */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
              padding: '32px 20px',
              borderRadius: '24px',
              background: 'var(--bg-color)',
              border: '2px dashed var(--primary)',
              maxWidth: '450px',
              margin: '0 auto'
            }}>
              <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                {tx("المستهدف الحالي:", "Current target:")} {targetReps} {tx("تكرارات", "repetitions")}
              </span>

              <button
                type="button"
                onClick={handleIncrementRep}
                style={{
                  width: '130px',
                  height: '130px',
                  borderRadius: '50%',
                  background: currentReps >= targetReps ? 'linear-gradient(135deg, #46A08E, #377d71)' : 'linear-gradient(135deg, #377d71, #163849)',
                  color: 'white',
                  border: 'none',
                  fontSize: '42px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 10px 25px rgba(22, 56, 73, 0.3)',
                  transition: 'transform 0.1s ease',
                  userSelect: 'none'
                }}
                onMouseDown={e => e.currentTarget.style.transform = 'scale(0.95)'}
                onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                <span>{currentReps}</span>
                <span style={{ fontSize: '11px', opacity: 0.9 }}>{tx("اضغط للتكرار +1", "Tap to repeat +1")}</span>
              </button>

              {/* Progress visual */}
              <div style={{ width: '100%', maxWidth: '280px', height: '8px', background: 'var(--glass-border)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, (currentReps / targetReps) * 100)}%`, height: '100%', background: currentReps >= targetReps ? '#46A08E' : '#3B82F6', transition: 'width 0.2s ease' }} />
              </div>

              {/* Status Note */}
              {currentReps >= targetReps ? (
                <div style={{ color: '#46A08E', fontWeight: 'bold', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={18} /> {tx("اكتملت جولة العداد المحلي؛ لم تُحفظ جلسة أو مكافأة. انتقل للمقطع التالي 🌿", "Local counter round complete; no session or reward was saved. Move to the next segment 🌿")}
                </div>
              ) : (
                <div style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                  {tx("متبقي", "Remaining")} {Math.max(0, targetReps - currentReps)} {tx("تكرار لاكتمال الجولة", "repetitions to finish the round")}
                </div>
              )}

              {/* Controls */}
              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setRepActiveTimer(!repActiveTimer)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--glass-border)',
                    background: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Clock size={14} />
                  {repActiveTimer ? tx(`مؤقت الجلسة: ${Math.floor(timerSeconds / 60)}:${(timerSeconds % 60).toString().padStart(2, '0')}`, `Session timer: ${Math.floor(timerSeconds / 60)}:${(timerSeconds % 60).toString().padStart(2, '0')}`) : tx('بدء مؤقت الجلسة', "Start session timer")}
                </button>

                <button
                  type="button"
                  onClick={handleResetRep}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--glass-border)',
                    background: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <RotateCcw size={14} /> {tx("تصفير", "Reset")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. SUB-VIEW D: Custom Plan Generator & Settings */}
      {activeSubTab === 'plan-customizer' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div style={{
            padding: '24px',
            borderRadius: '20px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--glass-border)'
          }}>
            <h3 style={{ margin: '0 0 6px 0', fontSize: '20px', color: 'var(--text-primary)', fontWeight: 'bold' }}>
              {tx("⚙️ حاسبة وتخصيص خطة الحصون الخمسة", "⚙️ Five Fortresses plan calculator")}
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 20px 0' }}>
              {tx("اضبط مقادير أورادك اليومية لتلائم وقتك وظروفك، وسيقوم النظام بتوزيع الحصون الخمسة تلقائياً وتحديث أهدافك اليومية.", "Adjust your daily amounts to fit your time; the system distributes the five fortresses automatically and updates your daily goals.")}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
              
              {/* Field 1: Daily New Target */}
              <div style={{ padding: '16px', borderRadius: '14px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-primary)', display: 'block', marginBottom: '8px' }}>
                  {tx("1️⃣ مقدار الحفظ الجديد اليومي (الحصن 3):", "1️⃣ Daily new memorization (Fortress 3):")}
                </label>
                <select
                  data-testid="fortress-custom-target"
                  value={customDailyTarget}
                  onChange={e => { setCustomDailyTarget(e.target.value); setIsPlanSaved(false); setCustomDraft(true); }}
                  disabled={isCustomSaving}
                  style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '13px', outline: 'none' }}
                >
                  <option value="نصف صفحة يومياً">{tx("نصف صفحة يومياً (للمبتدئين والمشغولين)", "Half a page daily (beginners and busy learners)")}</option>
                  <option value="صفحة واحدة يومياً">{tx("صفحة واحدة يومياً (الوتيرة الذهبية الموصى بها)", "One page daily (the recommended golden pace)")}</option>
                  <option value="صفحتان يومياً (وجهان)">{tx("صفحتان يومياً (وجهان - وتيرة متقدمة)", "Two pages daily (advanced pace)")}</option>
                  <option value="ربع جزء يومياً (5 صفحات)">{tx("ربع جزء يومياً (للطلاب المتفرغين)", "A quarter juz daily (full-time students)")}</option>
                </select>
              </div>

              {/* Field 2: Reading Wird */}
              <div style={{ padding: '16px', borderRadius: '14px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-primary)', display: 'block', marginBottom: '8px' }}>
                  {tx("2️⃣ قراءة الاستماع والتلاوة نظراً (الحصن 1):", "2️⃣ Listening and reading by sight (Fortress 1):")}
                </label>
                <select
                  value={customReadingWird}
                  onChange={e => { setCustomReadingWird(e.target.value); setIsPlanSaved(false); setCustomDraft(true); }}
                  disabled={isCustomSaving}
                  style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '13px', outline: 'none' }}
                >
                  <option value="نصف جزء يومياً (10 صفحات)">{tx("نصف جزء يومياً (10 صفحات)", "Half a juz daily (10 pages)")}</option>
                  <option value="جزء كامل يومياً (20 صفحة)">{tx("جزء كامل يومياً (20 صفحة - أصل الحصون الخمسة)", "A full juz daily (20 pages – the core of the method)")}</option>
                  <option value="جزأين يومياً (40 صفحة)">{tx("جزأين يومياً (40 صفحة - ختمة كل 15 يوماً)", "Two juz daily (40 pages – a khatma every 15 days)")}</option>
                </select>
              </div>

              {/* Field 3: Near Review */}
              <div style={{ padding: '16px', borderRadius: '14px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-primary)', display: 'block', marginBottom: '8px' }}>
                  {tx("3️⃣ المراجعة القريبة للحديث (الحصن 4):", "3️⃣ Near revision (Fortress 4):")}
                </label>
                <select
                  value={customNearReview}
                  onChange={e => { setCustomNearReview(e.target.value); setIsPlanSaved(false); setCustomDraft(true); }}
                  disabled={isCustomSaving}
                  style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '13px', outline: 'none' }}
                >
                  <option value="آخر 10 صفحات تم حفظها">{tx("آخر 10 صفحات تم حفظها", "Last 10 memorized pages")}</option>
                  <option value="آخر 20 صفحة تم حفظها">{tx("آخر 20 صفحة تم حفظها (جزء كامل)", "Last 20 memorized pages (a full juz)")}</option>
                  <option value="كامل السورة الحالية قيد الحفظ">{tx("كامل السورة الحالية قيد الحفظ", "The whole surah currently being memorized")}</option>
                </select>
              </div>

              {/* Field 4: Old Review */}
              <div style={{ padding: '16px', borderRadius: '14px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-primary)', display: 'block', marginBottom: '8px' }}>
                  {tx("4️⃣ المراجعة البعيدة وتثبيت القديم (الحصن 5):", "4️⃣ Far revision of old memorization (Fortress 5):")}
                </label>
                <select
                  value={customOldReview}
                  onChange={e => { setCustomOldReview(e.target.value); setIsPlanSaved(false); setCustomDraft(true); }}
                  disabled={isCustomSaving}
                  style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '13px', outline: 'none' }}
                >
                  <option value="ربع جزء يومياً (5 صفحات)">{tx("ربع جزء يومياً (5 صفحات)", "A quarter juz daily (5 pages)")}</option>
                  <option value="نصف جزء يومياً (10 صفحات)">{tx("نصف جزء يومياً (10 صفحات - الموصى به)", "Half a juz daily (10 pages – recommended)")}</option>
                  <option value="جزء كامل يومياً (20 صفحة)">{tx("جزء كامل يومياً (ختمة مراجعة شهرية)", "A full juz daily (a monthly revision khatma)")}</option>
                </select>
              </div>
            </div>

            {customDraft && <p data-testid="fortress-custom-draft">{tx("تعديلات غير محفوظة", "Unsaved changes")}</p>}
            {/* Save Button */}
            <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                data-testid="fortress-custom-save"
                disabled={isCustomSaving}
                onClick={handleSaveCustomPlan}
                style={{
                  padding: '12px 24px',
                  borderRadius: '12px',
                  background: 'var(--primary-strong)',
                  color: 'white',
                  border: 'none',
                  fontWeight: 'bold',
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 12px rgba(70, 160, 142, 0.3)'
                }}
              >
                {isPlanSaved ? <CheckCircle2 size={18} /> : <Check size={18} />}
                {isCustomSaving ? tx('جاري حفظ التفضيلات...', "Saving preferences...") : isPlanSaved ? tx('تم حفظ تفضيلات الخطة بنجاح!', "Plan preferences saved!") : tx('حفظ تفضيلات خطة الحصون الخمسة', "Save Five Fortresses plan preferences")}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
