import { TaxpayerProfile, VehicleRecord, maskNik } from '@samsat-sultra/shared';
import { IBapendaAdapter } from './types';

interface MockTaxpayerDataset {
  profile: TaxpayerProfile;
  vehicles: VehicleRecord[];
}

/**
 * Dataset simulasi Wajib Pajak Sulawesi Tenggara mencakup SELURUH skenario URD FR-03:
 * 1. NIK 7471011205880001 (Wishnuadji Surya): Campuran Belum Bayar, Sudah Lunas, Pajak 5 Tahunan, Blokir ETLE, & Belum Masa Bayar (punya WA & Email)
 * 2. NIK 7471054809920002 (Wa Ode Sari Rahmawati): 2 kendaraan Belum Bayar, BELUM punya kontak WA/Email (menguji FR-04.1 input kontak wajib!)
 * 3. NIK 7472021503790003 (H. La Ode Abdul Karim): Seluruh kendaraan Sudah Lunas (menguji FR-03.5 kondisi semua lunas)
 * 4. NIK 7401042107950004 (Budi Santoso Kolaka): Tidak memiliki kendaraan terdaftar (menguji FR-03.5 daftar kosong)
 */
const MOCK_TAXPAYERS: Record<string, MockTaxpayerDataset> = {
  '7471011205880001': {
    profile: {
      nik: '7471011205880001',
      nikMasked: maskNik('7471011205880001'),
      nama: 'WISHNUADJI SURYA',
      alamat: 'Jl. Poros Anduonohu No. 18, Kec. Poasia, Kota Kendari',
      whatsapp: '6281241008811',
      email: 'wishnuadji.surya@sultramail.id',
    },
    vehicles: [
      {
        id: 'veh-dt-1988-ae',
        nopol: 'DT 1988 AE',
        merk: 'Toyota',
        tipe: 'Avanza 1.5 G CVT',
        jenis: 'Minibus',
        tahunPembuatan: 2023,
        warna: 'Silver Metalik',
        kapasitasMesinCc: 1496,
        masaBerlakuPajak: '2026-12-28',
        masaBerlakuStnk: '2028-12-28',
        status: 'unpaid',
        statusLabel: 'Belum Bayar / Jatuh Tempo',
        selectable: true,
        uptdAsal: 'UPTD Samsat Kota Kendari',
        tagihan: {
          pokokPkb: 1850000,
          opsenPkb: 1221000, // 66% Opsen PKB sesuai UU HKPD
          swdkllj: 143000,
          dendaPkb: 0,
          dendaSwdkllj: 0,
          biayaAdmin: 0,
          totalTagihan: 3214000,
          masaPajakMulai: '2026-12-28',
          masaPajakAkhir: '2027-12-28',
        },
      },
      {
        id: 'veh-dt-5540-ke',
        nopol: 'DT 5540 KE',
        merk: 'Honda',
        tipe: 'PCX 160 ABS',
        jenis: 'Sepeda Motor',
        tahunPembuatan: 2022,
        warna: 'Hitam Doff',
        kapasitasMesinCc: 157,
        masaBerlakuPajak: '2026-11-15',
        masaBerlakuStnk: '2027-11-15',
        status: 'unpaid',
        statusLabel: 'Belum Bayar (Terlambat)',
        selectable: true,
        uptdAsal: 'UPTD Samsat Kota Kendari',
        tagihan: {
          pokokPkb: 310000,
          opsenPkb: 204600,
          swdkllj: 35000,
          dendaPkb: 15500,
          dendaSwdkllj: 8000,
          biayaAdmin: 0,
          totalTagihan: 573100,
          masaPajakMulai: '2026-11-15',
          masaPajakAkhir: '2027-11-15',
        },
      },
      {
        id: 'veh-dt-3102-de',
        nopol: 'DT 3102 DE',
        merk: 'Yamaha',
        tipe: 'Fazzio Hybrid Lux',
        jenis: 'Sepeda Motor',
        tahunPembuatan: 2024,
        warna: 'Putih Mutiara',
        kapasitasMesinCc: 125,
        masaBerlakuPajak: '2027-08-10',
        masaBerlakuStnk: '2029-08-10',
        status: 'paid',
        statusLabel: 'Sudah Lunas',
        selectable: false,
        disabledReason: 'Pajak kendaraan periode berjalan sudah lunas.',
        uptdAsal: 'UPTD Samsat Kota Kendari',
      },
      {
        id: 'veh-dt-8021-aa',
        nopol: 'DT 8021 AA',
        merk: 'Mitsubishi',
        tipe: 'L300 Pick Up Flat Deck',
        jenis: 'Pick Up',
        tahunPembuatan: 2021,
        warna: 'Hitam',
        kapasitasMesinCc: 2268,
        masaBerlakuPajak: '2026-12-20',
        masaBerlakuStnk: '2026-12-20',
        status: 'five_year_renewal',
        statusLabel: 'Pajak 5 Tahunan (Ganti STNK/Plat)',
        selectable: false,
        disabledReason:
          'Kendaraan memasuki masa ganti plat/STNK 5 tahunan & cek fisik. Silakan menuju loket UPTD Samsat.',
        uptdAsal: 'UPTD Samsat Kota Kendari',
      },
      {
        id: 'veh-dt-2901-ge',
        nopol: 'DT 2901 GE',
        merk: 'Honda',
        tipe: 'Beat Street eSP',
        jenis: 'Sepeda Motor',
        tahunPembuatan: 2020,
        warna: 'Silver',
        kapasitasMesinCc: 110,
        masaBerlakuPajak: '2026-12-10',
        masaBerlakuStnk: '2028-12-10',
        status: 'blocked_etle',
        statusLabel: 'Terblokir ETLE / Administrasi',
        selectable: false,
        disabledReason:
          'Kendaraan memiliki status blokir ETLE/jual. Silakan selesaikan konfirmasi di loket Samsat.',
        uptdAsal: 'UPTD Samsat Kota Kendari',
      },
    ],
  },

  '7471054809920002': {
    profile: {
      nik: '7471054809920002',
      nikMasked: maskNik('7471054809920002'),
      nama: 'WA ODE SARI RAHMAWATI',
      alamat: 'Jl. Sao-Sao No. 45, Kel. Bende, Kec. Kadia, Kota Kendari',
      // Sengaja dikosongkan untuk menguji FR-04.1: input WA/Email wajib jika belum tersedia
      whatsapp: undefined,
      email: undefined,
    },
    vehicles: [
      {
        id: 'veh-dt-4120-fe',
        nopol: 'DT 4120 FE',
        merk: 'Honda',
        tipe: 'Scoopy Prestige',
        jenis: 'Sepeda Motor',
        tahunPembuatan: 2023,
        warna: 'Hijau Matte',
        kapasitasMesinCc: 110,
        masaBerlakuPajak: '2026-12-30',
        masaBerlakuStnk: '2028-12-30',
        status: 'unpaid',
        statusLabel: 'Belum Bayar / Jatuh Tempo',
        selectable: true,
        uptdAsal: 'UPTD Samsat Kota Kendari',
        tagihan: {
          pokokPkb: 215000,
          opsenPkb: 141900,
          swdkllj: 35000,
          dendaPkb: 0,
          dendaSwdkllj: 0,
          biayaAdmin: 0,
          totalTagihan: 391900,
          masaPajakMulai: '2026-12-30',
          masaPajakAkhir: '2027-12-30',
        },
      },
      {
        id: 'veh-dt-1409-ce',
        nopol: 'DT 1409 CE',
        merk: 'Daihatsu',
        tipe: 'Sigra 1.2 R Deluxe',
        jenis: 'Minibus',
        tahunPembuatan: 2022,
        warna: 'Putih',
        kapasitasMesinCc: 1197,
        masaBerlakuPajak: '2027-06-15',
        masaBerlakuStnk: '2027-06-15',
        status: 'not_yet_due',
        statusLabel: 'Belum Masa Pembayaran',
        selectable: false,
        disabledReason: 'Pembayaran pajak tahunan dibuka mulai 60 hari sebelum jatuh tempo.',
        uptdAsal: 'UPTD Samsat Kota Kendari',
      },
    ],
  },

  '7472021503790003': {
    profile: {
      nik: '7472021503790003',
      nikMasked: maskNik('7472021503790003'),
      nama: 'H. LA ODE ABDUL KARIM',
      alamat: 'Jl. Betoambari No. 12, Kec. Murhum, Kota Baubau',
      whatsapp: '6281140507788',
      email: 'abdulkarim.baubau@gmail.com',
    },
    vehicles: [
      {
        id: 'veh-dt-1002-gg',
        nopol: 'DT 1002 GG',
        merk: 'Toyota',
        tipe: 'Innova Zenix 2.0 G',
        jenis: 'Minibus',
        tahunPembuatan: 2024,
        warna: 'Hitam Metalik',
        kapasitasMesinCc: 1987,
        masaBerlakuPajak: '2027-09-20',
        masaBerlakuStnk: '2029-09-20',
        status: 'paid',
        statusLabel: 'Sudah Lunas',
        selectable: false,
        disabledReason: 'Pajak kendaraan periode berjalan sudah lunas.',
        uptdAsal: 'UPTD Samsat Kota Baubau',
      },
      {
        id: 'veh-dt-5099-gg',
        nopol: 'DT 5099 GG',
        merk: 'Yamaha',
        tipe: 'Aerox 155 Connected',
        jenis: 'Sepeda Motor',
        tahunPembuatan: 2023,
        warna: 'Biru Cyber',
        kapasitasMesinCc: 155,
        masaBerlakuPajak: '2027-07-04',
        masaBerlakuStnk: '2028-07-04',
        status: 'paid',
        statusLabel: 'Sudah Lunas',
        selectable: false,
        disabledReason: 'Pajak kendaraan periode berjalan sudah lunas.',
        uptdAsal: 'UPTD Samsat Kota Baubau',
      },
    ],
  },

  '7401042107950004': {
    profile: {
      nik: '7401042107950004',
      nikMasked: maskNik('7401042107950004'),
      nama: 'BUDI SANTOSO',
      alamat: 'Jl. Pemuda No. 19, Kec. Kolaka, Kab. Kolaka',
      whatsapp: '6282345678901',
    },
    vehicles: [],
  },
};

