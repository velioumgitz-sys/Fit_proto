import React, { useState, useRef, useEffect } from 'react';
import {
  Menu, X, ChevronRight, User, Settings, History, LogOut, LayoutDashboard, Dumbbell, Utensils
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getAuthToken } from '../utils/api';

export default function Navbar({
  currentScreen,
  activeSection,
  demoReturnScreen = 'exercises',
  onSelectSection,
  onNavigate
}) {
  const { isAuthenticated, user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef(null);

  const isLoggedIn = isAuthenticated || Boolean(getAuthToken());
  const showLandingNav = !isLoggedIn || currentScreen === 'welcome';
  const isWelcomeHero = currentScreen === 'welcome';

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems = [
    {
      id: 'section-home',
      label: 'Home',
      activeBg: 'bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#2DD4BF] text-white shadow-[0_0_20px_rgba(14,165,233,0.5)]',
      idleText: 'text-[#7DD3FC] hover:text-white hover:bg-[#0EA5E9]/20',
      dot: 'bg-[#38BDF8]'
    },
    {
      id: 'section-about',
      label: 'About Us',
      activeBg: 'bg-gradient-to-r from-[#0D9488] via-[#14B8A6] to-[#34D399] text-white shadow-[0_0_20px_rgba(20,184,166,0.5)]',
      idleText: 'text-[#5EEAD4] hover:text-white hover:bg-[#14B8A6]/20',
      dot: 'bg-[#2DD4BF]'
    },
    {
      id: 'section-registration',
      label: 'Registration',
      activeBg: 'bg-gradient-to-r from-[#F97316] via-[#F59E0B] to-[#EC4899] text-white shadow-[0_0_20px_rgba(249,115,22,0.5)]',
      idleText: 'text-[#FCD34D] hover:text-white hover:bg-[#F59E0B]/20',
      dot: 'bg-[#FBBF24]'
    }
  ];

  const appNavItems = [
    {
      id: 'dashboard',
      label: 'Dash',
      icon: LayoutDashboard,
      activeBg: 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white shadow-[0_0_18px_rgba(14,165,233,0.45)]',
      idleColor: 'text-[#7DD3FC] hover:text-white hover:bg-[#0EA5E9]/20',
      iconColor: 'text-[#38BDF8]'
    },
    {
      id: 'exercises',
      label: 'Exercises',
      icon: Dumbbell,
      activeBg: 'bg-gradient-to-r from-[#0D9488] to-[#059669] text-white shadow-[0_0_18px_rgba(20,184,166,0.45)]',
      idleColor: 'text-[#5EEAD4] hover:text-white hover:bg-[#14B8A6]/20',
      iconColor: 'text-[#2DD4BF]'
    },
    {
      id: 'nutrition',
      label: 'Diet Recommendation',
      shortLabel: 'Diet Plan',
      icon: Utensils,
      activeBg: 'bg-gradient-to-r from-[#D97706] to-[#EA580C] text-white shadow-[0_0_18px_rgba(245,158,11,0.45)]',
      idleColor: 'text-[#FCD34D] hover:text-white hover:bg-[#F59E0B]/20',
      iconColor: 'text-[#FBBF24]'
    },
    {
      id: 'profile',
      label: 'Profile',
      icon: User,
      activeBg: 'bg-gradient-to-r from-[#0284C7] to-[#0D9488] text-white shadow-[0_0_18px_rgba(20,184,166,0.45)]',
      idleColor: 'text-[#7DD3FC] hover:text-white hover:bg-[#0EA5E9]/20',
      iconColor: 'text-[#38BDF8]'
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      activeBg: 'bg-gradient-to-r from-[#0F766E] to-[#0369A1] text-white shadow-[0_0_18px_rgba(45,212,191,0.45)]',
      idleColor: 'text-[#99F6E4] hover:text-white hover:bg-[#14B8A6]/20',
      iconColor: 'text-[#2DD4BF]'
    }
  ];

  const handleSectionClick = (sectionId) => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    onSelectSection(sectionId);
  };

  const handleNavClick = (screenId) => {
    onNavigate(screenId);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  };

  const handleSignOut = () => {
    logout();
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);
    onSelectSection('section-home');
  };

  const glassSurface = isWelcomeHero
    ? 'bg-gradient-to-r from-[#0B1224]/80 via-[#0F1E3A]/80 to-[#0C1D2E]/80 border-[#38BDF8]/30 shadow-[0_12px_40px_rgba(0,0,0,0.45)]'
    : 'bg-gradient-to-r from-[#0B1224]/95 via-[#0F172A]/95 to-[#0C1D2E]/95 border-[#38BDF8]/35 shadow-[0_12px_36px_rgba(0,0,0,0.65)]';

  return (
    <header className="fixed top-0 inset-x-0 z-40 px-4 sm:px-6 lg:px-8 pt-4 pointer-events-none">
      <div className="w-full flex items-center justify-between gap-3 min-h-[56px]">
        {/* Left balance spacer on wide desktop when authenticated */}
        <div className="hidden lg:block w-10 shrink-0" />

        {/* Center: Floating Nav Pill — Landing (Home, About Us, Registration) OR App Bar */}
        <div className="hidden lg:flex flex-1 justify-center min-w-0">
          {showLandingNav ? (
            <nav className={`pointer-events-auto flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-full backdrop-blur-md border ${glassSurface}`}>
              {navItems.map((item) => {
                const isActive = currentScreen === 'welcome' && activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSectionClick(item.id)}
                    className={`px-6 lg:px-8 py-2.5 sm:py-3 rounded-full text-sm sm:text-base font-extrabold inline-flex items-center gap-2 transition-all duration-200 whitespace-nowrap ${isActive ? item.activeBg : item.idleText
                      }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-white' : item.dot}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          ) : (
            <nav className="pointer-events-auto flex items-center gap-1 p-1.5 rounded-full backdrop-blur-xl border shadow-[0_12px_36px_rgba(0,0,0,0.6)] bg-gradient-to-r from-[#0B1224]/95 via-[#0F172A]/95 to-[#0C1D2E]/95 border-[#38BDF8]/35 max-w-full overflow-x-auto no-scrollbar">
              {appNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentScreen === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`px-3 xl:px-4 py-2 rounded-full text-xs xl:text-sm font-extrabold inline-flex items-center gap-1.5 transition-all duration-200 whitespace-nowrap shrink-0 ${isActive ? item.activeBg : item.idleColor
                      }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : item.iconColor}`} />
                    <span className="hidden xl:inline">{item.label}</span>
                    <span className="xl:hidden">{item.shortLabel || item.label}</span>
                  </button>
                );
              })}
              <div className="h-5 w-[1px] bg-white/15 mx-0.5 shrink-0" />
              <button
                onClick={handleSignOut}
                className="px-3 xl:px-4 py-2 rounded-full text-xs xl:text-sm font-extrabold inline-flex items-center gap-1.5 text-[#FCA5A5] hover:bg-[#B91C1C]/30 hover:text-white transition-all duration-200 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Logout</span>
              </button>
            </nav>
          )}
        </div>

        {/* Right Top: Double White Circle Profile Icon (Appears ONLY after Register/Login) + Mobile/Tablet Toggle */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0 justify-end ml-auto lg:ml-0">
          {isLoggedIn && (
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="w-10 h-10 rounded-full border-2 border-white p-0.5 shadow-lg transition-transform hover:scale-105 bg-transparent"
                aria-label="Profile menu"
                title={user?.name || 'Profile'}
              >
                <div className="w-full h-full rounded-full bg-white text-[#101518] flex items-center justify-center">
                  <User className="w-4 h-4 stroke-[2.4]" />
                </div>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2.5 w-60 rounded-2xl bg-[#0B1224]/95 backdrop-blur-xl border border-white/15 shadow-2xl p-2 z-50">
                  <div className="px-3 py-2 border-b border-white/10 mb-1">
                    <span className="text-xs font-extrabold text-white block truncate">
                      {user?.name || 'FormFit Member'}
                    </span>
                    <span className="text-[10px] text-[#94A3B8] block truncate">{user?.email}</span>
                  </div>

                  {/* Primary Account Menu Items */}
                  <div className="space-y-0.5">
                    <button
                      onClick={() => handleNavClick('profile')}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${currentScreen === 'profile' ? 'bg-[#6D28D9] text-white' : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                        }`}
                    >
                      <User className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>Profile Details</span>
                    </button>

                    <button
                      onClick={() => handleNavClick('reports')}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${currentScreen === 'reports' ? 'bg-[#6D28D9] text-white' : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                        }`}
                    >
                      <History className="w-3.5 h-3.5 text-[#F59E0B]" />
                      <span>History & Reports</span>
                    </button>

                    <button
                      onClick={() => handleNavClick('my-progress')}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${currentScreen === 'my-progress' ? 'bg-[#6D28D9] text-white' : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                        }`}
                    >
                      <Dumbbell className="w-3.5 h-3.5 text-[#A78BFA]" />
                      <span>Workout & Form History</span>
                    </button>

                    <button
                      onClick={() => handleNavClick('dashboard')}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${currentScreen === 'dashboard' ? 'bg-[#6D28D9] text-white' : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                        }`}
                    >
                      <LayoutDashboard className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>Dashboard</span>
                    </button>

                    <button
                      onClick={() => handleNavClick('settings')}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${currentScreen === 'settings' ? 'bg-[#6D28D9] text-white' : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                        }`}
                    >
                      <Settings className="w-3.5 h-3.5 text-slate-300" />
                      <span>Settings</span>
                    </button>
                  </div>

                  <div className="my-1.5 border-t border-white/10" />

                  <button
                    onClick={handleSignOut}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-[#FCA5A5] hover:bg-[#B91C1C]/25 flex items-center gap-2 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Mobile & Tablet Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`lg:hidden w-10 h-10 rounded-full backdrop-blur-md border text-white flex items-center justify-center shadow-lg ${glassSurface}`}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Floating Drawer */}
      {mobileMenuOpen && (
        <div className="pointer-events-auto lg:hidden mt-2.5 mx-auto max-w-md rounded-2xl px-3 py-3 bg-gradient-to-b from-[#0B1224]/95 via-[#0F172A]/95 to-[#0C1D2E]/95 backdrop-blur-xl border border-[#38BDF8]/30 shadow-2xl">
          <nav className="flex flex-col gap-1">
            {showLandingNav ? (
              navItems.map((item) => {
                const isActive = currentScreen === 'welcome' && activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSectionClick(item.id)}
                    className={`w-full py-2.5 px-4 rounded-xl text-left text-xs font-extrabold flex items-center justify-between transition-all ${isActive ? item.activeBg : item.idleText
                      }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-white' : item.dot}`} />
                      {item.label}
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-80" />
                  </button>
                );
              })
            ) : (
              <>
                {appNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentScreen === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full py-2.5 px-4 rounded-xl text-left text-xs font-extrabold flex items-center justify-between transition-all ${isActive ? item.activeBg : item.idleColor
                        }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : item.iconColor}`} />
                        {item.label}
                      </span>
                      <ChevronRight className="w-4 h-4 opacity-80" />
                    </button>
                  );
                })}
                <div className="my-1 border-t border-white/10" />
                <button
                  onClick={handleSignOut}
                  className="w-full py-2.5 px-4 rounded-xl text-left text-xs font-bold text-[#FCA5A5] hover:bg-[#B91C1C]/25 flex items-center gap-2 transition-all"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
