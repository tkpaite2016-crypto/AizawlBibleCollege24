import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard, Users, Bell, BookOpen, FileText,
  Plus, Trash2, Check, X, AlertCircle,
  MessageSquare, Upload, Loader, Mail, GraduationCap, Award,
  ShieldCheck, UserCheck, AlertTriangle, Pencil, Download,
  CreditCard, Settings, Save, Ban, Shield, Palette, Search,
  ExternalLink, Eye, EyeOff, Camera,
} from 'lucide-react';
import { supabase, Profile, Notice, Teacher, SiteSetting, ContactMessage, Download as DownloadType, Photo, type Application } from '../lib/supabase';
import { THEMES } from '../lib/themes';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/Toast';

type Tab = 'overview' | 'users' | 'students' | 'graduated' | 'faculty' | 'admins' | 'notices' | 'applications' | 'downloads' | 'certificates' | 'settings' | 'payment' | 'messages';

type GraduationForm = {
  userId: string;
  userName: string;
  course: string;
  completionDate: string;
  pataRegNo: string;
};

type ConfirmConfig = {
  title: string;
  message: string;
  detail?: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
};

type ChristmasDisplaySettings = {
  santaSize: number;
  reindeerSize: number;
  giftSize: number;
  snowflakeSize: number;
  snowDensity: number;
  flightSpeed: number;
};

const DEFAULT_CHRISTMAS_DISPLAY: ChristmasDisplaySettings = {
  santaSize: 150,
  reindeerSize: 144,
  giftSize: 15,
  snowflakeSize: 10,
  snowDensity: 34,
  flightSpeed: 22,
};

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ElementType; color: string }) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <p className="text-2xl font-serif font-bold text-navy-900">{value}</p>
        <p className="text-slate-500 text-sm">{label}</p>
      </div>
    </div>
  );
}