// Track kendaraan yang sudah dilunasi selama sesi server berjalan agar langsung berubah menjadi 'paid'
const paidVehicleIds = new Set<string>();

export class MockBapendaAdapter implements IBapendaAdapter {
  async getTaxpayerByNik(nik: string): Promise<TaxpayerProfile | null> {
    const entry = MOCK_TAXPAYERS[nik];
    return entry ? { ...entry.profile } : null;
  }

  async getVehiclesByNik(nik: string): Promise<VehicleRecord[]> {
    const entry = MOCK_TAXPAYERS[nik];
    if (!entry) return [];

    return entry.vehicles.map((v) => {
      if (paidVehicleIds.has(v.id)) {
        return {
          ...v,
          status: 'paid',
          statusLabel: 'Sudah Lunas',
          selectable: false,
          disabledReason: 'Pajak kendaraan telah lunas dibayarkan melalui KIOSK SAMSAT.',
          tagihan: undefined,
        };
      }
      return { ...v };
    });
  }

  async flagVehiclePaid(vehicleId: string, _ntpd: string): Promise<{ etbpkpUrl: string }> {
    paidVehicleIds.add(vehicleId);
    return { etbpkpUrl: `/api/public/etbpkp/${vehicleId}` };
  }
}

export function getAllMockTaxpayerSummaries() {
  return Object.values(MOCK_TAXPAYERS).map((d) => ({
    nik: d.profile.nik,
    nikMasked: d.profile.nikMasked,
    nama: d.profile.nama,
    vehicleCount: d.vehicles.length,
    unpaidCount: d.vehicles.filter((v) => v.status === 'unpaid' && !paidVehicleIds.has(v.id)).length,
    hasContact: Boolean(d.profile.whatsapp || d.profile.email),
  }));
}

export const bapendaAdapter: IBapendaAdapter = new MockBapendaAdapter();
