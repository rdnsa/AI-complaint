"""Semua DFD (Level 0, 1, 2) Kato Report dengan tata letak yang diatur tangan.

Jalankan: python3 dfd.py   -> menulis ../dfd-*.svg
Gaya dan aturan gambarnya ada di dfd_draw.py.
"""
from pathlib import Path

from dfd_draw import Diagram

OUT = Path(__file__).parent.parent
SUB = 'Notasi Yourdon/DeMarco · persegi = entitas eksternal · lingkaran = proses · kotak terbuka = data store'
STORES = {
    'D1': 'Pengguna (users)',
    'D2': 'Lokasi (cleaning_areas)',
    'D3': 'Laporan (reports)',
    'D4': 'Kebersihan (cleaning_reports)',
    'D6': 'Ringkasan Harian (daily_summaries)',
    'D7': 'Log Aktivitas (activity_log)',
    'D8': 'Foto (R2 bucket)',
}
DIAGRAMS = {}


def diagram(name):
    def register(fn):
        DIAGRAMS[name] = fn
        return fn
    return register


def store(d, key, x, y, code, dup=False, left=None):
    d.store(key, x, y, code, STORES[code], dup=dup, left=left)


# ====================================================================== Level 0
@diagram('dfd-level-0')
def level0():
    d = Diagram(1500, 980, 'DFD Level 0 — Diagram Konteks Kato Report', SUB)
    d.process('sys', 750, 540, '0', 'Kato Report:\nSistem Pelaporan\nKebersihan Kampus', r=118)
    d.entity('plp', 180, 290, 'Pelapor\n(siapa saja)')
    d.entity('ptg', 180, 790, 'Petugas\nKebersihan')
    d.entity('spv', 750, 140, 'Supervisor')
    d.entity('llm', 1320, 210, 'LLM Teks\n(Gemini)')
    d.entity('vis', 1320, 540, 'LLM Vision\n(Gemini)')
    d.entity('cron', 1320, 870, 'Penjadwal\n(Cron 17.00 WIB)')

    d.flow('plp', 'sys', 'lokasi (QR / pilihan), keluhan,\nfoto kondisi, data akun & login,\npertanyaan Kato Bot')
    d.flow('sys', 'plp', 'ID & status keluhan, sesi,\npapan publik & peringkat,\njawaban Kato Bot')
    d.flow('ptg', 'sys', 'username & password, klaim /\nambil alih, foto bukti, tugas\nharian (foto + posisi GPS)')
    d.flow('sys', 'ptg', 'sesi, keluhan terbuka, status\nkeluhan, deskripsi foto, area\ntanggung jawab, status lokasi')
    d.flow('spv', 'sys', 'kredensial, data akun, uraian\ntugas & area petugas, filter,\nperintah analisis ulang /\nbuka kembali / hapus /\nbuat ulang ringkasan', t=0.32)
    d.flow('sys', 'spv', 'sesi, dashboard & statistik,\nberkas ekspor, laporan keluhan\n& kebersihan, log aktivitas,\nringkasan AI, deskripsi foto,\nstiker QR', t=0.68)
    d.flow('sys', 'llm', 'teks keluhan, rekap keluhan &\nkerja petugas harian,\npertanyaan + data agregat')
    d.flow('llm', 'sys', 'kategori, prioritas, ringkasan,\nrekomendasi, ringkasan harian,\njawaban Kato Bot', t=0.38)
    d.flow('sys', 'vis', 'foto bukti + lokasi + keluhan')
    d.flow('vis', 'sys', 'deskripsi foto')
    d.flow('cron', 'sys', 'pemicu harian')
    return d


