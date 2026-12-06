import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Users, 
  Key, 
  Copy, 
  Check, 
  Layers, 
  Calendar, 
  Clock, 
  Award, 
  Plus, 
  Share2,
  ChevronLeft
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage, tx } from '../../context/LanguageContext';
import { useTeacherRefresh } from '../../hooks/useTeacherRefresh';
import { fetchWithAuth } from '../../lib/api';

export const TeacherGroupsView = ({ onViewStudentsInGroup }) => {
  const { user } = useAuth();
  const { lang, isRTL } = useLanguage();

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState('');

  const requestVersion = useRef(0);
  const [error, setError] = useState('');
  const fetchGroups = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true); setGroups([]); setError('');
    try {
      if (!user?.uid) return;
      const teacherId = user.uid;
      const res = await fetchWithAuth(`/api/groups?teacherId=${encodeURIComponent(teacherId)}`);
      const data = await res.json();
      if (res.ok && data.success) {
        if (version === requestVersion.current) setGroups(data.groups);
      } else { throw new Error('Group request failed');
      }
    } catch (e) {
      if (version === requestVersion.current) { setGroups([]); setError(tx('تعذر تحميل الحلقات أو انتهت صلاحية الوصول.', "Could not load circles, or access has expired.")); }
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [user?.uid]);
  useTeacherRefresh(fetchGroups);
  useEffect(() => () => { requestVersion.current += 1; }, []);

  const handleCopy = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: '0 0 4px 0', fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {lang === 'ar' ? 'إدارة حلقاتي القرآنية' : 'My Quran Groups'}
          </h2>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)' }}>
            {lang === 'ar' ? 'عرض الحلقات المشرفة عليها ورموز الدعوة المخصصة لكل حلقة' : 'View your supervised groups and their invitation codes'}
          </p>
        </div>
      </div>

      <button data-testid="teacher-groups-refresh" onClick={fetchGroups}>{tx("تحديث الحلقات", "Refresh circles")}</button>
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          {tx("جاري تحميل الحلقات...", "Loading circles...")}
        </div>
      ) : groups.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', background: 'var(--bg-surface)', borderRadius: '18px', border: '1px solid var(--glass-border)' }}>
          <Layers size={40} color="var(--text-secondary)" style={{ margin: '0 auto 12px auto' }} />
          <h4 style={{ margin: '0 0 6px 0', color: 'var(--text-primary)' }}>{tx("لا توجد حلقات مسجلة حالياً", "No circles registered yet")}</h4>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
          {groups.map((group) => (
            <div
              key={group.id}
              style={{
                padding: '24px',
                borderRadius: '22px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--glass-border)',
                boxShadow: 'var(--shadow-soft)',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '14px',
                    background: 'rgba(16, 185, 129, 0.12)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Layers size={22} />
                  </div>
                  <div>
                    <h3 style={{ margin: '0 0 2px 0', fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      {group.name}
                    </h3>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {tx("المعلمة:", "Teacher:")} {group.teacherName}
                    </span>
                  </div>
                </div>

                <span style={{ fontSize: '11px', fontWeight: 700, padding: '4px 10px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.12)', color: 'var(--primary)' }}>
                  {tx("نشطة", "Active")}
                </span>
              </div>

              {group.description && (
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {group.description}
                </p>
              )}

              {/* Group Code Card */}
              <div style={{
                padding: '12px 16px',
                borderRadius: '14px',
                background: 'var(--bg-color)',
                border: '1px dashed var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block' }}>{tx("رمز دعوة الطالبات:", "Student invite code:")}</span>
                  <strong style={{ fontSize: '16px', color: 'var(--primary)', letterSpacing: '1px' }}>{group.code}</strong>
                </div>

                <button
                  onClick={() => handleCopy(group.code)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '10px',
                    background: copiedCode === group.code ? '#10B981' : 'var(--bg-surface)',
                    color: copiedCode === group.code ? '#FFFFFF' : 'var(--text-primary)',
                    border: '1px solid var(--glass-border)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {copiedCode === group.code ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedCode === group.code ? tx('تم النسخ!', "Copied!") : tx('نسخ الرمز', "Copy code")}</span>
                </button>
              </div>

              {/* Group Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', padding: '12px', borderRadius: '12px', background: 'var(--bg-color)' }}>
                <div style={{ textAlign: 'center' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block' }}>{tx("الطالبات", "Students")}</span>
                  <strong data-testid={`teacher-group-count-${group.id}`} style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{group.studentsCount ?? 0}</strong>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block' }}>{tx("المقرر", "Scope")}</span>
                  <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{group.targetJuz || tx('غير محدد', "Not set")}</strong>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block' }}>{tx("الموعد", "Schedule")}</span>
                  <strong style={{ fontSize: '12px', color: 'var(--text-primary)' }}>{group.schedule?.days || tx('غير محدد', "Not set")}</strong>
                </div>
              </div>

              <button
                data-testid={`group-roster-${group.id}`}
                onClick={() => onViewStudentsInGroup && onViewStudentsInGroup(group.id)}
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  background: 'var(--primary-strong)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <Users size={16} />
                <span>{tx("عرض طالبات هذه الحلقة", "View this circle's students")}</span>
              </button>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};
