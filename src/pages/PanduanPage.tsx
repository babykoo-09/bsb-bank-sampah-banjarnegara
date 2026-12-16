'use client';

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  Check,
  Copy,
  CreditCard,
  Eye,
  Flame,
  Gamepad2,
  HardHat,
  HelpCircle,
  Home,
  KeyRound,
  Lock,
  Printer,
  Search,
  ShieldCheck,
  ShoppingBag,
  UserPlus,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { PublicFooter, PublicNavbar } from '../components/shared/PublicLayout';
import {
  BSB_COORDS,
  BSB_PAYMENT_CHANNELS,
  HOUSING_MATERIAL_RATES,
} from '../data/bsbInitialData';
import { DEMO_QUICK_ACCOUNTS } from '../lib/localMockStore';
import Link, { useRouter } from '../lib/router';
import { BSB_WORKER_POSITIONS, formatRupiah } from '../lib/validators';

type RoleFilter =
  | 'all'
  | 'publik'
  | 'pembeli'
  | 'perumahan'
  | 'pekerja'
  | 'sekretaris'
  | 'admin';

interface RoleOverviewItem {
  id: Exclude<RoleFilter, 'all'>;
  name: string;
  targetAudience: string;
  registrationMethod: string;
  portalRoute: string;
  portalLabel: string;
  mainCapabilities: string;
  restrictions: string;
}

const ROLE_FILTER_TABS: { key: RoleFilter; label: string }[] = [
  { key: 'all', label: 'Semua Pihak' },
  { key: 'publik', label: 'Masyarakat Umum' },
  { key: 'pembeli', label: 'Pembeli' },
  { key: 'perumahan', label: 'Perumahan / BSU' },
  { key: 'pekerja', label: 'Pekerja BSB' },
  { key: 'sekretaris', label: 'Sekretaris' },
  { key: 'admin', label: 'Admin Utama' },
];

const ROLE_MATRICES: RoleOverviewItem[] = [
  {
    id: 'publik',
    name: 'Masyarakat & Pengunjung Umum',
    targetAudience: 'Warga, pelajar, tamu dinas, calon mitra & calon pembeli',
    registrationMethod: 'Tidak perlu login / daftar akun',
    portalRoute: '/',
    portalLabel: 'Halaman Publik (/)',
    mainCapabilities:
      'Melihat profil BSB, stok katalog Petasol & mesin FASPOL, bermain Mini-Game Pilah Plastik, menjalankan Simulator Pirolisis, membaca daftar tarif setoran plastik, mengajukan & melacak tiket Kunjungan.',
    restrictions:
      'Tidak dapat membuat pesanan langsung atau mencatat setoran tanpa masuk ke portal Pembeli / Perumahan.',
  },
  {
    id: 'pembeli',
    name: 'Pembeli / Kelompok Tani / Mitra',
    targetAudience: 'Petani pengguna traktor, nelayan, bengkel, instansi/LKPP',
    registrationMethod: 'Daftar mandiri di Portal Masuk (/masuk?tab=buyer) atau Login Cepat',
    portalRoute: '/pembeli',
    portalLabel: 'Portal Pembeli (/pembeli)',
    mainCapabilities:
      'Memesan Petasol & unit FASPOL, memilih titik kirim di peta Kab. Banjarnegara, membayar lewat Transfer Bank Jateng/BRI, QRIS BSB, atau COD, mengunggah bukti bayar, serta melacak status pesanan real-time.',
    restrictions:
      'Hanya dapat membatalkan pesanan saat status masih "pesan" (sebelum diproses oleh workshop BSB).',
  },
  {
    id: 'perumahan',
    name: 'Pengurus Perumahan / BSU / RT-RW',
    targetAudience: 'Ketua RT/RW, pengelola Bank Sampah Unit (BSU), koordinator cluster',
    registrationMethod: 'Daftar mandiri di Portal Masuk (/masuk?tab=perumahan) atau Login Cepat',
    portalRoute: '/perumahan',
    portalLabel: 'Portal Perumahan (/perumahan)',
    mainCapabilities:
      'Mengajukan jadwal jemput armada atau antar langsung ke Kasilib untuk fraksi PP, HDPE, PE, PET, dan PVC, memantau timbangan aktual staf BSB, mengecek status pembayaran insentif, serta mencetak laporan Excel/PDF.',
    restrictions:
      'Data setoran tidak dapat dihapus lagi setelah ditimbang/dicatat oleh staf workshop BSB.',
  },
  {
    id: 'pekerja',
    name: 'Pekerja & Operator Workshop BSB',
    targetAudience: 'Operator reaktor FASPOL, tim pemilah plastik, pengemasan & kurir',
    registrationMethod: 'Isi langsung tanpa login di Form Pendataan Pekerja (/form-pekerja-bsb)',
    portalRoute: '/form-pekerja-bsb',
    portalLabel: 'Form Pekerja (/form-pekerja-bsb)',
    mainCapabilities:
      'Mengirim biodata diri, unggah foto profil (kompresi otomatis), memilih posisi kerja, serta menyimpan kontak darurat untuk memperoleh Kode Pekerja (BSB-WRK-...).',
    restrictions:
      'Tidak memiliki akses dashboard admin; status keaktifan menunggu verifikasi oleh Sekretaris atau Admin Utama.',
  },
  {
    id: 'sekretaris',
    name: 'Sekretaris BSB Kasilib',
    targetAudience: 'Pengurus administrasi, keuangan, dan pencatatan resmi BSB',
    registrationMethod: 'Akun staf resmi (tidak ada pendaftaran mandiri publik)',
    portalRoute: '/admin',
    portalLabel: 'Portal Sekretaris (/admin)',
    mainCapabilities:
      'Akses penuh untuk Kunjungan & Penyaluran, Setoran Perumahan, Saldo & Laporan Buku Kas (Excel/PDF), Direktori Akun & Mitra, serta Verifikasi Data Pekerja. Mode Pantau (Read-Only) untuk Pesanan, Pembayaran, & Bahan Baku.',
    restrictions:
      'Menu Kelola Beranda, Produk & Harga, Monitor Alat & IoT, serta tombol Reset Data Demo dikunci (403) khusus untuk Admin Utama.',
  },
  {
    id: 'admin',
    name: 'Admin Utama BSB',
    targetAudience: 'Kepala operasional, koordinator workshop FASPOL & pemilik sistem',
    registrationMethod: 'Akun staf resmi (/masuk?tab=staff)',
    portalRoute: '/admin',
    portalLabel: 'Dashboard Admin (/admin)',
    mainCapabilities:
      'Akses penuh ke seluruh 12 modul operasional: Slide Beranda, Produk & Harga, Bahan Baku & Batch FASPOL, Monitor IoT, Dispatch Pesanan, Verifikasi Setoran Perumahan, Konfirmasi Pembayaran & Pengaturan QRIS/Bank, Kas, Direktori, Pekerja, serta Reset Data Uji Coba.',
    restrictions:
      'Tidak ada pembatasan modul pada sistem.',
  },
];

