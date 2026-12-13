import React, { useState, useEffect } from 'react';
import {
  ArrowRight, ChevronRight, Play, Eye, EyeOff, Check,
  User, AlertCircle, CheckCircle2
} from 'lucide-react';
import heroBg from '../assets/hero-bg.png';
import { useAuth } from '../context/AuthContext';

export default function Welcome({
  onStartMoving,
  onStartDemo,
  onExploreExercises,
  onNavigate,
  onActiveSectionChange
}) {
  const { isAuthenticated, user, login, register, logout } = useAuth();
  const [aboutVisible, setAboutVisible] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setAboutVisible(true);
      return;
    }
    const ids = ['section-home', 'section-about', 'section-registration'];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            if (onActiveSectionChange) onActiveSectionChange(entry.target.id);
            if (entry.target.id === 'section-about') setAboutVisible(true);
          }
        });
      },
      { threshold: 0.2 }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [onActiveSectionChange]);

  // Registration / Sign In state
  const [authMode, setAuthMode] = useState('register'); // 'register' | 'login'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [showTermsInfo, setShowTermsInfo] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (authMode === 'register' && !agreedTerms) {
      setAuthError('Please agree with Terms & Condition before creating an account.');
      return;
    }
    setAuthSubmitting(true);
    try {
      if (authMode === 'register') {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
      setPassword('');
    } catch (err) {
      setAuthError(err.message || 'Authentication failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSocialPlaceholder = (provider) => {
    setAuthError(`${provider} sign-in is not configured yet—please continue with Email & Password below.`);
  };

  return (
    <div className="relative bg-[#101518] text-white">

      {/* Shared Sticky Full-Viewport Background Across Home, About Us & Registration */}
      <div className="sticky top-0 h-screen w-full overflow-hidden pointer-events-none z-0">
        <img
          src={heroBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 m-auto w-full max-w-4xl h-full object-cover object-center select-none"
          style={{
            maskImage: 'linear-gradient(90deg, transparent 0%, black 18%, black 82%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 18%, black 82%, transparent 100%)'
          }}
        />
      </div>

      {/* Vertically Stacked Sections Over Shared Background */}
      <div className="relative z-10 -mt-[100vh]">

        {/* ===================================================================== */}
        {/* 1. HOME HERO SECTION                                                  */}
        {/* ===================================================================== */}
        <section id="section-home" className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 py-20">
          <div className="w-full max-w-5xl mx-auto flex flex-col items-center text-center">
            <h1 className="text-5xl sm:text-6xl lg:text-[4.75rem] xl:text-[5.5rem] font-black tracking-tight text-white leading-[1.03] animate-stagger stagger-1 drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
              <span className="block">Push Yourself.</span>
              <span className="block bg-gradient-to-r from-[#38BDF8] via-[#7DD3FC] to-[#F59E0B] bg-clip-text text-transparent">
                We'll Guide You.
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-xl lg:text-2xl text-slate-200 font-medium leading-relaxed max-w-2xl mx-auto animate-stagger stagger-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
              Better form. Smarter workouts. Stronger habits.
            </p>

            <div className="mt-8 w-full sm:w-auto flex flex-col sm:flex-row items-center justify-center gap-3.5 animate-stagger stagger-3">
              <button
                onClick={onStartMoving}
                className="w-full sm:w-auto px-7 py-3.5 rounded-full font-extrabold text-sm bg-gradient-to-r from-[#0EA5E9] via-[#6D28D9] to-[#F59E0B] hover:brightness-110 shadow-[0_12px_30px_-8px_rgba(14,165,233,0.65)] text-white flex items-center justify-center gap-2.5 transition-all active:scale-95"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Open Fitness Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={onStartDemo || onExploreExercises}
                className="w-full sm:w-auto px-7 py-3.5 rounded-full font-bold text-sm bg-[#060D1F]/65 border border-white/25 hover:bg-white/15 backdrop-blur-md text-white flex items-center justify-center gap-2 transition-all duration-300"
              >
                <span>Demo</span>
                <ChevronRight className="w-4 h-4 text-[#38BDF8]" />
              </button>
            </div>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* 2. ABOUT US — FUTURISTIC BENTO PHILOSOPHY GRID                        */}
        {/* ===================================================================== */}
        <section id="section-about" className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 py-24">
          <div className="w-full max-w-6xl mx-auto space-y-10">

            {/* Editorial Header */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.22em] text-[#2DD4BF]">
                  <span className="w-5 h-[1.5px] bg-[#2DD4BF]" />
                  Our Philosophy
                </span>
                <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.04]">
                  Intelligent Motion. <br />
                  <span className="text-slate-400">Built Around Privacy.</span>
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 max-w-sm leading-relaxed">
                Calm, biomechanically sound guidance that stays completely inside your browser—never loud, never invasive.
              </p>
            </div>

            {/* Asymmetric Bento Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">

              {/* CARD 1 (PROMINENT): 100% On-Device Privacy */}
              <div
                className={`lg:col-span-5 rounded-3xl bg-gradient-to-b from-[#0C1628]/80 to-[#09101D]/85 backdrop-blur-xl border border-white/[0.09] hover:border-[#2DD4BF]/40 p-7 sm:p-8 flex flex-col justify-between relative overflow-hidden group transition-all duration-700 hover:-translate-y-1 ${
                  aboutVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                }`}
              >
                <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-[#2DD4BF]/[0.08] blur-3xl pointer-events-none group-hover:bg-[#2DD4BF]/[0.14] transition-colors duration-500" />

                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    {/* Custom Line Icon: Shield + Local Node */}
                    <div className="w-12 h-12 rounded-2xl bg-[#2DD4BF]/10 flex items-center justify-center text-[#2DD4BF]">
                      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
                        <circle cx="12" cy="11.5" r="2.2" />
                        <path d="M12 13.7v2.3" />
                      </svg>
                    </div>
                    <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#2DD4BF]">
                      Zero-Upload Architecture
                    </span>
                  </div>

                  <div>
                    <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                      100% On-Device Privacy
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mt-3">
                      Your camera feed never leaves your device. All MediaPipe pose inference executes locally inside browser memory.
                    </p>
                  </div>
                </div>

                {/* Minimalist Local Data Flow Spec */}
                <div className="mt-8 pt-5 border-t border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>Camera Stream</span>
                    <span className="h-[1px] flex-1 mx-3 bg-gradient-to-r from-[#2DD4BF]/50 via-[#38BDF8]/40 to-[#F59E0B]/50" />
                    <span className="text-[#38BDF8] font-semibold">Browser RAM Only</span>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-slate-200">
                    <span className="px-3 py-1 rounded-full bg-white/[0.05]">0 Video Uploads</span>
                    <span className="px-3 py-1 rounded-full bg-white/[0.05]">Local Inference</span>
                    <span className="px-3 py-1 rounded-full bg-[#F59E0B]/10 text-[#FBBF24]">Private by Design</span>
                  </div>
                </div>
              </div>

              {/* RIGHT STACK (7 cols): Biomechanics Top + Coaching & Latency Bottom */}
              <div className="lg:col-span-7 flex flex-col gap-4 sm:gap-5">

                {/* CARD 2 (WIDE): Anatomical Biomechanics */}
                <div
                  className={`rounded-3xl bg-[#0B1322]/75 backdrop-blur-xl border border-white/[0.08] hover:border-[#38BDF8]/35 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative overflow-hidden group transition-all duration-700 delay-100 hover:-translate-y-1 ${
                    aboutVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                  }`}
                >
                  <div className="space-y-2.5 max-w-md">
                    <div className="flex items-center gap-3">
                      {/* Custom Line Icon: Joint Angle Vectors */}
                      <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/10 flex items-center justify-center text-[#38BDF8] shrink-0">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="6" cy="18" r="2" />
                          <circle cx="11" cy="9" r="2" />
                          <circle cx="19" cy="6" r="2" />
                          <path d="M7.2 16.3L10 10.8M12.8 8.3l4.4-1.6" />
                          <path d="M10.5 14a4.5 4.5 0 0 0 4-3.2" strokeDasharray="2 2" />
                        </svg>
                      </div>
                      <h3 className="text-lg sm:text-xl font-extrabold text-white">Anatomical Biomechanics</h3>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Real-time vector angle math protects knees, spine, and shoulders on every repetition.
                    </p>
                  </div>

                  <div className="sm:text-right shrink-0 pl-0 sm:pl-4 sm:border-l border-white/[0.08]">
                    <div className="text-4xl sm:text-5xl font-black tracking-tight text-[#38BDF8]">33</div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      Skeletal Landmarks
                    </span>
                  </div>
                </div>

                {/* BOTTOM COMPLEMENTARY PAIR */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 flex-1">

                  {/* CARD 3: Calm, Encouraging Coaching */}
                  <div
                    className={`rounded-3xl bg-[#0F1622]/75 backdrop-blur-xl border border-white/[0.08] hover:border-[#F59E0B]/35 p-6 flex flex-col justify-between gap-5 group transition-all duration-700 delay-200 hover:-translate-y-1 ${
                      aboutVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      {/* Custom Line Icon: Calm Acoustic Wave */}
                      <div className="w-10 h-10 rounded-xl bg-[#F59E0B]/10 flex items-center justify-center text-[#F59E0B]">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                          <path d="M4 12v0M8 8v8M12 5v14M16 9v6M20 11v2" />
                        </svg>
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#F59E0B]">Voice & Form</span>
                    </div>

                    <div>
                      <h3 className="text-base sm:text-lg font-extrabold text-white">Calm, Encouraging Coaching</h3>
                      <p className="text-xs text-slate-300 leading-relaxed mt-1.5">
                        Clear, constructive cues build body awareness without stress or burnout.
                      </p>
                    </div>
                  </div>

                  {/* CARD 4: Zero Backend Latency */}
                  <div
                    className={`rounded-3xl bg-[#0B121F]/80 backdrop-blur-xl border border-white/[0.08] hover:border-[#2DD4BF]/35 p-6 flex flex-col justify-between gap-5 group transition-all duration-700 delay-300 hover:-translate-y-1 ${
                      aboutVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      {/* Custom Line Icon: Instant Local Pulse */}
                      <div className="w-10 h-10 rounded-xl bg-[#2DD4BF]/10 flex items-center justify-center text-[#2DD4BF]">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M13 3L6 13h6l-1 8 7-10h-6l1-8z" />
                        </svg>
                      </div>
                      <span className="text-lg font-black font-mono text-[#2DD4BF]">0 ms</span>
                    </div>

                    <div>
                      <h3 className="text-base sm:text-lg font-extrabold text-white">Zero Backend Latency</h3>
                      <p className="text-xs text-slate-300 leading-relaxed mt-1.5">
                        Client-side WebAssembly tracking paired with persistent SQLite history.
                      </p>
                    </div>
                  </div>

                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* 3. REGISTRATION / SIGN IN SECTION                                     */}
        {/* ===================================================================== */}
        <section id="section-registration" className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 py-24">
          <div className="w-full max-w-[420px] mx-auto rounded-[2rem] bg-white/[0.04] backdrop-blur-xl border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.45)] overflow-hidden">
            <div className="p-7 sm:p-9 space-y-6">
              {isAuthenticated ? (
                <div className="text-center space-y-4 py-2">
                  <div className="w-14 h-14 rounded-full border-2 border-white p-0.5 mx-auto">
                    <div className="w-full h-full rounded-full bg-white text-[#101518] flex items-center justify-center">
                      <User className="w-6 h-6" />
                    </div>
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#38BDF8]">
                      <CheckCircle2 className="w-4 h-4" /> Signed In
                    </span>
                    <h2 className="text-2xl font-black text-white mt-1">Welcome, {user?.name}</h2>
                    <p className="text-xs text-white/65 mt-1">{user?.email}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('profile')}
                      className="py-3 rounded-full bg-white text-[#0B1220] hover:bg-slate-100 text-xs font-extrabold transition-all cursor-pointer"
                    >
                      Complete Profile
                    </button>
                    <button
                      type="button"
                      onClick={onStartMoving}
                      className="py-3 rounded-full bg-gradient-to-r from-[#0EA5E9] to-[#6D28D9] text-white text-xs font-extrabold transition-all cursor-pointer"
                    >
                      Open Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('video-guidance')}
                      className="py-2.5 rounded-full bg-[#EA580C]/25 hover:bg-[#EA580C]/40 border border-[#FB923C]/40 text-[#FDBA74] text-xs font-bold transition-all cursor-pointer"
                    >
                      Video Coach
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('nutrition')}
                      className="py-2.5 rounded-full bg-[#16A34A]/20 hover:bg-[#16A34A]/35 border border-[#4ADE80]/35 text-[#86EFAC] text-xs font-bold transition-all cursor-pointer"
                    >
                      Diet Recommendation
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={logout}
                    className="text-xs font-bold text-white/55 hover:text-white underline pt-1"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <>
                  {/* Top Circular Social Auth Icons */}
                  <div className="flex items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={() => handleSocialPlaceholder('Apple')}
                      aria-label="Continue with Apple"
                      className="w-12 h-12 rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 flex items-center justify-center text-white transition-all cursor-pointer"
                    >
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSocialPlaceholder('Google')}
                      aria-label="Continue with Google"
                      className="w-12 h-12 rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 flex items-center justify-center transition-all cursor-pointer"
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.2-1.5 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.1 14.6 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.3-.2-2H12z" />
                        <path fill="#34A853" d="M3.2 7.3l3.2 2.3C7.3 7.7 9.5 6 12 6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.1 14.6 2 12 2 8.1 2 4.8 4.2 3.2 7.3z" />
                        <path fill="#FBBC05" d="M12 22c2.6 0 4.8-.9 6.4-2.4l-3-2.5c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5C4.8 19.7 8.1 22 12 22z" />
                        <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.3-.2-2H12v3.9h5.4c-.3 1.3-1 2.4-2 3.1l3 2.5c1.8-1.6 3.2-4.2 3.2-7.5z" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSocialPlaceholder('Facebook')}
                      aria-label="Continue with Facebook"
                      className="w-12 h-12 rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 flex items-center justify-center text-[#3B82F6] transition-all cursor-pointer"
                    >
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 4v2.2H8v3h2.5V21h3z" />
                      </svg>
                    </button>
                  </div>

                  {/* Divider */}
                  <div className="flex items-center gap-3">
                    <div className="h-[1px] flex-1 bg-white/10" />
                    <span className="text-xs font-medium text-white/55">
                      {authMode === 'register' ? 'Or sign up with' : 'Or sign in with'}
                    </span>
                    <div className="h-[1px] flex-1 bg-white/10" />
                  </div>

                  {authError && (
                    <div className="p-3 rounded-2xl bg-[#B91C1C]/25 border border-[#F87171]/35 text-red-200 text-xs font-semibold flex items-center gap-2 backdrop-blur-md">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{authError}</span>
                    </div>
                  )}

                  <form onSubmit={handleAuthSubmit} className="space-y-4">
                    {authMode === 'register' && (
                      <div>
                        <label className="block text-xs font-semibold text-white/85 mb-1.5 pl-1">Name</label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Alex Morgan"
                          className="w-full px-4 py-3 rounded-full bg-white/[0.05] border border-white/15 text-sm text-white placeholder-white/40 focus:border-[#38BDF8] focus:bg-white/[0.08] focus:outline-none transition-all"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-white/85 mb-1.5 pl-1">Email</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="example@gmail.com"
                        className="w-full px-4 py-3 rounded-full bg-white/[0.05] border border-white/15 text-sm text-white placeholder-white/40 focus:border-[#38BDF8] focus:bg-white/[0.08] focus:outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-white/85 mb-1.5 pl-1">Password</label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full pl-4 pr-11 py-3 rounded-full bg-white/[0.05] border border-white/15 text-sm text-white placeholder-white/40 focus:border-[#38BDF8] focus:bg-white/[0.08] focus:outline-none transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {authMode === 'register' && (
                      <div className="space-y-2 pt-0.5">
                        <div className="flex items-center gap-2.5 pl-1">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={agreedTerms}
                            onClick={() => setAgreedTerms((prev) => !prev)}
                            className={`w-4 h-4 rounded border flex items-center justify-center transition-all cursor-pointer ${
                              agreedTerms
                                ? 'bg-white border-white text-[#101518]'
                                : 'bg-white/[0.05] border-white/30 text-transparent'
                            }`}
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                          </button>
                          <span className="text-xs text-white/75">
                            Agree with{' '}
                            <button
                              type="button"
                              onClick={() => setShowTermsInfo((prev) => !prev)}
                              className="font-bold text-white underline underline-offset-2 hover:text-[#38BDF8] cursor-pointer"
                            >
                              Terms &amp; Condition
                            </button>
                          </span>
                        </div>
                        {showTermsInfo && (
                          <p className="text-[11px] text-white/60 bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 leading-relaxed">
                            FormFit stores your fitness profile locally in SQLite and processes camera pose tracking 100% inside your browser without uploading video.
                          </p>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full mt-2 py-3.5 rounded-full font-extrabold text-sm bg-white text-[#0B1220] hover:bg-slate-100 shadow-[0_10px_28px_rgba(255,255,255,0.14)] flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                    >
                      <span>{authSubmitting ? 'Please wait...' : authMode === 'register' ? 'Sign Up' : 'Sign In'}</span>
                    </button>
                  </form>

                  <p className="text-center text-xs text-white/65 pt-1">
                    {authMode === 'register' ? 'Already have an account? ' : "Don't have an account? "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode(authMode === 'register' ? 'login' : 'register');
                        setAuthError('');
                      }}
                      className="font-bold text-white underline underline-offset-2 hover:text-[#38BDF8] cursor-pointer"
                    >
                      {authMode === 'register' ? 'Sign In' : 'Sign Up'}
                    </button>
                  </p>
                </>
              )}
            </div>
          </div>
        </section>

        {/* ===================== FOOTER ===================== */}
        <footer className="relative border-t border-white/10 bg-[#080D14]/85 backdrop-blur-xl text-white">
          <div className="pillar-stripe h-[2px] w-full opacity-80" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-14">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
              {/* Brand Column */}
              <div className="md:col-span-5 space-y-4">
                <button
                  type="button"
                  onClick={() => document.getElementById('section-home')?.scrollIntoView({ behavior: 'smooth' })}
                  className="inline-flex items-center gap-2.5 text-left group cursor-pointer"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#38BDF8] via-[#2DD4BF] to-[#F59E0B] text-[#060D1F] font-black text-sm shadow-sm">
                    F
                  </span>
                  <span className="text-xl font-black tracking-tight text-white">
                    FORM<span className="bg-gradient-to-r from-[#38BDF8] via-[#2DD4BF] to-[#F59E0B] bg-clip-text text-transparent">FIT</span>
                  </span>
                </button>
                <p className="text-sm text-white/60 leading-relaxed max-w-sm">
                  Better form. Smarter workouts. Stronger habits. Real-time 33-joint on-device MediaPipe pose tracking paired with personalized training, nutrition, and progress intelligence.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[11px] font-semibold text-[#2DD4BF]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2DD4BF]" />
                    100% On-Device Privacy
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[11px] font-semibold text-white/75">
                    33-Joint Pose AI
                  </span>
                </div>
              </div>

              {/* Navigation Links */}
              <div className="md:col-span-2 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-white/45">
                  Explore
                </h4>
                <ul className="space-y-2.5 text-sm">
                  {[
                    { label: 'Home', target: 'section-home' },
                    { label: 'About Us', target: 'section-about' },
                    { label: 'Registration', target: 'section-registration' }
                  ].map((item) => (
                    <li key={item.target}>
                      <button
                        type="button"
                        onClick={() => document.getElementById(item.target)?.scrollIntoView({ behavior: 'smooth' })}
                        className="text-white/70 hover:text-[#38BDF8] transition-colors cursor-pointer"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Platform Tools */}
              <div className="md:col-span-3 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-white/45">
                  Training Tools
                </h4>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <button
                      type="button"
                      onClick={() => onStartDemo?.()}
                      className="text-white/70 hover:text-[#2DD4BF] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>Basic Squat Demo</span>
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onStartMoving?.()}
                      className="text-white/70 hover:text-[#38BDF8] transition-colors cursor-pointer"
                    >
                      Fitness Dashboard
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onExploreExercises?.()}
                      className="text-white/70 hover:text-[#38BDF8] transition-colors cursor-pointer"
                    >
                      Exercise Library
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate?.('planner')}
                      className="text-white/70 hover:text-[#38BDF8] transition-colors cursor-pointer"
                    >
                      Workout Planner
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate?.('assistant')}
                      className="text-white/70 hover:text-[#F59E0B] transition-colors cursor-pointer"
                    >
                      AI Fitness Assistant
                    </button>
                  </li>
                </ul>
              </div>

              {/* Quick Start CTA */}
              <div className="md:col-span-2 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-white/45">
                  Get Started
                </h4>
                <p className="text-xs text-white/55 leading-relaxed">
                  Test real-time squat form feedback right away—no sign-up required.
                </p>
                <button
                  type="button"
                  onClick={() => onStartDemo?.()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-bold text-white transition-all cursor-pointer"
                >
                  <span>Try Demo</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#38BDF8]" />
                </button>
              </div>
            </div>

            {/* Bottom Legal / Status Row */}
            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/45">
              <p>© {new Date().getFullYear()} FormFit • Client-Side Pose Intelligence &amp; Personal Fitness Platform</p>
              <p className="text-center sm:text-right">
                Fitness estimates are educational; stop immediately if you feel sharp pain.
              </p>
            </div>
          </div>
        </footer>

      </div>
    </div>
  );
}
