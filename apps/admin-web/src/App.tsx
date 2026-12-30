import React, { useEffect, useState } from 'react';
import {
  Activity,
  FileSpreadsheet,
  FolderKanban,
  LogOut,
  MessageSquareHeart,
  Users,
} from 'lucide-react';
import { AdminRole } from '@samsat-sultra/shared';
import { adminApi, getStoredToken, setStoredToken } from './api/client';
import { LoginPage } from './pages/LoginPage';
import { MonitoringPage } from './pages/MonitoringPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { ContentPage } from './pages/ContentPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { UsersPage } from './pages/UsersPage';

type NavKey = 'monitoring' | 'transactions' | 'content' | 'feedback' | 'users';

export default function App() {
  const [user, setUser] = useState<{
    id: string;
    username: string;
    fullName: string;
    role: AdminRole;
    uptdName?: string;
  } | null>(null);
  const [checking, setChecking] = useState(true);
  const [nav, setNav] = useState<NavKey>('monitoring');

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setChecking(false);
      return;
    }
    adminApi
      .me()
      .then((res) => setUser(res.user))
      .catch(() => setStoredToken(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">
        Memuat sesi...
      </div>
    );
  }

  if (!user) {
    return <LoginPage onSuccess={setUser} />;
  }

  const navItems: Array<{ key: NavKey; label: string; icon: React.ReactNode; adminOnly?: boolean }> = [
    { key: 'monitoring', label: 'Monitoring Unit', icon: <Activity className="w-4 h-4" /> },
    { key: 'transactions', label: 'Transaksi', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { key: 'content', label: 'Konten KIOSK', icon: <FolderKanban className="w-4 h-4" /> },
    { key: 'feedback', label: 'Survei IKM', icon: <MessageSquareHeart className="w-4 h-4" /> },
    { key: 'users', label: 'Pengguna', icon: <Users className="w-4 h-4" />, adminOnly: true },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F5F6F8] text-[#1C1D1F]">
      {/* Gojek-Style Clean White Sidebar */}
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200/80 flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-center p-1 shrink-0">
              <img
                src="/logo-sultra.png"
                alt="Logo Provinsi Sulawesi Tenggara"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="font-black text-base text-[#1C1D1F] tracking-tight leading-tight">SAMSAT Sultra</h1>
              <p className="text-[11px] text-slate-400 font-medium">Monitoring KIOSK</p>
            </div>
          </div>
        </div>

        <nav className="p-3 space-y-1 flex-1">
          {navItems
            .filter((item) => !item.adminOnly || user.role === 'admin_pusat')
            .map((item) => (
              <button
                key={item.key}
                onClick={() => setNav(item.key)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-bold transition cursor-pointer ${
                  nav === item.key
                    ? 'bg-[#00AA13] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-[#E6F8E8] hover:text-[#00880F]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="px-1">
            <p className="text-xs font-semibold text-slate-800 truncate">{user.fullName}</p>
            <p className="text-[11px] text-slate-400 capitalize mt-0.5">{user.role.replace('_', ' ')}</p>
          </div>
          <button
            onClick={() => {
              setStoredToken(null);
              setUser(null);
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-600 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main key={nav} className="flex-1 p-6 lg:p-10 max-w-7xl w-full mx-auto overflow-auto animate-fade-up">
        {nav === 'monitoring' && <MonitoringPage />}
        {nav === 'transactions' && <TransactionsPage />}
        {nav === 'content' && <ContentPage />}
        {nav === 'feedback' && <FeedbackPage />}
        {nav === 'users' && <UsersPage />}
      </main>
    </div>
  );
}
