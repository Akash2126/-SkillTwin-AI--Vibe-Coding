import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  LayoutDashboard, 
  FileText, 
  Briefcase, 
  BarChart3, 
  Milestone, 
  MessageSquare, 
  GraduationCap, 
  LogOut, 
  Menu, 
  X,
  User as UserIcon,
  Sun,
  Moon
} from 'lucide-react';
import toast from 'react-hot-toast';

const Layout = ({ children }) => {
  const { user, logout, twin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('skilltwin_theme') || 'dark';
  });

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('skilltwin_theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    toast.success(`${newTheme === 'dark' ? 'Dark' : 'Light'} mode active.`);
  };

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Resume Upload', path: '/resume', icon: FileText },
    { name: 'Job Matcher', path: '/jobs', icon: Briefcase },
    { name: 'Skill Gap', path: '/skills', icon: BarChart3 },
    { name: 'Roadmap', path: '/roadmap', icon: Milestone },
    { name: 'AI Coach', path: '/coach', icon: MessageSquare },
    { name: 'Interview Prep', path: '/interview', icon: GraduationCap },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-transparent text-[var(--text-base)] flex flex-col md:flex-row relative overflow-hidden">
      {/* Background ambient glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-accent/5 blur-[120px] pointer-events-none"></div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 flex-col glass-panel border-r border-[var(--glass-border)] h-screen sticky top-0 z-30">
        {/* Brand Logo */}
        <div className="p-6 border-b border-[var(--glass-border)] flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20">
            <span className="text-white font-bold text-lg">ST</span>
          </div>
          <div>
            <h1 className="font-sans font-bold text-lg leading-tight text-[var(--text-base)]">
              SkillTwin AI
            </h1>
            <span className="text-[10px] text-accent font-semibold tracking-widest uppercase">Career Intel</span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group relative ${
                  isActive ? 'text-[var(--text-base)] font-bold font-sans' : 'text-[var(--text-muted)] hover:text-[var(--text-base)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeNavBackground"
                    className="absolute inset-0 bg-primary/20 border-l-2 border-primary rounded-xl shadow-[inset_0_0_12px_rgba(83,74,183,0.12)]"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <Icon className={`w-5 h-5 relative z-10 ${
                  isActive ? 'text-primary-light' : 'text-[var(--text-muted)] group-hover:text-[var(--text-base)]'
                }`} />
                <span className="relative z-10">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Block & Logout */}
        <div className="p-4 border-t border-[var(--glass-border)] bg-black/5 dark:bg-black/25 flex flex-col gap-3">
          {/* Theme Toggler Desktop */}
          <button
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border border-[var(--glass-border)] hover:border-primary/20 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-xs font-semibold transition-all cursor-pointer active:scale-98"
          >
            <span className="text-[var(--text-muted)]">Appearance Mode</span>
            <span className="flex items-center gap-1.5">
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                  <span className="text-[var(--text-base)]">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="text-[var(--text-base)]">Dark</span>
                </>
              )}
            </span>
          </button>

          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-full bg-black/5 dark:bg-white/5 border border-[var(--glass-border)] flex items-center justify-center text-primary-light">
              <UserIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate text-[var(--text-base)]">{user?.full_name}</p>
              <p className="text-[11px] text-[var(--text-muted)] truncate">{twin?.target_role || 'Digital Twin Pending'}</p>
            </div>
          </div>
          
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--glass-border)] text-sm text-[var(--text-muted)] hover:text-[var(--text-base)] hover:bg-alert/10 hover:border-alert/20 transition-all duration-200 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden glass-panel border-b border-[var(--glass-border)] px-6 py-4 flex items-center justify-between sticky top-0 z-40 w-full bg-[var(--bg-panel)] backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-accent flex items-center justify-center">
            <span className="text-white font-bold text-sm">ST</span>
          </div>
          <h1 className="font-bold text-md text-[var(--text-base)]">SkillTwin AI</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--glass-border)] text-[var(--text-base)] hover:bg-black/10 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400 animate-pulse" /> : <Moon className="w-4 h-4 text-indigo-400" />}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl bg-black/5 dark:bg-white/5 border border-[var(--glass-border)] text-[var(--text-base)] hover:bg-black/10 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
          </button>
        </div>
      </header>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-[65px] bg-[var(--bg-panel)] backdrop-blur-xl border-b border-[var(--glass-border)] z-30 flex flex-col p-4 stagger-in shadow-2xl">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3.5 my-1 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary/20 text-[var(--text-base)] border-l-2 border-primary'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-base)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-5 h-5 text-[var(--text-muted)]" />
                <span>{item.name}</span>
              </Link>
            );
          })}
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              handleLogout();
            }}
            className="w-full flex items-center justify-center gap-2 mt-4 px-4 py-3 rounded-xl bg-alert/15 border border-alert/20 text-[var(--text-base)] text-sm cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-h-[calc(100vh-65px)] md:h-screen md:overflow-y-auto p-6 md:p-10 pb-24 md:pb-10 z-10">
        {children}
      </main>

      {/* Mobile Bottom Navigation (5 Quick Actions: Home, Jobs, Roadmap, Coach, Interview) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 glass-panel border-t border-[var(--glass-border)] py-2.5 px-4 flex justify-around items-center z-30 shadow-lg bg-[var(--bg-panel)] backdrop-blur-xl">
        {[
          { name: 'Home', path: '/dashboard', icon: LayoutDashboard },
          { name: 'Jobs', path: '/jobs', icon: Briefcase },
          { name: 'Roadmap', path: '/roadmap', icon: Milestone },
          { name: 'Coach', path: '/coach', icon: MessageSquare },
          { name: 'Interview', path: '/interview', icon: GraduationCap }
        ].map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className="flex flex-col items-center gap-1 p-2 rounded-lg transition-all relative flex-1"
            >
              <Icon className={`w-5 h-5 relative z-10 ${isActive ? 'text-primary-light scale-105' : 'text-[var(--text-muted)]'}`} />
              <span className={`text-[9px] font-medium tracking-tight relative z-10 ${isActive ? 'text-[var(--text-base)] font-bold' : 'text-[var(--text-muted)]'}`}>
                {item.name}
              </span>
              {isActive && (
                <motion.div
                  layoutId="activeBottomTab"
                  className="absolute bottom-0 w-8 h-1 bg-primary rounded-t-full shadow-[0_0_10px_#534ab7]"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default Layout;