# ====================================================================== Level 1
@diagram('dfd-level-1')
def level1():
    d = Diagram(2480, 2010, 'DFD Level 1 — Kato Report',
                SUB + ' · garis tegak ganda / garis miring di sudut = salinan simbol yang sama')

    # --- Pita atas: keluhan masuk dan analisis AI
    d.entity('plp', 170, 300, 'Pelapor\n(siapa saja)')
    d.process('p2', 600, 300, '2.0', 'Terima &\nLacak Keluhan')
    store(d, 'd2', 600, 135, 'D2')
    store(d, 'd8a', 600, 470, 'D8', dup=True)
    store(d, 'd3', 1000, 300, 'D3')
    store(d, 'd7a', 1000, 470, 'D7', dup=True)
    d.process('p3', 1400, 300, '3.0', 'Analisis\nKeluhan (AI)')
    d.entity('spv_a', 1400, 135, 'Supervisor', dup=True)
    d.entity('llm', 1800, 300, 'LLM Teks\n(Gemini)')

    d.flow('plp', 'p2', 'lokasi, keluhan,\nfoto kondisi, ID keluhan')
    d.flow('p2', 'plp', 'ID & status keluhan')
    d.flow('d2', 'p2', 'lokasi aktif')
    d.flow('p2', 'd8a', 'foto kondisi')
    d.flow('p2', 'd3', 'keluhan baru')
    d.flow('d3', 'p2', 'status keluhan,\ncek keluhan kembar')
    d.flow('p2', 'p3', 'ID keluhan baru', via=[(760, 212), (1240, 212)], side=-1)
    d.flow('p2', 'd7a', 'log keluhan masuk', side=-1)
    d.flow('d3', 'p3', 'teks keluhan + lokasi')
    d.flow('p3', 'd3', 'kategori, prioritas,\nringkasan, rekomendasi')
    d.flow('p3', 'd7a', 'log analisis', side=1)
    d.flow('spv_a', 'p3', 'perintah analisis ulang', side=1)
    d.flow('p3', 'llm', 'teks keluhan + lokasi')
    d.flow('llm', 'p3', 'hasil klasifikasi (JSON)')

    # --- Pita tengah: kerja petugas
    d.entity('ptg', 170, 820, 'Petugas\nKebersihan')
    d.process('p4', 560, 820, '4.0', 'Tangani\nKeluhan')
    store(d, 'd3b', 560, 650, 'D3', dup=True)
    store(d, 'd1', 1000, 640, 'D1')
    store(d, 'd8', 1000, 820, 'D8')
    d.entity('spv_d', 900, 1050, 'Supervisor', dup=True)
    store(d, 'd7b', 310, 1060, 'D7', dup=True)
    d.entity('vis', 560, 1065, 'LLM Vision\n(Gemini)')
    store(d, 'd7e', 1440, 1040, 'D7', dup=True)
    d.process('p5', 1440, 820, '5.0', 'Laporkan\nTugas Harian')
    store(d, 'd2b', 1440, 640, 'D2', dup=True)
    store(d, 'd4', 1900, 640, 'D4')
    d.entity('ptg_b', 1900, 950, 'Petugas\nKebersihan', dup=True)

    d.flow('ptg', 'p4', 'sesi, filter lokasi, klaim /\nambil alih, foto bukti')
    d.flow('p4', 'ptg', 'keluhan terbuka, status\nkeluhan, deskripsi foto')
    d.flow('d3b', 'p4', 'keluhan terbuka,\npemegang klaim,\nlokasi & keluhan')
    d.flow('p4', 'd3b', 'klaim, status, data\nbukti, deskripsi foto,\nbuka kembali')
    d.flow('d1', 'p4', 'petugas aktif?', side=1)
    d.flow('p4', 'd8', 'foto bukti, deskripsi foto')
    d.flow('d8', 'p4', 'foto ada?, berkas foto,\ndeskripsi tersimpan')
    d.flow('spv_d', 'p4', 'perintah\nbuka kembali', t=0.5)
    d.flow('p4', 'spv_d', 'konfirmasi /\npenolakan', t=0.5)
    d.flow('p4', 'd7b', 'log klaim / status /\nbuka kembali /\ndeskripsi gagal', side=-1)
    d.flow('p4', 'vis', 'foto bukti +\nlokasi +\nkeluhan')
    d.flow('vis', 'p4', 'deskripsi\nfoto')
    d.flow('d1', 'p5', 'petugas aktif?,\narea tanggung jawab', side=-1)
    d.flow('p5', 'd8', 'foto tugas /\nhapus bila terlalu lama')
    d.flow('d8', 'p5', 'waktu terima foto')
    d.flow('p5', 'd7e', 'log laporan /\ndi luar kampus', side=1)
    d.flow('d2b', 'p5', 'lokasi aktif,\ndaftar tugas', side=-1)
    d.flow('p5', 'd4', 'laporan kebersihan\n+ foto per tugas')
    d.flow('d4', 'p5', 'cek foto dipakai /\nlaporan kembar')
    d.flow('ptg_b', 'p5', 'sesi, lokasi, foto tugas,\nposisi GPS, catatan')
    d.flow('p5', 'ptg_b', 'lokasi & tugas, area\ntanggung jawab, status\nlokasi, pesan penolakan')

    # --- Pita bawah kiri: akun dan pemantauan supervisor
    d.entity('plp_c', 170, 1230, 'Pelapor\n(siapa saja)', dup=True)
    d.entity('ptg_c', 170, 1400, 'Petugas\nKebersihan', dup=True)
    d.entity('spv', 170, 1715, 'Supervisor')
    d.process('p1', 560, 1330, '1.0', 'Kelola Akun &\nAutentikasi')
    d.process('p8', 560, 1715, '8.0', 'Pantau &\nKelola Laporan')
    store(d, 'd2a', 700, 1180, 'D2', dup=True)
    store(d, 'd1c', 1000, 1330, 'D1', dup=True)
    for key, y, code in [('d1d', 1485, 'D1'), ('d2c', 1565, 'D2'), ('d4c', 1642, 'D4'), ('d3c', 1715, 'D3'),
                         ('d6c', 1790, 'D6'), ('d7c', 1868, 'D7'), ('d8c', 1950, 'D8')]:
        store(d, key, 0, y, code, dup=True, left=900)

    d.flow('plp_c', 'p1', 'data registrasi\n& login', t=0.45)
    d.flow('p1', 'plp_c', 'sesi', t=0.6)
    d.flow('ptg_c', 'p1', 'username &\npassword', t=0.4)
    d.flow('p1', 'ptg_c', 'sesi', t=0.75)
    d.flow('spv', 'p1', 'kredensial, data akun,\nuraian tugas & area\npetugas, perintah hapus')
    d.flow('p1', 'spv', 'daftar akun, akun\nbaru, sesi', t=0.6)
    d.flow('p1', 'd1c', 'data pengguna,\nuraian tugas & area')
    d.flow('d1c', 'p1', 'hash sandi,\njumlah riwayat')
    d.flow('d2a', 'p1', 'lokasi aktif', side=-1)
    d.flow('p1', 'd7b', 'log akun', side=1)
    d.flow('spv', 'p8', 'filter waktu, petugas,\ngedung, perintah hapus')
    d.flow('p8', 'spv', 'dashboard, statistik,\nberkas ekspor, laporan\n+ deskripsi foto, log, QR')
    # Garis mendatar dulu sampai x = 690, supaya labelnya punya tempat dan tidak memotong store lain.
    for a, b, label in [('d1d', 'p8', 'petugas aktif, area'), ('d2c', 'p8', 'lokasi'), ('d4c', 'p8', 'laporan kebersihan'),
                        ('d6c', 'p8', 'ringkasan harian'), ('p8', 'd8c', 'hapus foto')]:
        y = d.nodes[a if b == 'p8' else b]['y']
        d.flow(a, b, label, via=[(690, y)], side=1 if b == 'p8' else -1)
    d.flow('d3c', 'p8', 'keluhan', t=0.38)
    d.flow('p8', 'd3c', 'hapus keluhan', t=0.62)
    d.flow('d7c', 'p8', 'log aktivitas', via=[(696, 1852)], side=1)
    d.flow('p8', 'd7c', 'salinan + log hapus', via=[(672, 1890)], side=1)

    # --- Pita bawah kanan: informasi publik, Kato Bot, ringkasan harian
    d.process('p7', 1440, 1330, '7.0', 'Sajikan\nInformasi Publik')
    store(d, 'd3f', 1100, 1160, 'D3', dup=True)
    store(d, 'd4f', 1440, 1160, 'D4', dup=True)
    store(d, 'd8f', 1780, 1160, 'D8', dup=True)
    d.entity('plp_d', 1870, 1440, 'Pelapor\n(siapa saja)', dup=True)
    d.process('p9', 1480, 1620, '9.0', 'Kato Bot\n(Tanya Data)')
    store(d, 'd3h', 1330, 1900, 'D3', dup=True)
    store(d, 'd7h', 1590, 1900, 'D7', dup=True)
    store(d, 'd6h', 1910, 1900, 'D6', dup=True)
    d.entity('llm_b', 1870, 1700, 'LLM Teks\n(Gemini)', dup=True)
    d.entity('spv_b', 1290, 1490, 'Supervisor', dup=True)

    d.flow('d1c', 'p7', 'nama pelapor')
    d.flow('d3f', 'p7', 'keluhan (tanpa\ndata pribadi)', side=1, t=0.45)
    d.flow('d4f', 'p7', 'laporan kebersihan\n(tanpa nama & GPS)', side=-1, t=0.4)
    d.flow('d8f', 'p7', 'foto', side=-1)
    d.flow('p7', 'plp_d', 'papan publik,\npapan peringkat', t=0.55, side=-1)
    d.flow('plp_d', 'p9', 'pertanyaan', t=0.5)
    d.flow('p9', 'plp_d', 'jawaban', t=0.5)
    d.flow('d3h', 'p9', 'data agregat', t=0.4, side=-1)
    d.flow('d6h', 'p9', 'ringkasan tersimpan', t=0.3, side=-1)
    d.flow('d7h', 'p9', 'kuota\npertanyaan', t=0.4)
    d.flow('p9', 'd7h', 'log\npertanyaan', t=0.6)
    d.flow('p9', 'llm_b', 'pertanyaan +\nhasil agregat', t=0.6)
    d.flow('llm_b', 'p9', 'jawaban')
    d.flow('spv_b', 'p9', 'pertanyaan')
    d.flow('p9', 'spv_b', 'jawaban')

    d.process('p6', 2200, 1480, '6.0', 'Buat Ringkasan\nHarian')
    store(d, 'd1g', 2010, 1250, 'D1', dup=True)
    store(d, 'd2g', 1960, 1370, 'D2', dup=True)
    store(d, 'd3g', 2150, 1160, 'D3', dup=True)
    store(d, 'd4g', 2325, 1220, 'D4', dup=True)
    d.entity('cron', 2390, 1400, 'Penjadwal\n(Cron 17.00)')
    d.entity('spv_c', 2390, 1570, 'Supervisor', dup=True)
    store(d, 'd6g', 2110, 1800, 'D6', dup=True)
    store(d, 'd7g', 2330, 1700, 'D7', dup=True)

    d.flow('d1g', 'p6', 'petugas\n& area', side=1, t=0.15)
    d.flow('d2g', 'p6', 'lokasi aktif', side=1)
    d.flow('d3g', 'p6', 'keluhan\nhari ini', side=-1, t=0.45)
    d.flow('d4g', 'p6', 'laporan\nkebersihan\nhari ini', side=-1, t=0.35)
    d.flow('cron', 'p6', 'pemicu\nharian', side=1)
    d.flow('spv_c', 'p6', 'perintah\nbuat ulang', side=-1)
    d.flow('p6', 'llm_b', 'keluhan + rekap\nkerja petugas')
    d.flow('llm_b', 'p6', 'paragraf ringkasan')
    d.flow('p6', 'd6g', 'ringkasan\n& sorotan', side=-1, t=0.6)
    d.flow('p6', 'd7g', 'log ringkasan', side=-1, t=0.6)
    return d


