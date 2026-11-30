import React, { useState } from 'react';
import {
  Flame,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Phone,
  MapPin,
  ArrowRight,
  Clock,
  ShieldCheck,
  UtensilsCrossed,
  Sun,
  Moon,
  Loader2,
  AlertCircle,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../store/authStore.js';
import { useTheme } from '../store/themeStore.js';
import { useToast } from '../store/toastStore.js';

type AuthMode = 'login' | 'register';

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  password?: string;
  confirmPassword?: string;
  form?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s().]{9,15}$/;

export const AuthPage: React.FC = () => {
  const { login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();

  const [mode, setMode] = useState<AuthMode>('login');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states (preserved on failed submission for better UX)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Password visibility toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errors, setErrors] = useState<FormErrors>({});

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrors({});
  };

  const clearFieldError = (field: keyof FormErrors) => {
    setErrors((prev) => {
      if (!prev[field] && !prev.form) return prev;
      const next = { ...prev };
      delete next[field];
      delete next.form;
      return next;
    });
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!email.trim()) {
      nextErrors.email = 'Vui lòng nhập địa chỉ email.';
    } else if (!EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = 'Định dạng email không hợp lệ (vd: ban@fastfood.vn).';
    }

    if (!password) {
      nextErrors.password = 'Vui lòng nhập mật khẩu.';
    } else if (password.length < 6) {
      nextErrors.password = 'Mật khẩu cần tối thiểu 6 ký tự.';
    }

    if (mode === 'register') {
      if (!name.trim()) {
        nextErrors.name = 'Vui lòng nhập họ và tên.';
      } else if (name.trim().length < 2) {
        nextErrors.name = 'Họ và tên cần tối thiểu 2 ký tự.';
      }

      if (!phone.trim()) {
        nextErrors.phone = 'Vui lòng nhập số điện thoại nhận hàng.';
      } else if (!PHONE_REGEX.test(phone.trim())) {
        nextErrors.phone = 'Số điện thoại không hợp lệ (9–15 chữ số).';
      }

      if (!address.trim()) {
        nextErrors.address = 'Vui lòng nhập địa chỉ giao hàng.';
      } else if (address.trim().length < 5) {
        nextErrors.address = 'Địa chỉ quá ngắn, vui lòng nhập rõ số nhà & đường.';
      }

      if (!confirmPassword) {
        nextErrors.confirmPassword = 'Vui lòng nhập lại mật khẩu để xác nhận.';
      } else if (confirmPassword !== password) {
        nextErrors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      addToast('Vui lòng kiểm tra lại các trường thông tin bị lỗi.', 'error');
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      if (mode === 'login') {
        await login({
          email: email.trim(),
          password,
        });
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
          address: address.trim(),
        });
      }
    } catch (error: any) {
      const message = error?.message || 'Thao tác không thành công. Vui lòng thử lại.';
      setErrors({ form: message });
      addToast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillDemoAccount = (role: 'admin' | 'customer') => {
    setMode('login');
    setErrors({});
    if (role === 'admin') {
      setEmail('admin@fastfood.vn');
      setPassword('Admin@123');
    } else {
      setEmail('customer@fastfood.vn');
      setPassword('Customer@123');
    }
  };

  const inputBaseClass =
    'w-full pl-11 pr-4 py-3 rounded-xl text-base sm:text-sm font-medium bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder:text-slate-400 border transition-all duration-200 focus:outline-none focus:ring-2';

  const getInputClass = (hasError?: string, extraPaddingRight = false) =>
    `${inputBaseClass} ${extraPaddingRight ? 'pr-12' : ''} ${
      hasError
        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/25 bg-red-50/40 dark:bg-red-950/20'
        : 'border-slate-200 dark:border-slate-700 hover:border-orange-300 dark:hover:border-orange-700 focus:border-orange-500 focus:ring-orange-500/25'
    }`;

  return (
    <div className="min-h-screen w-full bg-orange-50/40 dark:bg-slate-950 flex flex-col lg:grid lg:grid-cols-12 transition-colors">
      {/* Left Brand Showcase Panel */}
      <section className="relative lg:col-span-6 xl:col-span-7 overflow-hidden bg-gradient-to-br from-red-600 via-orange-600 to-amber-500 text-white p-6 sm:p-10 lg:p-14 flex flex-col justify-between">
        {/* Decorative geometric glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-amber-300/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-red-900/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.8) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Brand Logo Header */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-lg">
              <Flame className="w-7 h-7 text-amber-200 fill-amber-200" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight leading-none">
                FAST<span className="text-amber-200">FOOD</span>
              </h1>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-orange-100/90 mt-1">
                Hot &amp; Crispy Delivery
              </p>
            </div>
          </div>

          <div className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/20 backdrop-blur-md border border-white/15 text-xs font-semibold text-amber-100">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Nóng giòn từng phút</span>
          </div>
        </div>

        {/* Hero Copy & Food Showcase */}
        <div className="relative z-10 my-8 lg:my-0 max-w-xl">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-bold uppercase tracking-wider text-amber-100 mb-5">
            <UtensilsCrossed className="w-3.5 h-3.5" />
            Đặt món siêu tốc &amp; Quản trị thông minh
          </span>

          <h2 className="text-3xl sm:text-4xl xl:text-5xl font-black tracking-tight leading-[1.12] text-white">
            Hương vị bùng nổ, <br />
            <span className="text-amber-200">giao nóng tận cửa.</span>
          </h2>

          <p className="mt-4 text-sm sm:text-base text-orange-50/90 leading-relaxed max-w-lg">
            Thưởng thức Burger bò nướng lửa, Pizza phô mai kéo sợi và combo giòn rụm từ hệ thống
            cửa hàng FastFood. Đăng nhập để đặt hàng ngay hoặc quản lý vận hành toàn chuỗi.
          </p>

          {/* Appetizing Food Preview Cards */}
          <div className="hidden sm:grid grid-cols-2 gap-4 mt-8">
            <div className="group rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-3 flex items-center gap-3.5 transition-transform duration-200 hover:-translate-y-0.5">
              <img
                src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=300&auto=format&fit=crop&q=80"
                alt="Double Cheeseburger Supreme"
                className="w-16 h-16 rounded-xl object-cover shrink-0 shadow-md"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-amber-200 uppercase tracking-wider">Best Seller</p>
                <p className="text-sm font-extrabold text-white truncate">Double Cheeseburger</p>
                <p className="text-xs font-semibold text-orange-100 mt-0.5">89.000₫</p>
              </div>
            </div>

            <div className="group rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-3 flex items-center gap-3.5 transition-transform duration-200 hover:-translate-y-0.5">
              <img
                src="https://images.unsplash.com/photo-1628840042765-356cda07504e?w=300&auto=format&fit=crop&q=80"
                alt="Pizza Pepperoni Passion"
                className="w-16 h-16 rounded-xl object-cover shrink-0 shadow-md"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-amber-200 uppercase tracking-wider">Nóng hổi</p>
                <p className="text-sm font-extrabold text-white truncate">Pizza Pepperoni 9&quot;</p>
                <p className="text-xs font-semibold text-orange-100 mt-0.5">149.000₫</p>
              </div>
            </div>
          </div>
        </div>

        {/* Highlights Footer */}
        <div className="relative z-10 grid grid-cols-3 gap-3 pt-6 border-t border-white/20 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 text-amber-200" />
            </div>
            <div>
              <p className="font-extrabold text-white leading-tight">25 Phút</p>
              <p className="text-[11px] text-orange-100/80">Giao siêu tốc</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-amber-200" />
            </div>
            <div>
              <p className="font-extrabold text-white leading-tight">100% Tươi</p>
              <p className="text-[11px] text-orange-100/80">Chế biến mới</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-amber-200" />
            </div>
            <div>
              <p className="font-extrabold text-white leading-tight">Bảo mật JWT</p>
              <p className="text-[11px] text-orange-100/80">An toàn tuyệt đối</p>
            </div>
          </div>
        </div>
      </section>

      {/* Right Auth Form Panel */}
      <main className="relative lg:col-span-6 xl:col-span-5 flex flex-col justify-center items-center p-6 sm:p-10 lg:p-12">
        {/* Theme Toggle Button */}
        <div className="absolute top-5 right-5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-orange-400 dark:hover:border-orange-500 shadow-sm transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5 text-amber-400" />
            ) : (
              <Moon className="w-5 h-5 text-slate-700" />
            )}
          </button>
        </div>

        <div className="w-full max-w-md">
          {/* Card Container */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl shadow-orange-950/5 dark:shadow-black/40 border border-orange-100 dark:border-slate-800 p-6 sm:p-8">
            {/* Mode Switch Tabs */}
            <div
              role="tablist"
              aria-label="Chọn chế độ xác thực"
              className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/90 mb-7"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`py-2.5 text-sm font-bold rounded-xl transition-all duration-200 cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`py-2.5 text-sm font-bold rounded-xl transition-all duration-200 cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                Đăng ký mới
              </button>
            </div>

            {/* Heading */}
            <div className="mb-6">
              <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {mode === 'login' ? 'Chào mừng trở lại!' : 'Tạo tài khoản FastFood'}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {mode === 'login'
                  ? 'Đăng nhập để đặt món yêu thích hoặc truy cập trang quản trị.'
                  : 'Đăng ký tài khoản khách hàng để đặt món nhanh & theo dõi đơn.'}
              </p>
            </div>

            {/* Form-level Error Alert */}
            {errors.form && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                <span>{errors.form}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                  >
                    Họ và tên <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User
                      aria-hidden="true"
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      id="auth-name"
                      type="text"
                      maxLength={100}
                      autoComplete="name"
                      placeholder="Nguyễn Văn An"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        clearFieldError('name');
                      }}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'auth-name-error' : undefined}
                      className={getInputClass(errors.name)}
                    />
                  </div>
                  {errors.name && (
                    <p id="auth-name-error" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                      {errors.name}
                    </p>
                  )}
                </div>
              )}

              {/* Email Field */}
              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Email <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    maxLength={120}
                    autoComplete="email"
                    placeholder="ban@fastfood.vn"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError('email');
                    }}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'auth-email-error' : undefined}
                    className={getInputClass(errors.email)}
                  />
                </div>
                {errors.email && (
                  <p id="auth-email-error" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                    {errors.email}
                  </p>
                )}
              </div>

              {mode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="auth-phone"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Số điện thoại <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone
                        aria-hidden="true"
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                      <input
                        id="auth-phone"
                        type="tel"
                        maxLength={15}
                        autoComplete="tel"
                        placeholder="0912345678"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          clearFieldError('phone');
                        }}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? 'auth-phone-error' : undefined}
                        className={getInputClass(errors.phone)}
                      />
                    </div>
                    {errors.phone && (
                      <p id="auth-phone-error" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="auth-address"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Địa chỉ giao <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <MapPin
                        aria-hidden="true"
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                      <input
                        id="auth-address"
                        type="text"
                        maxLength={300}
                        autoComplete="street-address"
                        placeholder="25 Tràng Tiền, Hà Nội"
                        value={address}
                        onChange={(e) => {
                          setAddress(e.target.value);
                          clearFieldError('address');
                        }}
                        aria-invalid={Boolean(errors.address)}
                        aria-describedby={errors.address ? 'auth-address-error' : undefined}
                        className={getInputClass(errors.address)}
                      />
                    </div>
                    {errors.address && (
                      <p id="auth-address-error" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                        {errors.address}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Password Field */}
              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Mật khẩu <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock
                    aria-hidden="true"
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    maxLength={100}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    placeholder="Tối thiểu 6 ký tự"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('password');
                    }}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'auth-password-error' : undefined}
                    className={getInputClass(errors.password, true)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p id="auth-password-error" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                    {errors.password}
                  </p>
                )}
              </div>

              {/* Confirm Password Field (Register only) */}
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                  >
                    Xác nhận mật khẩu <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock
                      aria-hidden="true"
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      id="auth-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Nhập lại mật khẩu"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        clearFieldError('confirmPassword');
                      }}
                      aria-invalid={Boolean(errors.confirmPassword)}
                      aria-describedby={errors.confirmPassword ? 'auth-confirm-error' : undefined}
                      className={getInputClass(errors.confirmPassword, true)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p id="auth-confirm-error" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="ff-cta-btn w-full mt-2 py-3.5 px-5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-red-600 via-orange-600 to-amber-500 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{mode === 'login' ? 'Đang đăng nhập...' : 'Đang tạo tài khoản...'}</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Đăng nhập ngay' : 'Hoàn tất đăng ký'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Quick Demo Account Pills */}
            {mode === 'login' && (
              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center mb-3">
                  Điền nhanh tài khoản trải nghiệm
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => fillDemoAccount('customer')}
                    className="px-3 py-2 rounded-xl text-xs font-semibold border border-orange-200 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300 hover:bg-orange-100 dark:hover:bg-orange-950/60 transition-colors cursor-pointer"
                  >
                    Khách hàng (Đặt món)
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemoAccount('admin')}
                    className="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Quản trị viên (Admin)
                  </button>
                </div>
              </div>
            )}
          </div>

          <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-5">
            {mode === 'login' ? 'Chưa có tài khoản đặt món?' : 'Đã có tài khoản FastFood?'}{' '}
            <button
              type="button"
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
              className="font-bold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
            >
              {mode === 'login' ? 'Đăng ký miễn phí' : 'Đăng nhập tại đây'}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};
