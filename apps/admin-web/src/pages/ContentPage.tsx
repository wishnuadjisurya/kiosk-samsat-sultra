import React, { useEffect, useState } from 'react';
import { ImagePlus, Mail, Plus, Save, Send, Trash2 } from 'lucide-react';
import {
  DEFAULT_RECEIPT_CONFIG,
  ReceiptFieldConfig,
  SamsatLocationItem,
  ScreensaverBanner,
  ServiceRequirementItem,
} from '@samsat-sultra/shared';
import { API_BASE, SmtpPublicConfig, adminApi } from '../api/client';

/**
 * FR-06.4: Manajemen Konten KIOSK (Syarat Layanan, Lokasi & Jadwal Samsat Keliling,
 * Banner Screensaver, Konfigurasi Struk Thermal, serta Pengaturan Email SMTP e-TBPKP)
 */
export function ContentPage() {
  const [tab, setTab] = useState<'services' | 'locations' | 'banners' | 'receipt' | 'email'>('locations');
  const [services, setServices] = useState<ServiceRequirementItem[]>([]);
  const [locations, setLocations] = useState<SamsatLocationItem[]>([]);
  const [banners, setBanners] = useState<ScreensaverBanner[]>([]);
  const [receiptCfg, setReceiptCfg] = useState<ReceiptFieldConfig>(DEFAULT_RECEIPT_CONFIG);
  const [notice, setNotice] = useState<string | null>(null);
  const [smtpCfg, setSmtpCfg] = useState<SmtpPublicConfig | null>(null);
  const [smtpForm, setSmtpForm] = useState({
    enabled: false,
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    user: '',
    pass: '',
    fromName: 'SAMSAT Digital Provinsi Sulawesi Tenggara',
    fromEmail: '',
  });
  const [testEmailTarget, setTestEmailTarget] = useState('');
  const [savingSmtp, setSavingSmtp] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);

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
    accentColor: '#00AA13',
    imageUrl: '',
    displayOrder: 4,
  });
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const load = async () => {
    const res = await adminApi.getContent();
    setServices(res.services);
    setLocations(res.locations);
    setBanners(res.banners);
    setReceiptCfg(res.receiptConfig);
    try {
      const smtpRes = await adminApi.getSmtpConfig();
      setSmtpCfg(smtpRes.smtp);
      setSmtpForm({
        enabled: smtpRes.smtp.enabled,
        host: smtpRes.smtp.host || 'smtp.gmail.com',
        port: smtpRes.smtp.port || 587,
        secure: smtpRes.smtp.secure,
        user: smtpRes.smtp.user || '',
        pass: '',
        fromName: smtpRes.smtp.fromName || 'SAMSAT Digital Provinsi Sulawesi Tenggara',
        fromEmail: smtpRes.smtp.fromEmail || smtpRes.smtp.user || '',
      });
    } catch {
      // non-admin_pusat tidak perlu akses SMTP
    }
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

  const handleBannerFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    try {
      const res = await adminApi.uploadBannerImage(file);
      setNewBanner((prev) => ({
        ...prev,
        imageUrl: res.imageUrl,
        title: prev.title || file.name.replace(/\.[^.]+$/, ''),
      }));
      flash(`Poster berhasil diunggah (${Math.round(res.sizeBytes / 1024)} KB). Klik "Terbitkan Banner" untuk menyimpan.`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Gagal mengunggah gambar poster.');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminApi.createBanner({
      ...newBanner,
      imageUrl: newBanner.imageUrl || undefined,
    });
    setNewBanner({
      title: '',
      subtitle: '',
      highlightBadge: 'INFO BAPENDA SULTRA',
      accentColor: '#00AA13',
      imageUrl: '',
      displayOrder: banners.length + 2,
    });
    await load();
    flash('Banner screensaver baru berhasil diterbitkan dan otomatis tersinkronisasi ke KIOSK.');
  };

  const handleSaveReceipt = async () => {
    await adminApi.updateReceiptConfig(receiptCfg);
    flash('Konfigurasi field Bukti Transaksi printer thermal berhasil disimpan.');
  };

  const handleSaveSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSmtp(true);
    try {
      const res = await adminApi.updateSmtpConfig({
        enabled: smtpForm.enabled,
        host: smtpForm.host,
        port: Number(smtpForm.port),
        secure: smtpForm.secure,
        user: smtpForm.user,
        pass: smtpForm.pass || undefined,
        fromName: smtpForm.fromName,
        fromEmail: smtpForm.fromEmail || smtpForm.user,
      });
      setSmtpCfg(res.smtp);
      setSmtpForm((prev) => ({ ...prev, pass: '' }));
      flash(
        res.smtp.enabled
          ? 'Pengaturan Email SMTP disimpan & AKTIF. Pembayaran lunas sekarang otomatis mengirim e-TBPKP PDF ke email Wajib Pajak!'
          : 'Pengaturan Email SMTP disimpan (mode simulasi masih aktif sampai tombol "Aktifkan Pengiriman Email Nyata" dicentang).'
      );
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan SMTP.');
    } finally {
      setSavingSmtp(false);
    }
  };

  const handleTestSmtp = async () => {
    if (!testEmailTarget.trim()) {
      flash('Masukkan alamat email tujuan uji coba terlebih dahulu.');
      return;
    }
    setTestingSmtp(true);
    try {
      const res = await adminApi.sendTestSmtpEmail(testEmailTarget.trim());
      flash(`${res.message} (ID: ${res.messageId})`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Gagal mengirim email uji coba.');
    } finally {
      setTestingSmtp(false);
    }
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
          { id: 'email', label: 'Pengaturan Email SMTP (e-TBPKP)' },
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
        <div className="space-y-6">
          <form onSubmit={handleAddBanner} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-slate-900">Tambah Banner / Poster Screensaver KIOSK</h3>
                <p className="text-xs text-slate-500">
                  Resolusi ideal untuk EGZY P10 MAX 27": <strong>1080 × 1920 px</strong> (Potret 9:16, JPG/PNG/WebP).
                </p>
              </div>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E6F8E8] hover:bg-[#d2f3d6] text-[#00880F] text-xs font-bold cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                {uploadingBanner ? 'Mengunggah...' : 'Upload Poster (1080×1920)'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleBannerFileChange}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required={!newBanner.imageUrl}
                  placeholder="Judul Banner (wajib jika tanpa gambar)"
                  value={newBanner.title}
                  onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  placeholder="Badge (opsional, mis. INFO SAMSAT)"
                  value={newBanner.highlightBadge}
                  onChange={(e) => setNewBanner({ ...newBanner, highlightBadge: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  required={!newBanner.imageUrl}
                  placeholder="Subjudul / Pesan Edukasi (opsional jika sudah pakai poster gambar)"
                  value={newBanner.subtitle}
                  onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm sm:col-span-2"
                />
                <input
                  placeholder="Atau tempel URL gambar poster (opsional)"
                  value={newBanner.imageUrl}
                  onChange={(e) => setNewBanner({ ...newBanner, imageUrl: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm sm:col-span-2"
                />
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={uploadingBanner}
                    className="px-5 py-2.5 rounded-full bg-[#00AA13] hover:bg-[#00880F] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    Terbitkan Banner
                  </button>
                </div>
              </div>

              {/* Pratinjau 9:16 Poster */}
              <div className="flex justify-center">
                <div className="w-32 aspect-[9/16] rounded-2xl border border-slate-200 overflow-hidden bg-slate-100 flex items-center justify-center text-center p-2">
                  {newBanner.imageUrl ? (
                    <img
                      src={newBanner.imageUrl.startsWith('http') ? newBanner.imageUrl : `${API_BASE}${newBanner.imageUrl}`}
                      alt="Pratinjau Poster"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  ) : (
                    <span className="text-[11px] text-slate-400 font-medium">
                      Pratinjau 9:16<br />1080×1920
                    </span>
                  )}
                </div>
              </div>
            </div>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {banners.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col shadow-xs"
              >
                {b.imageUrl ? (
                  <div className="aspect-[9/16] w-full bg-slate-900 relative overflow-hidden">
                    <img
                      src={b.imageUrl.startsWith('http') ? b.imageUrl : `${API_BASE}${b.imageUrl}`}
                      alt={b.title}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-bold">
                      POSTER GAMBAR
                    </span>
                  </div>
                ) : (
                  <div
                    className="aspect-[9/16] w-full p-5 text-white flex flex-col justify-center gap-2"
                    style={{ backgroundColor: b.accentColor }}
                  >
                    <span className="self-start text-[10px] font-black bg-white/20 px-2.5 py-1 rounded-full">
                      {b.highlightBadge}
                    </span>
                    <h4 className="font-extrabold text-base leading-snug">{b.title}</h4>
                    <p className="text-xs text-white/90 line-clamp-4">{b.subtitle}</p>
                  </div>
                )}

                <div className="p-3 flex items-center justify-between gap-2 border-t border-slate-100">
                  <button
                    onClick={async () => {
                      await adminApi.updateBanner(b.id, { ...b, isActive: !b.isActive });
                      await load();
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                      b.isActive
                        ? 'bg-[#E6F8E8] text-[#00880F]'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {b.isActive ? 'Aktif' : 'Nonaktif'}
                  </button>
                  <button
                    onClick={async () => {
                      await adminApi.deleteBanner(b.id);
                      await load();
                      flash('Banner dihapus.');
                    }}
                    className="p-1.5 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Hapus banner"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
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

      {tab === 'email' && (
        <div className="space-y-6 max-w-3xl">
          <form onSubmit={handleSaveSmtp} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#00AA13]" /> Pengaturan Pengiriman Email e-TBPKP Nyata (SMTP)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Setiap transaksi lunas akan otomatis mengirim email HTML resmi beserta lampiran file PDF e-TBPKP.
                  (Pengiriman WhatsApp tetap dalam mode simulasi.)
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                  smtpCfg?.enabled && smtpCfg?.hasPassword
                    ? 'bg-[#E6F8E8] text-[#00880F]'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {smtpCfg?.enabled && smtpCfg?.hasPassword ? 'SMTP LIVE AKTIF' : 'MODE SIMULASI'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-500">Isi Cepat Preset:</span>
              <button
                type="button"
                onClick={() =>
                  setSmtpForm((p) => ({ ...p, host: 'smtp.gmail.com', port: 587, secure: false }))
                }
                className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-[#E6F8E8] hover:text-[#00880F] font-bold cursor-pointer"
              >
                Gmail (App Password)
              </button>
              <button
                type="button"
                onClick={() =>
                  setSmtpForm((p) => ({ ...p, host: 'smtp-relay.brevo.com', port: 587, secure: false }))
                }
                className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-[#E6F8E8] hover:text-[#00880F] font-bold cursor-pointer"
              >
                Brevo Gratis (300/hari)
              </button>
              <button
                type="button"
                onClick={() =>
                  setSmtpForm((p) => ({ ...p, host: 'mail.sultraprov.go.id', port: 587, secure: false }))
                }
                className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-[#E6F8E8] hover:text-[#00880F] font-bold cursor-pointer"
              >
                Mail Server Pemprov Sultra
              </button>
            </div>

            <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] cursor-pointer">
              <input
                type="checkbox"
                checked={smtpForm.enabled}
                onChange={(e) => setSmtpForm({ ...smtpForm, enabled: e.target.checked })}
                className="w-4 h-4 accent-[#00AA13]"
              />
              <span className="text-sm font-bold text-[#064E3B]">
                Aktifkan Pengiriman Email Nyata (SMTP) saat Transaksi Lunas
              </span>
            </label>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">SMTP Host</label>
                <input
                  required
                  placeholder="smtp.gmail.com"
                  value={smtpForm.host}
                  onChange={(e) => setSmtpForm({ ...smtpForm, host: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Port</label>
                <input
                  required
                  type="number"
                  value={smtpForm.port}
                  onChange={(e) => {
                    const port = Number(e.target.value);
                    setSmtpForm({ ...smtpForm, port, secure: port === 465 });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Username / Alamat Email Akun SMTP
                </label>
                <input
                  required
                  type="email"
                  placeholder="contoh: samsat.sultra@gmail.com"
                  value={smtpForm.user}
                  onChange={(e) => setSmtpForm({ ...smtpForm, user: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Password / App Password {smtpCfg?.hasPassword ? '(tersimpan)' : ''}
                </label>
                <input
                  type="password"
                  placeholder={smtpCfg?.hasPassword ? '•••••••• (kosongkan jika tetap)' : '16 digit App Password'}
                  value={smtpForm.pass}
                  onChange={(e) => setSmtpForm({ ...smtpForm, pass: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">Nama Pengirim</label>
                <input
                  value={smtpForm.fromName}
                  onChange={(e) => setSmtpForm({ ...smtpForm, fromName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Email Pengirim (From)</label>
                <input
                  type="email"
                  placeholder="Sama dengan Username"
                  value={smtpForm.fromEmail}
                  onChange={(e) => setSmtpForm({ ...smtpForm, fromEmail: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smtpForm.secure}
                  onChange={(e) => setSmtpForm({ ...smtpForm, secure: e.target.checked })}
                  className="w-4 h-4 accent-[#00AA13]"
                />
                Gunakan SSL langsung (centang khusus untuk Port 465; biarkan kosong untuk Port 587 STARTTLS)
              </label>
              <button
                type="submit"
                disabled={savingSmtp}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#00AA13] hover:bg-[#00880F] text-white font-bold text-xs cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" /> {savingSmtp ? 'Menyimpan...' : 'Simpan Pengaturan SMTP'}
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <Send className="w-4 h-4 text-[#00AA13]" /> Uji Kirim Email e-TBPKP Sekarang
            </h4>
            <p className="text-xs text-slate-500">
              Simpan pengaturan SMTP di atas terlebih dahulu, lalu masukkan alamat email Anda untuk mengirim contoh e-TBPKP lengkap dengan lampiran PDF.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                placeholder="email.tujuan@gmail.com"
                value={testEmailTarget}
                onChange={(e) => setTestEmailTarget(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={handleTestSmtp}
                disabled={testingSmtp}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" /> {testingSmtp ? 'Mengirim...' : 'Kirim Email Uji Coba'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
