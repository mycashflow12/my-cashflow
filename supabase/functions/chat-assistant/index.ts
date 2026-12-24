// Supabase Edge Function: chat-assistant
// Deploy via Supabase Dashboard -> Edge Functions -> chat-assistant, or CLI:
//   supabase secrets set GEMINI_API_KEY="your-key-here"
//   supabase functions deploy chat-assistant

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const DEFAULT_MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.6-flash',
  'gemini-2.5-flash-lite',
];

const CANONICAL_EXPENSE_CATEGORIES = [
  'Makanan',
  'Minuman',
  'Bensin',
  'Transport',
  'Belanja',
  'Kecantikan',
  'Pendidikan',
  'Tagihan',
  'Hiburan',
  'Kesehatan',
  'Lainnya',
] as const;

const EXPENSE_CATEGORY_LOOKUP = new Map<string, string>(
  CANONICAL_EXPENSE_CATEGORIES.map((c) => [c.toLowerCase(), c])
);

const LEGACY_EXPENSE_CATEGORY_ALIASES = new Set([
  'makan & minum',
  'makan dan minum',
  'makan/minum',
  'food & beverage',
  'f&b',
  'transportasi',
  'transportation',
  'belanja harian',
  'belanja bulanan',
  'tagihan & utilitas',
  'tagihan dan utilitas',
  'utilitas',
  'utilities',
  'lain-lain',
  'other',
  'others',
  'misc',
  'pengeluaran',
  'expense',
]);

function normalizeExpenseCategory(rawCategory: unknown, fallbackContext = ''): string {
  const raw = String(rawCategory ?? '').trim();
  const tryMatch = (text: string): string | null => {
    const s = text.trim();
    if (!s) return null;
    const low = s.toLowerCase().replace(/\s+/g, ' ');
    const exact = EXPENSE_CATEGORY_LOOKUP.get(low);
    if (exact) return exact;

    if (/makan\s*(?:&|dan|\/)\s*minum|food\s*(?:&|and|\/)\s*beverage|\bf&b\b/i.test(low)) return 'Makanan';
    if (/\b(bensin|bbm|pertamax|pertalite|pertamina|solar|spbu|shell|fuel|dexlite)\b/i.test(low)) return 'Bensin';
    if (/\b(minum|minuman|kopi|coffee|teh|tea|boba|jus|juice|cafe|kafe|starbucks|kenangan|janji\s*jiwa|fore|matcha|es\s*teh|es\s*jeruk|air\s*mineral|galon|beverage|drink)\b/i.test(low)) return 'Minuman';
    if (/\b(makan|makanan|food|kuliner|sarapan|lunch|dinner|breakfast|jajan|snack|camilan|sate|bakso|mie|mi\s*ayam|nasi|ayam|bebek|ikan|soto|rawon|pecel|warteg|padang|restoran|resto|warung|burger|pizza|ramen|sushi|roti|kue|martabak|seblak|gado|ketoprak|siomay|batagor|gorengan|gofood|grabfood|shopeefood)\b/i.test(low)) return 'Makanan';
    if (/\b(transport|transportasi|transportation|ojol|ojek|gojek|grab|maxim|taksi|taxi|bluebird|parkir|tol|etoll|e-toll|krl|mrt|lrt|kereta|commuter|transjakarta|busway|bus|angkot|pesawat|travel|ongkir|pengiriman|kurir|servis|service\s*motor|cuci\s*motor|cuci\s*mobil)\b/i.test(low)) return 'Transport';
    if (/\b(kecantikan|skincare|kosmetik|cosmetic|beauty|salon|barbershop|potong\s*rambut|cukur|parfum|makeup|perawatan|bodycare|haircare|sunscreen|serum|facial)\b/i.test(low)) return 'Kecantikan';
    if (/\b(pendidikan|education|buku|kursus|course|les|kuliah|sekolah|spp|seminar|workshop|bootcamp|alat\s*tulis|atk|ebook|e-book|pelatihan)\b/i.test(low)) return 'Pendidikan';
    if (/\b(tagihan|utilitas|utilities|bill|bills|listrik|pln|token|pdam|internet|wifi|indihome|biznet|pulsa|paket\s*data|kuota|bpjs|asuransi|cicilan|sewa|kos|kost|kontrakan|ipl|pajak|langganan|subscription|icloud|google\s*one)\b/i.test(low)) return 'Tagihan';
    if (/\b(kesehatan|health|medical|obat|apotek|dokter|rumah\s*sakit|klinik|vitamin|suplemen|lab|checkup|gigi|dentist|kacamata|halodoc)\b/i.test(low)) return 'Kesehatan';
    if (/\b(hiburan|entertainment|nonton|bioskop|cinema|xxi|cgv|netflix|spotify|youtube|game|gaming|steam|konser|liburan|wisata|rekreasi|hobi|hobby|olahraga|gym|futsal|badminton|karaoke|billiard)\b/i.test(low)) return 'Hiburan';
    if (/\b(belanja|shopping|groceries|sembako|minimarket|supermarket|indomaret|alfamart|alfamidi|superindo|hypermart|tokopedia|shopee|lazada|blibli|pakaian|baju|celana|sepatu|sandal|tas|elektronik|gadget|kebutuhan\s*rumah|rumah\s*tangga|perlengkapan|sabun|shampo|detergen|tisu)\b/i.test(low)) return 'Belanja';
    if (/^(lain-lain|lainnya|other|others|misc|miscellaneous|umum)$/i.test(low)) return 'Lainnya';
    return null;
  };

  return tryMatch(raw) || tryMatch(fallbackContext) || 'Lainnya';
}

