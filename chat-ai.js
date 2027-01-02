/* ==========================================================================
   GrowFlow — GrowFlow AI Assistant UI & Transaction Confirmation Module
   Calls Supabase Edge Function `chat-assistant` securely (no API keys in client).
   ========================================================================== */

(function (global) {
  'use strict';

  const EDGE_FUNCTION_NAME = 'chat-assistant';
  const MAX_HISTORY_TURNS = 12;
  const MAX_IMAGE_DIM = 1280;
  const IMAGE_QUALITY = 0.82;

  const QUICK_PROMPTS = [
    'Pengeluaran terbesar bulan ini?',
    'Aset mana yang paling stabil?',
    'Ringkasan arus kas & porsi investasi'
  ];

  const ASSET_INSTRUMENTS = [
    'Saham ID',
    'US Stock',
    'US ETF',
    'BTC',
    'Gold',
    'RDPU',
    'Bonds',
    'USD Cash',
    'Dana Darurat'
  ];

  const EXPENSE_CATEGORIES = [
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
    'Lainnya'
  ];

  const EXPENSE_CATEGORY_LOOKUP = new Map(
    EXPENSE_CATEGORIES.map((c) => [c.toLowerCase(), c])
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
    'expense'
  ]);

  function normalizeExpenseCategory(rawCategory, fallbackContext) {
    const raw = String(rawCategory || '').trim();
    const tryMatch = (text) => {
      const s = String(text || '').trim();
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

  const INCOME_QUICK_PILLS = [
    'Gaji Bulanan',
    'Bonus',
    'Side',
    'Dividen'
  ];

  const INCOME_POS_OPTIONS = [
    'Gaji Bulanan',
    'Bonus',
    'Side',
    'Dividen',
    'Hadiah',
    'Cashback'
  ];

  const MONTH_SHORT_ID = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
  ];

  let hooks = {
    getSupabase: () => null,
    getUser: () => null,
    getAccessProfile: () => ({
      role: 'user',
      plan: 'free',
      effective_plan: 'free',
      pro_expires_at: null,
      ai_suspended: false,
      pro_daily_ai_limit: 20,
      ai_used_today: 0,
      ai_remaining_today: 20
    }),
    getFinancialContext: () => ({}),
    getInstrumentBalance: () => ({ availableIdr: 0, allocatedIdr: 0 }),
    getActiveFinancialGoals: () => [],
    getRealSisaKas: () => 0,
    saveIncomeTransaction: async () => ({ ok: false, error: 'Handler belum siap' }),
    saveExpenseTransaction: async () => ({ ok: false, error: 'Handler belum siap' }),
    saveAssetTransaction: async () => ({ ok: false, error: 'Handler belum siap' }),
    saveGoalDepositTransaction: async () => ({ ok: false, error: 'Handler belum siap' }),
    formatRp: (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID'),
    escapeHtml: (s) => String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;'),
    getUsdRate: () => 16000,
    onGoToHome: () => {},
    onGoToCashflow: () => {},
    onGoToAccount: () => {},
    onOpenUpgradeModal: () => {},
    onQuotaUpdated: () => {},
    onRefreshAccessProfile: () => {}
  };

  const chatState = {
    messages: [], // { id, role: 'user'|'assistant', text, imageDataUrl, timestamp, isError, transaction }
    pendingImage: null, // { dataUrl, base64, mimeType, fileName, sizeLabel }
    draftText: '',
    isSending: false,
    activeUserId: undefined,
    sessionEpoch: 0,
    dailyQuota: null // { used, limit, remaining }
  };

  function getCurrentUserId() {
    const user = hooks.getUser ? hooks.getUser() : null;
    return user && user.id ? String(user.id) : null;
  }

  function resetChatState(options) {
    const opts = options || {};
    chatState.sessionEpoch += 1;
    chatState.messages = [];
    chatState.pendingImage = null;
    chatState.draftText = '';
    chatState.isSending = false;
    chatState.dailyQuota = null;
    if (Object.prototype.hasOwnProperty.call(opts, 'userId')) {
      chatState.activeUserId = opts.userId ? String(opts.userId) : null;
    } else {
      chatState.activeUserId = getCurrentUserId();
    }
    if (opts.render !== false) {
      render();
    }
  }

  function syncActiveUser(nextUserId) {
    const resolvedId = arguments.length > 0
      ? (nextUserId ? String(nextUserId) : null)
      : getCurrentUserId();
    if (chatState.activeUserId === undefined) {
      chatState.activeUserId = resolvedId;
      return false;
    }
    if (chatState.activeUserId !== resolvedId) {
      resetChatState({ userId: resolvedId, render: false });
      return true;
    }
    return false;
  }

  function uid() {
    return 'ai_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatTimeNow() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function formatDateId(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(String(iso))) return iso || '-';
    const parts = String(iso).slice(0, 10).split('-');
    const y = parts[0];
    const m = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
    const day = parseInt(parts[2], 10);
    return `${day} ${MONTH_SHORT_ID[m]} ${y}`;
  }

  function defaultUnitForInstrument(instrument) {
    const map = {
      'Saham ID': 'Lot',
      'US Stock': 'Shares',
      'US ETF': 'Shares',
      'BTC': 'BTC',
      'Gold': 'Gram',
      'USD Cash': 'USD',
      'RDPU': 'Unit',
      'Bonds': 'Unit',
      'Dana Darurat': 'Unit'
    };
    return map[instrument] || 'Unit';
  }

  function normalizeInstrument(raw) {
    const str = String(raw || '').trim();
    if (!str) return 'Saham ID';
    const lower = str.toLowerCase();
    const exact = ASSET_INSTRUMENTS.find((a) => a.toLowerCase() === lower);
    if (exact) return exact;
    if (lower.includes('btc') || lower.includes('bitcoin') || lower.includes('kripto') || lower.includes('crypto')) return 'BTC';
    if (lower.includes('etf')) return 'US ETF';
    if (lower.includes('us') && (lower.includes('stock') || lower.includes('saham'))) return 'US Stock';
    if (lower.includes('saham') || lower.includes('idx') || lower.includes('ihsg')) return 'Saham ID';
    if (lower.includes('emas') || lower.includes('gold')) return 'Gold';
    if (lower.includes('rdpu') || lower.includes('reksa')) return 'RDPU';
    if (lower.includes('bond') || lower.includes('obligasi') || lower.includes('sbn') || lower.includes('ori') || lower.includes('sbr')) return 'Bonds';
    if (lower.includes('usd') || lower.includes('dolar')) return 'USD Cash';
    if (lower.includes('darurat')) return 'Dana Darurat';
    return 'Saham ID';
  }

  function isUsdAssetInstrument(instrument) {
    return instrument === 'US Stock' || instrument === 'US ETF' || instrument === 'USD Cash';
  }

  function isUsdAssetTx(tx) {
    return Boolean(tx && tx.type === 'asset_buy' && isUsdAssetInstrument(tx.categoryOrInstrument));
  }

  function formatUsd(val, maxDec) {
    const num = Number(val) || 0;
    const dec = typeof maxDec === 'number' ? maxDec : 2;
    const sign = num < 0 ? '-' : '';
    return sign + '$' + Math.abs(num).toLocaleString('en-US', {
      minimumFractionDigits: Math.min(2, dec),
      maximumFractionDigits: dec
    });
  }

  function parseFlexibleUsdNumber(rawStr) {
    const s = String(rawStr || '').trim().replace(/\s+/g, '');
    if (!s) return NaN;
    const hasComma = s.includes(',');
    const hasDot = s.includes('.');
    let normalized = s;
    if (hasComma && hasDot) {
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
        normalized = s.replace(/\./g, '').replace(',', '.');
      } else {
        normalized = s.replace(/,/g, '');
      }
    } else if (hasComma) {
      const parts = s.split(',');
      if (parts.length === 2 && parts[1].length >= 1 && parts[1].length <= 2) {
        normalized = parts[0] + '.' + parts[1];
      } else {
        normalized = s.replace(/,/g, '');
      }
    }
    const n = parseFloat(normalized);
    return isFinite(n) ? n : NaN;
  }

  function extractMatchingUsdFromText(text, approxInt) {
    const str = String(text || '');
    if (!str) return null;
    const re = /(?:\$\s*(\d[\d.,]*)|\bUSD\s*(\d[\d.,]*)|(\d[\d.,]*)\s*USD\b)/gi;
    let m;
    while ((m = re.exec(str)) !== null) {
      const token = m[1] || m[2] || m[3] || '';
      const val = parseFlexibleUsdNumber(token);
      if (!isFinite(val) || val <= 0) continue;
      if (approxInt > 0) {
        if (Math.round(val) === approxInt && !Number.isInteger(val)) {
          return Math.round(val * 10000) / 10000;
        }
      } else if (val < 0.5) {
        return Math.round(val * 10000) / 10000;
      }
    }
    return null;
  }

  function isGenericIncomeLabel(raw) {
    const str = String(raw || '').trim();
    if (!str) return true;
    return /^(pemasukan|income|uang\s*masuk|transfer\s*masuk|dana\s*masuk|pendapatan|lainnya|other|-)$/i.test(str);
  }

  function matchIncomeKeyword(text) {
    const str = String(text || '').trim();
    if (!str) return null;
    if (/\b(gaji|gajian|salary|payroll|upah)\b/i.test(str)) return 'Gaji Bulanan';
    if (/\b(bonus|thr|insentif)\b/i.test(str)) return 'Bonus';
    if (/\b(dividen|dividend)\b/i.test(str)) return 'Dividen';
    if (/\b(side|freelance|proyek|project|sampingan|komisi)\b/i.test(str)) return 'Side';
    if (/\b(hadiah|kado|gift|angpao)\b/i.test(str)) return 'Hadiah';
    if (/\b(cashback)\b/i.test(str)) return 'Cashback';
    return null;
  }

  function normalizeIncomePos(rawPrimary, rawItemName, rawNote, userHint) {
    const primary = String(rawPrimary || '').trim();
    const itemName = String(rawItemName || '').trim();
    const note = String(rawNote || '').trim();
    const hint = String(userHint || '').trim();

    // 1. If primary pos/category is specific (not generic "Pemasukan"/"Income")
    if (!isGenericIncomeLabel(primary)) {
      const matched = matchIncomeKeyword(primary);
      return matched || primary;
    }

    // 2. Fall back to item_name if specific
    if (!isGenericIncomeLabel(itemName)) {
      const matched = matchIncomeKeyword(itemName);
      return matched || itemName;
    }

    // 3. Infer from note or user's original message when AI returned generic label
    const fromNote = matchIncomeKeyword(note);
    if (fromNote) return fromNote;

    const fromHint = matchIncomeKeyword(hint);
    if (fromHint) return fromHint;

    return 'Gaji Bulanan';
  }

  const HAS_ASSET_OR_EXPENSE_VERB_RE = /\b(beli|buy|topup|top\s*up|bayar|jajan|makan|minum|parkir|ongkir|tagihan|saham|bbca|bmri|bbri|tlkm|btc|bitcoin|etf|voo|qqq|emas|gold|rdpu|obligasi|sbn|usd|setor|nabung|tabung|menabung|cicil|nyicil|mencicil)\b/i;
  const HAS_GOAL_DEPOSIT_VERB_RE = /\b(setor|nabung|tabung|menabung|cicil|nyicil|mencicil|sisihkan|top\s*up|topup|alokasi(?:kan)?|tambah)\b/i;
  const HAS_EXPLICIT_PORTFOLIO_ASSET_RE = /\b(saham|bbca|bmri|bbri|tlkm|bni|bbni|asii|goto|antm|btc|bitcoin|eth|kripto|crypto|etf|voo|qqq|vti|schd|spy|nvda|aapl|msft|tsla|emas|gold|antam|obligasi|sbn|ori|sbr|usd\s*cash|dana\s*darurat)\b/i;

  const MONTH_FULL_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  function getCurrentMonthLabelId() {
    const d = new Date();
    return `${MONTH_FULL_ID[d.getMonth()] || MONTH_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
  }

  function getActiveGoalsList() {
    if (typeof hooks.getActiveFinancialGoals !== 'function') return [];
    const list = hooks.getActiveFinancialGoals();
    return Array.isArray(list) ? list : [];
  }

  function matchActiveGoalFlexible(queryOrId, activeGoals) {
    const list = Array.isArray(activeGoals) ? activeGoals : getActiveGoalsList();
    if (!list.length) return null;
    const raw = String(queryOrId || '').trim();
    if (!raw) return null;
    const norm = raw.toLowerCase().replace(/\s+/g, ' ');

    const byId = list.find((g) => g && g.id && String(g.id) === raw);
    if (byId) return byId;

    const byExact = list.find((g) => g && String(g.name || g.nama || '').trim().toLowerCase().replace(/\s+/g, ' ') === norm);
    if (byExact) return byExact;

    const stopWords = new Set(['target', 'keuangan', 'ke', 'untuk', 'buat', 'setor', 'nabung', 'tabung', 'menabung', 'cicil', 'nyicil', 'mencicil', 'cicilan', 'bayar', 'alokasi', 'alokasikan', 'topup', 'top', 'up', 'tambah', 'dana', 'rp', 'rupiah', 'rb', 'ribu', 'jt', 'juta', 'k']);
    const stripped = norm
      .replace(/(?:rp\.?\s*)?\d+(?:[.,]\d+)?\s*(?:jt|juta|rb|ribu|k)?\b/gi, ' ')
      .replace(/[^a-z0-9\s]/gi, ' ')
      .split(/\s+/)
      .filter((tok) => tok && !stopWords.has(tok))
      .join(' ')
      .trim();

    const candidates = [stripped, norm].filter((q) => q.length >= 2);
    let best = null;
    let bestScore = 0;

    list.forEach((g) => {
      if (!g) return;
      const gName = String(g.name || g.nama || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (!gName) return;
      const gTokens = gName.replace(/[^a-z0-9\s]/gi, ' ').split(/\s+/).filter((tok) => tok.length >= 2);
      let score = 0;

      candidates.forEach((q) => {
        if (gName === q) {
          score = Math.max(score, 100);
        } else if (gName.includes(q)) {
          score = Math.max(score, 80 + Math.min(15, q.length));
        } else if (q.includes(gName)) {
          score = Math.max(score, 75 + Math.min(15, gName.length));
        } else {
          const qTokens = q.split(/\s+/).filter((tok) => tok.length >= 2);
          if (qTokens.length > 0 && qTokens.every((qt) => gName.includes(qt))) {
            score = Math.max(score, 65 + Math.min(10, qTokens.length * 3));
          } else if (gTokens.length > 0) {
            const hits = gTokens.filter((gt) => q.includes(gt));
            if (hits.length >= Math.min(2, gTokens.length) || (hits.length === 1 && hits[0].length >= 3 && gTokens.length <= 2)) {
              score = Math.max(score, 40 + hits.length * 10);
            }
          }
        }
      });

      if (score > bestScore) {
        bestScore = score;
        best = g;
      }
    });

    return bestScore >= 50 ? best : null;
  }

  function parseIdrAmountFromText(text) {
    const str = String(text || '').trim();
    if (!str) return 0;
    const unitMatch = str.match(/(\d+(?:[.,]\d+)?)\s*(jt|juta|rb|ribu|k)\b/i);
    if (unitMatch) {
      const num = parseFloat(unitMatch[1].replace(',', '.'));
      const unit = unitMatch[2].toLowerCase();
      if (isFinite(num) && num > 0) {
        return Math.round(num * (unit.startsWith('j') ? 1000000 : 1000));
      }
    }
    const plainMatch = str.match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{5,})\b/i);
    if (plainMatch) {
      const cleaned = parseInt(plainMatch[1].replace(/[.,]/g, ''), 10);
      if (isFinite(cleaned) && cleaned > 0) return cleaned;
    }
    return 0;
  }

  function formatGoalInstLabel(raw) {
    const v = String(raw || '').trim().toLowerCase();
    if (v === 'rdpu') return 'RDPU';
    if (v === 'bonds' || v === 'bond' || v === 'obligasi' || v === 'sbn') return 'Bonds';
    return 'Cash';
  }

  function parseDirectGoalDepositFallback(userText) {
    const str = String(userText || '').trim();
    if (!str) return null;
    if (/\?|\b(berapa|apa|bagaimana|gimana|cukup|gak|nggak|tidak|bisa|progres|progress|analisis|analisa|ringkasan|laporan)\b/i.test(str)) {
      return null;
    }
    if (!HAS_GOAL_DEPOSIT_VERB_RE.test(str)) return null;
    const activeGoals = getActiveGoalsList();
    if (!activeGoals.length) return null;
    const amt = parseIdrAmountFromText(str);
    if (amt <= 0) return null;
    const matched = matchActiveGoalFlexible(str, activeGoals);
    if (!matched) return null;
    return normalizeTransaction({
      type: 'setor_target',
      date: todayIso(),
      goal_id: matched.id,
      item_name: matched.name,
      category: 'Target',
      instrument: formatGoalInstLabel(matched.instrument),
      quantity: 1,
      unit: 'setoran',
      amount: amt,
      total_amount: amt,
      currency: 'IDR',
      note: ''
    }, str);
  }

  function parseDirectIncomeFallback(userText) {
    const str = String(userText || '').trim();
    if (!str) return null;
    if (/\?|\b(berapa|apa|bagaimana|gimana|analisis|analisa|ringkasan|laporan|total|rata|banding|persen|target|sisa)\b/i.test(str)) {
      return null;
    }
    if (HAS_ASSET_OR_EXPENSE_VERB_RE.test(str)) return null;
    const pos = matchIncomeKeyword(str);
    const amt = parseIdrAmountFromText(str);
    if (!pos || amt <= 0) return null;
    return normalizeTransaction({
      type: 'income',
      date: todayIso(),
      item_name: pos,
      category: pos,
      amount: amt,
      total_amount: amt,
      currency: 'IDR',
      note: str
    }, str);
  }

  function normalizeTransaction(raw, userHint, options) {
    if (!raw || typeof raw !== 'object') return null;
    const opts = options || {};
    const rawType = String(raw.type || raw.tx_type || '').toLowerCase().trim();
    let type = 'expense';
    if (rawType === 'income' || rawType === 'pemasukan' || rawType === 'uang_masuk' || rawType === 'transfer_masuk') {
      type = 'income';
    } else if (rawType === 'setor_target' || rawType === 'goal_deposit' || rawType === 'target_deposit' || rawType === 'goal' || rawType === 'target') {
      type = 'setor_target';
    } else if (rawType === 'asset_buy' || rawType === 'beli_aset' || rawType === 'buy' || rawType === 'asset' || rawType === 'investasi') {
      type = 'asset_buy';
    } else {
      type = 'expense';
    }

    const rawItemName = String(raw.item_name || raw.target_name || raw.ticker || raw.name || raw.merchant || '').trim();
    let note = String(raw.note ?? raw.notes ?? '').trim();
    const combinedText = [raw.category, raw.pos, rawItemName, note].filter(Boolean).join(' ');
    const hintText = String(userHint || '').trim();
    const replyText = String(opts.replyText || '').trim();
    const isSingleTx = Boolean(opts.singleTx);
    const activeGoals = getActiveGoalsList();

    // HIGHEST-PRIORITY GUARD: never let a deposit/installment to an active Financial Target be misrouted as asset_buy (even for RDPU or Bonds targets) or expense
    if (type !== 'income' && type !== 'setor_target' && activeGoals.length > 0) {
      const directTargetMatch =
        matchActiveGoalFlexible(raw.goal_id || raw.goalId, activeGoals) ||
        matchActiveGoalFlexible(rawItemName, activeGoals) ||
        matchActiveGoalFlexible(note, activeGoals);
      const hintTargetMatch = matchActiveGoalFlexible(hintText, activeGoals);
      const rawInstLower = String(raw.instrument || raw.asset_name || raw.category || '').trim().toLowerCase();
      const isYieldGoalAssetBuy = type === 'asset_buy' && (rawInstLower === 'rdpu' || rawInstLower === 'bonds');
      if (
        directTargetMatch ||
        (hintTargetMatch && !HAS_EXPLICIT_PORTFOLIO_ASSET_RE.test(combinedText) && (isYieldGoalAssetBuy || HAS_GOAL_DEPOSIT_VERB_RE.test(hintText)))
      ) {
        type = 'setor_target';
      }
    }

    // Guard: prevent pure income inputs (e.g. "gaji 8 juta") from being misclassified as asset_buy (USD Cash) or expense
    if (type !== 'income' && type !== 'setor_target' && !HAS_ASSET_OR_EXPENSE_VERB_RE.test(combinedText) && !HAS_ASSET_OR_EXPENSE_VERB_RE.test(hintText)) {
      if (matchIncomeKeyword(combinedText) || matchIncomeKeyword(hintText)) {
        type = 'income';
      }
    }

    const isIncome = type === 'income';
    const isAsset = type === 'asset_buy';
    const isGoal = type === 'setor_target';
    const date = /^\d{4}-\d{2}-\d{2}/.test(String(raw.date || raw.tx_date || ''))
      ? String(raw.date || raw.tx_date).slice(0, 10)
      : todayIso();

    let goalId = '';
    let matchedGoal = null;
    if (isGoal) {
      matchedGoal =
        matchActiveGoalFlexible(raw.goal_id || raw.goalId, activeGoals) ||
        matchActiveGoalFlexible(rawItemName, activeGoals) ||
        matchActiveGoalFlexible(note, activeGoals) ||
        matchActiveGoalFlexible(hintText, activeGoals);
      goalId = matchedGoal ? String(matchedGoal.id || '') : String(raw.goal_id || raw.goalId || '').trim();
    }

    const rawExpenseCategory = String(raw.category || raw.instrument || '').trim();
    const categoryOrInstrument = isIncome
      ? normalizeIncomePos(raw.category || raw.pos, rawItemName, note, hintText)
      : (isGoal
        ? (matchedGoal
          ? formatGoalInstLabel(matchedGoal.instrument)
          : formatGoalInstLabel(raw.instrument))
        : (isAsset
          ? normalizeInstrument(raw.instrument || raw.asset_name || raw.category)
          : normalizeExpenseCategory(rawExpenseCategory, [rawItemName, note, hintText].filter(Boolean).join(' '))));

    const rawExpCatLow = rawExpenseCategory.toLowerCase().replace(/\s+/g, ' ');
    const isRawExpCatSpecificItem =
      !isIncome && !isGoal && !isAsset &&
      Boolean(rawExpenseCategory) &&
      !EXPENSE_CATEGORY_LOOKUP.has(rawExpCatLow) &&
      !LEGACY_EXPENSE_CATEGORY_ALIASES.has(rawExpCatLow);

    const itemName = isIncome
      ? categoryOrInstrument
      : (isGoal
        ? (matchedGoal ? String(matchedGoal.name || '') : (rawItemName || 'Target Keuangan'))
        : (rawItemName || (isRawExpCatSpecificItem ? rawExpenseCategory : categoryOrInstrument)));
    if (!isIncome && !isGoal && !isAsset && !note && isRawExpCatSpecificItem) {
      note = rawExpenseCategory;
    }
    const quantityNum = Number(raw.quantity ?? raw.lot ?? raw.qty ?? 1);
    let quantity = isGoal ? 1 : (isFinite(quantityNum) && quantityNum > 0 ? quantityNum : 1);
    let unit = isGoal
      ? 'setoran'
      : String(raw.unit || (isAsset ? defaultUnitForInstrument(categoryOrInstrument) : (isIncome ? 'transaksi' : 'item'))).trim();

    const rawTotalNum = Number(raw.total_amount ?? raw.amount ?? raw.total_idr ?? 0);
    const priceNum = Number(raw.price_per_unit ?? 0);
    let pricePerUnit = isFinite(priceNum) && priceNum > 0 ? priceNum : 0;
    const rawFxNum = Number(raw.fx_rate_idr ?? 0);
    const liveFxRate = Number(hooks.getUsdRate()) || 16000;
    const fxRateIdr = isFinite(rawFxNum) && rawFxNum >= 1000 ? Math.round(rawFxNum) : Math.round(liveFxRate);

    const isUsdAsset = isAsset && isUsdAssetInstrument(categoryOrInstrument);
    let totalAmount = isFinite(rawTotalNum) && rawTotalNum > 0 ? Math.round(rawTotalNum) : 0;
    let totalUsd = 0;
    let feeIdr = 0;
    let feeUsd = 0;
    let feeIncludedInTotal = false;
    let currency = 'IDR';

    if (isUsdAsset) {
      currency = 'USD';
      const rawCurrency = String(raw.currency || '').trim().toUpperCase();
      const rawTotalUsdNum = Number(raw.total_usd ?? 0);
      const rawTotalIdrNum = Number(raw.total_idr ?? 0);

      const hasExplicitUsdCue = /\$|\busd\b|\bdollar\b|\bdolar\b/i.test(hintText);
      const hasExplicitIdrCue = !hasExplicitUsdCue && /(?:rp\.?\s*\d|\d\s*(?:jt|juta|rb|ribu|k)\b)/i.test(hintText);
      const hintIdrAmt = hasExplicitIdrCue ? parseIdrAmountFromText(hintText) : 0;
      const expectedUsd = pricePerUnit > 0 && quantity > 0 ? pricePerUnit * quantity : 0;
      const ratioLooksIdr =
        expectedUsd > 0 &&
        isFinite(rawTotalNum) &&
        rawTotalNum > 0 &&
        rawTotalNum / expectedUsd >= fxRateIdr * 0.45 &&
        rawTotalNum / expectedUsd <= fxRateIdr * 1.65;

      if (isFinite(rawTotalUsdNum) && rawTotalUsdNum > 0) {
        totalUsd = Math.round(rawTotalUsdNum * 10000) / 10000;
        totalAmount = isFinite(rawTotalIdrNum) && rawTotalIdrNum > 0
          ? Math.round(rawTotalIdrNum)
          : Math.round(totalUsd * fxRateIdr);
      } else if (isFinite(rawTotalNum) && rawTotalNum > 0) {
        const amountIsIdr =
          rawCurrency === 'IDR' ||
          (hintIdrAmt > 0 && Math.abs(rawTotalNum - hintIdrAmt) <= 1) ||
          ratioLooksIdr;
        if (amountIsIdr) {
          totalAmount = Math.round(rawTotalNum);
          totalUsd = Math.round((totalAmount / fxRateIdr) * 100) / 100;
        } else {
          let resolvedUsd = Math.round(rawTotalNum * 10000) / 10000;
          // Backward compatibility: if an older edge function rounded e.g. $20.47 -> 20, recover exact cents from hint/reply
          if (Number.isInteger(resolvedUsd)) {
            const recovered =
              extractMatchingUsdFromText(hintText, resolvedUsd) ||
              (isSingleTx ? extractMatchingUsdFromText(replyText, resolvedUsd) : null);
            if (recovered !== null && recovered > 0) {
              resolvedUsd = recovered;
            }
          }
          totalUsd = resolvedUsd;
          totalAmount = isFinite(rawTotalIdrNum) && rawTotalIdrNum > 0
            ? Math.round(rawTotalIdrNum)
            : Math.round(totalUsd * fxRateIdr);
        }
      } else if (isFinite(rawTotalIdrNum) && rawTotalIdrNum > 0) {
        totalAmount = Math.round(rawTotalIdrNum);
        totalUsd = Math.round((totalAmount / fxRateIdr) * 100) / 100;
      } else {
        const recoveredTiny =
          extractMatchingUsdFromText(hintText, 0) ||
          (isSingleTx ? extractMatchingUsdFromText(replyText, 0) : null);
        if (recoveredTiny !== null && recoveredTiny > 0) {
          totalUsd = recoveredTiny;
          totalAmount = Math.round(totalUsd * fxRateIdr);
        } else if (expectedUsd > 0) {
          totalUsd = Math.round(expectedUsd * 10000) / 10000;
          totalAmount = Math.round(totalUsd * fxRateIdr);
        }
      }

      if (
        pricePerUnit > 0 &&
        quantity > 0 &&
        totalAmount > 0 &&
        totalUsd > 0 &&
        Math.abs((quantity * pricePerUnit) - totalAmount) / totalAmount < 0.15 &&
        Math.abs((quantity * pricePerUnit) - totalUsd) / totalUsd > 10
      ) {
        pricePerUnit = Math.round((pricePerUnit / fxRateIdr) * 10000) / 10000;
      }

      const rawFeeUsd = Number(raw.fee_usd ?? 0);
      const rawFeeIdr = Number(raw.fee_idr ?? raw.fee ?? 0);
      if (isFinite(rawFeeUsd) && rawFeeUsd > 0) {
        feeUsd = Math.round(rawFeeUsd * 10000) / 10000;
        feeIdr = Math.round(feeUsd * fxRateIdr);
      } else if (isFinite(rawFeeIdr) && rawFeeIdr > 0 && rawFeeIdr < 100 && rawCurrency === 'USD') {
        feeUsd = Math.round(rawFeeIdr * 10000) / 10000;
        feeIdr = Math.round(feeUsd * fxRateIdr);
      } else if (isFinite(rawFeeIdr) && rawFeeIdr > 0) {
        feeIdr = Math.round(rawFeeIdr);
        feeUsd = Math.round((feeIdr / fxRateIdr) * 10000) / 10000;
      }

      if (feeUsd > 0 && totalUsd > 0) {
        const expUsd = pricePerUnit > 0 && quantity > 0 ? pricePerUnit * quantity : 0;
        const diffSubtotal = expUsd > 0 ? Math.abs(expUsd - totalUsd) : Infinity;
        const diffWithFee = expUsd > 0 ? Math.abs((expUsd + feeUsd) - totalUsd) : Infinity;
        const subTol = Math.max(0.02, feeUsd * 0.45);
        if (expUsd > 0 && diffSubtotal <= subTol && diffSubtotal < diffWithFee) {
          totalUsd = Math.round((totalUsd + feeUsd) * 10000) / 10000;
          totalAmount = Math.round(totalUsd * fxRateIdr);
          feeIncludedInTotal = true;
        } else if (totalUsd > feeUsd) {
          feeIncludedInTotal = true;
        }
      }

      if (categoryOrInstrument === 'USD Cash') {
        if (totalUsd > 0) quantity = Math.round(totalUsd * 10000) / 10000;
        unit = 'USD';
      } else {
        unit = 'Shares';
      }
    } else {
      const feeNum = Number(raw.fee_idr ?? raw.fee ?? 0);
      feeIdr = isFinite(feeNum) && feeNum >= 0 ? Math.round(feeNum) : 0;
      currency = 'IDR';
      if (isAsset && totalAmount > 0 && quantity > 0) {
        if (categoryOrInstrument === 'Saham ID') {
          const expectedIdr = quantity * 100 * pricePerUnit;
          if (pricePerUnit <= 0 || Math.abs(expectedIdr - totalAmount) / totalAmount > 0.15) {
            pricePerUnit = Math.round(totalAmount / (quantity * 100));
          }
        } else if (categoryOrInstrument === 'BTC' || categoryOrInstrument === 'Gold') {
          const expectedIdr = quantity * pricePerUnit;
          if (pricePerUnit <= 0 || Math.abs(expectedIdr - totalAmount) / totalAmount > 0.15) {
            pricePerUnit = Math.round((totalAmount / quantity) * 100) / 100;
          }
        }
      }
    }

    if (isIncome && !note && rawItemName && !isGenericIncomeLabel(rawItemName) && rawItemName.toLowerCase() !== categoryOrInstrument.toLowerCase()) {
      note = rawItemName;
    }

    return {
      id: uid(),
      type,
      date,
      goalId,
      itemName,
      categoryOrInstrument,
      quantity,
      unit,
      totalAmount,
      totalUsd,
      pricePerUnit,
      feeIdr,
      feeUsd,
      feeIncludedInTotal,
      currency,
      fxRateIdr,
      note,
      isEditing: false,
      isSaving: false,
      saved: false,
      savedMessage: '',
      errorMessage: ''
    };
  }

  function formatQuantityDisplay(tx) {
    const qty = Number(tx.quantity) || 1;
    const formattedQty = Number.isInteger(qty)
      ? qty.toLocaleString('id-ID')
      : qty.toLocaleString('id-ID', { maximumFractionDigits: 6 });
    return `${formattedQty} ${tx.unit || (tx.type === 'asset_buy' ? defaultUnitForInstrument(tx.categoryOrInstrument) : 'item')}`;
  }

  function renderMarkdownLite(text) {
    const esc = hooks.escapeHtml(text || '');
    const lines = esc.split(/\r?\n/);
    let html = '';
    let inList = false;

    const applyInline = (line) =>
      line
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`]+)`/g, '<code>$1</code>');

    lines.forEach((rawLine) => {
      const line = rawLine.trim();
      if (!line) {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        return;
      }
      if (/^[-•*]\s+/.test(line)) {
        if (!inList) {
          html += '<ul>';
          inList = true;
        }
        html += `<li>${applyInline(line.replace(/^[-•*]\s+/, ''))}</li>`;
      } else {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        html += `<p>${applyInline(line)}</p>`;
      }
    });

    if (inList) html += '</ul>';
    return html || '<p></p>';
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        reject(new Error('File harus berupa gambar (JPG, PNG, WEBP).'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Format gambar tidak dapat diproses.'));
        img.onload = () => {
          try {
            let width = img.width;
            let height = img.height;
            if (width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
              const ratio = Math.min(MAX_IMAGE_DIM / width, MAX_IMAGE_DIM / height);
              width = Math.round(width * ratio);
              height = Math.round(height * ratio);
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            const mimeType = 'image/jpeg';
            const dataUrl = canvas.toDataURL(mimeType, IMAGE_QUALITY);
            const base64 = dataUrl.split(',')[1] || '';
            const approxKb = Math.max(1, Math.round((base64.length * 3) / 4 / 1024));
            resolve({
              dataUrl,
              base64,
              mimeType,
              fileName: file.name || 'lampiran.jpg',
              sizeLabel: approxKb >= 1024 ? `${(approxKb / 1024).toFixed(1)} MB` : `${approxKb} KB`
            });
          } catch (err) {
            reject(err);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // --------------------------------------------------------------------------
  // Rendering
  // --------------------------------------------------------------------------

  function getMsgTransactions(msg) {
    if (!msg) return [];
    if (Array.isArray(msg.transactions)) return msg.transactions;
    if (msg.transaction) return [msg.transaction];
    return [];
  }

  function findMsgTransaction(msgId, txId) {
    const msg = chatState.messages.find((m) => m.id === msgId);
    if (!msg) return null;
    const list = getMsgTransactions(msg);
    if (txId) {
      return list.find((t) => t.id === txId) || null;
    }
    return list[0] || null;
  }

  function renderTransactionCard(msgId, tx, index, totalCount) {
    const esc = hooks.escapeHtml;
    let baseLabel = 'Pengeluaran';
    let badgeClass = 'is-expense';
    if (tx.type === 'income') {
      baseLabel = 'Pemasukan';
      badgeClass = 'is-income';
    } else if (tx.type === 'expense') {
      baseLabel = 'Pengeluaran';
      badgeClass = 'is-expense';
    } else if (tx.type === 'asset_buy') {
      baseLabel = 'Beli Aset';
      badgeClass = 'is-asset';
    } else if (tx.type === 'setor_target') {
      baseLabel = 'Setor Target';
      badgeClass = 'is-goal';
    }
    const typeLabel = totalCount > 1 ? `${baseLabel} #${index + 1}` : baseLabel;

    if (tx.isEditing && !tx.saved) {
      let editBodyHtml = '';
      if (tx.type === 'income') {
        const currentPos = tx.categoryOrInstrument || tx.itemName || 'Gaji Bulanan';
        editBodyHtml = `
          <div class="ai-tx-edit-row">
            <div class="ai-tx-edit-group">
              <label>Tipe</label>
              <select name="type" data-ai-tx-type-select="${esc(msgId)}" data-tx-id="${esc(tx.id)}">
                <option value="income" selected>Pemasukan</option>
                <option value="expense">Pengeluaran</option>
                <option value="asset_buy">Beli Aset</option>
                <option value="setor_target">Setor Target</option>
              </select>
            </div>
            <div class="ai-tx-edit-group">
              <label>Tanggal</label>
              <input type="date" name="date" value="${esc(tx.date)}" required />
            </div>
          </div>
          <div class="ai-tx-edit-row">
            <div class="ai-tx-edit-group">
              <label>Pos Income</label>
              <input type="text" name="categoryOrInstrument" list="ai-income-pos-list" value="${esc(currentPos)}" placeholder="Gaji Bulanan / Bonus / Side" required />
              <datalist id="ai-income-pos-list">
                ${INCOME_POS_OPTIONS.map((p) => `<option value="${esc(p)}"></option>`).join('')}
              </datalist>
            </div>
            <div class="ai-tx-edit-group">
              <label>Total Nominal (Rp)</label>
              <input type="number" name="totalAmount" step="1" min="1" value="${esc(tx.totalAmount)}" required />
            </div>
          </div>
          <div class="ai-tx-pos-pills" role="group" aria-label="Pilihan cepat Pos Income">
            ${INCOME_QUICK_PILLS.map((pos) => `
              <button
                type="button"
                class="ai-tx-pos-pill ${String(currentPos).trim().toLowerCase() === pos.toLowerCase() ? 'is-active' : ''}"
                data-ai-income-pill="${esc(pos)}"
              >${esc(pos)}</button>
            `).join('')}
          </div>
          <div class="ai-tx-edit-row is-single">
            <div class="ai-tx-edit-group">
              <label>Catatan (opsional)</label>
              <input type="text" name="note" value="${esc(tx.note)}" placeholder="cth: Transfer masuk dari klien, Dividen BBCA, Hadiah wisuda" />
            </div>
          </div>
        `;
      } else if (tx.type === 'expense') {
        editBodyHtml = `
          <div class="ai-tx-edit-row">
            <div class="ai-tx-edit-group">
              <label>Tipe</label>
              <select name="type" data-ai-tx-type-select="${esc(msgId)}" data-tx-id="${esc(tx.id)}">
                <option value="income">Pemasukan</option>
                <option value="expense" selected>Pengeluaran</option>
                <option value="asset_buy">Beli Aset</option>
                <option value="setor_target">Setor Target</option>
              </select>
            </div>
            <div class="ai-tx-edit-group">
              <label>Tanggal</label>
              <input type="date" name="date" value="${esc(tx.date)}" required />
            </div>
          </div>
          <div class="ai-tx-edit-row">
            <div class="ai-tx-edit-group">
              <label>Nama Item / Merchant</label>
              <input type="text" name="itemName" value="${esc(tx.itemName)}" placeholder="cth: Kopi Kenangan" required />
            </div>
            <div class="ai-tx-edit-group">
              <label>Kategori</label>
              <select name="categoryOrInstrument" required>
                ${EXPENSE_CATEGORIES.map((c) => `<option value="${esc(c)}" ${normalizeExpenseCategory(tx.categoryOrInstrument) === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="ai-tx-edit-row">
            <div class="ai-tx-edit-group">
              <label>Jumlah</label>
              <input type="number" name="quantity" step="any" min="0.00000001" value="${esc(tx.quantity)}" required />
            </div>
            <div class="ai-tx-edit-group">
              <label>Satuan</label>
              <input type="text" name="unit" value="${esc(tx.unit)}" placeholder="item / pcs" />
            </div>
          </div>
          <div class="ai-tx-edit-row">
            <div class="ai-tx-edit-group">
              <label>Total Nominal (Rp)</label>
              <input type="number" name="totalAmount" step="1" min="1" value="${esc(tx.totalAmount)}" required />
            </div>
            <div class="ai-tx-edit-group">
              <label>Catatan (opsional)</label>
              <input type="text" name="note" value="${esc(tx.note)}" placeholder="Catatan tambahan" />
            </div>
          </div>
        `;
      } else if (tx.type === 'asset_buy') {
        const isUsdEdit = isUsdAssetTx(tx);
        const qtyLabel = (tx.categoryOrInstrument === 'US Stock' || tx.categoryOrInstrument === 'US ETF')
          ? 'Jumlah / Shares'
          : (tx.categoryOrInstrument === 'USD Cash'
            ? 'Jumlah (USD)'
            : (tx.categoryOrInstrument === 'Saham ID' ? 'Jumlah / Lot' : 'Jumlah'));
        const editFxVal = Math.round(Number(tx.fxRateIdr) >= 1000 ? Number(tx.fxRateIdr) : (Number(hooks.getUsdRate()) || 16000));
        const editUsdVal = Number(tx.totalUsd) > 0
          ? tx.totalUsd
          : (tx.totalAmount > 0 && editFxVal > 0 ? Math.round((tx.totalAmount / editFxVal) * 100) / 100 : '');
        editBodyHtml = `
          <div class="ai-tx-edit-row">
            <div class="ai-tx-edit-group">
              <label>Tipe</label>
              <select name="type" data-ai-tx-type-select="${esc(msgId)}" data-tx-id="${esc(tx.id)}">
                <option value="income">Pemasukan</option>
                <option value="expense">Pengeluaran</option>
                <option value="asset_buy" selected>Beli Aset</option>
                <option value="setor_target">Setor Target</option>
              </select>
            </div>
            <div class="ai-tx-edit-group">
              <label>Tanggal</label>
              <input type="date" name="date" value="${esc(tx.date)}" required />
            </div>
          </div>
          <div class="ai-tx-edit-row">
            <div class="ai-tx-edit-group">
              <label>Ticker / Nama Aset</label>
              <input type="text" name="itemName" value="${esc(tx.itemName)}" placeholder="cth: BBCA, VOO, BTC" required />
            </div>
            <div class="ai-tx-edit-group">
              <label>Instrumen</label>
              <select name="categoryOrInstrument" data-ai-tx-inst-select="${esc(msgId)}" data-tx-id="${esc(tx.id)}">
                ${ASSET_INSTRUMENTS.map((inst) => `<option value="${esc(inst)}" ${tx.categoryOrInstrument === inst ? 'selected' : ''}>${esc(inst)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="ai-tx-edit-row">
            <div class="ai-tx-edit-group">
              <label>${esc(qtyLabel)}</label>
              <input type="number" name="quantity" step="any" min="0.00000001" value="${esc(tx.quantity)}" required />
            </div>
            <div class="ai-tx-edit-group">
              <label>Satuan</label>
              <input type="text" name="unit" value="${esc(tx.unit)}" placeholder="Lot / Shares / BTC" />
            </div>
          </div>
          ${isUsdEdit ? `
            <div class="ai-tx-edit-row">
              <div class="ai-tx-edit-group">
                <label>Total Nominal ($)</label>
                <input type="number" name="totalUsd" step="any" min="0.01" value="${esc(editUsdVal)}" placeholder="cth: 20.47" required />
              </div>
              <div class="ai-tx-edit-group">
                <label>Kurs (Rp / USD)</label>
                <input type="number" name="fxRateIdr" step="1" min="1000" value="${esc(editFxVal)}" required />
              </div>
            </div>
            <div class="ai-tx-edit-row is-single">
              <div class="ai-tx-edit-group">
                <label>Catatan (opsional)</label>
                <input type="text" name="note" value="${esc(tx.note)}" placeholder="Catatan tambahan" />
                <span class="ai-tx-fx-hint tabular" data-ai-usd-preview>Setara ≈ ${esc(hooks.formatRp(tx.totalAmount))}</span>
              </div>
            </div>
          ` : `
            <div class="ai-tx-edit-row">
              <div class="ai-tx-edit-group">
                <label>Total Nominal (Rp)</label>
                <input type="number" name="totalAmount" step="1" min="1" value="${esc(tx.totalAmount)}" required />
              </div>
              <div class="ai-tx-edit-group">
                <label>Catatan (opsional)</label>
                <input type="text" name="note" value="${esc(tx.note)}" placeholder="Catatan tambahan" />
              </div>
            </div>
          `}
        `;
      } else if (tx.type === 'setor_target') {
        const activeGoals = getActiveGoalsList();
        const matchedGoal =
          matchActiveGoalFlexible(tx.goalId, activeGoals) ||
          matchActiveGoalFlexible(tx.itemName, activeGoals);
        const selectedGoalId = matchedGoal ? String(matchedGoal.id) : '';
        editBodyHtml = `
          <div class="ai-tx-edit-row">
            <div class="ai-tx-edit-group">
              <label>Tipe</label>
              <select name="type" data-ai-tx-type-select="${esc(msgId)}" data-tx-id="${esc(tx.id)}">
                <option value="income">Pemasukan</option>
                <option value="expense">Pengeluaran</option>
                <option value="asset_buy">Beli Aset</option>
                <option value="setor_target" selected>Setor Target</option>
              </select>
            </div>
            <div class="ai-tx-edit-group">
              <label>Tanggal</label>
              <input type="date" name="date" value="${esc(tx.date)}" required />
            </div>
          </div>
          <div class="ai-tx-edit-row">
            <div class="ai-tx-edit-group">
              <label>Target Keuangan</label>
              ${activeGoals.length > 0
                ? `<select name="goalId" required>
                    ${activeGoals.map((g) => `<option value="${esc(g.id)}" ${String(g.id) === selectedGoalId ? 'selected' : ''}>${esc(g.name)} (${esc(formatGoalInstLabel(g.instrument))})</option>`).join('')}
                  </select>`
                : `<input type="text" name="itemName" value="${esc(tx.itemName)}" placeholder="Belum ada target aktif" required />`
              }
            </div>
            <div class="ai-tx-edit-group">
              <label>Nominal Setoran (Rp)</label>
              <input type="number" name="totalAmount" step="1" min="1" value="${esc(tx.totalAmount)}" required />
            </div>
          </div>
          <div class="ai-tx-edit-row is-single">
            <div class="ai-tx-edit-group">
              <label>Catatan (opsional)</label>
              <input type="text" name="note" value="${esc(tx.note)}" placeholder="cth: Cicilan rutin bulan ini" />
            </div>
          </div>
        `;
      }

      return `
        <div class="ai-tx-card" data-msg-id="${esc(msgId)}" data-tx-id="${esc(tx.id)}">
          <div class="ai-tx-card-head">
            <span class="ai-tx-type-badge ${badgeClass}">Edit Transaksi${totalCount > 1 ? ` #${index + 1}` : ''}</span>
            <span class="ai-tx-date-tag">${esc(formatDateId(tx.date))}</span>
          </div>
          <form class="ai-tx-edit-form" data-ai-tx-form="${esc(msgId)}" data-tx-id="${esc(tx.id)}">
            ${editBodyHtml}
            <div class="ai-tx-actions">
              <button type="submit" class="ai-tx-btn-save">Terapkan Perubahan</button>
              <button type="button" class="ai-tx-btn-edit" data-ai-action="cancel-edit" data-msg-id="${esc(msgId)}" data-tx-id="${esc(tx.id)}">Batal</button>
            </div>
          </form>
        </div>
      `;
    }

    let gridHtml = '';
    if (tx.type === 'income') {
      const posDisplay = tx.categoryOrInstrument || tx.itemName || 'Gaji Bulanan';
      gridHtml = `
        <div class="ai-tx-grid">
          <div class="ai-tx-field">
            <span class="ai-tx-label">Pos Income</span>
            <span class="ai-tx-value" title="${esc(posDisplay)}">${esc(posDisplay)}</span>
          </div>
          <div class="ai-tx-field">
            <span class="ai-tx-label">Tanggal</span>
            <span class="ai-tx-value tabular">${esc(formatDateId(tx.date))}</span>
          </div>
          <div class="ai-tx-field is-full">
            <span class="ai-tx-label">Total Nominal</span>
            <span class="ai-tx-total is-income tabular">+${esc(hooks.formatRp(tx.totalAmount))}</span>
          </div>
        </div>
        <p class="ai-tx-note">Catatan: ${esc(tx.note || '-')}</p>
      `;
    } else if (tx.type === 'expense') {
      gridHtml = `
        <div class="ai-tx-grid">
          <div class="ai-tx-field">
            <span class="ai-tx-label">Nama Item</span>
            <span class="ai-tx-value" title="${esc(tx.itemName)}">${esc(tx.itemName || '-')}</span>
          </div>
          <div class="ai-tx-field">
            <span class="ai-tx-label">Kategori</span>
            <span class="ai-tx-value" title="${esc(tx.categoryOrInstrument)}">${esc(tx.categoryOrInstrument || '-')}</span>
          </div>
          <div class="ai-tx-field">
            <span class="ai-tx-label">Jumlah</span>
            <span class="ai-tx-value tabular">${esc(formatQuantityDisplay(tx))}</span>
          </div>
          <div class="ai-tx-field">
            <span class="ai-tx-label">Tanggal</span>
            <span class="ai-tx-value tabular">${esc(formatDateId(tx.date))}</span>
          </div>
          <div class="ai-tx-field is-full">
            <span class="ai-tx-label">Total Nominal</span>
            <span class="ai-tx-total tabular">${esc(hooks.formatRp(tx.totalAmount))}</span>
          </div>
        </div>
        ${tx.note ? `<p class="ai-tx-note">Catatan: ${esc(tx.note)}</p>` : ''}
      `;
    } else if (tx.type === 'asset_buy') {
      const isUsdView = isUsdAssetTx(tx);
      const qtyFieldLabel = (tx.categoryOrInstrument === 'US Stock' || tx.categoryOrInstrument === 'US ETF')
        ? 'Jumlah / Shares'
        : (tx.categoryOrInstrument === 'USD Cash'
          ? 'Jumlah'
          : (tx.categoryOrInstrument === 'Saham ID' ? 'Jumlah / Lot' : 'Jumlah'));
      const totalDisplayHtml = isUsdView
        ? `<div class="ai-tx-total-stack">
            <span class="ai-tx-total tabular">${esc(formatUsd(tx.totalUsd, 2))}</span>
            <span class="ai-tx-total-sub tabular">≈ ${esc(hooks.formatRp(tx.totalAmount))} · Kurs ${esc(hooks.formatRp(tx.fxRateIdr))}</span>
          </div>`
        : `<span class="ai-tx-total tabular">${esc(hooks.formatRp(tx.totalAmount))}</span>`;
      gridHtml = `
        <div class="ai-tx-grid">
          <div class="ai-tx-field">
            <span class="ai-tx-label">Ticker / Aset</span>
            <span class="ai-tx-value" title="${esc(tx.itemName)}">${esc(tx.itemName || '-')}</span>
          </div>
          <div class="ai-tx-field">
            <span class="ai-tx-label">Instrumen</span>
            <span class="ai-tx-value" title="${esc(tx.categoryOrInstrument)}">${esc(tx.categoryOrInstrument || '-')}</span>
          </div>
          <div class="ai-tx-field">
            <span class="ai-tx-label">${esc(qtyFieldLabel)}</span>
            <span class="ai-tx-value tabular">${esc(formatQuantityDisplay(tx))}</span>
          </div>
          <div class="ai-tx-field">
            <span class="ai-tx-label">Tanggal</span>
            <span class="ai-tx-value tabular">${esc(formatDateId(tx.date))}</span>
          </div>
          <div class="ai-tx-field is-full">
            <span class="ai-tx-label">Total Nominal</span>
            ${totalDisplayHtml}
          </div>
        </div>
        ${tx.note ? `<p class="ai-tx-note">Catatan: ${esc(tx.note)}</p>` : ''}
      `;
    } else if (tx.type === 'setor_target') {
      const activeGoals = getActiveGoalsList();
      const matchedGoal =
        matchActiveGoalFlexible(tx.goalId, activeGoals) ||
        matchActiveGoalFlexible(tx.itemName, activeGoals);
      const goalName = matchedGoal ? matchedGoal.name : (tx.itemName || '-');
      const goalInstr = matchedGoal
        ? formatGoalInstLabel(matchedGoal.instrument)
        : formatGoalInstLabel(tx.categoryOrInstrument);
      const instrBadgeClass = goalInstr === 'RDPU'
        ? 'is-rdpu'
        : (goalInstr === 'Bonds' ? 'is-bonds' : 'is-cash');
      const currentMonthLabel = getCurrentMonthLabelId();
      gridHtml = `
        <div class="ai-tx-grid">
          <div class="ai-tx-field is-goal-target">
            <span class="ai-tx-label">Target</span>
            <div class="ai-tx-target-row">
              <span class="ai-tx-value" title="${esc(goalName)}">${esc(goalName)}</span>
              <span class="ai-tx-inst-badge ${instrBadgeClass}">${esc(goalInstr)}</span>
            </div>
          </div>
          <div class="ai-tx-field">
            <span class="ai-tx-label">Bulan Cashflow</span>
            <span class="ai-tx-value tabular">${esc(currentMonthLabel)}</span>
          </div>
          <div class="ai-tx-field is-full">
            <span class="ai-tx-label">Nominal Setoran</span>
            <span class="ai-tx-total is-goal tabular">${esc(hooks.formatRp(tx.totalAmount))}</span>
          </div>
        </div>
        ${tx.note ? `<p class="ai-tx-note">Catatan: ${esc(tx.note)}</p>` : ''}
      `;
    }

    const balanceCheck = getTransactionLockCheck(tx);
    const isSaveDisabled = tx.isSaving || balanceCheck.locked;
    const saveBtnLabel = tx.isSaving
      ? 'Menyimpan...'
      : (tx.type === 'setor_target' ? 'Simpan Setoran' : 'Simpan ke Jurnal');

    return `
      <div class="ai-tx-card ${tx.saved ? 'is-saved' : ''}" data-msg-id="${esc(msgId)}" data-tx-id="${esc(tx.id)}">
        <div class="ai-tx-card-head">
          <span class="ai-tx-type-badge ${badgeClass}">${esc(typeLabel)}</span>
          <span class="ai-tx-date-tag">${esc(formatDateId(tx.date))}</span>
        </div>

        ${gridHtml}
        ${!tx.saved && balanceCheck.locked
          ? `<div class="ai-tx-lock-banner ${balanceCheck.isZero ? 'is-zero' : 'is-short'}" role="status">
              <div class="ai-tx-lock-row">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                <span>${esc(balanceCheck.message)}</span>
              </div>
              <button type="button" class="ai-tx-lock-cta" data-ai-action="${esc(balanceCheck.ctaAction || 'go-cashflow')}">
                ${esc(balanceCheck.ctaLabel || 'Atur Alokasi di Cashflow →')}
              </button>
            </div>`
          : ''
        }
        ${tx.errorMessage ? `<div class="ai-tx-error-banner">${esc(tx.errorMessage)}</div>` : ''}

        ${tx.saved
          ? `<div class="ai-tx-saved-banner">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span>${esc(tx.savedMessage || 'Berhasil disimpan ke Jurnal')}</span>
            </div>`
          : `<div class="ai-tx-actions">
              <button type="button" class="ai-tx-btn-save" data-ai-action="save-tx" data-msg-id="${esc(msgId)}" data-tx-id="${esc(tx.id)}" ${isSaveDisabled ? 'disabled' : ''}>
                ${esc(saveBtnLabel)}
              </button>
              <button type="button" class="ai-tx-btn-edit" data-ai-action="edit-tx" data-msg-id="${esc(msgId)}" data-tx-id="${esc(tx.id)}" ${tx.isSaving ? 'disabled' : ''}>
                Edit
              </button>
            </div>`
        }
      </div>
    `;
  }

  function getAssetBuyBalanceCheck(tx) {
    if (!tx || tx.type !== 'asset_buy' || tx.saved) {
      return { locked: false, kind: 'asset_buy', isZero: false, isUsd: false, neededUsd: 0, instrumentName: '', itemLabel: '', availableIdr: 0, neededIdr: 0, message: '', ctaAction: 'go-cashflow', ctaLabel: 'Atur Alokasi di Cashflow →' };
    }
    const instrumentName = String(tx.categoryOrInstrument || 'Saham ID').trim();
    const itemLabel = String(tx.itemName || instrumentName).trim() || instrumentName;
    const isUsd = isUsdAssetTx(tx);
    const neededUsd = isUsd ? Math.max(0, Number(tx.totalUsd) || 0) : 0;
    const extraFeeIdr = (!tx.feeIncludedInTotal && Number(tx.feeIdr) > 0) ? Math.round(Number(tx.feeIdr)) : 0;
    const neededIdr = Math.max(0, Math.round(Number(tx.totalAmount) || 0) + extraFeeIdr);
    const neededLabel = (isUsd && neededUsd > 0)
      ? `${formatUsd(neededUsd, 2)} (${hooks.formatRp(neededIdr)})`
      : hooks.formatRp(neededIdr);
    const bal = (typeof hooks.getInstrumentBalance === 'function'
      ? hooks.getInstrumentBalance(instrumentName)
      : null) || { availableIdr: 0, allocatedIdr: 0 };
    const availableIdr = Math.max(0, Math.round(Number(bal.availableIdr) || 0));

    if (availableIdr <= 0) {
      return {
        locked: true,
        kind: 'asset_buy',
        isZero: true,
        isUsd,
        neededUsd,
        instrumentName,
        itemLabel,
        availableIdr: 0,
        neededIdr,
        ctaAction: 'go-cashflow',
        ctaLabel: 'Atur Alokasi di Cashflow →',
        message: `Alokasi dana ${instrumentName} masih Rp 0. Isi terlebih dahulu di menu Cashflow sebelum mencatat pembelian.`
      };
    }
    if (neededIdr > 0 && availableIdr < neededIdr) {
      return {
        locked: true,
        kind: 'asset_buy',
        isZero: false,
        isUsd,
        neededUsd,
        instrumentName,
        itemLabel,
        availableIdr,
        neededIdr,
        ctaAction: 'go-cashflow',
        ctaLabel: 'Atur Alokasi di Cashflow →',
        message: `Saldo alokasi ${instrumentName} tidak cukup (Tersedia: ${hooks.formatRp(availableIdr)}, Butuh: ${neededLabel}). Tambah alokasi di menu Cashflow dulu.`
      };
    }
    return { locked: false, kind: 'asset_buy', isZero: false, isUsd, neededUsd, instrumentName, itemLabel, availableIdr, neededIdr, message: '', ctaAction: 'go-cashflow', ctaLabel: 'Atur Alokasi di Cashflow →' };
  }

  function getGoalDepositCheck(tx) {
    if (!tx || tx.type !== 'setor_target' || tx.saved) {
      return { locked: false, kind: 'setor_target', reason: '', isZero: false, itemLabel: '', availableIdr: 0, neededIdr: 0, message: '', ctaAction: 'go-cashflow', ctaLabel: 'Cek Sisa Kas di Cashflow →' };
    }
    const activeGoals = getActiveGoalsList();
    const matchedGoal =
      matchActiveGoalFlexible(tx.goalId, activeGoals) ||
      matchActiveGoalFlexible(tx.itemName, activeGoals);
    const itemLabel = matchedGoal
      ? String(matchedGoal.name || '')
      : (String(tx.itemName || 'Target Keuangan').trim() || 'Target Keuangan');
    const neededIdr = Math.max(0, Math.round(Number(tx.totalAmount) || 0));

    if (!matchedGoal) {
      return {
        locked: true,
        kind: 'setor_target',
        reason: 'goal_not_found',
        isZero: true,
        itemLabel,
        availableIdr: 0,
        neededIdr,
        ctaAction: 'go-home',
        ctaLabel: 'Buat Target di Home →',
        message: `Target Keuangan "${itemLabel}" belum ditemukan di daftar target aktif. Buat target terlebih dahulu di menu Home.`
      };
    }

    const rawCash = typeof hooks.getRealSisaKas === 'function' ? Number(hooks.getRealSisaKas()) : 0;
    const realSisaKas = Math.max(0, Math.round(isFinite(rawCash) ? rawCash : 0));

    if (realSisaKas <= 0) {
      return {
        locked: true,
        kind: 'setor_target',
        reason: 'insufficient_cash',
        isZero: true,
        itemLabel,
        availableIdr: 0,
        neededIdr,
        ctaAction: 'go-cashflow',
        ctaLabel: 'Cek Sisa Kas di Cashflow →',
        message: `Sisa Kas riil saat ini Rp 0. Setoran ${hooks.formatRp(neededIdr)} ke target "${itemLabel}" tidak dapat diproses.`
      };
    }
    if (neededIdr > 0 && neededIdr > realSisaKas) {
      return {
        locked: true,
        kind: 'setor_target',
        reason: 'insufficient_cash',
        isZero: false,
        itemLabel,
        availableIdr: realSisaKas,
        neededIdr,
        ctaAction: 'go-cashflow',
        ctaLabel: 'Cek Sisa Kas di Cashflow →',
        message: `Sisa Kas riil tidak cukup untuk setor ke "${itemLabel}" (Sisa Kas saat ini: ${hooks.formatRp(realSisaKas)}, Nominal setoran: ${hooks.formatRp(neededIdr)}).`
      };
    }

    return {
      locked: false,
      kind: 'setor_target',
      reason: '',
      isZero: false,
      itemLabel,
      availableIdr: realSisaKas,
      neededIdr,
      message: '',
      ctaAction: 'go-cashflow',
      ctaLabel: 'Cek Sisa Kas di Cashflow →'
    };
  }

  function getTransactionLockCheck(tx) {
    if (!tx || tx.saved) {
      return { locked: false, kind: '', isZero: false, message: '', ctaAction: 'go-cashflow', ctaLabel: '' };
    }
    if (tx.type === 'asset_buy') return getAssetBuyBalanceCheck(tx);
    if (tx.type === 'setor_target') return getGoalDepositCheck(tx);
    return { locked: false, kind: tx.type, isZero: false, message: '', ctaAction: 'go-cashflow', ctaLabel: '' };
  }

  function buildBlockedTransactionReply(blockedChecks) {
    if (!Array.isArray(blockedChecks) || blockedChecks.length === 0) return '';
    const formatNeeded = (b) => (b.isUsd && b.neededUsd > 0)
      ? `${formatUsd(b.neededUsd, 2)} (${hooks.formatRp(b.neededIdr)})`
      : hooks.formatRp(b.neededIdr);
    if (blockedChecks.length === 1) {
      const b = blockedChecks[0];
      if (b.kind === 'setor_target') {
        if (b.reason === 'goal_not_found') {
          return `Target Keuangan **${b.itemLabel}** belum ditemukan di daftar target aktif Anda. Silakan buat target tersebut terlebih dahulu di menu **Home**.`;
        }
        return `**Sisa Kas riil** Anda tidak cukup untuk menyetor **${hooks.formatRp(b.neededIdr)}** ke target **${b.itemLabel}** (Sisa Kas saat ini: **${hooks.formatRp(b.availableIdr)}**). Silakan sesuaikan nominal setoran atau periksa pemasukan/kas di menu Cashflow terlebih dahulu.`;
      }
      return `Saldo alokasi **${b.instrumentName}** Anda tidak cukup untuk membeli **${b.itemLabel}** sebesar **${formatNeeded(b)}** (Tersedia: **${hooks.formatRp(b.availableIdr)}**). Silakan periksa dan isi kembali alokasi dana di menu Cashflow terlebih dahulu.`;
    }
    const lines = blockedChecks.map((b) => {
      if (b.kind === 'setor_target') {
        if (b.reason === 'goal_not_found') {
          return `- **Setor Target ${b.itemLabel}**: target belum dibuat di menu Home`;
        }
        return `- **Setor Target ${b.itemLabel}**: nominal **${hooks.formatRp(b.neededIdr)}**, Sisa Kas saat ini **${hooks.formatRp(b.availableIdr)}**`;
      }
      return `- **${b.instrumentName}** (${b.itemLabel}): butuh **${formatNeeded(b)}**, tersedia **${hooks.formatRp(b.availableIdr)}**`;
    });
    return `Beberapa transaksi belum dapat diproses karena kendala saldo/target:\n${lines.join('\n')}`;
  }

  function renderMessagesHtml() {
    const esc = hooks.escapeHtml;
    const user = hooks.getUser();

    if (chatState.messages.length === 0) {
      return `
        <div class="ai-empty-state">
          <div class="ai-empty-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z"/><path d="M5 2l.7 1.6L7.3 4.3 5.7 5 5 6.6 4.3 5 2.7 4.3l1.6-.7L5 2z"/></svg>
          </div>
          <h2 class="ai-empty-heading">Halo! Saya GrowFlow AI</h2>
          <p class="ai-empty-desc">
            Catat pemasukan cepat (cth: <em>"Gajian 5jt"</em>), setor Target Keuangan (cth: <em>"Setor 200rb ke target s23"</em>), kirim bukti transfer/struk, atau tanyakan analisis arus kasmu.
          </p>
          <div class="ai-empty-caps">
            <span class="ai-empty-cap-pill">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>
              Catat Pemasukan Cepat
            </span>
            <span class="ai-empty-cap-pill">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              Scan Struk &amp; Transfer
            </span>
            <span class="ai-empty-cap-pill">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
              Target &amp; Analisis Aset
            </span>
          </div>
          ${!user ? `
            <div class="ai-auth-banner">
              <span>Masuk dengan akun Google agar Chat AI dapat terhubung ke server &amp; menyinkronkan jurnalmu.</span>
              <button type="button" class="ai-auth-banner-btn" data-ai-action="go-account">Masuk</button>
            </div>
          ` : ''}
        </div>
      `;
    }

    const bubbles = chatState.messages.map((msg) => {
      const roleClass = msg.role === 'user' ? 'is-user' : 'is-assistant';
      const errClass = msg.isError ? 'is-error' : '';
      const imgHtml = msg.imageDataUrl
        ? `<img class="ai-msg-image" src="${esc(msg.imageDataUrl)}" alt="Lampiran transaksi" />`
        : '';
      const txList = getMsgTransactions(msg);
      let displayText = msg.text;
      if (msg.role === 'assistant' && txList.length > 0) {
        const stillBlocked = txList
          .filter((t) => t && !t.saved)
          .map((t) => getTransactionLockCheck(t))
          .filter((c) => c.locked);
        if (stillBlocked.length > 0) {
          displayText = buildBlockedTransactionReply(stillBlocked);
        } else if (msg.originalReplyText) {
          displayText = msg.originalReplyText;
        }
      }
      const textHtml = displayText ? `<div class="ai-msg-text">${renderMarkdownLite(displayText)}</div>` : '';
      const txHtml = txList.map((tx, idx) => renderTransactionCard(msg.id, tx, idx, txList.length)).join('');
      const unsavedTxs = txList.filter((t) => !t.saved && !t.isEditing && !getTransactionLockCheck(t).locked);
      const anySaving = txList.some((t) => t.isSaving);
      const saveAllHtml = unsavedTxs.length > 1
        ? `<button type="button" class="ai-tx-btn-save ai-tx-save-all-btn" data-ai-action="save-all-tx" data-msg-id="${esc(msg.id)}" ${anySaving ? 'disabled' : ''}>
             ${anySaving ? 'Menyimpan...' : `Simpan Semua (${unsavedTxs.length} Transaksi)`}
           </button>`
        : '';

      return `
        <div class="ai-msg-row ${roleClass} ${errClass}">
          <div class="ai-msg-bubble">
            ${imgHtml}
            ${textHtml}
            ${txHtml}
            ${saveAllHtml}
          </div>
          <span class="ai-msg-time">${esc(msg.timestamp || '')}</span>
        </div>
      `;
    }).join('');

    const typingHtml = chatState.isSending ? `
      <div class="ai-msg-row is-assistant">
        <div class="ai-msg-bubble">
          <div class="ai-typing-dots" aria-label="Asisten sedang mengetik">
            <span></span><span></span><span></span>
          </div>
        </div>
      </div>
    ` : '';

    return bubbles + typingHtml;
  }

  function getResolvedAccess() {
    const raw = (hooks.getAccessProfile && hooks.getAccessProfile()) || {};
    const role = raw.role === 'master' ? 'master' : 'user';
    const isMaster = role === 'master';
    const effectivePlan = isMaster ? 'pro' : (raw.effective_plan === 'pro' ? 'pro' : 'free');
    const dailyLimit = Math.max(1, Math.round(Number(raw.pro_daily_ai_limit) || 20));
    const usedToday = Math.max(0, Math.round(Number(raw.ai_used_today) || 0));
    const remainingFromProfile = isMaster
      ? null
      : Math.max(0, raw.ai_remaining_today != null ? Math.round(Number(raw.ai_remaining_today)) : (dailyLimit - usedToday));
    return {
      role,
      isMaster,
      effectivePlan,
      isPro: effectivePlan === 'pro',
      aiSuspended: Boolean(raw.ai_suspended) && !isMaster,
      dailyLimit,
      usedToday,
      remainingFromProfile
    };
  }

  function renderLockedPreviewMessagesHtml() {
    return `
      <div class="ai-msg-row is-user">
        <div class="ai-msg-bubble is-user">
          <div class="ai-msg-text">soto 17k, air minum 12k</div>
          <span class="ai-msg-time">12:14</span>
        </div>
      </div>

      <div class="ai-msg-row is-assistant">
        <div class="ai-msg-bubble is-assistant">
          <div class="ai-msg-text">Siap! Saya sudah menyiapkan <strong>2 kartu pengeluaran</strong> dari catatanmu:</div>
          <div class="ai-tx-card-list">
            <div class="ai-tx-card is-expense">
              <div class="ai-tx-card-head">
                <span class="ai-tx-badge is-expense">Pengeluaran</span>
                <span class="ai-tx-date">Hari ini</span>
              </div>
              <div class="ai-tx-title">Soto</div>
              <div class="ai-tx-meta"><span>Kategori: Makanan</span></div>
              <div class="ai-tx-amount tabular">-Rp 17.000</div>
            </div>
            <div class="ai-tx-card is-expense">
              <div class="ai-tx-card-head">
                <span class="ai-tx-badge is-expense">Pengeluaran</span>
                <span class="ai-tx-date">Hari ini</span>
              </div>
              <div class="ai-tx-title">Air Minum</div>
              <div class="ai-tx-meta"><span>Kategori: Minuman</span></div>
              <div class="ai-tx-amount tabular">-Rp 12.000</div>
            </div>
          </div>
          <span class="ai-msg-time">12:14</span>
        </div>
      </div>

      <div class="ai-msg-row is-user">
        <div class="ai-msg-bubble is-user">
          <div class="ai-msg-text">Analisis portofolio &amp; arus kas saya bulan ini</div>
          <span class="ai-msg-time">12:16</span>
        </div>
      </div>

      <div class="ai-msg-row is-assistant">
        <div class="ai-msg-bubble is-assistant">
          <div class="ai-msg-text">
            Portofolio investasimu tumbuh <strong>+6,4%</strong> bulan ini dengan porsi terbesar di <strong>RDPU (42%)</strong> dan <strong>Saham ID (35%)</strong>.<br />
            • Rasio menabung bulan ini: <strong>34%</strong> (di atas target 20%)<br />
            • Runway Dana Darurat: <strong>6,5 bulan</strong> pengeluaran rata-rata.
          </div>
          <span class="ai-msg-time">12:16</span>
        </div>
      </div>
    `;
  }

  function render() {
    syncActiveUser();
    const root = document.getElementById('view-ai');
    if (!root) return;
    const esc = hooks.escapeHtml;
    const access = getResolvedAccess();
    const isLocked = !access.isPro;
    const isEmpty = chatState.messages.length === 0;
    const canSend = !isLocked && !chatState.isSending && (Boolean(chatState.draftText.trim()) || Boolean(chatState.pendingImage));

    let headerSubtitle = '';
    if (access.isMaster) {
      headerSubtitle = 'Akses Master • Tanpa Batas';
    } else if (access.isPro) {
      const limitVal = (chatState.dailyQuota && typeof chatState.dailyQuota.limit === 'number')
        ? chatState.dailyQuota.limit
        : access.dailyLimit;
      const remVal = (chatState.dailyQuota && typeof chatState.dailyQuota.remaining === 'number')
        ? chatState.dailyQuota.remaining
        : access.remainingFromProfile;
      headerSubtitle = `Sisa kuota AI hari ini: ${remVal}/${limitVal} (reset 00:00 WIB)`;
    } else {
      headerSubtitle = `Fitur GrowFlow PRO • Kuota hingga ${access.dailyLimit}x chat/hari`;
    }

    if (isLocked) {
      root.innerHTML = `
        <div class="ai-chat-shell is-pro-locked">
          <header class="ai-chat-header">
            <div class="ai-chat-header-main">
              <span class="ai-chat-avatar" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z"/><path d="M5 2l.7 1.6L7.3 4.3 5.7 5 5 6.6 4.3 5 2.7 4.3l1.6-.7L5 2z"/></svg>
              </span>
              <div class="ai-chat-header-text">
                <h1 class="ai-chat-title">GrowFlow AI</h1>
                <p class="ai-chat-subtitle">${esc(headerSubtitle)}</p>
              </div>
            </div>
            <span class="pro-inline-pill">PRO</span>
          </header>

          <div class="ai-paywall-stage">
            <div class="ai-paywall-blur-layer" aria-hidden="true">
              <div class="ai-chat-messages ai-chat-messages--preview">
                ${renderLockedPreviewMessagesHtml()}
              </div>
            </div>

            <div class="pro-paywall-overlay">
              <div class="pro-paywall-card" role="region" aria-label="Fitur GrowFlow PRO">
                <div class="pro-paywall-badge-row">
                  <span class="pro-paywall-lock-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                  </span>
                  <span class="pro-paywall-pill">GrowFlow PRO</span>
                </div>
                <h2 class="pro-paywall-title">Catat &amp; Analisis Keuangan Lebih Cepat dengan GrowFlow AI</h2>
                <ul class="pro-paywall-points">
                  <li>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                    <span>Catat transaksi lewat chat &amp; foto struk</span>
                  </li>
                  <li>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                    <span>Analisis portofolio otomatis</span>
                  </li>
                  <li>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                    <span>Kuota hingga ${access.dailyLimit}x chat/hari</span>
                  </li>
                </ul>
                <button type="button" class="btn-primary pro-paywall-cta" data-ai-action="open-upgrade-pro">
                  Upgrade ke PRO
                </button>
              </div>
            </div>
          </div>

          <div class="ai-composer-dock is-locked">
            <div class="ai-composer-inner">
              <div class="ai-input-bar is-locked" aria-disabled="true">
                <button type="button" class="ai-attach-btn" disabled aria-label="Terkunci untuk GrowFlow PRO">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </button>
                <textarea
                  id="ai-text-input"
                  class="ai-text-input"
                  rows="1"
                  placeholder="Aktifkan GrowFlow PRO untuk mulai chat dengan AI..."
                  disabled
                  readonly
                ></textarea>
                <button type="button" id="ai-send-btn" class="ai-send-btn" disabled aria-label="Terkunci">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;

      bindEvents(root);
      return;
    }

    root.innerHTML = `
      <div class="ai-chat-shell">
        <header class="ai-chat-header">
          <div class="ai-chat-header-main">
            <span class="ai-chat-avatar" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z"/><path d="M5 2l.7 1.6L7.3 4.3 5.7 5 5 6.6 4.3 5 2.7 4.3l1.6-.7L5 2z"/></svg>
            </span>
            <div class="ai-chat-header-text">
              <h1 class="ai-chat-title">GrowFlow AI</h1>
              <p class="ai-chat-subtitle${access.isMaster ? ' is-master' : ''}">${esc(headerSubtitle)}</p>
            </div>
          </div>
          ${!isEmpty ? `
            <button type="button" class="ai-chat-reset-btn" data-ai-action="reset-chat" title="Mulai percakapan baru">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
              <span>Baru</span>
            </button>
          ` : ''}
        </header>

        <div id="ai-chat-messages" class="ai-chat-messages" aria-live="polite">
          ${renderMessagesHtml()}
        </div>

        <div class="ai-composer-dock">
          <div class="ai-composer-inner">
            ${isEmpty ? `
              <div class="ai-quick-prompts" role="list" aria-label="Saran cepat">
                ${QUICK_PROMPTS.map((q) => `
                  <button type="button" class="ai-quick-chip" data-ai-quick-prompt="${esc(q)}">${esc(q)}</button>
                `).join('')}
              </div>
            ` : ''}

            ${chatState.pendingImage ? `
              <div class="ai-attach-preview">
                <img class="ai-attach-thumb" src="${esc(chatState.pendingImage.dataUrl)}" alt="Preview lampiran" />
                <div class="ai-attach-meta">
                  <span class="ai-attach-name">${esc(chatState.pendingImage.fileName)}</span>
                  <span class="ai-attach-hint">Siap dikirim (${esc(chatState.pendingImage.sizeLabel)})</span>
                </div>
                <button type="button" class="ai-attach-remove" data-ai-action="remove-image" aria-label="Hapus gambar">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
            ` : ''}

            <div class="ai-input-bar">
              <input id="ai-image-input" type="file" accept="image/*" hidden />
              <button type="button" class="ai-attach-btn" data-ai-action="pick-image" aria-label="Lampirkan foto struk atau screenshot" title="Lampirkan foto struk / screenshot">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
              </button>
              <textarea
                id="ai-text-input"
                class="ai-text-input"
                rows="1"
                maxlength="2000"
                placeholder="Ketik pesan atau unggah struk/screenshot..."
                ${chatState.isSending ? 'disabled' : ''}
              >${esc(chatState.draftText)}</textarea>
              <button type="button" id="ai-send-btn" class="ai-send-btn" data-ai-action="send-message" aria-label="Kirim pesan" ${canSend ? '' : 'disabled'}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents(root);
    autoResizeTextarea();
  }

  function autoResizeTextarea() {
    const ta = document.getElementById('ai-text-input');
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(110, Math.max(38, ta.scrollHeight)) + 'px';
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      const messagesEl = document.getElementById('ai-chat-messages');
      if (messagesEl) {
        const overflowY = window.getComputedStyle(messagesEl).overflowY;
        if ((overflowY === 'auto' || overflowY === 'scroll') && messagesEl.scrollHeight > messagesEl.clientHeight) {
          messagesEl.scrollTop = messagesEl.scrollHeight;
          return;
        }
      }
      const shell = document.querySelector('.app-shell');
      if (shell && shell.scrollHeight > shell.clientHeight) {
        shell.scrollTop = shell.scrollHeight;
      }
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
    });
  }

  // --------------------------------------------------------------------------
  // Actions & Backend Invocation (Supabase Edge Function `chat-assistant`)
  // --------------------------------------------------------------------------

  async function sendMessage(overrideText) {
    syncActiveUser();
    const access = getResolvedAccess();
    if (!access.isPro) {
      if (hooks.onOpenUpgradeModal) hooks.onOpenUpgradeModal();
      return;
    }
    if (chatState.isSending) return;
    const text = typeof overrideText === 'string' ? overrideText.trim() : chatState.draftText.trim();
    const image = chatState.pendingImage;
    if (!text && !image) return;

    const userMsg = {
      id: uid(),
      role: 'user',
      text: text || (image ? 'Tolong baca dan ekstrak transaksi dari gambar ini.' : ''),
      imageDataUrl: image ? image.dataUrl : null,
      timestamp: formatTimeNow()
    };

    const historyForServer = [];
    const recentMsgs = chatState.messages.slice(-MAX_HISTORY_TURNS);
    for (let i = 0; i < recentMsgs.length; i++) {
      const m = recentMsgs[i];
      if (!m || m.isError || !m.text) continue;
      if (m.role === 'user') {
        const next = recentMsgs[i + 1];
        if (!next || next.role !== 'assistant' || next.isError) continue;
        historyForServer.push({ role: 'user', content: m.text });
        historyForServer.push({ role: 'assistant', content: next.text || '' });
        i++;
      }
    }

    const requestEpoch = chatState.sessionEpoch;
    chatState.messages.push(userMsg);
    chatState.draftText = '';
    chatState.pendingImage = null;
    chatState.isSending = true;
    render();
    scrollToBottom();

    try {
      const supabase = hooks.getSupabase();
      const user = hooks.getUser();
      if (!supabase) {
        throw new Error('Koneksi Supabase belum tersedia. Periksa koneksi internetmu.');
      }
      if (!user) {
        throw new Error('Silakan masuk dengan akun Google di tab Akun terlebih dahulu agar Asisten AI dapat memproses datamu dengan aman.');
      }

      const context = hooks.getFinancialContext();
      const payload = {
        message: userMsg.text,
        history: historyForServer,
        imageBase64: image ? image.base64 : null,
        imageMimeType: image ? image.mimeType : null,
        context
      };

      const { data, error } = await supabase.functions.invoke(EDGE_FUNCTION_NAME, {
        body: payload
      });

      if (requestEpoch !== chatState.sessionEpoch) return;

      if (error) {
        let errDetail = error.message || 'Gagal menghubungi server Asisten AI.';
        let errCode = '';
        if (error.context && typeof error.context.json === 'function') {
          try {
            const errBody = await error.context.json();
            if (errBody && errBody.quota && typeof errBody.quota === 'object') {
              chatState.dailyQuota = errBody.quota;
              if (hooks.onQuotaUpdated) hooks.onQuotaUpdated(errBody.quota);
            }
            if (errBody && errBody.code) errCode = String(errBody.code);
            if (errBody && errBody.error) errDetail = errBody.error;
          } catch (_) {
            // ignore JSON parse failure
          }
        }
        if (errCode === 'PRO_REQUIRED' && hooks.onRefreshAccessProfile) {
          hooks.onRefreshAccessProfile();
        }
        throw new Error(errDetail);
      }

      if (data && data.quota && typeof data.quota === 'object') {
        chatState.dailyQuota = data.quota;
        if (hooks.onQuotaUpdated) hooks.onQuotaUpdated(data.quota);
      }

      const replyText = (data && typeof data.reply === 'string' && data.reply.trim())
        ? data.reply.trim()
        : 'Berikut hasil analisis dari pesanmu.';

      const rawList = (data && Array.isArray(data.transactions))
        ? data.transactions
        : (data && data.transaction ? [data.transaction] : []);
      const normalizedTxs = rawList
        .map((item) => normalizeTransaction(item, userMsg.text, { replyText, singleTx: rawList.length === 1 }))
        .filter(Boolean);

      if (normalizedTxs.length === 0 && !image) {
        const fallbackGoalTx = parseDirectGoalDepositFallback(userMsg.text);
        if (fallbackGoalTx) {
          normalizedTxs.push(fallbackGoalTx);
        } else {
          const fallbackIncomeTx = parseDirectIncomeFallback(userMsg.text);
          if (fallbackIncomeTx) {
            normalizedTxs.push(fallbackIncomeTx);
          }
        }
      }

      // Mandatory pre-save interception for asset_buy (instrument allocation) and setor_target (target & real Sisa Kas)
      const blockedChecks = normalizedTxs
        .map((t) => getTransactionLockCheck(t))
        .filter((c) => c.locked);

      const finalReplyText = blockedChecks.length > 0
        ? buildBlockedTransactionReply(blockedChecks)
        : replyText;

      if (requestEpoch !== chatState.sessionEpoch) return;

      chatState.messages.push({
        id: uid(),
        role: 'assistant',
        text: finalReplyText,
        originalReplyText: blockedChecks.length > 0 ? replyText : null,
        transactions: normalizedTxs,
        transaction: normalizedTxs[0] || null,
        timestamp: formatTimeNow()
      });
    } catch (err) {
      if (requestEpoch !== chatState.sessionEpoch) return;
      const message = (err && err.message)
        ? err.message
        : 'Terjadi kendala saat menghubungi Asisten AI. Coba lagi beberapa saat.';
      chatState.messages.push({
        id: uid(),
        role: 'assistant',
        text: message,
        isError: true,
        timestamp: formatTimeNow()
      });
    } finally {
      if (requestEpoch === chatState.sessionEpoch) {
        chatState.isSending = false;
        render();
        scrollToBottom();
      }
    }
  }

  async function handleSaveTransaction(msgId, txId) {
    const requestEpoch = chatState.sessionEpoch;
    const tx = findMsgTransaction(msgId, txId);
    if (!tx || tx.saved || tx.isSaving) return;

    if (isUsdAssetTx(tx)) {
      if (!tx.totalUsd || tx.totalUsd <= 0 || !tx.totalAmount || tx.totalAmount <= 0) {
        tx.errorMessage = 'Total nominal harus lebih besar dari $0.00. Klik Edit untuk melengkapi.';
        render();
        return;
      }
    } else if (!tx.totalAmount || tx.totalAmount <= 0) {
      tx.errorMessage = 'Total nominal harus lebih besar dari Rp 0. Klik Edit untuk melengkapi.';
      render();
      return;
    }

    const balanceCheck = getTransactionLockCheck(tx);
    if (balanceCheck.locked) {
      render();
      return;
    }

    tx.isSaving = true;
    tx.errorMessage = '';
    render();

    try {
      let res;
      if (tx.type === 'income') {
        res = await hooks.saveIncomeTransaction(tx);
      } else if (tx.type === 'asset_buy') {
        res = await hooks.saveAssetTransaction(tx);
      } else if (tx.type === 'setor_target') {
        res = await hooks.saveGoalDepositTransaction(tx);
      } else {
        res = await hooks.saveExpenseTransaction(tx);
      }

      if (requestEpoch !== chatState.sessionEpoch) return;

      if (!res || !res.ok) {
        throw new Error((res && res.error) || 'Gagal menyimpan transaksi ke jurnal.');
      }

      tx.saved = true;
      tx.isEditing = false;
      tx.savedMessage = res.message || (res.synced
        ? 'Berhasil disimpan ke Jurnal & tersinkron ke Supabase'
        : 'Berhasil disimpan ke Jurnal (tersimpan lokal)');
    } catch (err) {
      if (requestEpoch !== chatState.sessionEpoch) return;
      tx.errorMessage = (err && err.message) ? err.message : 'Gagal menyimpan transaksi.';
    } finally {
      if (requestEpoch === chatState.sessionEpoch) {
        tx.isSaving = false;
        render();
      }
    }
  }

  async function handleSaveAllTransactions(msgId) {
    const requestEpoch = chatState.sessionEpoch;
    const msg = chatState.messages.find((m) => m.id === msgId);
    if (!msg) return;
    const list = getMsgTransactions(msg).filter(
      (t) => !t.saved && !t.isSaving && !t.isEditing && !getTransactionLockCheck(t).locked
    );
    for (const tx of list) {
      if (requestEpoch !== chatState.sessionEpoch) break;
      if (getTransactionLockCheck(tx).locked) continue;
      await handleSaveTransaction(msgId, tx.id);
    }
  }

  function bindEvents(root) {
    const fileInput = root.querySelector('#ai-image-input');
    const textInput = root.querySelector('#ai-text-input');
    const sendBtn = root.querySelector('#ai-send-btn');

    if (fileInput) {
      fileInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const requestEpoch = chatState.sessionEpoch;
        try {
          const compressed = await compressImageFile(file);
          if (requestEpoch !== chatState.sessionEpoch) return;
          chatState.pendingImage = compressed;
          render();
        } catch (err) {
          if (requestEpoch !== chatState.sessionEpoch) return;
          chatState.messages.push({
            id: uid(),
            role: 'assistant',
            text: (err && err.message) || 'Gagal memproses gambar.',
            isError: true,
            timestamp: formatTimeNow()
          });
          render();
          scrollToBottom();
        } finally {
          fileInput.value = '';
        }
      });
    }

    if (textInput) {
      textInput.addEventListener('input', () => {
        chatState.draftText = textInput.value;
        autoResizeTextarea();
        if (sendBtn) {
          sendBtn.disabled = chatState.isSending || (!chatState.draftText.trim() && !chatState.pendingImage);
        }
      });

      textInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          sendMessage();
        }
      });
    }

    root.querySelectorAll('[data-ai-quick-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prompt = btn.getAttribute('data-ai-quick-prompt') || '';
        if (prompt) sendMessage(prompt);
      });
    });

    root.querySelectorAll('[data-ai-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-ai-action');
        const msgId = btn.getAttribute('data-msg-id');
        const txId = btn.getAttribute('data-tx-id');

        if (action === 'pick-image' && fileInput) {
          fileInput.click();
        } else if (action === 'remove-image') {
          chatState.pendingImage = null;
          render();
        } else if (action === 'send-message') {
          sendMessage();
        } else if (action === 'reset-chat') {
          resetChatState();
        } else if (action === 'go-home') {
          hooks.onGoToHome();
        } else if (action === 'go-cashflow') {
          hooks.onGoToCashflow();
        } else if (action === 'go-account') {
          hooks.onGoToAccount();
        } else if (action === 'open-upgrade-pro') {
          if (hooks.onOpenUpgradeModal) hooks.onOpenUpgradeModal();
        } else if (action === 'save-tx' && msgId) {
          handleSaveTransaction(msgId, txId);
        } else if (action === 'save-all-tx' && msgId) {
          handleSaveAllTransactions(msgId);
        } else if (action === 'edit-tx' && msgId) {
          const tx = findMsgTransaction(msgId, txId);
          if (tx && !tx.saved) {
            tx.isEditing = true;
            tx.errorMessage = '';
            render();
          }
        } else if (action === 'cancel-edit' && msgId) {
          const tx = findMsgTransaction(msgId, txId);
          if (tx) {
            tx.isEditing = false;
            render();
          }
        }
      });
    });

    root.querySelectorAll('[data-ai-tx-type-select]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const msgId = sel.getAttribute('data-ai-tx-type-select');
        const txId = sel.getAttribute('data-tx-id');
        const tx = findMsgTransaction(msgId, txId);
        if (!tx) return;
        const form = sel.closest('form');
        if (form) {
          const fd = new FormData(form);
          const curDate = String(fd.get('date') || '').slice(0, 10);
          if (/^\d{4}-\d{2}-\d{2}$/.test(curDate)) tx.date = curDate;
          const curFx = Math.round(Number(fd.get('fxRateIdr') || 0));
          if (isFinite(curFx) && curFx >= 1000) tx.fxRateIdr = curFx;
          const curUsdRaw = fd.get('totalUsd');
          if (curUsdRaw !== null && curUsdRaw !== '') {
            const curUsd = Number(curUsdRaw);
            if (isFinite(curUsd) && curUsd > 0) {
              const effFx = tx.fxRateIdr >= 1000 ? tx.fxRateIdr : (Number(hooks.getUsdRate()) || 16000);
              tx.totalUsd = Math.round(curUsd * 10000) / 10000;
              tx.totalAmount = Math.round(tx.totalUsd * effFx);
            }
          } else {
            const curTotal = Math.round(Number(fd.get('totalAmount') || 0));
            if (isFinite(curTotal) && curTotal > 0) tx.totalAmount = curTotal;
          }
          const curNote = fd.get('note');
          if (typeof curNote === 'string') tx.note = curNote.trim();
        }
        const rawVal = sel.value;
        const nextType = rawVal === 'income'
          ? 'income'
          : ((rawVal === 'setor_target' || rawVal === 'goal_deposit')
            ? 'setor_target'
            : (rawVal === 'asset_buy' ? 'asset_buy' : 'expense'));
        tx.type = nextType;
        if (nextType === 'income') {
          if (ASSET_INSTRUMENTS.includes(tx.categoryOrInstrument) || EXPENSE_CATEGORIES.includes(tx.categoryOrInstrument)) {
            tx.categoryOrInstrument = 'Gaji Bulanan';
          } else {
            tx.categoryOrInstrument = normalizeIncomePos(tx.categoryOrInstrument);
          }
          tx.itemName = tx.categoryOrInstrument;
          tx.unit = 'transaksi';
          tx.currency = 'IDR';
          tx.totalUsd = 0;
        } else if (nextType === 'setor_target') {
          const activeGoals = getActiveGoalsList();
          const matched =
            matchActiveGoalFlexible(tx.goalId, activeGoals) ||
            matchActiveGoalFlexible(tx.itemName, activeGoals) ||
            activeGoals[0] ||
            null;
          tx.goalId = matched ? String(matched.id) : '';
          tx.itemName = matched ? String(matched.name) : (tx.itemName || 'Target Keuangan');
          tx.categoryOrInstrument = matched ? formatGoalInstLabel(matched.instrument) : 'Cash';
          tx.quantity = 1;
          tx.unit = 'setoran';
          tx.currency = 'IDR';
          tx.totalUsd = 0;
        } else if (nextType === 'asset_buy') {
          tx.categoryOrInstrument = normalizeInstrument(tx.categoryOrInstrument);
          tx.unit = defaultUnitForInstrument(tx.categoryOrInstrument);
          if (isUsdAssetInstrument(tx.categoryOrInstrument)) {
            const effFx = tx.fxRateIdr >= 1000 ? tx.fxRateIdr : Math.round(Number(hooks.getUsdRate()) || 16000);
            tx.fxRateIdr = effFx;
            tx.currency = 'USD';
            if (!(tx.totalUsd > 0) && tx.totalAmount > 0) {
              tx.totalUsd = Math.round((tx.totalAmount / effFx) * 100) / 100;
            }
          } else {
            tx.currency = 'IDR';
            tx.totalUsd = 0;
          }
        } else {
          if (ASSET_INSTRUMENTS.includes(tx.categoryOrInstrument) || INCOME_POS_OPTIONS.includes(tx.categoryOrInstrument)) {
            tx.categoryOrInstrument = 'Lainnya';
          } else {
            tx.categoryOrInstrument = normalizeExpenseCategory(tx.categoryOrInstrument, `${tx.itemName || ''} ${tx.note || ''}`);
          }
          tx.unit = 'item';
          tx.currency = 'IDR';
          tx.totalUsd = 0;
        }
        render();
      });
    });

    root.querySelectorAll('[data-ai-tx-inst-select]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const msgId = sel.getAttribute('data-ai-tx-inst-select');
        const txId = sel.getAttribute('data-tx-id');
        const tx = findMsgTransaction(msgId, txId);
        if (!tx || tx.type !== 'asset_buy') return;
        const form = sel.closest('form');
        const wasUsd = isUsdAssetInstrument(tx.categoryOrInstrument);
        if (form) {
          const fd = new FormData(form);
          const curDate = String(fd.get('date') || '').slice(0, 10);
          if (/^\d{4}-\d{2}-\d{2}$/.test(curDate)) tx.date = curDate;
          const curItem = String(fd.get('itemName') || '').trim();
          if (curItem) tx.itemName = curItem;
          const curQty = Number(fd.get('quantity') || 0);
          if (isFinite(curQty) && curQty > 0) tx.quantity = curQty;
          const curFx = Math.round(Number(fd.get('fxRateIdr') || 0));
          if (isFinite(curFx) && curFx >= 1000) tx.fxRateIdr = curFx;
          const curNote = fd.get('note');
          if (typeof curNote === 'string') tx.note = curNote.trim();
          if (wasUsd) {
            const curUsd = Number(fd.get('totalUsd') || 0);
            const effFx = tx.fxRateIdr >= 1000 ? tx.fxRateIdr : Math.round(Number(hooks.getUsdRate()) || 16000);
            if (isFinite(curUsd) && curUsd > 0) {
              tx.totalUsd = Math.round(curUsd * 10000) / 10000;
              tx.totalAmount = Math.round(tx.totalUsd * effFx);
            }
          } else {
            const curTotal = Math.round(Number(fd.get('totalAmount') || 0));
            if (isFinite(curTotal) && curTotal > 0) tx.totalAmount = curTotal;
          }
        }
        const nextInst = normalizeInstrument(sel.value);
        const nextIsUsd = isUsdAssetInstrument(nextInst);
        tx.categoryOrInstrument = nextInst;
        tx.unit = defaultUnitForInstrument(nextInst);
        if (nextIsUsd) {
          const effFx = tx.fxRateIdr >= 1000 ? tx.fxRateIdr : Math.round(Number(hooks.getUsdRate()) || 16000);
          tx.fxRateIdr = effFx;
          tx.currency = 'USD';
          if (!wasUsd || !(tx.totalUsd > 0)) {
            tx.totalUsd = tx.totalAmount > 0 ? Math.round((tx.totalAmount / effFx) * 100) / 100 : 0;
          }
          if (nextInst === 'USD Cash' && tx.totalUsd > 0) {
            tx.quantity = tx.totalUsd;
          }
        } else {
          tx.currency = 'IDR';
          tx.totalUsd = 0;
        }
        render();
      });
    });

    root.querySelectorAll('[data-ai-tx-form]').forEach((form) => {
      const catInput = form.querySelector('input[name="categoryOrInstrument"]');
      const pillButtons = form.querySelectorAll('[data-ai-income-pill]');
      const usdInput = form.querySelector('input[name="totalUsd"]');
      const fxInput = form.querySelector('input[name="fxRateIdr"]');
      const usdPreviewEl = form.querySelector('[data-ai-usd-preview]');

      const syncUsdPreview = () => {
        if (!usdInput || !usdPreviewEl) return;
        const u = Number(usdInput.value || 0);
        const fx = Math.round(Number((fxInput && fxInput.value) || hooks.getUsdRate() || 16000));
        const estIdr = (isFinite(u) && u > 0 && isFinite(fx) && fx >= 1000) ? Math.round(u * fx) : 0;
        usdPreviewEl.textContent = `Setara ≈ ${hooks.formatRp(estIdr)}`;
      };
      if (usdInput) usdInput.addEventListener('input', syncUsdPreview);
      if (fxInput) fxInput.addEventListener('input', syncUsdPreview);

      const syncActivePills = () => {
        if (!catInput || pillButtons.length === 0) return;
        const curVal = String(catInput.value || '').trim().toLowerCase();
        pillButtons.forEach((pBtn) => {
          const pillVal = String(pBtn.getAttribute('data-ai-income-pill') || '').trim().toLowerCase();
          pBtn.classList.toggle('is-active', curVal === pillVal);
        });
      };

      pillButtons.forEach((pBtn) => {
        pBtn.addEventListener('click', () => {
          const val = pBtn.getAttribute('data-ai-income-pill') || '';
          if (catInput && val) {
            catInput.value = val;
            syncActivePills();
          }
        });
      });

      if (catInput && pillButtons.length > 0) {
        catInput.addEventListener('input', syncActivePills);
      }

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const msgId = form.getAttribute('data-ai-tx-form');
        const txId = form.getAttribute('data-tx-id');
        const tx = findMsgTransaction(msgId, txId);
        if (!tx) return;

        const fd = new FormData(form);
        const rawType = fd.get('type');
        const nextType = rawType === 'income'
          ? 'income'
          : ((rawType === 'setor_target' || rawType === 'goal_deposit')
            ? 'setor_target'
            : (rawType === 'asset_buy' ? 'asset_buy' : 'expense'));
        const nextDate = String(fd.get('date') || todayIso()).slice(0, 10);
        const nextItem = String(fd.get('itemName') || '').trim();
        const nextCat = String(fd.get('categoryOrInstrument') || '').trim();
        const nextGoalId = String(fd.get('goalId') || '').trim();
        const nextQty = Number(fd.get('quantity') || 1);
        const nextUnit = String(fd.get('unit') || '').trim();
        const nextNote = String(fd.get('note') || '').trim();

        const prevQty = Number(tx.quantity) || 0;
        const prevTotalUsd = Number(tx.totalUsd) || 0;
        const prevTotalAmount = Number(tx.totalAmount) || 0;
        const prevInst = tx.categoryOrInstrument;

        tx.type = nextType;
        tx.date = /^\d{4}-\d{2}-\d{2}$/.test(nextDate) ? nextDate : todayIso();
        if (nextType === 'income') {
          tx.categoryOrInstrument = normalizeIncomePos(nextCat, '', nextNote);
          tx.itemName = tx.categoryOrInstrument;
          tx.quantity = 1;
          tx.unit = 'transaksi';
          tx.currency = 'IDR';
          tx.totalUsd = 0;
          tx.feeUsd = 0;
          tx.feeIdr = 0;
          tx.feeIncludedInTotal = false;
          const nextTotal = Math.round(Number(fd.get('totalAmount') || 0));
          tx.totalAmount = isFinite(nextTotal) && nextTotal > 0 ? nextTotal : 0;
        } else if (nextType === 'setor_target') {
          const activeGoals = getActiveGoalsList();
          const matched =
            matchActiveGoalFlexible(nextGoalId, activeGoals) ||
            matchActiveGoalFlexible(nextItem, activeGoals);
          tx.goalId = matched ? String(matched.id) : nextGoalId;
          tx.itemName = matched ? String(matched.name) : (nextItem || tx.itemName || 'Target Keuangan');
          tx.categoryOrInstrument = matched ? formatGoalInstLabel(matched.instrument) : 'Cash';
          tx.quantity = 1;
          tx.unit = 'setoran';
          tx.currency = 'IDR';
          tx.totalUsd = 0;
          tx.feeUsd = 0;
          tx.feeIdr = 0;
          tx.feeIncludedInTotal = false;
          const nextTotal = Math.round(Number(fd.get('totalAmount') || 0));
          tx.totalAmount = isFinite(nextTotal) && nextTotal > 0 ? nextTotal : 0;
        } else if (nextType === 'asset_buy') {
          tx.itemName = nextItem || tx.itemName;
          tx.categoryOrInstrument = normalizeInstrument(nextCat);
          tx.quantity = isFinite(nextQty) && nextQty > 0 ? nextQty : 1;
          tx.unit = nextUnit || defaultUnitForInstrument(tx.categoryOrInstrument);
          if (isUsdAssetInstrument(tx.categoryOrInstrument)) {
            const nextFxRaw = Math.round(Number(fd.get('fxRateIdr') || 0));
            const effFx = isFinite(nextFxRaw) && nextFxRaw >= 1000
              ? nextFxRaw
              : Math.round(tx.fxRateIdr >= 1000 ? tx.fxRateIdr : (Number(hooks.getUsdRate()) || 16000));
            const nextUsdRaw = Number(fd.get('totalUsd') || 0);
            const nextUsd = isFinite(nextUsdRaw) && nextUsdRaw > 0
              ? Math.round(nextUsdRaw * 10000) / 10000
              : 0;
            tx.currency = 'USD';
            tx.fxRateIdr = effFx;
            tx.totalUsd = nextUsd;
            tx.totalAmount = nextUsd > 0 ? Math.round(nextUsd * effFx) : 0;
            if (tx.categoryOrInstrument === 'USD Cash' && nextUsd > 0) {
              tx.quantity = nextUsd;
              tx.unit = 'USD';
              tx.pricePerUnit = effFx;
            } else {
              const usdChanged = Math.abs(nextUsd - prevTotalUsd) > 1e-6;
              const qtyChanged = Math.abs(tx.quantity - prevQty) > 1e-8;
              if (usdChanged || qtyChanged) {
                tx.feeUsd = 0;
                tx.feeIdr = 0;
                tx.feeIncludedInTotal = false;
                tx.pricePerUnit = tx.quantity > 0 && nextUsd > 0
                  ? Math.round((nextUsd / tx.quantity) * 10000) / 10000
                  : 0;
              } else if (tx.feeUsd > 0) {
                tx.feeIdr = Math.round(tx.feeUsd * effFx);
              }
            }
          } else {
            tx.currency = 'IDR';
            tx.totalUsd = 0;
            tx.feeUsd = 0;
            const nextTotal = Math.round(Number(fd.get('totalAmount') || 0));
            tx.totalAmount = isFinite(nextTotal) && nextTotal > 0 ? nextTotal : 0;
            const totalChanged = Math.abs(tx.totalAmount - prevTotalAmount) > 0.5;
            const qtyChanged = Math.abs(tx.quantity - prevQty) > 1e-8;
            const instChanged = tx.categoryOrInstrument !== prevInst;
            if (tx.categoryOrInstrument === 'Saham ID') {
              const curPrice = Number(tx.pricePerUnit) || 0;
              const expectedIdr = tx.quantity * 100 * curPrice;
              if (totalChanged || qtyChanged || instChanged || curPrice <= 0 || (tx.totalAmount > 0 && Math.abs(expectedIdr - tx.totalAmount) / tx.totalAmount > 0.15)) {
                tx.pricePerUnit = tx.quantity > 0 && tx.totalAmount > 0
                  ? Math.round(tx.totalAmount / (tx.quantity * 100))
                  : 0;
              }
            } else if (tx.categoryOrInstrument === 'BTC' || tx.categoryOrInstrument === 'Gold') {
              const curPrice = Number(tx.pricePerUnit) || 0;
              const expectedIdr = tx.quantity * curPrice;
              if (totalChanged || qtyChanged || instChanged || curPrice <= 0 || (tx.totalAmount > 0 && Math.abs(expectedIdr - tx.totalAmount) / tx.totalAmount > 0.15)) {
                tx.pricePerUnit = tx.quantity > 0 && tx.totalAmount > 0
                  ? Math.round((tx.totalAmount / tx.quantity) * 100) / 100
                  : 0;
              }
            } else {
              tx.pricePerUnit = tx.totalAmount;
            }
          }
        } else {
          tx.itemName = nextItem || tx.itemName;
          tx.categoryOrInstrument = normalizeExpenseCategory(nextCat, `${nextItem} ${nextNote}`);
          tx.quantity = isFinite(nextQty) && nextQty > 0 ? nextQty : 1;
          tx.unit = nextUnit || 'item';
          tx.currency = 'IDR';
          tx.totalUsd = 0;
          tx.feeUsd = 0;
          tx.feeIdr = 0;
          tx.feeIncludedInTotal = false;
          const nextTotal = Math.round(Number(fd.get('totalAmount') || 0));
          tx.totalAmount = isFinite(nextTotal) && nextTotal > 0 ? nextTotal : 0;
        }
        tx.note = nextNote;
        tx.isEditing = false;
        tx.errorMessage = '';
        render();
      });
    });
  }

  function init(config) {
    hooks = Object.assign({}, hooks, config || {});
    chatState.activeUserId = getCurrentUserId();
  }

  global.ChatAIUI = {
    init,
    render,
    reset: resetChatState,
    syncAccount: (userId) => {
      const changed = syncActiveUser(userId);
      if (changed) render();
      return changed;
    }
  };
})(window);
