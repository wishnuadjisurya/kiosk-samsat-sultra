import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { formatDateTimeWita, formatRupiah } from '@samsat-sultra/shared';
import { MonitoringOverviewResponse, adminApi } from '../api/client';

export function MonitoringPage() {
  const [data, setData] = useState<MonitoringOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getOverview();
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 15_000);
    return () => clearInterval(timer);
  }, [load]);

  if (!data) {
    return <div className="text-sm text-slate-400">Memuat data monitoring...</div>;
  }

  const { summary, units, alerts } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Monitoring Unit KIOSK</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Diperbarui {formatDateTimeWita(data.generatedAt)}
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#00AA13] hover:bg-[#00880F] text-white text-xs font-bold cursor-pointer shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Segarkan
        </button>
      </div>

      {/* Minimalist Uniform KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          delay={0}
          label="Unit Online"
          value={`${summary.onlineUnits}/${summary.totalUnits}`}
          sub={`${summary.offlineUnits} offline`}
        />
        <KpiCard
          delay={50}
          label="Peringatan Aktif"
          value={String(alerts.length)}
          sub={`${summary.alertUnits} unit butuh cek`}
          highlight={alerts.length > 0 ? 'text-red-600' : undefined}
        />
        <KpiCard
          delay={100}
          label="Penerimaan Lunas"
          value={formatRupiah(summary.totalRevenue)}
          sub={`QRIS ${summary.qrisPaidCount} · VA ${summary.vaPaidCount}`}
        />
        <KpiCard
          delay={150}
          label="Skor IKM"
          value={`${summary.avgIkmRating} / 5`}
          sub={`${summary.totalFeedbacks} responden`}
        />
      </div>

      {/* Subtle Alert Strip */}
      {alerts.length > 0 && (
        <div className="bg-white border border-red-200 rounded-xl p-4 space-y-2.5">
          <p className="text-xs font-bold text-red-700 uppercase tracking-wide">
            Gangguan Perangkat ({alerts.length})
          </p>
          <div className="divide-y divide-slate-100">
            {alerts.map((a, idx) => (
              <div key={idx} className="py-2 flex items-center justify-between gap-4 text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{a.kioskId}</span>
                  <span className="text-slate-400 mx-1.5">·</span>
                  <span className="text-red-700">{a.message}</span>
                </div>
                <span className="text-slate-400 shrink-0">{a.uptdName}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clean Unit Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Perangkat EGZY P10 MAX</h3>
          <span className="text-xs text-slate-400">{units.length} unit</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-slate-400 text-[11px] uppercase border-b border-slate-100">
              <tr>
                <th className="text-left font-semibold px-5 py-3">Terminal</th>
                <th className="text-left font-semibold px-4 py-3">Status</th>
                <th className="text-left font-semibold px-4 py-3">Printer 80mm</th>
                <th className="text-left font-semibold px-4 py-3">e-KTP + FP</th>
                <th className="text-left font-semibold px-4 py-3">Kamera FR</th>
                <th className="text-right font-semibold px-5 py-3">Versi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {units.map((u) => (
                <tr key={u.kioskId} className="hover:bg-slate-50/50">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{u.kioskId}</div>
                    <div className="text-xs text-slate-500">{u.name} · {u.kabupatenKota}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <DotStatus ok={u.online} label={u.online ? 'Online' : 'Offline'} />
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {formatDateTimeWita(u.lastHeartbeatAt).slice(0, 18)}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <PrinterText status={u.printerStatus} />
                  </td>
                  <td className="px-4 py-3.5">
                    <DotStatus
                      ok={u.ektpReaderStatus === 'online' && u.fpScannerStatus === 'online' && u.ektpPathEnabled}
                      label={!u.ektpPathEnabled ? 'Nonaktif' : u.ektpReaderStatus === 'online' ? 'Siap' : 'Gangguan'}
                    />
                  </td>
                  <td className="px-4 py-3.5">
                    <DotStatus
                      ok={u.frCameraStatus === 'online' && u.frPathEnabled}
                      label={!u.frPathEnabled ? 'Nonaktif' : u.frCameraStatus === 'online' ? 'Siap' : 'Gangguan'}
                    />
                  </td>
                  <td className="px-5 py-3.5 text-right text-xs text-slate-500 font-mono">
                    v{u.appVersion}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  highlight,
  delay = 0,
}: {
  label: string;
  value: string;
  sub: string;
  highlight?: string;
  delay?: number;
}) {
  return (
    <div
      style={{ animationDelay: `${delay}ms` }}
      className="animate-fade-up bg-white rounded-2xl border border-slate-200/80 p-5 hover:border-[#00AA13]/40 hover:shadow-sm transition-all duration-200"
    >
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`text-2xl font-bold mt-1.5 tracking-tight ${highlight || 'text-slate-900'}`}>
        {value}
      </p>
      <p className="text-xs text-slate-400 mt-1">{sub}</p>
    </div>
  );
}

function DotStatus({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
      <span className="relative flex h-2 w-2 items-center justify-center">
        {ok && <span className="animate-radar absolute inline-flex h-full w-full rounded-full bg-emerald-400" />}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${ok ? 'bg-emerald-500' : 'bg-red-500'}`} />
      </span>
      {label}
    </span>
  );
}

function PrinterText({ status }: { status: string }) {
  const map: Record<string, { dot: string; label: string }> = {
    normal: { dot: 'bg-emerald-500', label: 'Normal' },
    near_end: { dot: 'bg-amber-500', label: 'Menipis' },
    paper_out: { dot: 'bg-red-500', label: 'Habis' },
    offline: { dot: 'bg-red-500', label: 'Offline' },
    error: { dot: 'bg-red-500', label: 'Error' },
  };
  const item = map[status] || map.offline;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
      <span className={`w-2 h-2 rounded-full ${item.dot}`} />
      {item.label}
    </span>
  );
}