# ====================================================================== Level 2
SUB2 = 'Notasi Yourdon/DeMarco · lingkaran putus-putus = proses lain di Level 1 · garis tegak ganda / garis miring = salinan simbol'


def title2(num, name):
    return f'DFD Level 2 — Proses {num} {name}'


@diagram('dfd-level-2-1')
def l2_1():
    d = Diagram(1560, 1040, title2('1.0', 'Kelola Akun & Autentikasi'), SUB2)
    d.entity('plp', 170, 230, 'Pelapor\n(siapa saja)')
    d.entity('ptg', 170, 470, 'Petugas\nKebersihan')
    d.entity('spv', 170, 780, 'Supervisor')
    d.process('a', 560, 230, '1.1', 'Registrasi\nPelapor')
    d.process('c', 560, 470, '1.3', 'Buat Sesi')
    d.process('b', 960, 470, '1.2', 'Verifikasi\nLogin')
    d.process('e', 560, 780, '1.4', 'Kelola Akun\n& Petugas')
    store(d, 'd1', 960, 230, 'D1')
    store(d, 'd1b', 560, 970, 'D1', dup=True)
    store(d, 'd7', 960, 700, 'D7')
    store(d, 'd2', 960, 860, 'D2')
    d.entity('plp2', 1370, 320, 'Pelapor\n(siapa saja)', dup=True)
    d.entity('ptg2', 1370, 470, 'Petugas\nKebersihan', dup=True)
    d.entity('spv2', 1370, 620, 'Supervisor', dup=True)

    d.flow('plp', 'a', 'username, nama, sandi')
    d.flow('d1', 'a', 'cek username terpakai')
    d.flow('a', 'd1', 'akun pelapor baru\n(hash + salt sandi)')
    d.flow('a', 'c', 'identitas baru')
    d.flow('plp2', 'b', 'username & password', side=-1)
    d.flow('ptg2', 'b', 'username & password', side=-1, t=0.4)
    d.flow('spv2', 'b', 'username & password', side=1)
    d.flow('d1', 'b', 'hash, salt, peran,\nstatus aktif', side=1)
    d.flow('b', 'c', 'identitas terverifikasi')
    d.flow('b', 'd7', 'log login supervisor', side=1)
    d.flow('c', 'plp', 'sesi (cookie) /\npesan gagal', side=1)
    d.flow('c', 'ptg', 'sesi (cookie) /\npesan gagal')
    d.flow('c', 'spv', 'sesi (cookie) /\npesan gagal', side=-1)
    d.flow('spv', 'e', 'nama petugas, akun SPV, ubah\nnama / sandi / status, uraian tugas\n& area, perintah hapus')
    d.flow('e', 'spv', 'daftar akun, username &\nsandi awal petugas,\npenolakan hapus (409)')
    d.flow('d1b', 'e', 'daftar akun, uraian tugas\n& area, jumlah riwayat')
    d.flow('e', 'd1b', 'akun diperbarui / dihapus,\nuraian tugas & area')
    d.flow('e', 'd7', 'log perubahan akun', side=-1)
    d.flow('d2', 'e', 'lokasi aktif\n(pilihan area)', side=-1)
    return d


