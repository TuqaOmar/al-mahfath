import React, { useState } from 'react';
import {
  BrainCircuit,
  Eye,
  Volume2,
  Fingerprint,
  BookOpen,
  Sparkles,
  CheckCircle2,
  RotateCcw,
  Sliders,
  ChevronRight,
  ChevronLeft,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage, tx } from '../context/LanguageContext';
import { learningQuizQuestions, calculateLearningProfile } from '../utils/learningQuizData';
import { saveLearningProfile } from '../lib/learningProfileService';

export const LearningStyleProfiler = () => {
  const { user, applyConfirmedUser } = useAuth();
  const { lang, isRTL } = useLanguage();

  const [showQuizModal, setShowQuizModal] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [successToast, setSuccessToast] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Only a persisted quiz result supplies percentages; no synthetic fallback.
  const userProfile = user?.preferences?.learningProfile;
  const userStyle = user?.preferences?.learningStyle || (isRTL ? 'لا توجد نتيجة محفوظة' : 'No saved result');
  const percentages = userProfile?.percentages || {};
  const percentageLabel = value => Number.isFinite(value) ? value + '%' : (isRTL ? 'غير متاح' : 'Unavailable');

  const getDominantIcon = () => {
    if (userStyle.includes('صوتي') || userStyle.includes('سمعي')) return Volume2;
    if (userStyle.includes('مرئي') || userStyle.includes('بصري')) return Eye;
    if (userStyle.includes('حركي') || userStyle.includes('كتابي')) return Fingerprint;
    if (userStyle.includes('تحليلي')) return BookOpen;
    return Sparkles;
  };

  const DominantIcon = getDominantIcon();

  const handleStartQuiz = () => {
    setQuizAnswers({});
    setCurrentQuestionIdx(0);
    setSaveError('');
    setSuccessToast('');
    setShowQuizModal(true);
  };

  const persistAnswers = async (answers) => {
    if (saving) return;
    setSaving(true);
    setSaveError('');
    setSuccessToast('');
    try {
      const profile = calculateLearningProfile(answers);
      const newStyle = lang === 'ar' ? profile.styleLabelAr : profile.styleLabelEn;
      const saved = await saveLearningProfile(user?.uid, profile, newStyle);
      const applied = applyConfirmedUser(saved);
      if (applied.success !== true) throw new Error(applied.message);
      setShowQuizModal(false);
      setSuccessToast(isRTL ? 'تم حفظ نتيجة الاختبار: ' + newStyle : 'Quiz result saved: ' + newStyle);
      setTimeout(() => setSuccessToast(''), 4000);
    } catch (error) {
      setSaveError(isRTL ? 'تعذر حفظ نتيجة الاختبار. بقيت النتيجة السابقة. ' + error.message : 'Could not save the quiz. The previous result was retained. ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAnswerQuestion = async (qId, optionId) => {
    if (saving) return;
    const updated = { ...quizAnswers, [qId]: optionId };
    setQuizAnswers(updated);
    if (currentQuestionIdx < learningQuizQuestions.length - 1) {
      setCurrentQuestionIdx(currentQuestionIdx + 1);
    } else {
      await persistAnswers(updated);
    }
  };

  const currentQ = learningQuizQuestions[currentQuestionIdx];

  return (
    <div style={{
      padding: '28px',
      borderRadius: '24px',
      background: 'var(--bg-surface)',
      border: '1px solid var(--glass-border)',
      boxShadow: 'var(--shadow-soft)',
      maxWidth: '800px',
      margin: '0 auto',
      position: 'relative'
    }}>

      {/* Toast */}
      {successToast && (
        <div data-testid="learning-quiz-success" role="status" style={{
          position: 'absolute',
          top: '-16px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: '#46A08E',
          color: 'white',
          padding: '8px 18px',
          borderRadius: '12px',
          fontSize: '13px',
          fontWeight: 'bold',
          boxShadow: '0 8px 20px rgba(70, 160, 142, 0.4)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          zIndex: 10
        }}>
          <CheckCircle2 size={16} />
          {successToast}
        </div>
      )}

      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '14px', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <BrainCircuit size={24} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--text-primary)' }}>
              {isRTL ? 'تحليل نمط الحفظ الذكي (صوتي / مرئي / مختلط)' : 'Smart Learning Style Profiler'}
            </h3>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              {isRTL ? 'الآلية الذهنية الأنسب لك لتثبيت القرآن دون نسيان' : 'Your optimal mental pathway for solid Quran retention'}
            </span>
          </div>
        </div>

        <button
          data-testid="learning-quiz-start"
          onClick={handleStartQuiz}
          disabled={saving}
          style={{
            padding: '8px 14px',
            borderRadius: '10px',
            border: '1px solid var(--primary)',
            background: 'var(--primary-light)',
            color: 'var(--primary)',
            fontSize: '13px',
            fontWeight: 'bold',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <RotateCcw size={14} />
          <span>{isRTL ? 'إعادة تشخيص النمط 🧠' : 'Retake Diagnostic 🧠'}</span>
        </button>
      </div>

      {/* Dominant Style Card */}
      <div style={{
        padding: '20px 24px',
        borderRadius: '16px',
        background: 'linear-gradient(135deg, rgba(70, 160, 142, 0.12) 0%, rgba(55, 125, 113, 0.05) 100%)',
        border: '1.5px solid var(--primary)',
        marginBottom: '24px',
        display: 'flex',
        alignItems: 'center',
        gap: '16px'
      }}>
        <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: 'var(--primary-strong)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <DominantIcon size={26} />
        </div>
        <div>
          <span style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 'bold', display: 'block', marginBottom: '2px' }}>
            {isRTL ? '🎯 نتيجة الاختبار المحفوظة في ملفك:' : '🎯 Saved quiz result:'}
          </span>
          <h4 data-testid="learning-saved-style" style={{ margin: '0 0 4px 0', fontSize: '18px', color: 'var(--text-primary)' }}>{userStyle}</h4>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {(isRTL ? userProfile?.recommendationAr : userProfile?.recommendationEn) || (isRTL
              ? 'أكمل الاختبار لحفظ نتيجة تعتمد على إجاباتك. ليست هذه النتيجة تقييمًا من المعلم أو قياسًا لجودة الحفظ.'
              : 'Complete the quiz to save a result based on your answers. This is not a teacher assessment or a memorization score.')}
          </p>
        </div>
      </div>

      {/* Percentages Meter */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '24px' }}>
        <div style={{ padding: '12px 14px', borderRadius: '12px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '12px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>{tx("🎧 سمعي (صوتي):", "🎧 Auditory:")}</span>
            <strong style={{ color: 'var(--primary)' }}>{percentageLabel(percentages.auditory)}</strong>
          </div>
          <div style={{ width: '100%', height: '6px', background: 'var(--glass-border)', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ width: `${percentages.auditory ?? 0}%`, height: '100%', background: '#46A08E' }} />
          </div>
        </div>

        <div style={{ padding: '12px 14px', borderRadius: '12px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '12px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>{tx("👁️ بصري (مرئي):", "👁️ Visual:")}</span>
            <strong style={{ color: 'var(--primary)' }}>{percentageLabel(percentages.visual)}</strong>
          </div>
          <div style={{ width: '100%', height: '6px', background: 'var(--glass-border)', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ width: `${percentages.visual ?? 0}%`, height: '100%', background: '#3B82F6' }} />
          </div>
        </div>

        <div style={{ padding: '12px 14px', borderRadius: '12px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '12px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>{tx("✍️ حركي وكتابي:", "✍️ Kinesthetic & writing:")}</span>
            <strong style={{ color: 'var(--primary)' }}>{percentageLabel(percentages.kinesthetic)}</strong>
          </div>
          <div style={{ width: '100%', height: '6px', background: 'var(--glass-border)', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ width: `${percentages.kinesthetic ?? 0}%`, height: '100%', background: '#8B5CF6' }} />
          </div>
        </div>

        <div style={{ padding: '12px 14px', borderRadius: '12px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '12px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>{tx("📖 تحليلي وتدبري:", "📖 Analytical & reflective:")}</span>
            <strong style={{ color: 'var(--primary)' }}>{percentageLabel(percentages.analytical)}</strong>
          </div>
          <div style={{ width: '100%', height: '6px', background: 'var(--glass-border)', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ width: `${percentages.analytical ?? 0}%`, height: '100%', background: '#F59E0B' }} />
          </div>
        </div>
      </div>

      {/* How the platform customizes the experience */}
      <h4 style={{ fontSize: '15px', color: 'var(--text-primary)', marginBottom: '12px' }}>
        {tx("⚙️ كيف تكيّف المنصة تجربتك بناءً على نمطك؟", "⚙️ How does the platform adapt to your style?")}
      </h4>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
        <div style={{ padding: '14px', borderRadius: '12px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
          <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#46A08E', display: 'block', marginBottom: '4px' }}>{tx("🎧 للنمط الصوتي (السمعي):", "🎧 For the auditory style:")}</span>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {tx("تفعيل مشغل القارئ التلقائي، جلسات التسميع الصوتي المباشر، وتكرار الحدر.", "Auto-play reciter, live voice recitation sessions and repeated fast reading.")}
          </span>
        </div>
        <div style={{ padding: '14px', borderRadius: '12px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
          <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#3B82F6', display: 'block', marginBottom: '4px' }}>{tx("👁️ للنمط المرئي (البصري):", "👁️ For the visual style:")}</span>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {tx("إبراز مواضع الآيات في صفحة المصحف، خريطة القرآن التفاعلية، والخرائط الذهنية.", "Highlighting ayah positions on the mushaf page, the interactive Quran map and mind maps.")}
          </span>
        </div>
        <div style={{ padding: '14px', borderRadius: '12px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
          <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#8B5CF6', display: 'block', marginBottom: '4px' }}>{tx("✍️ للنمط الحركي والكتابي:", "✍️ For the kinesthetic & writing style:")}</span>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {tx("تفعيل عداد التكرار باللمس والمسبحة، واختبارات سحب الكلمات وإكمال الفراغات.", "Tap repetition counter and tasbih, word-drag and fill-in-the-blank exercises.")}
          </span>
        </div>
        <div style={{ padding: '14px', borderRadius: '12px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
          <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#F59E0B', display: 'block', marginBottom: '4px' }}>{tx("📖 للنمط التحليلي والتدبري:", "📖 For the analytical & reflective style:")}</span>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {tx("عرض شجرة المتشابهات اللفظية، أسباب النزول، ولطائف التفسير قبل الحفظ.", "Similar-verses tree, reasons for revelation and tafsir notes before memorizing.")}
          </span>
        </div>
      </div>

      {/* Retake Diagnostic Modal */}
      {showQuizModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(5px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--glass-border)',
            borderRadius: '24px',
            padding: '32px',
            maxWidth: '560px',
            width: '100%',
            boxShadow: 'var(--shadow-xl)',
            position: 'relative'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--primary)' }}>
                  {isRTL ? `السؤال ${currentQuestionIdx + 1} من ${learningQuizQuestions.length}` : `Question ${currentQuestionIdx + 1} of ${learningQuizQuestions.length}`}
                </span>
                <h3 style={{ margin: '4px 0 0 0', fontSize: '18px', color: 'var(--text-primary)' }}>
                  {isRTL ? 'إعادة تشخيص نمط الحفظ 🧠' : 'Retake Learning Diagnostic'}
                </h3>
              </div>
              <button
                data-testid="learning-quiz-close" disabled={saving}
                onClick={() => setShowQuizModal(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Question Progress Bar */}
            <div style={{ height: '4px', width: '100%', background: 'var(--glass-border)', borderRadius: '2px', marginBottom: '20px', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${((currentQuestionIdx + 1) / learningQuizQuestions.length) * 100}%`,
                  background: 'var(--primary)',
                  transition: 'width 0.3s ease'
                }}
              />
            </div>

            <p data-testid="learning-quiz-draft" style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
              {isRTL ? 'إجابات غير محفوظة حتى يكتمل الاختبار ويؤكد الخادم الحفظ.' : 'Answers remain unsaved until the quiz finishes and the server confirms persistence.'}
            </p>
            {saving && <p data-testid="learning-quiz-saving" role="status">{isRTL ? 'جارٍ حفظ النتيجة…' : 'Saving result…'}</p>}
            {saveError && <div role="alert" data-testid="learning-quiz-error" style={{ color: '#DC2626', marginBottom: '12px' }}>
              {saveError}
              <button data-testid="learning-quiz-retry" disabled={saving} onClick={() => persistAnswers(quizAnswers)}>
                {isRTL ? 'إعادة محاولة الحفظ' : 'Retry save'}
              </button>
            </div>}

            {/* Question Title */}
            <h4 style={{ fontSize: '15.5px', color: 'var(--text-primary)', marginBottom: '16px', lineHeight: 1.5, textAlign: isRTL ? 'right' : 'left' }}>
              {isRTL ? currentQ.titleAr : currentQ.titleEn}
            </h4>

            {/* Options */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {currentQ.options.map((opt) => (
                <button
                  key={opt.id}
                  data-testid={`learning-quiz-option-${currentQ.id}-${opt.id}`}
                  disabled={saving}
                  onClick={() => handleAnswerQuestion(currentQ.id, opt.id)}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--glass-border)',
                    background: 'var(--bg-color)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    transition: 'all 0.2s ease',
                    fontFamily: 'inherit',
                    width: '100%',
                    textAlign: isRTL ? 'right' : 'left'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--primary)';
                    e.currentTarget.style.background = 'var(--primary-light)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--glass-border)';
                    e.currentTarget.style.background = 'var(--bg-color)';
                  }}
                >
                  <span style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    {isRTL ? opt.textAr : opt.textEn}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
