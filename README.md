# My Cashflow — Arus Kas Bulanan & Alokasi Dana (PWA)

Aplikasi web pencatat keuangan bulanan (*monthly cashflow*), alokasi dana, dan pemantau pertumbuhan investasi & dana darurat berbasis **PWA (Progressive Web App)** dengan dukungan mode **offline lokal** serta **sinkronisasi cloud opsional (Supabase)**.

## Fitur Utama
- **Ringkasan Portofolio & Grafik Pertumbuhan**: Total dana investasi & tabungan terakumulasi otomatis beserta grafik kombinasi (*Akumulasi Total* + *Setoran Bulanan*).
- **Arus Kas Bulanan**: Donut chart interaktif, total income, dana diinvestasikan, sisa kas, serta rincian *Income*, *Alokasi Dana*, dan *Pengeluaran Harian*.
- **Editor Cepat ala Spreadsheet**: Mendukung input ekspresi `+` / `-` (contoh: `500000-300000`) dan tombol tambah nominal cepat.
- **Analitik Bulanan & Target Keuangan**: Perbandingan income, pengeluaran, investasi, *savings rate*, runway dana darurat, dan progres target keuangan.
- **Asisten AI**: Pencatatan cepat lewat teks/gambar struk serta analisis keuangan (memerlukan login Google, dibatasi maksimal **20x/hari** per akun).
- **Privasi & Backup**: Sebelum login, data disimpan lokal di `localStorage` perangkat. Setelah login Google, data disinkronkan ke Supabase dengan perlindungan **Row Level Security (RLS)** khusus pemilik akun. Mendukung **Export/Import JSON** dan **Export CSV**.

## Cara Install ke Layar Utama HP (PWA)
- **Android (Chrome)**: Buka halaman web → ketuk menu `⋮` → pilih **Install app / Tambahkan ke layar utama**.
- **iPhone (Safari)**: Buka halaman web → ketuk ikon **Share** → pilih **Add to Home Screen**.