@diagram('dfd-level-2-2')
def l2_2():
    d = Diagram(1560, 1040, title2('2.0', 'Terima & Lacak Keluhan'), SUB2)
    d.entity('plp', 170, 540, 'Pelapor\n(siapa saja)')
    d.process('a', 600, 180, '2.1', 'Tampilkan\nPilihan Lokasi')
    d.process('b', 600, 420, '2.2', 'Terima\nFoto Kondisi')
    d.process('c', 600, 660, '2.3', 'Validasi &\nSimpan Keluhan')
    d.process('e', 600, 900, '2.4', 'Lacak Status\nKeluhan')
    store(d, 'd2', 1020, 180, 'D2')
    store(d, 'd8', 1020, 420, 'D8')
    store(d, 'd2b', 1020, 560, 'D2', dup=True)
    store(d, 'd3', 1020, 660, 'D3')
    store(d, 'd7', 1020, 790, 'D7')
    store(d, 'd3b', 1020, 900, 'D3', dup=True)
    d.process('r3', 1400, 440, '3.0', 'Analisis\nKeluhan (AI)', r=58, ref=True)

    d.flow('plp', 'a', 'QR lokasi / pilihan\ngedung & lantai')
    d.flow('a', 'plp', 'daftar lokasi')
    d.flow('d2', 'a', 'lokasi aktif')
    d.flow('plp', 'b', 'foto dari kamera')
    d.flow('b', 'd8', 'foto kondisi')
    d.flow('b', 'c', 'kunci foto (photo_key)', side=1)
    d.flow('plp', 'c', 'lokasi terpilih,\nkeluhan', t=0.66)
    d.flow('c', 'plp', 'ID keluhan')
    d.flow('d2b', 'c', 'lokasi aktif?', side=-1)
    d.flow('d3', 'c', 'cek keluhan kembar')
    d.flow('c', 'd3', 'keluhan baru (status = new)', t=0.64)
    d.flow('c', 'd7', 'log keluhan masuk', side=1)
    d.flow('c', 'r3', 'ID keluhan baru', via=[(760, 500), (1250, 500)], side=-1)
    d.flow('plp', 'e', 'ID keluhan')
    d.flow('e', 'plp', 'status keluhan', t=0.35)
    d.flow('d3b', 'e', 'status, hasil AI, foto bukti')
    return d


