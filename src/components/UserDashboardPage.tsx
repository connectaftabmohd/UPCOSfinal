import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Newspaper,
  Phone,
  Save,
  ShieldCheck,
  User
} from 'lucide-react';
import {
  authService,
  evaluatePasswordStrength,
  UP_DEPARTMENTS,
  UP_DISTRICTS,
  UP_EMPLOYEE_TYPES
} from '../services/authService';
import { PageView, UserProfile } from '../types';

interface UserDashboardPageProps {
  user: UserProfile;
  initialTab?: 'overview' | 'edit' | 'password';
  onTabChange?: (tab: 'overview' | 'edit' | 'password') => void;
  onUserUpdated: (user: UserProfile) => void;
  onLogout: () => Promise<void> | void;
  onNavigate: (view: PageView) => void;
}

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export const UserDashboardPage: React.FC<UserDashboardPageProps> = ({
  user,
  initialTab = 'overview',
  onTabChange,
  onUserUpdated,
  onLogout,
  onNavigate
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'edit' | 'password'>(initialTab);

  // Edit profile state
  const [fullName, setFullName] = useState(user.name || '');
  const [mobile, setMobile] = useState(user.mobile || '');
  const [district, setDistrict] = useState(user.district || UP_DISTRICTS[0]);
  const [department, setDepartment] = useState(user.department || '');
  const [employeeType, setEmployeeType] = useState(user.employeeType || user.designation || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Change password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setFullName(user.name || '');
    setMobile(user.mobile || '');
    setDistrict(user.district || UP_DISTRICTS[0]);
    setDepartment(user.department || '');
    setEmployeeType(user.employeeType || (user.designation !== 'आउटसोर्सिंग कर्मचारी' ? user.designation : '') || '');
  }, [user]);

  const switchTab = (tab: 'overview' | 'edit' | 'password') => {
    setActiveTab(tab);
    setProfileMsg(null);
    setPasswordMsg(null);
    if (onTabChange) onTabChange(tab);
  };

  // Calculate Profile Completion Status
  const completionItems = [
    { label: 'Full Name', done: Boolean(user.name && user.name.trim().length >= 2) },
    { label: 'Registered Email', done: Boolean(user.email && user.email.includes('@')) },
    { label: 'Mobile Number', done: INDIAN_MOBILE_REGEX.test((user.mobile || '').replace(/\D/g, '').slice(-10)) },
    { label: 'UP District', done: Boolean(user.district && user.district.trim()) },
    { label: 'Department (Optional)', done: Boolean(user.department && user.department.trim()) },
    { label: 'Employee Type (Optional)', done: Boolean((user.employeeType || user.designation || '').trim()) }
  ];
  const completedCount = completionItems.filter((item) => item.done).length;
  const completionPct = Math.round((completedCount / completionItems.length) * 100);

  const savedPostsCount = user.savedPostIds?.length || 0;
  const savedOrdersCount = user.savedOrderIds?.length || 0;
  const savedNewsCount = user.savedNewsIds?.length || 0;
  const passwordStrength = evaluatePasswordStrength(newPassword);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);

    const cleanName = fullName.trim();
    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);

    if (cleanName.length < 2) {
      setProfileMsg({ type: 'error', text: 'Full Name must be at least 2 characters.' });
      return;
    }
    if (cleanMobile && !INDIAN_MOBILE_REGEX.test(cleanMobile)) {
      setProfileMsg({
        type: 'error',
        text: 'Enter a valid 10-digit Indian mobile number (starts with 6-9).'
      });
      return;
    }

    setProfileSaving(true);
    const res = await authService.updateProfile({
      name: cleanName,
      mobile: cleanMobile || undefined,
      district,
      department: department.trim(),
      employeeType: employeeType.trim(),
      designation: employeeType.trim() || 'आउटसोर्सिंग कर्मचारी'
    });
    setProfileSaving(false);

    if (!res.success || !res.user) {
      setProfileMsg({ type: 'error', text: res.error || 'Could not update profile.' });
      return;
    }

    onUserUpdated(res.user);
    setProfileMsg({ type: 'success', text: 'Profile updated successfully and synced to your account.' });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (!passwordStrength.valid) {
      setPasswordMsg({
        type: 'error',
        text: 'Password must be at least 6 characters with letters and numbers (or 8+ characters).'
      });
      return;
    }
    if (newPassword.trim() !== confirmPassword.trim()) {
      setPasswordMsg({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }

    setPasswordSaving(true);
    const res = await authService.changePassword(newPassword.trim());
    setPasswordSaving(false);

    if (!res.success) {
      setPasswordMsg({ type: 'error', text: res.error || 'Unable to update password.' });
      return;
    }

    setNewPassword('');
    setConfirmPassword('');
    setPasswordMsg({
      type: 'success',
      text: 'Password changed successfully. Use your new password next time you sign in.'
    });
  };

  const handleLogoutClick = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await onLogout();
    setLoggingOut(false);
  };

  return (
    <section className="min-h-[75vh] bg-slate-100/70 py-6 sm:py-10 px-3 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Welcome & Account Hero Banner */}
        <div className="bg-gradient-to-br from-slate-950 via-blue-950 to-blue-900 rounded-2xl text-white p-5 sm:p-8 shadow-lg border border-blue-900/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-4">
              <div className="relative shrink-0">
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-amber-400 shadow-md"
                />
                {user.isVerified && (
                  <span
                    className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold ring-2 ring-blue-950"
                    title="Verified Email Account"
                  >
                    ✓
                  </span>
                )}
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 bg-amber-400/15 border border-amber-400/30 px-2.5 py-0.5 rounded-md">
                    Member Dashboard
                  </span>
                  {user.isVerified ? (
                    <span className="text-[11px] font-semibold text-emerald-200 bg-emerald-500/20 border border-emerald-400/30 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      Verified
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-blue-200 bg-white/10 px-2 py-0.5 rounded-md">
                      Active Account
                    </span>
                  )}
                </div>

                <h1 className="text-xl sm:text-2xl font-bold tracking-tight truncate">
                  Welcome, {user.name}
                </h1>
                <p className="text-xs sm:text-sm text-blue-200 flex flex-wrap items-center gap-x-3 gap-y-1">
                  {user.email && <span className="truncate">{user.email}</span>}
                  {user.district && <span>• {user.district}</span>}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => switchTab('edit')}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/15 transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-amber-300" />
                <span>Edit Profile</span>
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogoutClick}
                className="px-4 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-semibold transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {loggingOut ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
                <span>Logout</span>
              </button>
            </div>
          </div>

          {/* Navigation Tabs inside Dashboard */}
          <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => switchTab('overview')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-white/10 text-blue-100 hover:bg-white/20'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>User Profile &amp; Overview</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('edit')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'edit'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-white/10 text-blue-100 hover:bg-white/20'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('password')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'password'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-white/10 text-blue-100 hover:bg-white/20'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Change Password</span>
            </button>
          </div>
        </div>

        {/* Profile Completion Status Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Profile Completion Status</h2>
              <p className="text-xs text-slate-500">
                Complete your department and employee type details for better portal personalization.
              </p>
            </div>
            <span className="text-sm font-extrabold text-blue-900 bg-blue-50 border border-blue-200 px-3 py-1 rounded-lg self-start sm:self-auto">
              {completionPct}% Complete
            </span>
          </div>

          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                completionPct === 100
                  ? 'bg-emerald-600'
                  : completionPct >= 66
                  ? 'bg-blue-700'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${completionPct}%` }}
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {completionItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (!item.done) switchTab('edit');
                }}
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border inline-flex items-center gap-1.5 ${
                  item.done
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100 cursor-pointer'
                }`}
              >
                <CheckCircle2 className={`w-3 h-3 ${item.done ? 'text-emerald-600' : 'text-amber-500'}`} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content Area */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Account & Profile Information */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <User className="w-4 h-4 text-blue-800" />
                  <span>Registered Profile Details</span>
                </h2>
                <button
                  type="button"
                  onClick={() => switchTab('edit')}
                  className="text-xs font-semibold text-blue-800 hover:underline cursor-pointer"
                >
                  Update Details
                </button>
              </div>

              <dl className="divide-y divide-slate-100 text-sm">
                <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <dt className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>Full Name</span>
                  </dt>
                  <dd className="font-semibold text-slate-900">{user.name}</dd>
                </div>

                <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <dt className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>Registered Email</span>
                  </dt>
                  <dd className="font-semibold text-slate-900 break-all">
                    {user.email || 'Not provided'}
                  </dd>
                </div>

                <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <dt className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>Mobile Number</span>
                  </dt>
                  <dd className="font-semibold text-slate-900 font-mono">
                    {user.mobile || 'Not provided'}
                  </dd>
                </div>

                <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <dt className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>District</span>
                  </dt>
                  <dd className="font-semibold text-slate-900">{user.district || 'Not specified'}</dd>
                </div>

                <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <dt className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>Department</span>
                  </dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {user.department?.trim() ? user.department : 'Not specified'}
                  </dd>
                </div>

                <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <dt className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                    <span>Employee Type</span>
                  </dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {user.employeeType?.trim() || user.designation || 'Not specified'}
                  </dd>
                </div>

                <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <dt className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Member Since</span>
                  </dt>
                  <dd className="font-semibold text-slate-700">{user.joinedDate || 'Active'}</dd>
                </div>
              </dl>
            </div>

            {/* Quick Actions & Saved Summary */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-emerald-700" />
                  <span>Saved &amp; Quick Links</span>
                </h2>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="block text-lg font-extrabold text-blue-900">{savedPostsCount}</span>
                    <span className="text-[11px] text-slate-500">Forum Posts</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="block text-lg font-extrabold text-amber-600">{savedOrdersCount}</span>
                    <span className="text-[11px] text-slate-500">Gov Orders</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="block text-lg font-extrabold text-emerald-600">{savedNewsCount}</span>
                    <span className="text-[11px] text-slate-500">News Updates</span>
                  </div>
                </div>

                <div className="space-y-2 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'news-list' })}
                    className="w-full p-3 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-between font-semibold text-slate-700 cursor-pointer transition"
                  >
                    <span className="flex items-center gap-2">
                      <Newspaper className="w-4 h-4 text-emerald-600" />
                      <span>Latest UP Outsourcing Vacancies &amp; News</span>
                    </span>
                    <span className="text-slate-400">→</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'gov-orders' })}
                    className="w-full p-3 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-between font-semibold text-slate-700 cursor-pointer transition"
                  >
                    <span className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-700" />
                      <span>Browse Shasanadesh (Government Orders)</span>
                    </span>
                    <span className="text-slate-400">→</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate({ type: 'talk-corner' })}
                    className="w-full p-3 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-between font-semibold text-slate-700 cursor-pointer transition"
                  >
                    <span className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-amber-600" />
                      <span>UP Employee Community Discussions</span>
                    </span>
                    <span className="text-slate-400">→</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Account Security</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Keep your password updated to protect your account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => switchTab('password')}
                  className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-bold border border-blue-200 transition shrink-0 cursor-pointer"
                >
                  Change Password
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'edit' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 shadow-xs max-w-2xl">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-slate-900">Edit Profile Information</h2>
              <p className="text-xs text-slate-500 mt-1">
                Changes are saved directly to your Supabase account profile.
              </p>
            </div>

            {profileMsg && (
              <div
                role={profileMsg.type === 'error' ? 'alert' : 'status'}
                className={`mb-4 p-3.5 rounded-xl border text-xs font-medium flex items-start gap-2.5 ${
                  profileMsg.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {profileMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <span>{profileMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label htmlFor="dash-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Registered Email (Read-only)
                </label>
                <input
                  id="dash-email"
                  type="email"
                  value={user.email || ''}
                  disabled
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-sm text-slate-500 cursor-not-allowed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="dash-fullname" className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="dash-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 focus:border-blue-800 focus:ring-2 focus:ring-blue-900/15 outline-none transition"
                  />
                </div>

                <div>
                  <label htmlFor="dash-mobile" className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="dash-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 focus:border-blue-800 focus:ring-2 focus:ring-blue-900/15 outline-none transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="dash-district" className="block text-xs font-semibold text-slate-700 mb-1">
                    District (UP)
                  </label>
                  <select
                    id="dash-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium text-slate-800 focus:border-blue-800 focus:ring-2 focus:ring-blue-900/15 outline-none transition"
                  >
                    {UP_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="dash-department" className="block text-xs font-semibold text-slate-700 mb-1">
                    Department (Optional)
                  </label>
                  <select
                    id="dash-department"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium text-slate-800 focus:border-blue-800 focus:ring-2 focus:ring-blue-900/15 outline-none transition"
                  >
                    <option value="">-- Not Specified (Optional) --</option>
                    {UP_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="dash-employee-type" className="block text-xs font-semibold text-slate-700 mb-1">
                  Employee Type (Optional)
                </label>
                <select
                  id="dash-employee-type"
                  value={employeeType}
                  onChange={(e) => setEmployeeType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium text-slate-800 focus:border-blue-800 focus:ring-2 focus:ring-blue-900/15 outline-none transition"
                >
                  <option value="">-- Not Specified (Optional) --</option>
                  {UP_EMPLOYEE_TYPES.map((typeOption) => (
                    <option key={typeOption} value={typeOption}>
                      {typeOption}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => switchTab('overview')}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
                >
                  {profileSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{profileSaving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === 'password' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 shadow-xs max-w-xl">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-slate-900">Change Account Password</h2>
              <p className="text-xs text-slate-500 mt-1">
                Update your authentication password securely through Supabase Auth.
              </p>
            </div>

            {passwordMsg && (
              <div
                role={passwordMsg.type === 'error' ? 'alert' : 'status'}
                className={`mb-4 p-3.5 rounded-xl border text-xs font-medium flex items-start gap-2.5 ${
                  passwordMsg.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {passwordMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <span>{passwordMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label htmlFor="dash-new-password" className="block text-xs font-semibold text-slate-700 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="dash-new-password"
                    type={showNewPwd ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="Min 6 chars (letters + numbers)"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 focus:border-blue-800 focus:ring-2 focus:ring-blue-900/15 outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd((p) => !p)}
                    aria-label={showNewPwd ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="dash-confirm-password" className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="dash-confirm-password"
                    type={showConfirmPwd ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="Re-enter new password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 focus:border-blue-800 focus:ring-2 focus:ring-blue-900/15 outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPwd((p) => !p)}
                    aria-label={showConfirmPwd ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {newPassword.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-600">Password Strength:</span>
                    <span
                      className={`font-bold ${
                        ['text-slate-500', 'text-rose-600', 'text-amber-600', 'text-blue-700', 'text-emerald-700'][
                          passwordStrength.score
                        ]
                      }`}
                    >
                      {passwordStrength.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1.5 rounded-full transition-colors ${
                          passwordStrength.score >= level
                            ? ['bg-slate-200', 'bg-rose-500', 'bg-amber-500', 'bg-blue-500', 'bg-emerald-600'][
                                passwordStrength.score
                              ]
                            : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => switchTab('overview')}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
                >
                  {passwordSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <KeyRound className="w-4 h-4" />
                  )}
                  <span>{passwordSaving ? 'Updating...' : 'Update Password'}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
};