interface GuideChapterMeta {
  id: string;
  number: string;
  title: string;
  summary: string;
  roles: Exclude<RoleFilter, 'all'>[];
  keywords: string;
}

const CHAPTERS: GuideChapterMeta[] = [
  {
    id: 'bab-01',
    number: '01',
    title: 'Pendaftaran Akun, Login & Uji Coba Demo',
    summary: 'Cara mendaftar akun baru Pembeli/Perumahan, memakai Login Cepat 1-klik, mengatur profil, serta mereset data uji coba.',
    roles: ['publik', 'pembeli', 'perumahan', 'sekretaris', 'admin'],
    keywords: 'daftar register akun login sandi password demo reset profil bank',
  },
  {
    id: 'bab-02',
    number: '02',
    title: 'Masyarakat Umum: Edukasi Pilah Plastik & Kunjungan',
    summary: 'Mengakses halaman beranda, mini-game pemilahan plastik, simulator reaktor FASPOL, glosarium, dan tiket kunjungan studi.',
    roles: ['publik'],
    keywords: 'beranda edukasi game simulasi faspol glosarium kunjungan tiket studi banding',
  },
  {
    id: 'bab-03',
    number: '03',
    title: 'Portal Pembeli: Pesan Petasol, Peta Kirim & Pembayaran',
    summary: 'Langkah memilih produk, menentukan koordinat pengantaran Banjarnegara, pembayaran Transfer/QRIS/COD, dan lacak pengiriman.',
    roles: ['pembeli'],
    keywords: 'pembeli katalog keranjang petasol mesin peta banjarnegara qris cod transfer lacak',
  },
  {
    id: 'bab-04',
    number: '04',
    title: 'Portal Perumahan / BSU: Tarif, Setoran & Insentif',
    summary: 'Panduan memilah PP/HDPE/PE vs PET/PVC, mengajukan penjemputan armada atau antar langsung, hingga pencairan insentif.',
    roles: ['perumahan'],
    keywords: 'perumahan bsu rt rw setor plastik jemput antar tarif timbang insentif laporan',
  },
  {
    id: 'bab-05',
    number: '05',
    title: 'Pendataan Diri Pekerja & Operator Workshop',
    summary: 'Alur pengisian formulir pekerja tanpa login, unggah foto profil, pilihan posisi kerja, dan proses verifikasi staf.',
    roles: ['pekerja', 'sekretaris', 'admin'],
    keywords: 'pekerja karyawan operator foto profil form publik bsb-wrk verifikasi',
  },
  {
    id: 'bab-06',
    number: '06',
    title: 'Panduan Sekretaris: Administrasi, Kas & Mode Pantau',
    summary: 'Batasan hak akses Sekretaris: menu kerja harian penuh, modul pantau read-only, serta modul teknis yang dikunci.',
    roles: ['sekretaris'],
    keywords: 'sekretaris read-only 403 kas laporan kunjungan penyaluran pekerja verifikasi',
  },
  {
    id: 'bab-07',
    number: '07',
    title: 'Panduan Admin Utama: Produksi FASPOL, IoT & Pengaturan',
    summary: 'Operasional penuh bahan baku pirolisis, pemantauan sensor IoT reaktor, konfirmasi pembayaran, slide beranda, dan FAQ teknis.',
    roles: ['admin'],
    keywords: 'admin produksi pirolisis faspol iot suhu sensor qris rekening slide faq masalah',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Mengapa admin dan sekretaris tidak memiliki menu "Daftar Baru" di halaman Masuk?',
    a: 'Untuk menjaga keamanan operasional workshop, buku kas, dan konfigurasi pembayaran BSB, pendaftaran mandiri hanya dibuka bagi peran Pembeli dan Pengurus Perumahan/BSU. Akun staf hanya dikelola secara internal.',
    roles: ['admin', 'sekretaris', 'publik'] as Exclude<RoleFilter, 'all'>[],
  },
  {
    q: 'Mengapa tombol "Batalkan Pesanan" hilang pada Portal Pembeli?',
    a: 'Pembeli hanya diperbolehkan membatalkan pesanan ketika status masih "pesan" (menunggu antrean). Setelah status diubah oleh Admin menjadi "proses" atau "antar", pesanan sudah disiapkan di workshop sehingga pembatalan mandiri dinonaktifkan.',
    roles: ['pembeli', 'admin'] as Exclude<RoleFilter, 'all'>[],
  },
  {
    q: 'Mengapa titik pin di Peta Kirim tidak bisa digeser ke luar Banjarnegara?',
    a: 'Layanan pengiriman armada BSB Kasilib saat ini difokuskan untuk wilayah Kabupaten Banjarnegara, sehingga sistem peta secara otomatis menjaga koordinat berada di dalam batas wilayah Banjarnegara dan menghitung jarak dari Desa Kasilib, Wanadadi.',
    roles: ['pembeli', 'perumahan', 'admin'] as Exclude<RoleFilter, 'all'>[],
  },
  {
    q: 'Apa perbedaan jenis plastik FASPOL dengan Daur Ulang Mekanik pada setoran perumahan?',
    a: 'Plastik jenis PP (kode 5), HDPE (kode 2), dan PE/LDPE (kode 4) berbahan hidrokarbon bersih sehingga diproses di reaktor pirolisis FASPOL menjadi Petasol. Sementara PET (kode 1) dan PVC (kode 3) dilarang masuk reaktor dan dialihkan ke mitra daur ulang mekanik.',
    roles: ['perumahan', 'publik', 'admin', 'sekretaris'] as Exclude<RoleFilter, 'all'>[],
  },
  {
    q: 'Bagaimana jika data uji coba di aplikasi terhapus atau ingin diulang dari awal?',
    a: 'Klik tombol "Reset Data Uji Coba" yang tersedia di halaman Portal Masuk (/masuk) atau di bilah atas Dashboard Admin Utama. Seluruh katalog, pesanan, setoran, buku kas, dan akun uji coba akan kembali ke kondisi awal.',
    roles: ['all', 'admin', 'pembeli', 'perumahan'] as string[],
  },
];

