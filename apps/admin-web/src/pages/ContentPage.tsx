import React, { useEffect, useState } from 'react';
import { Plus, Save } from 'lucide-react';
import {
  DEFAULT_RECEIPT_CONFIG,
  ReceiptFieldConfig,
  SamsatLocationItem,
  ScreensaverBanner,
  ServiceRequirementItem,
} from '@samsat-sultra/shared';
import { adminApi } from '../api/client';

/**
 * FR-06.4: Manajemen Konten KIOSK (Syarat Layanan, Lokasi & Jadwal Samsat Keliling,
 * Banner Screensaver, serta Konfigurasi Field Bukti Transaksi Printer Thermal TBD)
 */
export function ContentPage() {
  const [tab, setTab] = useState<'services' | 'locations' | 'banners' | 'receipt'>('locations');
  const [services, setServices] = useState<ServiceRequirementItem[]>([]);
  const [locations, setLocations] = useState<SamsatLocationItem[]>([]);
  const [banners, setBanners] = useState<ScreensaverBanner[]>([]);
  const [receiptCfg, setReceiptCfg] = useState<ReceiptFieldConfig>(DEFAULT_RECEIPT_CONFIG);
  const [notice, setNotice] = useState<string | null>(null);

  const [newLoc, setNewLoc] = useState({
    name: '',
    type: 'Samsat Keliling' as SamsatLocationItem['type'],
    kabupatenKota: 'Kota Kendari',
    address: '',
    operatingHours: '08.30 – 14.00 WITA',
    scheduleDays: 'Senin – Jumat',
    phone: '',
  });

  const [newBanner, setNewBanner] = useState({
    title: '',
    subtitle: '',
    highlightBadge: 'INFO BAPENDA SULTRA',
    accentColor: '#0F766E',
    displayOrder: 4,
  });

  const load = async () => {
    const res = await adminApi.getContent();
    setServices(res.services);
    setLocations(res.locations);
    setBanners(res.banners);
    setReceiptCfg(res.receiptConfig);
  };

  useEffect(() => {
    load();
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminApi.createLocation(newLoc);
    setNewLoc({ ...newLoc, name: '', address: '', phone: '' });
    await load();
    flash('Lokasi / jadwal Samsat berhasil ditambahkan dan otomatis tersinkronisasi ke KIOSK.');
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminApi.createBanner(newBanner);
    setNewBanner({ ...newBanner, title: '', subtitle: '' });
    await load();
    flash('Banner screensaver baru berhasil diterbitkan.');
  };

  const handleSaveReceipt = async () => {
    await adminApi.updateReceiptConfig(receiptCfg);
    flash('Konfigurasi field Bukti Transaksi printer thermal berhasil disimpan.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">Manajemen Konten KIOSK</h2>
        <p className="text-sm text-slate-500">
          Perbarui informasi syarat berkas, jadwal Samsat Keliling, banner layar siaga, dan tata letak struk Bukti Transaksi.
        </p>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-xl text-sm font-bold">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'locations', label: 'Lokasi & Samsat Keliling' },
          { id: 'services', label: 'Syarat Layanan' },
          { id: 'banners', label: 'Banner Screensaver' },
          { id: 'receipt', label: 'Konfigurasi Struk Thermal (TBD)' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
              tab === t.id
                ? 'bg-[#00AA13] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-[#E6F8E8] hover:text-[#00880F]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'locations' && (
        <div className="space-y-6">
          <form onSubmit={handleAddLocation} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-teal-700" /> Tambah Lokasi UPTD / Jadwal Samsat Keliling
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                required
                placeholder="Nama Lokasi / Titik Samsat Keliling"
                value={newLoc.name}
                onChange={(e) => setNewLoc({ ...newLoc, name: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <select
                value={newLoc.type}
                onChange={(e) => setNewLoc({ ...newLoc, type: e.target.value as SamsatLocationItem['type'] })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="Samsat Keliling">Samsat Keliling</option>
                <option value="Gerai Samsat">Gerai Samsat</option>
                <option value="Samsat Pembantu">Samsat Pembantu</option>
                <option value="UPTD Samsat">UPTD Samsat</option>
              </select>
              <input
                required
                placeholder="Kabupaten/Kota"
                value={newLoc.kabupatenKota}
                onChange={(e) => setNewLoc({ ...newLoc, kabupatenKota: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                required
                placeholder="Alamat Lengkap"
                value={newLoc.address}
                onChange={(e) => setNewLoc({ ...newLoc, address: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm md:col-span-2"
              />
              <input
                required
                placeholder="Hari Layanan (mis. Senin–Sabtu)"
                value={newLoc.scheduleDays}
                onChange={(e) => setNewLoc({ ...newLoc, scheduleDays: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                required
                placeholder="Jam Layanan"
                value={newLoc.operatingHours}
                onChange={(e) => setNewLoc({ ...newLoc, operatingHours: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                placeholder="Telepon (opsional)"
                value={newLoc.phone}
                onChange={(e) => setNewLoc({ ...newLoc, phone: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-full bg-[#00AA13] hover:bg-[#00880F] text-white font-bold text-xs cursor-pointer"
              >
                Simpan Lokasi
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {locations.map((loc) => (
              <div key={loc.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 text-xs font-bold">
                    {loc.type} • {loc.kabupatenKota}
                  </span>
                  <button
                    onClick={async () => {
                      await adminApi.updateLocation(loc.id, { ...loc, isActive: !loc.isActive });
                      await load();
                    }}
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg cursor-pointer ${
                      loc.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {loc.isActive ? 'Aktif' : 'Nonaktif'}
                  </button>
                </div>
                <p className="font-extrabold text-slate-900">{loc.name}</p>
                <p className="text-xs text-slate-600">{loc.address}</p>
                <p className="text-xs text-slate-500">
                  {loc.scheduleDays} • {loc.operatingHours}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'services' && (
        <div className="space-y-4">
          {services.map((s) => (
            <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900">{s.title}</h3>
                <span className="text-xs text-teal-700 font-bold">{s.estimatedTime}</span>
              </div>
              <p className="text-sm text-slate-600">{s.summary}</p>
              <div className="text-xs text-slate-700">
                <strong>Syarat:</strong> {s.requirements.join(' • ')}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'banners' && (
        <div className="space-y-5">
          <form onSubmit={handleAddBanner} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-extrabold text-slate-900">Tambah Banner Screensaver KIOSK</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                required
                placeholder="Judul Banner"
                value={newBanner.title}
                onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                placeholder="Badge (mis. INFO SAMSAT)"
                value={newBanner.highlightBadge}
                onChange={(e) => setNewBanner({ ...newBanner, highlightBadge: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                required
                placeholder="Subjudul / Pesan Edukasi Publik"
                value={newBanner.subtitle}
                onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm md:col-span-2"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#00AA13] hover:bg-[#00880F] text-white text-xs font-bold cursor-pointer"
            >
              Terbitkan Banner
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {banners.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl p-5 text-white space-y-2 shadow"
                style={{ backgroundColor: b.accentColor }}
              >
                <span className="inline-block text-[10px] font-black bg-white/20 px-2.5 py-1 rounded-full">
                  {b.highlightBadge}
                </span>
                <h4 className="font-extrabold text-lg leading-snug">{b.title}</h4>
                <p className="text-xs text-white/90">{b.subtitle}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'receipt' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 max-w-2xl">
          <h3 className="font-extrabold text-slate-900">
            Pengaturan Kolom Bukti Transaksi Printer Thermal 80mm (URD FR-04.7 / 8.2 TBD)
          </h3>
          <p className="text-sm text-slate-600">
            Sesuaikan field yang dicetak pada struk Bukti Transaksi KIOSK setelah penetapan final oleh Bapenda Prov. Sultra.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {(
              [
                ['showUptdName', 'Tampilkan Nama UPTD Samsat'],
                ['showKioskId', 'Tampilkan ID Terminal KIOSK'],
                ['showBillingCode', 'Tampilkan Kode Billing'],
                ['showNtpd', 'Tampilkan NTPD'],
                ['showBankRef', 'Tampilkan No. Referensi Bank'],
                ['showNopol', 'Tampilkan Nomor Polisi & Kendaraan'],
                ['showTaxpayerMasked', 'Tampilkan Nama & NIK Tersamar'],
                ['showPaymentMethod', 'Tampilkan Kanal Bayar (QRIS/VA)'],
                ['showTotalAmount', 'Tampilkan Total Dibayar'],
                ['showEtbpkpDeliveryInfo', 'Tampilkan Info Pengiriman e-TBPKP'],
              ] as Array<[keyof ReceiptFieldConfig, string]>
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(receiptCfg[key])}
                  onChange={(e) => setReceiptCfg({ ...receiptCfg, [key]: e.target.checked })}
                  className="w-4 h-4 accent-teal-700"
                />
                <span className="font-medium text-slate-800">{label}</span>
              </label>
            ))}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Catatan Kaki (Footer Struk)</label>
            <textarea
              rows={2}
              value={receiptCfg.footerNote}
              onChange={(e) => setReceiptCfg({ ...receiptCfg, footerNote: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            onClick={handleSaveReceipt}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#00AA13] hover:bg-[#00880F] text-white font-bold text-xs cursor-pointer"
          >
            <Save className="w-4 h-4" /> Simpan Konfigurasi Struk
          </button>
        </div>
      )}
    </div>
  );
}
