import React, { useState } from 'react';
import {
  Sparkles, Menu, X, ChevronRight, Info, Flame
} from 'lucide-react';

export default function Navbar({
  currentScreen,
  onNavigate,
  dailyGoal,
  onOpenAbout,
  onStartMoving
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { id: 'welcome', label: 'Home' },
    { id: 'exercises', label: 'Exercises' },
    { id: 'live-coach', label: 'Live Studio' },
    { id: 'my-progress', label: 'Progress' },
    { id: 'back-camera-node', label: '2nd Cam' },
  ];

  const handleNavClick = (screenId) => {
    onNavigate(screenId);
    setMobileMenuOpen(false);
  };

  const completedReps = dailyGoal?.completedRepsToday || 0;
  const targetReps = dailyGoal?.targetReps || 12;
  const goalPercent = Math.min(100, Math.round((completedReps / targetReps) * 100));

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0F172A]/95 backdrop-blur-xl border-b border-white/10 shadow-lg transition-all duration-300">
      {/* Four-Pillar Signature Accent Bar */}
      <div className="h-[3px] w-full pillar-stripe" />

      <div className={`${currentScreen === 'live-coach' ? 'w-full px-3 sm:px-6 lg:px-8' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'} h-16 flex items-center justify-between transition-all duration-300`}>

        {/* Brand Logo */}
        <div
          onClick={() => handleNavClick('welcome')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-[#6D28D9] via-[#B91C1C] to-[#D97706] p-[1.5px] shadow-md group-hover:scale-105 transition-transform duration-300">
            <div className="w-full h-full rounded-[10px] bg-[#172554] flex items-center justify-center">
              <svg className="w-5 h-5 text-white transition-transform duration-500 group-hover:rotate-12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a9 9 0 0 1 9 9c0 4.97-4.03 9-9 9A9 9 0 0 1 3 11a9 9 0 0 1 9-9z" />
                <path d="M7 12c2.5 0 4-2 5-5 1 3 2.5 5 5 5-2.5 0-4 2-5 5-1-3-2.5-5-5-5z" />
              </svg>
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-black tracking-tight text-white leading-none">
              FORM<span className="text-[#D97706]">FIT</span>
            </span>
            <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#94A3B8] mt-0.5">
              AI Motion Studio
            </span>
          </div>
        </div>

        {/* Desktop Floating Pill Nav */}
        <nav className="hidden md:flex items-center gap-1 bg-white/[0.06] p-1 rounded-full border border-white/10">
          {navLinks.map((item) => {
            const isActive = currentScreen === item.id ||
              (item.id === 'exercises' && ['demo', 'upload', 'analysis'].includes(currentScreen)) ||
              (item.id === 'live-coach' && currentScreen === 'workout-summary');

            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${
                  isActive
                    ? 'bg-[#6D28D9] text-white shadow-[0_0_20px_rgba(109,40,217,0.55)] scale-[1.02]'
                    : 'text-[#CBD5E1] hover:text-white hover:bg-white/10'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <button
            onClick={onOpenAbout}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#CBD5E1] hover:text-white hover:bg-white/10 transition-all duration-300"
          >
            About
          </button>
        </nav>

        {/* Right Section: Daily Goal Pill & Shimmer CTA */}
        <div className="hidden sm:flex items-center gap-3">
          <div
            onClick={() => handleNavClick('my-progress')}
            className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-xs cursor-pointer hover:border-[#D97706]/70 transition-all duration-300 group"
            title="View daily movement goal progress"
          >
            <Flame className="w-3.5 h-3.5 text-[#D97706] group-hover:scale-110 transition-transform" />
            <span className="font-bold text-white">{completedReps}<span className="text-[#94A3B8] font-medium">/{targetReps}</span></span>
            <div className="w-12 h-1.5 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#6D28D9] via-[#B91C1C] to-[#D97706] rounded-full transition-all duration-700"
                style={{ width: `${goalPercent}%` }}
              />
            </div>
          </div>

          <button
            onClick={onStartMoving}
            className="px-5 py-2 rounded-full text-xs font-extrabold btn-shimmer text-white shadow-md flex items-center gap-2 active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FCD34D]" />
            <span>Train Now</span>
          </button>
        </div>

        {/* Mobile Hamburger */}
        <div className="flex sm:hidden items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl bg-white/10 border border-white/15 text-white hover:bg-white/20 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="sm:hidden px-4 pt-2 pb-6 bg-[#0F172A] border-b border-white/10 shadow-2xl animate-slide-up">
          <nav className="flex flex-col gap-1.5">
            {navLinks.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full py-3 px-4 rounded-xl text-left text-sm font-semibold flex items-center justify-between transition-all ${
                  currentScreen === item.id
                    ? 'bg-[#6D28D9] text-white'
                    : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
              </button>
            ))}

            <button
              onClick={() => { onOpenAbout(); setMobileMenuOpen(false); }}
              className="w-full py-3 px-4 rounded-xl text-left text-sm font-medium text-[#CBD5E1] hover:bg-white/10 hover:text-white flex items-center justify-between"
            >
              <span>About FormFit</span>
              <Info className="w-4 h-4 text-[#94A3B8]" />
            </button>

            <div className="pt-3 border-t border-white/10">
              <button
                onClick={() => { onStartMoving(); setMobileMenuOpen(false); }}
                className="w-full py-3.5 rounded-xl font-extrabold text-sm btn-shimmer text-white flex items-center justify-center gap-2 shadow-md"
              >
                <Sparkles className="w-4 h-4 text-[#FCD34D]" />
                <span>Train Now</span>
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