function InfoField({ label, value, fullWidth }: { label: string; value: string | null; fullWidth?: boolean }) {
  return (
    <div className={fullWidth ? 'sm:col-span-2' : ''}>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="font-medium text-navy-900">{value || '—'}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const { profile: adminProfile } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('overview');
  const [users, setUsers] = useState<Profile[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [downloads, setDownloads] = useState<DownloadType[]>([]);
  const [, setPhotos] = useState<Photo[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSetting[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [boardMembers, setBoardMembers] = useState<{ id: string; name: string; designation: string | null; photo_url: string | null; display_order: number }[]>([]);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    total_users: 0, total_students: 0, total_admins: 0, total_faculty: 0,
    total_finance: 0, total_graduated: 0, total_banned: 0,
    pending_applications: 0, unread_messages: 0,
  });

  // Role-based themes
  const [roleThemes, setRoleThemes] = useState({
    theme_role_admin: 'royal-gold',
    theme_role_faculty: 'emerald',
    theme_role_student: 'classic',
    theme_role_standard: 'classic',
    theme_role_finance: 'sterling',
    theme_graduated: 'crimson',
    theme_banned: 'restricted',
  });
  const [roleThemesSaving, setRoleThemesSaving] = useState(false);
  const [roleThemesSaveSuccess, setRoleThemesSaveSuccess] = useState(false);

  // Transaction visibility
  // Transaction visibility moved to user Profile page

  // Graduated tab search
  const [graduatedSearch, setGraduatedSearch] = useState('');

  // Certificate management
  const [certSearch, setCertSearch] = useState('');
  const [certSearchField, setCertSearchField] = useState<'all' | 'name' | 'year' | 'id' | 'date'>('all');
  const [certEditing, setCertEditing] = useState<Profile | null>(null);
  const [certEditForm, setCertEditForm] = useState({ certificate_id: '', course: '', completion_date: '', pata_reg_no: '' });
  const [certSaving, setCertSaving] = useState(false);

  // Student search
  const [studentSearch, setStudentSearch] = useState('');

  // Site image settings
  const [settingsError, setSettingsError] = useState('');
  const [settingsSuccess, setSettingsSuccess] = useState(false);
  const [settingUploading, setSettingUploading] = useState<string | null>(null);

  // Hero opacity
  const [heroOpacity, setHeroOpacity] = useState(0.5);
  const [heroOpacitySaving, setHeroOpacitySaving] = useState(false);

  // Greeting
  const [greetingEnabled, setGreetingEnabled] = useState(true);
  const [greetingName, setGreetingName] = useState('');
  const [greetingTitle, setGreetingTitle] = useState('');
  const [greetingImageUrl, setGreetingImageUrl] = useState('');
  const [greetingImageUploading, setGreetingImageUploading] = useState(false);
  const [greetingSaving, setGreetingSaving] = useState(false);
  const [greetingSuccess, setGreetingSuccess] = useState(false);

  // Christmas theme
  const [christmasEnabled, setChristmasEnabled] = useState(false);
  const [christmasSnow, setChristmasSnow] = useState(true);
  const [christmasGameEnabled, setChristmasGameEnabled] = useState(true);
  const [christmasDisplay, setChristmasDisplay] = useState(DEFAULT_CHRISTMAS_DISPLAY);
  const [christmasSaving, setChristmasSaving] = useState(false);

  // Notice form
  const [showNoticeForm, setShowNoticeForm] = useState(false);
  const [noticeForm, setNoticeForm] = useState({
    title: '', content: '', category: 'general', priority: 'medium', expires_at: '', image_url: '',
  });
  const [savingNotice, setSavingNotice] = useState(false);
  const [editingNotice, setEditingNotice] = useState<Notice | null>(null);
  const [noticeImageUploading, setNoticeImageUploading] = useState(false);

  // Teacher form
  const [showTeacherForm, setShowTeacherForm] = useState(false);
  const [teacherForm, setTeacherForm] = useState({
    full_name: '', qualification: '', subject_in_charge: '', address: '', bio: '',
    photo_url: '', is_current: true, display_order: 0, joined_at: '', left_at: '',
  });
  const [savingTeacher, setSavingTeacher] = useState(false);
  const [teacherPhotoUploading, setTeacherPhotoUploading] = useState(false);

  // Download form
  const [showDownloadForm, setShowDownloadForm] = useState(false);
  const [downloadForm, setDownloadForm] = useState({
    title: '', description: '', category: 'general', semester: '', is_active: true,
  });
  const [downloadFile, setDownloadFile] = useState<File | null>(null);
  const [savingDownload, setSavingDownload] = useState(false);
  const [viewingDownload, setViewingDownload] = useState<DownloadType | null>(null);
  const [downloadEditForm, setDownloadEditForm] = useState({ title: '', description: '', category: 'general' as DownloadType['category'], semester: '', is_active: true });
  const [downloadEditSaving, setDownloadEditSaving] = useState(false);

  // Board members
  const [showBoardMemberForm, setShowBoardMemberForm] = useState(false);
  const [boardMemberForm, setBoardMemberForm] = useState({ name: '', designation: '', photo_url: '', display_order: 0 });
  const [savingBoardMember, setSavingBoardMember] = useState(false);
  const [boardPhotoUploading, setBoardPhotoUploading] = useState(false);
  const [editingBoardMember, setEditingBoardMember] = useState<{ id: string; name: string; designation: string | null; photo_url: string | null; display_order: number } | null>(null);
  const [boardEditForm, setBoardEditForm] = useState({ name: '', designation: '', photo_url: '', display_order: 0 });
  const [savingBoardEdit, setSavingBoardEdit] = useState(false);
  const [boardEditPhotoUploading, setBoardEditPhotoUploading] = useState(false);

  // Graduation modal
  const [showGraduationModal, setShowGraduationModal] = useState(false);
  const [graduationForm, setGraduationForm] = useState<GraduationForm | null>(null);
  const [processingGraduation, setProcessingGraduation] = useState(false);
  const [graduationError, setGraduationError] = useState('');

  // Application preview
  const [viewingApplication, setViewingApplication] = useState<Application | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewNotesSaving, setReviewNotesSaving] = useState(false);

  // Confirm modal
  const [confirmConfig, setConfirmConfig] = useState<ConfirmConfig | null>(null);

  // Payment settings
  const [razorpayEnabled, setRazorpayEnabled] = useState(false);
  const [razorpayKeyId, setRazorpayKeyId] = useState('');
  const [razorpayKeySecret, setRazorpayKeySecret] = useState('');
  const [razorpayWebhookSecret, setRazorpayWebhookSecret] = useState('');
  const [paymentSettingsSaving, setPaymentSettingsSaving] = useState(false);
  const [paymentSettingsSuccess, setPaymentSettingsSuccess] = useState(false);

  // Run once on mount: loads all dashboard data; loadData is defined below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    const [
      { data: usersData },
      { data: noticesData },
      { data: teachersData },
      { data: appsData },
      { data: dlData },
      { data: photosData },
      { data: settingsData },
      { data: messagesData },
      { data: boardData },
    ] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('notices').select('*').order('created_at', { ascending: false }),
      supabase.from('teachers').select('*').order('display_order'),
      supabase.from('applications').select('*').order('submitted_at', { ascending: false }),
      supabase.from('downloads').select('*').order('created_at', { ascending: false }),
      supabase.from('photos').select('*').order('created_at', { ascending: false }),
      supabase.from('site_settings').select('*'),
      supabase.from('contact_messages').select('*').order('submitted_at', { ascending: false }),
      supabase.from('board_members').select('*').order('display_order'),
    ]);

    const u = usersData ?? [];
    const s = settingsData ?? [];

    setUsers(u);
    setNotices(noticesData ?? []);
    setTeachers(teachersData ?? []);
    setApplications(appsData ?? []);
    setDownloads(dlData ?? []);
    setPhotos(photosData ?? []);
    setSiteSettings(s);
    setContactMessages(messagesData ?? []);
    setBoardMembers(boardData ?? []);

    // Compute stats
    setStats({
      total_users: u.length,
      total_students: u.filter((x) => x.role === 'student').length,
      total_admins: u.filter((x) => x.role === 'admin').length,
      total_faculty: u.filter((x) => x.role === 'faculty').length,
      total_finance: u.filter((x) => x.role === 'finance').length,
      total_graduated: u.filter((x) => x.graduated).length,
      total_banned: u.filter((x) => x.is_banned).length,
      pending_applications: (appsData ?? []).filter((a) => a.status === 'pending').length,
      unread_messages: (messagesData ?? []).filter((m) => !m.is_read).length,
    });

    // Load site settings values
    const getSetting = (key: string) => s.find((x) => x.setting_key === key)?.setting_value ?? '';
    setHeroOpacity(parseFloat(getSetting('home_hero_opacity') || '0.5'));
    setGreetingEnabled(getSetting('principal_greeting_enabled') !== 'false');
    setGreetingName(getSetting('principal_greeting_name'));
    setGreetingTitle(getSetting('principal_greeting_title'));
    setGreetingImageUrl(getSetting('principal_greeting_image'));
    setChristmasEnabled(getSetting('christmas_theme_enabled') === 'true');
    setChristmasSnow(getSetting('christmas_theme_snow') !== 'false');
    setChristmasGameEnabled(getSetting('christmas_game_enabled') !== 'false');
    setChristmasDisplay({
      santaSize: Number(getSetting('christmas_santa_size')) || DEFAULT_CHRISTMAS_DISPLAY.santaSize,
      reindeerSize: Number(getSetting('christmas_reindeer_size')) || DEFAULT_CHRISTMAS_DISPLAY.reindeerSize,
      giftSize: Number(getSetting('christmas_gift_size')) || DEFAULT_CHRISTMAS_DISPLAY.giftSize,
      snowflakeSize: Number(getSetting('christmas_snowflake_size')) || DEFAULT_CHRISTMAS_DISPLAY.snowflakeSize,
      snowDensity: Number(getSetting('christmas_snow_density')) || DEFAULT_CHRISTMAS_DISPLAY.snowDensity,
      flightSpeed: Number(getSetting('christmas_flight_speed')) || DEFAULT_CHRISTMAS_DISPLAY.flightSpeed,
    });

    // Razorpay
    setRazorpayEnabled(getSetting('razorpay_enabled') === 'true');
    setRazorpayKeyId(getSetting('razorpay_key_id'));
    setRazorpayKeySecret(getSetting('razorpay_key_secret'));
    setRazorpayWebhookSecret(getSetting('razorpay_webhook_secret'));

    // Role themes
    const loadedThemes = { ...roleThemes };
    const themeKeys = Object.keys(loadedThemes) as (keyof typeof loadedThemes)[];
    for (const key of themeKeys) {
      const val = getSetting(key);
      if (val) loadedThemes[key] = val;
    }
    setRoleThemes(loadedThemes);

    setLoading(false);
  }

  // ── Role themes ──────────────────────────────────────────────
  async function saveRoleThemes() {
    setRoleThemesSaving(true);
    setRoleThemesSaveSuccess(false);
    for (const [key, value] of Object.entries(roleThemes)) {
      await supabase.from('site_settings').update({ setting_value: value }).eq('setting_key', key);
    }
    setSiteSettings((prev) => prev.map((s) => {
      const k = s.setting_key as keyof typeof roleThemes;
      if (k in roleThemes) return { ...s, setting_value: roleThemes[k] };
      return s;
    }));
    // Apply to users who have no personal theme
    const roleMap: Record<string, string> = {
      admin: roleThemes.theme_role_admin, faculty: roleThemes.theme_role_faculty,
      student: roleThemes.theme_role_student, standard: roleThemes.theme_role_standard,
      finance: roleThemes.theme_role_finance,
    };
    for (const [role, themeId] of Object.entries(roleMap)) {
      await supabase.from('profiles').update({ profile_theme: themeId }).eq('role', role).is('profile_theme', null);
    }
    await supabase.from('profiles').update({ profile_theme: roleThemes.theme_graduated }).eq('graduated', true).is('profile_theme', null);
    await supabase.from('profiles').update({ profile_theme: roleThemes.theme_banned }).eq('is_banned', true).is('profile_theme', null);
    setUsers((prev) => prev.map((u) => {
      if (u.profile_theme) return u;
      let t = 'classic';
      if (u.graduated) t = roleThemes.theme_graduated;
      else if (u.is_banned) t = roleThemes.theme_banned;
      else if (u.role === 'admin') t = roleThemes.theme_role_admin;
      else if (u.role === 'faculty') t = roleThemes.theme_role_faculty;
      else if (u.role === 'student') t = roleThemes.theme_role_student;
      else if (u.role === 'standard') t = roleThemes.theme_role_standard;
      else if (u.role === 'finance') t = roleThemes.theme_role_finance;
      return { ...u, profile_theme: t };
    }));
    setRoleThemesSaving(false);
    setRoleThemesSaveSuccess(true);
    setTimeout(() => setRoleThemesSaveSuccess(false), 3000);
  }

  // ── Certificate management ───────────────────────────────────
  function getCertificateId(u: Profile): string {
    if (u.certificate_id) return u.certificate_id;
    const year = u.completion_date ? new Date(u.completion_date).getFullYear() : new Date().getFullYear();
    return `ABC-${year}-${u.id.slice(0, 8).toUpperCase()}`;
  }

  function getCertYear(u: Profile): number {
    return u.completion_date ? new Date(u.completion_date).getFullYear() : new Date().getFullYear();
  }

  const filteredCerts = users.filter((u) => u.graduated).filter((u) => {
    if (!certSearch.trim()) return true;
    const q = certSearch.toLowerCase().trim();
    const certId = getCertificateId(u).toLowerCase();
    const year = String(getCertYear(u));
    const dateStr = u.completion_date ? new Date(u.completion_date).toLocaleDateString('en-IN') : '';
    switch (certSearchField) {
      case 'name': return (u.full_name ?? '').toLowerCase().includes(q);
      case 'year': return year.includes(q);
      case 'id': return certId.includes(q);
      case 'date': return dateStr.includes(q);
      default: return (u.full_name ?? '').toLowerCase().includes(q) || year.includes(q) || certId.includes(q) || dateStr.includes(q) || (u.email ?? '').toLowerCase().includes(q);
    }
  });

  async function saveCertEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!certEditing) return;
    setCertSaving(true);
    const { data, error } = await supabase
      .from('profiles')
      .update({
        certificate_id: certEditForm.certificate_id || null,
        course: certEditForm.course || null,
        completion_date: certEditForm.completion_date || null,
        pata_reg_no: certEditForm.pata_reg_no || null,
      })
      .eq('id', certEditing.id)
      .select()
      .single();
    if (error) {
      toast.error('Failed to save certificate edit', error.message);
    } else if (data) {
      setUsers((prev) => prev.map((u) => u.id === data.id ? data : u));
      setCertEditing(null);
    }
    setCertSaving(false);
  }

  // ── Site image upload ────────────────────────────────────────
  async function uploadSiteImage(settingKey: string, file: File) {
    setSettingUploading(settingKey);
    setSettingsError('');
    setSettingsSuccess(false);
    const ext = file.name.split('.').pop();
    const fileName = `site/${settingKey}_${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('photos').upload(fileName, file, { upsert: true });
    if (upErr) { setSettingsError(upErr.message); setSettingUploading(null); return; }
    const { data: { publicUrl } } = supabase.storage.from('photos').getPublicUrl(fileName);
    const { error: dbErr } = await supabase.from('site_settings').upsert({ setting_key: settingKey, setting_value: publicUrl }, { onConflict: 'setting_key' });
    if (dbErr) { setSettingsError(dbErr.message); setSettingUploading(null); return; }
    setSiteSettings((prev) => prev.map((s) => s.setting_key === settingKey ? { ...s, setting_value: publicUrl } : s));
    setSettingUploading(null);
    setSettingsSuccess(true);
    setTimeout(() => setSettingsSuccess(false), 2500);
  }

  // ── Hero opacity ─────────────────────────────────────────────
  async function saveHeroOpacity() {
    setHeroOpacitySaving(true);
    await supabase.from('site_settings').upsert({ setting_key: 'home_hero_opacity', setting_value: String(heroOpacity) }, { onConflict: 'setting_key' });
    setSiteSettings((prev) => {
      const exists = prev.find((s) => s.setting_key === 'home_hero_opacity');
      if (exists) return prev.map((s) => s.setting_key === 'home_hero_opacity' ? { ...s, setting_value: String(heroOpacity) } : s);
      return [...prev, { id: crypto.randomUUID(), setting_key: 'home_hero_opacity', setting_value: String(heroOpacity), created_at: new Date().toISOString(), updated_at: new Date().toISOString() } as SiteSetting];
    });
    setHeroOpacitySaving(false);
  }

  // ── Greeting ─────────────────────────────────────────────────
  async function saveGreeting() {
    setGreetingSaving(true);
    const updates = [
      { key: 'principal_greeting_enabled', value: greetingEnabled ? 'true' : 'false' },
      { key: 'principal_greeting_name', value: greetingName },
      { key: 'principal_greeting_title', value: greetingTitle },
    ];
    for (const u of updates) {
      await supabase.from('site_settings').upsert({ setting_key: u.key, setting_value: u.value }, { onConflict: 'setting_key' });
    }
    setGreetingSaving(false);
    setGreetingSuccess(true);
    setTimeout(() => setGreetingSuccess(false), 2500);
  }

  async function uploadGreetingImage(file: File) {
    setGreetingImageUploading(true);
    const ext = file.name.split('.').pop();
    const fileName = `site/greeting_${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('photos').upload(fileName, file, { upsert: true });
    if (error) { setGreetingImageUploading(false); return; }
    const { data: { publicUrl } } = supabase.storage.from('photos').getPublicUrl(fileName);
    setGreetingImageUrl(publicUrl);
    await supabase.from('site_settings').upsert({ setting_key: 'principal_greeting_image', setting_value: publicUrl }, { onConflict: 'setting_key' });
    setGreetingImageUploading(false);
  }

  // ── Christmas theme ──────────────────────────────────────────
  async function saveChristmasTheme(nextEnabled: boolean, nextSnow: boolean, nextGame: boolean = christmasGameEnabled) {
    setChristmasSaving(true);
    const updates = [
      { setting_key: 'christmas_theme_enabled', setting_value: nextEnabled ? 'true' : 'false' },
      { setting_key: 'christmas_theme_snow', setting_value: nextSnow ? 'true' : 'false' },
      { setting_key: 'christmas_game_enabled', setting_value: nextGame ? 'true' : 'false' },
      { setting_key: 'christmas_santa_size', setting_value: String(christmasDisplay.santaSize) },
      { setting_key: 'christmas_reindeer_size', setting_value: String(christmasDisplay.reindeerSize) },
      { setting_key: 'christmas_gift_size', setting_value: String(christmasDisplay.giftSize) },
      { setting_key: 'christmas_snowflake_size', setting_value: String(christmasDisplay.snowflakeSize) },
      { setting_key: 'christmas_snow_density', setting_value: String(christmasDisplay.snowDensity) },
      { setting_key: 'christmas_flight_speed', setting_value: String(christmasDisplay.flightSpeed) },
    ];
    const { error } = await supabase.from('site_settings').upsert(updates, { onConflict: 'setting_key' });
    if (error) {
      toast.error('Failed to save Christmas theme', error.message);
    } else {
      setSiteSettings((prev) => {
        const updated = new Map(prev.map((s) => [s.setting_key, s]));
        for (const setting of updates) {
          const existing = updated.get(setting.setting_key);
          if (existing) updated.set(setting.setting_key, { ...existing, setting_value: setting.setting_value });
          else updated.set(setting.setting_key, {
            id: crypto.randomUUID(), setting_type: 'text' as const, description: null,
            created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...setting,
          } as SiteSetting);
        }
        return [...updated.values()];
      });
      toast.success('Christmas theme settings saved');
    }
    setChristmasSaving(false);
  }

  // ── User CRUD ────────────────────────────────────────────────
  function getEffectiveTheme(u: Profile): string {
    if (u.profile_theme) return u.profile_theme;
    if (u.graduated) return roleThemes.theme_graduated;
    if (u.is_banned) return roleThemes.theme_banned;
    if (u.role === 'admin') return roleThemes.theme_role_admin;
    if (u.role === 'faculty') return roleThemes.theme_role_faculty;
    if (u.role === 'student') return roleThemes.theme_role_student;
    if (u.role === 'standard') return roleThemes.theme_role_standard;
    if (u.role === 'finance') return roleThemes.theme_role_finance;
    return 'classic';
  }

  async function updateUserRole(userId: string, role: string) {
    await supabase.from('profiles').update({ role: role as Profile['role'] }).eq('id', userId);
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, role: role as Profile['role'] } : u));
  }

  async function updateUserTheme(userId: string, theme: string) {
    await supabase.from('profiles').update({ profile_theme: theme }).eq('id', userId);
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, profile_theme: theme } : u));
  }

  async function updateUserCourse(userId: string, course: string) {
    await supabase.from('profiles').update({ course: course || null }).eq('id', userId);
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, course: course || null } : u));
  }

  async function updateUserYear(userId: string, year: string) {
    await supabase.from('profiles').update({ student_year: year as Profile['student_year'] || null }).eq('id', userId);
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, student_year: year as Profile['student_year'] } : u));
  }

  async function updateUserPataRegNo(userId: string, pataRegNo: string) {
    await supabase.from('profiles').update({ pata_reg_no: pataRegNo || null }).eq('id', userId);
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, pata_reg_no: pataRegNo || null } : u));
  }

  async function updateUserAbNumber(userId: string, abNumber: string) {
    await supabase.from('profiles').update({ ab_number: abNumber || null }).eq('id', userId);
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, ab_number: abNumber || null } : u));
  }

  async function updateFacultyOrder(userId: string, order: number) {
    await supabase.from('profiles').update({ display_order: order }).eq('id', userId);
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, display_order: order } : u));
  }

  async function banUser(userId: string) {
    await supabase.from('profiles').update({ is_banned: true }).eq('id', userId);
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, is_banned: true } : u));
  }

  async function unbanUser(userId: string) {
    await supabase.from('profiles').update({ is_banned: false }).eq('id', userId);
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, is_banned: false } : u));
  }

  async function deleteUser(userId: string) {
    const { error } = await supabase.functions.invoke('delete-user-auth', { body: { userId } });
    if (error) {
      toast.error('Failed to delete user', error.message);
      setConfirmConfig(null);
      return;
    }
    await supabase.from('profiles').delete().eq('id', userId);
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    setConfirmConfig(null);
    toast.success('User deleted');
  }

  function confirmBanUser(u: Profile) {
    setConfirmConfig({
      title: 'Ban User',
      message: `Are you sure you want to ban ${u.full_name || u.email}?`,
      confirmLabel: 'Ban User', danger: true,
      onConfirm: () => { banUser(u.id); setConfirmConfig(null); },
    });
  }

  function confirmDeleteUser(u: Profile) {
    setConfirmConfig({
      title: 'Delete User',
      message: `Permanently delete ${u.full_name || u.email}? This cannot be undone.`,
      detail: 'All their data will be removed.',
      confirmLabel: 'Delete User', danger: true,
      onConfirm: () => deleteUser(u.id),
    });
  }

  // ── Graduation ───────────────────────────────────────────────
  function openGraduationModal(u: Profile) {
    setGraduationForm({
      userId: u.id,
      userName: u.full_name || u.email || 'User',
      course: u.course || '',
      completionDate: u.completion_date || new Date().toISOString().split('T')[0],
      pataRegNo: u.pata_reg_no || '',
    });
    setGraduationError('');
    setShowGraduationModal(true);
  }

  async function processGraduation(e: React.FormEvent) {
    e.preventDefault();
    if (!graduationForm) return;
    setProcessingGraduation(true);
    setGraduationError('');
    try {
      const { data: user } = await supabase.from('profiles').select('*').eq('id', graduationForm.userId).single();
      if (!user) throw new Error('User not found');

      // Generate certificate
      // Mark as graduated
      const { error } = await supabase.from('profiles').update({
        graduated: true,
        completion_date: graduationForm.completionDate,
        pata_reg_no: graduationForm.pataRegNo || null,
        course: graduationForm.course || user.course,
      }).eq('id', graduationForm.userId);
      if (error) throw error;

      setUsers((prev) => prev.map((u) => u.id === graduationForm.userId ? {
        ...u, graduated: true,
        completion_date: graduationForm.completionDate,
        pata_reg_no: graduationForm.pataRegNo || null,
        course: graduationForm.course || u.course,
      } : u));
      setShowGraduationModal(false);
      setGraduationForm(null);
    } catch (err: unknown) {
      setGraduationError(err instanceof Error ? err.message : 'Failed to process graduation');
    }
    setProcessingGraduation(false);
  }

  async function revokeGraduation(userId: string) {
    await supabase.from('profiles').update({ graduated: false, completion_date: null, certificate_url: null }).eq('id', userId);
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, graduated: false, completion_date: null, certificate_url: null } : u));
    setConfirmConfig(null);
  }

  // ── Notices ──────────────────────────────────────────────────
  async function uploadNoticeImage(file: File): Promise<string | null> {
    setNoticeImageUploading(true);
    const ext = file.name.split('.').pop();
    const fileName = `notices/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('photos').upload(fileName, file, { upsert: true });
    if (error) { setNoticeImageUploading(false); return null; }
    const { data: { publicUrl } } = supabase.storage.from('photos').getPublicUrl(fileName);
    setNoticeImageUploading(false);
    return publicUrl;
  }

  async function saveNotice(e: React.FormEvent) {
    e.preventDefault();
    setSavingNotice(true);
    const payload = {
      title: noticeForm.title, content: noticeForm.content,
      category: noticeForm.category as Notice['category'],
      priority: noticeForm.priority as Notice['priority'],
      expires_at: noticeForm.expires_at || null,
      image_url: noticeForm.image_url || null,
      author_id: adminProfile?.id || null, is_published: true,
    };
    if (editingNotice) {
      const { data, error } = await supabase.from('notices').update(payload).eq('id', editingNotice.id).select().single();
      if (error) {
        toast.error('Failed to update notice', error.message);
      } else {
        if (data) setNotices((prev) => prev.map((n) => n.id === editingNotice.id ? data : n));
        toast.success('Notice updated', `"${noticeForm.title}" has been updated successfully.`);
      }
    } else {
      const { data, error } = await supabase.from('notices').insert(payload).select().single();
      if (error) {
        toast.error('Failed to create notice', error.message);
      } else {
        if (data) setNotices((prev) => [data, ...prev]);
        toast.success('Notice created', `"${noticeForm.title}" has been published.`);
      }
    }
    setNoticeForm({ title: '', content: '', category: 'general', priority: 'medium', expires_at: '', image_url: '' });
    setEditingNotice(null);
    setShowNoticeForm(false);
    setSavingNotice(false);
  }

  async function deleteNotice(id: string) {
    const notice = notices.find((n) => n.id === id);
    const { error } = await supabase.from('notices').delete().eq('id', id);
    if (error) {
      toast.error('Failed to delete notice', error.message);
      return;
    }
    setNotices((prev) => prev.filter((n) => n.id !== id));
    setConfirmConfig(null);
    toast.success('Notice deleted', notice ? `"${notice.title}" has been deleted.` : 'The notice has been deleted.');
  }

  async function toggleNoticePublished(notice: Notice) {
    const { data, error } = await supabase.from('notices').update({ is_published: !notice.is_published }).eq('id', notice.id).select().single();
    if (error) {
      toast.error('Failed to toggle visibility', error.message);
      return;
    }
    if (data) setNotices((prev) => prev.map((n) => n.id === notice.id ? data : n));
    toast.success(notice.is_published ? 'Notice hidden' : 'Notice published', `"${notice.title}" is now ${notice.is_published ? 'hidden from public view' : 'visible to everyone'}.`);
  }

  // ── Teachers ─────────────────────────────────────────────────
  async function uploadTeacherPhoto(file: File): Promise<string | null> {
    setTeacherPhotoUploading(true);
    const ext = file.name.split('.').pop();
    const path = `faculty/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('photos').upload(path, file, { upsert: true });
    if (error) { setTeacherPhotoUploading(false); return null; }
    const { data: { publicUrl } } = supabase.storage.from('photos').getPublicUrl(path);
    setTeacherPhotoUploading(false);
    return publicUrl;
  }

  async function saveTeacher(e: React.FormEvent) {
    e.preventDefault();
    setSavingTeacher(true);
    const payload = {
      full_name: teacherForm.full_name,
      qualification: teacherForm.qualification || null,
      subject_in_charge: teacherForm.subject_in_charge || null,
      address: teacherForm.address || null,
      bio: teacherForm.bio || null,
      photo_url: teacherForm.photo_url || null,
      is_current: teacherForm.is_current,
      display_order: teacherForm.display_order,
      joined_at: teacherForm.joined_at || null,
      left_at: teacherForm.left_at || null,
    };
    const { data } = await supabase.from('teachers').insert(payload).select().single();
    if (data) setTeachers((prev) => [...prev, data]);
    setTeacherForm({ full_name: '', qualification: '', subject_in_charge: '', address: '', bio: '', photo_url: '', is_current: true, display_order: 0, joined_at: '', left_at: '' });
    setShowTeacherForm(false);
    setSavingTeacher(false);
  }

  async function deleteTeacher(id: string) {
    await supabase.from('teachers').delete().eq('id', id);
    setTeachers((prev) => prev.filter((t) => t.id !== id));
    setConfirmConfig(null);
  }

  async function updateTeacherOrder(id: string, order: number) {
    await supabase.from('teachers').update({ display_order: order }).eq('id', id);
    setTeachers((prev) =>
      prev.map((t) => t.id === id ? { ...t, display_order: order } : t)
          .sort((a, b) => a.display_order - b.display_order)
    );
  }

  // ── Applications ─────────────────────────────────────────────
  async function updateApplicationStatus(id: string, status: string, notes?: string) {
    const { data } = await supabase.from('applications').update({ status, review_notes: notes || null, reviewed_at: new Date().toISOString() }).eq('id', id).select().single();
    if (data) setApplications((prev) => prev.map((a) => a.id === id ? data : a));
  }

  async function deleteApplication(id: string) {
    const { error } = await supabase.rpc('delete_application', { p_application_id: id });
    if (error) {
      toast.error('Could not delete application.');
      return;
    }
    setApplications((prev) => prev.filter((a) => a.id !== id));
    toast.success('Application deleted.');
  }

  async function saveReviewNotes(id: string, notes: string) {
    setReviewNotesSaving(true);
    const { data } = await supabase.from('applications').update({ review_notes: notes || null, reviewed_at: new Date().toISOString() }).eq('id', id).select().single();
    if (data) {
      setApplications((prev) => prev.map((a) => a.id === id ? data : a));
      setViewingApplication(data);
    }
    setReviewNotesSaving(false);
  }

  // ── Downloads ────────────────────────────────────────────────
  async function saveDownload(e: React.FormEvent) {
    e.preventDefault();
    if (!downloadFile) return;
    setSavingDownload(true);
    const ext = downloadFile.name.split('.').pop();
    const fileName = `downloads/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('downloads').upload(fileName, downloadFile, { upsert: true });
    if (error) { setSavingDownload(false); return; }
    const { data: { publicUrl } } = supabase.storage.from('downloads').getPublicUrl(fileName);
    const payload = {
      title: downloadForm.title,
      description: downloadForm.description || null,
      file_url: publicUrl,
      category: downloadForm.category as DownloadType['category'],
      semester: downloadForm.semester || null,
      file_size_kb: Math.round(downloadFile.size / 1024),
      uploaded_by: adminProfile?.id || null,
      is_active: downloadForm.is_active,
    };
    const { data } = await supabase.from('downloads').insert(payload).select().single();
    if (data) setDownloads((prev) => [data, ...prev]);
    setDownloadForm({ title: '', description: '', category: 'general', semester: '', is_active: true });
    setDownloadFile(null);
    setShowDownloadForm(false);
    setSavingDownload(false);
  }

  async function deleteDownload(id: string) {
    await supabase.from('downloads').delete().eq('id', id);
    setDownloads((prev) => prev.filter((d) => d.id !== id));
    setConfirmConfig(null);
  }

  // ── Board members ────────────────────────────────────────────
  async function uploadBoardPhoto(file: File): Promise<string | null> {
    setBoardPhotoUploading(true);
    const ext = file.name.split('.').pop();
    const fileName = `board/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('photos').upload(fileName, file, { upsert: true });
    if (error) { setBoardPhotoUploading(false); return null; }
    const { data: { publicUrl } } = supabase.storage.from('photos').getPublicUrl(fileName);
    setBoardPhotoUploading(false);
    return publicUrl;
  }

  async function saveBoardMember(e: React.FormEvent) {
    e.preventDefault();
    setSavingBoardMember(true);
    const { data } = await supabase.from('board_members').insert({
      name: boardMemberForm.name, designation: boardMemberForm.designation || null,
      photo_url: boardMemberForm.photo_url || null, display_order: boardMemberForm.display_order || 0,
    }).select().single();
    if (data) setBoardMembers((prev) => [...prev, data]);
    setBoardMemberForm({ name: '', designation: '', photo_url: '', display_order: 0 });
    setShowBoardMemberForm(false);
    setSavingBoardMember(false);
  }

  async function deleteBoardMember(id: string) {
    await supabase.from('board_members').delete().eq('id', id);
    setBoardMembers((prev) => prev.filter((b) => b.id !== id));
    setConfirmConfig(null);
  }

  async function saveBoardMemberEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingBoardMember) return;
    setSavingBoardEdit(true);
    const { data } = await supabase.from('board_members').update({
      name: boardEditForm.name, designation: boardEditForm.designation || null,
      photo_url: boardEditForm.photo_url || null, display_order: boardEditForm.display_order || 0,
    }).eq('id', editingBoardMember.id).select().single();
    if (data) setBoardMembers((prev) => prev.map((b) => b.id === editingBoardMember.id ? data : b));
    setEditingBoardMember(null);
    setSavingBoardEdit(false);
  }

  // ── Messages ─────────────────────────────────────────────────
  async function markMessageRead(id: string) {
    await supabase.from('contact_messages').update({ is_read: true }).eq('id', id);
    setContactMessages((prev) => prev.map((m) => m.id === id ? { ...m, is_read: true } : m));
    setStats((s) => ({ ...s, unread_messages: Math.max(0, s.unread_messages - 1) }));
  }

  async function deleteMessage(id: string) {
    const msg = contactMessages.find((m) => m.id === id);
    await supabase.from('contact_messages').delete().eq('id', id);
    setContactMessages((prev) => prev.filter((m) => m.id !== id));
    if (msg && !msg.is_read) {
      setStats((s) => ({ ...s, unread_messages: Math.max(0, s.unread_messages - 1) }));
    }
  }

  // ── Payment settings ─────────────────────────────────────────
  async function savePaymentSettings(e: React.FormEvent) {
    e.preventDefault();
    setPaymentSettingsSaving(true);
    setPaymentSettingsSuccess(false);
    const updates = [
      { key: 'razorpay_enabled', value: razorpayEnabled ? 'true' : 'false' },
      { key: 'razorpay_key_id', value: razorpayKeyId },
      { key: 'razorpay_key_secret', value: razorpayKeySecret },
      { key: 'razorpay_webhook_secret', value: razorpayWebhookSecret },
    ];
    for (const u of updates) {
      await supabase.from('site_settings').upsert({ setting_key: u.key, setting_value: u.value }, { onConflict: 'setting_key' });
    }
    setPaymentSettingsSaving(false);
    setPaymentSettingsSuccess(true);
    setTimeout(() => setPaymentSettingsSuccess(false), 2500);
  }

  // ── Render helpers ───────────────────────────────────────────
  function renderUserTable(list: Profile[], isStudentView = false) {
    if (list.length === 0) return <div className="py-16 text-center text-slate-400 text-sm">No users in this group.</div>;
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 uppercase text-xs tracking-wide">
            <tr>
              <th className="px-4 py-3 text-left">Name / Email</th>
              <th className="px-4 py-3 text-left">Role</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Theme</th>
              {isStudentView && <th className="px-4 py-3 text-left">Course</th>}
              {isStudentView && <th className="px-4 py-3 text-left">Year</th>}
              {isStudentView && <th className="px-4 py-3 text-left">Graduated</th>}
              {isStudentView && <th className="px-4 py-3 text-left">AB No</th>}
              {isStudentView && <th className="px-4 py-3 text-left">PATA Reg No</th>}
              <th className="px-4 py-3 text-left">Joined</th>
              <th className="px-4 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-navy-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {u.avatar_url ? <img src={u.avatar_url} alt="" className="w-full h-full object-cover" /> : (
                        <span className="text-xs font-bold text-navy-700">{(u.full_name || u.email || 'U')[0]?.toUpperCase() ?? 'U'}</span>
                      )}
                    </div>
                    <div>
                      <Link to={`/admin/users/${u.id}`} className="font-medium text-navy-900 hover:text-gold-600 transition-colors">
                        {u.full_name || '—'}
                      </Link>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={u.role}
                    onChange={(e) => updateUserRole(u.id, e.target.value)}
                    className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-navy-500 bg-white"
                  >
                    <option value="standard">Standard</option>
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="finance">Finance</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  {u.is_banned ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                      <Ban className="w-3 h-3" /> Banned
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                      <Shield className="w-3 h-3" /> Active
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <select
                    value={getEffectiveTheme(u)}
                    onChange={(e) => updateUserTheme(u.id, e.target.value)}
                    className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-navy-500 bg-white"
                    title={u.profile_theme ? 'Personal theme set' : 'Role-based theme (default)'}
                  >
                    {THEMES.map((t) => (
                      <option key={t.id} value={t.id}>{t.label}{t.animated ? ' ✨' : ''}</option>
                    ))}
                  </select>
                  {!u.profile_theme && <p className="text-xs text-slate-400 mt-0.5">Role default</p>}
                </td>
                {isStudentView && (
                  <td className="px-4 py-3">
                    <input type="text" value={u.course ?? ''} onChange={(e) => updateUserCourse(u.id, e.target.value)}
                      placeholder="e.g., BTh" className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-navy-500 bg-white w-24" />
                  </td>
                )}
                {isStudentView && (
                  <td className="px-4 py-3">
                    <select value={u.student_year ?? ''} onChange={(e) => updateUserYear(u.id, e.target.value)}
                      className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-navy-500 bg-white">
                      <option value="">Not set</option>
                      <option value="1st_year">1st Year</option>
                      <option value="2nd_year">2nd Year</option>
                      <option value="final_year">Final Year</option>
                    </select>
                  </td>
                )}
                {isStudentView && (
                  <td className="px-4 py-3">
                    {u.graduated ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                        <GraduationCap className="w-3 h-3" /> Yes
                      </span>
                    ) : <span className="text-slate-400 text-xs">No</span>}
                  </td>
                )}
                {isStudentView && (
                  <td className="px-4 py-3">
                    <input type="text" value={u.ab_number ?? ''} onChange={(e) => updateUserAbNumber(u.id, e.target.value)}
                      placeholder="AB256" className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-navy-500 bg-white w-24" />
                  </td>
                )}
                {isStudentView && (
                  <td className="px-4 py-3">
                    <input type="text" value={u.pata_reg_no ?? ''} onChange={(e) => updateUserPataRegNo(u.id, e.target.value)}
                      placeholder="PATA-2024-001" className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-navy-500 bg-white w-28" />
                  </td>
                )}
                <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                  {new Date(u.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1 flex-nowrap whitespace-nowrap">
                    {u.role === 'student' && !u.graduated && (
                      <button onClick={() => openGraduationModal(u)}
                        className="inline-flex items-center justify-center w-8 h-8 bg-gold-100 text-gold-700 rounded-lg hover:bg-gold-200 transition-colors" title="Graduate">
                        <GraduationCap className="w-4 h-4" />
                      </button>
                    )}
                    {u.graduated && (
                      <button onClick={() => setConfirmConfig({ title: 'Revoke Graduation', message: `Revoke graduation for ${u.full_name}?`, confirmLabel: 'Revoke', danger: true, onConfirm: () => revokeGraduation(u.id) })}
                        className="inline-flex items-center justify-center w-8 h-8 bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 transition-colors" title="Revoke Graduation">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    {u.is_banned ? (
                      <button onClick={() => unbanUser(u.id)}
                        className="inline-flex items-center justify-center w-8 h-8 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors" title="Unban User">
                          <Shield className="w-4 h-4" />
                        </button>
                    ) : (
                      <button onClick={() => confirmBanUser(u)}
                        className="inline-flex items-center justify-center w-8 h-8 bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 transition-colors" title="Ban User">
                          <Ban className="w-4 h-4" />
                        </button>
                    )}
                    {u.graduated && (
                      <Link to={`/certificate/${u.id}`}
                        className="inline-flex items-center justify-center w-8 h-8 bg-navy-100 text-navy-700 rounded-lg hover:bg-navy-200 transition-colors" title="View Certificate">
                          <Award className="w-4 h-4" />
                        </Link>
                    )}
                    <button onClick={() => confirmDeleteUser(u)}
                      className="inline-flex items-center justify-center w-8 h-8 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors" title="Delete User">
                        <Trash2 className="w-4 h-4" />
                      </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // ── Tabs config ──────────────────────────────────────────────
  const tabs: { id: Tab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'students', label: 'Students', icon: UserCheck },
    { id: 'graduated', label: 'Graduated', icon: GraduationCap },
    { id: 'faculty', label: 'Faculty', icon: BookOpen },
    { id: 'admins', label: 'Admins', icon: ShieldCheck },
    { id: 'notices', label: 'Notices', icon: Bell },
    { id: 'applications', label: 'Applications', icon: FileText },
    { id: 'downloads', label: 'Downloads', icon: Download },
    { id: 'certificates', label: 'Certificates', icon: Award },
    { id: 'settings', label: 'Site Images', icon: Settings },
    { id: 'payment', label: 'Payment', icon: CreditCard },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: stats.unread_messages },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader className="w-8 h-8 text-navy-700 animate-spin" />
          <p className="text-slate-500 text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const students = users.filter((u) => u.role === 'student');
  const filteredStudents = studentSearch
    ? students.filter((u) => (u.full_name ?? '').toLowerCase().includes(studentSearch.toLowerCase()) || (u.email ?? '').toLowerCase().includes(studentSearch.toLowerCase()))
    : students;
  const adminsOnly = users.filter((u) => u.role === 'admin');
  const facultyUsers = users.filter((u) => u.role === 'faculty');

  // ── Gallery helpers ──────────────────────────────────────────
  // Gallery tab removed — managed from public PhotoGallery page

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-serif font-bold text-navy-900">Admin Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Manage users, content, and site settings</p>
        </div>

        {/* Tab navigation */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 mb-6 scrollbar-none">
          {tabs.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`relative flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all flex-shrink-0 ${
                tab === id ? 'bg-navy-800 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
              {badge && badge > 0 ? (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full px-1">
                  {badge > 9 ? '9+' : badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <>
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                <StatCard label="Total Users" value={stats.total_users} icon={Users} color="bg-navy-700" />
                <StatCard label="Students" value={stats.total_students} icon={UserCheck} color="bg-blue-600" />
                <StatCard label="Faculty" value={stats.total_faculty} icon={BookOpen} color="bg-emerald-600" />
                <StatCard label="Finance" value={stats.total_finance} icon={CreditCard} color="bg-teal-600" />
                <StatCard label="Graduated" value={stats.total_graduated} icon={GraduationCap} color="bg-gold-600" />
                <StatCard label="Admins" value={stats.total_admins} icon={ShieldCheck} color="bg-red-600" />
                <StatCard label="Banned" value={stats.total_banned} icon={Ban} color="bg-slate-600" />
                <StatCard label="Pending Apps" value={stats.pending_applications} icon={FileText} color="bg-orange-500" />
              </div>
              <div className="card p-6">
                <h2 className="font-serif font-bold text-navy-900 mb-3">Quick Actions</h2>
                <div className="flex flex-wrap gap-3">
                  <button onClick={() => setTab('notices')} className="btn-primary"><Bell className="w-4 h-4" /> New Notice</button>
                  <button onClick={() => setTab('users')} className="btn-secondary"><Users className="w-4 h-4" /> Manage Users</button>
                  <button onClick={() => setTab('applications')} className="btn-secondary"><FileText className="w-4 h-4" /> Applications</button>
                  <button onClick={() => setTab('messages')} className="btn-secondary">
                    <MessageSquare className="w-4 h-4" /> Messages
                    {stats.unread_messages > 0 && <span className="ml-1 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">{stats.unread_messages}</span>}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* USERS */}
          {tab === 'users' && (
            <div className="card overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="font-serif font-bold text-navy-900">All Users ({users.length})</h2>
              </div>
              {renderUserTable(users)}
            </div>
          )}

          {/* STUDENTS */}
          {tab === 'students' && (
            <div className="card overflow-hidden">
              <div className="p-4 border-b border-slate-100">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <h2 className="font-serif font-bold text-navy-900">Students ({filteredStudents.length})</h2>
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text" value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Search students..." className="input-field pl-9 text-sm"
                    />
                  </div>
                </div>
              </div>
              {renderUserTable(filteredStudents, true)}
            </div>
          )}

          {/* GRADUATED */}
          {tab === 'graduated' && (() => {
            const graduated = users.filter((u) => u.graduated);
            const query = graduatedSearch.toLowerCase().trim();
            const filtered = query
              ? graduated.filter((u) =>
                  (u.full_name ?? '').toLowerCase().includes(query) ||
                  (u.email ?? '').toLowerCase().includes(query) ||
                  (u.id ?? '').toLowerCase().includes(query) ||
                  (u.pata_reg_no ?? '').toLowerCase().includes(query) ||
                  (u.course ?? '').toLowerCase().includes(query)
                )
              : graduated;
            const byYear: Record<string, typeof filtered> = {};
            filtered.forEach((u) => {
              const yr = u.completion_date ? new Date(u.completion_date).getFullYear().toString() : 'Unknown Year';
              if (!byYear[yr]) byYear[yr] = [];
              byYear[yr].push(u);
            });
            const years = Object.keys(byYear).sort((a, b) => b.localeCompare(a));
            return (
              <div className="space-y-6">
                <div className="card p-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
                    <div>
                      <h2 className="font-serif font-bold text-navy-900 text-lg flex items-center gap-2">
                        <GraduationCap className="w-5 h-5 text-gold-500" /> Graduated Students
                      </h2>
                      <p className="text-slate-500 text-sm">{graduated.length} total graduates</p>
                    </div>
                    <div className="relative w-full sm:w-72">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input type="text" value={graduatedSearch} onChange={(e) => setGraduatedSearch(e.target.value)}
                        placeholder="Search by name, ID, certificate ID..." className="input-field pl-9 text-sm" />
                      {graduatedSearch && (
                        <button onClick={() => setGraduatedSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  {filtered.length === 0 ? (
                    <div className="py-16 text-center">
                      <GraduationCap className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                      <p className="text-slate-500">{query ? 'No graduates match your search.' : 'No graduated students yet.'}</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {years.map((year) => (
                        <div key={year}>
                          <div className="flex items-center gap-3 mb-3">
                            <div className="h-px flex-1 bg-gold-200" />
                            <span className="text-sm font-bold text-gold-700 bg-gold-50 border border-gold-200 px-3 py-1 rounded-full">Class of {year}</span>
                            <div className="h-px flex-1 bg-gold-200" />
                            <span className="text-xs text-slate-400">{byYear[year].length} graduate{byYear[year].length !== 1 ? 's' : ''}</span>
                          </div>
                          <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full text-sm">
                              <thead className="bg-slate-50 text-slate-600 uppercase text-xs tracking-wide">
                                <tr>
                                  <th className="px-4 py-3 text-left">Name</th>
                                  <th className="px-4 py-3 text-left">User ID</th>
                                  <th className="px-4 py-3 text-left">Certificate ID</th>
                                  <th className="px-4 py-3 text-left">Course</th>
                                  <th className="px-4 py-3 text-left">PATA Reg No</th>
                                  <th className="px-4 py-3 text-left">Date Issued</th>
                                  <th className="px-4 py-3 text-left">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {byYear[year].map((u) => {
                                  const certYear = u.completion_date ? new Date(u.completion_date).getFullYear() : new Date().getFullYear();
                                  const certId = `ABC-${certYear}-${u.id.slice(0, 8).toUpperCase()}`;
                                  return (
                                    <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                                      <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                          <div className="w-8 h-8 rounded-full bg-gold-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                                            {u.avatar_url ? <img src={u.avatar_url} alt="" className="w-full h-full object-cover" /> : (
                                              <span className="text-xs font-bold text-gold-700">{(u.full_name || u.email || 'U')[0]?.toUpperCase() ?? 'U'}</span>
                                            )}
                                          </div>
                                          <div>
                                            <Link to={`/admin/users/${u.id}`} className="font-semibold text-navy-900 text-sm hover:text-gold-600 transition-colors">
                                              {u.full_name || '—'}
                                            </Link>
                                            <p className="text-xs text-slate-500">{u.email}</p>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="px-4 py-3"><span className="font-mono text-xs text-slate-500">{u.id.slice(0, 8).toUpperCase()}</span></td>
                                      <td className="px-4 py-3"><span className="font-mono text-xs font-semibold text-navy-700 bg-navy-50 px-2 py-0.5 rounded">{certId}</span></td>
                                      <td className="px-4 py-3 text-sm text-slate-700">{u.course || '—'}</td>
                                      <td className="px-4 py-3 text-xs text-slate-600">{u.pata_reg_no || '—'}</td>
                                      <td className="px-4 py-3 text-sm text-slate-600 whitespace-nowrap">
                                        {u.completion_date ? new Date(u.completion_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                                      </td>
                                      <td className="px-4 py-3">
                                        <div className="flex items-center gap-1">
                                          <Link to={`/certificate/${u.id}`} className="inline-flex items-center justify-center w-8 h-8 bg-navy-100 text-navy-700 rounded-lg hover:bg-navy-200 transition-colors" title="View Certificate">
                                            <Award className="w-4 h-4" />
                                          </Link>
                                          <Link to={`/admin/users/${u.id}`} className="inline-flex items-center justify-center w-8 h-8 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors" title="View Profile">
                                            <Users className="w-4 h-4" />
                                          </Link>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* FACULTY USERS */}
          {tab === 'faculty' && (
            <div className="space-y-6">
              {/* Faculty Users */}
              <div className="card overflow-hidden">
                <div className="p-4 border-b border-slate-100">
                  <h2 className="font-serif font-bold text-navy-900">Faculty Users ({facultyUsers.length})</h2>
                  <p className="text-slate-500 text-sm mt-1">Users with faculty role from the Users tab</p>
                </div>
                {facultyUsers.length === 0 ? (
                  <div className="py-16 text-center">
                    <BookOpen className="w-10 h-10 mx-auto mb-3 text-slate-300" />
                    <p className="text-slate-400">No faculty users found.</p>
                    <p className="text-sm text-slate-400 mt-1">Set a user's role to "Faculty" in the Users tab to see them here.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-slate-600 uppercase text-xs tracking-wide">
                        <tr>
                          <th className="px-4 py-3 text-left">Name / Email</th>
                          <th className="px-4 py-3 text-left">Status</th>
                          <th className="px-4 py-3 text-left">Theme</th>
                          <th className="px-4 py-3 text-left">Qualification</th>
                          <th className="px-4 py-3 text-left">Subject</th>
                          <th className="px-4 py-3 text-left">Order</th>
                          <th className="px-4 py-3 text-left">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {[...facultyUsers].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)).map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                                  {u.avatar_url ? <img src={u.avatar_url} alt="" className="w-full h-full object-cover" /> : (
                                    <span className="text-xs font-bold text-emerald-700">{(u.full_name || u.email || 'U')[0]?.toUpperCase() ?? 'U'}</span>
                                  )}
                                </div>
                                <div>
                                  <Link to={`/admin/users/${u.id}`} className="font-medium text-navy-900 hover:text-gold-600 transition-colors">
                                    {u.full_name || '—'}
                                  </Link>
                                  <p className="text-xs text-slate-500">{u.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              {u.is_banned ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                                  <Ban className="w-3 h-3" /> Banned
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                                  <Shield className="w-3 h-3" /> Active
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <select
                                value={getEffectiveTheme(u)}
                                onChange={(e) => updateUserTheme(u.id, e.target.value)}
                                className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-navy-500 bg-white">
                                {THEMES.map((t) => (
                                  <option key={t.id} value={t.id}>{t.label}{t.animated ? ' ✨' : ''}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-700">{u.qualification || '—'}</td>
                            <td className="px-4 py-3 text-sm text-slate-700">{u.subject_in_charge || '—'}</td>
                            <td className="px-4 py-3">
                              <input
                                type="number"
                                defaultValue={u.display_order ?? 0}
                                onBlur={(e) => updateFacultyOrder(u.id, parseInt(e.target.value) || 0)}
                                className="w-16 text-xs border border-slate-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-navy-500 text-center"
                                title="Display order (lower = first)"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1 flex-nowrap whitespace-nowrap">
                                {u.is_banned ? (
                                  <button onClick={() => unbanUser(u.id)}
                                    className="inline-flex items-center justify-center w-8 h-8 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors" title="Unban User">
                                    <Shield className="w-4 h-4" />
                                  </button>
                                ) : (
                                  <button onClick={() => confirmBanUser(u)}
                                    className="inline-flex items-center justify-center w-8 h-8 bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 transition-colors" title="Ban User">
                                    <Ban className="w-4 h-4" />
                                  </button>
                                )}
                                <button onClick={() => confirmDeleteUser(u)}
                                  className="inline-flex items-center justify-center w-8 h-8 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors" title="Delete User">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Former Teachers / Faculty Profiles */}
              <div className="card overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h2 className="font-serif font-bold text-navy-900">Former Teachers ({teachers.length})</h2>
                    <p className="text-slate-500 text-sm mt-1">Faculty profiles displayed on the public Teachers page</p>
                  </div>
                  <button onClick={() => setShowTeacherForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Add Faculty</button>
                </div>
                {showTeacherForm && (
                  <div className="p-6 border-b border-slate-100">
                    <h3 className="font-serif font-bold text-navy-900 mb-4">Add Faculty Member</h3>
                    <form onSubmit={saveTeacher} className="space-y-4">
                      <div><label className="label">Full Name *</label><input value={teacherForm.full_name} onChange={(e) => setTeacherForm((f) => ({ ...f, full_name: e.target.value }))} className="input-field" required /></div>
                      <div className="grid grid-cols-2 gap-4">
                        <div><label className="label">Qualification</label><input value={teacherForm.qualification} onChange={(e) => setTeacherForm((f) => ({ ...f, qualification: e.target.value }))} className="input-field" /></div>
                        <div><label className="label">Subject in Charge</label><input value={teacherForm.subject_in_charge} onChange={(e) => setTeacherForm((f) => ({ ...f, subject_in_charge: e.target.value }))} className="input-field" /></div>
                      </div>
                      <div><label className="label">Address</label><input value={teacherForm.address} onChange={(e) => setTeacherForm((f) => ({ ...f, address: e.target.value }))} className="input-field" /></div>
                      <div><label className="label">Bio</label><textarea value={teacherForm.bio} onChange={(e) => setTeacherForm((f) => ({ ...f, bio: e.target.value }))} className="input-field min-h-20 resize-none" /></div>
                      <div className="grid grid-cols-2 gap-4">
                        <div><label className="label">Joined</label><input type="date" value={teacherForm.joined_at} onChange={(e) => setTeacherForm((f) => ({ ...f, joined_at: e.target.value }))} className="input-field" /></div>
                        <div><label className="label">Display Order</label><input type="number" value={teacherForm.display_order} onChange={(e) => setTeacherForm((f) => ({ ...f, display_order: parseInt(e.target.value) || 0 }))} className="input-field" /></div>
                      </div>
                      <div>
                        <label className="label">Photo</label>
                        <div className="flex items-center gap-3">
                          <label className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer border border-slate-300 w-fit ${teacherPhotoUploading ? 'text-slate-400 cursor-not-allowed' : 'text-slate-700 hover:bg-slate-50'}`}>
                            {teacherPhotoUploading ? <><Loader className="w-4 h-4 animate-spin" /> Uploading...</> : <><Upload className="w-4 h-4" /> Upload Photo</>}
                            <input type="file" accept="image/*" className="hidden" disabled={teacherPhotoUploading} onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const url = await uploadTeacherPhoto(f); if (url) setTeacherForm((tf) => ({ ...tf, photo_url: url })); } }} />
                          </label>
                          {teacherForm.photo_url && (
                            <div className="flex items-center gap-2">
                              <img src={teacherForm.photo_url} alt="Preview" className="w-10 h-10 rounded-full object-cover border border-slate-200" />
                              <button type="button" onClick={() => setTeacherForm((tf) => ({ ...tf, photo_url: '' }))} className="text-xs text-red-500 hover:text-red-700">Remove</button>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2"><input type="checkbox" id="is_current" checked={teacherForm.is_current} onChange={(e) => setTeacherForm((f) => ({ ...f, is_current: e.target.checked }))} className="rounded" /><label htmlFor="is_current" className="text-sm text-slate-700">Currently Active</label></div>
                      <div className="flex gap-3 pt-2">
                        <button type="submit" disabled={savingTeacher} className="btn-primary">{savingTeacher ? <><Loader className="w-4 h-4 animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> Add Faculty</>}</button>
                        <button type="button" onClick={() => setShowTeacherForm(false)} className="btn-secondary">Cancel</button>
                      </div>
                    </form>
                  </div>
                )}
                {teachers.length === 0 ? (
                  <div className="py-16 text-center text-slate-400"><BookOpen className="w-10 h-10 mx-auto mb-3 text-slate-300" /><p>No faculty members yet.</p></div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {teachers.map((t) => (
                      <div key={t.id} className="p-4 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-slate-200 flex-shrink-0 overflow-hidden">
                          {t.photo_url ? <img src={t.photo_url} alt="" className="w-full h-full object-cover" /> : <BookOpen className="w-5 h-5 text-slate-400 m-auto mt-2.5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-navy-900">{t.full_name}</p>
                          <p className="text-sm text-slate-500">{t.qualification || '—'} {t.subject_in_charge ? `· ${t.subject_in_charge}` : ''}</p>
                          <p className="text-xs text-slate-400">{t.is_current ? 'Current' : 'Former'}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <div className="flex flex-col items-center gap-0.5">
                            <label className="text-[10px] text-slate-400 uppercase tracking-wide">Order</label>
                            <input
                              type="number"
                              defaultValue={t.display_order}
                              onBlur={(e) => updateTeacherOrder(t.id, parseInt(e.target.value) || 0)}
                              className="w-14 text-xs border border-slate-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-navy-500 text-center"
                              title="Display order (lower = first)"
                            />
                          </div>
                          <button onClick={() => setConfirmConfig({ title: 'Delete Faculty', message: `Delete ${t.full_name}?`, confirmLabel: 'Delete', danger: true, onConfirm: () => deleteTeacher(t.id) })}
                            className="p-1.5 text-red-500 hover:text-red-700 rounded hover:bg-red-50 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Board of Management */}
              <div className="card p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-serif font-bold text-navy-900">Board of Management</h2>
                  <button onClick={() => setShowBoardMemberForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Add Member</button>
                </div>
                {showBoardMemberForm && (
                  <form onSubmit={saveBoardMember} className="border border-slate-200 rounded-xl p-4 mb-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div><label className="label text-xs">Full Name *</label><input value={boardMemberForm.name} onChange={(e) => setBoardMemberForm((f) => ({ ...f, name: e.target.value }))} className="input-field" required /></div>
                      <div><label className="label text-xs">Designation</label><input value={boardMemberForm.designation} onChange={(e) => setBoardMemberForm((f) => ({ ...f, designation: e.target.value }))} className="input-field" /></div>
                      <div><label className="label text-xs">Display Order</label><input type="number" value={boardMemberForm.display_order} onChange={(e) => setBoardMemberForm((f) => ({ ...f, display_order: parseInt(e.target.value) || 0 }))} className="input-field" /></div>
                      <div>
                        <label className="label text-xs">Photo</label>
                        <label className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer w-fit border border-slate-300 ${boardPhotoUploading ? 'text-slate-400 cursor-not-allowed' : 'text-slate-700 hover:bg-slate-50'}`}>
                          {boardPhotoUploading ? <><Loader className="w-4 h-4 animate-spin" /> Uploading...</> : <><Upload className="w-4 h-4" /> Photo</>}
                          <input type="file" accept="image/*" className="hidden" disabled={boardPhotoUploading} onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const url = await uploadBoardPhoto(f); if (url) setBoardMemberForm((bf) => ({ ...bf, photo_url: url })); } }} />
                        </label>
                        {boardMemberForm.photo_url && <p className="text-xs text-green-600 mt-1">Photo uploaded</p>}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button type="submit" disabled={savingBoardMember} className="btn-primary text-sm">{savingBoardMember ? 'Saving...' : 'Add Member'}</button>
                      <button type="button" onClick={() => setShowBoardMemberForm(false)} className="btn-secondary text-sm">Cancel</button>
                    </div>
                  </form>
                )}
                <div className="divide-y divide-slate-100">
                  {boardMembers.map((b) => (
                    <div key={b.id} className="py-3 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-200 flex-shrink-0 overflow-hidden">
                        {b.photo_url ? <img src={b.photo_url} alt="" className="w-full h-full object-cover" /> : <Award className="w-5 h-5 text-slate-400 m-auto mt-2.5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-navy-900 text-sm">{b.name}</p>
                        <p className="text-xs text-slate-500">{b.designation || '—'}</p>
                      </div>
                      <button onClick={() => { setEditingBoardMember(b); setBoardEditForm({ name: b.name, designation: b.designation ?? '', photo_url: b.photo_url ?? '', display_order: b.display_order ?? 0 }); }}
                        className="p-1.5 text-navy-600 hover:text-navy-800 rounded hover:bg-navy-50 transition-colors">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={() => setConfirmConfig({ title: 'Delete Board Member', message: `Delete ${b.name}?`, confirmLabel: 'Delete', danger: true, onConfirm: () => deleteBoardMember(b.id) })}
                        className="p-1.5 text-red-500 hover:text-red-700 rounded hover:bg-red-50 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {boardMembers.length === 0 && <p className="text-sm text-slate-400 py-4 text-center">No board members added yet.</p>}
                </div>
              </div>
            </div>
          )}

          {/* ADMINS */}
          {tab === 'admins' && (
            <div className="card overflow-hidden">
              <div className="p-4 border-b border-slate-100">
                <h2 className="font-serif font-bold text-navy-900">Admins ({adminsOnly.length})</h2>
              </div>
              {renderUserTable(adminsOnly)}
            </div>
          )}

          {/* NOTICES */}
          {tab === 'notices' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => { setEditingNotice(null); setNoticeForm({ title: '', content: '', category: 'general', priority: 'medium', expires_at: '', image_url: '' }); setShowNoticeForm(true); }} className="btn-primary">
                  <Plus className="w-4 h-4" /> New Notice
                </button>
              </div>
              {showNoticeForm && (
                <div className="card p-6">
                  <h2 className="font-serif font-bold text-navy-900 mb-4">{editingNotice ? 'Edit Notice' : 'New Notice'}</h2>
                  <form onSubmit={saveNotice} className="space-y-4">
                    <div><label className="label">Title *</label><input value={noticeForm.title} onChange={(e) => setNoticeForm((f) => ({ ...f, title: e.target.value }))} className="input-field" required /></div>
                    <div><label className="label">Content *</label><textarea value={noticeForm.content} onChange={(e) => setNoticeForm((f) => ({ ...f, content: e.target.value }))} className="input-field min-h-24 resize-none" required /></div>
                    <div className="grid grid-cols-2 gap-4">
                      <div><label className="label">Category</label>
                        <select value={noticeForm.category} onChange={(e) => setNoticeForm((f) => ({ ...f, category: e.target.value }))} className="input-field">
                          {['academic', 'event', 'general', 'urgent', 'financial'].map((c) => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                        </select>
                      </div>
                      <div><label className="label">Priority</label>
                        <select value={noticeForm.priority} onChange={(e) => setNoticeForm((f) => ({ ...f, priority: e.target.value }))} className="input-field">
                          <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                        </select>
                      </div>
                    </div>
                    <div><label className="label">Expires At (optional)</label><input type="date" value={noticeForm.expires_at} onChange={(e) => setNoticeForm((f) => ({ ...f, expires_at: e.target.value }))} className="input-field" /></div>
                    <div>
                      <label className="label">Notice Image</label>
                      {noticeForm.image_url && <img src={noticeForm.image_url} alt="" className="h-24 rounded-lg object-cover mb-2" />}
                      <label className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer w-fit ${noticeImageUploading ? 'bg-slate-100 text-slate-400' : 'bg-navy-800 text-white hover:bg-navy-700'}`}>
                        {noticeImageUploading ? <><Loader className="w-4 h-4 animate-spin" /> Uploading...</> : <><Upload className="w-4 h-4" /> Upload Image</>}
                        <input type="file" accept="image/*" className="hidden" disabled={noticeImageUploading} onChange={async (e) => {
                          const f = e.target.files?.[0]; if (!f) return;
                          const url = await uploadNoticeImage(f);
                          if (url) setNoticeForm((nf) => ({ ...nf, image_url: url }));
                        }} />
                      </label>
                    </div>
                    <div className="flex gap-3 pt-2">
                      <button type="submit" disabled={savingNotice} className="btn-primary">{savingNotice ? <><Loader className="w-4 h-4 animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> Save</>}</button>
                      <button type="button" onClick={() => { setShowNoticeForm(false); setEditingNotice(null); }} className="btn-secondary">Cancel</button>
                    </div>
                  </form>
                </div>
              )}
              <div className="card overflow-hidden">
                {notices.length === 0 ? (
                  <div className="py-16 text-center text-slate-400"><Bell className="w-10 h-10 mx-auto mb-3 text-slate-300" /><p>No notices yet.</p></div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {notices.map((n) => (
                      <div key={n.id} className="p-4 flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-navy-900">{n.title}</p>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${n.priority === 'high' ? 'bg-red-100 text-red-700' : n.priority === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                              {n.priority}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-navy-100 text-navy-700 font-medium capitalize">{n.category}</span>
                            {!n.is_published && <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">Draft</span>}
                          </div>
                          <p className="text-sm text-slate-600 mt-1 line-clamp-2">{n.content}</p>
                          <p className="text-xs text-slate-400 mt-1">{new Date(n.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button onClick={() => toggleNoticePublished(n)} className="p-1.5 text-slate-500 hover:text-slate-700 rounded hover:bg-slate-100 transition-colors" title={n.is_published ? 'Unpublish' : 'Publish'}>
                            {n.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                          <button onClick={() => { setEditingNotice(n); setNoticeForm({ title: n.title, content: n.content, category: n.category, priority: n.priority, expires_at: n.expires_at ?? '', image_url: n.image_url ?? '' }); setShowNoticeForm(true); }}
                            className="p-1.5 text-navy-600 hover:text-navy-800 rounded hover:bg-navy-50 transition-colors">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button onClick={() => setConfirmConfig({ title: 'Delete Notice', message: `Delete "${n.title}"?`, confirmLabel: 'Delete', danger: true, onConfirm: () => deleteNotice(n.id) })}
                            className="p-1.5 text-red-500 hover:text-red-700 rounded hover:bg-red-50 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* FACULTY */}
          {/* APPLICATIONS */}
          {tab === 'applications' && (
            <div className="card overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="font-serif font-bold text-navy-900">Applications ({applications.length})</h2>
                <span className="text-sm text-slate-500">{stats.pending_applications} pending</span>
              </div>
              {applications.length === 0 ? (
                <div className="py-16 text-center text-slate-400"><FileText className="w-10 h-10 mx-auto mb-3 text-slate-300" /><p>No applications yet.</p></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600 uppercase text-xs tracking-wide">
                      <tr>
                        <th className="px-4 py-3 text-left">Applicant</th>
                        <th className="px-4 py-3 text-left">Course</th>
                        <th className="px-4 py-3 text-left">Status</th>
                        <th className="px-4 py-3 text-left">Date</th>
                        <th className="px-4 py-3 text-left">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {applications.map((a) => (
                        <tr key={a.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <p className="font-medium text-navy-900">{a.full_name}</p>
                            <p className="text-xs text-slate-500">{a.email}</p>
                          </td>
                          <td className="px-4 py-3 text-slate-700">{a.course_applied || a.applying_for || '—'}</td>
                          <td className="px-4 py-3">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${a.status === 'pending' ? 'bg-amber-100 text-amber-700' : a.status === 'accepted' ? 'bg-green-100 text-green-700' : a.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                              {a.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">{new Date(a.submitted_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <button onClick={() => { setViewingApplication(a as Application); setReviewNotes(a.review_notes ?? ''); }}
                                className="inline-flex items-center justify-center w-8 h-8 bg-navy-100 text-navy-700 rounded-lg hover:bg-navy-200 transition-colors" title="View Application">
                                <Eye className="w-4 h-4" />
                              </button>
                              {a.status === 'pending' && (
                                <>
                                  <button onClick={() => updateApplicationStatus(a.id, 'accepted')} className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors">Accept</button>
                                  <button onClick={() => updateApplicationStatus(a.id, 'rejected')} className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors">Reject</button>
                                </>
                              )}
                              {a.status !== 'pending' && (
                                <button onClick={() => updateApplicationStatus(a.id, 'pending')} className="text-xs px-2 py-1 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors">Reset</button>
                              )}
                              <button onClick={() => setConfirmConfig({ title: 'Delete Application', message: `Delete ${a.full_name}'s application? This cannot be undone.`, confirmLabel: 'Delete', danger: true, onConfirm: () => { deleteApplication(a.id); setConfirmConfig(null); } })} className="inline-flex items-center justify-center w-8 h-8 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors" title="Delete Application">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Application Preview Modal */}
          {viewingApplication && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setViewingApplication(null)}>
              <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between z-10">
                  <div className="flex items-center gap-3">
                    {viewingApplication.passport_photo_url ? (
                      <img src={viewingApplication.passport_photo_url} alt={viewingApplication.full_name} className="w-10 h-10 rounded-full object-cover" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-navy-100 flex items-center justify-center">
                        <span className="text-sm font-bold text-navy-700">{viewingApplication.full_name[0]?.toUpperCase()}</span>
                      </div>
                    )}
                    <div>
                      <h2 className="text-lg font-serif font-bold text-navy-900">{viewingApplication.full_name}</h2>
                      <p className="text-xs text-slate-500">Submitted {new Date(viewingApplication.submitted_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${viewingApplication.status === 'pending' ? 'bg-amber-100 text-amber-700' : viewingApplication.status === 'accepted' ? 'bg-green-100 text-green-700' : viewingApplication.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                      {viewingApplication.status}
                    </span>
                    <button onClick={() => setViewingApplication(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
                  </div>
                </div>

                {/* Body */}
                <div className="px-6 py-5 space-y-6">
                  {/* Passport Photo + Signature Panel */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><Camera className="w-3.5 h-3.5" /> Passport Photo</p>
                      {viewingApplication.passport_photo_url ? (
                        <div className="flex justify-center">
                          <img src={viewingApplication.passport_photo_url} alt="Passport" className="w-32 h-40 rounded-lg object-cover border border-slate-300 shadow-sm" />
                        </div>
                      ) : (
                        <div className="w-32 h-40 mx-auto rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center">
                          <span className="text-xs text-slate-400">No photo</span>
                        </div>
                      )}
                    </div>
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5"><Pencil className="w-3.5 h-3.5" /> Signature</p>
                      {viewingApplication.signature_data_url ? (
                        <div className="flex justify-center items-center h-40">
                          <img src={viewingApplication.signature_data_url} alt="Signature" className="max-h-36 max-w-full object-contain rounded-lg border border-slate-300 bg-white shadow-sm p-2" />
                        </div>
                      ) : (
                        <div className="w-full h-40 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center">
                          <span className="text-xs text-slate-400">No signature</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ── PART A ── */}
                  <div className="text-center pb-1">
                    <h3 className="text-sm font-bold tracking-widest text-navy-900">PART A</h3>
                    <p className="text-xs italic text-slate-400">Personal & Academic Information</p>
                  </div>

                  {/* Personal Information */}
                  <section className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-navy-50 px-4 py-2.5 flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-gold-500" />
                      <h4 className="text-sm font-semibold text-navy-900">Personal Information</h4>
                    </div>
                    <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                      <InfoField label="1. Full Name" value={viewingApplication.full_name} />
                      <InfoField label="3. Gender" value={viewingApplication.gender ? viewingApplication.gender.charAt(0).toUpperCase() + viewingApplication.gender.slice(1) : null} />
                      <InfoField label="3. Date of Birth" value={viewingApplication.dob ? new Date(viewingApplication.dob).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : null} />
                      <InfoField label="4. Mobile" value={viewingApplication.phone} />
                      <InfoField label="4. Pin Code" value={viewingApplication.pin_code} />
                      <InfoField label="5. Email" value={viewingApplication.email} />
                      <InfoField label="2. Present Address" value={viewingApplication.address} fullWidth />
                      <InfoField label="10. Marital Status" value={viewingApplication.marital_status ? viewingApplication.marital_status.charAt(0).toUpperCase() + viewingApplication.marital_status.slice(1) : null} />
                    </div>
                  </section>

                  {/* Guardian / Family */}
                  <section className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-navy-50 px-4 py-2.5 flex items-center gap-2">
                      <Users className="w-4 h-4 text-gold-500" />
                      <h4 className="text-sm font-semibold text-navy-900">Guardian / Family</h4>
                    </div>
                    <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                      <InfoField label="6. Guardian Name" value={viewingApplication.guardian_name} />
                      <InfoField label="7. Parent's Occupation" value={viewingApplication.parent_occupation} />
                      <InfoField label="8. Annual Income" value={viewingApplication.annual_income} />
                      <InfoField label="9. Mother Tongue" value={viewingApplication.mother_tongue} />
                      <InfoField label="9. Other Languages" value={viewingApplication.other_languages} />
                    </div>
                  </section>

                  {/* Academic Information */}
                  <section className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-navy-50 px-4 py-2.5 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-gold-500" />
                      <h4 className="text-sm font-semibold text-navy-900">Academic Information</h4>
                    </div>
                    <div className="px-4 py-3 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                        <InfoField label="Course Applied For" value={viewingApplication.course_applied || viewingApplication.applying_for} />
                        <InfoField label="Previous Education" value={viewingApplication.previous_education} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">11. Academic Qualification History</p>
                        {viewingApplication.academic_qualifications && viewingApplication.academic_qualifications.length > 0 ? (
                          <div className="overflow-x-auto rounded-lg border border-slate-200">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="bg-slate-50">
                                  <th className="text-left px-3 py-2 font-semibold text-navy-800 border-b border-slate-200">Class</th>
                                  <th className="text-left px-3 py-2 font-semibold text-navy-800 border-b border-slate-200">School / College</th>
                                  <th className="text-left px-3 py-2 font-semibold text-navy-800 border-b border-slate-200">Pass / Fail</th>
                                  <th className="text-left px-3 py-2 font-semibold text-navy-800 border-b border-slate-200">Year</th>
                                </tr>
                              </thead>
                              <tbody>
                                {viewingApplication.academic_qualifications.map((aq, i) => (
                                  <tr key={i} className="border-b border-slate-100 last:border-0">
                                    <td className="px-3 py-2 font-medium text-navy-900">{aq.class_name || '—'}</td>
                                    <td className="px-3 py-2 text-slate-600">{aq.school_college || '—'}</td>
                                    <td className="px-3 py-2 text-slate-600">{aq.pass_fail || '—'}</td>
                                    <td className="px-3 py-2 text-slate-500 text-xs">{aq.year || '—'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-400 italic px-3 py-2 bg-slate-50 rounded-lg">No academic qualifications provided.</p>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* ── PART B ── */}
                  <div className="text-center pb-1 pt-2">
                    <h3 className="text-sm font-bold tracking-widest text-navy-900">PART B</h3>
                    <p className="text-xs italic text-slate-400">Church & Spiritual Background</p>
                  </div>

                  {/* Church / Spiritual Background */}
                  <section className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-navy-50 px-4 py-2.5 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-gold-500" />
                      <h4 className="text-sm font-semibold text-navy-900">Church & Spiritual Background</h4>
                    </div>
                    <div className="px-4 py-3 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                        <InfoField label="1. Born-Again Believer" value={viewingApplication.born_again} />
                        <InfoField label="2. Water Baptism Date" value={viewingApplication.water_baptism_date} />
                        <InfoField label="3. Denomination" value={viewingApplication.denomination} />
                      </div>
                      <div className="text-sm">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">4. Church Involvement</p>
                        <p className="text-slate-700 whitespace-pre-wrap p-3 bg-slate-50 rounded-lg border border-slate-100">{viewingApplication.church_involvement || '—'}</p>
                      </div>
                    </div>
                  </section>

                  {/* Statement & Calling */}
                  <section className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-navy-50 px-4 py-2.5 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-gold-500" />
                      <h4 className="text-sm font-semibold text-navy-900">Statement & Calling</h4>
                    </div>
                    <div className="px-4 py-3 space-y-3 text-sm">
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">5. Statement of Purpose</p>
                        <p className="text-slate-700 whitespace-pre-wrap p-3 bg-slate-50 rounded-lg border border-slate-100">{viewingApplication.statement_of_purpose || '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">6. Calling / Aim in Life</p>
                        <p className="text-slate-700 whitespace-pre-wrap p-3 bg-slate-50 rounded-lg border border-slate-100">{viewingApplication.calling_aim || '—'}</p>
                      </div>
                    </div>
                  </section>

                  {/* Additional Details */}
                  <section className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-navy-50 px-4 py-2.5 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-gold-500" />
                      <h4 className="text-sm font-semibold text-navy-900">Additional Details</h4>
                    </div>
                    <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3 text-sm">
                      <InfoField label="7. Practices Vices (smoking, etc.)" value={viewingApplication.practices_vices === null ? null : viewingApplication.practices_vices ? 'Yes' : 'No'} />
                      <InfoField label="8. Can Pay Fees" value={viewingApplication.can_pay_fees === null ? null : viewingApplication.can_pay_fees ? 'Yes' : 'No'} />
                      <InfoField label="9. Fee Sponsor" value={viewingApplication.fee_sponsor ? viewingApplication.fee_sponsor.charAt(0).toUpperCase() + viewingApplication.fee_sponsor.slice(1) : null} />
                    </div>
                  </section>

                  {/* Admin Review Notes */}
                  <section className="border-2 border-amber-200 rounded-xl overflow-hidden bg-amber-50/50">
                    <div className="bg-amber-100 px-4 py-2.5 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <h4 className="text-sm font-semibold text-amber-800">Admin Review Notes</h4>
                    </div>
                    <div className="px-4 py-3 space-y-2">
                      <textarea
                        value={reviewNotes}
                        onChange={(e) => setReviewNotes(e.target.value)}
                        placeholder="Add your review notes here (visible to other admins)..."
                        rows={3}
                        className="w-full px-3 py-2 text-sm border border-amber-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none"
                      />
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-slate-400">
                          {viewingApplication.reviewed_at && `Last reviewed: ${new Date(viewingApplication.reviewed_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`}
                        </p>
                        <button
                          onClick={() => saveReviewNotes(viewingApplication.id, reviewNotes)}
                          disabled={reviewNotesSaving}
                          className="text-xs px-3 py-1.5 bg-amber-200 text-amber-800 rounded-lg hover:bg-amber-300 transition-colors font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          {reviewNotesSaving ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                          Save Notes
                        </button>
                      </div>
                    </div>
                  </section>
                </div>

                {/* Footer Actions */}
                <div className="sticky bottom-0 bg-white border-t border-slate-100 px-6 py-4 flex items-center justify-between gap-3">
                  <a href={`mailto:${viewingApplication.email}?subject=Application Update - ${viewingApplication.full_name}`} className="btn-secondary text-sm inline-flex items-center gap-2">
                    <Mail className="w-4 h-4" /> Email Applicant
                  </a>
                  <div className="flex items-center gap-2">
                    {viewingApplication.status === 'pending' ? (
                      <>
                        <button onClick={() => { updateApplicationStatus(viewingApplication.id, 'accepted', reviewNotes); setViewingApplication(null); }} className="text-xs px-3 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors font-medium inline-flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Accept</button>
                        <button onClick={() => { updateApplicationStatus(viewingApplication.id, 'rejected', reviewNotes); setViewingApplication(null); }} className="text-xs px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors font-medium inline-flex items-center gap-1"><X className="w-3.5 h-3.5" /> Reject</button>
                      </>
                    ) : (
                      <button onClick={() => { updateApplicationStatus(viewingApplication.id, 'pending'); setViewingApplication((prev) => prev ? { ...prev, status: 'pending' } : null); }} className="text-xs px-3 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors font-medium">Reset Status</button>
                    )}
                    <button onClick={() => setViewingApplication(null)} className="btn-primary text-sm">Close</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* DOWNLOADS */}
          {tab === 'downloads' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => setShowDownloadForm(true)} className="btn-primary"><Plus className="w-4 h-4" /> Add File</button>
              </div>
              {showDownloadForm && (
                <div className="card p-6">
                  <h2 className="font-serif font-bold text-navy-900 mb-4">Add Download</h2>
                  <form onSubmit={saveDownload} className="space-y-4">
                    <div><label className="label">Title *</label><input value={downloadForm.title} onChange={(e) => setDownloadForm((f) => ({ ...f, title: e.target.value }))} className="input-field" required /></div>
                    <div><label className="label">Description</label><textarea value={downloadForm.description} onChange={(e) => setDownloadForm((f) => ({ ...f, description: e.target.value }))} className="input-field resize-none min-h-16" /></div>
                    <div className="grid grid-cols-2 gap-4">
                      <div><label className="label">Category</label>
                        <select value={downloadForm.category} onChange={(e) => setDownloadForm((f) => ({ ...f, category: e.target.value }))} className="input-field">
                          {['academic_calendar', 'syllabus', 'application_form', 'result', 'general', 'policy'].map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                        </select>
                      </div>
                      <div><label className="label">Semester</label><input value={downloadForm.semester} onChange={(e) => setDownloadForm((f) => ({ ...f, semester: e.target.value }))} className="input-field" placeholder="e.g., 2024-25" /></div>
                    </div>
                    <div>
                      <label className="label">File *</label>
                      <input type="file" onChange={(e) => setDownloadFile(e.target.files?.[0] ?? null)} className="input-field" required />
                    </div>
                    <div className="flex gap-3 pt-2">
                      <button type="submit" disabled={savingDownload} className="btn-primary">{savingDownload ? <><Loader className="w-4 h-4 animate-spin" /> Uploading...</> : <><Upload className="w-4 h-4" /> Upload</>}</button>
                      <button type="button" onClick={() => setShowDownloadForm(false)} className="btn-secondary">Cancel</button>
                    </div>
                  </form>
                </div>
              )}
              <div className="card overflow-hidden">
                {downloads.length === 0 ? (
                  <div className="py-16 text-center text-slate-400"><Download className="w-10 h-10 mx-auto mb-3 text-slate-300" /><p>No downloads yet.</p></div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {downloads.map((d) => (
                      <div key={d.id} className="p-4 flex items-center gap-4">
                        <div className="flex-1 min-w-0">
                          <button onClick={() => { setViewingDownload(d); setDownloadEditForm({ title: d.title, description: d.description ?? '', category: d.category, semester: d.semester ?? '', is_active: d.is_active }); }} className="font-medium text-navy-900 hover:text-gold-600 transition-colors text-left">
                            {d.title}
                          </button>
                          <p className="text-xs text-slate-500">{d.category.replace(/_/g, ' ')} {d.semester ? `· ${d.semester}` : ''} {d.file_size_kb ? `· ${d.file_size_kb} KB` : ''}</p>
                        </div>
                        <a href={d.file_url} target="_blank" rel="noopener noreferrer" className="p-1.5 text-navy-600 hover:text-navy-800 rounded hover:bg-navy-50"><ExternalLink className="w-4 h-4" /></a>
                        <button onClick={() => { setViewingDownload(d); setDownloadEditForm({ title: d.title, description: d.description ?? '', category: d.category, semester: d.semester ?? '', is_active: d.is_active }); }} className="p-1.5 text-slate-600 hover:text-navy-800 rounded hover:bg-slate-50" title="View / Edit Details"><Eye className="w-4 h-4" /></button>
                        <button onClick={() => setConfirmConfig({ title: 'Delete Download', message: `Delete "${d.title}"?`, confirmLabel: 'Delete', danger: true, onConfirm: () => deleteDownload(d.id) })}
                          className="p-1.5 text-red-500 hover:text-red-700 rounded hover:bg-red-50 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* GALLERY */}
          {/* CERTIFICATES */}
          {tab === 'certificates' && (
            <div className="space-y-4">
              <div className="card p-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="font-serif font-bold text-navy-900">Certificate Management ({filteredCerts.length})</h2>
                    <p className="text-slate-500 text-sm mt-1">Search, view, download, and edit student certificates</p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={certSearch}
                      onChange={(e) => setCertSearch(e.target.value)}
                      placeholder="Search certificates..."
                      className="input-field pl-10"
                    />
                  </div>
                  <select
                    value={certSearchField}
                    onChange={(e) => setCertSearchField(e.target.value as 'all' | 'name' | 'year' | 'id' | 'date')}
                    className="input-field sm:w-40"
                  >
                    <option value="all">All Fields</option>
                    <option value="name">Name</option>
                    <option value="year">Year</option>
                    <option value="id">Certificate ID</option>
                    <option value="date">Date</option>
                  </select>
                </div>
              </div>

              {filteredCerts.length === 0 ? (
                <div className="card py-16 text-center">
                  <Award className="w-10 h-10 mx-auto mb-3 text-slate-300" />
                  <p className="text-slate-400">No certificates found.</p>
                </div>
              ) : (
                <div className="card overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-slate-600 uppercase text-xs tracking-wide">
                        <tr>
                          <th className="px-4 py-3 text-left">Student Name</th>
                          <th className="px-4 py-3 text-left">Certificate ID</th>
                          <th className="px-4 py-3 text-left">Course</th>
                          <th className="px-4 py-3 text-left">Year</th>
                          <th className="px-4 py-3 text-left">Completion Date</th>
                          <th className="px-4 py-3 text-left">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredCerts.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3">
                              <Link to={`/admin/users/${u.id}`} className="font-medium text-navy-900 hover:text-gold-600 transition-colors">
                                {u.full_name || '—'}
                              </Link>
                              <p className="text-xs text-slate-500">{u.email}</p>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs font-semibold text-navy-900">{getCertificateId(u)}</td>
                            <td className="px-4 py-3 text-slate-700">{u.course || '—'}</td>
                            <td className="px-4 py-3 text-slate-700">{getCertYear(u)}</td>
                            <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                              {u.completion_date ? new Date(u.completion_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1 flex-nowrap whitespace-nowrap">
                                <Link to={`/certificate/${u.id}`} target="_blank"
                                  className="inline-flex items-center justify-center w-8 h-8 bg-navy-100 text-navy-700 rounded-lg hover:bg-navy-200 transition-colors" title="View Certificate">
                                  <Eye className="w-4 h-4" />
                                </Link>
                                <button
                                  onClick={() => { setCertEditing(u); setCertEditForm({ certificate_id: u.certificate_id ?? '', course: u.course ?? '', completion_date: u.completion_date ?? '', pata_reg_no: u.pata_reg_no ?? '' }); }}
                                  className="inline-flex items-center justify-center w-8 h-8 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors" title="Edit Certificate">
                                  <Pencil className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Certificate Edit Modal */}
          {certEditing && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setCertEditing(null)}>
              <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-lg font-serif font-bold text-navy-900">Edit Certificate</h2>
                  <button onClick={() => setCertEditing(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={saveCertEdit} className="space-y-4">
                  <div><label className="label">Certificate ID</label><input value={certEditForm.certificate_id} onChange={(e) => setCertEditForm((f) => ({ ...f, certificate_id: e.target.value }))} className="input-field font-mono" placeholder="ABC-2024-XXXXXXXX" /><p className="text-xs text-slate-400 mt-1">Leave blank to auto-generate</p></div>
                  <div><label className="label">Course</label><input value={certEditForm.course} onChange={(e) => setCertEditForm((f) => ({ ...f, course: e.target.value }))} className="input-field" /></div>
                  <div><label className="label">Completion Date</label><input type="date" value={certEditForm.completion_date} onChange={(e) => setCertEditForm((f) => ({ ...f, completion_date: e.target.value }))} className="input-field" /></div>
                  <div><label className="label">PATA Reg No</label><input value={certEditForm.pata_reg_no} onChange={(e) => setCertEditForm((f) => ({ ...f, pata_reg_no: e.target.value }))} className="input-field" /></div>
                  <div className="flex gap-3 pt-2">
                    <button type="submit" disabled={certSaving} className="btn-primary">{certSaving ? <><Loader className="w-4 h-4 animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> Save Changes</>}</button>
                    <button type="button" onClick={() => setCertEditing(null)} className="btn-secondary">Cancel</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Download View/Edit Modal */}
          {viewingDownload && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setViewingDownload(null)}>
              <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-lg font-serif font-bold text-navy-900">Download Details</h2>
                  <button onClick={() => setViewingDownload(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
                </div>
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <p className="text-xs text-slate-500 mb-1">File</p>
                    <p className="font-medium text-navy-900">{viewingDownload.title}</p>
                    <p className="text-xs text-slate-500 mt-1">{viewingDownload.category.replace(/_/g, ' ')} {viewingDownload.semester ? `· ${viewingDownload.semester}` : ''} {viewingDownload.file_size_kb ? `· ${viewingDownload.file_size_kb} KB` : ''}</p>
                    {viewingDownload.description && <p className="text-sm text-slate-600 mt-2">{viewingDownload.description}</p>}
                    <a href={viewingDownload.file_url} target="_blank" rel="noopener noreferrer" className="btn-primary text-sm mt-3 inline-flex"><Download className="w-4 h-4" /> Download File</a>
                  </div>
                  <form onSubmit={async (e) => { e.preventDefault(); setDownloadEditSaving(true); const { data, error } = await supabase.from('downloads').update({ title: downloadEditForm.title, description: downloadEditForm.description || null, category: downloadEditForm.category, semester: downloadEditForm.semester || null, is_active: downloadEditForm.is_active }).eq('id', viewingDownload.id).select().single(); if (!error && data) { setDownloads((prev) => prev.map((d) => d.id === data.id ? data : d)); setViewingDownload(null); } setDownloadEditSaving(false); }} className="space-y-3">
                    <div><label className="label">Title</label><input value={downloadEditForm.title} onChange={(e) => setDownloadEditForm((f) => ({ ...f, title: e.target.value }))} className="input-field" /></div>
                    <div><label className="label">Description</label><textarea value={downloadEditForm.description} onChange={(e) => setDownloadEditForm((f) => ({ ...f, description: e.target.value }))} className="input-field resize-none min-h-16" /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><label className="label">Category</label><select value={downloadEditForm.category} onChange={(e) => setDownloadEditForm((f) => ({ ...f, category: e.target.value as DownloadType['category'] }))} className="input-field"><option value="general">General</option><option value="syllabus">Syllabus</option><option value="academic_calendar">Academic Calendar</option><option value="application_form">Application Form</option><option value="result">Result</option><option value="policy">Policy</option></select></div>
                      <div><label className="label">Semester</label><input value={downloadEditForm.semester} onChange={(e) => setDownloadEditForm((f) => ({ ...f, semester: e.target.value }))} className="input-field" /></div>
                    </div>
                    <div className="flex items-center gap-2"><input type="checkbox" id="dl_active" checked={downloadEditForm.is_active} onChange={(e) => setDownloadEditForm((f) => ({ ...f, is_active: e.target.checked }))} className="rounded" /><label htmlFor="dl_active" className="text-sm text-slate-700">Active</label></div>
                    <div className="flex gap-3 pt-2">
                      <button type="submit" disabled={downloadEditSaving} className="btn-primary">{downloadEditSaving ? <><Loader className="w-4 h-4 animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> Save Changes</>}</button>
                      <button type="button" onClick={() => setViewingDownload(null)} className="btn-secondary">Close</button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* SITE IMAGES / SETTINGS */}
          {tab === 'settings' && (
            <div className="space-y-6">
              {/* Principal Greeting Settings */}
              <div className="card p-6">
                <h2 className="font-serif font-bold text-navy-900 text-lg mb-1">Principal Greeting</h2>
                <p className="text-slate-500 text-sm mb-5">Configure the principal greeting modal shown to first-time visitors.</p>
                {greetingSuccess && (
                  <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg mb-4 text-green-700 text-sm">
                    <Check className="w-4 h-4" /> Greeting settings saved!
                  </div>
                )}
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <button onClick={() => setGreetingEnabled(!greetingEnabled)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${greetingEnabled ? 'bg-navy-700' : 'bg-slate-300'}`}>
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${greetingEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <label className="text-sm font-medium text-slate-700">Show greeting modal to first-time visitors</label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div><label className="label text-xs">Principal Name</label><input value={greetingName} onChange={(e) => setGreetingName(e.target.value)} className="input-field" placeholder="Rev. John Doe" /></div>
                    <div><label className="label text-xs">Principal Title</label><input value={greetingTitle} onChange={(e) => setGreetingTitle(e.target.value)} className="input-field" placeholder="Principal, ABC" /></div>
                  </div>
                  <div>
                    <label className="label text-xs">Principal Photo</label>
                    {greetingImageUrl && <img src={greetingImageUrl} alt="Principal" className="h-20 w-20 rounded-full object-cover mb-2 border-2 border-gold-300" />}
                    <label className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer w-fit ${greetingImageUploading ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-navy-800 text-white hover:bg-navy-700'}`}>
                      {greetingImageUploading ? <><Loader className="w-4 h-4 animate-spin" /> Uploading...</> : <><Upload className="w-4 h-4" /> Upload Photo</>}
                      <input type="file" accept="image/*" className="hidden" disabled={greetingImageUploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadGreetingImage(f); }} />
                    </label>
                  </div>
                  <div className="flex justify-end pt-2 border-t border-slate-100">
                    <button onClick={saveGreeting} disabled={greetingSaving} className="btn-primary">
                      {greetingSaving ? <><Loader className="w-4 h-4 animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> Save Greeting</>}
                    </button>
                  </div>
                </div>
              </div>

              {/* Hero Opacity */}
              <div className="card p-6">
                <h2 className="font-serif font-bold text-navy-900 text-lg mb-1">Hero Banner Opacity</h2>
                <p className="text-slate-500 text-sm mb-4">Control how dark the hero banner overlay is (0 = transparent, 1 = fully dark).</p>
                <div className="space-y-4">
                  {/* Live preview */}
                  <div className="relative rounded-xl overflow-hidden h-36 bg-slate-200">
                    <img
                      src={siteSettings.find((s) => s.setting_key === 'home_hero_image')?.setting_value || 'https://images.pexels.com/photos/289737/pexels-photo-289737.jpeg?auto=compress&cs=tinysrgb&w=800'}
                      alt="Hero preview"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0"
                      style={{ background: `linear-gradient(135deg, rgba(17,22,64,${heroOpacity}) 0%, rgba(30,42,138,${heroOpacity}) 60%, rgba(34,54,216,${heroOpacity * 0.97}) 100%)` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <p className="text-white font-serif font-bold text-base drop-shadow">Preview</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-slate-400 w-16">Transparent</span>
                    <input type="range" min="0" max="1" step="0.05" value={heroOpacity} onChange={(e) => setHeroOpacity(parseFloat(e.target.value))} className="flex-1" />
                    <span className="text-xs text-slate-400 w-10 text-right">Dark</span>
                    <span className="text-sm font-mono font-semibold text-navy-900 w-12 text-right">{heroOpacity.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-end">
                    <button onClick={saveHeroOpacity} disabled={heroOpacitySaving} className="btn-primary">
                      {heroOpacitySaving ? <><Loader className="w-4 h-4 animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> Save</>}
                    </button>
                  </div>
                </div>
              </div>

              {/* Christmas Theme */}
              <div className="card p-6">
                <div className="flex items-center gap-3 mb-1">
                  <span className="text-xl" aria-hidden="true">🎄</span>
                  <h2 className="font-serif font-bold text-navy-900 text-lg">Christmas Theme</h2>
                </div>
                <p className="text-slate-500 text-sm mb-4">Control the festive characters, gift drops, sleigh movement, and snowfall shown on public pages.</p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <button type="button" disabled={christmasSaving} onClick={() => { const next = !christmasEnabled; setChristmasEnabled(next); saveChristmasTheme(next, christmasSnow); }}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ${christmasEnabled ? 'bg-green-600' : 'bg-slate-300'}`}>
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${christmasEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <div>
                      <p className="font-medium text-navy-900 text-sm">Enable Christmas Theme</p>
                      <p className="text-xs text-slate-500">{christmasEnabled ? 'Santa, reindeer and snow are live for all visitors' : 'All Christmas effects are hidden'}</p>
                    </div>
                  </div>
                  <div className={`flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200 transition-opacity ${christmasEnabled ? '' : 'opacity-50'}`}>
                    <button type="button" disabled={christmasSaving || !christmasEnabled} onClick={() => { const next = !christmasSnow; setChristmasSnow(next); saveChristmasTheme(christmasEnabled, next); }}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ${christmasSnow ? 'bg-navy-700' : 'bg-slate-300'}`}>
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${christmasSnow ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <div>
                      <p className="font-medium text-navy-900 text-sm">Falling Snowflakes</p>
                      <p className="text-xs text-slate-500">{christmasSnow ? 'Snow falls gently across the screen' : 'No snow — only Santa and the reindeer'}</p>
                    </div>
                  </div>
                  <div className={`flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200 transition-opacity ${christmasEnabled ? '' : 'opacity-50'}`}>
                    <button type="button" disabled={christmasSaving || !christmasEnabled} onClick={() => { const next = !christmasGameEnabled; setChristmasGameEnabled(next); saveChristmasTheme(christmasEnabled, christmasSnow, next); }}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ${christmasGameEnabled ? 'bg-navy-700' : 'bg-slate-300'}`}>
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${christmasGameEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <div>
                      <p className="font-medium text-navy-900 text-sm">Gift Catch Game</p>
                      <p className="text-xs text-slate-500">{christmasGameEnabled ? 'Visitors can click falling gifts for points and a leaderboard' : 'Gifts fall as decoration only and cannot be collected'}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 pt-3">
                    <div>
                      <div className="flex items-center justify-between mb-1"><label className="label text-xs">Santa size</label><span className="text-xs font-semibold text-navy-700">{christmasDisplay.santaSize}px</span></div>
                      <input type="range" min="80" max="260" step="5" value={christmasDisplay.santaSize} onChange={(e) => setChristmasDisplay((current) => ({ ...current, santaSize: Number(e.target.value) }))} className="w-full" aria-label="Santa size" />
                      <p className="text-xs text-slate-400 mt-1">Adjusts the provided Santa image.</p>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1"><label className="label text-xs">Reindeer and sleigh size</label><span className="text-xs font-semibold text-navy-700">{christmasDisplay.reindeerSize}px</span></div>
                      <input type="range" min="80" max="240" step="4" value={christmasDisplay.reindeerSize} onChange={(e) => setChristmasDisplay((current) => ({ ...current, reindeerSize: Number(e.target.value) }))} className="w-full" aria-label="Reindeer and sleigh size" />
                      <p className="text-xs text-slate-400 mt-1">Keeps the flying decoration at the top edge.</p>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1"><label className="label text-xs">Gift size</label><span className="text-xs font-semibold text-navy-700">{christmasDisplay.giftSize}px</span></div>
                      <input type="range" min="8" max="32" step="1" value={christmasDisplay.giftSize} onChange={(e) => setChristmasDisplay((current) => ({ ...current, giftSize: Number(e.target.value) }))} className="w-full" aria-label="Gift size" />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1"><label className="label text-xs">Snowflake size</label><span className="text-xs font-semibold text-navy-700">{christmasDisplay.snowflakeSize}px</span></div>
                      <input type="range" min="4" max="20" step="1" value={christmasDisplay.snowflakeSize} onChange={(e) => setChristmasDisplay((current) => ({ ...current, snowflakeSize: Number(e.target.value) }))} className="w-full" aria-label="Snowflake size" disabled={!christmasSnow} />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1"><label className="label text-xs">Snowfall amount</label><span className="text-xs font-semibold text-navy-700">{christmasDisplay.snowDensity} flakes</span></div>
                      <input type="range" min="10" max="70" step="2" value={christmasDisplay.snowDensity} onChange={(e) => setChristmasDisplay((current) => ({ ...current, snowDensity: Number(e.target.value) }))} className="w-full" aria-label="Snowfall amount" disabled={!christmasSnow} />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1"><label className="label text-xs">Sleigh flight speed</label><span className="text-xs font-semibold text-navy-700">{christmasDisplay.flightSpeed}s</span></div>
                      <input type="range" min="10" max="40" step="1" value={christmasDisplay.flightSpeed} onChange={(e) => setChristmasDisplay((current) => ({ ...current, flightSpeed: Number(e.target.value) }))} className="w-full" aria-label="Sleigh flight speed" />
                      <p className="text-xs text-slate-400 mt-1">Lower seconds means a faster flight.</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
                    <button type="button" onClick={() => setChristmasDisplay(DEFAULT_CHRISTMAS_DISPLAY)} className="text-sm text-slate-500 hover:text-navy-700 transition-colors">Reset display values</button>
                    <button type="button" onClick={() => saveChristmasTheme(christmasEnabled, christmasSnow)} disabled={christmasSaving} className="btn-primary flex items-center gap-2">
                      {christmasSaving ? <><Loader className="w-4 h-4 animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> Save Christmas Settings</>}
                    </button>
                  </div>
                </div>
              </div>

              {/* Transaction Visibility moved to user Profile page */}

              {/* Role-Based Themes */}
              <div className="card p-6">
                <div className="flex items-center gap-3 mb-5">
                  <Palette className="w-5 h-5 text-navy-700" />
                  <div>
                    <h2 className="font-serif font-bold text-navy-900">Role-Based Profile Themes</h2>
                    <p className="text-slate-500 text-sm">Set default themes for each role. Applied to users without a personal theme override.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {([
                    { key: 'theme_role_admin', label: 'Admin Theme' },
                    { key: 'theme_role_faculty', label: 'Faculty Theme' },
                    { key: 'theme_role_student', label: 'Student Theme' },
                    { key: 'theme_role_standard', label: 'Standard User Theme' },
                    { key: 'theme_role_finance', label: 'Finance User Theme' },
                    { key: 'theme_graduated', label: 'Graduated Student Theme' },
                    { key: 'theme_banned', label: 'Banned User Theme' },
                  ] as { key: keyof typeof roleThemes; label: string }[]).map(({ key, label }) => (
                    <div key={key}>
                      <label className="label text-xs">{label}</label>
                      <select value={roleThemes[key]} onChange={(e) => setRoleThemes((t) => ({ ...t, [key]: e.target.value }))} className="input-field">
                        {THEMES.map((t) => <option key={t.id} value={t.id}>{t.label}{t.animated ? ' ✨' : ''}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
                {roleThemesSaveSuccess && (
                  <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm mt-4 animate-fade-in">
                    <Check className="w-4 h-4 flex-shrink-0" />
                    <span>Theme settings saved and synced successfully! All users without a personal theme override have been updated.</span>
                  </div>
                )}
                <div className="flex justify-end pt-4 border-t border-slate-100 mt-4">
                  <button onClick={saveRoleThemes} disabled={roleThemesSaving} className="btn-primary flex items-center gap-2">
                    {roleThemesSaving ? <><Loader className="w-4 h-4 animate-spin" /> Saving & Syncing...</> : <><Save className="w-4 h-4" /> Save & Sync Theme Settings</>}
                  </button>
                </div>
              </div>

              {/* Site Image Settings */}
              <div className="card p-6">
                <h2 className="font-serif font-bold text-navy-900 text-lg mb-1">Site Image Settings</h2>
                <p className="text-slate-500 text-sm mb-5">Upload photos directly to update images displayed on the site.</p>
                {settingsError && (
                  <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg mb-4 text-red-700 text-sm">
                    <AlertCircle className="w-4 h-4 mt-0.5" />{settingsError}
                  </div>
                )}
                {settingsSuccess && (
                  <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg mb-4 text-green-700 text-sm">
                    <Check className="w-4 h-4" /> Image updated successfully!
                  </div>
                )}
                <div className="space-y-5">
                  {siteSettings.filter((s) => s.setting_type === 'image').map((setting) => (
                    <div key={setting.id} className="border border-slate-200 rounded-xl p-4 hover:border-slate-300 transition-colors">
                      <div className="flex items-start gap-4">
                        <div className="w-36 h-24 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0">
                          <img src={setting.setting_value} alt={setting.description || setting.setting_key}
                            className="w-full h-full object-cover"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-navy-900 mb-0.5">
                            {setting.setting_key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                          </p>
                          <p className="text-xs text-slate-500 mb-3">{setting.description}</p>
                          <div className="flex items-center gap-3 flex-wrap">
                            <label htmlFor={`upload-${setting.setting_key}`}
                              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${settingUploading === setting.setting_key ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-navy-800 text-white hover:bg-navy-700'}`}>
                              {settingUploading === setting.setting_key
                                ? <><Loader className="w-4 h-4 animate-spin" /> Uploading...</>
                                : <><Upload className="w-4 h-4" /> Upload New Image</>}
                            </label>
                            <input id={`upload-${setting.setting_key}`} type="file" accept="image/*" className="hidden"
                              disabled={settingUploading !== null}
                              onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadSiteImage(setting.setting_key, f); e.target.value = ''; }} />
                            <span className="text-xs text-slate-400">JPG, PNG, WebP recommended</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Board Members section moved to Faculty tab */}
            </div>
          )}

          {/* PAYMENT */}
          {tab === 'payment' && (
            <div className="space-y-6">
              <div className="card p-6">
                <div className="flex items-center gap-3 mb-6">
                  <CreditCard className="w-5 h-5 text-navy-700" />
                  <h2 className="font-serif font-bold text-navy-900">Razorpay Payment Settings</h2>
                </div>
                {paymentSettingsSuccess && (
                  <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg mb-4 text-green-700 text-sm">
                    <Check className="w-4 h-4" /> Payment settings saved successfully!
                  </div>
                )}
                <form onSubmit={savePaymentSettings} className="space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <button type="button" onClick={() => setRazorpayEnabled(!razorpayEnabled)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${razorpayEnabled ? 'bg-navy-700' : 'bg-slate-300'}`}>
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${razorpayEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <div>
                      <p className="font-medium text-navy-900 text-sm">Enable Razorpay Payments</p>
                      <p className="text-xs text-slate-500">{razorpayEnabled ? 'Online payments are active' : 'Online payments are disabled'}</p>
                    </div>
                  </div>
                  <div><label className="label">Key ID</label><input type="text" value={razorpayKeyId} onChange={(e) => setRazorpayKeyId(e.target.value)} className="input-field font-mono" placeholder="rzp_live_..." /></div>
                  <div><label className="label">Key Secret</label><input type="password" value={razorpayKeySecret} onChange={(e) => setRazorpayKeySecret(e.target.value)} className="input-field font-mono" placeholder="••••••••••••" /></div>
                  <div><label className="label">Webhook Secret</label><input type="password" value={razorpayWebhookSecret} onChange={(e) => setRazorpayWebhookSecret(e.target.value)} className="input-field font-mono" placeholder="••••••••••••" /></div>
                  <div className="flex justify-end pt-4 border-t border-slate-100">
                    <button type="submit" disabled={paymentSettingsSaving} className="btn-primary flex items-center gap-2">
                      {paymentSettingsSaving ? <><Loader className="w-4 h-4 animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> Save Settings</>}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* MESSAGES */}
          {tab === 'messages' && (
            <div className="space-y-4">
              <div className="card overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="font-serif font-bold text-navy-900">Contact Messages ({contactMessages.length})</h2>
                  {stats.unread_messages > 0 && (
                    <span className="bg-red-500 text-white text-xs font-semibold px-2.5 py-1 rounded-full">{stats.unread_messages} unread</span>
                  )}
                </div>
                {contactMessages.length === 0 ? (
                  <div className="text-center py-16"><Mail className="w-10 h-10 text-slate-300 mx-auto mb-3" /><p className="text-slate-500">No messages yet.</p></div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {contactMessages.map((msg) => (
                      <div key={msg.id} className={`p-5 transition-colors ${msg.is_read ? 'bg-white' : 'bg-blue-50/40'}`}>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${msg.is_read ? 'bg-slate-100' : 'bg-navy-100'}`}>
                              <span className={`text-sm font-bold ${msg.is_read ? 'text-slate-600' : 'text-navy-700'}`}>{msg.name?.[0]?.toUpperCase() ?? '?'}</span>
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold text-navy-900 text-sm">{msg.name}</p>
                                {!msg.is_read && <span className="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full font-medium">New</span>}
                                {msg.subject && <span className="text-xs text-slate-500 capitalize">· {msg.subject.replace(/_/g, ' ')}</span>}
                              </div>
                              <a href={`mailto:${msg.email}`} className="text-xs text-navy-600 hover:text-navy-800 transition-colors">{msg.email}</a>
                              <p className="text-slate-700 text-sm mt-2 leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                              <p className="text-slate-400 text-xs mt-2">{new Date(msg.submitted_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            {!msg.is_read && (
                              <button onClick={() => markMessageRead(msg.id)} className="p-1.5 text-blue-600 hover:text-blue-800 rounded hover:bg-blue-50 transition-colors" title="Mark as read">
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button onClick={() => deleteMessage(msg.id)} className="p-1.5 text-red-500 hover:text-red-700 rounded hover:bg-red-50 transition-colors">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      </div>

      {/* Board Member Edit Modal */}
      {editingBoardMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setEditingBoardMember(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-serif font-bold text-navy-900">Edit Board Member</h2>
              <button onClick={() => setEditingBoardMember(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveBoardMemberEdit} className="space-y-4">
              <div><label className="label text-xs">Full Name *</label><input value={boardEditForm.name} onChange={(e) => setBoardEditForm((f) => ({ ...f, name: e.target.value }))} className="input-field" required /></div>
              <div><label className="label text-xs">Designation</label><input value={boardEditForm.designation} onChange={(e) => setBoardEditForm((f) => ({ ...f, designation: e.target.value }))} className="input-field" /></div>
              <div><label className="label text-xs">Display Order</label><input type="number" value={boardEditForm.display_order} onChange={(e) => setBoardEditForm((f) => ({ ...f, display_order: parseInt(e.target.value) || 0 }))} className="input-field" /></div>
              <div>
                <label className="label text-xs">Photo</label>
                <label className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer w-fit border border-slate-300 ${boardEditPhotoUploading ? 'text-slate-400' : 'text-slate-700 hover:bg-slate-50'}`}>
                  {boardEditPhotoUploading ? <><Loader className="w-4 h-4 animate-spin" /> Uploading...</> : <><Upload className="w-4 h-4" /> Change Photo</>}
                  <input type="file" accept="image/*" className="hidden" disabled={boardEditPhotoUploading} onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setBoardEditPhotoUploading(true);
                    const ext = f.name.split('.').pop();
                    const fileName = `board/${Date.now()}.${ext}`;
                    const { error } = await supabase.storage.from('photos').upload(fileName, f, { upsert: true });
                    if (!error) {
                      const { data: { publicUrl } } = supabase.storage.from('photos').getPublicUrl(fileName);
                      setBoardEditForm((bf) => ({ ...bf, photo_url: publicUrl }));
                    }
                    setBoardEditPhotoUploading(false);
                  }} />
                </label>
                {boardEditForm.photo_url && <img src={boardEditForm.photo_url} alt="" className="w-16 h-16 rounded-full object-cover mt-2" />}
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={savingBoardEdit} className="btn-primary">{savingBoardEdit ? 'Saving...' : 'Save Changes'}</button>
                <button type="button" onClick={() => setEditingBoardMember(null)} className="btn-secondary">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Graduation Modal */}
      {showGraduationModal && graduationForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowGraduationModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 bg-gold-100 rounded-full flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-gold-600" />
              </div>
              <div>
                <h2 className="text-lg font-serif font-bold text-navy-900">Graduate Student</h2>
                <p className="text-sm text-slate-500">{graduationForm.userName}</p>
              </div>
              <button onClick={() => setShowGraduationModal(false)} className="ml-auto text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            {graduationError && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg mb-4 text-red-700 text-sm">
                <AlertCircle className="w-4 h-4" /> {graduationError}
              </div>
            )}
            <form onSubmit={processGraduation} className="space-y-4">
              <div><label className="label text-xs">Course</label><input value={graduationForm.course} onChange={(e) => setGraduationForm((f) => f ? { ...f, course: e.target.value } : f)} className="input-field" placeholder="BTh, DipTh, CTh..." /></div>
              <div><label className="label text-xs">Completion Date *</label><input type="date" value={graduationForm.completionDate} onChange={(e) => setGraduationForm((f) => f ? { ...f, completionDate: e.target.value } : f)} className="input-field" required /></div>
              <div><label className="label text-xs">PATA Registration No.</label><input value={graduationForm.pataRegNo} onChange={(e) => setGraduationForm((f) => f ? { ...f, pataRegNo: e.target.value } : f)} className="input-field font-mono" placeholder="PATA-2024-001" /></div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={processingGraduation} className="btn-primary">
                  {processingGraduation ? <><Loader className="w-4 h-4 animate-spin" /> Processing...</> : <><GraduationCap className="w-4 h-4" /> Confirm Graduation</>}
                </button>
                <button type="button" onClick={() => setShowGraduationModal(false)} className="btn-secondary">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmConfig && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setConfirmConfig(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3 mb-4">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${confirmConfig.danger ? 'bg-red-100' : 'bg-navy-100'}`}>
                <AlertTriangle className={`w-5 h-5 ${confirmConfig.danger ? 'text-red-600' : 'text-navy-600'}`} />
              </div>
              <div>
                <h3 className="font-serif font-bold text-navy-900">{confirmConfig.title}</h3>
                <p className="text-sm text-slate-600 mt-1">{confirmConfig.message}</p>
                {confirmConfig.detail && <p className="text-xs text-slate-400 mt-1">{confirmConfig.detail}</p>}
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConfirmConfig(null)} className="btn-secondary text-sm">Cancel</button>
              <button onClick={confirmConfig.onConfirm} className={`text-sm px-4 py-2 rounded-lg font-medium text-white transition-colors ${confirmConfig.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-navy-800 hover:bg-navy-700'}`}>
                {confirmConfig.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
