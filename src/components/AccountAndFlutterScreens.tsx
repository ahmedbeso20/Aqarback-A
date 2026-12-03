import React, { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  ChevronLeft,
  Code2,
  Copy,
  Download,
  FileText,
  Globe,
  HelpCircle,
  Lock,
  LogOut,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import type { FlutterFileEntry, SupportTicket, UserProfile } from '../types';

interface AccountScreenProps {
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  onOpenFlutterExport: () => void;
  onLogout: () => Promise<void>;
}

export const AccountScreen: React.FC<AccountScreenProps> = ({
  user,
  onUserUpdated,
  onOpenFlutterExport,
  onLogout,
}) => {
  const [activeModal, setActiveModal] = useState<'profile' | 'security' | 'support' | 'terms' | null>(null);
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const initial = user.fullName.trim().charAt(0) || 'أ';

  async function toggleNotifications() {
    setError(null);
    try {
      const { user: updated } = await api.updatePreferences({
        notificationsEnabled: !user.notificationsEnabled,
      });
      onUserUpdated(updated);
      setToast(updated.notificationsEnabled ? 'تم تفعيل الإشعارات.' : 'تم إيقاف الإشعارات.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث الإعدادات.');
    }
  }

  async function toggleLanguage() {
    setError(null);
    const nextLang = user.language === 'ar' ? 'en' : 'ar';
    try {
      const { user: updated } = await api.updatePreferences({ language: nextLang });
      onUserUpdated(updated);
      setToast(nextLang === 'ar' ? 'تم ضبط لغة الإشعارات إلى العربية.' : 'تم ضبط لغة الإشعارات إلى English.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تغيير اللغة.');
    }
  }

  async function openSupportModal() {
    setActiveModal('support');
    setError(null);
    try {
      const { tickets: loaded } = await api.getSupportTickets();
      setTickets(loaded);
    } catch {
      setTickets([]);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { user: updated } = await api.updateProfile({ fullName: fullName.trim(), phone: phone.trim() });
      onUserUpdated(updated);
      setActiveModal(null);
      setToast('تم تحديث البيانات الشخصية بنجاح.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ البيانات.');
    } finally {
      setBusy(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setActiveModal(null);
      setToast('تم تحديث كلمة المرور بنجاح.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تغيير كلمة المرور.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSendTicket(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { ticket } = await api.createSupportTicket({
        subject: supportSubject.trim(),
        message: supportMessage.trim(),
      });
      setTickets((prev) => [ticket, ...prev]);
      setSupportSubject('');
      setSupportMessage('');
      setToast('تم إرسال رسالة الدعم.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال الرسالة.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D2C33]">حسابي</h1>

      {toast && (
        <div className="rounded-2xl bg-[#E1F3F0] border border-[#BFDCD6] px-4 py-3 text-sm text-[#0D4A56] font-medium">
          {toast}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-2xl bg-[#FDECE4] border border-[#F5C5B0] px-4 py-3 text-sm text-[#9A3A15]">
          {error}
        </div>
      )}

      {/* Profile Header Card matching Screen 12 */}
      <div className="rounded-3xl bg-white border border-[#DFECEA] p-6 flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-[#FDECE4] text-[#B84517] font-display font-extrabold text-2xl flex items-center justify-center shrink-0">
          {initial}
        </div>
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold text-[#0D2C33] truncate">{user.fullName}</h2>
          <p className="text-sm text-[#5A7177] truncate" dir="ltr">
            {user.email}
          </p>
          {user.verified && (
            <span className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E1F3F0] text-[#0D4A56] text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>حساب موثّق</span>
            </span>
          )}
        </div>
      </div>

      {/* Settings List Card matching Screen 12 */}
      <div className="rounded-3xl bg-white border border-[#DFECEA] divide-y divide-[#EDF3F2] overflow-hidden">
        <button
          type="button"
          onClick={() => {
            setFullName(user.fullName);
            setPhone(user.phone);
            setError(null);
            setActiveModal('profile');
          }}
          className="w-full min-h-[64px] px-5 flex items-center justify-between hover:bg-[#F7FAFA] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[#E1F3F0] text-[#0D4A56] flex items-center justify-center">
              <User className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-[#0D2C33]">البيانات الشخصية</span>
          </div>
          <ChevronLeft className="w-5 h-5 text-[#7A9196]" />
        </button>

        <div className="w-full min-h-[64px] px-5 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[#E1F3F0] text-[#0D4A56] flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-[#0D2C33]">الإشعارات</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={user.notificationsEnabled}
            aria-label="تفعيل الإشعارات"
            onClick={toggleNotifications}
            className={`w-13 h-7 rounded-full p-1 transition-colors cursor-pointer flex items-center ${
              user.notificationsEnabled ? 'bg-[#0D4A56] justify-start' : 'bg-[#CBD8D6] justify-end'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setActiveModal('security');
          }}
          className="w-full min-h-[64px] px-5 flex items-center justify-between hover:bg-[#F7FAFA] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[#E1F3F0] text-[#0D4A56] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-[#0D2C33]">الأمان وكلمة المرور</span>
          </div>
          <ChevronLeft className="w-5 h-5 text-[#7A9196]" />
        </button>

        <button
          type="button"
          onClick={toggleLanguage}
          className="w-full min-h-[64px] px-5 flex items-center justify-between hover:bg-[#F7FAFA] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[#E1F3F0] text-[#0D4A56] flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-[#0D2C33]">اللغة</span>
          </div>
          <span className="text-sm font-medium text-[#5A7177]">
            {user.language === 'ar' ? 'العربية' : 'English'}
          </span>
        </button>

        <button
          type="button"
          onClick={openSupportModal}
          className="w-full min-h-[64px] px-5 flex items-center justify-between hover:bg-[#F7FAFA] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[#E1F3F0] text-[#0D4A56] flex items-center justify-center">
              <HelpCircle className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-[#0D2C33]">المساعدة والدعم</span>
          </div>
          <ChevronLeft className="w-5 h-5 text-[#7A9196]" />
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('terms')}
          className="w-full min-h-[64px] px-5 flex items-center justify-between hover:bg-[#F7FAFA] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[#E1F3F0] text-[#0D4A56] flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-[#0D2C33]">الشروط والخصوصية</span>
          </div>
          <ChevronLeft className="w-5 h-5 text-[#7A9196]" />
        </button>

        <button
          type="button"
          onClick={onOpenFlutterExport}
          className="w-full min-h-[64px] px-5 flex items-center justify-between hover:bg-[#FFF9F6] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[#FDECE4] text-[#C24A19] flex items-center justify-center">
              <Code2 className="w-5 h-5" />
            </span>
            <div className="text-right">
              <p className="font-display font-bold text-[#0D2C33]">مشروع Flutter & Dart الكامل</p>
              <p className="text-xs text-[#5A7177]">استعراض وتحميل كود التطبيق مع API و GPS و SQLite</p>
            </div>
          </div>
          <ChevronLeft className="w-5 h-5 text-[#C24A19]" />
        </button>
      </div>

      {/* Logout Button matching Screen 12 */}
      <button
        type="button"
        onClick={onLogout}
        className="w-full min-h-[52px] rounded-full bg-white hover:bg-[#FDECE4]/50 border border-[#F5C5B0] text-[#C24A19] font-display font-bold text-base flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
      >
        <LogOut className="w-5 h-5" />
        <span>تسجيل الخروج</span>
      </button>

      <p className="text-center text-xs text-[#738A8F]">Aqar-Back v1.0</p>

      {/* Modals */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#0D2C33]">
                {activeModal === 'profile'
                  ? 'تعديل البيانات الشخصية'
                  : activeModal === 'security'
                    ? 'الأمان وكلمة المرور'
                    : activeModal === 'support'
                      ? 'المساعدة والدعم'
                      : 'الشروط والخصوصية'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-full hover:bg-[#F3F7F6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeModal === 'profile' && (
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label htmlFor="edit-name" className="block text-sm font-medium text-[#465E64] mb-1">
                    الاسم الكامل
                  </label>
                  <input
                    id="edit-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C8D8D6]"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="edit-phone" className="block text-sm font-medium text-[#465E64] mb-1">
                    رقم الجوال
                  </label>
                  <input
                    id="edit-phone"
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C8D8D6] text-right font-mono"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[46px] rounded-full bg-[#0D4A56] text-white font-display font-bold cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </button>
              </form>
            )}

            {activeModal === 'security' && (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label htmlFor="cur-pass" className="block text-sm font-medium text-[#465E64] mb-1">
                    كلمة المرور الحالية
                  </label>
                  <input
                    id="cur-pass"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C8D8D6]"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="new-pass" className="block text-sm font-medium text-[#465E64] mb-1">
                    كلمة المرور الجديدة (٨ أحرف على الأقل)
                  </label>
                  <input
                    id="new-pass"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C8D8D6]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[46px] rounded-full bg-[#0D4A56] text-white font-display font-bold cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'جاري التحديث...' : 'تغيير كلمة المرور'}
                </button>
              </form>
            )}

            {activeModal === 'support' && (
              <div className="space-y-4">
                <form onSubmit={handleSendTicket} className="space-y-3">
                  <input
                    type="text"
                    aria-label="موضوع التذكرة"
                    value={supportSubject}
                    onChange={(e) => setSupportSubject(e.target.value)}
                    placeholder="عنوان الاستفسار"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#C8D8D6]"
                    required
                  />
                  <textarea
                    rows={3}
                    aria-label="تفاصيل الاستفسار"
                    value={supportMessage}
                    onChange={(e) => setSupportMessage(e.target.value)}
                    placeholder="اكتب رسالتك لفريق الدعم..."
                    className="w-full p-3.5 rounded-xl border border-[#C8D8D6]"
                    required
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[44px] rounded-full bg-[#FF7843] text-[#0D2C33] font-display font-bold cursor-pointer"
                  >
                    إرسال تذكرة دعم
                  </button>
                </form>

                {tickets.length > 0 && (
                  <div className="pt-3 border-t border-[#EDF3F2] space-y-2">
                    <p className="text-xs font-bold text-[#5A7177]">تذاكرك السابقة</p>
                    {tickets.map((t) => (
                      <div key={t.id} className="rounded-2xl bg-[#F4F8F7] p-3 text-sm">
                        <p className="font-bold text-[#0D2C33]">{t.subject}</p>
                        <p className="text-xs text-[#5A7177] mt-0.5">{t.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeModal === 'terms' && (
              <div className="text-sm text-[#465E64] space-y-3 leading-relaxed">
                <p>
                  تحفظ منصة <strong>Aqar-Back</strong> سرية جميع العقود والمستندات المرفوعة وتُستخدم حصراً
                  لمراجعة طلبات الإرجاع أو إعادة البيع مع المطور العقاري المعتمد.
                </p>
                <p>
                  تُستخدم إحداثيات GPS فقط لتوثيق موقع الوحدة العقارية وحساب المسافات، ويتم تشفير كلمات
                  المرور وجلسات المستخدمين على الخادم.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const FlutterExportScreen: React.FC = () => {
  const [files, setFiles] = useState<FlutterFileEntry[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getFlutterFiles()
      .then(({ files: loaded }) => {
        if (!active) return;
        setFiles(loaded);
        if (loaded.length > 0) setSelectedPath(loaded[0].path);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'تعذر تحميل ملفات Flutter.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentFile = files.find((f) => f.path === selectedPath) ?? files[0];

  async function handleDownloadZip() {
    setDownloading(true);
    setError(null);
    try {
      const blob = await api.downloadFlutterZip();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'aqar_back_flutter_project.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل الحزمة.');
    } finally {
      setDownloading(false);
    }
  }

  async function handleCopy() {
    if (!currentFile) return;
    await navigator.clipboard.writeText(currentFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D2C33]">
            مشروع Flutter & Dart الكامل
          </h1>
          <p className="text-sm text-[#5A7177] mt-1">
            كود Flutter و Dart جاهز للتشغيل يضم الشاشات الـ ١٢ مع خدمة REST API وقاعدة بيانات SQLite (sqflite) ومستشعر GPS (geolocator).
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloading || loading}
          className="inline-flex items-center gap-2 min-h-[46px] px-6 rounded-full bg-[#FF7843] hover:bg-[#F2652E] text-[#0D2C33] font-display font-bold text-sm transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>{downloading ? 'جاري التجهيز...' : 'تحميل المشروع كامل (.zip)'}</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl bg-[#FDECE4] px-4 py-3 text-sm text-[#9A3A15]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl bg-white border border-[#DFECEA] p-10 text-center text-[#5A7177]">
          جاري تحميل ملفات مشروع Flutter & Dart...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* File List */}
          <div className="lg:col-span-4 rounded-3xl bg-white border border-[#DFECEA] p-3 space-y-1 max-h-[560px] overflow-y-auto">
            {files.map((file) => {
              const active = file.path === currentFile?.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl font-mono text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0D4A56] text-white font-semibold'
                      : 'text-[#355056] hover:bg-[#F3F7F6]'
                  }`}
                  dir="ltr"
                >
                  <span className="truncate">{file.path}</span>
                  <span className={`text-[10px] shrink-0 ${active ? 'text-[#B5D6DC]' : 'text-[#7C9398]'}`}>
                    {(file.sizeBytes / 1024).toFixed(1)}KB
                  </span>
                </button>
              );
            })}
          </div>

          {/* Code Viewer */}
          <div className="lg:col-span-8 rounded-3xl bg-[#0D2C33] text-[#E6F1F0] overflow-hidden border border-[#19454E]">
            <div className="px-5 py-3.5 bg-[#092127] border-b border-white/10 flex items-center justify-between gap-3">
              <span className="font-mono text-xs text-[#9AC2C9]" dir="ltr">
                {currentFile?.path}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#FF7843]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'تم النسخ' : 'نسخ الكود'}</span>
              </button>
            </div>
            <pre
              className="p-5 text-xs font-mono leading-relaxed overflow-x-auto max-h-[510px] overflow-y-auto text-left"
              dir="ltr"
            >
              <code>{currentFile?.content}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
