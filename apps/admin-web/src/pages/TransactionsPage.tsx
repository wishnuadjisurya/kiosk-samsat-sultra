import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, FileSpreadsheet, FileText, RefreshCw, Send } from 'lucide-react';
import { PaymentTransaction, formatDateTimeWita, formatRupiah } from '@samsat-sultra/shared';
import { API_BASE, adminApi } from '../api/client';

export function TransactionsPage() {
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [totals, setTotals] = useState({
    count: 0,
    paidCount: 0,
    pendingCount: 0,
    failedCount: 0,
    totalPaidAmount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    uptd: 'all',
    kioskId: 'all',
    method: 'all',
    status: 'all',
    search: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getTransactions(filters);
      setTransactions(res.transactions);
      setTotals(res.totals);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRetry = async (txId: string) => {
    setRetryingId(txId);
    try {
      await adminApi.retryEtbpkp(txId);
      await load();
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Transaksi & Rekonsiliasi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {totals.count} transaksi · {totals.paidCount} lunas · Total {formatRupiah(totals.totalPaidAmount)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => adminApi.downloadExport('xlsx', filters)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E6F8E8] hover:bg-[#d2f3d6] text-[#00880F] text-xs font-bold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Excel (.xlsx)
          </button>
          <button
            onClick={() => adminApi.downloadExport('pdf', filters)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#00AA13] hover:bg-[#00880F] text-white text-xs font-bold cursor-pointer shadow-sm"
          >
            <FileText className="w-3.5 h-3.5" />
            PDF
          </button>
        </div>
      </div>

      {/* Minimal Filter Strip */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        <input
          type="text"
          placeholder="Cari Nopol, Billing, Nama..."
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs lg:col-span-2 outline-none focus:border-emerald-700"
        />
        <input
          type="date"
          value={filters.startDate}
          onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs"
        />
        <select
          value={filters.uptd}
          onChange={(e) => setFilters((f) => ({ ...f, uptd: e.target.value }))}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs"
        >
          <option value="all">Semua UPTD</option>
          <option value="UPTD Samsat Kota Kendari">UPTD Kota Kendari</option>
          <option value="UPTD Samsat Kota Baubau">UPTD Kota Baubau</option>
          <option value="UPTD Samsat Kab. Kolaka">UPTD Kab. Kolaka</option>
          <option value="UPTD Samsat Kab. Konawe">UPTD Kab. Konawe</option>
        </select>
        <select
          value={filters.method}
          onChange={(e) => setFilters((f) => ({ ...f, method: e.target.value }))}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs"
        >
          <option value="all">QRIS & VA</option>
          <option value="qris">QRIS</option>
          <option value="va_bank_sultra">VA Bank Sultra</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs"
        >
          <option value="all">Semua Status</option>
          <option value="paid">Lunas</option>
          <option value="pending">Pending</option>
          <option value="failed">Gagal</option>
          <option value="expired">Kadaluarsa</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Daftar Transaksi</span>
          <button
            onClick={load}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} /> Segarkan
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-slate-400 text-[11px] uppercase border-b border-slate-100">
              <tr>
                <th className="text-left font-semibold px-5 py-3">Billing & Waktu</th>
                <th className="text-left font-semibold px-4 py-3">Unit</th>
                <th className="text-left font-semibold px-4 py-3">Kendaraan</th>
                <th className="text-left font-semibold px-4 py-3">Total & Kanal</th>
                <th className="text-left font-semibold px-4 py-3">Status</th>
                <th className="text-left font-semibold px-4 py-3">e-TBPKP</th>
                <th className="text-right font-semibold px-5 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((tx) => {
                const needRetry =
                  tx.status === 'paid' &&
                  (tx.waDeliveryStatus === 'failed' || tx.emailDeliveryStatus === 'failed');
                return (
                  <tr key={tx.id} className="hover:bg-slate-50/50">
                    <td className="px-5 py-3.5">
                      <div className="font-mono text-xs font-semibold text-slate-900">{tx.billingCode}</div>
                      <div className="text-[11px] text-slate-400">{formatDateTimeWita(tx.createdAt).slice(0, 18)}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-semibold text-slate-800">{tx.kioskId}</div>
                      <div className="text-[11px] text-slate-400">{tx.uptdName}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900 text-xs">{tx.nopol}</div>
                      <div className="text-xs text-slate-500">{tx.namaWajibPajak}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900 text-xs">{formatRupiah(tx.totalAmount)}</div>
                      <div className="text-[11px] text-slate-400">
                        {tx.paymentMethod === 'qris' ? 'QRIS' : 'VA Bank Sultra'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          tx.status === 'paid'
                            ? 'text-emerald-700'
                            : tx.status === 'pending'
                            ? 'text-amber-700'
                            : 'text-red-600'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            tx.status === 'paid'
                              ? 'bg-emerald-500'
                              : tx.status === 'pending'
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                          }`}
                        />
                        {tx.status === 'paid' ? 'Lunas' : tx.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[11px] text-slate-500 space-y-0.5">
                      <div>WA: {tx.waDeliveryStatus}</div>
                      <div>Email: {tx.emailDeliveryStatus}</div>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      {tx.status === 'paid' && tx.etbpkpUrl && (
                        <a
                          href={`${API_BASE}${tx.etbpkpUrl}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" /> e-TBPKP
                        </a>
                      )}
                      {needRetry && (
                        <button
                          onClick={() => handleRetry(tx.id)}
                          disabled={retryingId === tx.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          {retryingId === tx.id ? '...' : 'Retry'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-xs text-slate-400">
                    Tidak ada transaksi sesuai filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
