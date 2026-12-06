import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Calculator, Clock, Layers, RefreshCw, Target, Users } from 'lucide-react';
import { useLanguage, tx } from '../../context/LanguageContext';
import { fetchWithAuth } from '../../lib/api';

const recordedNumber = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
const panelStyle = {
  padding: '20px', borderRadius: '20px', background: 'var(--bg-surface)',
  border: '1px solid var(--glass-border)', boxShadow: 'var(--shadow-soft)'
};

export const AdminPerformanceDashboard = () => {
  const { lang, isRTL } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const requestId = useRef(0);
  const [simulatedDailyPages, setSimulatedDailyPages] = useState(0);
  const [simulatedActiveStudents, setSimulatedActiveStudents] = useState(0);
  const [simulatedRemainingPages, setSimulatedRemainingPages] = useState(604);
  const text = (ar, en) => lang === 'ar' ? ar : en;
  const format = value => value === null ? text(tx('غير متاح', "N/A"), 'Unavailable') : value.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US', { maximumFractionDigits: 2 });

  const fetchPerformanceData = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError(false);
    setData(null);
    try {
      const response = await fetchWithAuth('/api/admin/memorization-performance');
      const result = await response.json();
      if (!response.ok || result.success !== true || !result.stats || !Array.isArray(result.groups) ||
          typeof result.stats.hasAttempts !== 'boolean' ||
          recordedNumber(result.stats.totalRecitationSessions) === null ||
          recordedNumber(result.stats.totalWeeklySessions) === null) {
        throw new Error('Performance report unavailable');
      }
      if (requestId.current === currentRequest) setData(result);
    } catch (failure) {
      console.error('Failed to load performance report:', failure);
      if (requestId.current === currentRequest) setError(true);
    } finally {
      if (requestId.current === currentRequest) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPerformanceData();
    return () => { requestId.current += 1; };
  }, [fetchPerformanceData]);

  const stats = data?.stats;
  const groups = Array.isArray(data?.groups) ? data.groups : [];
  const metric = key => recordedNumber(stats?.[key]);
  const monthlyHypotheticalPages = simulatedActiveStudents * simulatedDailyPages * 30;
  const hypotheticalMonths = simulatedActiveStudents > 0 && simulatedDailyPages > 0
    ? simulatedRemainingPages / (simulatedDailyPages * 30) : null;
  const monthsPerStudent = hypotheticalMonths !== null && Number.isFinite(hypotheticalMonths) ? hypotheticalMonths : null;
  const cards = [
    { key: 'verifiedMemorizedPages', label: text(tx('صفحات الحفظ المعتمد — لا يتوفر مسار اعتماد', "Approved memorized pages — no approval path yet"), 'Approved pages — approval workflow unavailable'), icon: Layers },
    { key: 'totalLearners', label: text(tx('عدد المتعلمين المسجلين', "Registered learners"), 'Registered learners'), icon: Users },
    { key: 'totalStudentsCount', label: text(tx('طلاب المجموعات الحالية', "Students in current groups"), 'Current group learners'), icon: Users },
    { key: 'independentUsersCount', label: text(tx('المتعلمون المستقلون', "Independent learners"), 'Independent learners'), icon: Users },
    { key: 'teachersCount', label: text(tx('المعلمون المسجلون', "Registered teachers"), 'Registered teachers'), icon: Users },
    { key: 'totalRecitationSessions', label: text(tx('إجمالي جلسات التسميع المسجلة', "Total recorded recitation sessions"), 'All recorded recitation sessions'), icon: Clock },
    { key: 'totalWeeklySessions', label: text(tx('الجلسات في آخر 7 أيام', "Sessions in the last 7 days"), 'Sessions in the last 7 days'), icon: Clock },
    { key: 'averageAccuracy', label: text(tx('متوسط مطابقة النص', "Average text match"), 'Average text match'), icon: Target, suffix: '%', requiresAttempts: true },
    { key: 'groupsCount', label: text(tx('عدد المجموعات المسجلة', "Registered groups"), 'Registered groups'), icon: Layers },
    { key: 'totalRecordedAyahs', label: text(tx('سجلات تقدم الآيات', "Ayah progress records"), 'Recorded ayah progress'), icon: Target },
    { key: 'learnersWithRecordedProgress', label: text(tx('متعلمين لديهم تقدم آيات', "Learners with ayah progress"), 'Learners with ayah progress'), icon: Users }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: '0 0 6px', fontSize: '22px', fontWeight: 900, color: 'var(--text-primary)' }}>
            {text(tx('تقرير التدريب والجلسات المسجلة', "Practice and recorded sessions report"), 'Recorded practice and sessions report')}
          </h2>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)' }}>
            {text(tx('مؤشرات من السجلات المحفوظة؛ تُحدّث عند تحميل التقرير.', "Indicators from saved records; refreshed when the report loads."), 'Metrics from saved records, refreshed when the report is loaded.')}
          </p>
        </div>
        <button
          onClick={fetchPerformanceData}
          disabled={loading}
          style={{ padding: '9px 16px', borderRadius: '12px', background: 'var(--bg-surface)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', cursor: loading ? 'wait' : 'pointer' }}
        >
          <RefreshCw size={15} />
          {text(tx('تحديث التقرير', "Refresh report"), 'Refresh report')}
        </button>
      </div>

      {loading && <div role="status" style={panelStyle}>{text(tx('جارٍ تحميل التقرير من السجلات…', "Loading the report from records…"), 'Loading the report from saved records…')}</div>}
      {!loading && error && (
        <div role="alert" style={panelStyle}>
          <p style={{ margin: '0 0 12px', color: 'var(--text-primary)' }}>
            {text(tx('تعذر تحميل التقرير. أعد المحاولة لاسترجاع البيانات المحفوظة.', "Could not load the report. Try again to fetch the saved data."), 'The report could not be loaded. Retry to retrieve saved data.')}
          </p>
          <button onClick={fetchPerformanceData} style={{ padding: '8px 14px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'var(--bg-color)', color: 'var(--text-primary)', cursor: 'pointer' }}>
            {text(tx('إعادة المحاولة', "Try again"), 'Retry')}
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
            {cards.map(({ key, label, icon: Icon, suffix, requiresAttempts }) => {
              const value = requiresAttempts && stats.hasAttempts !== true ? null : metric(key);
              return (
                <div key={key} style={panelStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                    <span>{label}</span><Icon size={18} />
                  </div>
                  <div data-testid={`performance-${key}`} style={{ marginTop: '12px', fontSize: '28px', fontWeight: 900, color: 'var(--text-primary)' }}>
                    {format(value)}{value !== null ? suffix : ''}
                  </div>
                </div>
              );
            })}
          </div>
          <p style={{ margin: 0, padding: '14px 18px', borderRadius: '14px', background: 'var(--bg-surface)', color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.7 }}>
            {text(
              tx('دقة النص تقيس مطابقة النص المرسل بالمرجع العثماني الموثق داخل الخادم. النتيجة تدريبية ولا تعتمد الحفظ أو جودة التجويد. العدد الكلي يشمل جميع الجلسات المسجلة، وعدد آخر 7 أيام يستخدم نافذة متحركة. لا تُعرض نسبة دقة قبل وجود محاولة.', "Text accuracy measures how the submitted text matches the verified Uthmani reference on the server. It is practice only and does not approve memorization or tajweed. The total includes all recorded sessions; the 7-day count uses a rolling window. No accuracy is shown before there is an attempt."),
              'Text accuracy compares submitted text with a reference text. The reference is unverified; this score does not certify memorization or tajweed. The total includes all saved sessions; the last 7 days use a rolling window. Accuracy is unavailable until an attempt is recorded.'
            )}
          </p>

          <div style={panelStyle}>
            <h3 style={{ margin: '0 0 14px', fontSize: '17px', color: 'var(--text-primary)' }}>
              {text(tx('سجلات المجموعات', "Group records"), 'Group records')}
            </h3>
            <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)', fontSize: '12px', lineHeight: 1.7 }}>
              {text(tx('تُنسب محاولات الطالب إلى مجموعته الحالية، بما فيها المحاولات السابقة للنقل.', "A student's attempts count toward her current group, including attempts before a move."), 'Learner attempts are attributed to their current group, including attempts recorded before a transfer.')}
            </p>
            {groups.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                {text(tx('لا توجد مجموعات في التقرير.', "No groups in the report."), 'There are no groups in this report.')}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {groups.map(group => (
                  <div key={group.id} style={{ padding: '12px 14px', borderRadius: '14px', background: 'var(--bg-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>{group.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {text(tx('طلاب المجموعة: ', "Group students: "), 'Group learners: ')}{format(recordedNumber(group.membersCount))}
                      </div>
                    </div>
                    <div style={{ textAlign: isRTL ? 'left' : 'right', color: 'var(--text-primary)', fontSize: '13px', lineHeight: 1.8 }}>
                      <div>{text(tx('كل الجلسات: ', "All sessions: "), 'All sessions: ')}{format(recordedNumber(group.totalRecitationSessions))}</div>
                      <div>{text(tx('آخر 7 أيام: ', "Last 7 days: "), 'Last 7 days: ')}{format(recordedNumber(group.totalWeeklySessions))}</div>
                      <div>{text(tx('متوسط مطابقة النص: ', "Average text match: "), 'Average text match: ')}{format(group.hasAttempts === true ? recordedNumber(group.averageAccuracy) : null)}{group.hasAttempts === true && recordedNumber(group.averageAccuracy) !== null ? '%' : ''}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Calculator size={22} style={{ color: 'var(--primary)' }} />
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', color: 'var(--text-primary)' }}>{text(tx('محاكاة افتراضية مستقلة', "Independent what-if simulation"), 'Separate hypothetical calculator')}</h3>
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {text(tx('غيّر الافتراضات لحساب الصفحات والمدة عند الالتزام بـ30 يومًا شهريًا؛ هذه الأرقام من مدخلات المحاكاة.', "Change the assumptions to calculate pages and duration at 30 days a month; these numbers come from the simulation inputs."), 'Change assumptions to calculate pages and time at 30 study days per month; these figures come from the calculator inputs.')}
                </p>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
              {[
                { label: text(tx('عدد الطلاب الافتراضي', "Assumed number of students"), 'Hypothetical learners'), value: simulatedActiveStudents, set: setSimulatedActiveStudents, step: '1' },
                { label: text(tx('صفحات يومية لكل طالب', "Daily pages per student"), 'Daily pages per learner'), value: simulatedDailyPages, set: setSimulatedDailyPages, step: '0.5' },
                { label: text(tx('صفحات متبقية لكل طالب', "Remaining pages per student"), 'Remaining pages per learner'), value: simulatedRemainingPages, set: setSimulatedRemainingPages, step: '1', max: '604' }
              ].map(control => (
                <label key={control.label} style={{ display: 'flex', flexDirection: 'column', gap: '7px', fontSize: '13px', color: 'var(--text-primary)' }}>
                  {control.label}
                  <input
                    type="number" min="0" max={control.max} step={control.step} value={control.value}
                    onChange={event => {
                      const value = Number(event.target.value);
                      const adjusted = control.step === '1' ? Math.round(value) : value;
                      control.set(Number.isFinite(adjusted) ? Math.min(control.max ? Number(control.max) : Number.MAX_SAFE_INTEGER, Math.max(0, adjusted)) : 0);
                    }}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '10px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'var(--bg-color)', color: 'var(--text-primary)' }}
                  />
                </label>
              ))}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', fontSize: '14px', color: 'var(--text-primary)' }}>
              <span>{text(tx('صفحات المجموعة الافتراضية شهريًا: ', "Group pages per month (simulated): "), 'Hypothetical group pages per month: ')}<strong>{format(monthlyHypotheticalPages)}</strong></span>
              <span>{text(tx('مدة إنهاء المتبقي لكل طالب بالأشهر: ', "Months to finish the remainder per student: "), 'Months to finish remaining pages per learner: ')}<strong>{format(monthsPerStudent)}</strong></span>
            </div>
            {monthsPerStudent === null && <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '12px' }}>{text(tx('أدخل عدد طلاب ومعدلًا يوميًا أكبر من صفر لحساب المدة.', "Enter a number of students and a daily rate above zero to calculate the duration."), 'Enter a learner count and daily rate above zero to calculate time.')}</p>}
          </div>
        </>
      )}
    </div>
  );
};
