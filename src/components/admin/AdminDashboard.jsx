import { declaredPages, nextDeclaredPage } from '../../lib/memorization';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Users, 
  BookOpen, 
  Trophy, 
  Search, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw, 
  ShieldCheck, 
  UserCheck, 
  TrendingUp, 
  Layers, 
  GraduationCap, 
  UserX, 
  Sparkles, 
  Eye, 
  BarChart3, 
  Calendar, 
  Check, 
  X,
  ChevronLeft,
  MessageSquare,
  Award,
  Sliders
} from 'lucide-react';
import { useLanguage, tx } from '../../context/LanguageContext';
import { AdminPerformanceDashboard } from './AdminPerformanceDashboard';
import { AdminDistributionView } from './AdminDistributionView';
import { auth } from '../../lib/firebase';
import { fetchWithAuth } from '../../lib/api';
import { AdminExperienceSettings } from './AdminExperienceSettings';
import { AdminCommunityView } from './AdminCommunityView';
import { defaultAvatar } from '../../lib/avatar';
import { arCount } from '../../lib/arabicCount';
export const AdminDashboard = ({ activeAdminTab = 'dashboard', onNavigateTab }) => {
  const { lang, isRTL } = useLanguage();

  const [currentTab, setCurrentTab] = useState(activeAdminTab);
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [usersPage, setUsersPage] = useState({ page: 1, total: 0, totalPages: 1, pageSize: 10, adminCount: 0 });
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [requestedPage, setRequestedPage] = useState(1);
  const usersRequestRef = useRef(0);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  // Set when /api/groups or /api/admin/overview fails, so the dashboard and groups
  // tabs show an error card instead of zeros that look like real numbers. (QA MFT-003)
  const [adminDataError, setAdminDataError] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userFilter, setUserFilter] = useState('all'); // 'all' | 'safar_member' | 'independent' | 'teacher' | 'active' | 'inactive'
  
  // Modals state
  const [selectedUserForProfile, setSelectedUserForProfile] = useState(null);
  const [confirmTeacherModal, setConfirmTeacherModal] = useState(null); // { user, action: 'assign' | 'remove' }
  const [actionFeedback, setActionFeedback] = useState(null);

  useEffect(() => {
    setCurrentTab(activeAdminTab);
  }, [activeAdminTab]);

  useEffect(() => {
    fetchAdminData();
  }, [currentTab]);

  const isUsersTab = currentTab === 'users' || currentTab === 'teachers';
  // The teachers tab hides the filter chips and always lists teachers only.
  const effectiveFilter = currentTab === 'teachers' ? 'teacher' : userFilter;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // A new search, filter or tab starts again from the first page.
  useEffect(() => { setRequestedPage(1); }, [debouncedSearch, effectiveFilter, currentTab]);

  // Each request returns one page of 10 users; search and filters run on the server.
  const fetchUsersPage = useCallback(async () => {
    // Only the latest request may update the list (a slower older response is dropped).
    const requestId = ++usersRequestRef.current;
    setUsersLoading(true);
    setUsersError('');
    try {
      const params = new URLSearchParams({ page: String(requestedPage), filter: effectiveFilter });
      if (debouncedSearch) params.set('search', debouncedSearch);
      const response = await fetchWithAuth(`/api/admin/users?${params}`);
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || 'Failed to load users');
      if (requestId !== usersRequestRef.current) return;
      setUsers(payload.users || []);
      setUsersPage({ page: payload.page, total: payload.total, totalPages: payload.totalPages,
        pageSize: payload.pageSize, adminCount: payload.adminCount });
    } catch (e) {
      if (requestId !== usersRequestRef.current) return;
      console.error('Error loading users page:', e);
      setUsers([]);
      setUsersPage(prev => ({ ...prev, total: 0, totalPages: 1 }));
      setUsersError(tx('تعذر تحميل المستخدمين، حاول مرة أخرى.', "Could not load users, please try again."));
    } finally {
      if (requestId === usersRequestRef.current) setUsersLoading(false);
    }
  }, [requestedPage, effectiveFilter, debouncedSearch]);

  useEffect(() => {
    if (isUsersTab) fetchUsersPage();
  }, [isUsersTab, fetchUsersPage]);

  const fetchAdminData = async () => {
    setLoading(true);
    setAdminDataError(false);
    try {
      const [groupsResponse, overviewResponse] = await Promise.all([
        fetchWithAuth('/api/groups'),
        fetchWithAuth('/api/admin/overview')
      ]);
      const [groupsPayload, overviewPayload] = await Promise.all([
        groupsResponse.json(), overviewResponse.json()
      ]);
      if (!groupsResponse.ok || !overviewResponse.ok || !groupsPayload.success || !overviewPayload.success) {
        throw new Error(groupsPayload.message || overviewPayload.message || 'Failed to load administration data');
      }
      const allGroups = groupsPayload.groups || [];
      setGroups(allGroups);
      setOverview({ stats: overviewPayload.stats, realTimeActivity: overviewPayload.realTimeActivity, growth: overviewPayload.growth || [] });

    } catch (e) {
      console.error('Error loading admin data:', e);
      setOverview(null);
      setGroups([]);
      setAdminDataError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleAction = async () => {
    if (!confirmTeacherModal) return;
    const { user, action } = confirmTeacherModal;

    // Never leave the platform without an administrator, and never demote yourself by accident.
    if (action === 'remove_admin') {
      // adminCount comes from the server, so it counts admins on every page, not just this one.
      const blocked = user.uid === auth.currentUser?.uid
        ? tx('لا يمكنك إلغاء صلاحية الإدارة عن حسابك أنت؛ اطلب ذلك من مشرف آخر.', "You cannot remove admin rights from your own account; ask another admin.")
        : (usersPage.adminCount <= 1 ? 'لا يمكن إلغاء صلاحية آخر مشرف في المنصة؛ رقِّ مشرفًا آخر أولًا.' : '');
      if (blocked) {
        setActionFeedback({ type: 'error', text: blocked });
        setConfirmTeacherModal(null);
        setTimeout(() => setActionFeedback(null), 3500);
        return;
      }
    }

    try {
      let msg;
      if (action === 'assign' || action === 'assign_teacher') msg = `\u062a\u0645 \u062a\u0639\u064a\u064a\u0646 ${user.name} \u0643\u0645\u0639\u0644\u0645\u0629 \u0628\u0646\u062c\u0627\u062d \u0633\u062a\u062d\u062a\u0641\u0638 \u0628\u0635\u0644\u0627\u062d\u064a\u0627\u062a\u0647\u0627 \u0627\u0644\u0633\u0627\u0628\u0642\u0629 \u0627\u064a\u0636\u0627\u064b \uD83C\uDF3F`;
      else if (action === 'assign_admin') msg = `\u062a\u0645\u062a \u062a\u0631\u0642\u064a\u0629 ${user.name} \u0644\u0645\u062f\u064a\u0631 \u0648\u064a\u062d\u062a\u0641\u0638 \u0628\u062c\u0645\u064a\u0639 \u0623\u062f\u0648\u0627\u0631\u0647 \u0627\u0644\u0633\u0627\u0628\u0642\u0629 \u0627\u064a\u0636\u0627\u064b \uD83D\uDC51`;
      else if (action === 'remove_admin') msg = `\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0635\u0644\u0627\u062d\u064a\u0627\u062a \u0627\u0644\u0625\u062f\u0627\u0631\u0629 \u0639\u0646 ${user.name} (\u0623\u062f\u0648\u0627\u0631\u0647 \u0627\u0644\u0623\u062e\u0631\u0649 \u0645\u062d\u0641\u0648\u0638\u0629)`;
      else msg = `\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0635\u0641\u0629 \u0645\u0639\u0644\u0645\u0629 \u0639\u0646 ${user.name} (\u0623\u062f\u0648\u0627\u0631\u0647 \u0627\u0644\u0623\u062e\u0631\u0649 \u0645\u062d\u0641\u0648\u0638\u0629)`;

      {
        // Every role change goes through the server (it also refuses removing the last admin, BUG-007).
        const endpoint = action === 'assign_admin' ? 'assign-admin' : action === 'remove_admin' ? 'remove-admin'
          : action === 'assign' || action === 'assign_teacher' ? 'assign-teacher' : 'remove-teacher';
        const response = await fetchWithAuth(`/api/admin/${endpoint}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uid: user.uid })
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || tx('تعذر تحديث الدور', "Could not update the role"));
      }

      setActionFeedback({ type: 'success', text: msg });
      setConfirmTeacherModal(null);
      fetchAdminData();
      fetchUsersPage();
    } catch (e) {
      console.error(e);
      // The server explains refusals (e.g. last admin); fall back to the generic message.
      setActionFeedback({ type: 'error', text: e?.message || '\u062d\u062f\u062b \u062e\u0637\u0623 \u0623\u062b\u0646\u0627\u0621 \u062a\u0646\u0641\u064a\u0630 \u0627\u0644\u0625\u062c\u0631\u0627\u0621\u060c \u0642\u062f \u0644\u0627 \u062a\u0645\u0644\u0643 \u0627\u0644\u0635\u0644\u0627\u062d\u064a\u0627\u062a' });
    } finally {
      setTimeout(() => setActionFeedback(null), 3500);
    }
  };

  const stats = overview?.stats || {
    totalRegisteredUsers: 0,
    safarMembers: 0,
    teachersCount: 0,
    independentUsers: 0,
    groupsCount: 0
  };

  const realTime = overview?.realTimeActivity || {
    activeToday: 0,
    activeThisWeek: 0,
    newRegistrationsWeek: 0,
    newGroupJoinsWeek: 0,
    activeTeachers: 0,
    activeGroups: 0,
    weeklyActivities: 0,
    monthlyActivities: 0
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      
      {/* Toast Feedback */}
      {actionFeedback && (
        <div style={{
          padding: '12px 18px',
          borderRadius: '14px',
          background: actionFeedback.type === 'success' ? 'rgba(70, 160, 142, 0.15)' : 'rgba(239, 68, 68, 0.15)',
          border: `1px solid ${actionFeedback.type === 'success' ? '#46A08E' : '#EF4444'}`,
          color: actionFeedback.type === 'success' ? '#46A08E' : '#EF4444',
          fontSize: '14px',
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
        }}>
          {actionFeedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
          <span>{actionFeedback.text}</span>
        </div>
      )}

      {/* Admin Sub-Navigation */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid var(--glass-border)',
        paddingBottom: '12px',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '2px' }}>
          {[
            { id: 'dashboard', label: tx('لوحة القيادة', "Dashboard"), icon: BarChart3 },
            { id: 'performance', label: tx('تحليلات الحفظ والإتقان 📊', "Memorization & mastery analytics 📊"), icon: BookOpen },
            { id: 'distribution', label: tx('توزيع الطالبات والانتساب 🌿', "Student distribution & enrollment 🌿"), icon: UserCheck },
            { id: 'users', label: tx('المستخدمون والأدوار', "Users & roles"), icon: Users },
            { id: 'teachers', label: tx('المعلمات', "Teachers"), icon: GraduationCap },
            { id: 'groups', label: tx('المجموعات القرآنية', "Quran circles"), icon: Layers },
            { id: 'analytics', label: tx('التحليلات والنمو', "Analytics & growth"), icon: TrendingUp },
            { id: 'community', label: tx('إدارة المنتدى', "Forum moderation"), icon: MessageSquare },
            { id: 'badges', label: tx('الأوسمة والمكافآت', "Badges & rewards"), icon: Award },
            { id: 'experience', label: tx('ظهور المجتمع والأوسمة', "Community & badge visibility"), icon: Sliders }
          ].map((tab) => {
            const isActive = currentTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setCurrentTab(tab.id);
                  if (onNavigateTab) onNavigateTab(tab.id);
                }}
                style={{
                  padding: '8px 16px',
                  borderRadius: '12px',
                  background: isActive ? 'var(--primary-strong)' : 'var(--bg-surface)',
                  color: isActive ? '#FFFFFF' : 'var(--text-secondary)',
                  border: `1px solid ${isActive ? 'var(--primary)' : 'var(--glass-border)'}`,
                  fontSize: '13.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease'
                }}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          onClick={() => { fetchAdminData(); if (isUsersTab) fetchUsersPage(); }}
          disabled={loading}
          style={{
            padding: '8px 14px',
            borderRadius: '10px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--glass-border)',
            color: 'var(--text-primary)',
            fontSize: '12.5px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>{tx("تحديث الإحصائيات", "Refresh statistics")}</span>
        </button>
      </div>

      {adminDataError && !loading && (currentTab === 'dashboard' || currentTab === 'groups') && (
        <div role="alert" className="glass-card" style={{ padding: '28px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', border: '1px solid rgba(239, 68, 68, 0.35)' }}>
          <AlertTriangle size={32} color="#EF4444" />
          <h3 style={{ margin: 0, fontSize: '17px' }}>{isRTL ? 'تعذر تحميل الإحصائيات' : 'Could not load the statistics'}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
            {isRTL ? 'تحققي من الاتصال ثم أعيدي المحاولة. الأرقام لا تُعرض حتى تصل البيانات الحقيقية.' : 'Check the connection and try again. Numbers stay hidden until real data arrives.'}
          </p>
          <button type="button" className="btn-primary" onClick={fetchAdminData} style={{ minHeight: '44px', padding: '10px 22px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <RefreshCw size={16} />
            {isRTL ? 'إعادة المحاولة' : 'Try again'}
          </button>
        </div>
      )}

      {/* VIEW 1: DASHBOARD OVERVIEW */}
      {currentTab === 'dashboard' && !adminDataError && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          
          {/* Hero Banner */}
          <div style={{
            padding: '24px 28px',
            borderRadius: '24px',
            background: 'linear-gradient(135deg, #22495C 0%, #163849 100%)',
            color: '#FFFFFF',
            border: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255, 255, 255, 0.1)', padding: '4px 12px', borderRadius: '16px', fontSize: '12px', fontWeight: 600, marginBottom: '8px' }}>
              <ShieldCheck size={14} color="#46A08E" /> {tx("مركز إدارة منصة المحفظ القرآنية", "Ma7fath platform admin center")}
            </div>
            <h1 style={{ margin: '0 0 6px 0', fontSize: '24px', fontWeight: 800 }}>
              {tx("نظرة عامة على المنصة والإحصائيات اللحظية 📊", "Platform overview and live statistics 📊")}
            </h1>
            <p style={{ margin: 0, fontSize: '14px', color: '#94A3B8', lineHeight: 1.5 }}>
              {tx("بيانات موثوقة ومحدثة لحظياً تعكس النشاط الفعلي لجميع أعضاء المنصة والمجموعات.", "Reliable, live data reflecting real activity across all members and circles.")}
            </p>
          </div>

          {/* Section 9: Accurate Platform-Wide Statistics */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '14px'
          }}>
            <div style={{ padding: '20px', borderRadius: '20px', background: 'var(--bg-surface)', border: '1px solid var(--glass-border)', boxShadow: 'var(--shadow-soft)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)', fontWeight: 600 }}>{tx("إجمالي المسجلين", "Total registered")}</span>
                <Users size={18} color="#3B82F6" />
              </div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {stats.totalRegisteredUsers.toLocaleString()}
              </div>
              <span style={{ fontSize: '11.5px', color: '#46A08E', fontWeight: 600 }}>{tx("مستخدمين مسجلين بالمنصة", "Users registered on the platform")}</span>
            </div>

            <div style={{ padding: '20px', borderRadius: '20px', background: 'var(--bg-surface)', border: '1px solid var(--glass-border)', boxShadow: 'var(--shadow-soft)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)', fontWeight: 600 }}>{tx("أعضاء الحلقات", "Circle members")}</span>
                <Sparkles size={18} color="#46A08E" />
              </div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#46A08E' }}>
                {stats.safarMembers.toLocaleString()}
              </div>
              <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{tx("منضمون لمجموعات رسمية", "Enrolled in official circles")}</span>
            </div>

            <div style={{ padding: '20px', borderRadius: '20px', background: 'var(--bg-surface)', border: '1px solid var(--glass-border)', boxShadow: 'var(--shadow-soft)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)', fontWeight: 600 }}>{tx("المعلمات والكوادر", "Teachers & staff")}</span>
                <GraduationCap size={18} color="#8B5CF6" />
              </div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#8B5CF6' }}>
                {stats.teachersCount.toLocaleString()}
              </div>
              <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{tx("معلمة معتمدة تشرف على المجموعات", "Approved teachers supervising circles")}</span>
            </div>

            <div style={{ padding: '20px', borderRadius: '20px', background: 'var(--bg-surface)', border: '1px solid var(--glass-border)', boxShadow: 'var(--shadow-soft)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)', fontWeight: 600 }}>{tx("الحفاظ المستقلون", "Independent memorizers")}</span>
                <BookOpen size={18} color="#F59E0B" />
              </div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#F59E0B' }}>
                {stats.independentUsers.toLocaleString()}
              </div>
              <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{tx("يحفظون دون التقيد بمجموعة", "Memorizing without a circle")}</span>
            </div>

            <div style={{ padding: '20px', borderRadius: '20px', background: 'var(--bg-surface)', border: '1px solid var(--glass-border)', boxShadow: 'var(--shadow-soft)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)', fontWeight: 600 }}>{tx("المجموعات القرآنية", "Quran circles")}</span>
                <Layers size={18} color="#06B6D4" />
              </div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#06B6D4' }}>
                {stats.groupsCount.toLocaleString()}
              </div>
              <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{tx("مجموعة نشطة برمز دعوة", "Active circle with an invite code")}</span>
            </div>
          </div>

          {/* Real-Time Activity & Engagement Grid */}
          <div style={{
            padding: '24px',
            borderRadius: '22px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--glass-border)',
            boxShadow: 'var(--shadow-soft)'
          }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
              {tx("مؤشرات التفاعل والنشاط اللحظي (Engagement)", "Engagement indicators (live)")}
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <div style={{ padding: '14px', borderRadius: '14px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
                <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', display: 'block' }}>{tx("النشطون اليوم", "Active today")}</span>
                <strong data-testid="admin-active-today" style={{ fontSize: '20px', color: '#46A08E' }}>{realTime.activeToday.toLocaleString()}</strong>
                <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)', display: 'block' }}>{tx("لديهم نشاط قرآني محفوظ اليوم بتوقيت عمّان", "Have saved Quran activity today (Amman time)")}</span>
              </div>

              <div style={{ padding: '14px', borderRadius: '14px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
                <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', display: 'block' }}>{tx("النشطون هذا الأسبوع", "Active this week")}</span>
                <strong data-testid="admin-active-week" style={{ fontSize: '20px', color: '#3B82F6' }}>{realTime.activeThisWeek.toLocaleString()}</strong>
                <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)', display: 'block' }}>{tx("لديهم نشاط قرآني محفوظ خلال 7 أيام", "Have saved Quran activity in the last 7 days")}</span>
              </div>

              <div style={{ padding: '14px', borderRadius: '14px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
                <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', display: 'block' }}>{tx("تسجيلات جديدة (7 أيام)", "New sign-ups (7 days)")}</span>
                <strong style={{ fontSize: '20px', color: '#8B5CF6' }}>+{realTime.newRegistrationsWeek}</strong>
                <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)', display: 'block' }}>{tx("حساب جديد تم إنشاؤه", "New accounts created")}</span>
              </div>

              <div style={{ padding: '14px', borderRadius: '14px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
                <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', display: 'block' }}>{tx("انضمام لحلقة (7 أيام)", "Circle joins (7 days)")}</span>
                <strong style={{ fontSize: '20px', color: 'var(--primary)' }}>+{realTime.newGroupJoinsWeek}</strong>
                <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)', display: 'block' }}>{tx("عضويات نشطة أُنشئت أو نُقلت خلال 7 أيام", "Active memberships created or moved in the last 7 days")}</span>
              </div>

              <div style={{ padding: '14px', borderRadius: '14px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
                <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', display: 'block' }}>{tx("معلمات نشطات", "Active teachers")}</span>
                <strong style={{ fontSize: '20px', color: '#46A08E' }}>{realTime.activeTeachers} / {stats.teachersCount}</strong>
                <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)', display: 'block' }}>{tx("راجعن جلسة واحدة على الأقل خلال 7 أيام", "Reviewed at least one session in the last 7 days")}</span>
              </div>

              <div style={{ padding: '14px', borderRadius: '14px', background: 'var(--bg-color)', border: '1px solid var(--glass-border)' }}>
                <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', display: 'block' }}>{tx("حلقات نشطة", "Active circles")}</span>
                <strong style={{ fontSize: '20px', color: '#06B6D4' }}>{realTime.activeGroups} / {stats.groupsCount}</strong>
                <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)', display: 'block' }}>{tx("لها طالبة ذات نشاط قرآني خلال 7 أيام", "Have a student with Quran activity in the last 7 days")}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: MEMORIZATION PERFORMANCE & GOAL STATISTICS */}
      {currentTab === 'performance' && (
        <AdminPerformanceDashboard />
      )}

      {/* VIEW: STUDENT DISTRIBUTION & ENROLLMENT REQUESTS */}
      {currentTab === 'distribution' && (
        <AdminDistributionView />
      )}

      {/* VIEW 2: USERS MANAGEMENT & ROLE ASSIGNMENT */}
      {(currentTab === 'users' || currentTab === 'teachers') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h2 style={{ margin: '0 0 4px 0', fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {currentTab === 'teachers' ? tx('سجل المعلمات المعتمدات', "Approved teachers") : tx('إدارة المستخدمين والأدوار', "Users and roles")}
              </h2>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
                {currentTab === 'teachers'
                  ? tx('عرض المعلمات والحلقات التابعة لهن وصلاحيات الإشراف', "Teachers, their circles and supervision rights")
                  : tx('البحث عن أي مستخدم بالاسم أو البريد الإلكتروني وإسناد أو تعديل الأدوار', "Find any user by name or email and assign or change roles")}
              </p>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div style={{
            padding: '16px',
            borderRadius: '18px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--glass-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            {/* Search Input */}
            <div style={{ position: 'relative' }}>
              <Search
                size={18}
                style={{
                  position: 'absolute',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  right: isRTL ? '14px' : 'auto',
                  left: isRTL ? 'auto' : '14px',
                  color: 'var(--text-secondary)'
                }}
              />
              <input
                type="text"
                placeholder={tx("البحث بالاسم أو البريد الإلكتروني...", "Search by name or email...")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 42px',
                  borderRadius: '12px',
                  background: 'var(--bg-color)',
                  border: '1px solid var(--glass-border)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Role & Status Filter Tabs */}
            {currentTab !== 'teachers' && (
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '2px' }}>
                {[
                  { id: 'all', label: tx('الكل', "All") },
                  { id: 'safar_member', label: tx('أعضاء الحلقات 👥', "Circle members 👥") },
                  { id: 'independent', label: tx('حفاظ مستقلون 📖', "Independent memorizers 📖") },
                  { id: 'teacher', label: tx('المعلمات 👩‍🏫', "Teachers 👩‍🏫") },
                  { id: 'active', label: tx('نشطون 🟢', "Active 🟢") },
                  { id: 'inactive', label: tx('غير نشطين 🔴', "Inactive 🔴") }
                ].map((f) => {
                  const isActive = userFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => setUserFilter(f.id)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '16px',
                        background: isActive ? 'var(--primary-strong)' : 'var(--bg-color)',
                        color: isActive ? '#FFFFFF' : 'var(--text-secondary)',
                        border: `1px solid ${isActive ? 'var(--primary)' : 'var(--glass-border)'}`,
                        fontSize: '12.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Users List Table / Cards */}
          {usersLoading && users.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              {tx("جاري جلب البيانات...", "Loading data...")}
            </div>
          ) : usersError ? (
            <div data-testid="admin-users-error" style={{ padding: '24px', textAlign: 'center', color: '#EF4444', background: 'var(--bg-surface)', borderRadius: '18px', border: '1px solid var(--glass-border)' }}>
              {usersError}
            </div>
          ) : users.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', background: 'var(--bg-surface)', borderRadius: '18px', border: '1px solid var(--glass-border)' }}>
              <Users size={40} color="var(--text-secondary)" style={{ margin: '0 auto 12px auto' }} />
              <h4 style={{ margin: '0 0 6px 0', color: 'var(--text-primary)' }}>{tx("لم يتم العثور على أي مستخدمين", "No users found")}</h4>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>{tx("تأكد من صيغة البحث أو الفلتر المختار.", "Check the search text or the selected filter.")}</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {users.map((u) => {
                const isTeacher = u.role === 'teacher' || (u.roles && u.roles.teacher === true);
                const isAdmin = u.role === 'admin' || (u.roles && u.roles.admin === true);
                const isSafar = Boolean(u.isSafarMember);

                return (
                  <div
                    key={u.uid}
                    data-testid={`user-${u.uid}`}
                    style={{
                      padding: '16px 20px',
                      borderRadius: '18px',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--glass-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '14px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: '240px' }}>
                      <img
                        src={u.photoURL || defaultAvatar(u.name)}
                        alt={u.name}
                        style={{ width: '46px', height: '46px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--glass-border)' }}
                      />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <h4 style={{ margin: 0, fontSize: '15.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                            {u.name}
                          </h4>
                          {/* Role Badge */}
                          <span style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '8px',
                            background: isAdmin ? '#EF444415' : (isTeacher ? '#8B5CF618' : '#10B98118'),
                            color: isAdmin ? '#EF4444' : (isTeacher ? '#8B5CF6' : '#46A08E')
                          }}>
                            {isAdmin ? tx('مدير المنصة 👑', "Platform admin 👑") : (isTeacher ? tx('معلمة 👩‍🏫', "Teacher 👩‍🏫") : (isSafar ? tx('عضوة في حلقة 🌸', "Circle member 🌸") : tx('حافظ مستقل 📖', "Independent memorizer 📖")))}
                          </span>
                        </div>

                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {u.email}
                        </div>

                        {isSafar && u.groupName && (
                          <div style={{ fontSize: '11px', color: 'var(--primary)', marginTop: '2px', fontWeight: 600 }}>
                            {tx("الحلقة:", "Circle:")} {u.groupName}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Progress / Activity */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      <div>
                        {tx("تصريح ذاتي:", "Self-declared:")} <strong style={{ color: 'var(--text-primary)' }}>{arCount(declaredPages(u).length, 'page')}</strong>
                      </div>
                      <div>
                        {tx("الحالة:", "Status:")} <span style={{ color: u.status === 'active' ? '#46A08E' : '#F59E0B', fontWeight: 600 }}>{u.status === 'active' ? tx('نشط 🟢', "Active 🟢") : tx('غير نشط هذا الأسبوع 🟡', "Inactive this week 🟡")}</span>
                      </div>
                    </div>

                    {/* Admin Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => setSelectedUserForProfile(u)}
                        style={{
                          padding: '8px 14px',
                          borderRadius: '10px',
                          background: 'var(--bg-color)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--glass-border)',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <Eye size={14} />
                        <span>{tx("الملف", "Profile")}</span>
                      </button>

                      {/* Assign Admin Button */}
                      {!isAdmin ? (
                        <button
                          onClick={() => setConfirmTeacherModal({ user: u, action: 'assign_admin' })}
                          style={{
                            padding: '8px 14px',
                            borderRadius: '10px',
                            background: 'rgba(245, 158, 11, 0.1)',
                            color: '#F59E0B',
                            border: '1px solid rgba(245, 158, 11, 0.25)',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                        >
                          <ShieldCheck size={14} />
                          <span>{tx("ترقية لمدير", "Make admin")}</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirmTeacherModal({ user: u, action: 'remove_admin' })}
                          style={{
                            padding: '8px 14px',
                            borderRadius: '10px',
                            background: 'rgba(239, 68, 68, 0.1)',
                            color: '#EF4444',
                            border: '1px solid rgba(239, 68, 68, 0.25)',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                        >
                          <UserX size={14} />
                          <span>{tx("سحب الإدارة", "Remove admin")}</span>
                        </button>
                      )}

                      {/* Assign or Remove Teacher Button (ONLY if not admin) */}
                      {!isAdmin && (
                        isTeacher ? (
                          <button
                            onClick={() => setConfirmTeacherModal({ user: u, action: 'remove' })}
                            style={{
                              padding: '8px 14px',
                              borderRadius: '10px',
                              background: 'rgba(239, 68, 68, 0.1)',
                              color: '#EF4444',
                              border: '1px solid rgba(239, 68, 68, 0.25)',
                              fontSize: '12.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            <UserX size={14} />
                            <span>{tx("إلغاء صفة معلمة", "Remove teacher role")}</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => setConfirmTeacherModal({ user: u, action: 'assign' })}
                            style={{
                              padding: '8px 14px',
                              borderRadius: '10px',
                              background: 'rgba(139, 92, 246, 0.12)',
                              color: '#8B5CF6',
                              border: '1px solid rgba(139, 92, 246, 0.3)',
                              fontSize: '12.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            <GraduationCap size={14} />
                            <span>{tx("تعيين كمعلمة", "Make teacher")}</span>
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination: 10 users per request, with the total that matches the search and filter */}
          {!usersError && usersPage.total > 0 && (
            <div data-testid="admin-users-pagination" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', fontSize: '13px', color: 'var(--text-secondary)' }}>
              <span data-testid="admin-users-total">
                {tx("عرض", "Showing")} {(usersPage.page - 1) * usersPage.pageSize + 1}–{Math.min(usersPage.page * usersPage.pageSize, usersPage.total)} {tx("من أصل", "of")} <strong style={{ color: 'var(--text-primary)' }}>{usersPage.total}</strong> {tx("مستخدم", "User")}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {[
                  { id: 'prev', label: tx('السابق', "Previous"), target: usersPage.page - 1, disabled: usersPage.page <= 1 },
                  { id: 'next', label: tx('التالي', "Next"), target: usersPage.page + 1, disabled: usersPage.page >= usersPage.totalPages }
                ].map(button => (
                  <React.Fragment key={button.id}>
                    {button.id === 'next' && (
                      <span>{tx("صفحة", "Page")} {usersPage.page} {tx("من", "of")} {usersPage.totalPages}</span>
                    )}
                    <button
                      data-testid={`admin-users-${button.id}`}
                      onClick={() => setRequestedPage(button.target)}
                      disabled={button.disabled || usersLoading}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '10px',
                        background: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--glass-border)',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        minHeight: '40px',
                        cursor: button.disabled || usersLoading ? 'not-allowed' : 'pointer',
                        opacity: button.disabled ? 0.5 : 1
                      }}
                    >
                      {button.label}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: GROUPS MANAGEMENT */}
      {currentTab === 'groups' && !adminDataError && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ margin: '0 0 4px 0', fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {tx("إدارة الحلقات والمجموعات (", "Circles and groups (")}{groups.length} {tx("حلقة)", "circles)")}
              </h2>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
                {tx("قائمة الحلقات المسجلة في منصة المحفظ ورموز الانضمام والمعلمات المشرفات عليها", "Circles registered on Ma7fath, their join codes and supervising teachers")}
              </p>
            </div>
            {/* Group creation lives in the distribution tab; admins look for it here first. */}
            <button
              data-testid="admin-groups-create"
              onClick={() => {
                setCurrentTab('distribution');
                if (onNavigateTab) onNavigateTab('distribution');
              }}
              style={{
                minHeight: '44px',
                padding: '0 18px',
                borderRadius: '12px',
                background: 'var(--primary-strong)',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Layers size={16} />
              <span>{tx("إنشاء حلقة جديدة", "Create a new circle")}</span>
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
            {groups.length === 0 ? (
              <div style={{ color: 'var(--text-secondary)' }}>{tx("لا توجد مجموعات حالياً.", "No groups yet.")}</div>
            ) : (
              groups.map((grp) => (
                <div
                  key={grp.id}
                  data-testid={`group-${grp.id}`}
                  style={{
                    padding: '18px',
                    borderRadius: '18px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--glass-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>{grp.name || tx('بدون اسم', "Untitled")}</h4>
                    <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '8px', background: 'rgba(70, 160, 142, 0.12)', color: 'var(--primary)' }}>
                      {tx("نشطة", "Active")}
                    </span>
                  </div>

                  <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                    {tx("المعلمة:", "Teacher:")} <strong style={{ color: 'var(--text-primary)' }}>{grp.teacherName || tx('غير محدد', "Not set")}</strong>
                  </div>

                  <div style={{ padding: '8px 12px', borderRadius: '10px', background: 'var(--bg-color)', border: '1px dashed var(--primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{tx("رمز الحلقة:", "Circle code:")}</span>
                    <strong style={{ fontSize: '14px', color: 'var(--primary)' }} data-testid="group-code">{grp.code || tx('غير متاح', "N/A")}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    <span data-testid={`admin-group-count-${grp.id}`}>{tx("عدد الطالبات:", "Students:")} {grp.studentsCount ?? 0}</span>
                    <span>{tx("المقرر:", "Scope:")} {grp.targetJuz || tx('غير محدد', "Not set")}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* VIEW 4: ANALYTICS */}
      {currentTab === 'analytics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ padding: '24px', borderRadius: '22px', background: 'var(--bg-surface)', border: '1px solid var(--glass-border)' }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
              {tx("تحليلات النمو والانتظام عبر المنصة", "Growth and consistency analytics")}
            </h3>
            <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 20px 0' }}>
              {tx("معدل نمو المشتركين والتزام الحلقات بتسميع الأوراد اليومية باستخدام محرك الذكاء الاصطناعي الصوتي.", "Subscriber growth and how consistently circles recite their daily wird with the AI voice engine.")}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div style={{ padding: '16px', borderRadius: '16px', background: 'var(--bg-color)' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block' }}>{tx("معدل إكمال الأوراد الأسبوعية", "Weekly wird completion rate")}</span>
                <strong style={{ fontSize: '24px', color: '#46A08E', display: 'block', margin: '4px 0' }}>{tx("غير متاح", "N/A")}</strong>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{tx("لا يوجد سجل موحد للأوراد المكتملة حاليًا", "There is no unified record of completed wirds yet")}</span>
              </div>
              <div style={{ padding: '16px', borderRadius: '16px', background: 'var(--bg-color)' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block' }}>{tx("جلسات التسميع الصوتي شهرياً", "Monthly voice recitation sessions")}</span>
                <strong data-testid="admin-monthly-activities" style={{ fontSize: '24px', color: '#3B82F6', display: 'block', margin: '4px 0' }}>{realTime.monthlyActivities.toLocaleString()}</strong>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{tx("محاولة تسميع محفوظة خلال آخر 30 يومًا", "Saved recitation attempts in the last 30 days")}</span>
              </div>
            </div>
          </div>

          {/* BUG-008: weekly growth from /api/admin/overview (12 weeks, Amman time). */}
          <div style={{ padding: '24px', borderRadius: '22px', background: 'var(--bg-surface)', border: '1px solid var(--glass-border)' }}>
            <h3 style={{ margin: '0 0 4px 0', fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
              {tx("النمو الأسبوعي — آخر 12 أسبوعًا", "Weekly growth — last 12 weeks")}
            </h3>
            <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: '0 0 16px 0' }}>
              {tx("محاولات التسميع المحفوظة، والطالبات اللواتي سمّعن، والحسابات الجديدة، والجلسات المرسلة للمراجعة وما رُوجع منها.", "Saved recitation attempts, students who recited, new accounts, and sessions sent for review and how many were reviewed.")}
            </p>
            {(overview?.growth || []).length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: 0 }}>{tx("لا توجد بيانات نمو بعد.", "No growth data yet.")}</p>
            ) : (() => {
              const growth = overview.growth;
              const maxSessions = Math.max(1, ...growth.map(w => w.sessions));
              return (
                <div style={{ overflowX: 'auto' }}>
                  <table data-testid="admin-growth-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', minWidth: '560px' }}>
                    <thead>
                      <tr style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                        <th style={{ textAlign: 'start', padding: '8px 6px', fontWeight: 600 }}>{tx("الأسبوع من", "Week of")}</th>
                        <th style={{ textAlign: 'start', padding: '8px 6px', fontWeight: 600, width: '40%' }}>{tx("محاولات التسميع", "Recitation attempts")}</th>
                        <th style={{ textAlign: 'end', padding: '8px 6px', fontWeight: 600 }}>{tx("سمّعن", "Reciters")}</th>
                        <th style={{ textAlign: 'end', padding: '8px 6px', fontWeight: 600 }}>{tx("حسابات جديدة", "New accounts")}</th>
                        <th style={{ textAlign: 'end', padding: '8px 6px', fontWeight: 600 }}>{tx("رُوجع / أُرسل", "Reviewed / sent")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {growth.map(week => (
                        <tr key={week.weekStart} style={{ borderTop: '1px solid var(--glass-border)' }}>
                          <td style={{ padding: '8px 6px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{week.weekStart}</td>
                          <td style={{ padding: '8px 6px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ flex: 1, height: '10px', borderRadius: '5px', background: 'var(--bg-color)', overflow: 'hidden' }}>
                                <div style={{ width: `${(week.sessions / maxSessions) * 100}%`, height: '100%', background: '#047857' }} />
                              </div>
                              <span style={{ minWidth: '2.5em', textAlign: 'end', fontVariantNumeric: 'tabular-nums' }}>{week.sessions}</span>
                            </div>
                          </td>
                          <td style={{ padding: '8px 6px', textAlign: 'end', fontVariantNumeric: 'tabular-nums' }}>{week.reciters}</td>
                          <td style={{ padding: '8px 6px', textAlign: 'end', fontVariantNumeric: 'tabular-nums' }}>{week.newUsers}</td>
                          <td style={{ padding: '8px 6px', textAlign: 'end', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{week.reviewed} / {week.submitted}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* VIEW 5: COMMUNITY MODERATION */}
      {currentTab === 'community' && <AdminCommunityView />}

      {/* Badges and section visibility are two views of the same persisted settings. */}
      {currentTab === 'badges' && <AdminExperienceSettings view="badges" />}
      {currentTab === 'experience' && <AdminExperienceSettings view="sections" />}

      {/* MODAL: ASSIGN / REMOVE TEACHER ROLE CONFIRMATION */}
      {confirmTeacherModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(14, 26, 34, 0.75)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '460px',
            background: 'var(--bg-surface)',
            borderRadius: '24px',
            border: '1px solid var(--glass-border)',
            boxShadow: '0 25px 50px rgba(0,0,0,0.3)',
            padding: '24px'
          }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '18px',
              background: confirmTeacherModal.action === 'assign' ? 'rgba(139, 92, 246, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              color: confirmTeacherModal.action === 'assign' ? '#8B5CF6' : '#EF4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px auto'
            }}>
              {confirmTeacherModal.action === 'assign' ? <GraduationCap size={28} /> : <UserX size={28} />}
            </div>

            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', textAlign: 'center', margin: '0 0 8px 0' }}>
              {confirmTeacherModal.action === 'assign_admin' ? tx('ترقية إلى مدير', "Make admin") 
                : confirmTeacherModal.action === 'remove_admin' ? tx('إلغاء صفة الإدارة', "Remove admin role")
                : confirmTeacherModal.action === 'assign' ? tx('إسناد صفة معلمة', "Assign teacher role") 
                : tx('إلغاء صفة معلمة', "Remove teacher role")}
            </h3>

            <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.6, margin: '0 0 20px 0' }}>
              {confirmTeacherModal.action === 'assign_admin'
                ? tx(`هل أنت متأكد من ترقية "${confirmTeacherModal.user.name}" إلى مدير؟ سيملك كامل الصلاحيات.`, `Are you sure you want to make "${confirmTeacherModal.user.name}" an admin? They will have full permissions.`)
                : confirmTeacherModal.action === 'remove_admin'
                ? tx(`هل أنت متأكد من سحب صلاحيات الإدارة من "${confirmTeacherModal.user.name}"؟`, `Are you sure you want to remove admin rights from "${confirmTeacherModal.user.name}"?`)
                : confirmTeacherModal.action === 'assign'
                ? tx(`هل أنت متأكد من تعيين "${confirmTeacherModal.user.name}" كمعلمة؟ ستتمكن المعلمة من إنشاء الحلقات، متابعة الطالبات، وإصدار التقارير.`, `Are you sure you want to make "${confirmTeacherModal.user.name}" a teacher? Teachers can create circles, follow students and issue reports.`)
                : tx(`هل أنت متأكد من إلغاء صفة معلمة عن "${confirmTeacherModal.user.name}"؟ سيعود الحساب إلى طالب/حافظ مستقل.`, `Are you sure you want to remove the teacher role from "${confirmTeacherModal.user.name}"? The account goes back to an independent student.`)}
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setConfirmTeacherModal(null)}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '12px',
                  background: 'var(--bg-color)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--glass-border)',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {tx("إلغاء", "Cancel")}
              </button>

              <button
                onClick={handleRoleAction}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '12px',
                  background: confirmTeacherModal.action === 'assign' ? '#8B5CF6' : '#EF4444',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {tx("تأكيد العملية", "Confirm")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VIEW USER PROFILE */}
      {selectedUserForProfile && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(14, 26, 34, 0.75)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '520px',
            background: 'var(--bg-surface)',
            borderRadius: '24px',
            border: '1px solid var(--glass-border)',
            boxShadow: '0 25px 50px rgba(0,0,0,0.3)',
            padding: '24px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>{tx("ملف المستخدم", "User profile")}</h3>
              <button
                onClick={() => setSelectedUserForProfile(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '18px' }}>
              <img
                src={selectedUserForProfile.photoURL}
                alt={selectedUserForProfile.name}
                style={{ width: '54px', height: '54px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary)' }}
              />
              <div>
                <h4 style={{ margin: '0 0 2px 0', fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {selectedUserForProfile.name}
                </h4>
                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{selectedUserForProfile.email}</div>
                <div style={{ fontSize: '11.5px', color: 'var(--primary)', fontWeight: 600, marginTop: '2px' }}>
                  {tx("الدور:", "Role:")} {selectedUserForProfile.role}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
              <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--bg-color)' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block' }}>{tx("عضوية الحلقات:", "Circle membership:")}</span>
                <strong style={{ fontSize: '13.5px', color: 'var(--text-primary)' }}>
                  {selectedUserForProfile.isSafarMember ? tx('نعم (في حلقة)', "Yes (in a circle)") : tx('حافظ مستقل', "Independent memorizer")}
                </strong>
              </div>
              <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--bg-color)' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block' }}>{tx("الحلقة التابعة:", "Circle:")}</span>
                <strong style={{ fontSize: '13.5px', color: 'var(--text-primary)' }}>
                  {selectedUserForProfile.groupName || tx('لا يوجد', "None")}
                </strong>
              </div>
            </div>

            <button
              onClick={() => setSelectedUserForProfile(null)}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '12px',
                background: 'var(--primary-strong)',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {tx("إغلاق", "Close")}
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
