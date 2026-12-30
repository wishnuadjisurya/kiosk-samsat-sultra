import React, { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { AdminRole, AdminUser } from '@samsat-sultra/shared';
import { adminApi } from '../api/client';

/**
 * FR-06.4: Manajemen Pengguna Berbasis Hak Akses (Role-Based Access Control)
 */
export function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    username: '',
    password: '',
    fullName: '',
    role: 'operator_uptd' as AdminRole,
    uptdName: 'UPTD Samsat Kota Kendari',
  });

  const load = async () => {
    try {
      const res = await adminApi.getUsers();
      setUsers(res.users);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Hanya Admin Pusat yang dapat mengelola pengguna.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createUser(form);
      setForm({ ...form, username: '', password: '', fullName: '' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah pengguna.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">Manajemen Pengguna (RBAC)</h2>
        <p className="text-sm text-slate-500">
          Kelola akun Admin Pusat Bapenda, Operator UPTD Samsat, dan Teknisi Lapangan KIOSK.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
          {error}
        </div>
      )}

      <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-teal-700" /> Tambah Akun Pengelola
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input
            required
            placeholder="Username"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            required
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            required
            placeholder="Nama Lengkap"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as AdminRole })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
          >
            <option value="admin_pusat">Admin Pusat</option>
            <option value="operator_uptd">Operator UPTD</option>
            <option value="teknisi">Teknisi Lapangan</option>
          </select>
        <button
          type="submit"
          className="px-4 py-2 rounded-full bg-[#00AA13] hover:bg-[#00880F] text-white font-bold text-xs cursor-pointer"
        >
          Buat Akun
        </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="text-left px-5 py-3">Username</th>
              <th className="text-left px-4 py-3">Nama Lengkap</th>
              <th className="text-left px-4 py-3">Hak Akses (Role)</th>
              <th className="text-left px-4 py-3">Unit Kerja / UPTD</th>
              <th className="text-right px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-5 py-3.5 font-mono font-bold text-slate-900">{u.username}</td>
                <td className="px-4 py-3.5 font-semibold text-slate-800">{u.fullName}</td>
                <td className="px-4 py-3.5">
                  <span className="px-2.5 py-1 rounded-full bg-[#E6F8E8] text-[#00880F] text-xs font-bold">
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-slate-600">{u.uptdName || '-'}</td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    onClick={async () => {
                      await adminApi.toggleUser(u.id);
                      await load();
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {u.isActive ? 'Aktif' : 'Nonaktif'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