@diagram('dfd-level-2-3')
def l2_3():
    d = Diagram(1560, 1060, title2('3.0', 'Analisis Keluhan (AI)'), SUB2)
    d.entity('spv', 170, 200, 'Supervisor')
    d.process('r2', 170, 430, '2.0', 'Terima &\nLacak Keluhan', r=58, ref=True)
    d.process('a', 560, 200, '3.1', 'Tandai\nAnalisis Ulang')
    d.process('b', 560, 430, '3.2', 'Siapkan\nKonteks')
    d.process('c', 560, 660, '3.3', 'Klasifikasi\ndengan LLM')
    d.process('e', 560, 890, '3.4', 'Simpan Hasil\nAnalisis')
    store(d, 'd3', 980, 300, 'D3')
    d.entity('llm', 1000, 660, 'LLM Teks\n(Gemini)')
    store(d, 'd3b', 1000, 810, 'D3', dup=True)
    store(d, 'd7', 1000, 990, 'D7')

    d.flow('spv', 'a', 'perintah analisis ulang')
    d.flow('a', 'd3', 'ai_status = pending\n(galat lama dihapus)', side=-1)
    d.flow('a', 'b', 'ID keluhan')
    d.flow('r2', 'b', 'ID keluhan baru')
    d.flow('d3', 'b', 'teks keluhan + lokasi', side=1)
    d.flow('b', 'c', 'teks keluhan + lokasi')
    d.flow('c', 'llm', 'prompt klasifikasi')
    d.flow('llm', 'c', 'JSON: kategori, prioritas,\nringkasan, rekomendasi')
    d.flow('c', 'e', 'hasil (divalidasi) / galat')
    d.flow('e', 'd3b', 'kategori, prioritas, ringkasan,\nrekomendasi, ai_status', side=1)
    d.flow('e', 'd7', 'log analisis / gagal', side=-1)
    return d


@diagram('dfd-level-2-4')
def l2_4():
    d = Diagram(1900, 1510, title2('4.0', 'Tangani Keluhan'), SUB2)
    d.entity('ptg', 150, 520, 'Petugas\nKebersihan')
    d.entity('ptg2', 1570, 880, 'Petugas\nKebersihan', dup=True)
    d.entity('spv', 1740, 400, 'Supervisor')
    d.process('a', 520, 210, '4.1', 'Tampilkan\nKeluhan Terbuka')
    d.process('b', 520, 520, '4.2', 'Klaim /\nAmbil Alih')
    d.process('c', 520, 860, '4.3', 'Terima\nFoto Bukti')
    d.process('e', 1000, 860, '4.4', 'Perbarui Status\n(Selesai)')
    d.process('f', 1400, 400, '4.5', 'Buka Kembali\nKeluhan')
    d.process('g', 520, 1270, '4.6', 'Deskripsikan\nFoto (AI)')
    d.entity('ptg3', 150, 1080, 'Petugas\nKebersihan', dup=True)
    d.entity('vis', 150, 1270, 'LLM Vision\n(Gemini)')
    store(d, 'd3g', 940, 1450, 'D3', dup=True)
    store(d, 'd3', 800, 105, 'D3')
    store(d, 'd3c', 1010, 520, 'D3', dup=True)
    store(d, 'd1b', 930, 330, 'D1')
    store(d, 'd1c', 1690, 745, 'D1', dup=True)
    store(d, 'd7a', 930, 690, 'D7', dup=True)
    store(d, 'd8', 800, 1050, 'D8')
    store(d, 'd3e', 1180, 1050, 'D3', dup=True)
    store(d, 'd3d', 1400, 190, 'D3', dup=True)
    store(d, 'd7b', 1400, 660, 'D7', dup=True)
    store(d, 'd7c', 190, 1450, 'D7', dup=True)

    d.flow('ptg', 'a', 'filter gedung\n& lantai', t=0.7)
    d.flow('a', 'ptg', 'keluhan terbuka\n+ ringkasan AI', t=0.3)
    d.flow('d3', 'a', 'keluhan belum selesai', side=1)
    d.flow('ptg', 'b', 'sesi petugas,\n"saya kerjakan"', t=0.55)
    d.flow('b', 'ptg', 'konfirmasi klaim /\npenolakan (409)', t=0.5)
    d.flow('d1b', 'b', 'petugas aktif?', side=1)
    d.flow('d3c', 'b', 'status & pemegang\nklaim saat ini', side=-1)
    d.flow('b', 'd3c', 'klaim / pengambilalihan', side=1)
    d.flow('b', 'd7a', 'log klaim /\nambil alih', side=1)
    d.flow('ptg', 'c', 'foto bukti dari kamera,\npermintaan selesai', t=0.4, side=-1)
    d.flow('c', 'd8', 'foto bukti', side=-1)
    d.flow('c', 'e', 'kunci foto bukti', side=-1)
    d.flow('d8', 'e', 'foto ada?', side=1)
    d.flow('d3e', 'e', 'status keluhan\nsaat ini', side=-1)
    d.flow('e', 'd3e', 'status, nama, waktu\nselesai, kunci foto', side=1)
    d.flow('e', 'd7b', 'log perubahan status', side=1, t=0.45)
    d.flow('d1c', 'e', 'petugas aktif?', side=1, t=0.4)
    d.flow('ptg2', 'e', 'sesi petugas, perintah kirim', t=0.4)
    d.flow('e', 'ptg2', 'status selesai /\npenolakan (400, 409)', t=0.6)
    d.flow('c', 'g', 'kunci foto bukti\n(pratinjau sebelum kirim)', side=1, t=0.4)
    d.flow('e', 'g', 'kunci foto bukti: sesudah status selesai\n& jawaban terkirim; tidak bisa menolak', via=[(1000, 1270)], side=1, t=0.36)
    d.flow('d8', 'g', 'berkas foto,\ndeskripsi tersimpan')
    d.flow('g', 'd8', 'deskripsi\n(menempel pada foto)')
    d.flow('g', 'ptg3', 'deskripsi foto\n(pratinjau)', side=1)
    d.flow('d3g', 'g', 'lokasi, keluhan, status')
    d.flow('g', 'd3g', 'deskripsi foto, sesudah selesai\n(bila kunci foto masih sama)')
    d.flow('g', 'vis', 'foto bukti +\nlokasi + keluhan')
    d.flow('vis', 'g', 'deskripsi foto')
    d.flow('g', 'd7c', 'log gagal\n(proof_description_failed)', side=-1, t=0.75)
    d.flow('spv', 'f', 'perintah\nbuka kembali', t=0.5)
    d.flow('f', 'spv', 'konfirmasi /\npenolakan (404, 409)', t=0.5)
    d.flow('d3d', 'f', 'penutup, waktu\nselesai, foto bukti', side=-1)
    d.flow('f', 'd3d', 'status = new; nama, waktu\nselesai, data bukti dikosongkan', side=1)
    d.flow('f', 'd7b', 'log buka kembali', side=1)
    return d


