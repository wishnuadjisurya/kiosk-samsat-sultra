import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { formatDateTimeWita } from '@samsat-sultra/shared';
import { adminApi } from '../api/client';

export function FeedbackPage() {
  const [data, setData] = useState<{
    items: Array<{
      id: string;
      kioskId: string;
      rating: number;
      category: string;
      comment: string;
      createdAt: string;
    }>;
    averageRating: number;
    total: number;
  }>({ items: [], averageRating: 0, total: 0 });

  useEffect(() => {
    adminApi.getFeedbacks().then(setData);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Survei IKM & Pengaduan Masyarakat</h2>
          <p className="text-sm text-slate-500">
            Penilaian kepuasan wajib pajak yang dikumpulkan langsung dari layar KIOSK SAMSAT.
          </p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-3 flex items-center gap-3">
          <Star className="w-6 h-6 text-amber-500 fill-amber-500" />
          <div>
            <p className="text-xl font-black text-slate-900">{data.averageRating} / 5.0</p>
            <p className="text-xs text-slate-600">Dari {data.total} responden</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.items.map((item) => (
          <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                {item.kioskId} • {item.category}
              </span>
              <span className="text-amber-500 font-black text-sm">
                {'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)} ({item.rating}/5)
              </span>
            </div>
            <p className="text-sm text-slate-800">{item.comment || '(Penilaian cepat tanpa komentar tambahan)'}</p>
            <p className="text-xs text-slate-400">{formatDateTimeWita(item.createdAt)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
