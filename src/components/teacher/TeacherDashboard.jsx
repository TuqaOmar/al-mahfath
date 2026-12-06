import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Activity, AlertTriangle, Layers, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage, tx } from '../../context/LanguageContext';
import { useTeacherRefresh } from '../../hooks/useTeacherRefresh';
import { fetchWithAuth } from '../../lib/api';

const Card = ({ testId, label, value, detail }) => <div style={{ padding: 18, borderRadius: 18, background: 'var(--bg-surface)', border: '1px solid var(--glass-border)' }}>
  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</div>
  <div data-testid={testId} style={{ marginTop: 8, fontSize: 28, fontWeight: 800 }}>{value}</div>
  <div style={{ marginTop: 5, fontSize: 11, color: 'var(--text-secondary)' }}>{detail}</div>
</div>;

export const TeacherDashboard = ({ onOpenStudentProfile, onViewAllStudents, onViewGroups }) => {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const requestVersion = useRef(0);
  const load = useCallback(async () => {
    const version = ++requestVersion.current;
    setData(null); setError('');
    try {
      if (!user?.uid) return;
      const response = await fetchWithAuth('/api/teacher/' + encodeURIComponent(user.uid) + '/dashboard');
      const body = await response.json();
      if (!response.ok || !body.success) throw new Error(body.message || tx('تعذر تحميل لوحة المعلم', "Could not load the teacher dashboard"));
      if (version === requestVersion.current) setData(body);
    } catch (error) { if (version === requestVersion.current) { setData(null); setError(error.message); } }
  }, [user?.uid]);
  useTeacherRefresh(load);
  useEffect(() => () => { requestVersion.current += 1; }, []);

  if (error) return <div data-testid="teacher-dashboard-error">{error}</div>;
  if (!data) return <div data-testid="teacher-dashboard-loading">{tx("جارٍ تحميل بيانات الحلقات…", "Loading circle data…")}</div>;
  const { stats, groups = [], studentsWhoNeedAttention = [], recentActivities = [] } = data;
  const groupSummary = groups.length ? groups.map(group => `${group.name}: ${group.studentsCount ?? group.membersCount ?? 0}`).join(tx('، ', ", ")) : tx('لا توجد حلقات معيّنة', "No circles assigned");
  return <div data-testid="teacher-dashboard" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
    <section style={{ padding: 24, borderRadius: 22, background: 'linear-gradient(135deg,#064E3B,#047857)', color: 'white' }}>
      <h1 style={{ margin: 0 }}>{lang === 'ar' ? `مرحبًا ${user?.name || tx('بالمعلم', "to the teacher")}` : `Welcome, ${user?.name || 'teacher'}`}</h1>
      <p>{tx("البيانات التالية تخص العضويات النشطة في حلقاتك فقط.", "The data below covers active memberships in your circles only.")}</p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button data-testid="teacher-students-button" onClick={() => onViewAllStudents?.('all')} style={{ padding: '8px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.35)', background: 'rgba(255,255,255,0.15)', color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>{tx("سجل طلابي (", "My students (")}{stats.studentsCount})</button>
        <button data-testid="teacher-groups-button" onClick={() => onViewGroups?.()} style={{ padding: '8px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.35)', background: 'rgba(255,255,255,0.15)', color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>{tx("حلقاتي (", "My circles (")}{stats.groupsCount})</button>
        <button data-testid="teacher-dashboard-refresh" onClick={load} style={{ ...{ padding: '8px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.35)', background: 'rgba(255,255,255,0.15)', color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer' }, background: 'transparent' }}>{tx("تحديث لوحة المعلم", "Refresh teacher dashboard")}</button>
      </div>
    </section>
    <div data-testid="teacher-group-summary" style={{ padding: 14, borderRadius: 14, background: 'var(--bg-surface)', color: 'var(--text-secondary)' }}><Layers size={16} /> {groupSummary}</div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 14 }}>
      <Card testId="teacher-students-count" label={tx("الطلاب النشطون", "Active students")} value={stats.studentsCount} detail={tx("الطلاب المسجّلون حاليًا في حلقاتك.", "Students currently enrolled in your circles.")} />
      <Card testId="teacher-active-week" label={tx("طلاب تدربوا آخر 7 أيام", "Students who practiced in the last 7 days")} value={stats.activeThisWeek} detail={tx("طلاب فريدون لديهم جلسة تدريب محفوظة في آخر 7 أيام.", "Unique students with a saved practice session in the last 7 days.")} />
      <Card testId="teacher-weekly-commitment" label={tx("نسبة الطلاب النشطين", "Active student rate")} value={stats.weeklyCommitment == null ? 'غير متاح' : `${stats.weeklyCommitment}%`} detail={tx("نسبة من تدرّب هذا الأسبوع من طلابك؛ تظهر عند وجود طلاب.", "Share of your students who practiced this week; shown when you have students.")} />
      <Card testId="teacher-practice-sessions" label={tx("محاولات التدريب آخر 7 أيام", "Practice attempts, last 7 days")} value={stats.weeklyPracticeSessions} detail={tx("عدد الجلسات التدريبية، ولا تمثل حفظًا معتمدًا.", "Number of practice sessions; not approved memorization.")} />
      <Card testId="teacher-pending-reviews" label={tx("مراجعات معلقة", "Pending reviews")} value={stats.pendingReviews} detail={tx("جلسات أرسلها طلاب هذا المعلم للمراجعة.", "Sessions this teacher's students sent for review.")} />
      <Card testId="teacher-attention-count" label={tx("بحاجة لمتابعة", "Needs follow-up")} value={stats.needsAttentionCount} detail={tx("لديهم نشاط سابق لكن لا محاولة خلال آخر 7 أيام.", "They have earlier activity but no attempt in the last 7 days.")} />
    </div>
    <section style={{ padding: 20, borderRadius: 18, background: 'var(--bg-surface)', border: '1px solid var(--glass-border)' }}>
      <h3><AlertTriangle size={18} /> {tx("المتابعة", "Follow-up")}</h3>
      {!studentsWhoNeedAttention.length ? <p data-testid="teacher-attention-empty">{tx("لا توجد حالات تستند إلى بيانات كافية.", "No cases backed by enough data.")}</p> :
        studentsWhoNeedAttention.map(student => <button key={student.uid} onClick={() => onOpenStudentProfile?.(student.uid)} style={{ display: 'block', width: '100%', margin: '8px 0', padding: '10px 14px', borderRadius: 12, border: '1px solid var(--glass-border)', background: 'var(--bg-color)', color: 'var(--text-primary)', textAlign: 'start', cursor: 'pointer' }}><strong>{student.name}</strong>: {student.attentionReason}</button>)}
    </section>
    <section style={{ padding: 20, borderRadius: 18, background: 'var(--bg-surface)', border: '1px solid var(--glass-border)' }}>
      <h3><Activity size={18} /> {tx("أحدث محاولات التدريب", "Latest practice attempts")}</h3>
      {!recentActivities.length ? <p data-testid="teacher-activity-empty">{tx("لا توجد محاولات تدريب خلال آخر 7 أيام.", "No practice attempts in the last 7 days.")}</p> :
        recentActivities.map(item => <div key={item.id} style={{ padding: 10, borderBottom: '1px solid var(--glass-border)' }}><Users size={14} /> <strong>{item.studentName}</strong> — {item.action} <small>{item.time}</small></div>)}
    </section>
  </div>;
};