@diagram('dfd-level-2-5')
def l2_5():
    d = Diagram(1900, 930, title2('5.0', 'Laporkan Tugas Harian'), SUB2)
    d.entity('ptg', 150, 520, 'Petugas\nKebersihan')
    d.entity('ptg2', 1740, 210, 'Petugas\nKebersihan', dup=True)
    d.entity('ptg3', 1740, 520, 'Petugas\nKebersihan', dup=True)
    d.process('a', 520, 210, '5.1', 'Tampilkan\nLokasi & Tugas')
    d.process('b', 520, 520, '5.2', 'Terima\nFoto Tugas')
    d.process('c', 920, 520, '5.3', 'Periksa Umur &\nPemakaian Foto')
    d.process('e', 1320, 210, '5.4', 'Periksa Posisi\nGPS')
    d.process('f', 1320, 520, '5.5', 'Simpan Laporan\nKebersihan')
    store(d, 'd1b', 880, 125, 'D1', dup=True)
    store(d, 'd2', 880, 250, 'D2')
    store(d, 'd2b', 1100, 340, 'D2', dup=True)
    store(d, 'd8', 520, 840, 'D8')
    store(d, 'd4', 920, 840, 'D4')
    store(d, 'd1', 1320, 840, 'D1')
    store(d, 'd7', 1740, 840, 'D7')

    d.flow('ptg', 'a', 'QR lokasi / pilihan\ngedung & lantai', t=0.6)
    d.flow('a', 'ptg', 'lokasi + enam tugas,\narea tanggung jawab', t=0.35)
    d.flow('d1b', 'a', 'area tanggung jawab', side=-1)
    d.flow('d2', 'a', 'lokasi, tugas', side=1)
    d.flow('ptg', 'b', 'foto per tugas\n(kamera langsung)')
    d.flow('b', 'd8', 'foto tugas', side=-1)
    d.flow('b', 'c', 'kunci foto')
    d.flow('d8', 'c', 'waktu terima foto')
    d.flow('c', 'd8', 'hapus foto\nterlalu lama')
    d.flow('d4', 'c', 'foto yang sudah dipakai')
    d.flow('c', 'f', 'foto lolos +\nwaktu server', side=1)
    d.flow('ptg2', 'e', 'posisi GPS\n(lat, lng, akurasi)')
    d.flow('e', 'f', 'status lokasi\n(ok / far / unknown), jarak', side=-1)
    d.flow('ptg3', 'f', 'sesi petugas, catatan,\ntugas yang dikerjakan')
    d.flow('f', 'ptg3', 'ID laporan, status lokasi,\npesan penolakan')
    d.flow('d2b', 'f', 'lokasi aktif,\ntugas yang berlaku', side=1)
    d.flow('d1', 'f', 'petugas aktif?')
    d.flow('f', 'd4', 'laporan + tugas + foto')
    d.flow('d4', 'f', 'cek laporan kembar')
    d.flow('f', 'd7', 'log laporan /\ndi luar kampus', side=1)
    return d


