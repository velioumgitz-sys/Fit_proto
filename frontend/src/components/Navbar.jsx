import React, { useState, useRef, useEffect } from 'react';
import {
  Menu, X, ChevronRight, User, Settings, History, LogOut, LayoutDashboard, Dumbbell
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({
  currentScreen,
  activeSection,
  onSelectSection,
  onNavigate
}) {
  const { isAuthenticated, user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef(null);

  const isDarkHero = currentScreen === 'welcome';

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
    { id: 'section-home', label: 'Home' },
    { id: 'section-about', label: 'About Us' },
    { id: 'section-registration', label: 'Registration' }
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

  const glassSurface = isDarkHero
    ? 'bg-white/[0.06] border-white/15'
    : 'bg-[#0B1224]/75 border-white/15';

  return (
    <header className="fixed top-0 inset-x-0 z-40 px-4 sm:px-6 lg:px-8 pt-4 pointer-events-none">
      <div className="max-w-7xl mx-auto relative flex items-center justify-center min-h-[56px]">

        {/* Center: Big Floating Transparent Nav Pill (ONLY Home, About Us, Registration) */}
        <nav className={`pointer-events-auto hidden md:flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-full backdrop-blur-md border shadow-[0_12px_40px_rgba(0,0,0,0.35)] ${glassSurface}`}>
          {navItems.map((item) => {
            const isActive = currentScreen === 'welcome' && activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSectionClick(item.id)}
                className={`px-6 lg:px-8 py-2.5 sm:py-3 rounded-full text-sm sm:text-base font-extrabold transition-all duration-200 whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-[#0EA5E9] to-[#6D28D9] text-white shadow-[0_0_20px_rgba(56,189,248,0.5)]'
                    : 'text-slate-100 hover:text-white hover:bg-white/10'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Top: Double White Circle Profile Icon (Appears ONLY after Register/Login) + Mobile Toggle */}
        <div className="pointer-events-auto absolute right-0 flex items-center gap-2 shrink-0 justify-end">
          {isAuthenticated && (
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

          {/* Mobile Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`md:hidden w-10 h-10 rounded-full backdrop-blur-md border text-white flex items-center justify-center shadow-lg ${glassSurface}`}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Floating Drawer */}
      {mobileMenuOpen && (
        <div className="pointer-events-auto md:hidden mt-2.5 mx-auto max-w-md rounded-2xl px-3 py-3 bg-[#0B1224]/92 backdrop-blur-xl border border-white/15 shadow-2xl">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleSectionClick(item.id)}
                className={`w-full py-2.5 px-4 rounded-xl text-left text-xs font-bold flex items-center justify-between transition-all ${currentScreen === 'welcome' && activeSection === item.id
                  ? 'bg-gradient-to-r from-[#0EA5E9] to-[#6D28D9] text-white'
                  : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                  }`}
              >
                <span>{item.label}</span>
                <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
              </button>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
