import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Home,
  Lock,
  Mail,
  MapPin,
  RotateCcw,
  Smartphone,
  Tag,
  User,
} from 'lucide-react';
import { api } from '../services/api';
import type { UserProfile } from '../types';

interface WelcomeProps {
  onStartRegister: () => void;
  onStartLogin: () => void;
  onDemoLogin: () => Promise<void>;
  loadingDemo: boolean;
}

export const WelcomeScreen: React.FC<WelcomeProps> = ({
  onStartRegister,
  onStartLogin,
  onDemoLogin,
  loadingDemo,
}) => {
  return (
    <div className="min-h-screen bg-[#0D4A56] text-white flex flex-col">
      <div className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center px-6 sm:px-10 py-10 lg:py-14">
        {/* Right Column (RTL Primary): Brand, Value Proposition & Actions */}
        <div className="lg:col-span-6 flex flex-col items-start">
          <div className="w-16 h-16 rounded-2xl bg-[#FF7843] flex items-center justify-center shadow-lg shadow-black/20 mb-8">
            <Home className="w-8 h-8 text-[#0D2C33]" strokeWidth={2.2} />
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-4">
            Aqar-Back
          </h1>

          <p className="text-lg sm:text-xl text-[#CDE3E7] leading-relaxed max-w-xl mb-7">
            أرجع عقارك للمطور أو أعد بيعه، بخطوات واضحة وبدون تعقيد.
          </p>

          {/* Feature Highlights matching Screen 1 */}
          <div className="flex flex-wrap items-center gap-3 mb-10">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E1F3F0] text-[#0D4A56] text-sm font-semibold">
              <RotateCcw className="w-4 h-4" />
              إرجاع للمطور
            </span>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FDECE4] text-[#9A3A15] text-sm font-semibold">
              <Tag className="w-4 h-4" />
              Resale
            </span>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 text-[#E1F3F0] text-sm font-medium border border-white/15">
              <MapPin className="w-4 h-4 text-[#FF7843]" />
              توثيق GPS وقاعدة بيانات فورية
            </span>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="w-full max-w-md flex flex-col gap-3.5">
            <button
              type="button"
              onClick={onStartRegister}
              className="w-full min-h-[52px] rounded-full bg-[#FF7843] hover:bg-[#F2652E] text-[#0D2C33] font-display font-bold text-lg transition-colors cursor-pointer shadow-lg shadow-black/15"
            >
              ابدأ الآن
            </button>

            <button
              type="button"
              onClick={onStartLogin}
              className="w-full min-h-[52px] rounded-full border-2 border-[#7FA6AE] hover:border-white hover:bg-white/10 text-white font-display font-bold text-lg transition-colors cursor-pointer"
            >
              تسجيل الدخول
            </button>

            <button
              type="button"
              onClick={onDemoLogin}
              disabled={loadingDemo}
              className="mt-1 text-sm text-[#B7D5DA] hover:text-white underline underline-offset-4 self-center py-2 cursor-pointer disabled:opacity-60"
            >
              {loadingDemo ? 'جاري الدخول إلى حساب التجربة...' : 'دخول سريع بحساب التجربة (أحمد)'}
            </button>
          </div>
        </div>

        {/* Left Column (RTL Secondary): Iconic 5-Bar Architectural Skyline from Screen 1 */}
        <div className="lg:col-span-6 flex flex-col justify-end">
          <div className="bg-[#093A44] border border-white/10 rounded-3xl p-8 sm:p-10 shadow-2xl shadow-black/25">
            <div className="flex items-center justify-between text-xs text-[#9CC0C7] mb-8">
              <span>متابعة الإرجاع وإعادة البيع</span>
              <span className="font-mono tabular-nums">API · SQLite · GPS · Flutter</span>
            </div>

            {/* Iconic 5-bar chart/skyline matching Screen 1 exactly */}
            <div
              className="h-64 sm:h-72 flex items-end justify-between gap-3 sm:gap-5 px-2 border-b-2 border-[#6B97A0]/60 pb-0"
              aria-hidden="true"
            >
              <div className="flex-1 h-[42%] rounded-t-2xl bg-[#145B68]" />
              <div className="flex-1 h-[90%] rounded-t-2xl bg-[#FF7843] shadow-lg shadow-[#FF7843]/20" />
              <div className="flex-1 h-[60%] rounded-t-2xl bg-[#1E7282]" />
              <div className="flex-1 h-[24%] rounded-t-2xl bg-[#0A3740]" />
              <div className="flex-1 h-[54%] rounded-t-2xl bg-[#145B68]" />
            </div>

            <div className="grid grid-cols-3 gap-4 mt-7 pt-5 border-t border-white/10 text-center">
              <div>
                <p className="font-display text-xl sm:text-2xl font-bold text-white tabular-nums">١٢</p>
                <p className="text-xs text-[#A8C8CE] mt-0.5">شاشة متكاملة</p>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-bold text-[#FF7843] tabular-nums">٥ مراحل</p>
                <p className="text-xs text-[#A8C8CE] mt-0.5">تتبع لحظي للطلب</p>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-bold text-white tabular-nums">GPS</p>
                <p className="text-xs text-[#A8C8CE] mt-0.5">توثيق موقع الوحدة</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface RegisterProps {
  onBack: () => void;
  onGoLogin: () => void;
  onSuccess: (user: UserProfile) => void;
}

export const RegisterScreen: React.FC<RegisterProps> = ({ onBack, onGoLogin, onSuccess }) => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('يرجى كتابة الاسم الكامل كما في الهوية.');
      return;
    }
    if (!email.trim().includes('@')) {
      setError('يرجى إدخال بريد إلكتروني صحيح.');
      return;
    }
    if (password.length < 8) {
      setError('كلمة المرور يجب أن تكون ٨ أحرف على الأقل.');
      return;
    }
    if (password !== confirmPassword) {
      setError('كلمتا المرور غير متطابقتين.');
      return;
    }
    if (!acceptedTerms) {
      setError('يرجى الموافقة على الشروط والأحكام وسياسة الخصوصية.');
      return;
    }

    setSubmitting(true);
    try {
      const normalizedPhone = phone.trim() ? `+20 ${phone.trim().replace(/^\+?20\s*/, '')}` : '+20 100 000 0000';
      const { user } = await api.register({
        fullName: fullName.trim(),
        phone: normalizedPhone,
        email: email.trim(),
        password,
      });
      onSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء الحساب.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F3F7F6] grid grid-cols-1 lg:grid-cols-12">
      {/* Side Brand Panel on Desktop */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#0D4A56] text-white p-12 flex-col justify-between">
        <div>
          <div className="w-14 h-14 rounded-2xl bg-[#FF7843] flex items-center justify-center mb-6">
            <Home className="w-7 h-7 text-[#0D2C33]" />
          </div>
          <h2 className="font-display text-3xl font-extrabold mb-3">Aqar-Back</h2>
          <p className="text-[#C8E0E4] leading-relaxed">
            أدر عقاراتك، قدّم طلبات الإرجاع للمطور مع المستندات الموثقة، أو اعرض وحدتك لإعادة البيع وتلقّ عروضاً من مشترين موثّقين.
          </p>
        </div>
        <div className="h-44 flex items-end gap-3 border-b border-white/25">
          <div className="flex-1 h-[45%] rounded-t-xl bg-[#165D6B]" />
          <div className="flex-1 h-[88%] rounded-t-xl bg-[#FF7843]" />
          <div className="flex-1 h-[62%] rounded-t-xl bg-[#1F7585]" />
          <div className="flex-1 h-[30%] rounded-t-xl bg-[#0A3842]" />
        </div>
      </div>

      {/* Form Area */}
      <div className="lg:col-span-7 flex flex-col justify-center px-6 sm:px-12 py-8 max-w-2xl w-full mx-auto">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[#5A7177] hover:text-[#0D4A56] text-sm font-medium mb-6 self-start cursor-pointer min-h-[40px]"
        >
          <ArrowRight className="w-4 h-4" />
          <span>إنشاء حساب</span>
        </button>

        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0D2C33] mb-2">
          أنشئ حسابك
        </h1>
        <p className="text-[#5A7177] mb-7">
          سجّل بياناتك لتتابع عقاراتك وتقدّم طلبات الإرجاع أو إعادة البيع.
        </p>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-2xl bg-[#FDECE4] border border-[#F5C5B0] px-4 py-3 text-sm text-[#9A3A15] font-medium"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-sm font-medium text-[#465E64] mb-1.5">
              الاسم الكامل
            </label>
            <div className="relative">
              <User className="w-5 h-5 text-[#6D858B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="reg-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="اكتب اسمك كما في الهوية"
                className="w-full h-13 pr-12 pl-4 rounded-2xl bg-white border border-[#C8D8D6] focus:border-[#0D4A56] text-[#0D2C33] placeholder:text-[#96AAAC]"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-sm font-medium text-[#465E64] mb-1.5">
              رقم الجوال
            </label>
            <div className="relative flex items-center">
              <Smartphone className="w-5 h-5 text-[#6D858B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <span className="absolute right-11 text-sm text-[#5A7177] font-mono border-l border-[#D8E5E3] pl-2.5" dir="ltr">
                +20
              </span>
              <input
                id="reg-phone"
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="100 000 0000"
                className="w-full h-13 pr-24 pl-4 rounded-2xl bg-white border border-[#C8D8D6] focus:border-[#0D4A56] text-[#0D2C33] text-right placeholder:text-[#96AAAC] font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-[#465E64] mb-1.5">
              البريد الإلكتروني
            </label>
            <div className="relative">
              <Mail className="w-5 h-5 text-[#6D858B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="reg-email"
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full h-13 pr-12 pl-4 rounded-2xl bg-white border border-[#C8D8D6] focus:border-[#0D4A56] text-[#0D2C33] text-right placeholder:text-[#96AAAC]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-[#465E64] mb-1.5">
                كلمة المرور
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-[#6D858B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="reg-password"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="٨ أحرف على الأقل"
                  className="w-full h-13 pr-12 pl-12 rounded-2xl bg-white border border-[#C8D8D6] focus:border-[#0D4A56] text-[#0D2C33] placeholder:text-[#96AAAC]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-1.5 text-[#6D858B] hover:text-[#0D4A56] cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-sm font-medium text-[#465E64] mb-1.5">
                تأكيد كلمة المرور
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-[#6D858B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="reg-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="أعد كتابة كلمة المرور"
                  className="w-full h-13 pr-12 pl-12 rounded-2xl bg-white border border-[#C8D8D6] focus:border-[#0D4A56] text-[#0D2C33] placeholder:text-[#96AAAC]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? 'إخفاء تأكيد كلمة المرور' : 'إظهار تأكيد كلمة المرور'}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-1.5 text-[#6D858B] hover:text-[#0D4A56] cursor-pointer"
                >
                  {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>

          <label className="flex items-center gap-3 pt-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="sr-only"
            />
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                acceptedTerms ? 'bg-[#0D4A56] text-white' : 'bg-white border-2 border-[#B9CCCA]'
              }`}
            >
              {acceptedTerms && <Check className="w-4 h-4" strokeWidth={3} />}
            </span>
            <span className="text-sm text-[#465E64]">
              أوافق على <strong className="text-[#0D4A56] underline">الشروط والأحكام</strong> و
              <strong className="text-[#0D4A56] underline">سياسة الخصوصية</strong>
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[52px] mt-4 rounded-full bg-[#FF7843] hover:bg-[#F2652E] text-[#0D2C33] font-display font-bold text-lg transition-colors cursor-pointer disabled:opacity-60 shadow-md shadow-[#FF7843]/20"
          >
            {submitting ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب'}
          </button>
        </form>

        <p className="text-center text-sm text-[#5A7177] mt-6">
          لديك حساب بالفعل؟{' '}
          <button
            type="button"
            onClick={onGoLogin}
            className="font-bold text-[#0D4A56] underline underline-offset-4 hover:text-[#FF7843] cursor-pointer"
          >
            تسجيل الدخول
          </button>
        </p>
      </div>
    </div>
  );
};

interface LoginProps {
  onBack: () => void;
  onGoRegister: () => void;
  onSuccess: (user: UserProfile) => void;
}

export const LoginScreen: React.FC<LoginProps> = ({ onBack, onGoRegister, onSuccess }) => {
  const [identifier, setIdentifier] = useState('ahmed@example.com');
  const [password, setPassword] = useState('AqarBack@2026');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // OTP Modal state
  const [otpMode, setOtpMode] = useState(false);
  const [otpIdentifier, setOtpIdentifier] = useState('ahmed@example.com');
  const [otpSentCode, setOtpSentCode] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { user } = await api.login({ identifier: identifier.trim(), password });
      onSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOtpLoading(true);
    try {
      const res = await api.requestOtp(otpIdentifier.trim());
      setOtpSentCode(res.previewOtp);
      setOtpInput(res.previewOtp);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال رمز التحقق.');
    } finally {
      setOtpLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOtpLoading(true);
    try {
      const { user } = await api.verifyOtp(otpIdentifier.trim(), otpInput.trim());
      onSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'رمز التحقق غير صحيح.');
    } finally {
      setOtpLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F3F7F6] grid grid-cols-1 lg:grid-cols-12">
      <div className="hidden lg:flex lg:col-span-5 bg-[#0D4A56] text-white p-12 flex-col justify-between">
        <div>
          <div className="w-14 h-14 rounded-2xl bg-[#FF7843] flex items-center justify-center mb-6">
            <Home className="w-7 h-7 text-[#0D2C33]" />
          </div>
          <h2 className="font-display text-3xl font-extrabold mb-3">Aqar-Back</h2>
          <p className="text-[#C8E0E4] leading-relaxed">
            سجّل دخولك لمتابعة حالة طلبات الإرجاع، قبول عروض إعادة البيع، وتحديث إحداثيات GPS الخاصة بعقاراتك.
          </p>
        </div>
        <div className="rounded-2xl bg-white/10 border border-white/15 p-5 text-sm text-[#D7EBEE]">
          <p className="font-bold text-white mb-1">حساب التجربة الجاهز</p>
          <p className="font-mono text-xs" dir="ltr">ahmed@example.com</p>
          <p className="text-xs text-[#B6D3D8] mt-1">مربوط بقاعدة بيانات SQLite حقيقية مع ٣ عقارات و٣ طلبات.</p>
        </div>
      </div>

      <div className="lg:col-span-7 flex flex-col justify-center px-6 sm:px-12 py-10 max-w-xl w-full mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[#FF7843] flex items-center justify-center shadow-sm">
            <Home className="w-7 h-7 text-[#0D2C33]" />
          </div>
          <button
            type="button"
            onClick={onBack}
            className="text-sm text-[#5A7177] hover:text-[#0D4A56] cursor-pointer min-h-[40px] px-2"
          >
            العودة للبداية
          </button>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0D2C33] mb-2">
          أهلاً بعودتك
        </h1>
        <p className="text-[#5A7177] mb-7">
          سجّل دخولك لمتابعة عقاراتك وطلباتك.
        </p>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-2xl bg-[#FDECE4] border border-[#F5C5B0] px-4 py-3 text-sm text-[#9A3A15] font-medium"
          >
            {error}
          </div>
        )}

        {!otpMode ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="login-id" className="block text-sm font-medium text-[#465E64] mb-1.5">
                البريد الإلكتروني أو رقم الجوال
              </label>
              <div className="relative">
                <Mail className="w-5 h-5 text-[#6D858B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-id"
                  type="text"
                  dir="ltr"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-13 pr-12 pl-4 rounded-2xl bg-white border border-[#C8D8D6] focus:border-[#0D4A56] text-[#0D2C33] text-right"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-pass" className="block text-sm font-medium text-[#465E64] mb-1.5">
                كلمة المرور
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-[#6D858B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-pass"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-13 pr-12 pl-12 rounded-2xl bg-white border border-[#C8D8D6] focus:border-[#0D4A56] text-[#0D2C33]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-1.5 text-[#6D858B] hover:text-[#0D4A56] cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <div className="flex justify-end mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setOtpMode(true);
                    setOtpSentCode(null);
                    setError(null);
                  }}
                  className="text-sm font-semibold text-[#0D4A56] underline underline-offset-4 hover:text-[#FF7843] cursor-pointer"
                >
                  نسيت كلمة المرور؟
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[52px] rounded-full bg-[#0D4A56] hover:bg-[#093740] text-white font-display font-bold text-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'جاري التحقق...' : 'تسجيل الدخول'}
            </button>

            <div className="flex items-center gap-4 my-3">
              <div className="h-px flex-1 bg-[#D2E0DE]" />
              <span className="text-sm text-[#6E8489]">أو</span>
              <div className="h-px flex-1 bg-[#D2E0DE]" />
            </div>

            <button
              type="button"
              onClick={() => {
                setOtpMode(true);
                setOtpSentCode(null);
                setError(null);
              }}
              className="w-full min-h-[52px] rounded-full bg-white hover:bg-[#E1F3F0]/50 border border-[#C4D6D4] text-[#0D4A56] font-display font-bold text-base flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <Smartphone className="w-5 h-5" />
              <span>الدخول برمز التحقق (OTP)</span>
            </button>
          </form>
        ) : (
          <div className="bg-white rounded-3xl border border-[#DCE8E6] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#0D2C33]">الدخول برمز التحقق (OTP)</h2>
              <button
                type="button"
                onClick={() => setOtpMode(false)}
                className="text-sm text-[#5A7177] hover:text-[#0D4A56] cursor-pointer"
              >
                رجوع لكلمة المرور
              </button>
            </div>

            {!otpSentCode ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label htmlFor="otp-id" className="block text-sm font-medium text-[#465E64] mb-1.5">
                    البريد الإلكتروني أو رقم الجوال المسجل
                  </label>
                  <input
                    id="otp-id"
                    type="text"
                    dir="ltr"
                    value={otpIdentifier}
                    onChange={(e) => setOtpIdentifier(e.target.value)}
                    className="w-full h-12 px-4 rounded-2xl bg-[#F7FAFA] border border-[#C8D8D6] text-right"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={otpLoading}
                  className="w-full min-h-[48px] rounded-full bg-[#0D4A56] hover:bg-[#093740] text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {otpLoading ? 'جاري الإرسال...' : 'إرسال رمز التحقق'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="rounded-2xl bg-[#E1F3F0] p-3.5 text-sm text-[#0D4A56]">
                  تم توليد رمز تحقق مؤقت من الخادم: <strong className="font-mono tracking-widest">{otpSentCode}</strong>
                </div>
                <div>
                  <label htmlFor="otp-code" className="block text-sm font-medium text-[#465E64] mb-1.5">
                    أدخل الرمز المكون من ٦ أرقام
                  </label>
                  <input
                    id="otp-code"
                    type="text"
                    dir="ltr"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    className="w-full h-12 px-4 rounded-2xl bg-[#F7FAFA] border border-[#C8D8D6] text-center font-mono text-lg tracking-widest"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={otpLoading}
                  className="w-full min-h-[48px] rounded-full bg-[#FF7843] hover:bg-[#F2652E] text-[#0D2C33] font-bold cursor-pointer disabled:opacity-60"
                >
                  {otpLoading ? 'جاري التحقق...' : 'تأكيد الرمز والدخول'}
                </button>
              </form>
            )}
          </div>
        )}

        <p className="text-center text-sm text-[#5A7177] mt-8">
          ليس لديك حساب؟{' '}
          <button
            type="button"
            onClick={onGoRegister}
            className="font-bold text-[#0D4A56] underline underline-offset-4 hover:text-[#FF7843] cursor-pointer"
          >
            أنشئ حساباً
          </button>
        </p>
      </div>
    </div>
  );
};