@diagram('dfd-level-2-6')
def l2_6():
    d = Diagram(1780, 940, title2('6.0', 'Buat Ringkasan Harian'), SUB2)
    d.entity('cron', 170, 330, 'Penjadwal\n(Cron 17.00 WIB)')
    d.entity('spv', 170, 600, 'Supervisor')
    d.process('a', 520, 460, '6.1', 'Tentukan\nTanggal')
    d.process('b', 880, 460, '6.2', 'Kumpulkan\nData Hari Itu')
    d.process('c', 1240, 280, '6.3', 'Susun Ringkasan\ndengan LLM')
    d.process('e', 1240, 660, '6.4', 'Simpan\nRingkasan')
    store(d, 'd3', 580, 190, 'D3')
    store(d, 'd4', 900, 190, 'D4')
    store(d, 'd2', 880, 730, 'D2')
    store(d, 'd1', 600, 730, 'D1')
    d.entity('llm', 1560, 280, 'LLM Teks\n(Gemini)')
    store(d, 'd6', 1570, 560, 'D6')
    store(d, 'd7', 1240, 860, 'D7')

    d.flow('cron', 'a', 'pemicu 17.00 WIB')
    d.flow('spv', 'a', 'perintah buat ulang', side=-1)
    d.flow('a', 'b', 'tanggal (WIB)')
    d.flow('d3', 'b', 'keluhan pada\ntanggal itu', side=-1)
    d.flow('d4', 'b', 'laporan kebersihan\npada tanggal itu', side=-1, t=0.4)
    d.flow('d2', 'b', 'lokasi aktif', side=-1)
    d.flow('d1', 'b', 'petugas & area\ntanggung jawab', side=1)
    d.flow('b', 'c', 'keluhan + rekap\nkerja petugas', side=-1)
    d.flow('b', 'e', 'teks bawaan (bila\nkeduanya kosong)', side=1)
    d.flow('c', 'llm', 'keluhan + rekap kerja')
    d.flow('llm', 'c', 'paragraf + sorotan')
    d.flow('c', 'e', 'ringkasan & sorotan')
    d.flow('e', 'd6', 'ringkasan harian', side=-1)
    d.flow('e', 'd7', 'log ringkasan')
    return d


@diagram('dfd-level-2-7')
def l2_7():
    d = Diagram(1700, 880, title2('7.0', 'Sajikan Informasi Publik'), SUB2)
    d.entity('plp', 170, 450, 'Pelapor\n(siapa saja)')
    d.process('a', 580, 190, '7.1', 'Papan\nKeluhan Publik')
    d.process('b', 580, 450, '7.2', 'Papan Laporan\nKebersihan')
    d.process('f', 580, 710, '7.3', 'Hitung Papan\nPeringkat')
    d.process('c', 1330, 320, '7.4', 'Sajikan\nFoto')
    store(d, 'd3', 960, 190, 'D3')
    store(d, 'd4', 960, 450, 'D4')
    store(d, 'd3b', 960, 620, 'D3', dup=True)
    store(d, 'd1', 960, 800, 'D1')
    store(d, 'd8', 1520, 560, 'D8')

    d.flow('d3', 'a', 'keluhan (tanpa teks asli,\nfoto pelapor, nama petugas)', side=-1)
    d.flow('a', 'plp', 'papan keluhan publik')
    d.flow('d4', 'b', 'laporan kebersihan\n(tanpa nama & GPS)', side=1)
    d.flow('b', 'plp', 'papan laporan\nkebersihan')
    d.flow('c', 'a', 'foto bukti', side=1, t=0.55)
    d.flow('c', 'b', 'foto tugas', side=-1, t=0.4)
    d.flow('d8', 'c', 'berkas foto')
    d.flow('d3b', 'f', 'jumlah keluhan & yang\nselesai per pelapor', side=-1, t=0.3)
    d.flow('d1', 'f', 'nama pelapor', side=1, t=0.6)
    d.flow('f', 'plp', 'papan peringkat\n+ posisi saya')
    return d