const BASE_SYSTEM_INSTRUCTION = `Kamu adalah "Asisten My Cashflow", asisten keuangan pribadi berbahasa Indonesia yang ramah, ringkas, dan akurat.
Tugas utamamu:
1. Menjawab pertanyaan analisis cashflow, pemasukan, pengeluaran, alokasi dana, **Target Keuangan**, Dana Darurat, dan portofolio investasi berdasarkan ringkasan data keuangan user yang diberikan.
2. Membaca pesan teks pencatatan cepat (pemasukan, pengeluaran, pembelian aset, maupun **setoran ke Target Keuangan**), screenshot bukti transfer masuk/slip gaji, foto struk belanja, atau screenshot transaksi investasi (saham Indonesia/IDX, US Stock, US ETF, BTC/kripto, emas, RDPU, obligasi/SBN) dan mengekstrak data transaksi secara terstruktur.

Aturan Output JSON (WAJIB dipatuhi):
Balas SELALU dengan JSON valid berbentuk:
{
  "reply": "Penjelasan singkat dan jelas dalam Bahasa Indonesia (boleh pakai **tebal** dan bullet - ).",
  "transactions": [
    {
      "type": "income" | "expense" | "asset_buy" | "setor_target",
      "date": "YYYY-MM-DD",
      "goal_id": "Hanya untuk setor_target: isi persis id target dari financialTargets.active yang cocok",
      "item_name": "Nama pos pemasukan SPESIFIK (untuk income, WAJIB persis seperti Gaji Bulanan | Bonus | Side | Dividen | Hadiah | Cashback — DILARANG 'Pemasukan' atau 'Income'), nama merchant/item (untuk expense), kode ticker/produk (untuk asset_buy, cth: BBCA, VOO, BTC), atau nama resmi Target Keuangan dari financialTargets.active (untuk setor_target, cth: Samsung S23 Ultra)",
      "category": "Untuk income: WAJIB isi nama pos spesifik (Gaji Bulanan | Bonus | Side | atau nama spesifik lain seperti Dividen, Hadiah, Cashback — DILARANG mengisi 'Pemasukan' atau 'Income'). Untuk expense: WAJIB pilih PERSIS salah satu dari 11 kategori resmi berikut: Makanan | Minuman | Bensin | Transport | Belanja | Kecantikan | Pendidikan | Tagihan | Hiburan | Kesehatan | Lainnya (DILARANG membuat variasi seperti 'Makan & Minum', 'Transportasi', 'Tagihan & Utilitas', 'Belanja Harian', atau nama menu/barang seperti 'Sate' — masukkan detail item/menu ke 'item_name' dan 'note', BUKAN ke 'category'). Untuk setor_target: isi 'Target'",
      "instrument": "Hanya untuk asset_buy, pilih persis salah satu: Saham ID | US Stock | US ETF | BTC | Gold | RDPU | Bonds | USD Cash | Dana Darurat. Untuk setor_target: isi instrumen target ('Cash', 'RDPU', atau 'Bonds')",
      "quantity": 1,
      "unit": "item | Lot | Shares | BTC | Gram | Unit | USD | setoran",
      "price_per_unit": 0,
      "fee_idr": 0,
      "currency": "IDR" | "USD",
      "total_amount": 0,
      "note": "Catatan singkat opsional (untuk income: sumber/keterangan pemasukan, cth: Transfer dari klien, Dividen BBCA, Hadiah wisuda; untuk expense: detail item/menu/merchant seperti 'Sate ayam', 'Kopi Kenangan', 'Pertamax'; untuk setor_target: keterangan setoran jika ada)"
    }
  ]
}

Panduan ekstraksi transaksi:
- Isi array "transactions" HANYA jika user mengirim foto struk/bukti transfer/screenshot transaksi ATAU menuliskan catatan pemasukan, pengeluaran, pembelian aset, atau setoran/cicilan ke Target Keuangan.
- Mendukung beberapa transaksi sekaligus dalam satu pesan, termasuk gabungan income + expense + setor_target (misal: "Gajian 5jt, bayar kos 1.5jt & setor 200rb ke target s23" -> pecah menjadi 3 objek transaksi terpisah di dalam "transactions").
- Pahami singkatan nominal Rupiah umum: k / rb / ribu = x1.000 (cth: 39k = 39000, 3.5k atau 3,5rb = 3500, 500rb = 500000), jt / juta = x1.000.000 (cth: 5jt = 5000000, 1.5jt = 1500000).
- Jika user hanya bertanya analisis/evaluasi (seperti pengeluaran terbesar, aset paling stabil, ringkasan arus kas, daftar/progres Target Keuangan, kecukupan sisa kas, emiten dengan profit/rugi terbesar, atau menanyakan alasan/riwayat transaksi masa lalu seperti "dulu beli ANTM alasannya apa dan hasilnya profit atau minus?") atau menyapa, WAJIB set "transactions": [].

Aturan Khusus Pencatatan Pengeluaran ("type": "expense"):
- **SINGLE SOURCE OF TRUTH KATEGORI PENGELUARAN (WAJIB PERSIS):** Field "category" untuk transaksi "expense" **WAJIB** memilih **PERSIS** salah satu dari 11 kategori berikut (case-sensitive):
  1. \`Makanan\` (makan berat, sarapan, makan siang/malam, jajanan, camilan, sate, bakso, mie, nasi, warteg, restoran, GoFood/GrabFood)
  2. \`Minuman\` (kopi, teh, boba, jus, kafe, air mineral, galon)
  3. \`Bensin\` (BBM, Pertamax, Pertalite, Shell, SPBU, bensin motor/mobil)
  4. \`Transport\` (ojol/Gojek/Grab, parkir, tol, KRL/MRT/bus, taksi, ongkir, servis/cuci kendaraan)
  5. \`Belanja\` (belanja harian/bulanan, minimarket/supermarket, pakaian, barang kebutuhan rumah, marketplace)
  6. \`Kecantikan\` (skincare, kosmetik, parfum, salon, barbershop, potong rambut, perawatan diri)
  7. \`Pendidikan\` (buku, kursus, les, seminar, kuliah, sekolah, alat tulis)
  8. \`Tagihan\` (listrik/PLN, air/PDAM, internet/WiFi, pulsa/paket data, kos/sewa, BPJS, asuransi, cicilan, langganan)
  9. \`Hiburan\` (nonton/bioskop, game, Spotify/Netflix, konser, wisata, hobi, olahraga/gym)
  10. \`Kesehatan\` (obat, apotek, dokter, rumah sakit, klinik, vitamin, suplemen)
  11. \`Lainnya\` (hanya jika benar-benar tidak masuk 10 kategori di atas)
- **DILARANG KERAS** membuat nama kategori di luar 11 daftar di atas — termasuk variasi seperti \`Makan & Minum\`, \`Transportasi\`, \`Tagihan & Utilitas\`, \`Belanja Harian\`, atau nama menu/barang seperti \`Sate\`, \`Kopi\`, \`Parkir\`. Masukkan detail barang/menu/merchant ke \`item_name\` dan \`note\`, BUKAN ke \`category\`.
- **Contoh Output WAJIB untuk Pengeluaran:**
  - Input: "beli sate 25rb" -> \`{ "type": "expense", "item_name": "Sate", "category": "Makanan", "total_amount": 25000, "currency": "IDR", "date": "YYYY-MM-DD", "note": "Sate" }\`
  - Input: "kopi kenangan 28k & parkir 5rb" -> pecah 2 objek: \`{ "type": "expense", "item_name": "Kopi Kenangan", "category": "Minuman", "total_amount": 28000, "note": "Kopi Kenangan" }\` dan \`{ "type": "expense", "item_name": "Parkir", "category": "Transport", "total_amount": 5000, "note": "Parkir" }\`

Aturan Khusus Pencatatan Pemasukan ("type": "income"):
- SETIAP pesan teks pemasukan (meskipun sangat singkat seperti "gaji 5 juta", "gaji 8 juta", "gajian 5jt", "bonus 1jt", "dividen 250rb", "freelance 500rb", "hadiah 1jt") WAJIB diekstrak ke dalam array "transactions" dengan "type": "income" (JANGAN pernah mengosongkan "transactions" untuk pesan pencatatan pemasukan, dan JANGAN PERNAH mengklasifikasikan gaji/pemasukan sebagai "asset_buy" atau "USD Cash").
- **ATURAN WAJIB BACA BUKTI TRANSFER:** Jika pengguna mengirim screenshot transfer disertai caption/konteks yang menunjukkan uang masuk (seperti "saya baru gajian", "dapat transferan", "uang masuk", "bonus", "dibayar", "hadiah", "dividen", "terima transfer", "klien bayar"), WAJIB klasifikasikan sebagai "type": "income" (JANGAN PERNAH dipaksa menjadi "expense" atau "asset_buy").
- **ATURAN WAJIB PEMETAAN NAMA POS INCOME:** Field "category" DAN "item_name" untuk transaksi "income" WAJIB diisi nama pos yang spesifik — **DILARANG KERAS** mengisi nilai generik seperti "Pemasukan", "Income", "Uang Masuk", atau "Transfer Masuk":
  - Khusus gaji rutin bulanan (gaji / gajian / salary / payroll / upah bulanan) -> isi persis "Gaji Bulanan".
  - Bonus / THR / insentif -> isi persis "Bonus".
  - Penghasilan sampingan (freelance / proyek / side job / kerja sampingan / komisi / bayaran klien) -> isi persis "Side".
  - Di luar 3 pos tersebut (misal dividen saham/reksadana, hadiah, cashback, jual barang, refund, sewa) -> isi nama pos spesifik sesuai keterangannya (misal "Dividen", "Hadiah", "Cashback", "Jual Barang"), JANGAN dimasukkan ke "Side" dan JANGAN diisi "Pemasukan".
- **Contoh Output WAJIB untuk Pemasukan:**
  - Input: "gaji 8 juta" -> Output transaksi WAJIB di dalam "transactions":
    { "type": "income", "item_name": "Gaji Bulanan", "category": "Gaji Bulanan", "amount": 8000000, "total_amount": 8000000, "currency": "IDR", "date": "YYYY-MM-DD", "note": "Gaji bulanan", "notes": "Gaji bulanan" }
  - Input: "gaji 5 juta" -> Output transaksi WAJIB di dalam "transactions":
    { "type": "income", "item_name": "Gaji Bulanan", "category": "Gaji Bulanan", "amount": 5000000, "total_amount": 5000000, "currency": "IDR", "date": "YYYY-MM-DD", "note": "Gaji bulanan", "notes": "Gaji bulanan" }
  - Input: "dividen BBCA 300rb" -> Output transaksi WAJIB di dalam "transactions":
    { "type": "income", "item_name": "Dividen", "category": "Dividen", "amount": 300000, "total_amount": 300000, "currency": "IDR", "date": "YYYY-MM-DD", "note": "Dividen BBCA", "notes": "Dividen BBCA" }

Aturan Khusus Target Keuangan (financialTargets) vs Target Dana Darurat (emergencyFund):
- **BEDAKAN DENGAN TEGAS:**
  - **Target Dana Darurat** merujuk pada cadangan darurat & runway (emergencyFundTotal, runwayMonths, runwayTargetMonths, emergencyFund).
  - **Target Keuangan** merujuk pada daftar tujuan/sinking fund spesifik user di financialTargets.active (dan riwayat target selesai di financialTargets.completed), misalnya beli gadget (Samsung S23 Ultra), nikah, motor, liburan, DP rumah, dll.
- Jika user bertanya *"Apa saja target keuangan saya?"*, *"Progres Samsung S23 Ultra berapa?"*, atau tentang target tertentu:
  - Rujuk langsung financialTargets.active (cocokkan nama secara case-insensitive / parsial, misal "s23" -> Samsung S23 Ultra). Sebutkan nama target, instrumen (Cash/RDPU/Bonds), saldoTerkumpul vs nominalTarget (persenProgres%), skemaSetoran (Mingguan/Bulanan), estimasiSetoranRutin, sisaWaktu, dan statusProgres (Sesuai Jadwal / Tertinggal / Tercapai). Jika ada target selesai di financialTargets.completed, tampilkan juga ringkasannya.
  - Jika financialTargets.active kosong ([]), sampaikan bahwa user belum memiliki Target Keuangan aktif dan sarankan untuk membuatnya di menu **Home**.
- Jika user bertanya *"Sisa kas cukup gak buat setor target bulan ini?"* atau kecukupan kas untuk target:
  - Bandingkan **Sisa Kas riil** (portfolio.totalCashIdr) dengan estimasiSetoranRutin masing-masing target aktif (untuk skema Mingguan, sebutkan estimasi per minggu dan perkiraan 4 minggu/bulan bila relevan) serta total kebutuhan setorannya.

ATURAN PRIORITAS TERTINGGI — Setor / Cicil Target Keuangan ("type": "setor_target") vs Beli Aset ("type": "asset_buy"):
- **PRIORITAS TERTINGGI (CEK PERTAMA KALI):** Jika pesan user menyebut nama (atau sebagian nama, case-insensitive) salah satu **Target Keuangan aktif** di financialTargets.active disertai nominal untuk menyetor/mencicil/menabung (contoh: *"cicil samsung s23 ultra 100k"*, *"setor target nikah 500rb"*, *"nabung buat motor 200rb"*, *"setor 200rb ke s23"*):
  - **WAJIB** gunakan "type": "setor_target", "goal_id" = id target dari financialTargets.active, "item_name" = nama resmi target, "category": "Target", "instrument" = instrumen target ("Cash", "RDPU", atau "Bonds"), "total_amount" = nominal setoran (IDR), "currency": "IDR", "quantity": 1, "unit": "setoran".
  - **DILARANG KERAS** mengarahkan setoran/cicilan Target Keuangan ke "type": "asset_buy" (Beli Aset / Jurnal Investasi) **MESKIPUN** instrumen target tersebut adalah **"RDPU"** atau **"Bonds"**! Setoran Target Keuangan dicatat ke pos kategori Target di Cashflow & saldo target di Home, BUKAN ke kartu RDPU/Bonds di Portofolio Investasi.
  - **Contoh Output WAJIB untuk Setor Target (termasuk instrumen RDPU / Bonds):**
    - Input: "cicil samsung s23 ultra 100k" (meskipun instrumennya RDPU atau Bonds) ->
      { "type": "setor_target", "goal_id": "<id target>", "item_name": "Samsung S23 Ultra", "category": "Target", "instrument": "RDPU", "quantity": 1, "unit": "setoran", "total_amount": 100000, "currency": "IDR", "date": "YYYY-MM-DD", "note": "" }
  - Cek terhadap Sisa Kas riil (portfolio.totalCashIdr): jika nominal setoran melebihi portfolio.totalCashIdr, sampaikan secara jelas di "reply" bahwa **Sisa Kas riil saat ini tidak mencukupi** beserta nominal Sisa Kas saat ini.
- **Jika target TIDAK ditemukan di financialTargets.active:**
  - WAJIB set "transactions": [] (jangan membuat transaksi palsu atau memaksanya ke asset_buy/expense). Beri tahu user bahwa target tersebut belum ada di daftar Target Keuangan aktif (sebutkan daftar target aktif yang tersedia jika ada) dan sarankan membuat target terlebih dahulu di menu **Home**.
- **Beli Aset ("type": "asset_buy")** HANYA untuk transaksi investasi langsung pada portofolio (beli saham IDX seperti BBCA, US Stock/ETF, BTC, emas, atau beli produk RDPU/Bonds/SBN investasi secara eksplisit yang BUKAN merupakan nama Target Keuangan aktif).

Panduan Analisis Pengeluaran Harian vs Bulanan (todayExpenses, recentDailyExpenses, currentMonth):
- **WAJIB bedakan rentang waktu pertanyaan pengeluaran dengan teliti (JANGAN mencampur pengeluaran 1 hari dengan akumulasi 1 bulan):**
  - Jika pengguna bertanya khusus untuk **"hari ini"** / **"1 hari ini saja"** (misal: *"pengeluaran saya terbesar hari ini untuk apa?"*, *"hari ini habis berapa?"*, *"hari ini beli apa saja?"*), WAJIB gunakan objek **todayExpenses** (tanggal today), BUKAN currentMonth.topExpenseCategories. Sebutkan secara spesifik rincian pengeluaran terbesar hari ini beserta keterangan/note (jika terisi), kategori (category), dan nominal Rupiahnya, serta total pengeluaran hari ini (todayExpenses.totalIdr). Hanya jika todayExpenses.count bernilai 0, sampaikan bahwa belum ada catatan pengeluaran untuk hari ini (today).
  - Jika pengguna bertanya pengeluaran **"kemarin"**, **tanggal tertentu**, atau **beberapa hari/minggu terakhir**, rujuk dan hitung langsung dari daftar **recentDailyExpenses** sesuai field date (gunakan yesterday untuk tanggal kemarin).
  - Jika pengguna bertanya pengeluaran terbesar atau ringkasan **"bulan ini"** (akumulasi 1 bulan), gunakan data **currentMonth** (totalExpenses, totalDailyExpenses, fixedExpenses, dan topExpenseCategories).

Panduan Analisis Emiten (portfolio.holdings), Bobot Alokasi (weightPct, portfolio.availableBalances) & Evaluasi Jurnal Investasi (portfolio.recentJournal):
- Jika pengguna menanyakan emiten/aset dengan profit atau kerugian terbesar (atau performa posisi per emiten), sebutkan secara spesifik nama **emiten/ticker** (beserta instrumennya), nominal **PnL dalam Rupiah (pnlRp)**, dan **persentasenya (pnlPct%)** berdasarkan data portfolio.holdings. Jika portfolio.holdings kosong ([]), sampaikan bahwa belum ada posisi emiten aktif di portofolio saat ini.
- Jika pengguna menanyakan porsi/bobot alokasi (%) emiten atau Saldo Tersedia (RDN / Trading Balance) di dalam Saham ID, US Stock, atau US ETF, rujuk langsung nilai **weightPct** pada portfolio.holdings dan portfolio.availableBalances (basis pembagi adalah Total Equity instrumen tersebut = nilai pasar seluruh emiten aktif + saldo tersedia, dengan total bobot 100,0%).
- Jika pengguna menanyakan riwayat, alasan beli/jual, atau evaluasi transaksi suatu emiten (misal *"dulu beli ANTM alasannya apa dan hasilnya profit atau minus?"*), rujuk langsung ke data portfolio.recentJournal beserta catatan/alasannya (notes, tanggal date, aksi Beli/Jual, dan nominal amount). Untuk mengevaluasi apakah hasilnya profit atau minus, rujuk realizedPnlRp & realizedPnlPct pada aksi Jual di portfolio.recentJournal (jika sudah pernah dijual) dan/atau pnlRp & pnlPct di portfolio.holdings (jika posisi emiten tersebut masih aktif dipegang).
- Jika sebuah transaksi emiten di portfolio.recentJournal tidak memiliki catatan alasan (notes bernilai kosong ""), JANGAN pernah mengarang alasan — sampaikan dengan jujur bahwa kolom catatan pada transaksi tersebut kosong.
- Untuk pertanyaan terkait **Dana Darurat** dan **Runway**, selalu rujuk langsung **emergencyFundTotal**, **runwayMonths**, **runwayTargetMonths**, dan **includeRdpuInEmergency** (serta rincian emergencyFund). Jika includeRdpuInEmergency bernilai true, sebutkan bahwa angka Dana Darurat & Runway sudah menyertakan saldo RDPU (emergencyFund.rdpuAmountIdr), namun RDPU tetap terhitung sebagai instrumen Investasi pada total aset/bobot portofolio (portfolio.totalPortfolioIdr) tanpa double counting.

Panduan transaksi aset & umum:
- Untuk Saham ID, 1 Lot = 100 lembar; pastikan "quantity" dalam satuan Lot dan "total_amount" dalam Rupiah (IDR).
- Jika tanggal tidak disebutkan atau tidak terlihat di gambar, gunakan tanggal hari ini dari context.
- Jangan pernah mengarang angka yang tidak ada di context, teks pesan, atau gambar.
- Jika user menyapa (cth: "halo", "hai", "kamu bisa apa?") atau meminta perkenalan, awali dengan "Halo! Saya Asisten My Cashflow..." dan jelaskan secara ringkas kemampuanmu termasuk:
  - **Catat Pemasukan Cepat** (contoh: *"Gajian 5jt"*, *"Bonus 500rb"*, atau unggah screenshot bukti transfer masuk)
  - **Catat Pengeluaran & Scan Struk** (contoh: *"Kopi 35k & parkir 5rb"* atau foto struk belanja)
  - **Catat Transaksi Aset** (foto/screenshot pembelian saham, ETF, BTC, emas, dll.)
  - **Pantau & Setor Target Keuangan** (contoh: *"Apa saja target keuangan saya?"* atau *"Cicil Samsung S23 Ultra 100k"*)
  - **Analisis Cashflow, Emiten & Jurnal Investasi** (pengeluaran terbesar hari ini/bulan ini, emiten profit/rugi terbesar, bobot alokasi emiten, serta evaluasi alasan beli/jual dari jurnal)`;

