import { declaredPages, nextDeclaredPage } from '../../lib/memorization';
import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Layers, 
  UserCheck, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  GraduationCap, 
  ArrowRight, 
  Search, 
  Clock, 
  Phone, 
  Mail, 
  BookOpen, 
  RefreshCw,
  Sparkles,
  Check
} from 'lucide-react';
import { useLanguage, tx } from '../../context/LanguageContext';
import { fetchWithAuth } from '../../lib/api';
import { defaultAvatar } from '../../lib/avatar';
import { arCount } from '../../lib/arabicCount';

export const AdminDistributionView = () => {
  const { lang, isRTL } = useLanguage();

  const [requests, setRequests] = useState([]);
  const [students, setStudents] = useState([]);
  const [groups, setGroups] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  // Selected for assignment modal
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [selectedStudentToMove, setSelectedStudentToMove] = useState(null);
  const [targetGroupId, setTargetGroupId] = useState('');
  const [targetTeacherId, setTargetTeacherId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Create Group State
  const [newGroupData, setNewGroupData] = useState({ name: '', teacherId: '', targetJuz: '', description: '' });
  const [showCreateGroup, setShowCreateGroup] = useState(false);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [reqRes, groupsRes, usersRes] = await Promise.all([
        fetchWithAuth('/api/admin/enrollment-requests'),
        fetchWithAuth('/api/groups'),
        fetchWithAuth('/api/admin/users')
      ]);

      const reqData = await reqRes.json();
      const grpData = await groupsRes.json();
      const usrData = await usersRes.json();
      if (!reqRes.ok || !groupsRes.ok || !usersRes.ok || !reqData.success || !grpData.success || !usrData.success) {
        throw new Error(reqData.message || grpData.message || usrData.message || tx('تعذر تحميل بيانات التوزيع', "Could not load distribution data"));
      }

      if (reqData.success) setRequests(reqData.requests || []);
      if (grpData.success) {
        setGroups(grpData.groups || []);
        if (grpData.groups?.length > 0 && !targetGroupId) {
          setTargetGroupId(grpData.groups[0].id);
        }
      }
      if (usrData.success) {
        setStudents(usrData.users?.filter(u => u.role !== 'admin' && !u.roles?.admin && u.role !== 'teacher' && !u.roles?.teacher) || []);
        setTeachers(usrData.users?.filter(u => u.role === 'teacher' || u.roles?.teacher) || []);
      }
    } catch (e) {
      console.error('Failed to load distribution data:', e);
      setFeedback({ type: 'error', text: e.message || (lang === 'ar' ? 'تعذر تحميل البيانات' : 'Could not load data') });
    } finally {
      setLoading(false);
    }
  };

  const handleApproveRequest = async (e) => {
    e.preventDefault();
    if (!selectedRequest || !targetGroupId) return;
    setIsSubmitting(true);

    try {
      const res = await fetchWithAuth('/api/admin/enrollment-requests/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: selectedRequest.id,
          groupId: targetGroupId,
          teacherId: targetTeacherId || null
        })
      });

      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'success', text: data.message });
        setSelectedRequest(null);
        fetchAllData();
      } else {
        setFeedback({ type: 'error', text: data.message || tx('فشلت عملية التعيين', "Assignment failed") });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: tx('تعذر الاتصال بالخادم', "Could not reach the server") });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDistributeStudent = async (e) => {
    e.preventDefault();
    if (!selectedStudentToMove || !targetGroupId) return;
    setIsSubmitting(true);

    try {
      const res = await fetchWithAuth('/api/admin/distribute-student', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentUid: selectedStudentToMove.uid,
          groupId: targetGroupId,
          teacherId: targetTeacherId || null
        })
      });

      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'success', text: data.message });
        setSelectedStudentToMove(null);
        fetchAllData();
      } else {
        setFeedback({ type: 'error', text: data.message || tx('فشل نقل الطالبة', "Could not move the student") });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: tx('تعذر الاتصال بالخادم', "Could not reach the server") });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroupData.name) {
      setFeedback({ type: 'error', text: tx('اسم الحلقة مطلوب', "Circle name is required") });
      return;
    }
    if (!newGroupData.teacherId) {
      setFeedback({ type: 'error', text: tx('اختاري المعلمة المشرفة على الحلقة', "Choose the supervising teacher for the circle") });
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetchWithAuth('/api/admin/groups/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newGroupData)
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'success', text: data.message });
        setNewGroupData({ name: '', teacherId: '', targetJuz: '', description: '' });
        setShowCreateGroup(false);
        fetchAllData();
      } else {
        setFeedback({ type: 'error', text: data.message });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: tx('تعذر الاتصال بالخادم', "Could not reach the server") });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <h2 style={{ margin: '0 0 4px 0', fontSize: '22px', fontWeight: 900, color: 'var(--text-primary)' }}>
            {tx("إدارة وتوزيع الطالبات وطلبات الانتساب 🌿", "Student distribution and enrollment requests 🌿")}
          </h2>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)' }}>
            {tx("توزيع الطالبات على المجموعات والمعلمات حسب المستوى والورد اليومي والمفاضلة الذكية", "Assign students to groups and teachers by level and daily wird")}
          </p>
        </div>

        <button
          onClick={fetchAllData}
          style={{
            padding: '9px 16px',
            borderRadius: '12px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--glass-border)',
            color: 'var(--text-primary)',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <RefreshCw size={15} />
          <span>{tx("تحديث القوائم", "Refresh lists")}</span>
        </button>
      </div>

      {/* Toast Feedback */}
      {feedback && (
        <div style={{
          padding: '12px 18px',
          borderRadius: '14px',
          background: feedback.type === 'success' ? 'rgba(70, 160, 142, 0.12)' : 'rgba(239, 68, 68, 0.12)',
          border: `1px solid ${feedback.type === 'success' ? '#46A08E' : '#EF4444'}`,
          color: feedback.type === 'success' ? '#46A08E' : '#EF4444',
          fontSize: '13.5px',
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Create New Group Section */}
      <div style={{
        padding: '20px',
        borderRadius: '20px',
        background: 'var(--bg-surface)',
        border: '1px solid var(--glass-border)',
        boxShadow: 'var(--shadow-soft)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: showCreateGroup ? '16px' : '0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(70, 160, 142, 0.15)', color: '#46A08E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Layers size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>{tx("إنشاء حلقة جديدة", "Create a new circle")}</h3>
              <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{tx("تأسيس مجموعة للحفظ وتعيين معلمة لها", "Create a memorization group and assign a teacher")}</span>
            </div>
          </div>
          <button onClick={() => setShowCreateGroup(!showCreateGroup)} style={{ padding: '8px 14px', borderRadius: '10px', background: 'var(--primary-strong)', color: '#fff', border: 'none', fontWeight: 700, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            {showCreateGroup ? <Check size={16} /> : <Users size={16} />}
            <span>{showCreateGroup ? tx('إلغاء', "Cancel") : tx('إنشاء حلقة', "Create circle")}</span>
          </button>
        </div>

        {showCreateGroup && (
          <form onSubmit={handleCreateGroup} style={{ display: 'grid', gap: '16px', background: 'var(--bg-color)', padding: '16px', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>{tx("اسم الحلقة *", "Circle name *")}</label>
                <input type="text" value={newGroupData.name} onChange={e => setNewGroupData({...newGroupData, name: e.target.value})} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'var(--bg-surface)', color: 'var(--text-primary)' }} placeholder={tx("مثال: حلقة النور", "e.g. Al-Noor circle")} required />
              </div>
              <div>
                <label htmlFor="create-group-teacher" style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>{tx("المعلمة المشرفة *", "Supervising teacher *")}</label>
                <select id="create-group-teacher" value={newGroupData.teacherId} onChange={e => setNewGroupData({...newGroupData, teacherId: e.target.value})} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'var(--bg-surface)', color: 'var(--text-primary)' }} required>
                  <option value="" disabled>{teachers.length ? tx('اختاري المعلمة', "Choose a teacher") : tx('لا توجد معلمات بعد: عيّني معلمة من «المستخدمون والأدوار»', "No teachers yet: assign one under \"Users & roles\"")}</option>
                  {teachers.map(t => <option key={t.uid} value={t.uid}>{t.name}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>{tx("نطاق الحفظ (مثال: الجزء 30)", "Memorization scope (e.g. Juz 30)")}</label>
                <input type="text" value={newGroupData.targetJuz} onChange={e => setNewGroupData({...newGroupData, targetJuz: e.target.value})} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'var(--bg-surface)', color: 'var(--text-primary)' }} placeholder={tx("مثال: الأجزاء 1-5", "e.g. Juz 1–5")} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>{tx("وصف الحلقة", "Circle description")}</label>
                <input type="text" value={newGroupData.description} onChange={e => setNewGroupData({...newGroupData, description: e.target.value})} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'var(--bg-surface)', color: 'var(--text-primary)' }} placeholder={tx("وصف قصير للحلقة", "Short circle description")} />
              </div>
            </div>
            <button type="submit" disabled={isSubmitting} style={{ padding: '10px', borderRadius: '10px', background: 'var(--primary-strong)', color: '#fff', border: 'none', fontWeight: 700, cursor: isSubmitting ? 'wait' : 'pointer' }}>
              {isSubmitting ? tx('جاري الإنشاء...', "Creating...") : tx('حفظ وإنشاء الحلقة', "Save and create circle")}
            </button>
          </form>
        )}
      </div>

      {/* Section 1: Pending Enrollment Requests */}
      <div style={{
        padding: '20px',
        borderRadius: '20px',
        background: 'var(--bg-surface)',
        border: '1px solid var(--glass-border)',
        boxShadow: 'var(--shadow-soft)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'rgba(245, 158, 11, 0.15)',
              color: '#F59E0B',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Clock size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {tx("طلبات الانتساب الجديدة بانتظار التوزيع (", "New enrollment requests awaiting distribution (")}{requests.filter(r => r.status === 'pending').length})
              </h3>
              <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                {tx("طالبات قدّمن للانضمام إلى منصة المحفظ وبانتظار موافقة وتعيين المشرف العام", "Students who applied to join Ma7fath and are waiting for approval and assignment")}
              </span>
            </div>
          </div>
        </div>

        {requests.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            {tx("لا توجد طلبات انتساب جديدة حالياً", "No new enrollment requests")}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
            {requests.map((req) => {
              const isPending = req.status === 'pending';
              return (
                <div
                  key={req.id}
                  data-testid={`request-${req.id}`}
                  style={{
                    padding: '16px',
                    borderRadius: '16px',
                    background: isPending ? 'var(--bg-color)' : 'rgba(70, 160, 142, 0.05)',
                    border: `1px solid ${isPending ? 'var(--glass-border)' : 'rgba(70, 160, 142, 0.25)'}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {req.name}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {req.email} {req.phone ? `• ${req.phone}` : ''}
                      </div>
                    </div>

                    <span style={{
                      padding: '3px 8px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: 700,
                      background: isPending ? 'rgba(245, 158, 11, 0.15)' : 'rgba(70, 160, 142, 0.15)',
                      color: isPending ? '#D97706' : '#46A08E'
                    }}>
                      {isPending ? tx('بانتظار التوزيع', "Awaiting distribution") : tx('تم التعيين ✅', "Assigned ✅")}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
                    <div style={{ padding: '6px 8px', borderRadius: '8px', background: 'var(--bg-surface)' }}>
                      <span style={{ color: 'var(--text-secondary)', display: 'block' }}>{tx("المحفوظ:", "Memorized:")}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{arCount(req.memorizedJuz, 'juz')} {tx("مصرّح بها في الطلب", "declared in the request")}</strong>
                    </div>
                    <div style={{ padding: '6px 8px', borderRadius: '8px', background: 'var(--bg-surface)' }}>
                      <span style={{ color: 'var(--text-secondary)', display: 'block' }}>{tx("الورد المطلوب:", "Requested wird:")}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{req.dailyGoal}</strong>
                    </div>
                  </div>

                  {req.notes && (
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', background: 'var(--bg-surface)', padding: '8px', borderRadius: '8px' }}>
                      "{req.notes}"
                    </div>
                  )}

                  {isPending ? (
                    <button
                      onClick={() => setSelectedRequest(req)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '10px',
                        background: 'var(--primary-strong)',
                        color: '#FFFFFF',
                        border: 'none',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        marginTop: 'auto'
                      }}
                    >
                      <UserCheck size={16} />
                      <span>{tx("توزيع وتعيين الطالبة الآن 🎯", "Assign the student now 🎯")}</span>
                    </button>
                  ) : (
                    <div style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 700 }}>
                      {tx("عضوة في", "Member of")} {groups.find(group => group.id === req.groupId)?.name || tx('حلقة غير متاحة', "Circle unavailable")} {tx("(المعلمة:", "(Teacher:")} {groups.find(group => group.id === req.groupId)?.teacherName || tx('غير محددة', "Not set")})
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Student Distribution Table */}
      <div style={{
        padding: '20px',
        borderRadius: '20px',
        background: 'var(--bg-surface)',
        border: '1px solid var(--glass-border)',
        boxShadow: 'var(--shadow-soft)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'rgba(70, 160, 142, 0.12)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Layers size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {tx("توزيع الطالبات المسجلات في المنصة (", "Distribute registered students (")}{students.length})
              </h3>
              <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                {tx("نقل أي طالبة بين المجموعات أو إلحاق الطالبات المستقلات بمجموعة في المحفظ", "Move any student between groups, or add independent students to a Ma7fath group")}
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {students.map((st) => (
            <div
              key={st.uid}
              data-testid={`distribution-student-${st.uid}`}
              style={{
                padding: '12px 16px',
                borderRadius: '14px',
                background: 'var(--bg-color)',
                border: '1px solid var(--glass-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img
                  src={st.photoURL || defaultAvatar(st.name)}
                  alt={st.name}
                  style={{ width: '38px', height: '38px', borderRadius: '50%' }}
                />
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {st.name}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    {st.email} • {arCount(declaredPages(st).length, 'page')} {tx("مصرّح بها ذاتيًا", "self-declared")}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ textAlign: isRTL ? 'left' : 'right' }}>
                  <div style={{ fontSize: '12.5px', fontWeight: 700, color: st.groupName ? 'var(--primary)' : 'var(--text-secondary)' }}>
                    {st.groupName ? st.groupName : tx('مستخدمة مستقلة (غير منضمة)', "Independent user (not in a circle)")}
                  </div>
                  {st.teacherName && (
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                      {tx("المعلمة:", "Teacher:")} {st.teacherName}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => setSelectedStudentToMove(st)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '10px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--glass-border)',
                    color: 'var(--text-primary)',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span>{st.groupName ? tx('نقل لمجموعة أخرى', "Move to another group") : tx('إلحاق بمجموعة', "Add to a group")}</span>
                  <ArrowRight size={14} style={{ transform: isRTL ? 'rotate(180deg)' : 'none' }} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Assignment Modal (For Request Approval or Student Movement) */}
      {(selectedRequest || selectedStudentToMove) && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '16px'
        }}>
          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--glass-border)',
            borderRadius: '24px',
            width: '100%',
            maxWidth: '460px',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
            direction: isRTL ? 'rtl' : 'ltr'
          }}>
            <h3 style={{ margin: '0 0 6px 0', fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
              {selectedRequest ? tx('توزيع طلب الانتساب على مجموعة', "Assign enrollment request to a group") : tx('نقل وتوزيع الطالبة', "Move and assign student")}
            </h3>
            <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
              {tx("الطالبة:", "Student:")} <strong>{selectedRequest?.name || selectedStudentToMove?.name}</strong>
            </p>

            <form onSubmit={selectedRequest ? handleApproveRequest : handleDistributeStudent} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label htmlFor="distribution-target-group" style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                  {tx("اختر المجموعة المستهدفة:", "Choose the target group:")}
                </label>
                <select
                  id="distribution-target-group"
                  value={targetGroupId}
                  onChange={(e) => setTargetGroupId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '12px',
                    border: '1px solid var(--glass-border)',
                    background: 'var(--bg-color)',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.teacherName || tx('معلمة معتمدة', "Approved teacher")}) - {g.studentsCount ?? 0} {tx("طالبة", "Student")}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                  {tx("المعلمة المشرفة (اختياري، يتبع المجموعة افتراضياً):", "Supervising teacher (optional, follows the group by default):")}
                </label>
                <select
                  value={targetTeacherId}
                  onChange={(e) => setTargetTeacherId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '12px',
                    border: '1px solid var(--glass-border)',
                    background: 'var(--bg-color)',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                >
                  <option value="">{tx("نفس معلمة المجموعة الافتراضية", "Same as the group's teacher")}</option>
                  {teachers.map((t) => (
                    <option key={t.uid} value={t.uid}>
                      {t.name} ({t.email})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRequest(null);
                    setSelectedStudentToMove(null);
                  }}
                  style={{
                    flex: 1,
                    padding: '10px',
                    borderRadius: '12px',
                    background: 'var(--bg-color)',
                    border: '1px solid var(--glass-border)',
                    color: 'var(--text-secondary)',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {tx("إلغاء", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    flex: 2,
                    padding: '10px',
                    borderRadius: '12px',
                    background: 'var(--primary-strong)',
                    color: '#FFFFFF',
                    border: 'none',
                    fontWeight: 800,
                    cursor: isSubmitting ? 'wait' : 'pointer',
                    boxShadow: '0 4px 12px rgba(70, 160, 142, 0.25)'
                  }}
                >
                  {isSubmitting ? tx('جاري التوزيع...', "Assigning...") : tx('تأكيد التوزيع والحفظ 🌿', "Confirm and save 🌿")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