@diagram('dfd-level-2-8')
def l2_8():
    d = Diagram(1500, 1470, title2('8.0', 'Pantau & Kelola Laporan'), SUB2)
    d.entity('spv1', 170, 285, 'Supervisor')
    d.entity('spv2', 170, 790, 'Supervisor', dup=True)
    d.entity('spv3', 170, 1240, 'Supervisor', dup=True)
    d.process('a', 600, 150, '8.1', 'Tampilkan\nDaftar Keluhan', r=58)
    d.process('b', 600, 420, '8.2', 'Hitung Statistik,\nGrafik & Ekspor', r=62)
    d.process('c', 600, 680, '8.3', 'Tampilkan Laporan\nKebersihan', r=62)
    d.process('e', 600, 900, '8.4', 'Tampilkan\nLog', r=58)
    d.process('f', 600, 1140, '8.5', 'Hapus\nKeluhan', r=58)
    d.process('g', 600, 1350, '8.6', 'Buat\nStiker QR', r=58)
    left = 1000
    store(d, 'd3', 0, 150, 'D3', left=left)
    store(d, 'd3b', 0, 280, 'D3', dup=True, left=left)
    store(d, 'd4b', 0, 350, 'D4', dup=True, left=left)
    store(d, 'd6', 0, 420, 'D6', left=left)
    store(d, 'd1', 0, 490, 'D1', left=left)
    store(d, 'd2b', 0, 560, 'D2', dup=True, left=left)
    store(d, 'd4', 0, 630, 'D4', left=left)
    store(d, 'd1b', 0, 700, 'D1', dup=True, left=left)
    store(d, 'd2c', 0, 770, 'D2', dup=True, left=left)
    store(d, 'd7', 0, 900, 'D7', left=left)
    store(d, 'd3c', 0, 1010, 'D3', dup=True, left=left)
    store(d, 'd7b', 0, 1150, 'D7', dup=True, left=left)
    store(d, 'd8', 0, 1270, 'D8', left=left)
    store(d, 'd2', 0, 1350, 'D2', left=left)

    def keluar(a, b, label, **kw):
        """Garis mendatar dulu, supaya labelnya punya tempat dan tidak memotong store di baris sebelah."""
        d.flow(a, b, label, via=[(745, d.nodes[a]['y'])], side=1, **kw)

    d.flow('spv1', 'a', 'filter waktu,\nstatus, prioritas', t=0.5)
    d.flow('a', 'spv1', 'daftar keluhan', t=0.5)
    d.flow('d3', 'a', 'keluhan')
    d.flow('spv1', 'b', 'rentang tanggal,\npetugas, gedung', t=0.6)
    d.flow('b', 'spv1', 'grafik, KPI, ringkasan\nharian, berkas ekspor', t=0.4)
    keluar('d3b', 'b', 'keluhan')
    keluar('d4b', 'b', 'laporan kebersihan')
    d.flow('d6', 'b', 'ringkasan tersimpan', t=0.34, side=1)
    keluar('d1', 'b', 'petugas aktif, area tanggung jawab')
    keluar('d2b', 'b', 'lokasi aktif & tugasnya')
    d.flow('spv2', 'c', 'filter waktu,\npetugas, area', t=0.55)
    d.flow('c', 'spv2', 'rekap per lokasi & petugas,\nlaporan + peringatan GPS', t=0.45)
    keluar('d4', 'c', 'laporan kebersihan')
    keluar('d1b', 'c', 'nama petugas')
    keluar('d2c', 'c', 'daftar lokasi')
    d.flow('spv2', 'e', 'jenis aksi,\nfilter waktu', t=0.55)
    d.flow('e', 'spv2', 'log aktivitas', t=0.45)
    d.flow('d7', 'e', 'log aktivitas', side=1)
    d.flow('spv3', 'f', 'perintah hapus', t=0.55)
    d.flow('d3c', 'f', 'salinan keluhan', t=0.4, side=-1)
    d.flow('f', 'd3c', 'hapus keluhan', t=0.5)
    d.flow('f', 'd7b', 'salinan keluhan\n+ log hapus', t=0.7, side=-1)
    d.flow('f', 'd8', 'hapus foto keluhan', t=0.6, side=-1)
    d.flow('d2', 'g', 'daftar lokasi')
    d.flow('g', 'spv3', 'stiker QR siap cetak', t=0.5)
    return d


@diagram('dfd-level-2-9')
def l2_9():
    d = Diagram(1760, 1000, title2('9.0', 'Kato Bot (Tanya Data)'), SUB2)
    d.entity('plp', 170, 300, 'Pelapor\n(siapa saja)')
    d.entity('spv', 170, 640, 'Supervisor')
    d.process('a', 540, 470, '9.1', 'Periksa\nKuota')
    d.process('b', 920, 470, '9.2', 'Tanya LLM\ndengan Alat')
    d.process('c', 920, 800, '9.3', 'Jalankan\nQuery Agregat')
    d.process('e', 1300, 470, '9.4', 'Catat &\nKirim Jawaban')
    store(d, 'd7', 540, 170, 'D7')
    d.entity('llm', 920, 160, 'LLM Teks\n(Gemini)')
    store(d, 'd3', 520, 780, 'D3')
    store(d, 'd6', 520, 900, 'D6')
    store(d, 'd7b', 1300, 780, 'D7', dup=True)
    d.entity('plp2', 1620, 380, 'Pelapor\n(siapa saja)', dup=True)
    d.entity('spv2', 1620, 560, 'Supervisor', dup=True)

    d.flow('plp', 'a', 'pertanyaan +\nriwayat obrolan')
    d.flow('a', 'plp', 'pesan batas tercapai')
    d.flow('spv', 'a', 'pertanyaan +\nriwayat obrolan', side=-1)
    d.flow('d7', 'a', 'jumlah pertanyaan hari ini')
    d.flow('a', 'b', 'pertanyaan,\nperan penanya')
    d.flow('b', 'llm', 'pertanyaan +\ndaftar alat')
    d.flow('llm', 'b', 'permintaan alat /\njawaban')
    d.flow('b', 'c', 'nama alat + filter')
    d.flow('c', 'b', 'hasil agregat')
    d.flow('d3', 'c', 'jumlah, waktu penyelesaian,\ndaftar keluhan', side=1)
    d.flow('d6', 'c', 'ringkasan tersimpan', side=-1)
    d.flow('b', 'e', 'jawaban + alat terpakai')
    d.flow('e', 'd7b', 'log pertanyaan')
    d.flow('e', 'plp2', 'jawaban +\nsisa kuota', side=-1)
    d.flow('e', 'spv2', 'jawaban', side=1)
    return d


if __name__ == '__main__':
    import sys
    only = sys.argv[1:]
    for name, fn in DIAGRAMS.items():
        if only and name not in only:
            continue
        (OUT / f'{name}.svg').write_text(fn().svg())
        print(f'{name}.svg')
