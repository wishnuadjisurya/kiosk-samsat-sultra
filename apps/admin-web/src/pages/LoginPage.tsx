import React, { useState } from 'react';
import { adminApi, setStoredToken } from '../api/client';
import { AdminRole } from '@samsat-sultra/shared';

interface LoginPageProps {
  onSuccess: (user: {
    id: string;
    username: string;
    fullName: string;
    role: AdminRole;
    uptdName?: string;
  }) => void;
}

export function LoginPage({ onSuccess }: LoginPageProps) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Sultra2026!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.login(username, password);
      setStoredToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke dashboard.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center p-6">
      <div className="w-full max-w-sm bg-white rounded-3xl border border-slate-200/80 shadow-sm p-8 space-y-6">
        <div className="space-y-2.5">
          <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-center p-1.5">
            <img
              src="/logo-sultra.png"
              alt="Logo Provinsi Sulawesi Tenggara"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-xl font-black text-[#1C1D1F] tracking-tight">
            SAMSAT Sultra Monitor
          </h1>
          <p className="text-xs text-slate-500">
            Dashboard Pengelola Bapenda Prov. Sulawesi Tenggara
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-emerald-700 outline-none text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-emerald-700 outline-none text-sm"
              required
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-3.5 py-2.5 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-[#00AA13] hover:bg-[#00880F] text-white font-bold text-sm transition cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Memverifikasi...' : 'Masuk'}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-400 space-y-1">
          <p className="font-semibold text-slate-500">Akun Demo:</p>
          <p>admin / Sultra2026! · operator_kdi / Operator2026! · teknisi / Teknisi2026!</p>
        </div>
      </div>
    </div>
  );
}