export default function PanduanPage() {
  const router = useRouter();
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesFilter = (
    itemRoles: Exclude<RoleFilter, 'all'>[],
    searchableText: string,
  ): boolean => {
    const roleMatch = roleFilter === 'all' || itemRoles.includes(roleFilter);
    if (!roleMatch) return false;
    if (!normalizedQuery) return true;
    return searchableText.toLowerCase().includes(normalizedQuery);
  };

  const visibleChapters = useMemo(
    () =>
      CHAPTERS.filter((ch) =>
        matchesFilter(ch.roles, `${ch.number} ${ch.title} ${ch.summary} ${ch.keywords}`),
      ),
    [roleFilter, normalizedQuery],
  );

  const visibleRoleCards = useMemo(
    () =>
      ROLE_MATRICES.filter((r) => {
        const roleMatch = roleFilter === 'all' || r.id === roleFilter;
        if (!roleMatch) return false;
        if (!normalizedQuery) return true;
        return `${r.name} ${r.targetAudience} ${r.registrationMethod} ${r.mainCapabilities} ${r.restrictions}`
          .toLowerCase()
          .includes(normalizedQuery);
      }),
    [roleFilter, normalizedQuery],
  );

  const visibleFaqs = useMemo(
    () =>
      FAQ_ITEMS.filter((faq) => {
        const roleMatch =
          roleFilter === 'all' ||
          faq.roles.includes('all') ||
          faq.roles.includes(roleFilter);
        if (!roleMatch) return false;
        if (!normalizedQuery) return true;
        return `${faq.q} ${faq.a}`.toLowerCase().includes(normalizedQuery);
      }),
    [roleFilter, normalizedQuery],
  );

  const isChapterVisible = (id: string) =>
    visibleChapters.some((ch) => ch.id === id);

  const scrollToChapter = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyCredential = async (uid: string, email: string, password: string) => {
    const text = `Email: ${email}\nPassword: ${password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(uid);
      window.setTimeout(() => setCopiedId((prev) => (prev === uid ? null : prev)), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[var(--bg)] text-[var(--text-primary)]">
      <div className="print-hidden">
        <PublicNavbar activeNav="panduan" />
      </div>

      <main className="flex-1">
        {/* Hero / Header Section */}
        <section className="py-10 md:py-14 border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 print-hidden">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 font-ui font-semibold text-xs uppercase tracking-[0.04em] raw-link"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Beranda BSB</span>
              </Link>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 cprep-btn-secondary text-xs cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak / PDF Panduan</span>
                </button>
                <Link
                  href="/masuk"
                  className="inline-flex items-center gap-1.5 px-4 py-2 cprep-btn-primary text-xs whitespace-nowrap"
                >
                  <span>Buka Portal Masuk</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
              <div className="lg:col-span-8 space-y-3">
                <p className="font-ui text-xs uppercase tracking-[0.08em] font-semibold text-[var(--accent-text)]">
                  Dokumentasi Resmi Pengguna · Bank Sampah Banjarnegara (BSB Kasilib)
                </p>
                <h1 className="font-display text-3xl sm:text-5xl text-[var(--text-primary)] leading-[1.06] uppercase text-balance">
                  Buku Panduan Lengkap Operasional &amp; Portal
                </h1>
                <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed max-w-3xl">
                  Panduan langkah demi langkah untuk seluruh pihak yang terlibat di ekosistem BSB
                  Banjarnegara—mulai dari masyarakat umum, pembeli Petasol &amp; mesin FASPOL,
                  pengurus perumahan/BSU, pekerja workshop, Sekretaris, hingga Admin Utama.
                </p>
              </div>

              <div className="lg:col-span-4 cprep-surface-strong p-4 space-y-1.5 text-xs">
                <p className="font-ui font-bold uppercase tracking-wider text-[var(--accent-text)]">
                  Lokasi Pusat Operasional
                </p>
                <p className="font-semibold text-[var(--text-primary)]">
                  {BSB_COORDS.label}
                </p>
                <p className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                  Koordinat: {BSB_COORDS.lat}, {BSB_COORDS.lng} · Senin–Sabtu 08.00–16.00 WIB
                </p>
              </div>
            </div>

            {/* Interactive Search & Role Filter Bar */}
            <div className="pt-2 space-y-3 print-hidden">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                <div className="md:col-span-5 relative">
                  <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari panduan: daftar akun, QRIS, tarif PP, sekretaris..."
                    aria-label="Cari materi di buku panduan"
                    className="w-full pl-10 pr-9 py-2.5 text-sm ds-input"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Hapus pencarian"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="md:col-span-7 flex flex-wrap items-center gap-1.5">
                  {ROLE_FILTER_TABS.map((tab) => {
                    const active = roleFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setRoleFilter(tab.key)}
                        className={`px-3 py-2 text-xs font-ui font-semibold uppercase tracking-wide rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)]'
                            : 'bg-[var(--bg)] text-[var(--text-primary)] border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent-text)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content Grid: Sticky Chapter TOC + Manual Body */}
        <section className="py-10 md:py-12">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Sidebar: Daftar Isi */}
            <aside className="lg:col-span-3 lg:sticky lg:top-20 space-y-4 print-hidden">
              <div className="cprep-card p-4 space-y-3">
                <div className="flex items-center gap-2 pb-2.5 border-b border-[var(--border)]">
                  <BookOpen className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
                  <h2 className="font-display text-sm uppercase tracking-wider text-[var(--text-primary)]">
                    Daftar Isi Panduan
                  </h2>
                </div>

                <nav aria-label="Daftar bab buku panduan" className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => scrollToChapter('matriks-peran')}
                    className="text-left px-2.5 py-2 rounded-md text-xs font-ui font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-strong)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                  >
                    Matriks Role &amp; Akses Pengguna
                  </button>

                  {visibleChapters.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => scrollToChapter(ch.id)}
                      className="text-left px-2.5 py-2 rounded-md text-xs text-[var(--text-muted)] hover:bg-[var(--surface-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer flex items-start gap-2"
                    >
                      <span className="font-mono font-bold text-[var(--accent-text)] shrink-0 tabular-nums">
                        {ch.number}.
                      </span>
                      <span className="leading-snug">{ch.title}</span>
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => scrollToChapter('faq-panduan')}
                    className="text-left px-2.5 py-2 rounded-md text-xs font-ui font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-strong)] hover:text-[var(--accent-text)] transition-colors cursor-pointer border-t border-[var(--border)] mt-1 pt-2.5"
                  >
                    Tanya Jawab &amp; Kendala (FAQ)
                  </button>
                </nav>
              </div>

              {/* Shortcut Pintasan Portal */}
              <div className="cprep-surface-strong p-4 space-y-2.5 text-xs">
                <p className="font-ui font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  Pintasan Halaman Cepat
                </p>
                <div className="flex flex-col gap-2">
                  <Link href="/masuk" className="raw-link font-semibold">
                    Portal Masuk &amp; Daftar Akun →
                  </Link>
                  <Link href="/edukasi" className="raw-link font-semibold">
                    Edukasi, Game &amp; Simulator →
                  </Link>
                  <Link href="/setor-plastik" className="raw-link font-semibold">
                    Tarif Resmi Setor Plastik →
                  </Link>
                  <Link href="/kunjungan" className="raw-link font-semibold">
                    Booking &amp; Cek Tiket Kunjungan →
                  </Link>
                  <Link href="/form-pekerja-bsb" className="raw-link font-semibold">
                    Form Pendataan Diri Pekerja →
                  </Link>
                </div>
              </div>
            </aside>

            {/* Right Main Reading Canvas */}
            <div className="lg:col-span-9 space-y-10 min-w-0">
              {/* Empty Search State */}
              {visibleRoleCards.length === 0 &&
                visibleChapters.length === 0 &&
                visibleFaqs.length === 0 && (
                  <div className="cprep-card p-8 text-center space-y-3">
                    <p className="font-display text-lg uppercase text-[var(--text-primary)]">
                      Materi Panduan Tidak Ditemukan
                    </p>
                    <p className="text-sm text-[var(--text-muted)]">
                      Tidak ada bab yang cocok dengan kata kunci &ldquo;{searchQuery}&rdquo; pada
                      filter role saat ini.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setRoleFilter('all');
                      }}
                      className="px-4 py-2 cprep-btn-primary text-xs cursor-pointer"
                    >
                      Tampilkan Semua Panduan
                    </button>
                  </div>
                )}

              {/* Ringkasan Matriks Role & Pihak Pengguna */}
              {visibleRoleCards.length > 0 && (
                <section id="matriks-peran" className="space-y-4 scroll-mt-24">
                  <div className="border-b border-[var(--border)] pb-3">
                    <p className="font-ui text-xs uppercase tracking-[0.06em] font-semibold text-[var(--accent-text)]">
                      Ikhtisar Ekosistem Pengguna
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl uppercase text-[var(--text-primary)] mt-1">
                      Pembagian Role, Hak Akses &amp; Cara Bergabung
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {visibleRoleCards.map((role) => (
                      <article
                        key={role.id}
                        className="cprep-card p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="font-display text-base sm:text-lg uppercase text-[var(--text-primary)]">
                                {role.name}
                              </h3>
                              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                                {role.targetAudience}
                              </p>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-[var(--border)] space-y-2 text-xs leading-relaxed">
                            <p>
                              <strong className="text-[var(--text-primary)]">
                                Cara Akses / Daftar:
                              </strong>{' '}
                              <span className="text-[var(--text-muted)]">
                                {role.registrationMethod}
                              </span>
                            </p>
                            <p>
                              <strong className="text-[var(--text-primary)]">
                                Fitur Utama:
                              </strong>{' '}
                              <span className="text-[var(--text-muted)]">
                                {role.mainCapabilities}
                              </span>
                            </p>
                            <p>
                              <strong className="text-[var(--warn-text)]">Batasan:</strong>{' '}
                              <span className="text-[var(--text-muted)]">
                                {role.restrictions}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-[11px] text-[var(--text-muted)]">
                            {role.portalLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() => router.push(role.portalRoute)}
                            className="font-ui font-semibold text-[var(--accent-text)] hover:underline cursor-pointer whitespace-nowrap"
                          >
                            Buka Halaman →
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* BAB 01: Pendaftaran & Akun Demo */}
              {isChapterVisible('bab-01') && (
                <section id="bab-01" className="cprep-card p-5 sm:p-7 space-y-6 scroll-mt-24">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
                    <div>
                      <p className="font-ui text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                        Bab 01 · Akun, Pendaftaran &amp; Uji Coba
                      </p>
                      <h2 className="font-display text-xl sm:text-2xl uppercase text-[var(--text-primary)] mt-1">
                        Cara Pendaftaran Akun, Login &amp; Kredensial Uji Coba
                      </h2>
                    </div>
                    <Link
                      href="/masuk"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 cprep-btn-primary text-xs whitespace-nowrap"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Ke Halaman Masuk</span>
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <h3 className="font-display text-base uppercase text-[var(--text-primary)] flex items-center gap-2">
                        <UserPlus className="w-4 h-4 text-[var(--accent-text)]" />
                        <span>A. Langkah Mendaftar Akun Baru</span>
                      </h3>
                      <ol className="space-y-2 text-xs sm:text-sm text-[var(--text-muted)] list-decimal pl-5 leading-relaxed">
                        <li>
                          Klik tombol <strong className="text-[var(--text-primary)]">Portal Masuk →</strong> di bilah navigasi atas atau buka halaman <code className="font-mono text-xs">/masuk</code>.
                        </li>
                        <li>
                          Pilih peran pada tab di atas formulir:{' '}
                          <strong className="text-[var(--text-primary)]">Pembeli</strong> (untuk pesanan Petasol/mesin) atau{' '}
                          <strong className="text-[var(--text-primary)]">Perumahan</strong> (untuk BSU/RT-RW penyetor plastik).
                        </li>
                        <li>
                          Klik tombol <strong className="text-[var(--text-primary)]">Daftar Baru</strong> di pojok kanan kartu formulir.
                        </li>
                        <li>
                          Isi <strong className="text-[var(--text-primary)]">Nama Lengkap / Nama Unit</strong>, Nomor WhatsApp, Alamat Banjarnegara, Email, dan Password (minimal 6 karakter).
                        </li>
                        <li>
                          Tekan <strong className="text-[var(--text-primary)]">Buat &amp; Masuk Akun Uji Coba</strong>. Sistem langsung mengarahkan Anda ke dashboard sesuai role yang dipilih.
                        </li>
                      </ol>
                      <p className="p-3 ds-status-info text-xs leading-relaxed">
                        Catatan: Tab <strong>Admin &amp; Staf</strong> tidak memiliki tombol Daftar Baru demi keamanan data kas dan operasional workshop.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <h3 className="font-display text-base uppercase text-[var(--text-primary)] flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-[var(--accent-text)]" />
                        <span>B. Profil, Sandi &amp; Reset Data</span>
                      </h3>
                      <ul className="space-y-2 text-xs sm:text-sm text-[var(--text-muted)] list-disc pl-5 leading-relaxed">
                        <li>
                          <strong className="text-[var(--text-primary)]">Perbarui Profil &amp; Bank:</strong> Masuk ke menu{' '}
                          <strong className="text-[var(--text-primary)]">Profil</strong> di dashboard Anda untuk memperbarui nama PIC, nomor WhatsApp, alamat, titik peta, serta nomor rekening penerima insentif.
                        </li>
                        <li>
                          <strong className="text-[var(--text-primary)]">Ganti Kata Sandi:</strong> Tersedia di bagian bawah panel Profil dengan memasukkan sandi lama dan sandi baru (minimal 6 karakter).
                        </li>
                        <li>
                          <strong className="text-[var(--text-primary)]">Login Cepat 1-Klik:</strong> Di kolom kanan halaman <code className="font-mono text-xs">/masuk</code>, klik tombol <strong className="text-[var(--text-primary)]">Masuk</strong> pada kartu peran mana saja untuk langsung mencoba fitur tanpa mengetik password.
                        </li>
                        <li>
                          <strong className="text-[var(--text-primary)]">Reset Data Demo:</strong> Gunakan tombol <strong className="text-[var(--text-primary)]">Reset Data Uji Coba</strong> apabila ingin mengembalikan seluruh transaksi, stok, dan password awal ke setelan bawaan.
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Tabel Akun Demo Resmi */}
                  <div className="space-y-3 pt-2">
                    <h3 className="font-display text-base uppercase text-[var(--text-primary)]">
                      C. Daftar Akun Uji Coba Resmi (Tiap Role)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {DEMO_QUICK_ACCOUNTS.map((acc) => {
                        const isCopied = copiedId === acc.uid;
                        return (
                          <div
                            key={acc.uid}
                            className="p-4 cprep-surface-strong flex flex-col justify-between gap-2.5"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-bold text-[var(--text-primary)]">
                                  {acc.label}
                                </p>
                                <span className="font-mono text-[11px] uppercase font-semibold text-[var(--accent-text)]">
                                  {acc.role}
                                </span>
                              </div>
                              <p className="text-xs text-[var(--text-muted)] mt-1 leading-snug">
                                {acc.description}
                              </p>
                            </div>

                            <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs">
                              <div className="font-mono text-[11px] text-[var(--text-primary)] tabular-nums min-w-0 truncate">
                                {acc.email} · {acc.passwordHint}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyCredential(
                                    acc.uid,
                                    acc.email,
                                    acc.passwordHint,
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 cprep-btn-secondary text-[11px] shrink-0 cursor-pointer"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-3 h-3 text-[var(--ok-text)]" />
                                    <span>Tersalin</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Salin</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              )}

              {/* BAB 02: Masyarakat Umum, Edukasi & Kunjungan */}
              {isChapterVisible('bab-02') && (
                <section id="bab-02" className="cprep-card p-5 sm:p-7 space-y-5 scroll-mt-24">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
                    <div>
                      <p className="font-ui text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                        Bab 02 · Pengunjung &amp; Masyarakat Umum
                      </p>
                      <h2 className="font-display text-xl sm:text-2xl uppercase text-[var(--text-primary)] mt-1">
                        Panduan Beranda, Edukasi Pilah Plastik &amp; Booking Kunjungan
                      </h2>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href="/edukasi"
                        className="inline-flex items-center gap-1.5 px-3 py-2 cprep-btn-secondary text-xs whitespace-nowrap"
                      >
                        <Gamepad2 className="w-3.5 h-3.5" />
                        <span>Edukasi</span>
                      </Link>
                      <Link
                        href="/kunjungan"
                        className="inline-flex items-center gap-1.5 px-3 py-2 cprep-btn-secondary text-xs whitespace-nowrap"
                      >
                        <CalendarCheck2 className="w-3.5 h-3.5" />
                        <span>Kunjungan</span>
                      </Link>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                    <div className="space-y-2.5">
                      <h3 className="font-display text-base uppercase text-[var(--text-primary)]">
                        1. Modul Edukasi, Mini-Game &amp; Simulator FASPOL
                      </h3>
                      <p>
                        Buka menu <strong className="text-[var(--text-primary)]">Edukasi &amp; Game</strong> di navbar atas untuk mencoba empat sub-modul belajar mandiri:
                      </p>
                      <ul className="list-disc pl-5 space-y-1.5">
                        <li>
                          <strong className="text-[var(--text-primary)]">Mini-Game Pilah Plastik:</strong> Memisahkan sampah plastik kategori bahan baku FASPOL (PP, HDPE, LDPE) dari Non-FASPOL (PET, PVC, organik).
                        </li>
                        <li>
                          <strong className="text-[var(--text-primary)]">Ensiklopedia Polimer:</strong> Pengenalan kode segitiga plastik 1–6 serta contoh benda rumah tangga sehari-hari.
                        </li>
                        <li>
                          <strong className="text-[var(--text-primary)]">Simulator Pirolisis FASPOL:</strong> Simulasi interaktif 4 tahap proses pemanasan suhu <span className="font-mono tabular-nums">420–480°C</span> menjadi bahan bakar Petasol setara solar (Cetane Number 54).
                        </li>
                        <li>
                          <strong className="text-[var(--text-primary)]">Glosarium Istilah:</strong> Penjelasan istilah teknis (Pirolisis, Kondensor, Destilasi, Cetane Number) dalam bahasa sederhana.
                        </li>
                      </ul>
                    </div>

                    <div className="space-y-2.5">
                      <h3 className="font-display text-base uppercase text-[var(--text-primary)]">
                        2. Cara Mengajukan &amp; Melacak Kunjungan Studi
                      </h3>
                      <p>
                        Sekolah, kampus, kelompok tani, dan instansi dinas dapat berkunjung ke Workshop BSB Kasilib tanpa akun login melalui menu{' '}
                        <strong className="text-[var(--text-primary)]">Kunjungan</strong>:
                      </p>
                      <ol className="list-decimal pl-5 space-y-1.5">
                        <li>Isi nama instansi, nama penanggung jawab, nomor WhatsApp, jumlah peserta, tanggal kunjungan, dan topik tujuan.</li>
                        <li>Setelah dikirim, catat kode tiket resmi Anda (format <span className="font-mono text-xs text-[var(--text-primary)]">BSB-VST-...</span>).</li>
                        <li>Gunakan kolom <strong className="text-[var(--text-primary)]">Cek Status Tiket</strong> di halaman yang sama kapan saja untuk memastikan pengajuan sudah berstatus <em>Menunggu</em>, <em>Disetujui</em>, atau <em>Selesai</em>.</li>
                      </ol>
                    </div>
                  </div>
                </section>
              )}

              {/* BAB 03: Pembeli */}
              {isChapterVisible('bab-03') && (
                <section id="bab-03" className="cprep-card p-5 sm:p-7 space-y-5 scroll-mt-24">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
                    <div>
                      <p className="font-ui text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                        Bab 03 · Role Pembeli (/pembeli)
                      </p>
                      <h2 className="font-display text-xl sm:text-2xl uppercase text-[var(--text-primary)] mt-1">
                        Pemesanan Petasol &amp; Mesin FASPOL, Peta Kirim &amp; Pembayaran
                      </h2>
                    </div>
                    <Link
                      href="/masuk?tab=buyer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 cprep-btn-primary text-xs whitespace-nowrap"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Portal Pembeli</span>
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
                    <div className="p-4 cprep-surface-strong space-y-2">
                      <p className="font-ui text-xs font-bold uppercase text-[var(--accent-text)]">
                        Tahap 1 · Pilih Produk &amp; Keranjang
                      </p>
                      <p className="text-[var(--text-muted)] leading-relaxed">
                        Pada tab <strong className="text-[var(--text-primary)]">Katalog Produk</strong>, cek harga dan ketersediaan stok langsung (Petasol jerigen 20L, mesin pirolisis FASPOL, kerajinan turunan). Klik tombol <strong className="text-[var(--text-primary)]">Tambah ke Keranjang</strong>, lalu atur jumlah unit pada tab <strong className="text-[var(--text-primary)]">Keranjang</strong>.
                      </p>
                    </div>

                    <div className="p-4 cprep-surface-strong space-y-2">
                      <p className="font-ui text-xs font-bold uppercase text-[var(--accent-text)]">
                        Tahap 2 · Titik Kirim Banjarnegara
                      </p>
                      <p className="text-[var(--text-muted)] leading-relaxed">
                        Isi alamat lengkap penerima dan klik titik lokasi di peta interaktif atau pilih preset Kecamatan (Wanadadi, Banjarmangu, Mandiraja, Klampok, Rakit). Jarak pengantaran dari Workshop Kasilib otomatis dihitung dalam kilometer (<span className="font-mono tabular-nums">km</span>).
                      </p>
                    </div>

                    <div className="p-4 cprep-surface-strong space-y-2">
                      <p className="font-ui text-xs font-bold uppercase text-[var(--accent-text)]">
                        Tahap 3 · Bayar &amp; Lacak Pengiriman
                      </p>
                      <p className="text-[var(--text-muted)] leading-relaxed">
                        Pilih metode pembayaran lalu kirim pesanan. Pantau perkembangan pada tab <strong className="text-[var(--text-primary)]">Pesanan</strong> (<span className="font-mono">pesan → proses → antar → selesai</span>) dan tab <strong className="text-[var(--text-primary)]">Pembayaran</strong> untuk melihat status verifikasi bendahara BSB.
                      </p>
                    </div>
                  </div>

                  {/* Kanal Pembayaran Resmi */}
                  <div className="p-4 border border-[var(--border)] rounded-lg space-y-2.5 text-xs">
                    <div className="flex items-center gap-2 font-ui font-bold uppercase tracking-wider text-[var(--text-primary)]">
                      <CreditCard className="w-4 h-4 text-[var(--accent-text)]" />
                      <span>Metode Pembayaran yang Didukung di Sistem</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[var(--text-muted)]">
                      <div>
                        <p className="font-semibold text-[var(--text-primary)]">1. Transfer Bank</p>
                        <p className="mt-0.5 tabular-nums">
                          {BSB_PAYMENT_CHANNELS.bankName} · No. Rek{' '}
                          <span className="font-mono text-[var(--text-primary)]">
                            {BSB_PAYMENT_CHANNELS.accountNumber}
                          </span>
                          <br />
                          Alternatif: {BSB_PAYMENT_CHANNELS.secondaryBank}
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-[var(--text-primary)]">2. QRIS BSB</p>
                        <p className="mt-0.5">
                          Merchant: <span className="font-mono">{BSB_PAYMENT_CHANNELS.qrisMerchantName}</span> (NMID {BSB_PAYMENT_CHANNELS.qrisNmid}). Unduh kode QR atau pindai langsung lalu masukkan nomor referensi transaksi.
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-[var(--text-primary)]">3. Bayar di Tempat (COD)</p>
                        <p className="mt-0.5">{BSB_PAYMENT_CHANNELS.codNote}</p>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* BAB 04: Pengurus Perumahan / BSU */}
              {isChapterVisible('bab-04') && (
                <section id="bab-04" className="cprep-card p-5 sm:p-7 space-y-5 scroll-mt-24">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
                    <div>
                      <p className="font-ui text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                        Bab 04 · Role Perumahan / BSU (/perumahan)
                      </p>
                      <h2 className="font-display text-xl sm:text-2xl uppercase text-[var(--text-primary)] mt-1">
                        Panduan Pemilahan Warga, Setoran Plastik &amp; Insentif Unit
                      </h2>
                    </div>
                    <Link
                      href="/masuk?tab=perumahan"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 cprep-btn-primary text-xs whitespace-nowrap"
                    >
                      <Home className="w-3.5 h-3.5" />
                      <span>Portal Perumahan</span>
                    </Link>
                  </div>

                  {/* Tabel Tarif Resmi */}
                  <div className="overflow-x-auto border border-[var(--border)] rounded-lg">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="ds-table-head text-[11px]">
                        <tr>
                          <th className="px-4 py-3">Kode Fraksi</th>
                          <th className="px-4 py-3">Jenis Plastik</th>
                          <th className="px-4 py-3">Jalur Pengolahan</th>
                          <th className="px-4 py-3 text-right">Tarif Acuan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {Object.entries(HOUSING_MATERIAL_RATES).map(([code, item]) => (
                          <tr key={code} className="hover:bg-[var(--surface-strong)]/50">
                            <td className="px-4 py-3 font-mono font-bold text-[var(--text-primary)]">
                              {code}
                            </td>
                            <td className="px-4 py-3 text-[var(--text-primary)]">{item.label}</td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-block px-2 py-0.5 text-[11px] font-ui uppercase ${
                                  item.faspolCompatible ? 'ds-status-ok' : 'ds-status-warn'
                                }`}
                              >
                                {item.faspolCompatible
                                  ? 'Reaktor FASPOL (Petasol)'
                                  : 'Daur Ulang Mekanik (Non-FASPOL)'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[var(--accent-text)]">
                              {formatRupiah(item.ratePerKg)}/kg
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                    <div className="space-y-2">
                      <h3 className="font-display text-base uppercase text-[var(--text-primary)]">
                        Alur Pengajuan Setor / Jemput Armada
                      </h3>
                      <ol className="list-decimal pl-5 space-y-1.5">
                        <li>Pastikan plastik sudah bersih, kering (kadar air &lt; 5%), dan terpisah menurut tabel fraksi di atas.</li>
                        <li>Buka tab <strong className="text-[var(--text-primary)]">Ajukan Setor / Jemput</strong>, pilih jenis plastik, masukkan estimasi berat (<span className="font-mono">kg</span>), serta tanggal rencana.</li>
                        <li>Pilih metode <strong className="text-[var(--text-primary)]">Jemput Armada BSB</strong> (tandai posko BSU/RT-RW pada peta Banjarnegara) atau <strong className="text-[var(--text-primary)]">Antar ke Workshop Kasilib</strong>.</li>
                      </ol>
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-display text-base uppercase text-[var(--text-primary)]">
                        Verifikasi Timbangan, Pembayaran &amp; Laporan
                      </h3>
                      <ul className="list-disc pl-5 space-y-1.5">
                        <li>Status pengajuan bergerak otomatis: <span className="font-mono">diajukan → dijemput_diterima → tertimbang_tercatat</span>.</li>
                        <li>Nilai insentif final dihitung dari <strong>berat timbangan aktual</strong> oleh staf BSB dan muncul di tab <strong className="text-[var(--text-primary)]">Pembayaran</strong>.</li>
                        <li>Pengurus dapat mengunduh rekap setoran dan nilai rupiah per periode melalui tab <strong className="text-[var(--text-primary)]">Laporan &amp; Cetak</strong> (format Excel/PDF).</li>
                      </ul>
                    </div>
                  </div>
                </section>
              )}

              {/* BAB 05: Pekerja & Operator Workshop */}
              {isChapterVisible('bab-05') && (
                <section id="bab-05" className="cprep-card p-5 sm:p-7 space-y-5 scroll-mt-24">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
                    <div>
                      <p className="font-ui text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                        Bab 05 · Pekerja &amp; Operator Workshop (/form-pekerja-bsb)
                      </p>
                      <h2 className="font-display text-xl sm:text-2xl uppercase text-[var(--text-primary)] mt-1">
                        Panduan Pengisian Data Diri Pekerja Tanpa Login
                      </h2>
                    </div>
                    <Link
                      href="/form-pekerja-bsb"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 cprep-btn-secondary text-xs whitespace-nowrap"
                    >
                      <HardHat className="w-3.5 h-3.5" />
                      <span>Buka Form Pekerja</span>
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                    <div className="space-y-2">
                      <h3 className="font-display text-base uppercase text-[var(--text-primary)]">
                        Cara Mengisi Formulir Mandiri
                      </h3>
                      <ol className="list-decimal pl-5 space-y-1.5">
                        <li>Tautan <code className="font-mono text-xs">/form-pekerja-bsb</code> dapat dibagikan langsung lewat WhatsApp kepada pekerja/relawan baru tanpa perlu membuat akun login.</li>
                        <li>Unggah foto profil (otomatis dikompresi oleh browser agar ringan disimpan), isi nama lengkap, nomor HP aktif, dan alamat domisili Banjarnegara.</li>
                        <li>Pilih posisi tugas atau tuliskan bagian khusus apabila memilih <em>Staf Umum / Lainnya</em>, lalu isi nama &amp; nomor telepon kontak darurat keluarga.</li>
                        <li>Setelah dikirim, pekerja langsung menerima <strong className="text-[var(--text-primary)]">Kode Pekerja</strong> (format <span className="font-mono">BSB-WRK-...</span>) dan menunggu verifikasi Sekretaris/Admin.</li>
                      </ol>
                    </div>

                    <div className="p-4 cprep-surface-strong space-y-2">
                      <p className="font-ui text-xs font-bold uppercase text-[var(--text-primary)]">
                        Daftar Pilihan Posisi Resmi BSB Kasilib
                      </p>
                      <ul className="space-y-1 text-xs">
                        {BSB_WORKER_POSITIONS.map((pos) => (
                          <li key={pos} className="flex items-center gap-2">
                            <span className="font-mono text-[var(--accent-text)]">·</span>
                            <span>{pos}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </section>
              )}

              {/* BAB 06: Sekretaris BSB */}
              {isChapterVisible('bab-06') && (
                <section id="bab-06" className="cprep-card p-5 sm:p-7 space-y-5 scroll-mt-24">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
                    <div>
                      <p className="font-ui text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                        Bab 06 · Role Sekretaris BSB (/admin)
                      </p>
                      <h2 className="font-display text-xl sm:text-2xl uppercase text-[var(--text-primary)] mt-1">
                        Panduan Kerja Harian Sekretaris, Mode Pantau &amp; Batasan Akses
                      </h2>
                    </div>
                    <Link
                      href="/masuk?tab=staff"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 cprep-btn-secondary text-xs whitespace-nowrap"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Masuk Staf</span>
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
                    <div className="p-4 cprep-surface-strong space-y-2">
                      <p className="font-ui font-bold uppercase text-[var(--ok-text)] flex items-center gap-1.5">
                        <Check className="w-4 h-4" />
                        <span>Menu Akses Penuh (Edit &amp; Verifikasi)</span>
                      </p>
                      <ul className="space-y-1.5 text-[var(--text-muted)] list-disc pl-4">
                        <li><strong className="text-[var(--text-primary)]">Ringkasan:</strong> Pantau KPI antrean hari ini.</li>
                        <li><strong className="text-[var(--text-primary)]">Kunjungan &amp; Salur:</strong> Setujui/tolak jadwal kunjungan &amp; catat penyaluran Petasol.</li>
                        <li><strong className="text-[var(--text-primary)]">Setoran Perumahan:</strong> Ubah status jemput &amp; catat berat timbangan aktual.</li>
                        <li><strong className="text-[var(--text-primary)]">Saldo &amp; Laporan:</strong> Catat buku kas pemasukan/pengeluaran serta ekspor Excel/PDF.</li>
                        <li><strong className="text-[var(--text-primary)]">Akun &amp; Mitra:</strong> Lihat direktori poktan, BSU, dan mitra replikasi.</li>
                        <li><strong className="text-[var(--text-primary)]">Data Pekerja:</strong> Tambah, ubah, dan verifikasi pendaftar form pekerja baru.</li>
                      </ul>
                    </div>

                    <div className="p-4 cprep-surface-strong space-y-2">
                      <p className="font-ui font-bold uppercase text-[var(--warn-text)] flex items-center gap-1.5">
                        <Eye className="w-4 h-4" />
                        <span>Mode Pantau (Read-Only)</span>
                      </p>
                      <p className="text-[var(--text-muted)]">
                        Sekretaris dapat meninjau data secara real-time tanpa risiko perubahan data sensitif pada tiga modul berikut:
                      </p>
                      <ul className="space-y-1.5 text-[var(--text-muted)] list-disc pl-4">
                        <li><strong className="text-[var(--text-primary)]">Pesanan &amp; Peta Kirim</strong></li>
                        <li><strong className="text-[var(--text-primary)]">Pembayaran Masuk / Insentif</strong></li>
                        <li><strong className="text-[var(--text-primary)]">Bahan Baku &amp; Batch FASPOL</strong></li>
                      </ul>
                    </div>

                    <div className="p-4 cprep-surface-strong space-y-2">
                      <p className="font-ui font-bold uppercase text-[var(--err-text)] flex items-center gap-1.5">
                        <Lock className="w-4 h-4" />
                        <span>Modul Terkunci (403 Khusus Admin)</span>
                      </p>
                      <p className="text-[var(--text-muted)]">
                        Jika Sekretaris membuka URL tab di bawah ini secara langsung, sistem otomatis menampilkan peringatan 403 Terkunci:
                      </p>
                      <ul className="space-y-1.5 text-[var(--text-muted)] list-disc pl-4">
                        <li><strong className="text-[var(--text-primary)]">Kelola Beranda (Slide Hero)</strong></li>
                        <li><strong className="text-[var(--text-primary)]">Produk &amp; Harga Katalog</strong></li>
                        <li><strong className="text-[var(--text-primary)]">Monitor Alat &amp; IoT Reaktor</strong></li>
                        <li>Hapus permanen data pekerja &amp; Reset Data Demo.</li>
                      </ul>
                    </div>
                  </div>
                </section>
              )}

              {/* BAB 07: Admin Utama & Operasional FASPOL */}
              {isChapterVisible('bab-07') && (
                <section id="bab-07" className="cprep-card p-5 sm:p-7 space-y-5 scroll-mt-24">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
                    <div>
                      <p className="font-ui text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                        Bab 07 · Role Admin Utama (/admin)
                      </p>
                      <h2 className="font-display text-xl sm:text-2xl uppercase text-[var(--text-primary)] mt-1">
                        Operasional Reaktor FASPOL, Monitor IoT, Dispatch &amp; Pengaturan
                      </h2>
                    </div>
                    <Link
                      href="/masuk?tab=staff"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 cprep-btn-primary text-xs whitespace-nowrap"
                    >
                      <Flame className="w-3.5 h-3.5" />
                      <span>Dashboard Admin</span>
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                    <div className="space-y-2.5">
                      <h3 className="font-display text-base uppercase text-[var(--text-primary)]">
                        1. Alur Bahan Baku → Produksi FASPOL → Stok Katalog
                      </h3>
                      <ol className="list-decimal pl-5 space-y-1.5">
                        <li><strong className="text-[var(--text-primary)]">Bahan Baku Masuk:</strong> Catat penerimaan plastik PP, HDPE, atau PE (sumber BSU/masyarakat) beserta kadar air di menu <em>Bahan Baku &amp; FASPOL</em>.</li>
                        <li><strong className="text-[var(--text-primary)]">Batch Pirolisis FASPOL:</strong> Jalankan batch produksi dengan mencatat berat input (<span className="font-mono">kg</span>), suhu reaktor (<span className="font-mono">420–480°C</span>), dan output Petasol (<span className="font-mono">liter</span>).</li>
                        <li><strong className="text-[var(--text-primary)]">Cek Alat &amp; Monitor IoT:</strong> Pantau suhu ruang bakar, tekanan, serta status kondensor di tab <em>Monitor Alat &amp; IoT</em> (mendukung polling telemetry &amp; koneksi sensor perangkat).</li>
                        <li><strong className="text-[var(--text-primary)]">Produk &amp; Harga:</strong> Perbarui stok jual Petasol, mesin FASPOL, maupun paket produk turunan di tab <em>Produk &amp; Harga</em>.</li>
                      </ol>
                    </div>

                    <div className="space-y-2.5">
                      <h3 className="font-display text-base uppercase text-[var(--text-primary)]">
                        2. Pesanan, Pembayaran, &amp; Konten Publik
                      </h3>
                      <ul className="list-disc pl-5 space-y-1.5">
                        <li><strong className="text-[var(--text-primary)]">Pesanan &amp; Peta Kirim:</strong> Lihat rute antar armada dari Kasilib ke alamat pembeli di peta Banjarnegara dan perbarui status pesanan hingga <em>Selesai</em>.</li>
                        <li><strong className="text-[var(--text-primary)]">Pembayaran &amp; Konfigurasi Kanal:</strong> Verifikasi/tolak bukti transfer maupun QRIS pembeli, bayarkan insentif setoran perumahan, serta sesuaikan nomor rekening &amp; merchant QRIS BSB.</li>
                        <li><strong className="text-[var(--text-primary)]">Kelola Beranda:</strong> Atur foto slide hero pada halaman depan publik atau kembalikan ke slide awal kapan saja.</li>
                      </ul>
                    </div>
                  </div>
                </section>
              )}

              {/* FAQ & Pemecahan Masalah */}
              {visibleFaqs.length > 0 && (
                <section id="faq-panduan" className="space-y-4 scroll-mt-24">
                  <div className="border-b border-[var(--border)] pb-3 flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-[var(--accent-text)] shrink-0" />
                    <div>
                      <h2 className="font-display text-2xl uppercase text-[var(--text-primary)]">
                        Pertanyaan Umum &amp; Pemecahan Masalah
                      </h2>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {visibleFaqs.map((faq, idx) => (
                      <div key={idx} className="cprep-card p-5 space-y-1.5">
                        <h3 className="font-display text-sm sm:text-base text-[var(--text-primary)]">
                          {faq.q}
                        </h3>
                        <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                          {faq.a}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </section>
      </main>

      <div className="print-hidden">
        <PublicFooter />
      </div>
    </div>
  );
}