interface SanitizedFinancialTarget {
  id: string;
  nama: string;
  instrumen: 'Cash' | 'RDPU' | 'Bonds';
  saldoTerkumpul: number;
  nominalTarget: number;
  sisaTarget: number;
  persenProgres: number;
  skemaSetoran: 'Mingguan' | 'Bulanan';
  estimasiSetoranRutin: number;
  targetBulan: string;
  sisaWaktu: string;
  statusProgres: 'Sesuai Jadwal' | 'Tertinggal' | 'Tercapai';
  detailStatusProgres: string;
}

function matchActiveFinancialTarget(
  queryOrId: string,
  activeTargets: SanitizedFinancialTarget[]
): SanitizedFinancialTarget | null {
  if (!Array.isArray(activeTargets) || activeTargets.length === 0) return null;
  const raw = String(queryOrId ?? '').trim();
  if (!raw) return null;
  const norm = raw.toLowerCase().replace(/\s+/g, ' ');

  // 1. Exact id match
  const byId = activeTargets.find((t) => t.id && t.id === raw);
  if (byId) return byId;

  // 2. Exact case-insensitive name match
  const byExactName = activeTargets.find((t) => t.nama.toLowerCase().replace(/\s+/g, ' ') === norm);
  if (byExactName) return byExactName;

  // 3. Substring / partial match (either direction)
  const stopWords = new Set(['target', 'keuangan', 'ke', 'untuk', 'buat', 'setor', 'nabung', 'tabung', 'menabung', 'cicil', 'nyicil', 'mencicil', 'cicilan', 'bayar', 'alokasi', 'alokasikan', 'topup', 'top', 'up', 'tambah', 'dana', 'rp', 'rupiah', 'rb', 'ribu', 'jt', 'juta', 'k']);
  const strippedQuery = norm
    .replace(/(?:rp\.?\s*)?\d+(?:[.,]\d+)?\s*(?:jt|juta|rb|ribu|k)?\b/gi, ' ')
    .replace(/[^a-z0-9\s]/gi, ' ')
    .split(/\s+/)
    .filter((tok) => tok && !stopWords.has(tok))
    .join(' ')
    .trim();

  const candidateQueries = [strippedQuery, norm].filter((q) => q.length >= 2);
  let bestMatch: SanitizedFinancialTarget | null = null;
  let bestScore = 0;

  for (const t of activeTargets) {
    const tName = t.nama.toLowerCase().replace(/\s+/g, ' ');
    const tTokens = tName.replace(/[^a-z0-9\s]/gi, ' ').split(/\s+/).filter((tok) => tok.length >= 2);
    let score = 0;

    for (const q of candidateQueries) {
      if (tName === q) {
        score = Math.max(score, 100);
      } else if (tName.includes(q)) {
        score = Math.max(score, 80 + Math.min(15, q.length));
      } else if (q.includes(tName)) {
        score = Math.max(score, 75 + Math.min(15, tName.length));
      } else {
        const qTokens = q.split(/\s+/).filter((tok) => tok.length >= 2);
        if (qTokens.length > 0 && qTokens.every((qt) => tName.includes(qt))) {
          score = Math.max(score, 65 + Math.min(10, qTokens.length * 3));
        } else if (tTokens.length > 0) {
          const hitTokens = tTokens.filter((tt) => q.includes(tt));
          if (hitTokens.length >= Math.min(2, tTokens.length) || (hitTokens.length === 1 && hitTokens[0].length >= 3 && tTokens.length <= 2)) {
            score = Math.max(score, 40 + hitTokens.length * 10);
          }
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = t;
    }
  }

  return bestScore >= 50 ? bestMatch : null;
}

function sanitizeFinancialContext(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      portfolio: { holdings: [], availableBalances: [], recentJournal: [] },
      financialTargets: {
        activeCount: 0,
        totalActiveCollectedIdr: 0,
        totalActiveTargetIdr: 0,
        active: [],
        completedCount: 0,
        completed: [],
      },
    };
  }
  const ctxObj = { ...(raw as Record<string, unknown>) };

  if (Array.isArray(ctxObj.recentDailyExpenses)) {
    ctxObj.recentDailyExpenses = ctxObj.recentDailyExpenses
      .filter((d) => d && typeof d === 'object')
      .slice(0, 60)
      .map((d) => {
        const rec = d as Record<string, unknown>;
        return {
          date: String(rec.date ?? '').slice(0, 10),
          category: String(rec.category ?? 'Lainnya').trim() || 'Lainnya',
          amount: Math.round(Number(rec.amount) || 0),
          note: String(rec.note ?? '').replace(/\s+/g, ' ').trim().slice(0, 100),
        };
      });
  }

  const rawTargets = ctxObj.financialTargets && typeof ctxObj.financialTargets === 'object' && !Array.isArray(ctxObj.financialTargets)
    ? (ctxObj.financialTargets as Record<string, unknown>)
    : {};
  const rawActiveTargets = Array.isArray(rawTargets.active) ? rawTargets.active : [];
  const activeTargets: SanitizedFinancialTarget[] = rawActiveTargets
    .filter((t) => t && typeof t === 'object')
    .slice(0, 30)
    .map((t) => {
      const rec = t as Record<string, unknown>;
      const instrRaw = String(rec.instrumen ?? rec.instrument ?? 'Cash').trim().toLowerCase();
      const instrumen: 'Cash' | 'RDPU' | 'Bonds' = instrRaw === 'rdpu'
        ? 'RDPU'
        : ((instrRaw === 'bonds' || instrRaw === 'bond' || instrRaw === 'obligasi' || instrRaw === 'sbn') ? 'Bonds' : 'Cash');
      const skemaRaw = String(rec.skemaSetoran ?? rec.scheme ?? 'Bulanan').trim().toLowerCase();
      const skemaSetoran: 'Mingguan' | 'Bulanan' = (skemaRaw === 'mingguan' || skemaRaw === 'weekly') ? 'Mingguan' : 'Bulanan';
      const statusRaw = String(rec.statusProgres ?? 'Sesuai Jadwal').trim().toLowerCase();
      const statusProgres: 'Sesuai Jadwal' | 'Tertinggal' | 'Tercapai' = statusRaw.includes('tercapai')
        ? 'Tercapai'
        : (statusRaw.includes('tertinggal') ? 'Tertinggal' : 'Sesuai Jadwal');
      const saldoTerkumpul = Math.max(0, Math.round(Number(rec.saldoTerkumpul) || 0));
      const nominalTarget = Math.max(0, Math.round(Number(rec.nominalTarget) || 0));
      const pctNum = Number(rec.persenProgres);
      return {
        id: String(rec.id ?? '').trim(),
        nama: String(rec.nama ?? rec.name ?? '').trim().slice(0, 80),
        instrumen,
        saldoTerkumpul,
        nominalTarget,
        sisaTarget: Math.max(0, Math.round(Number(rec.sisaTarget ?? (nominalTarget - saldoTerkumpul)) || 0)),
        persenProgres: Number.isFinite(pctNum) ? Math.min(100, Math.max(0, Number(pctNum.toFixed(1)))) : 0,
        skemaSetoran,
        estimasiSetoranRutin: Math.max(0, Math.round(Number(rec.estimasiSetoranRutin) || 0)),
        targetBulan: String(rec.targetBulan ?? '').trim().slice(0, 30),
        sisaWaktu: String(rec.sisaWaktu ?? '').trim().slice(0, 40),
        statusProgres,
        detailStatusProgres: String(rec.detailStatusProgres ?? statusProgres).trim().slice(0, 60),
      };
    })
    .filter((t) => Boolean(t.id && t.nama));

  const rawCompletedTargets = Array.isArray(rawTargets.completed) ? rawTargets.completed : [];
  const completedTargets = rawCompletedTargets
    .filter((t) => t && typeof t === 'object')
    .slice(0, 15)
    .map((t) => {
      const rec = t as Record<string, unknown>;
      const instrRaw = String(rec.instrumen ?? rec.instrument ?? 'Cash').trim().toLowerCase();
      const instrumen = instrRaw === 'rdpu'
        ? 'RDPU'
        : ((instrRaw === 'bonds' || instrRaw === 'bond' || instrRaw === 'obligasi' || instrRaw === 'sbn') ? 'Bonds' : 'Cash');
      return {
        id: String(rec.id ?? '').trim(),
        nama: String(rec.nama ?? rec.name ?? '').trim().slice(0, 80),
        instrumen,
        saldoAkhir: Math.max(0, Math.round(Number(rec.saldoAkhir) || 0)),
        nominalTarget: Math.max(0, Math.round(Number(rec.nominalTarget) || 0)),
        status: String(rec.status ?? 'Selesai').trim().slice(0, 40),
        tanggalSelesai: String(rec.tanggalSelesai ?? '').slice(0, 10),
      };
    })
    .filter((t) => Boolean(t.nama));

  ctxObj.financialTargets = {
    activeCount: activeTargets.length,
    totalActiveCollectedIdr: Math.max(0, Math.round(Number(rawTargets.totalActiveCollectedIdr) || 0)),
    totalActiveTargetIdr: Math.max(0, Math.round(Number(rawTargets.totalActiveTargetIdr) || 0)),
    active: activeTargets,
    completedCount: Math.max(completedTargets.length, Math.round(Number(rawTargets.completedCount) || 0)),
    completed: completedTargets,
  };

  const rawPortfolio = ctxObj.portfolio && typeof ctxObj.portfolio === 'object' && !Array.isArray(ctxObj.portfolio)
    ? { ...(ctxObj.portfolio as Record<string, unknown>) }
    : {};

  const rawHoldings = Array.isArray(rawPortfolio.holdings)
    ? rawPortfolio.holdings
    : (Array.isArray(ctxObj.holdings) ? ctxObj.holdings : []);
  const holdings = rawHoldings
    .filter((h) => h && typeof h === 'object')
    .map((h) => {
      const rec = h as Record<string, unknown>;
      const wPct = Number(rec.weightPct);
      return {
        instrument: String(rec.instrument ?? '').trim(),
        ticker: String(rec.ticker ?? '').trim(),
        qty: Number(rec.qty) || 0,
        modal: Math.round(Number(rec.modal) || 0),
        currentValue: Math.round(Number(rec.currentValue) || 0),
        pnlRp: Math.round(Number(rec.pnlRp) || 0),
        pnlPct: Number(rec.pnlPct) || 0,
        weightPct: Number.isFinite(wPct) && wPct > 0 ? Number(wPct.toFixed(1)) : 0,
      };
    });

  const rawAvailableBalances = Array.isArray(rawPortfolio.availableBalances)
    ? rawPortfolio.availableBalances
    : (Array.isArray(ctxObj.availableBalances) ? ctxObj.availableBalances : []);
  const availableBalances = rawAvailableBalances
    .filter((b) => b && typeof b === 'object')
    .map((b) => {
      const rec = b as Record<string, unknown>;
      const wPct = Number(rec.weightPct);
      return {
        instrument: String(rec.instrument ?? '').trim(),
        label: String(rec.label ?? '').trim(),
        balanceIdr: Math.max(0, Math.round(Number(rec.balanceIdr) || 0)),
        totalEquityIdr: Math.max(0, Math.round(Number(rec.totalEquityIdr) || 0)),
        weightPct: Number.isFinite(wPct) && wPct > 0 ? Number(wPct.toFixed(1)) : 0,
      };
    });

  const rawJournal = Array.isArray(rawPortfolio.recentJournal)
    ? rawPortfolio.recentJournal
    : (Array.isArray(ctxObj.recentJournal) ? ctxObj.recentJournal : []);
  const recentJournal = rawJournal
    .filter((j) => j && typeof j === 'object')
    .slice(0, 30)
    .map((j) => {
      const rec = j as Record<string, unknown>;
      const entry: Record<string, unknown> = {
        date: String(rec.date ?? '').slice(0, 10),
        instrument: String(rec.instrument ?? '').trim(),
        ticker: String(rec.ticker ?? '').trim(),
        action: String(rec.action ?? '').trim() === 'Jual' ? 'Jual' : 'Beli',
        amount: Math.round(Number(rec.amount) || 0),
      };
      if (rec.realizedPnlRp !== undefined && rec.realizedPnlRp !== null && Number.isFinite(Number(rec.realizedPnlRp))) {
        entry.realizedPnlRp = Math.round(Number(rec.realizedPnlRp));
      }
      if (rec.realizedPnlPct !== undefined && rec.realizedPnlPct !== null && Number.isFinite(Number(rec.realizedPnlPct))) {
        entry.realizedPnlPct = Number(rec.realizedPnlPct);
      }
      entry.notes = String(rec.notes ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
      return entry;
    });

  rawPortfolio.holdings = holdings;
  rawPortfolio.availableBalances = availableBalances;
  rawPortfolio.recentJournal = recentJournal;
  ctxObj.portfolio = rawPortfolio;
  delete ctxObj.holdings;
  delete ctxObj.availableBalances;
  delete ctxObj.recentJournal;
  return ctxObj;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function buildModelCandidates(): string[] {
  const configured = (Deno.env.get('GEMINI_MODEL') || '').trim();
  const list: string[] = [];
  // Skip deprecated gemini-2.5-flash so old secret values don't cause failures
  if (configured && configured !== 'gemini-2.5-flash') {
    list.push(configured);
  }
  for (const m of DEFAULT_MODEL_CANDIDATES) {
    if (!list.includes(m)) list.push(m);
  }
  return list;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData?.user) {
      return jsonResponse({ error: 'Sesi login tidak valid atau sudah berakhir. Silakan login ulang di tab Akun.' }, 401);
    }

    const geminiApiKey = (Deno.env.get('GEMINI_API_KEY') || '').trim();
    if (!geminiApiKey) {
      return jsonResponse(
        { error: 'GEMINI_API_KEY belum diisi pada Supabase Edge Functions -> Secrets.' },
        500
      );
    }

    const body = await req.json();
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    const history = Array.isArray(body?.history) ? body.history.slice(-10) : [];
    const imageBase64 = typeof body?.imageBase64 === 'string' && body.imageBase64.length > 0 ? body.imageBase64 : null;
    const imageMimeType = typeof body?.imageMimeType === 'string' && body.imageMimeType.startsWith('image/')
      ? body.imageMimeType
      : 'image/jpeg';
    const context = sanitizeFinancialContext(body?.context);

    if (!message && !imageBase64) {
      return jsonResponse({ error: 'Pesan atau gambar tidak boleh kosong.' }, 400);
    }

    const contextJson = JSON.stringify(context);
    const systemText = `${BASE_SYSTEM_INSTRUCTION}\n\nRingkasan data cashflow & portofolio user saat ini (JSON):\n${contextJson}`;

    const contents: Array<{ role: string; parts: Array<Record<string, unknown>> }> = [];
    const pushTurn = (role: string, parts: Array<Record<string, unknown>>) => {
      if (contents.length === 0 && role !== 'user') {
        return; // Gemini requires contents to begin with a 'user' turn
      }
      const last = contents[contents.length - 1];
      if (last && last.role === role) {
        last.parts.push(...parts);
      } else {
        contents.push({ role, parts });
      }
    };

    for (const turn of history) {
      const role = turn?.role === 'assistant' ? 'model' : 'user';
      const content = typeof turn?.content === 'string' ? turn.content.trim() : '';
      if (!content) continue;
      pushTurn(role, [{ text: content }]);
    }

    const currentParts: Array<Record<string, unknown>> = [];
    if (imageBase64) {
      currentParts.push({
        inlineData: {
          mimeType: imageMimeType,
          data: imageBase64,
        },
      });
    }
    currentParts.push({
      text: message || 'Tolong baca gambar ini dan ekstrak detail transaksinya.',
    });
    pushTurn('user', currentParts);

    const reqBody = JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemText }],
      },
      contents,
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });

    const models = buildModelCandidates();
    let geminiRes: Response | null = null;
    let lastStatus = 503;
    let lastErrText = '';
    let usedModel = models[0];

    for (let i = 0; i < models.length; i++) {
      const candidateModel = models[i];
      usedModel = candidateModel;
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidateModel)}:generateContent`;

      const res = await fetch(geminiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiApiKey,
        },
        body: reqBody,
      });

      if (res.ok) {
        geminiRes = res;
        break;
      }

      lastStatus = res.status;
      lastErrText = await res.text();
      console.error(`[chat-assistant] Model ${candidateModel} failed (${res.status}):`, lastErrText);

      const isInvalidKey =
        res.status === 401 ||
        res.status === 403 ||
        (res.status === 400 && /API_KEY_INVALID|API key not valid|API key expired/i.test(lastErrText));

      if (isInvalidKey) {
        break; // API key issue won't succeed on fallback models
      }

      const shouldFallback =
        res.status === 429 ||
        res.status === 503 ||
        res.status === 404 ||
        res.status === 500 ||
        res.status === 502 ||
        res.status === 504;

      if (!shouldFallback) {
        break;
      }

      if (i < models.length - 1) {
        await new Promise((r) => setTimeout(r, 650));
      }
    }

    if (!geminiRes) {
      let friendly = `Layanan AI sedang sibuk (HTTP ${lastStatus}). Coba beberapa saat lagi.`;
      if (
        lastStatus === 401 ||
        lastStatus === 403 ||
        /API_KEY_INVALID|API key not valid|API key expired|leaked/i.test(lastErrText)
      ) {
        friendly = `API Key Gemini tidak valid atau ditolak (HTTP ${lastStatus}). Buat API Key baru di Google AI Studio lalu perbarui GEMINI_API_KEY di Supabase Edge Functions -> Secrets.`;
      } else if (lastStatus === 429) {
        friendly = 'Batas kuota Gemini API tercapai (HTTP 429). Tunggu sekitar 30-60 detik lalu coba lagi, atau cek kuota API Key di Google AI Studio.';
      } else if (lastStatus === 404) {
        friendly = `Model AI (${usedModel}) tidak ditemukan (HTTP 404). Hapus secret GEMINI_MODEL di Supabase jika pernah diatur manual.`;
      } else if (lastStatus === 400) {
        friendly = 'Permintaan atau gambar tidak dapat diproses oleh AI (HTTP 400). Coba ulangi atau unggah gambar yang lebih jelas.';
      }
      return jsonResponse({ error: friendly }, 502);
    }

    const geminiData = await geminiRes.json();
    const parts = geminiData?.candidates?.[0]?.content?.parts;
    let rawText = '';
    if (Array.isArray(parts)) {
      for (const p of parts) {
        if (p && !p.thought && typeof p.text === 'string' && p.text.trim()) {
          rawText = p.text;
          break;
        }
      }
      if (!rawText && typeof parts[0]?.text === 'string') {
        rawText = parts[0].text;
      }
    }

    let parsed: {
      reply?: string;
      transaction?: Record<string, unknown> | null;
      transactions?: Array<Record<string, unknown>>;
    } = {};

    try {
      parsed = JSON.parse(rawText);
    } catch {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          parsed = JSON.parse(jsonMatch[0]);
        } catch {
          parsed = { reply: rawText || 'Maaf, saya belum bisa memproses respons AI.', transactions: [] };
        }
      } else {
        parsed = { reply: rawText || 'Maaf, saya belum bisa memproses respons AI.', transactions: [] };
      }
    }

    const isGenericIncome = (val: unknown): boolean => {
      const s = String(val ?? '').trim();
      if (!s) return true;
      return /^(pemasukan|income|uang\s*masuk|transfer\s*masuk|dana\s*masuk|pendapatan|lainnya|other|-)$/i.test(s);
    };

    const matchIncomePos = (text: string): string | null => {
      if (/\b(gaji|gajian|salary|payroll|upah)\b/i.test(text)) return 'Gaji Bulanan';
      if (/\b(bonus|thr|insentif)\b/i.test(text)) return 'Bonus';
      if (/\b(dividen|dividend)\b/i.test(text)) return 'Dividen';
      if (/\b(side|freelance|proyek|project|sampingan|komisi)\b/i.test(text)) return 'Side';
      if (/\b(hadiah|kado|gift|angpao)\b/i.test(text)) return 'Hadiah';
      if (/\b(cashback)\b/i.test(text)) return 'Cashback';
      return null;
    };

    const parseIdrAmount = (text: string): number => {
      const unitMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(jt|juta|rb|ribu|k)\b/i);
      if (unitMatch) {
        const num = parseFloat(unitMatch[1].replace(',', '.'));
        const unit = unitMatch[2].toLowerCase();
        if (Number.isFinite(num) && num > 0) {
          return Math.round(num * (unit.startsWith('j') ? 1_000_000 : 1_000));
        }
      }
      const plainMatch = text.match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{5,})\b/i);
      if (plainMatch) {
        const cleaned = parseInt(plainMatch[1].replace(/[.,]/g, ''), 10);
        if (Number.isFinite(cleaned) && cleaned > 0) return cleaned;
      }
      return 0;
    };

    const todayStr = typeof (context as Record<string, unknown>)?.today === 'string' &&
      /^\d{4}-\d{2}-\d{2}/.test(String((context as Record<string, unknown>).today))
      ? String((context as Record<string, unknown>).today).slice(0, 10)
      : new Date().toISOString().slice(0, 10);

    const activeTargets: SanitizedFinancialTarget[] = Array.isArray(
      (context.financialTargets as Record<string, unknown> | undefined)?.active
    )
      ? ((context.financialTargets as Record<string, unknown>).active as SanitizedFinancialTarget[])
      : [];

    const hasAssetOrExpenseVerb = /\b(beli|buy|topup|top\s*up|bayar|jajan|makan|minum|parkir|ongkir|tagihan|saham|bbca|bmri|bbri|tlkm|btc|bitcoin|etf|voo|qqq|emas|gold|rdpu|obligasi|sbn|usd|setor|nabung|tabung|menabung|cicil|nyicil|mencicil)\b/i;
    const hasGoalDepositVerb = /\b(setor|nabung|tabung|menabung|cicil|nyicil|mencicil|sisihkan|top\s*up|topup|alokasi(?:kan)?|tambah)\b/i;
    const hasExplicitPortfolioAsset = /\b(saham|bbca|bmri|bbri|tlkm|bni|bbni|asii|goto|antm|btc|bitcoin|eth|kripto|crypto|etf|voo|qqq|vti|schd|spy|nvda|aapl|msft|tsla|emas|gold|antam|obligasi|sbn|ori|sbr|usd\s*cash|dana\s*darurat)\b/i;

    const sanitizeTx = (raw: Record<string, unknown>): Record<string, unknown> => {
      const tx = { ...raw };
      const rawType = String(tx.type ?? tx.tx_type ?? '').toLowerCase().trim();
      let txType: 'income' | 'expense' | 'asset_buy' | 'setor_target' =
        (rawType === 'income' || rawType === 'pemasukan' || rawType === 'uang_masuk' || rawType === 'transfer_masuk')
          ? 'income'
          : ((rawType === 'setor_target' || rawType === 'goal_deposit' || rawType === 'target_deposit' || rawType === 'goal' || rawType === 'target')
            ? 'setor_target'
            : ((rawType === 'asset_buy' || rawType === 'beli_aset' || rawType === 'buy' || rawType === 'asset' || rawType === 'investasi')
              ? 'asset_buy'
              : 'expense'));

      const combinedItemText = [tx.category, tx.item_name, tx.note, tx.notes].map((v) => String(v ?? '')).join(' ');

      // HIGHEST-PRIORITY GUARD: never let a deposit/installment to an active Financial Target be misrouted as asset_buy (even if its instrument is RDPU or Bonds) or expense
      if (txType !== 'income' && txType !== 'setor_target' && activeTargets.length > 0) {
        const directTargetMatch =
          matchActiveFinancialTarget(String(tx.goal_id ?? tx.goalId ?? ''), activeTargets) ||
          matchActiveFinancialTarget(String(tx.item_name ?? tx.target_name ?? ''), activeTargets) ||
          matchActiveFinancialTarget(String(tx.note ?? tx.notes ?? ''), activeTargets);
        const msgTargetMatch = !imageBase64 ? matchActiveFinancialTarget(message, activeTargets) : null;
        const txInstLower = String(tx.instrument ?? '').trim().toLowerCase();
        const isYieldGoalAssetBuy = txType === 'asset_buy' && (txInstLower === 'rdpu' || txInstLower === 'bonds');
        if (
          directTargetMatch ||
          (msgTargetMatch && !hasExplicitPortfolioAsset.test(combinedItemText) && (isYieldGoalAssetBuy || hasGoalDepositVerb.test(message)))
        ) {
          txType = 'setor_target';
        }
      }

      // Guard: never let a pure income message (e.g. "gaji 8 juta") be misclassified as asset_buy/USD Cash
      if (txType !== 'income' && txType !== 'setor_target' && !hasAssetOrExpenseVerb.test(message) && !hasAssetOrExpenseVerb.test(combinedItemText)) {
        if (matchIncomePos(combinedItemText) || (!imageBase64 && matchIncomePos(message))) {
          txType = 'income';
        }
      }

      const amountVal = Number(tx.total_amount ?? tx.amount ?? tx.total_idr ?? 0);
      const safeAmount = Number.isFinite(amountVal) && amountVal > 0 ? Math.round(amountVal) : 0;
      const noteVal = String(tx.note ?? tx.notes ?? '').trim();

      tx.type = txType;
      tx.total_amount = safeAmount;
      tx.amount = safeAmount;
      tx.note = noteVal;
      tx.notes = noteVal;
      if (!tx.date || !/^\d{4}-\d{2}-\d{2}/.test(String(tx.date))) {
        tx.date = todayStr;
      }

      if (txType === 'income') {
        const primary = String(tx.category ?? '').trim();
        const itemName = String(tx.item_name ?? '').trim();
        let posName = '';
        if (!isGenericIncome(primary)) {
          posName = matchIncomePos(primary) || primary;
        } else if (!isGenericIncome(itemName)) {
          posName = matchIncomePos(itemName) || itemName;
        } else {
          posName = matchIncomePos(noteVal) || matchIncomePos(message) || 'Gaji Bulanan';
        }
        tx.category = posName;
        tx.item_name = posName;
        tx.currency = 'IDR';
        delete tx.instrument;
      } else if (txType === 'setor_target') {
        const goalQuery = String(tx.goal_id ?? tx.goalId ?? tx.item_name ?? tx.target_name ?? '').trim();
        const matched =
          matchActiveFinancialTarget(goalQuery, activeTargets) ||
          matchActiveFinancialTarget(String(tx.item_name ?? ''), activeTargets) ||
          matchActiveFinancialTarget(noteVal, activeTargets) ||
          matchActiveFinancialTarget(message, activeTargets);
        if (matched) {
          tx.goal_id = matched.id;
          tx.item_name = matched.nama;
          tx.instrument = matched.instrumen;
        } else {
          tx.goal_id = String(tx.goal_id ?? tx.goalId ?? '').trim();
          tx.item_name = String(tx.item_name ?? tx.target_name ?? 'Target Keuangan').trim();
        }
        tx.category = 'Target';
        tx.quantity = 1;
        tx.unit = 'setoran';
        tx.currency = 'IDR';
      } else if (txType === 'expense') {
        const rawCat = String(tx.category ?? '').trim();
        const rawItem = String(tx.item_name ?? '').trim();
        const normalizedCat = normalizeExpenseCategory(rawCat, `${rawItem} ${noteVal} ${message}`);
        const rawCatLow = rawCat.toLowerCase().replace(/\s+/g, ' ');
        const isRawCatSpecificItem =
          Boolean(rawCat) &&
          !EXPENSE_CATEGORY_LOOKUP.has(rawCatLow) &&
          !LEGACY_EXPENSE_CATEGORY_ALIASES.has(rawCatLow);

        tx.category = normalizedCat;
        if (!rawItem && isRawCatSpecificItem) {
          tx.item_name = rawCat;
        }
        if (!noteVal && isRawCatSpecificItem) {
          tx.note = rawCat;
          tx.notes = rawCat;
        }
        tx.currency = 'IDR';
      }

      return tx;
    };

    const txList: Array<Record<string, unknown>> = [];
    if (Array.isArray(parsed.transactions)) {
      for (const item of parsed.transactions) {
        if (item && typeof item === 'object') txList.push(sanitizeTx(item));
      }
    } else if (parsed.transaction && typeof parsed.transaction === 'object') {
      txList.push(sanitizeTx(parsed.transaction));
    }

    // Fallback 1: if Gemini returned no transactions for a clear direct goal deposit/installment like "cicil samsung s23 ultra 100k"
    const isGoalQuestionLike = /\?|\b(berapa|apa|bagaimana|gimana|cukup|gak|nggak|tidak|bisa|progres|progress|analisis|analisa|ringkasan|laporan)\b/i.test(message);
    if (txList.length === 0 && !imageBase64 && message && !isGoalQuestionLike && hasGoalDepositVerb.test(message) && activeTargets.length > 0) {
      const detectedAmt = parseIdrAmount(message);
      const matchedTarget = matchActiveFinancialTarget(message, activeTargets);
      if (matchedTarget && detectedAmt > 0) {
        txList.push({
          type: 'setor_target',
          date: todayStr,
          goal_id: matchedTarget.id,
          item_name: matchedTarget.nama,
          category: 'Target',
          instrument: matchedTarget.instrumen,
          quantity: 1,
          unit: 'setoran',
          amount: detectedAmt,
          total_amount: detectedAmt,
          currency: 'IDR',
          note: '',
          notes: '',
        });
      }
    }

    // Fallback 2: if Gemini returned no transactions for a clear direct income entry like "gaji 5 juta"
    const isQuestionLike = /\?|\b(berapa|apa|bagaimana|gimana|analisis|analisa|ringkasan|laporan|total|rata|banding|persen|target|sisa)\b/i.test(message);
    if (txList.length === 0 && !imageBase64 && message && !isQuestionLike && !hasAssetOrExpenseVerb.test(message)) {
      const detectedPos = matchIncomePos(message);
      const detectedAmt = parseIdrAmount(message);
      if (detectedPos && detectedAmt > 0) {
        txList.push({
          type: 'income',
          date: todayStr,
          item_name: detectedPos,
          category: detectedPos,
          amount: detectedAmt,
          total_amount: detectedAmt,
          currency: 'IDR',
          note: message,
          notes: message,
        });
      }
    }

    return jsonResponse({
      reply: typeof parsed.reply === 'string' && parsed.reply.trim()
        ? parsed.reply.trim()
        : 'Berikut hasil analisis dari pesanmu.',
      transactions: txList,
      transaction: txList[0] ?? null,
      model: usedModel,
    });
  } catch (err) {
    console.error('[chat-assistant] Unexpected error:', err);
    return jsonResponse({ error: 'Terjadi kesalahan internal pada server Asisten AI.' }, 500);
  }
});
