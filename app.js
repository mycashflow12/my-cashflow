/* ==========================================================================
   GrowFlow — Offline Mobile Web App / PWA Logic
   Personal Monthly Cashflow & Investment Allocation Tracker
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'my_cashflow_pwa_state_v1';

  const MONTH_NAMES = [
    'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI',
    'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'
  ];

  const MONTH_SHORT_NAMES = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'
  ];

  function uid() {
    return 'id_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function createDefaultIncomeItems(useSeedIds = false) {
    return [
      { id: useSeedIds ? 's1_inc_1' : uid(), name: 'Gaji Bulanan', amount: 0, note: '' },
      { id: useSeedIds ? 's1_inc_2' : uid(), name: 'Bonus', amount: 0, note: '' },
      { id: useSeedIds ? 's1_inc_3' : uid(), name: 'Side', amount: 0, note: '' }
    ];
  }

  function createDefaultAllocationItems(useSeedIds = false) {
    return [
      { id: useSeedIds ? 's1_al_1' : uid(), name: 'Tempat Tinggal', amount: 0, type: 'expense', note: '' },
      { id: useSeedIds ? 's1_al_2' : uid(), name: 'Lifestyle & Hobi', amount: 0, type: 'expense', note: '' },
      { id: useSeedIds ? 's1_al_3' : uid(), name: 'Rupiah (IDR)', amount: 0, type: 'emergency', note: '' },
      { id: useSeedIds ? 's1_al_4' : uid(), name: 'USD Cash', amount: 0, type: 'emergency', note: '' },
      { id: useSeedIds ? 's1_al_5' : uid(), name: 'RDPU', amount: 0, type: 'investment', note: '' },
      { id: useSeedIds ? 's1_al_6' : uid(), name: 'Bonds', amount: 0, type: 'investment', note: '' },
      { id: useSeedIds ? 's1_al_7' : uid(), name: 'Gold', amount: 0, type: 'investment', note: '' },
      { id: useSeedIds ? 's1_al_8' : uid(), name: 'Saham ID', amount: 0, type: 'investment', note: '' },
      { id: useSeedIds ? 's1_al_9' : uid(), name: 'US ETF', amount: 0, type: 'investment', note: '' },
      { id: useSeedIds ? 's1_al_10' : uid(), name: 'US Stock', amount: 0, type: 'investment', note: '' },
      { id: useSeedIds ? 's1_al_11' : uid(), name: 'BTC', amount: 0, type: 'investment', note: '' }
    ];
  }

  function createSeedData() {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    const label = `${MONTH_NAMES[curMonth - 1]} ${curYear}`;
    const id = `${curYear}-${String(curMonth).padStart(2, '0')}_init`;
    return [
      {
        id,
        label,
        year: curYear,
        month: curMonth,
        income: createDefaultIncomeItems(true),
        allocations: createDefaultAllocationItems(true),
        dailyExpenses: []
      }
    ];
  }

  function createSampleSeedData() {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    const label = `${MONTH_NAMES[curMonth - 1]} ${curYear}`;
    const id = `${curYear}-${String(curMonth).padStart(2, '0')}_sample`;
    return [
      {
        id,
        label,
        year: curYear,
        month: curMonth,
        income: [
          { id: 's1_inc_1', name: 'Gaji Bulanan', amount: 5000000, note: '' },
          { id: 's1_inc_2', name: 'Bonus', amount: 500000, note: '' },
          { id: 's1_inc_3', name: 'Side', amount: 0, note: '' }
        ],
        allocations: [
          { id: 's1_al_1', name: 'Tempat Tinggal', amount: 1000000, type: 'expense', note: '' },
          { id: 's1_al_2', name: 'Lifestyle & Hobi', amount: 500000, type: 'expense', note: '' },
          { id: 's1_al_3', name: 'Rupiah (IDR)', amount: 500000, type: 'emergency', note: '' },
          { id: 's1_al_4', name: 'USD Cash', amount: 250000, type: 'emergency', note: '' },
          { id: 's1_al_5', name: 'RDPU', amount: 0, type: 'investment', note: '' },
          { id: 's1_al_6', name: 'Bonds', amount: 0, type: 'investment', note: '' },
          { id: 's1_al_7', name: 'Gold', amount: 0, type: 'investment', note: '' },
          { id: 's1_al_8', name: 'Saham ID', amount: 1500000, type: 'investment', note: '' },
          { id: 's1_al_9', name: 'US ETF', amount: 500000, type: 'investment', note: '' },
          { id: 's1_al_10', name: 'US Stock', amount: 0, type: 'investment', note: '' },
          { id: 's1_al_11', name: 'BTC', amount: 200000, type: 'investment', note: '' }
        ],
        dailyExpenses: []
      }
    ];
  }

  const INITIAL_ASSETS_TAB_ID = '__initial_assets__';

  function createDefaultInitialAssets() {
    return {
      assets: [],
      cash: 0,
      skipped: false
    };
  }

  // Application State
  const state = {
    months: [],
    initialAssets: createDefaultInitialAssets(),
    financialGoals: [],
    activeTab: 'overview',      // 'overview' | 'cashflow' | 'analytics' | 'data'
    hideBalance: false,
    hideZeroInstruments: false,
    hideZeroAllocations: false,
    includeRdpuInEmergency: false,
    includeCashEmergencyInTotalAssets: true,
    selectedMonthId: null,
    cashflowViewMode: 'grid', // 'single' | 'grid' (desktop toggle; mobile always single)
    cashflowPanel: 'list',    // 'list' (Daftar) | 'calendar' (Kalender Arus Kas)
    selectedChartIdx: null,
    selectedNetWorthChartIdx: null,
    selectedAnalyticsChartIdx: null,
    selectedSlices: {},         // monthId -> itemId
    expandedDailyMonths: {},    // monthId -> boolean
    deferredPrompt: null,
    auth: {
      ready: false,
      user: null,
      busy: false,
      syncStatus: 'local', // 'local' | 'syncing' | 'synced' | 'offline' | 'error'
      lastSyncedAt: null,
      syncError: null
    },
    fx: {
      rate: null,
      updatedAt: null,
      source: null,
      loading: false,
      customUrl: ''
    },
    sim: {
      years: 10,
      cagr: 10,
      customInitial: null,
      customMonthly: null,
      selectedYear: null,
      isInspecting: false
    },
    analytics: {
      subTab: 'cashflow',          // 'cashflow' | 'portfolio'
      period: 'all',               // '3m' | '6m' | '1y' | 'all'
      expenseScope: 'all',         // 'current' | 'all'
      saveRateTargetPct: 20,       // editable target % (1-100)
      runwayTargetMonths: 6,       // editable runway target in months (1-36)
      selectedExpenseSlice: null,
      showAllExpenseCategories: false,
      selectedPortfolioSlice: null,
      calendarYear: new Date().getFullYear(),
      calendarMonth: new Date().getMonth() + 1,
      calendarSelectedDate: null
    },
    equitySnapshots: {},       // 'YYYY-MM' -> number (frozen end-of-month Total Equity)
    portfolioEquitySnapshots: {}, // 'YYYY-MM' -> number (frozen end-of-month Portofolio Investasi Equity)
    trash: [],                 // FIFO soft-deleted items (max 30, newest first)
    accountSubView: 'main',    // 'main' | 'trash' | 'master'
    openMonthMenuId: null,     // monthId of currently open "..." dropdown
    access: {
      loaded: false,
      loading: false,
      role: 'user',            // 'user' | 'master'
      plan: 'free',            // 'free' | 'pro'
      effective_plan: 'free',  // 'free' | 'pro'
      pro_expires_at: null,
      ai_suspended: false,
      pro_daily_ai_limit: 20,
      ai_used_today: 0,
      ai_remaining_today: 20
    },
    masterPanel: {
      loading: false,
      savingLimit: false,
      error: null,
      summary: null,
      users: [],
      search: '',
      filter: 'all'            // 'all' | 'pro' | 'free' | 'active7d'
    }
  };

  const MASTER_ADMIN_EMAIL = 'mycashflow121206@gmail.com';
  // Jika ingin tombol "Hubungi Admin untuk Aktivasi PRO" mengarah ke WhatsApp, isi misal: 'https://wa.me/6281234567890'
  const UPGRADE_WHATSAPP_URL = '';
  const ACTIVITY_TOUCH_THROTTLE_MS = 5 * 60 * 1000;
  let lastActivityTouchAt = 0;

  const HIDE_BALANCE_STORAGE_KEY = 'my_cashflow_hide_balance_v1';
  const HIDE_ZERO_INSTRUMENTS_STORAGE_KEY = 'my_cashflow_hide_zero_instruments_v1';
  const HIDE_ZERO_ALLOCATIONS_STORAGE_KEY = 'my_cashflow_hide_zero_allocations_v1';
  const INCLUDE_RDPU_EMERGENCY_STORAGE_KEY = 'my_cashflow_include_rdpu_emergency_v1';
  const INCLUDE_CASH_EMERGENCY_IN_TOTAL_STORAGE_KEY = 'my_cashflow_include_cash_emergency_in_total_v1';
  const STANDARD_HOME_INVESTMENT_NAMES = ['Saham ID', 'US Stock', 'US ETF', 'RDPU', 'Gold', 'Bonds', 'BTC'];
  const SIM_PREFS_STORAGE_KEY = 'my_cashflow_sim_prefs_v1';
  const ANALYTICS_PREFS_STORAGE_KEY = 'my_cashflow_analytics_prefs_v1';
  const TRASH_STORAGE_KEY = 'my_cashflow_trash_v1';
  const TRASH_MAX_ITEMS = 30;
  const SIM_MAX_YEARS = 70;
  const SIM_MAX_CAGR = 70;
  const EQUITY_SNAPSHOTS_STORAGE_KEY = 'my_cashflow_equity_snapshots_v1';
  const PORTFOLIO_EQUITY_SNAPSHOTS_STORAGE_KEY = 'my_cashflow_portfolio_equity_snapshots_v1';
  const MASKED_NOMINAL = 'Rp ••••••••';
  const MASKED_USD_NOMINAL = '$ •••••';
  const MASKED_ANALYTICS_NOMINAL = 'Rp •••••••';

  function normalizeAnalyticsPrefs(raw) {
    const out = { saveRateTargetPct: 20, runwayTargetMonths: 6 };
    if (!raw || typeof raw !== 'object') return out;
    const sr = Number(raw.saveRateTargetPct);
    if (isFinite(sr) && sr >= 1 && sr <= 100) {
      out.saveRateTargetPct = Math.round(sr);
    }
    const rw = Number(raw.runwayTargetMonths);
    if (isFinite(rw) && rw >= 1 && rw <= 36) {
      out.runwayTargetMonths = Math.round(rw * 10) / 10;
    }
    return out;
  }

  function loadAnalyticsPrefs() {
    try {
      const raw = localStorage.getItem(ANALYTICS_PREFS_STORAGE_KEY);
      if (!raw) return;
      const prefs = normalizeAnalyticsPrefs(JSON.parse(raw));
      state.analytics.saveRateTargetPct = prefs.saveRateTargetPct;
      state.analytics.runwayTargetMonths = prefs.runwayTargetMonths;
    } catch (err) {
      // ignore storage errors
    }
  }

  function saveAnalyticsPrefs() {
    const prefs = normalizeAnalyticsPrefs({
      saveRateTargetPct: state.analytics.saveRateTargetPct,
      runwayTargetMonths: state.analytics.runwayTargetMonths
    });
    state.analytics.saveRateTargetPct = prefs.saveRateTargetPct;
    state.analytics.runwayTargetMonths = prefs.runwayTargetMonths;
    try {
      localStorage.setItem(ANALYTICS_PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch (err) {
      // ignore storage errors
    }
    scheduleCloudSync();
  }

  function normalizeEquitySnapshots(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach((k) => {
      if (!/^\d{4}-\d{2}$/.test(k)) return;
      const val = Number(raw[k]);
      if (isFinite(val)) out[k] = Math.round(val);
    });
    return out;
  }

  function loadEquitySnapshots() {
    try {
      const raw = localStorage.getItem(EQUITY_SNAPSHOTS_STORAGE_KEY);
      if (raw) {
        state.equitySnapshots = normalizeEquitySnapshots(JSON.parse(raw));
      }
    } catch (err) {
      state.equitySnapshots = {};
    }
    try {
      const rawPortfolio = localStorage.getItem(PORTFOLIO_EQUITY_SNAPSHOTS_STORAGE_KEY);
      if (rawPortfolio) {
        state.portfolioEquitySnapshots = normalizeEquitySnapshots(JSON.parse(rawPortfolio));
      }
    } catch (err) {
      state.portfolioEquitySnapshots = {};
    }
  }

  function saveEquitySnapshots() {
    try {
      localStorage.setItem(EQUITY_SNAPSHOTS_STORAGE_KEY, JSON.stringify(state.equitySnapshots || {}));
    } catch (err) {
      // ignore storage errors
    }
  }

  function savePortfolioEquitySnapshots() {
    try {
      localStorage.setItem(PORTFOLIO_EQUITY_SNAPSHOTS_STORAGE_KEY, JSON.stringify(state.portfolioEquitySnapshots || {}));
    } catch (err) {
      // ignore storage errors
    }
  }

  function recordEquitySnapshot(monthKey, equityVal) {
    if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return;
    const rounded = Math.round(Number(equityVal) || 0);
    if (!state.equitySnapshots || typeof state.equitySnapshots !== 'object') {
      state.equitySnapshots = {};
    }
    if (state.equitySnapshots[monthKey] !== rounded) {
      state.equitySnapshots[monthKey] = rounded;
      saveEquitySnapshots();
    }
  }

  function recordPortfolioEquitySnapshot(monthKey, equityVal) {
    if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return;
    const rounded = Math.round(Number(equityVal) || 0);
    if (!state.portfolioEquitySnapshots || typeof state.portfolioEquitySnapshots !== 'object') {
      state.portfolioEquitySnapshots = {};
    }
    if (state.portfolioEquitySnapshots[monthKey] !== rounded) {
      state.portfolioEquitySnapshots[monthKey] = rounded;
      savePortfolioEquitySnapshots();
    }
  }

  function shiftEquitySnapshotsByCashDelta(cashDelta) {
    const delta = Math.round(Number(cashDelta) || 0);
    if (!delta || !state.equitySnapshots || typeof state.equitySnapshots !== 'object') return;
    const keys = Object.keys(state.equitySnapshots);
    if (!keys.length) return;
    let changed = false;
    keys.forEach((k) => {
      const cur = Number(state.equitySnapshots[k]);
      if (isFinite(cur)) {
        state.equitySnapshots[k] = Math.round(cur + delta);
        changed = true;
      }
    });
    if (changed) {
      saveEquitySnapshots();
    }
  }

  function loadSimPrefs() {
    try {
      const raw = localStorage.getItem(SIM_PREFS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const yr = parseInt(parsed.years, 10);
        if (isFinite(yr)) {
          state.sim.years = Math.min(SIM_MAX_YEARS, Math.max(1, yr));
        }
        const cg = parseFloat(parsed.cagr);
        if (isFinite(cg)) {
          state.sim.cagr = Math.min(SIM_MAX_CAGR, Math.max(1, Math.round(cg * 10) / 10));
        }
      }
    } catch (err) {
      // ignore storage errors
    }
  }

  function saveSimPrefs() {
    try {
      localStorage.setItem(SIM_PREFS_STORAGE_KEY, JSON.stringify({
        years: state.sim.years,
        cagr: state.sim.cagr
      }));
    } catch (err) {
      // ignore storage errors
    }
    scheduleCloudSync();
  }

  function maskOverviewMoney(text) {
    return state.hideBalance ? MASKED_NOMINAL : text;
  }

  function maskAnalyticsMoney(text) {
    return state.hideBalance ? MASKED_ANALYTICS_NOMINAL : text;
  }

  const MASKED_SIM_NOMINAL = 'Rp •••••••';

  function maskSimMoney(text) {
    return state.hideBalance ? MASKED_SIM_NOMINAL : text;
  }

  const DEFAULT_FX_URL = 'https://script.google.com/macros/s/AKfycbxrjixEEivZrL2x6_1mztyeChoa28UJt-7kKEh-x6F7SkSC69-H195zg9jVhA8CKz7a/exec';
  const FX_STORAGE_KEY = 'my_cashflow_usd_idr_v1';
  const FX_URL_STORAGE_KEY = 'my_cashflow_fx_url_v1';
  const FX_TTL_DEFAULT_MS = 15 * 60 * 1000;
  const FX_TTL_CUSTOM_MS = 5 * 60 * 1000;

  function loadFxCache() {
    state.fx.customUrl = DEFAULT_FX_URL;
    try {
      const savedUrl = localStorage.getItem(FX_URL_STORAGE_KEY);
      if (savedUrl && savedUrl.trim().startsWith('https://')) {
        state.fx.customUrl = savedUrl.trim();
      }
      const raw = localStorage.getItem(FX_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.rate === 'number' && parsed.rate > 0) {
        state.fx.rate = parsed.rate;
        state.fx.updatedAt = parsed.updatedAt || null;
        state.fx.source = parsed.source || null;
      }
    } catch (err) {}
  }

  function saveFxCustomUrl(url) {
    const clean = String(url || '').trim();
    state.fx.customUrl = clean || DEFAULT_FX_URL;
    try {
      if (clean) localStorage.setItem(FX_URL_STORAGE_KEY, clean);
      else localStorage.removeItem(FX_URL_STORAGE_KEY);
    } catch (err) {}
  }

  function saveFxCache(rate, source) {
    const nowIso = new Date().toISOString();
    state.fx.rate = rate;
    state.fx.updatedAt = nowIso;
    state.fx.source = source || null;
    try {
      localStorage.setItem(FX_STORAGE_KEY, JSON.stringify({ rate, updatedAt: nowIso, source: state.fx.source }));
    } catch (err) {}
  }

  async function fetchJsonWithTimeout(url, timeoutMs = 8000) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function fetchUsdToIdr(force = false) {
    if (state.fx.loading) return;
    const ttl = state.fx.customUrl ? FX_TTL_CUSTOM_MS : FX_TTL_DEFAULT_MS;
    if (!force && state.fx.rate && state.fx.updatedAt) {
      const age = Date.now() - new Date(state.fx.updatedAt).getTime();
      if (isFinite(age) && age < ttl) return;
    }

    state.fx.loading = true;
    if (state.activeTab === 'overview') renderOverview();
    if (state.activeTab === 'data') renderDataTab();

    const providers = [];
    if (state.fx.customUrl && state.fx.customUrl.startsWith('https://')) {
      providers.push({
        name: 'Google Finance',
        load: async () => {
          const d = await fetchJsonWithTimeout(state.fx.customUrl, 10000);
          return Number((d && d.rate) || (d && d.rates && d.rates.IDR));
        }
      });
    }
    providers.push(
      {
        name: 'ExchangeRate-API',
        load: async () => {
          const d = await fetchJsonWithTimeout('https://open.er-api.com/v6/latest/USD');
          return d && d.rates && Number(d.rates.IDR);
        }
      },
      {
        name: 'Frankfurter',
        load: async () => {
          const d = await fetchJsonWithTimeout('https://api.frankfurter.app/latest?from=USD&to=IDR');
          return d && d.rates && Number(d.rates.IDR);
        }
      },
      {
        name: 'Currency API',
        load: async () => {
          const d = await fetchJsonWithTimeout('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json');
          return d && d.usd && Number(d.usd.idr);
        }
      }
    );

    let fetchedRate = null;
    let fetchedSource = null;
    for (const provider of providers) {
      try {
        const rate = await provider.load();
        if (rate && isFinite(rate) && rate > 1000) {
          fetchedRate = rate;
          fetchedSource = provider.name;
          break;
        }
      } catch (err) {
        // try next fallback provider
      }
    }

    state.fx.loading = false;
    if (fetchedRate) {
      saveFxCache(fetchedRate, fetchedSource);
      if (force) showToast(`Kurs USD/IDR (${fetchedSource}): ${formatRp(fetchedRate)}`);
    } else if (force) {
      showToast(state.fx.rate ? 'Offline — menampilkan kurs terakhir' : 'Gagal memuat kurs');
    }

    if (state.activeTab === 'overview') renderOverview();
    if (state.activeTab === 'analytics') renderAnalytics();
    if (state.activeTab === 'data') renderDataTab();
  }

  // ==========================================================================
  // Persistence & Helpers
  // ==========================================================================

  const LEGACY_SEED_NOTE_RE = /^data\s+contoh\s*[—–-]+\s*edit\s+atau\s+import\s+json\s+anda\.?$/i;
  const BTC_MIGRATION_KEY = 'my_cashflow_migration_btc_v1';

  function normalizeLegacyLabel(name) {
    const raw = String(name == null ? '' : name).trim();
    if (/^dana\s+darurat(\s+rupiah)?$/i.test(raw)) return 'Rupiah (IDR)';
    if (/^dana\s+darurat\s+doll?ar$/i.test(raw)) return 'USD Cash';
    if (/^hobby\s*\/\s*lifestyle$/i.test(raw)) return 'Lifestyle & Hobi';
    if (/^invest\s+saham\s+lokal$/i.test(raw)) return 'Saham ID';
    if (/^invest\s+etf$/i.test(raw)) return 'US ETF';
    return raw;
  }

  function isUsdCashName(name) {
    const raw = String(name == null ? '' : name).trim();
    return /^usd\s*cash$/i.test(raw) || /^dana\s+darurat\s+doll?ar$/i.test(raw);
  }

  function isEmergencyIdrName(name) {
    const raw = String(name == null ? '' : name).trim();
    return /^rupiah\s*\(\s*idr\s*\)$/i.test(raw)
      || /^dana\s+darurat(\s+rupiah)?$/i.test(raw);
  }

  const CANONICAL_INSTRUMENT_NAMES = [
    'Dana Darurat', 'USD Cash', 'Saham ID', 'US Stock', 'US ETF', 'RDPU', 'Gold', 'Bonds', 'BTC'
  ];

  function canonicalInstrumentKey(name) {
    const normalized = normalizeLegacyLabel(name);
    if (isEmergencyIdrName(normalized)) return 'Dana Darurat';
    if (isUsdCashName(normalized)) return 'USD Cash';
    const low = normalized.toLowerCase();
    const matched = CANONICAL_INSTRUMENT_NAMES.find((c) => c.toLowerCase() === low);
    return matched || normalized;
  }

  function cleanLegacySeedNotes(months) {
    let changed = false;
    (months || []).forEach((m) => {
      ['income', 'incomes', 'allocations', 'dailyExpenses'].forEach((key) => {
        (Array.isArray(m[key]) ? m[key] : []).forEach((item) => {
          if (!item) return;
          if (typeof item.note === 'string' && LEGACY_SEED_NOTE_RE.test(item.note.trim())) {
            item.note = '';
            changed = true;
          }
          if (typeof item.name === 'string') {
            const nextName = normalizeLegacyLabel(item.name);
            if (nextName !== item.name) {
              item.name = nextName;
              changed = true;
            }
          }
        });
      });
    });
    return changed;
  }

  function ensureDefaultBtcAllocation(months) {
    try {
      if (localStorage.getItem(BTC_MIGRATION_KEY) === '1') return false;
    } catch (err) {
      // ignore storage read errors
    }
    if (!Array.isArray(months) || months.length === 0) return false;
    const targetMonth = findCurrentCalendarMonth() || months[months.length - 1];
    let changed = false;
    if (targetMonth) {
      if (!Array.isArray(targetMonth.allocations)) targetMonth.allocations = [];
      const hasBtc = targetMonth.allocations.some(
        (item) => item && /^btc$/i.test(String(item.name || '').trim())
      );
      if (!hasBtc) {
        targetMonth.allocations.push({
          id: uid(),
          name: 'BTC',
          amount: 200000,
          type: 'investment',
          note: ''
        });
        changed = true;
      }
    }
    try {
      localStorage.setItem(BTC_MIGRATION_KEY, '1');
    } catch (err) {
      // ignore storage write errors
    }
    return changed;
  }

  function normalizeInitialAssets(raw) {
    const assets = Array.isArray(raw && raw.assets)
      ? raw.assets.filter(Boolean).map((it) => ({
          id: it.id || uid(),
          name: normalizeLegacyLabel(it.name || ''),
          amount: Math.max(0, Number(it.amount) || 0),
          type: it.type === 'emergency' ? 'emergency' : 'investment',
          note: typeof it.note === 'string' ? it.note : ''
        }))
      : [];
    const cashVal = Number(raw && raw.cash);
    return {
      assets,
      cash: isFinite(cashVal) ? Math.max(0, cashVal) : 0,
      skipped: Boolean(raw && raw.skipped)
    };
  }

  function isInitialAssetsEmpty() {
    const init = state.initialAssets || createDefaultInitialAssets();
    const assets = Array.isArray(init.assets) ? init.assets : [];
    const cash = Number(init.cash) || 0;
    return assets.length === 0 && cash <= 0;
  }

  function shouldAutoOpenInitialAssets() {
    const init = state.initialAssets || createDefaultInitialAssets();
    return !init.skipped && isInitialAssetsEmpty();
  }

  function getDefaultCashflowTargetId() {
    if (shouldAutoOpenInitialAssets()) return INITIAL_ASSETS_TAB_ID;
    const curMonth = findCurrentCalendarMonth();
    return (curMonth && curMonth.id)
      || (state.months.length ? state.months[state.months.length - 1].id : INITIAL_ASSETS_TAB_ID);
  }

  function isGoalType(type) {
    return type === 'goal';
  }

  function normalizeGoalInstrument(raw) {
    const val = String(raw || '').trim().toLowerCase();
    if (val === 'rdpu') return 'rdpu';
    if (val === 'bonds' || val === 'bond' || val === 'obligasi' || val === 'sbn') return 'bonds';
    return 'cash';
  }

  function isYieldGoalInstrument(inst) {
    return inst === 'rdpu' || inst === 'bonds';
  }

  function getGoalDefaultReturnPct(inst) {
    return inst === 'bonds' ? 6.5 : 4.5;
  }

  function getGoalInstrumentLabel(inst) {
    if (inst === 'rdpu') return 'RDPU';
    if (inst === 'bonds') return 'Bonds';
    return 'Cash';
  }

  function getGoalInstrumentBadgeClass(inst) {
    if (inst === 'rdpu') return 'is-rdpu';
    if (inst === 'bonds') return 'is-bonds';
    return 'is-cash';
  }

  function normalizeFinancialGoal(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const now = new Date();
    const defaultTargetDate = new Date(now.getFullYear() + 1, now.getMonth(), 1);
    const name = String(raw.name || '').trim();
    if (!name) return null;
    const targetAmount = Math.max(0, Math.round(Number(raw.targetAmount) || 0));
    const targetYear = Math.min(2100, Math.max(2000, parseInt(raw.targetYear, 10) || defaultTargetDate.getFullYear()));
    const targetMonth = Math.min(12, Math.max(1, parseInt(raw.targetMonth, 10) || (defaultTargetDate.getMonth() + 1)));
    const instrument = normalizeGoalInstrument(raw.instrument);
    const hasYield = isYieldGoalInstrument(instrument);
    const scheme = raw.scheme === 'weekly' ? 'weekly' : 'monthly';
    const rawReturn = parseFloat(raw.expectedReturnPct);
    const expectedReturnPct = Number.isFinite(rawReturn)
      ? Math.min(50, Math.max(0, Math.round(rawReturn * 100) / 100))
      : getGoalDefaultReturnPct(instrument);
    const manualYieldDelta = Number.isFinite(Number(raw.manualYieldDelta))
      ? Math.round(Number(raw.manualYieldDelta))
      : 0;
    const hasManualVal = raw.manualCurrentValue !== null && raw.manualCurrentValue !== undefined && raw.manualCurrentValue !== '' && Number.isFinite(Number(raw.manualCurrentValue));
    const manualCurrentValue = hasManualVal ? Math.max(0, Math.round(Number(raw.manualCurrentValue))) : null;
    const status = (raw.status === 'completed' || raw.status === 'returned') ? raw.status : 'active';
    const settledMode = (raw.settledMode === 'spent' || raw.settledMode === 'return_cash')
      ? raw.settledMode
      : (status === 'completed' ? 'spent' : (status === 'returned' ? 'return_cash' : null));
    const settledAmount = Math.max(0, Math.round(Number(raw.settledAmount) || 0));
    return {
      id: String(raw.id || ('goal_' + uid())),
      name,
      targetAmount,
      targetYear,
      targetMonth,
      instrument,
      scheme,
      expectedReturnPct,
      manualYieldDelta: hasYield ? manualYieldDelta : 0,
      manualCurrentValue: hasYield ? manualCurrentValue : null,
      status,
      createdAt: String(raw.createdAt || now.toISOString()),
      settledAt: raw.settledAt ? String(raw.settledAt) : null,
      settledAmount,
      settledMode
    };
  }

  function normalizeFinancialGoals(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    list.forEach((raw) => {
      const g = normalizeFinancialGoal(raw);
      if (!g || seen.has(g.id)) return;
      seen.add(g.id);
      out.push(g);
    });
    return out;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.months) && parsed.months.length > 0) {
          state.months = parsed.months;
          state.initialAssets = normalizeInitialAssets(parsed.initialAssets);
          state.financialGoals = normalizeFinancialGoals(parsed.financialGoals);
          const labelsChanged = cleanLegacySeedNotes(state.months);
          const btcAdded = ensureDefaultBtcAllocation(state.months);
          if (labelsChanged || btcAdded) {
            saveState();
          }
          if (shouldAutoOpenInitialAssets()) {
            state.selectedMonthId = INITIAL_ASSETS_TAB_ID;
          } else {
            const curMonth = findCurrentCalendarMonth();
            state.selectedMonthId = (curMonth && curMonth.id) || parsed.selectedMonthId || state.months[state.months.length - 1].id;
          }
          return;
        }
      }
    } catch (err) {
      console.warn('Gagal memuat localStorage:', err);
    }
    state.months = createSeedData();
    state.initialAssets = createDefaultInitialAssets();
    state.financialGoals = [];
    state.selectedMonthId = getDefaultCashflowTargetId();
    try {
      localStorage.setItem(BTC_MIGRATION_KEY, '1');
    } catch (err) {
      // ignore
    }
    saveState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        months: state.months,
        initialAssets: state.initialAssets,
        financialGoals: state.financialGoals,
        selectedMonthId: state.selectedMonthId
      }));
    } catch (err) {
      console.warn('Gagal menyimpan localStorage:', err);
    }
    scheduleCloudSync();
  }

  // ==========================================================================
  // Undo / Redo History (Ctrl+Z / Cmd+Z & Mobile Recovery)
  // ==========================================================================

  const UNDO_HISTORY_STORAGE_KEY = 'my_cashflow_undo_history_v1';
  const MAX_UNDO_HISTORY = 20;

  let undoStack = [];
  let redoStack = [];

  function cloneStateSnapshot() {
    return {
      months: JSON.parse(JSON.stringify(state.months || [])),
      initialAssets: JSON.parse(JSON.stringify(state.initialAssets || createDefaultInitialAssets())),
      financialGoals: JSON.parse(JSON.stringify(state.financialGoals || [])),
      selectedMonthId: state.selectedMonthId || null
    };
  }

  function persistUndoHistory() {
    try {
      localStorage.setItem(UNDO_HISTORY_STORAGE_KEY, JSON.stringify(undoStack.slice(-15)));
    } catch (err) {
      try {
        localStorage.setItem(UNDO_HISTORY_STORAGE_KEY, JSON.stringify(undoStack.slice(-5)));
      } catch (_) {
        // ignore quota errors
      }
    }
  }

  function loadUndoHistory() {
    try {
      const raw = localStorage.getItem(UNDO_HISTORY_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        undoStack = parsed
          .filter((entry) => entry && entry.snapshot && Array.isArray(entry.snapshot.months))
          .slice(-MAX_UNDO_HISTORY);
      }
    } catch (err) {
      undoStack = [];
    }
  }

  function clearUndoHistory() {
    undoStack = [];
    redoStack = [];
    try {
      localStorage.removeItem(UNDO_HISTORY_STORAGE_KEY);
    } catch (err) {}
  }

  function pushUndoSnapshot(label) {
    undoStack.push({
      label: String(label || 'Perubahan terakhir'),
      at: Date.now(),
      snapshot: cloneStateSnapshot()
    });
    if (undoStack.length > MAX_UNDO_HISTORY) {
      undoStack = undoStack.slice(-MAX_UNDO_HISTORY);
    }
    redoStack = [];
    persistUndoHistory();
  }

  function applyHistorySnapshot(snapshot) {
    const prevCash = Math.round(Number(state.initialAssets && state.initialAssets.cash) || 0);
    state.months = JSON.parse(JSON.stringify(snapshot.months || []));
    state.initialAssets = normalizeInitialAssets(
      JSON.parse(JSON.stringify(snapshot.initialAssets || createDefaultInitialAssets()))
    );
    if (Array.isArray(snapshot.financialGoals)) {
      state.financialGoals = normalizeFinancialGoals(
        JSON.parse(JSON.stringify(snapshot.financialGoals))
      );
    }
    const nextCash = Math.round(Number(state.initialAssets && state.initialAssets.cash) || 0);
    shiftEquitySnapshotsByCashDelta(nextCash - prevCash);
    state.selectedMonthId = snapshot.selectedMonthId || getDefaultCashflowTargetId();
    if (state.months.length) {
      state.selectedChartIdx = state.months.length - 1;
      state.selectedNetWorthChartIdx = state.months.length - 1;
    }
  }

  function performUndo() {
    if (!undoStack.length) {
      showToast('Tidak ada perubahan untuk dibatalkan');
      return false;
    }
    const entry = undoStack.pop();
    redoStack.push({
      label: entry.label,
      at: Date.now(),
      snapshot: cloneStateSnapshot()
    });
    if (redoStack.length > MAX_UNDO_HISTORY) {
      redoStack = redoStack.slice(-MAX_UNDO_HISTORY);
    }
    applyHistorySnapshot(entry.snapshot);
    persistUndoHistory();
    saveState();
    closeModal();
    renderAll({ focusMonthId: state.selectedMonthId });
    if (state.activeTab === 'cashflow') {
      scrollCashflowToMonth(state.selectedMonthId);
    }
    showToast(`Dikembalikan: ${entry.label}`, {
      actionLabel: 'Ulangi',
      onAction: () => performRedo(),
      duration: 2250
    });
    return true;
  }

  function performRedo() {
    if (!redoStack.length) {
      showToast('Tidak ada perubahan untuk diulangi');
      return false;
    }
    const entry = redoStack.pop();
    undoStack.push({
      label: entry.label,
      at: Date.now(),
      snapshot: cloneStateSnapshot()
    });
    if (undoStack.length > MAX_UNDO_HISTORY) {
      undoStack = undoStack.slice(-MAX_UNDO_HISTORY);
    }
    applyHistorySnapshot(entry.snapshot);
    persistUndoHistory();
    saveState();
    closeModal();
    renderAll({ focusMonthId: state.selectedMonthId });
    if (state.activeTab === 'cashflow') {
      scrollCashflowToMonth(state.selectedMonthId);
    }
    showToast(`Diulangi: ${entry.label}`, {
      actionLabel: 'Urungkan',
      onAction: () => performUndo(),
      duration: 2250
    });
    return true;
  }

  // ==========================================================================
  // Sampah / Riwayat Hapus (Soft Delete FIFO Queue — Maks. 30 Item Terakhir)
  // ==========================================================================

  function normalizeTrashItem(raw) {
    if (!raw || typeof raw !== 'object' || !raw.kind || !raw.payload) return null;
    const validKinds = ['month', 'cashflow_income', 'cashflow_allocation', 'cashflow_daily', 'initial_asset', 'asset_tx'];
    if (!validKinds.includes(raw.kind)) return null;
    const amountIdr = Number(raw.amountIdr);
    const amountUsd = raw.amountUsd !== null && raw.amountUsd !== undefined && raw.amountUsd !== ''
      ? Number(raw.amountUsd)
      : null;
    return {
      trashId: String(raw.trashId || ('tr_' + uid())),
      kind: raw.kind,
      badge: String(raw.badge || 'Data'),
      title: String(raw.title || 'Item Terhapus'),
      subtitle: String(raw.subtitle || ''),
      amountIdr: isFinite(amountIdr) ? amountIdr : 0,
      amountUsd: (amountUsd !== null && isFinite(amountUsd) && amountUsd > 0) ? amountUsd : null,
      currency: raw.currency === 'USD' ? 'USD' : 'IDR',
      deletedAt: typeof raw.deletedAt === 'string' && raw.deletedAt ? raw.deletedAt : new Date().toISOString(),
      payload: raw.payload
    };
  }

  function normalizeTrashList(rawList) {
    if (!Array.isArray(rawList)) return [];
    const seen = new Set();
    const out = [];
    for (let i = 0; i < rawList.length; i++) {
      const item = normalizeTrashItem(rawList[i]);
      if (!item || seen.has(item.trashId)) continue;
      seen.add(item.trashId);
      out.push(item);
      if (out.length >= TRASH_MAX_ITEMS) break;
    }
    return out;
  }

  function saveTrashLocal() {
    try {
      localStorage.setItem(TRASH_STORAGE_KEY, JSON.stringify(state.trash));
    } catch (err) {
      console.warn('Gagal menyimpan Sampah ke localStorage:', err);
    }
  }

  function saveTrashBin() {
    state.trash = normalizeTrashList(state.trash);
    saveTrashLocal();
    scheduleCloudSync();
  }

  function loadTrashBin() {
    try {
      const raw = localStorage.getItem(TRASH_STORAGE_KEY);
      if (!raw) {
        state.trash = [];
        return;
      }
      state.trash = normalizeTrashList(JSON.parse(raw));
    } catch (err) {
      state.trash = [];
    }
  }

  function clearTrashLocal() {
    state.trash = [];
    state.accountSubView = 'main';
    try {
      localStorage.removeItem(TRASH_STORAGE_KEY);
    } catch (err) {}
  }

  function addToTrash(entryInput) {
    const record = normalizeTrashItem({
      ...entryInput,
      trashId: 'tr_' + uid(),
      deletedAt: new Date().toISOString()
    });
    if (!record) return null;
    state.trash.unshift(record);
    if (state.trash.length > TRASH_MAX_ITEMS) {
      state.trash = state.trash.slice(0, TRASH_MAX_ITEMS);
    }
    saveTrashBin();
    if (state.activeTab === 'data') renderDataTab();
    return record;
  }

  function formatTrashTimestamp(isoStr) {
    try {
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return '';
      const day = d.getDate();
      const mon = MONTH_SHORT_NAMES[d.getMonth()] || '';
      const yr = d.getFullYear();
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      return `${day} ${mon} ${yr}, ${hh}:${mm}`;
    } catch (err) {
      return '';
    }
  }

  function formatUsdAmountSimple(val) {
    const n = Number(val) || 0;
    const abs = Math.abs(n);
    const formatted = abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (n < 0 ? '-$' : '$') + formatted;
  }

  function formatTrashNominal(item) {
    if (!item) return '';
    const hasUsd = item.amountUsd !== null && Number(item.amountUsd) > 0;
    if (state.hideBalance) {
      return hasUsd ? `${MASKED_NOMINAL} (${MASKED_USD_NOMINAL})` : MASKED_NOMINAL;
    }
    const idrStr = formatRp(item.amountIdr || 0);
    return hasUsd ? `${idrStr} (${formatUsdAmountSimple(item.amountUsd)})` : idrStr;
  }

  function findOrRecreateMonthForRestore(payload) {
    let targetMonth = state.months.find((m) => m.id === payload.monthId);
    if (!targetMonth && payload.monthYear && payload.monthNum) {
      targetMonth = state.months.find((m) => Number(m.year) === Number(payload.monthYear) && Number(m.month) === Number(payload.monthNum));
    }
    if (!targetMonth) {
      const y = Number(payload.monthYear) || new Date().getFullYear();
      const mo = Number(payload.monthNum) || (new Date().getMonth() + 1);
      targetMonth = {
        id: payload.monthId || `${y}-${String(mo).padStart(2, '0')}_${Date.now().toString(36).slice(-3)}`,
        label: payload.monthLabel || `${MONTH_NAMES[mo - 1]} ${y}`,
        year: y,
        month: mo,
        income: [],
        allocations: [],
        dailyExpenses: []
      };
      state.months.push(targetMonth);
      sortMonthsChronologically();
    }
    if (!Array.isArray(targetMonth.income)) targetMonth.income = [];
    if (!Array.isArray(targetMonth.allocations)) targetMonth.allocations = [];
    if (!Array.isArray(targetMonth.dailyExpenses)) targetMonth.dailyExpenses = [];
    return targetMonth;
  }

  async function restoreTrashItem(trashId) {
    const idx = state.trash.findIndex((t) => t.trashId === trashId);
    if (idx === -1) return false;
    const entry = state.trash[idx];
    const p = entry.payload || {};

    try {
      if (entry.kind === 'month' && p.month) {
        const monthCopy = JSON.parse(JSON.stringify(p.month));
        const existingIdx = state.months.findIndex((m) => m.id === monthCopy.id);
        if (existingIdx !== -1) {
          state.months[existingIdx] = monthCopy;
        } else {
          state.months.push(monthCopy);
        }
        sortMonthsChronologically();
        state.selectedMonthId = monthCopy.id;
        state.trash.splice(idx, 1);
        saveTrashLocal();
        saveState();
      } else if ((entry.kind === 'cashflow_income' || entry.kind === 'cashflow_allocation') && p.item) {
        const section = entry.kind === 'cashflow_income' ? 'income' : 'allocations';
        const targetMonth = findOrRecreateMonthForRestore(p);
        const itemCopy = JSON.parse(JSON.stringify(p.item));
        const list = targetMonth[section];
        const dupIdx = list.findIndex((x) => x.id === itemCopy.id);
        if (dupIdx !== -1) {
          list[dupIdx] = itemCopy;
        } else {
          const insertAt = typeof p.originalIndex === 'number' && p.originalIndex >= 0
            ? Math.min(p.originalIndex, list.length)
            : list.length;
          list.splice(insertAt, 0, itemCopy);
        }
        state.trash.splice(idx, 1);
        saveTrashLocal();
        saveState();
      } else if (entry.kind === 'cashflow_daily' && p.item) {
        const targetMonth = findOrRecreateMonthForRestore(p);
        const dailyCopy = JSON.parse(JSON.stringify(p.item));
        const list = targetMonth.dailyExpenses;
        const dupIdx = list.findIndex((x) => x.id === dailyCopy.id);
        if (dupIdx !== -1) {
          list[dupIdx] = dailyCopy;
        } else {
          const insertAt = typeof p.originalIndex === 'number' && p.originalIndex >= 0
            ? Math.min(p.originalIndex, list.length)
            : list.length;
          list.splice(insertAt, 0, dailyCopy);
        }
        state.trash.splice(idx, 1);
        saveTrashLocal();
        saveState();
      } else if (entry.kind === 'initial_asset' && p.item) {
        if (!state.initialAssets || !Array.isArray(state.initialAssets.assets)) {
          state.initialAssets = createDefaultInitialAssets();
        }
        const itemCopy = JSON.parse(JSON.stringify(p.item));
        const list = state.initialAssets.assets;
        const dupIdx = list.findIndex((x) => x.id === itemCopy.id);
        if (dupIdx !== -1) {
          list[dupIdx] = itemCopy;
        } else {
          const insertAt = typeof p.originalIndex === 'number' && p.originalIndex >= 0
            ? Math.min(p.originalIndex, list.length)
            : list.length;
          list.splice(insertAt, 0, itemCopy);
        }
        state.trash.splice(idx, 1);
        saveTrashLocal();
        saveState();
      } else if (entry.kind === 'asset_tx' && p.tx) {
        if (!window.AssetJournalStore || typeof window.AssetJournalStore.restoreTransaction !== 'function') {
          return false;
        }
        const res = await window.AssetJournalStore.restoreTransaction(p.tx);
        if (!res || !res.ok) return false;
        state.trash.splice(idx, 1);
        saveTrashBin();
      } else {
        return false;
      }

      renderAll();
      if (state.activeTab === 'asset-detail' && window.AssetDetailUI) {
        window.AssetDetailUI.render();
      }
      showToast(`Dipulihkan: ${entry.title}`, { force: true, duration: 3200 });
      return true;
    } catch (err) {
      console.warn('Gagal memulihkan item dari Sampah:', err);
      return false;
    }
  }

  function deleteTrashItemPermanently(trashId) {
    const beforeLen = state.trash.length;
    state.trash = state.trash.filter((t) => t.trashId !== trashId);
    if (state.trash.length !== beforeLen) {
      saveTrashBin();
      if (state.activeTab === 'data') renderDataTab();
      showToast('Item dihapus permanen', { force: true, duration: 2800 });
    }
  }

  function emptyTrashBin() {
    state.trash = [];
    saveTrashBin();
    if (state.activeTab === 'data') renderDataTab();
    showToast('Sampah berhasil dikosongkan', { force: true, duration: 2800 });
  }

  function handleAssetTxDeleted(txSnapshot, meta = {}) {
    if (!txSnapshot) return;
    const assetName = meta.assetName || txSnapshot.asset_name || 'Aset';
    const actionText = meta.actionText || (txSnapshot.action_type === 'buy' ? 'Beli' : (txSnapshot.action_type === 'sell' ? 'Jual' : 'Dividen/Kupon'));
    const tickerStr = txSnapshot.ticker && !meta.isEmergency && !meta.isWithdraw ? ` ${txSnapshot.ticker}` : '';
    const title = `${actionText}${tickerStr}`.trim();
    const cleanNote = (window.AssetJournalStore && typeof window.AssetJournalStore.stripInternalTags === 'function')
      ? window.AssetJournalStore.stripInternalTags(txSnapshot.note || '')
      : String(txSnapshot.note || '').trim();
    const datePart = txSnapshot.tx_date || '';
    const subtitle = cleanNote ? `${datePart} • ${cleanNote}` : datePart;
    const hasUsd = Number(txSnapshot.total_usd) > 0 && (txSnapshot.currency === 'USD' || assetName === 'US Stock' || assetName === 'US ETF' || assetName === 'USD Cash');

    const trashRec = addToTrash({
      kind: 'asset_tx',
      badge: assetName,
      title,
      subtitle,
      amountIdr: Number(txSnapshot.total_idr) || 0,
      amountUsd: hasUsd ? Number(txSnapshot.total_usd) : null,
      currency: hasUsd ? 'USD' : 'IDR',
      payload: { tx: txSnapshot }
    });

    if (trashRec) {
      showToast(`${title} (${assetName}) dipindahkan ke Sampah`, {
        actionLabel: 'Urungkan',
        onAction: () => restoreTrashItem(trashRec.trashId),
        duration: 3500
      });
    }
  }

  // ==========================================================================
  // Supabase Auth, Cloud Sync, Auto-Migration & Realtime
  // ==========================================================================

  const SUPABASE_URL = 'https://yvfwwlzzeplqroywhesu.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_9aemzwYWlyr_tTIAq_abKQ_hxQNTxHG';
  const PENDING_CLOUD_SYNC_STORAGE_KEY = 'my_cashflow_pending_cloud_sync_v1';
  const RESUME_SYNC_THROTTLE_MS = 8000;

  let supabaseClient = null;
  let realtimeChannel = null;
  let realtimeUserId = null;
  let realtimeStatus = 'disconnected';
  let cloudSyncTimer = null;
  let cloudRetryTimer = null;
  let cloudRetryAttempt = 0;
  let remotePullTimer = null;
  let isApplyingRemote = false;
  let isPushingCloud = false;
  let pendingCloudSync = false;
  let lastLocalPushAt = 0;
  let lastResumeSyncAt = 0;
  let resumeSyncInFlight = false;
  let activeAuthUserId = null;

  function loadPersistedPendingCloudSync(userId) {
    if (!userId) return false;
    try {
      const raw = localStorage.getItem(PENDING_CLOUD_SYNC_STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.pending && parsed.userId === userId);
    } catch (err) {
      return false;
    }
  }

  function setPendingCloudSync(flag, userIdOverride = null) {
    pendingCloudSync = Boolean(flag);
    const uidVal = userIdOverride || (state.auth && state.auth.user ? state.auth.user.id : activeAuthUserId);
    try {
      if (pendingCloudSync && uidVal) {
        localStorage.setItem(PENDING_CLOUD_SYNC_STORAGE_KEY, JSON.stringify({
          pending: true,
          userId: uidVal,
          updatedAt: new Date().toISOString()
        }));
      } else if (!pendingCloudSync) {
        localStorage.removeItem(PENDING_CLOUD_SYNC_STORAGE_KEY);
      }
    } catch (err) {}
  }

  function clearCloudRetryTimer() {
    if (cloudRetryTimer) {
      clearTimeout(cloudRetryTimer);
      cloudRetryTimer = null;
    }
  }

  function scheduleCloudRetry() {
    if (!pendingCloudSync || !supabaseClient || !state.auth.user) {
      clearCloudRetryTimer();
      cloudRetryAttempt = 0;
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (cloudRetryTimer) return;
    const delays = [5000, 12000, 25000, 45000];
    const delayMs = delays[Math.min(cloudRetryAttempt, delays.length - 1)];
    cloudRetryAttempt += 1;
    cloudRetryTimer = setTimeout(() => {
      cloudRetryTimer = null;
      if (pendingCloudSync && supabaseClient && state.auth.user && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        pushStateToCloud();
      }
    }, delayMs);
  }

  function getOAuthRedirectUrl() {
    return window.location.origin + window.location.pathname;
  }

  function formatSyncTime(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    } catch (err) {
      return '';
    }
  }

  function isLocalDataUntouchedSeed() {
    if (Array.isArray(state.financialGoals) && state.financialGoals.length > 0) return false;
    if (window.AssetJournalStore && typeof window.AssetJournalStore.getAllEntries === 'function') {
      const journalEntries = window.AssetJournalStore.getAllEntries();
      if (Array.isArray(journalEntries) && journalEntries.length > 0) return false;
    }
    const init = state.initialAssets || createDefaultInitialAssets();
    const assets = Array.isArray(init.assets) ? init.assets : [];
    const cash = Number(init.cash) || 0;
    if (assets.length > 0 || cash !== 0 || init.skipped) return false;
    if (!Array.isArray(state.months) || state.months.length === 0) return true;
    if (state.months.length !== 1) return false;
    const m = state.months[0];
    const mId = String((m && m.id) || '');
    if (!m || (!mId.endsWith('_init') && !mId.endsWith('_sample'))) return false;
    if (Array.isArray(m.dailyExpenses) && m.dailyExpenses.length > 0) return false;
    const inc = Array.isArray(m.income) ? m.income : [];
    const alloc = Array.isArray(m.allocations) ? m.allocations : [];
    const noNotes = inc.every((it) => !(it && it.note)) && alloc.every((it) => !(it && it.note));
    const isNewDefaultSeed = inc.length === 3
      && alloc.length === 11
      && inc[0] && inc[0].id === 's1_inc_1'
      && alloc[0] && alloc[0].id === 's1_al_1'
      && alloc[10] && alloc[10].id === 's1_al_11'
      && noNotes
      && inc.every((it) => (Number(it && it.amount) || 0) === 0)
      && alloc.every((it) => (Number(it && it.amount) || 0) === 0);
    const isSampleSeed = inc.length === 3
      && alloc.length === 11
      && noNotes
      && inc[0] && inc[0].id === 's1_inc_1' && Number(inc[0].amount) === 5000000
      && inc[1] && inc[1].id === 's1_inc_2' && Number(inc[1].amount) === 500000
      && inc[2] && inc[2].id === 's1_inc_3' && Number(inc[2].amount) === 0
      && alloc[0] && alloc[0].id === 's1_al_1' && Number(alloc[0].amount) === 1000000
      && alloc[1] && alloc[1].id === 's1_al_2' && Number(alloc[1].amount) === 500000
      && alloc[2] && alloc[2].id === 's1_al_3' && Number(alloc[2].amount) === 500000
      && alloc[3] && alloc[3].id === 's1_al_4' && Number(alloc[3].amount) === 250000
      && alloc[4] && alloc[4].id === 's1_al_5' && Number(alloc[4].amount) === 0
      && alloc[5] && alloc[5].id === 's1_al_6' && Number(alloc[5].amount) === 0
      && alloc[6] && alloc[6].id === 's1_al_7' && Number(alloc[6].amount) === 0
      && alloc[7] && alloc[7].id === 's1_al_8' && Number(alloc[7].amount) === 1500000
      && alloc[8] && alloc[8].id === 's1_al_9' && Number(alloc[8].amount) === 500000
      && alloc[9] && alloc[9].id === 's1_al_10' && Number(alloc[9].amount) === 0
      && alloc[10] && alloc[10].id === 's1_al_11' && Number(alloc[10].amount) === 200000;
    const isLegacySeed = inc.length === 3
      && alloc.length === 7
      && inc[0] && inc[0].id === 's1_inc_1' && Number(inc[0].amount) === 5000000
      && inc[1] && inc[1].id === 's1_inc_2' && Number(inc[1].amount) === 500000
      && alloc[0] && alloc[0].id === 's1_al_1' && Number(alloc[0].amount) === 1000000
      && alloc[6] && alloc[6].id === 's1_al_7' && Number(alloc[6].amount) === 200000;
    return isNewDefaultSeed || isSampleSeed || isLegacySeed;
  }

  function mapRemoteMonthToLocal(row) {
    const year = Math.min(2100, Math.max(2000, parseInt(row.year, 10) || new Date().getFullYear()));
    const month = Math.min(12, Math.max(1, parseInt(row.month, 10) || (new Date().getMonth() + 1)));
    return {
      id: String(row.client_id || row.id || uid()),
      label: String(row.label || `${MONTH_NAMES[month - 1]} ${year}`),
      year,
      month,
      income: Array.isArray(row.income) ? row.income : [],
      allocations: Array.isArray(row.allocations) ? row.allocations : [],
      dailyExpenses: Array.isArray(row.daily_expenses) ? row.daily_expenses : []
    };
  }

  function applyRemoteState(remoteSettings, remoteMonthRows) {
    isApplyingRemote = true;
    try {
      if (remoteSettings && typeof remoteSettings === 'object') {
        state.initialAssets = normalizeInitialAssets(remoteSettings.initial_assets);
        if (remoteSettings.initial_assets && remoteSettings.initial_assets.analyticsPrefs) {
          const rPrefs = normalizeAnalyticsPrefs(remoteSettings.initial_assets.analyticsPrefs);
          state.analytics.saveRateTargetPct = rPrefs.saveRateTargetPct;
          state.analytics.runwayTargetMonths = rPrefs.runwayTargetMonths;
          try {
            localStorage.setItem(ANALYTICS_PREFS_STORAGE_KEY, JSON.stringify(rPrefs));
          } catch (err) {}
        }
        if (remoteSettings.initial_assets && Array.isArray(remoteSettings.initial_assets.trashBin)) {
          state.trash = normalizeTrashList(remoteSettings.initial_assets.trashBin);
          saveTrashLocal();
        }
        if (remoteSettings.initial_assets && Array.isArray(remoteSettings.initial_assets.financialGoals)) {
          state.financialGoals = normalizeFinancialGoals(remoteSettings.initial_assets.financialGoals);
        } else {
          state.financialGoals = [];
        }
        state.hideBalance = Boolean(remoteSettings.hide_balance);
        // "Sembunyikan Rp 0": follow the account's last saved choice. If the account has no
        // saved choice yet, keep the current value (defaults to false = show all instruments).
        const remoteInit = remoteSettings.initial_assets;
        if (remoteInit && typeof remoteInit.hideZeroInstruments === 'boolean') {
          state.hideZeroInstruments = remoteInit.hideZeroInstruments;
        }
        if (remoteInit && typeof remoteInit.hideZeroAllocations === 'boolean') {
          state.hideZeroAllocations = remoteInit.hideZeroAllocations;
        }
        if (remoteInit && typeof remoteInit.includeRdpuInEmergency === 'boolean') {
          state.includeRdpuInEmergency = remoteInit.includeRdpuInEmergency;
        }
        if (remoteInit && typeof remoteInit.includeCashEmergencyInTotalAssets === 'boolean') {
          state.includeCashEmergencyInTotalAssets = remoteInit.includeCashEmergencyInTotalAssets;
        }
        if (
          remoteInit
          && remoteInit.assetPriceOverrides
          && typeof remoteInit.assetPriceOverrides === 'object'
          && window.AssetJournalStore
          && typeof window.AssetJournalStore.importPriceOverrides === 'function'
        ) {
          window.AssetJournalStore.importPriceOverrides(remoteInit.assetPriceOverrides);
        }
        try {
          localStorage.setItem(HIDE_ZERO_INSTRUMENTS_STORAGE_KEY, state.hideZeroInstruments ? '1' : '0');
          localStorage.setItem(HIDE_ZERO_ALLOCATIONS_STORAGE_KEY, state.hideZeroAllocations ? '1' : '0');
          localStorage.setItem(INCLUDE_RDPU_EMERGENCY_STORAGE_KEY, state.includeRdpuInEmergency ? '1' : '0');
          localStorage.setItem(
            INCLUDE_CASH_EMERGENCY_IN_TOTAL_STORAGE_KEY,
            state.includeCashEmergencyInTotalAssets !== false ? '1' : '0'
          );
        } catch (err) {}
        const yr = parseInt(remoteSettings.sim_years, 10);
        if (isFinite(yr)) state.sim.years = Math.min(SIM_MAX_YEARS, Math.max(1, yr));
        const cg = parseFloat(remoteSettings.sim_cagr);
        if (isFinite(cg)) state.sim.cagr = Math.min(SIM_MAX_CAGR, Math.max(1, Math.round(cg * 10) / 10));
        if (typeof remoteSettings.fx_custom_url === 'string' && remoteSettings.fx_custom_url.trim().startsWith('https://')) {
          state.fx.customUrl = remoteSettings.fx_custom_url.trim();
        }
        try {
          localStorage.setItem(HIDE_BALANCE_STORAGE_KEY, state.hideBalance ? '1' : '0');
          localStorage.setItem(SIM_PREFS_STORAGE_KEY, JSON.stringify({
            years: state.sim.years,
            cagr: state.sim.cagr
          }));
        } catch (err) {}
      }

      if (Array.isArray(remoteMonthRows) && remoteMonthRows.length > 0) {
        state.months = remoteMonthRows.map(mapRemoteMonthToLocal);
        cleanLegacySeedNotes(state.months);
        const stillExists = state.selectedMonthId === INITIAL_ASSETS_TAB_ID
          || state.months.some((m) => m.id === state.selectedMonthId);
        if (!stillExists) {
          state.selectedMonthId = getDefaultCashflowTargetId();
        }
      } else if (!Array.isArray(state.months) || state.months.length === 0) {
        state.months = createSeedData();
        state.selectedMonthId = getDefaultCashflowTargetId();
      }

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          months: state.months,
          initialAssets: state.initialAssets,
          financialGoals: state.financialGoals,
          selectedMonthId: state.selectedMonthId
        }));
      } catch (err) {}
    } finally {
      isApplyingRemote = false;
    }
    renderAll();
  }

  function scheduleCloudSync() {
    if (!supabaseClient || !state.auth.user || isApplyingRemote) return;
    setPendingCloudSync(true);
    clearCloudRetryTimer();
    if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(() => {
      cloudSyncTimer = null;
      pushStateToCloud();
    }, 450);
  }

  function flushPendingCloudNow() {
    if (!supabaseClient || !state.auth.user) return false;
    if (cloudSyncTimer) {
      clearTimeout(cloudSyncTimer);
      cloudSyncTimer = null;
    }
    if (pendingCloudSync && !isPushingCloud && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      pushStateToCloud();
      return true;
    }
    return false;
  }

  async function pushStateToCloud(opts = {}) {
    if (!supabaseClient || !state.auth.user) return false;
    if (cloudSyncTimer) {
      clearTimeout(cloudSyncTimer);
      cloudSyncTimer = null;
    }
    clearCloudRetryTimer();
    if (isPushingCloud) {
      setPendingCloudSync(true);
      return false;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setPendingCloudSync(true);
      state.auth.syncStatus = 'offline';
      if (state.activeTab === 'data') renderDataTab();
      return false;
    }

    isPushingCloud = true;
    setPendingCloudSync(false);
    state.auth.syncStatus = 'syncing';
    state.auth.syncError = null;
    if (state.activeTab === 'data') renderDataTab();

    try {
      const userId = state.auth.user.id;
      const nowYear = new Date().getFullYear();
      const nowMonth = new Date().getMonth() + 1;

      const normalizedInitForCloud = normalizeInitialAssets(state.initialAssets);
      normalizedInitForCloud.analyticsPrefs = normalizeAnalyticsPrefs({
        saveRateTargetPct: state.analytics.saveRateTargetPct,
        runwayTargetMonths: state.analytics.runwayTargetMonths
      });
      normalizedInitForCloud.trashBin = normalizeTrashList(state.trash);
      normalizedInitForCloud.financialGoals = normalizeFinancialGoals(state.financialGoals);
      normalizedInitForCloud.hideZeroInstruments = Boolean(state.hideZeroInstruments);
      normalizedInitForCloud.hideZeroAllocations = Boolean(state.hideZeroAllocations);
      normalizedInitForCloud.includeRdpuInEmergency = Boolean(state.includeRdpuInEmergency);
      normalizedInitForCloud.includeCashEmergencyInTotalAssets = state.includeCashEmergencyInTotalAssets !== false;
      if (window.AssetJournalStore && typeof window.AssetJournalStore.exportPriceOverrides === 'function') {
        normalizedInitForCloud.assetPriceOverrides = window.AssetJournalStore.exportPriceOverrides();
      }
      const settingsPayload = {
        user_id: userId,
        initial_assets: normalizedInitForCloud,
        hide_balance: Boolean(state.hideBalance),
        sim_years: Math.min(SIM_MAX_YEARS, Math.max(1, Math.round(Number(state.sim.years) || 10))),
        sim_cagr: Math.min(SIM_MAX_CAGR, Math.max(1, Math.round((Number(state.sim.cagr) || 10) * 10) / 10)),
        fx_custom_url: state.fx.customUrl && state.fx.customUrl !== DEFAULT_FX_URL ? state.fx.customUrl : null
      };

      const { error: settingsErr } = await supabaseClient
        .from('user_settings')
        .upsert(settingsPayload, { onConflict: 'user_id' });
      if (settingsErr) throw settingsErr;

      const monthRows = (Array.isArray(state.months) ? state.months : []).map((m) => {
        const y = Math.min(2100, Math.max(2000, parseInt(m.year, 10) || nowYear));
        const mo = Math.min(12, Math.max(1, parseInt(m.month, 10) || nowMonth));
        return {
          user_id: userId,
          client_id: String(m.id || uid()),
          label: String(m.label || `${MONTH_NAMES[mo - 1]} ${y}`),
          year: y,
          month: mo,
          income: Array.isArray(m.income) ? m.income : [],
          allocations: Array.isArray(m.allocations) ? m.allocations : [],
          daily_expenses: Array.isArray(m.dailyExpenses) ? m.dailyExpenses : []
        };
      });

      if (monthRows.length > 0) {
        const { error: monthsErr } = await supabaseClient
          .from('monthly_cashflows')
          .upsert(monthRows, { onConflict: 'user_id,client_id' });
        if (monthsErr) throw monthsErr;
      }

      // Remove months from cloud that were deleted locally
      const { data: existingRows, error: listErr } = await supabaseClient
        .from('monthly_cashflows')
        .select('client_id')
        .eq('user_id', userId);
      if (!listErr && Array.isArray(existingRows)) {
        const currentIds = new Set(monthRows.map((r) => r.client_id));
        const staleIds = existingRows
          .map((r) => r.client_id)
          .filter((cid) => !currentIds.has(cid));
        if (staleIds.length > 0) {
          await supabaseClient
            .from('monthly_cashflows')
            .delete()
            .eq('user_id', userId)
            .in('client_id', staleIds);
        }
      }

      lastLocalPushAt = Date.now();
      cloudRetryAttempt = 0;
      state.auth.syncStatus = 'synced';
      state.auth.lastSyncedAt = new Date().toISOString();
      state.auth.syncError = null;
      if (opts.toast) showToast(opts.toast);
      return true;
    } catch (err) {
      console.warn('Gagal sinkronisasi ke Supabase:', err);
      setPendingCloudSync(true);
      state.auth.syncStatus = (typeof navigator !== 'undefined' && navigator.onLine === false) ? 'offline' : 'error';
      state.auth.syncError = (err && err.message) ? err.message : 'Gagal menyinkronkan data';
      if (opts.showErrorToast) showToast('Sinkronisasi tertunda — data tetap tersimpan lokal');
      return false;
    } finally {
      isPushingCloud = false;
      if (state.activeTab === 'data') renderDataTab();
      if (pendingCloudSync && typeof navigator !== 'undefined' && navigator.onLine !== false) {
        if (state.auth.syncStatus === 'synced') {
          scheduleCloudSync();
        } else {
          scheduleCloudRetry();
        }
      }
    }
  }

  async function pullStateFromCloud(opts = {}) {
    if (!supabaseClient || !state.auth.user) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      state.auth.syncStatus = 'offline';
      if (state.activeTab === 'data') renderDataTab();
      return false;
    }
    const userId = state.auth.user.id;

    // Never overwrite unsynced local changes before pushing them up first
    if ((pendingCloudSync || cloudSyncTimer) && !opts.skipFlush) {
      const pushed = await pushStateToCloud({ showErrorToast: Boolean(opts.manual) });
      if (!pushed && !opts.forceOverwriteLocal) {
        return false;
      }
    }

    state.auth.syncStatus = 'syncing';
    state.auth.syncError = null;
    if (state.activeTab === 'data') renderDataTab();

    try {
      const [settingsRes, monthsRes] = await Promise.all([
        supabaseClient
          .from('user_settings')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle(),
        supabaseClient
          .from('monthly_cashflows')
          .select('*')
          .eq('user_id', userId)
          .order('year', { ascending: true })
          .order('month', { ascending: true })
          .order('created_at', { ascending: true })
      ]);

      if (settingsRes.error) throw settingsRes.error;
      if (monthsRes.error) throw monthsRes.error;

      const remoteSettings = settingsRes.data || null;
      const remoteMonths = Array.isArray(monthsRes.data) ? monthsRes.data : [];
      const cloudHasData = Boolean(remoteSettings) || remoteMonths.length > 0;

      if (cloudHasData) {
        applyRemoteState(remoteSettings, remoteMonths);
        state.auth.syncStatus = 'synced';
        state.auth.lastSyncedAt = new Date().toISOString();
        if (opts.isInitialLogin && !opts.silentToast) {
          showToast('Data berhasil disinkronkan dari cloud');
        } else if (opts.manual && !opts.suppressToast) {
          showToast('Data cloud sudah terbaru');
        }
      } else {
        // Cloud is empty: only migrate local data if user has real data (not untouched default/example seed)
        const hadRealLocalData = !isLocalDataUntouchedSeed();
        if (hadRealLocalData) {
          if (!Array.isArray(state.months) || state.months.length === 0) {
            state.months = createSeedData();
            state.selectedMonthId = getDefaultCashflowTargetId();
            saveState();
            renderAll();
          }
          await pushStateToCloud({
            toast: opts.silentToast ? null : 'Data lokal Anda berhasil dimigrasi ke cloud'
          });
        } else {
          // Local data is only untouched default/example seed: do not migrate to cloud.
          // Reset local view to clean Rp 0 template so sample numbers do not leak into the new cloud account.
          isApplyingRemote = true;
          state.months = createSeedData();
          state.initialAssets = createDefaultInitialAssets();
          state.financialGoals = [];
          state.selectedMonthId = getDefaultCashflowTargetId();
          state.selectedChartIdx = state.months.length - 1;
      state.selectedNetWorthChartIdx = state.months.length - 1;
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
              months: state.months,
              initialAssets: state.initialAssets,
              financialGoals: state.financialGoals,
              selectedMonthId: state.selectedMonthId
            }));
          } catch (err) {}
          isApplyingRemote = false;
          state.auth.syncStatus = 'synced';
          state.auth.lastSyncedAt = new Date().toISOString();
          renderAll();
          if (opts.isInitialLogin && !opts.silentToast) {
            showToast('Akun Google terhubung ke cloud');
          } else if (opts.manual && !opts.suppressToast) {
            showToast('Data cloud sudah terbaru');
          }
        }
      }
      return true;
    } catch (err) {
      console.warn('Gagal memuat data dari Supabase:', err);
      state.auth.syncStatus = (typeof navigator !== 'undefined' && navigator.onLine === false) ? 'offline' : 'error';
      state.auth.syncError = (err && err.message) ? err.message : 'Gagal memuat data cloud';
      if (opts.manual && !opts.suppressToast) showToast('Gagal terhubung ke cloud — menampilkan data lokal');
      return false;
    } finally {
      if (state.activeTab === 'data') renderDataTab();
    }
  }

  function unsubscribeRealtime() {
    if (realtimeChannel && supabaseClient) {
      try {
        supabaseClient.removeChannel(realtimeChannel);
      } catch (err) {}
    }
    realtimeChannel = null;
    realtimeUserId = null;
    realtimeStatus = 'disconnected';
  }

  function subscribeRealtime(userId) {
    unsubscribeRealtime();
    if (!supabaseClient || !userId) return;

    realtimeUserId = userId;
    realtimeStatus = 'subscribing';

    const onRemoteChange = () => {
      // Ignore echoes immediately following our own push
      if (Date.now() - lastLocalPushAt < 1800 || isPushingCloud) return;
      if (remotePullTimer) clearTimeout(remotePullTimer);
      remotePullTimer = setTimeout(() => {
        remotePullTimer = null;
        if (state.auth.user && state.auth.user.id === userId) {
          pullStateFromCloud({ isInitialLogin: false, manual: false });
        }
      }, 400);
    };

    realtimeChannel = supabaseClient
      .channel(`cashflow_sync_${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_settings', filter: `user_id=eq.${userId}` },
        onRemoteChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'monthly_cashflows', filter: `user_id=eq.${userId}` },
        onRemoteChange
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'user_profiles', filter: `user_id=eq.${userId}` },
        () => {
          fetchAccessProfile({ silent: true });
        }
      )
      .subscribe((status) => {
        realtimeStatus = status || 'disconnected';
      });
  }

  function ensureRealtimeSubscribed(userId) {
    if (!userId || !supabaseClient) return;
    if (!realtimeChannel || realtimeUserId !== userId || realtimeStatus !== 'SUBSCRIBED') {
      subscribeRealtime(userId);
    }
    if (window.AssetJournalStore && typeof window.AssetJournalStore.ensureRealtimeSubscribed === 'function') {
      window.AssetJournalStore.ensureRealtimeSubscribed(userId);
    }
  }

  async function syncAllWithCloud(opts = {}) {
    if (!supabaseClient || !state.auth.user) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      if (opts.manual) showToast('Sedang offline — sinkronisasi berjalan otomatis saat online');
      return false;
    }

    const now = Date.now();
    if (opts.throttled && (resumeSyncInFlight || (now - lastResumeSyncAt) < RESUME_SYNC_THROTTLE_MS)) {
      return false;
    }
    if (resumeSyncInFlight && !opts.manual) return false;

    resumeSyncInFlight = true;
    lastResumeSyncAt = now;
    const userId = state.auth.user.id;

    try {
      ensureRealtimeSubscribed(userId);

      const stateSyncOk = await pullStateFromCloud({
        isInitialLogin: false,
        manual: Boolean(opts.manual),
        suppressToast: true
      });

      let journalSyncOk = true;
      if (window.AssetJournalStore && typeof window.AssetJournalStore.pullFromCloud === 'function') {
        journalSyncOk = await window.AssetJournalStore.pullFromCloud();
      }

      if (opts.refreshPrices !== false) {
        const forcePrices = Boolean(opts.forceRefreshPrices);
        fetchUsdToIdr(forcePrices);
        if (window.AssetJournalStore) {
          if (window.AssetJournalStore.fetchBtcIdrPrice) window.AssetJournalStore.fetchBtcIdrPrice(forcePrices);
          if (window.AssetJournalStore.fetchIdxPricesForAsset) window.AssetJournalStore.fetchIdxPricesForAsset(forcePrices);
          if (window.AssetJournalStore.fetchUsPricesForAsset) window.AssetJournalStore.fetchUsPricesForAsset(forcePrices);
        }
      }

      const jStatus = (window.AssetJournalStore && typeof window.AssetJournalStore.getSyncStatus === 'function')
        ? window.AssetJournalStore.getSyncStatus()
        : { pendingCount: 0, lastError: null };

      if (opts.manual) {
        if (stateSyncOk && journalSyncOk && jStatus.pendingCount === 0) {
          showToast('Semua data & harga pasar sudah tersinkron terbaru');
        } else if (jStatus.pendingCount > 0) {
          showToast(`Masih ada ${jStatus.pendingCount} transaksi jurnal menunggu sinkronisasi cloud`, { force: true, duration: 4000 });
        } else {
          showToast('Sebagian data belum tersinkron — coba lagi beberapa saat', { force: true });
        }
      } else if (opts.toastOnSuccess && stateSyncOk && journalSyncOk && jStatus.pendingCount === 0) {
        showToast(opts.toastOnSuccess);
      }

      return Boolean(stateSyncOk && journalSyncOk && jStatus.pendingCount === 0);
    } finally {
      resumeSyncInFlight = false;
      if (state.activeTab === 'data') renderDataTab();
    }
  }

  // ==========================================================================
  // Access Profile (Free vs PRO vs Master) & Activity Tracking
  // ==========================================================================

  function createDefaultAccessProfile() {
    return {
      loaded: false,
      loading: false,
      role: 'user',
      plan: 'free',
      effective_plan: 'free',
      pro_expires_at: null,
      ai_suspended: false,
      pro_daily_ai_limit: 20,
      ai_used_today: 0,
      ai_remaining_today: 20
    };
  }

  function resetAccessState() {
    state.access = createDefaultAccessProfile();
    state.masterPanel = {
      loading: false,
      savingLimit: false,
      error: null,
      summary: null,
      users: [],
      search: '',
      filter: 'all'
    };
    lastActivityTouchAt = 0;
    if (state.accountSubView === 'master') {
      state.accountSubView = 'main';
    }
  }

  function isMasterAccount() {
    return Boolean(state.auth.user && state.access && state.access.role === 'master');
  }

  function isEffectivePro() {
    if (!state.auth.user || !state.access) return false;
    if (state.access.role === 'master') return true;
    if (state.access.effective_plan === 'pro') {
      if (state.access.pro_expires_at) {
        const expMs = Date.parse(state.access.pro_expires_at);
        if (Number.isFinite(expMs) && expMs <= Date.now()) return false;
      }
      return true;
    }
    return false;
  }

  function formatProDateId(isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return '';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatRelativeTimeId(isoStr) {
    if (!isoStr) return 'Belum tercatat';
    const ts = Date.parse(isoStr);
    if (!Number.isFinite(ts)) return 'Belum tercatat';
    const diffSec = Math.floor((Date.now() - ts) / 1000);
    if (diffSec < 60) return 'Baru saja';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} menit lalu`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} jam lalu`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay === 1) return 'Kemarin';
    if (diffDay < 7) return `${diffDay} hari lalu`;
    return formatProDateId(isoStr);
  }

  function formatRemainingProDays(isoStr) {
    if (!isoStr) return 'Lifetime';
    const expMs = Date.parse(isoStr);
    if (!Number.isFinite(expMs)) return '';
    const diffDays = Math.ceil((expMs - Date.now()) / 86400000);
    if (diffDays <= 0) return 'Kedaluwarsa';
    return `sisa ${diffDays} hari`;
  }

  function buildUpgradeContactUrl() {
    const email = (state.auth.user && state.auth.user.email) ? String(state.auth.user.email).trim() : '';
    const bodyText = email
      ? `Halo Admin GrowFlow,\n\nSaya ingin mengaktifkan paket GrowFlow PRO untuk akun berikut:\nEmail GrowFlow: ${email}\n\nMohon info langkah aktivasinya. Terima kasih!`
      : `Halo Admin GrowFlow,\n\nSaya ingin mengaktifkan paket GrowFlow PRO untuk akun saya.\nEmail GrowFlow: (isi email akun Google Anda)\n\nMohon info langkah aktivasinya. Terima kasih!`;

    if (UPGRADE_WHATSAPP_URL && /^https?:\/\//i.test(UPGRADE_WHATSAPP_URL)) {
      const sep = UPGRADE_WHATSAPP_URL.includes('?') ? '&' : '?';
      return `${UPGRADE_WHATSAPP_URL}${sep}text=${encodeURIComponent(bodyText)}`;
    }
    const subject = email
      ? `Aktivasi GrowFlow PRO - ${email}`
      : 'Aktivasi GrowFlow PRO';
    return `mailto:${MASTER_ADMIN_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
  }

  function openUpgradeProModal() {
    const user = state.auth.user;
    const email = (user && user.email) ? String(user.email).trim() : '';
    const limit = Math.max(1, Math.round(Number(state.access && state.access.pro_daily_ai_limit) || 20));
    const contactUrl = buildUpgradeContactUrl();
    const isWhatsApp = Boolean(UPGRADE_WHATSAPP_URL && /^https?:\/\//i.test(UPGRADE_WHATSAPP_URL));

    openModal(`
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <div class="upgrade-modal-head-title">
          <span class="pro-paywall-pill">GrowFlow PRO</span>
          <h3 class="sheet-title">Upgrade ke GrowFlow PRO</h3>
        </div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">&times;</button>
      </div>

      <p class="upgrade-modal-lead">
        Buka seluruh analitik keuangan mendalam dan asisten AI pintar untuk mempercepat pencatatan &amp; keputusan investasimu.
      </p>

      <div class="upgrade-feature-list">
        <div class="upgrade-feature-item">
          <span class="upgrade-feature-icon is-blue" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
          </span>
          <div>
            <h4>Statistik &amp; Analitik Lengkap</h4>
            <p>Analisis Arus Kas &amp; Runway Dana Darurat, Profil Risiko &amp; Eksposur Mata Uang, serta Simulasi Compounding Aset.</p>
          </div>
        </div>
        <div class="upgrade-feature-item">
          <span class="upgrade-feature-icon is-emerald" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>
          </span>
          <div>
            <h4>GrowFlow AI Assistant</h4>
            <p>Catat transaksi lewat chat &amp; foto struk, analisis portofolio otomatis, dengan kuota hingga ${limit}x chat/hari.</p>
          </div>
        </div>
        <div class="upgrade-feature-item">
          <span class="upgrade-feature-icon is-indigo" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          </span>
          <div>
            <h4>Privasi &amp; Sinkronisasi Cloud</h4>
            <p>Data finansial tetap 100% privat milik akunmu dengan sinkronisasi realtime antar perangkat.</p>
          </div>
        </div>
      </div>

      <div class="upgrade-account-box">
        ${email ? `
          <span class="upgrade-account-label">Email akun GrowFlow Anda</span>
          <strong class="upgrade-account-email">${escapeHtml(email)}</strong>
          <span class="upgrade-account-hint">Akan dicantumkan otomatis pada pesan aktivasi ke admin.</span>
        ` : `
          <span class="upgrade-account-label">Belum login Google</span>
          <span class="upgrade-account-hint">Disarankan login dengan Google di tab <strong>Akun</strong> terlebih dahulu agar aktivasi PRO langsung terhubung ke akun Anda.</span>
        `}
      </div>

      <div class="upgrade-modal-actions">
        <a
          href="${escapeHtml(contactUrl)}"
          ${isWhatsApp ? 'target="_blank" rel="noopener noreferrer"' : ''}
          class="btn-primary upgrade-contact-cta"
        >
          Hubungi Admin untuk Aktivasi PRO
        </a>
        <div class="upgrade-admin-email-row">
          <span>Admin: <strong>${escapeHtml(MASTER_ADMIN_EMAIL)}</strong></span>
          <button type="button" class="btn-link-subtle" data-action="copy-admin-email">Salin Email</button>
        </div>
      </div>
    `);
  }

  async function fetchAccessProfile(opts = {}) {
    if (!supabaseClient || !state.auth.user) {
      resetAccessState();
      return;
    }
    state.access.loading = true;
    try {
      const { data, error } = await supabaseClient.rpc('get_my_access_profile');
      if (error) throw error;
      if (data && typeof data === 'object') {
        const dailyLimit = Math.max(1, Math.round(Number(data.pro_daily_ai_limit) || 20));
        const usedToday = Math.max(0, Math.round(Number(data.ai_used_today) || 0));
        const role = data.role === 'master' ? 'master' : 'user';
        const plan = data.plan === 'pro' ? 'pro' : 'free';
        const effectivePlan = role === 'master'
          ? 'pro'
          : (data.effective_plan === 'pro' ? 'pro' : 'free');
        state.access = {
          loaded: true,
          loading: false,
          role,
          plan,
          effective_plan: effectivePlan,
          pro_expires_at: data.pro_expires_at || null,
          ai_suspended: Boolean(data.ai_suspended),
          pro_daily_ai_limit: dailyLimit,
          ai_used_today: usedToday,
          ai_remaining_today: role === 'master'
            ? null
            : Math.max(0, data.ai_remaining_today != null ? Math.round(Number(data.ai_remaining_today)) : (dailyLimit - usedToday))
        };
      }
    } catch (err) {
      console.warn('fetchAccessProfile error:', err);
      const userEmail = String(state.auth.user.email || '').trim().toLowerCase();
      if (userEmail === MASTER_ADMIN_EMAIL) {
        state.access = {
          ...state.access,
          loaded: true,
          loading: false,
          role: 'master',
          plan: 'pro',
          effective_plan: 'pro',
          pro_expires_at: null,
          ai_suspended: false,
          ai_remaining_today: null
        };
      } else {
        state.access.loaded = true;
        state.access.loading = false;
      }
    }

    if (state.accountSubView === 'master' && !isMasterAccount()) {
      state.accountSubView = 'main';
    }

    if (!opts.skipRender) {
      if (state.activeTab === 'analytics') renderAnalytics();
      if (state.activeTab === 'ai' && window.ChatAIUI) window.ChatAIUI.render();
      if (state.activeTab === 'data') renderDataTab();
    }
  }

  async function touchUserActivity(force = false) {
    if (!supabaseClient || !state.auth.user) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const now = Date.now();
    if (!force && (now - lastActivityTouchAt) < ACTIVITY_TOUCH_THROTTLE_MS) return;
    lastActivityTouchAt = now;
    try {
      await supabaseClient.rpc('touch_user_activity');
    } catch (err) {}
  }

  const OAUTH_PENDING_STORAGE_KEY = 'growflow_oauth_pending';

  const AppLoader = (() => {
    let visible = false;
    let currentMode = 'launch';
    let shownAt = 0;
    let completed = false;
    let timers = [];
    let safetyTimer = null;
    let hideWaiters = [];

    function getEls() {
      const root = document.getElementById('splash-screen');
      if (!root) return null;
      return {
        root,
        copy: root.querySelector('.splash-copy'),
        title: document.getElementById('splash-title'),
        subtitle: document.getElementById('splash-subtitle'),
        status: document.getElementById('splash-status'),
        fill: document.getElementById('splash-progress-fill'),
        avatar: document.getElementById('splash-welcome-avatar'),
        stepper: document.getElementById('splash-stepper'),
        shell: document.querySelector('.app-shell')
      };
    }

    function clearTimers() {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
      if (safetyTimer) {
        clearTimeout(safetyTimer);
        safetyTimer = null;
      }
    }

    function schedule(fn, delay) {
      const id = setTimeout(() => {
        timers = timers.filter((t) => t !== id);
        fn();
      }, delay);
      timers.push(id);
      return id;
    }

    function resolveWaiters() {
      const list = hideWaiters.slice();
      hideWaiters = [];
      list.forEach((fn) => {
        try { fn(); } catch (err) {}
      });
    }

    function waitUntilHidden() {
      if (!visible) return Promise.resolve();
      return new Promise((resolve) => {
        hideWaiters.push(resolve);
      });
    }

    function getUserDisplayInfo(user) {
      if (!user) return { firstName: '', displayName: '', avatarUrl: '', initial: 'G' };
      const meta = user.user_metadata || {};
      const fullName = String(meta.full_name || meta.name || '').trim();
      const email = String(user.email || '').trim();
      const displayName = fullName || (email ? email.split('@')[0] : 'Pengguna');
      let firstName = fullName ? fullName.split(/\s+/)[0] : (email ? email.split('@')[0] : '');
      if (firstName.length > 18) firstName = firstName.slice(0, 18);
      if (firstName && firstName === firstName.toLowerCase()) {
        firstName = firstName.charAt(0).toUpperCase() + firstName.slice(1);
      }
      const rawAvatar = String(meta.avatar_url || meta.picture || '').trim();
      const avatarUrl = /^https?:\/\//i.test(rawAvatar) ? rawAvatar : '';
      const initial = (firstName || displayName || 'G').charAt(0).toUpperCase();
      return { firstName, displayName, avatarUrl, initial };
    }

    function setAvatar(user) {
      const els = getEls();
      if (!els || !els.avatar) return false;
      const info = getUserDisplayInfo(user);
      els.avatar.innerHTML = '';
      if (info.avatarUrl) {
        const img = document.createElement('img');
        img.src = info.avatarUrl;
        img.alt = info.displayName || 'Profil';
        img.referrerPolicy = 'no-referrer';
        img.onerror = () => {
          if (els.avatar) {
            els.avatar.innerHTML = '';
            els.avatar.textContent = info.initial;
          }
        };
        els.avatar.appendChild(img);
      } else {
        els.avatar.textContent = info.initial;
      }
      return true;
    }

    function setCopy(title, subtitle, animate = true) {
      const els = getEls();
      if (!els || !els.title || !els.subtitle) return;
      const same = els.title.textContent === title && els.subtitle.textContent === subtitle;
      if (same) return;
      if (animate && els.copy) {
        els.copy.classList.add('is-swapping');
        schedule(() => {
          if (els.title) els.title.textContent = title;
          if (els.subtitle) els.subtitle.textContent = subtitle;
          if (els.copy) els.copy.classList.remove('is-swapping');
        }, 140);
      } else {
        els.title.textContent = title;
        els.subtitle.textContent = subtitle;
      }
    }

    function setStatus(text) {
      const els = getEls();
      if (!els || !els.status) return;
      els.status.textContent = text;
    }

    function setProgress(pct) {
      const els = getEls();
      if (!els || !els.fill) return;
      const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
      els.fill.classList.add('is-controlled');
      if (clamped >= 100) {
        els.fill.classList.add('is-done');
        els.fill.style.width = '100%';
      } else {
        els.fill.classList.remove('is-done');
        els.fill.style.width = `${clamped}%`;
      }
    }

    function setStep(stepKey, stepState) {
      const els = getEls();
      if (!els || !els.stepper) return;
      const item = els.stepper.querySelector(`.splash-step[data-step="${stepKey}"]`);
      if (item) item.setAttribute('data-state', stepState);
    }

    function resetSteps(activeStep = 'auth') {
      const order = ['auth', 'sync', 'ready'];
      const activeIdx = order.indexOf(activeStep);
      order.forEach((key, idx) => {
        if (activeIdx === -1) {
          setStep(key, 'pending');
        } else if (idx < activeIdx) {
          setStep(key, 'done');
        } else if (idx === activeIdx) {
          setStep(key, 'active');
        } else {
          setStep(key, 'pending');
        }
      });
    }

    function clearOAuthPendingFlag() {
      try {
        sessionStorage.removeItem(OAUTH_PENDING_STORAGE_KEY);
      } catch (err) {}
      document.documentElement.classList.remove('loader-oauth-boot');
    }

    function markOAuthPendingFlag() {
      try {
        sessionStorage.setItem(OAUTH_PENDING_STORAGE_KEY, String(Date.now()));
      } catch (err) {}
    }

    function show(mode = 'launch', opts = {}) {
      const els = getEls();
      if (!els) return;
      clearTimers();

      visible = true;
      currentMode = mode;
      shownAt = Date.now();
      completed = false;

      els.root.classList.remove('is-dormant', 'is-hidden', 'is-success', 'has-avatar', 'is-entering');
      els.root.classList.add('is-active');
      els.root.setAttribute('data-mode', mode);
      els.root.setAttribute('aria-hidden', 'false');
      if (els.fill) {
        els.fill.classList.remove('is-done');
      }

      if (!opts.isBoot) {
        void els.root.offsetWidth;
        els.root.classList.add('is-entering');
      }

      if (mode === 'launch') {
        setCopy('GrowFlow', 'Arus Kas & Portofolio Investasi', false);
        setStatus('Menyiapkan ruang finansial...');
        setProgress(24);
        schedule(() => {
          if (!visible || completed || currentMode !== 'launch') return;
          setProgress(56);
          setStatus('Memuat arus kas & portofolio...');
        }, 320);
        schedule(() => {
          if (!visible || completed || currentMode !== 'launch') return;
          setProgress(82);
          setStatus('Menyinkronkan ringkasan...');
        }, 680);
        safetyTimer = setTimeout(() => {
          if (visible && !completed && currentMode === 'launch') {
            completeLaunch(state.auth.user || null);
          }
        }, 2600);
      } else if (mode === 'oauth-redirect') {
        markOAuthPendingFlag();
        setCopy('Menghubungkan Akun', 'Membuka halaman login Google yang aman', !opts.isBoot);
        setStatus('Mengarahkan ke autentikasi Google...');
        setProgress(32);
        schedule(() => {
          if (!visible || completed || currentMode !== 'oauth-redirect') return;
          setProgress(64);
          setStatus('Menunggu respon Google...');
        }, 650);
        safetyTimer = setTimeout(() => {
          if (visible && currentMode === 'oauth-redirect') {
            clearOAuthPendingFlag();
            state.auth.busy = false;
            if (state.activeTab === 'data') renderDataTab();
            hide({ revealApp: false });
          }
        }, 12000);
      } else if (mode === 'oauth-callback') {
        setCopy('Masuk ke GrowFlow', 'Menyinkronkan akun & data keuangan Anda', !opts.isBoot);
        resetSteps('auth');
        setStatus('Memverifikasi sesi Google...');
        setProgress(26);
        safetyTimer = setTimeout(() => {
          if (visible && !completed && currentMode === 'oauth-callback') {
            clearOAuthPendingFlag();
            hide({ revealApp: true });
          }
        }, 9500);
      } else if (mode === 'logout') {
        clearOAuthPendingFlag();
        setCopy('Keluar dari Akun', 'Membersihkan data lokal perangkat dengan aman', !opts.isBoot);
        setStatus('Menutup sesi...');
        setProgress(48);
        safetyTimer = setTimeout(() => {
          if (visible && currentMode === 'logout') {
            hide({ revealApp: true });
          }
        }, 3500);
      }
    }

    function markOAuthVerified(user) {
      if (!visible || currentMode !== 'oauth-callback' || completed) return;
      setStep('auth', 'done');
      setStep('sync', 'active');
      setProgress(58);
      const info = getUserDisplayInfo(user);
      setStatus(info.firstName ? `Memuat data ${info.firstName} dari cloud...` : 'Menyinkronkan arus kas & portofolio...');
    }

    function markOAuthSynced() {
      if (!visible || currentMode !== 'oauth-callback' || completed) return;
      setStep('auth', 'done');
      setStep('sync', 'done');
      setStep('ready', 'active');
      setProgress(86);
      setStatus('Menyiapkan dashboard Anda...');
    }

    function completeWithWelcome(user) {
      const els = getEls();
      if (!els || !visible) {
        clearOAuthPendingFlag();
        return Promise.resolve();
      }
      if (completed) return waitUntilHidden();
      completed = true;
      clearTimers();
      clearOAuthPendingFlag();

      const elapsed = Date.now() - shownAt;
      const minWait = Math.max(0, 480 - elapsed);

      return new Promise((resolve) => {
        hideWaiters.push(resolve);
        schedule(() => {
          setStep('auth', 'done');
          setStep('sync', 'done');
          setStep('ready', 'done');
          setProgress(100);

          const hasUser = Boolean(user);
          if (hasUser) {
            setAvatar(user);
            els.root.classList.add('has-avatar');
          }
          els.root.classList.add('is-success');

          const info = getUserDisplayInfo(user);
          const welcomeTitle = info.firstName ? `Selamat datang, ${info.firstName}!` : 'Selamat datang!';
          setCopy(welcomeTitle, 'Data keuangan & portofolio siap digunakan', true);
          setStatus('Akun Google terhubung');

          schedule(() => {
            hide({ revealApp: true });
          }, 760);
        }, minWait);
      });
    }

    function completeLaunch(user) {
      const els = getEls();
      if (!els || !visible || currentMode !== 'launch') return Promise.resolve();
      if (completed) return waitUntilHidden();
      completed = true;
      clearTimers();

      const elapsed = Date.now() - shownAt;
      const minWait = Math.max(0, 920 - elapsed);

      return new Promise((resolve) => {
        hideWaiters.push(resolve);
        schedule(() => {
          setProgress(100);
          if (user) {
            const info = getUserDisplayInfo(user);
            els.root.classList.add('is-success');
            setStatus(info.firstName ? `Selamat datang kembali, ${info.firstName}` : 'Siap digunakan');
            schedule(() => {
              hide({ revealApp: true });
            }, 420);
          } else {
            setStatus('Siap digunakan');
            schedule(() => {
              hide({ revealApp: true });
            }, 240);
          }
        }, minWait);
      });
    }

    function completeLogout() {
      if (!visible || currentMode !== 'logout') return Promise.resolve();
      if (completed) return waitUntilHidden();
      completed = true;
      clearTimers();
      setProgress(100);
      setStatus('Sesi ditutup dengan aman');
      return new Promise((resolve) => {
        hideWaiters.push(resolve);
        schedule(() => {
          hide({ revealApp: true });
        }, 320);
      });
    }

    function hide(opts = {}) {
      const els = getEls();
      clearTimers();
      clearOAuthPendingFlag();
      visible = false;
      completed = true;

      if (!els) {
        resolveWaiters();
        return;
      }

      const revealApp = opts.revealApp !== false;
      const immediate = Boolean(opts.immediate);

      if (immediate) {
        els.root.classList.add('is-hidden', 'is-dormant');
        els.root.classList.remove('is-active', 'is-entering', 'is-success', 'has-avatar');
        els.root.setAttribute('aria-hidden', 'true');
        resolveWaiters();
        return;
      }

      els.root.classList.add('is-hidden');
      els.root.setAttribute('aria-hidden', 'true');

      if (revealApp && els.shell) {
        els.shell.classList.remove('is-revealing');
        void els.shell.offsetWidth;
        els.shell.classList.add('is-revealing');
        setTimeout(() => {
          if (els.shell) els.shell.classList.remove('is-revealing');
        }, 500);
      }

      setTimeout(() => {
        if (!visible && els.root) {
          els.root.classList.add('is-dormant');
          els.root.classList.remove('is-active', 'is-entering', 'is-success', 'has-avatar');
        }
        resolveWaiters();
      }, 450);
    }

    function boot() {
      const bootMode = document.documentElement.dataset.loaderBoot || 'launch';
      if (bootMode === 'skip') {
        hide({ revealApp: false, immediate: true });
        return 'skip';
      }
      if (bootMode === 'oauth-callback') {
        show('oauth-callback', { isBoot: true });
        return 'oauth-callback';
      }
      show('launch', { isBoot: true });
      return 'launch';
    }

    return {
      boot,
      show,
      hide,
      setCopy,
      setStatus,
      setProgress,
      setStep,
      markOAuthVerified,
      markOAuthSynced,
      completeWithWelcome,
      completeLaunch,
      completeLogout,
      waitUntilHidden,
      clearOAuthPendingFlag,
      isVisible: () => visible,
      getMode: () => currentMode
    };
  })();

  window.GrowFlowLoader = AppLoader;

  function hasOAuthReturnParamsInUrl() {
    try {
      const url = new URL(window.location.href);
      return url.searchParams.has('code')
        || (url.hash && (url.hash.includes('access_token=') || url.hash.includes('refresh_token=')));
    } catch (err) {
      return false;
    }
  }

  function hasOAuthErrorParamInUrl() {
    try {
      const url = new URL(window.location.href);
      return url.searchParams.has('error');
    } catch (err) {
      return false;
    }
  }

  function cleanAuthUrlParams() {
    try {
      const url = new URL(window.location.href);
      const hasOAuthParams = url.searchParams.has('code')
        || url.searchParams.has('error')
        || (url.hash && (url.hash.includes('access_token=') || url.hash.includes('refresh_token=')));
      if (hasOAuthParams) {
        const preservedState = (window.history.state && window.history.state.appNav)
          ? window.history.state
          : buildHistoryState('home', { depth: 0 });
        window.history.replaceState(preservedState, document.title, url.pathname);
      }
    } catch (err) {}
  }

  async function handleSignedInUser(user) {
    if (!user) return;
    const isNewSession = activeAuthUserId !== user.id;
    activeAuthUserId = user.id;
    state.auth.user = user;
    state.auth.busy = false;
    state.auth.ready = true;
    cleanAuthUrlParams();
    if (state.activeTab === 'data') renderDataTab();

    const isOAuthLoader = AppLoader.isVisible() && AppLoader.getMode() === 'oauth-callback';
    const isLaunchLoader = AppLoader.isVisible() && AppLoader.getMode() === 'launch';

    if (isNewSession) {
      if (loadPersistedPendingCloudSync(user.id)) {
        pendingCloudSync = true;
      }
      if (isOAuthLoader) {
        AppLoader.markOAuthVerified(user);
      }
      if (window.ChatAIUI && typeof window.ChatAIUI.reset === 'function') {
        window.ChatAIUI.reset({ userId: user.id });
      }
      try {
        const syncTasks = [
          pullStateFromCloud({ isInitialLogin: true, silentToast: isOAuthLoader }),
          fetchAccessProfile()
        ];
        if (window.AssetJournalStore && typeof window.AssetJournalStore.pullFromCloud === 'function') {
          syncTasks.push(window.AssetJournalStore.pullFromCloud());
        }
        const allSync = Promise.allSettled(syncTasks);
        const waitCapMs = isOAuthLoader ? 7000 : 1200;
        await Promise.race([
          allSync,
          new Promise((resolve) => setTimeout(resolve, waitCapMs))
        ]);
        subscribeRealtime(user.id);
        if (window.AssetJournalStore && typeof window.AssetJournalStore.subscribeRealtime === 'function') {
          window.AssetJournalStore.subscribeRealtime(user.id);
        }
        touchUserActivity(true);

        if (isOAuthLoader) {
          AppLoader.markOAuthSynced();
          renderAll();
          await AppLoader.completeWithWelcome(user);
        } else if (isLaunchLoader) {
          await AppLoader.completeLaunch(user);
        }
      } finally {
        if (AppLoader.isVisible()) {
          await AppLoader.waitUntilHidden();
        }
        if (window.GrowFlowOnboarding && typeof window.GrowFlowOnboarding.maybeStartForUser === 'function') {
          window.GrowFlowOnboarding.maybeStartForUser(user);
        }
      }
    } else if (isOAuthLoader) {
      AppLoader.markOAuthSynced();
      await AppLoader.completeWithWelcome(user);
    } else if (isLaunchLoader) {
      await AppLoader.completeLaunch(user);
    }
  }

  async function signInWithGoogle() {
    if (!supabaseClient) {
      showToast('Koneksi cloud belum tersedia (cek koneksi internet)');
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showToast('Butuh koneksi internet untuk login dengan Google');
      return;
    }
    state.auth.busy = true;
    if (state.activeTab === 'data') renderDataTab();
    AppLoader.show('oauth-redirect');
    await new Promise((resolve) => setTimeout(resolve, 260));
    try {
      const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: getOAuthRedirectUrl(),
          queryParams: { prompt: 'select_account' }
        }
      });
      if (error) throw error;
    } catch (err) {
      console.warn('Google login error:', err);
      state.auth.busy = false;
      AppLoader.clearOAuthPendingFlag();
      AppLoader.hide({ revealApp: false });
      if (state.activeTab === 'data') renderDataTab();
      showToast('Gagal membuka login Google. Coba lagi.');
    }
  }

  function clearLocalUserDataOnSignOut() {
    // Reset local device state so private financial data isn't left behind on shared devices
    isApplyingRemote = true;
    clearUndoHistory();
    clearTrashLocal();
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(HIDE_BALANCE_STORAGE_KEY);
      localStorage.removeItem(HIDE_ZERO_INSTRUMENTS_STORAGE_KEY);
      localStorage.removeItem(HIDE_ZERO_ALLOCATIONS_STORAGE_KEY);
      localStorage.removeItem(INCLUDE_RDPU_EMERGENCY_STORAGE_KEY);
      localStorage.removeItem(INCLUDE_CASH_EMERGENCY_IN_TOTAL_STORAGE_KEY);
      localStorage.removeItem(SIM_PREFS_STORAGE_KEY);
      localStorage.removeItem(ANALYTICS_PREFS_STORAGE_KEY);
      localStorage.removeItem(FX_URL_STORAGE_KEY);
      localStorage.removeItem(EQUITY_SNAPSHOTS_STORAGE_KEY);
      localStorage.removeItem(PORTFOLIO_EQUITY_SNAPSHOTS_STORAGE_KEY);
      localStorage.removeItem(PENDING_CLOUD_SYNC_STORAGE_KEY);
    } catch (err) {}
    state.hideBalance = false;
    state.hideZeroInstruments = false;
    state.hideZeroAllocations = false;
    state.includeRdpuInEmergency = false;
    state.includeCashEmergencyInTotalAssets = true;
    state.analytics.saveRateTargetPct = 20;
    state.analytics.runwayTargetMonths = 6;
    state.fx.customUrl = DEFAULT_FX_URL;
    state.equitySnapshots = {};
    state.portfolioEquitySnapshots = {};
    state.sim.years = 10;
    state.sim.cagr = 10;
    state.sim.customInitial = null;
    state.sim.customMonthly = null;
    state.sim.selectedYear = null;
    state.months = createSeedData();
    state.initialAssets = createDefaultInitialAssets();
    state.financialGoals = [];
    state.selectedMonthId = getDefaultCashflowTargetId();
    state.selectedChartIdx = state.months.length - 1;
    state.selectedNetWorthChartIdx = state.months.length - 1;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        months: state.months,
        initialAssets: state.initialAssets,
        financialGoals: state.financialGoals,
        selectedMonthId: state.selectedMonthId
      }));
    } catch (err) {}
    if (window.AssetJournalStore) {
      window.AssetJournalStore.clearLocalOnSignOut();
    }
    if (window.ChatAIUI && typeof window.ChatAIUI.reset === 'function') {
      window.ChatAIUI.reset({ userId: null });
    }
    if (state.activeTab === 'asset-detail') {
      state.activeTab = 'overview';
      try {
        const hState = window.history.state;
        if (hState && hState.appNav && Number(hState.depth) > 0 && window.history.length > 1) {
          ignorePopstateCount += 1;
          window.history.back();
        } else {
          window.history.replaceState(buildHistoryState('home', { depth: 0 }), '');
        }
      } catch (err) {}
    }
    isApplyingRemote = false;
  }

  async function signOutFromGoogle() {
    if (!supabaseClient) return;
    if (cloudSyncTimer) {
      clearTimeout(cloudSyncTimer);
      cloudSyncTimer = null;
    }
    clearCloudRetryTimer();
    unsubscribeRealtime();
    setPendingCloudSync(false);
    state.auth.busy = true;
    if (state.activeTab === 'data') renderDataTab();
    AppLoader.show('logout');

    try {
      await supabaseClient.auth.signOut();
    } catch (err) {
      console.warn('Logout error:', err);
    }

    activeAuthUserId = null;
    state.auth.user = null;
    state.auth.busy = false;
    state.auth.syncStatus = 'local';
    state.auth.lastSyncedAt = null;
    state.auth.syncError = null;
    resetAccessState();

    clearLocalUserDataOnSignOut();
    renderAll();
    await AppLoader.completeLogout();
    showToast('Berhasil keluar — data lokal perangkat dibersihkan');
  }

  async function initSupabaseAuth() {
    const hadOAuthError = hasOAuthErrorParamInUrl();
    if (hadOAuthError) {
      cleanAuthUrlParams();
      AppLoader.clearOAuthPendingFlag();
      if (AppLoader.isVisible() && AppLoader.getMode() === 'oauth-callback') {
        AppLoader.hide({ revealApp: true });
      }
      showToast('Login Google dibatalkan');
    }

    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      state.auth.ready = true;
      state.auth.syncStatus = 'local';
      if (state.activeTab === 'data') renderDataTab();
      if (AppLoader.isVisible()) {
        if (AppLoader.getMode() === 'launch') AppLoader.completeLaunch(null);
        else AppLoader.hide({ revealApp: true });
      }
      return;
    }

    try {
      supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: 'pkce'
        }
      });

      supabaseClient.auth.onAuthStateChange((event, session) => {
        if (session && session.user) {
          const alreadyActive = activeAuthUserId === session.user.id;
          handleSignedInUser(session.user);
          if (alreadyActive && event === 'TOKEN_REFRESHED') {
            syncAllWithCloud({ throttled: true, refreshPrices: false });
          }
        } else if (event === 'SIGNED_OUT') {
          const hadSignedInUser = Boolean(activeAuthUserId || state.auth.user);
          activeAuthUserId = null;
          unsubscribeRealtime();
          state.auth.user = null;
          state.auth.syncStatus = 'local';
          state.auth.lastSyncedAt = null;
          state.auth.syncError = null;
          state.auth.ready = true;
          resetAccessState();
          if (hadSignedInUser) {
            clearLocalUserDataOnSignOut();
            renderAll();
          } else {
            if (window.ChatAIUI && typeof window.ChatAIUI.reset === 'function') {
              window.ChatAIUI.reset({ userId: null });
            } else if (state.activeTab === 'ai' && window.ChatAIUI) {
              window.ChatAIUI.render();
            }
            if (state.activeTab === 'data') renderDataTab();
            if (state.activeTab === 'analytics') renderAnalytics();
          }
        }
      });

      const { data, error } = await supabaseClient.auth.getSession();
      if (!error && data && data.session && data.session.user) {
        await handleSignedInUser(data.session.user);
      } else {
        state.auth.ready = true;
        state.auth.syncStatus = 'local';
        if (state.activeTab === 'data') renderDataTab();
        if (state.activeTab === 'ai' && window.ChatAIUI) window.ChatAIUI.render();
        if (AppLoader.isVisible()) {
          if (AppLoader.getMode() === 'launch') {
            AppLoader.completeLaunch(null);
          } else if (AppLoader.getMode() === 'oauth-callback' && !hasOAuthReturnParamsInUrl()) {
            AppLoader.clearOAuthPendingFlag();
            AppLoader.hide({ revealApp: true });
          }
        }
      }
    } catch (err) {
      console.warn('Supabase init error:', err);
      state.auth.ready = true;
      state.auth.syncStatus = 'local';
      if (state.activeTab === 'data') renderDataTab();
      if (state.activeTab === 'ai' && window.ChatAIUI) window.ChatAIUI.render();
      if (AppLoader.isVisible()) {
        if (AppLoader.getMode() === 'launch') AppLoader.completeLaunch(null);
        else AppLoader.hide({ revealApp: true });
      }
    }
  }

  function formatRp(num) {
    const val = Math.round(Number(num) || 0);
    const sign = val < 0 ? '-' : '';
    return sign + 'Rp ' + Math.abs(val).toLocaleString('id-ID');
  }

  function formatUsd(idrAmount, rate) {
    if (!rate || !isFinite(rate) || rate <= 0) return null;
    const usd = (Number(idrAmount) || 0) / rate;
    const sign = usd < 0 ? '-' : '';
    return sign + '$ ' + Math.abs(usd).toLocaleString('id-ID', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function formatRpCompact(num) {
    if (!isFinite(num)) return 'Rp ∞';
    const abs = Math.abs(num);
    const sign = num < 0 ? '-' : '';
    if (abs >= 1e36) {
      const exp = Math.floor(Math.log10(abs));
      const mant = abs / Math.pow(10, exp);
      return sign + 'Rp ' + mant.toFixed(1).replace('.', ',') + 'e' + exp;
    }
    const largeUnits = [
      [1e33, 'Ds'],
      [1e30, 'No'],
      [1e27, 'Ok'],
      [1e24, 'Sp'],
      [1e21, 'St'],
      [1e18, 'Kt'],
      [1e15, 'Kd'],
      [1e12, 'T'],
      [1e9, 'M'],
      [1e6, 'jt']
    ];
    for (let i = 0; i < largeUnits.length; i++) {
      const [unitVal, unitLabel] = largeUnits[i];
      if (abs >= unitVal) {
        const v = abs / unitVal;
        return sign + 'Rp ' + (Number.isInteger(v) ? v : v.toFixed(1).replace('.', ',')) + ' ' + unitLabel;
      }
    }
    if (abs >= 1000) return sign + 'Rp ' + Math.round(abs / 1000) + ' rb';
    return sign + 'Rp ' + Math.round(abs);
  }

  function formatSimRp(num) {
    if (!isFinite(num)) return 'Rp ∞';
    const abs = Math.abs(num);
    if (abs < 1e15) return formatRp(num);
    const sign = num < 0 ? '-' : '';
    if (abs >= 1e36) {
      const exp = Math.floor(Math.log10(abs));
      const mant = abs / Math.pow(10, exp);
      return sign + 'Rp ' + mant.toFixed(2).replace('.', ',') + ' × 10^' + exp;
    }
    const units = [
      [1e33, 'Desiliun'],
      [1e30, 'Noniliun'],
      [1e27, 'Oktiliun'],
      [1e24, 'Septiliun'],
      [1e21, 'Sekstiliun'],
      [1e18, 'Kuintiliun'],
      [1e15, 'Kuadriliun']
    ];
    for (let i = 0; i < units.length; i++) {
      const [unitVal, unitLabel] = units[i];
      if (abs >= unitVal) {
        const v = abs / unitVal;
        const vStr = v.toLocaleString('id-ID', { maximumFractionDigits: 2 });
        return `${sign}Rp ${vStr} ${unitLabel}`;
      }
    }
    return formatRp(num);
  }

  function formatSimCompactNumber(val, decimals = 1) {
    if (!isFinite(val)) return '∞';
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';
    if (abs >= 1e15) {
      const exp = Math.floor(Math.log10(abs));
      const mant = abs / Math.pow(10, exp);
      return `${sign}${mant.toFixed(decimals).replace('.', ',')}×10^${exp}`;
    }
    const units = [
      [1e12, ' T'],
      [1e9, ' M'],
      [1e6, ' jt']
    ];
    for (let i = 0; i < units.length; i++) {
      const [unitVal, suffix] = units[i];
      if (abs >= unitVal) {
        const v = abs / unitVal;
        return `${sign}${v.toFixed(decimals).replace('.', ',')}${suffix}`;
      }
    }
    return `${sign}${abs.toFixed(decimals).replace('.', ',')}`;
  }

  function formatSimProfitPct(ratio) {
    if (!isFinite(ratio)) return '0,0%';
    const pct = ratio * 100;
    if (Math.abs(pct) < 1e6) return formatPct(ratio);
    return `${formatSimCompactNumber(pct, 1)}%`;
  }

  function formatSimMultiple(mult) {
    if (!isFinite(mult) || mult < 1.05) return '';
    if (mult < 1e6) return ` • ${mult.toFixed(1).replace('.', ',')}x modal`;
    return ` • ${formatSimCompactNumber(mult, 1)}× modal`;
  }

  function formatSimBadgeText(profitRatio, mult) {
    const pctPart = `+${formatSimProfitPct(profitRatio)}`;
    if (!isFinite(mult) || mult < 1.05) return pctPart;
    const multPart = mult < 1e6
      ? `${mult.toFixed(1).replace('.', ',')}x`
      : `${formatSimCompactNumber(mult, 1)}×`;
    return `${pctPart} • ${multPart}`;
  }

  function formatPct(ratio) {
    if (!isFinite(ratio)) return '0,0%';
    return (ratio * 100).toFixed(1).replace('.', ',') + '%';
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Safe arithmetic parser supporting Excel-like expressions (e.g. "500000-300000" or "1.800.000+800.000")
  function parseAmountExpression(raw) {
    if (raw == null) return 0;
    let s = String(raw).trim();
    if (!s) return 0;
    s = s.replace(/^=/, '').replace(/rp/gi, '').replace(/\s+/g, '').replace(/\./g, '').replace(/,/g, '.');
    // Only allow digits, +, -, .
    if (!/^[+\-\d.]+$/.test(s)) return NaN;
    const tokens = s.match(/[+-]?\d+(?:\.\d+)?/g);
    if (!tokens) return NaN;
    const total = tokens.reduce((acc, t) => acc + parseFloat(t), 0);
    return isFinite(total) ? Math.round(total) : NaN;
  }

  function getCategoryColor(item, idx = 0) {
    const name = (item.name || '').toLowerCase();
    if (isGoalType(item.type)) {
      return '#7C3AED';
    }
    if (item.type === 'emergency' || isUsdCashName(item.name)) {
      if (isUsdCashName(item.name) || name.includes('dollar') || name.includes('dolar') || name.includes('usd')) return '#06B6D4';
      return '#2563EB';
    }
    if (item.type === 'investment') {
      if (name.includes('saham')) return '#1E3A8A';
      if (name.includes('etf')) return '#2563EB';
      if (name.includes('btc') || name.includes('bitcoin')) return '#3B82F6';
      if (name.includes('emas')) return '#3B82F6';
      if (name.includes('rdpu') || name.includes('reksa')) return '#60A5FA';
      const invPalette = ['#1E3A8A', '#2563EB', '#3B82F6', '#60A5FA', '#1D4ED8'];
      return invPalette[idx % invPalette.length];
    }
    // Expenses: refined fintech slate/gray hierarchy
    if (name.includes('tempat tinggal') || name.includes('kos') || name.includes('sewa')) return '#334155';
    if (name.includes('biaya hidup')) return '#475569';
    if (name.includes('hobby') || name.includes('hobi') || name.includes('lifestyle')) return '#64748B';
    if (name.includes('keluarga')) return '#94A3B8';
    if (name.includes('lain')) return '#CBD5E1';
    const expPalette = ['#334155', '#475569', '#64748B', '#94A3B8', '#CBD5E1'];
    return expPalette[idx % expPalette.length];
  }

  const WEEKDAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  const DAILY_CATEGORIES = [
    'Makanan', 'Minuman', 'Bensin', 'Transport', 'Belanja',
    'Kecantikan', 'Pendidikan', 'Tagihan', 'Hiburan', 'Kesehatan', 'Lainnya'
  ];

  const DAILY_CATEGORY_LOOKUP = new Map(
    DAILY_CATEGORIES.map((c) => [c.toLowerCase(), c])
  );

  function normalizeDailyExpenseCategory(rawCategory, opts = {}) {
    const strict = Boolean(opts.strict);
    const fallbackText = String(opts.fallbackText || '').trim();
    const raw = String(rawCategory || '').trim();
    if (!raw && !fallbackText) return 'Lainnya';

    const matchCanonical = (text) => {
      const s = String(text || '').trim();
      if (!s) return null;
      const low = s.toLowerCase().replace(/\s+/g, ' ');
      const exact = DAILY_CATEGORY_LOOKUP.get(low);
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
      if (/^(lain-lain|lainnya|other|others|misc|miscellaneous|umum|pengeluaran|expense)$/i.test(low)) return 'Lainnya';
      return null;
    };

    const matched = matchCanonical(raw) || matchCanonical(fallbackText);
    if (matched) return matched;
    return strict ? 'Lainnya' : (raw || 'Lainnya');
  }

  function getDailyCategoryColor(category) {
    const low = (category || '').toLowerCase();
    if (low.includes('makan') || low.includes('minum') || low.includes('kopi')) return '#2563EB';
    if (low.includes('bensin') || low.includes('transport') || low.includes('ojol')) return '#0EA5E9';
    if (low.includes('belanja') || low.includes('pakaian')) return '#3B82F6';
    if (low.includes('kecantikan') || low.includes('skincare')) return '#60A5FA';
    if (low.includes('pendidikan') || low.includes('buku') || low.includes('kursus')) return '#1E3A8A';
    if (low.includes('tagihan') || low.includes('listrik') || low.includes('internet')) return '#334155';
    if (low.includes('kesehatan') || low.includes('obat')) return '#0284C7';
    if (low.includes('hiburan') || low.includes('nonton')) return '#475569';
    return '#64748B';
  }

  function formatDailyDateParts(isoDate) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
    if (!match) return { day: '--', monthYear: '', weekday: '' };
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    const dt = new Date(y, m - 1, d);
    return {
      day: String(d).padStart(2, '0'),
      monthYear: `${String(m).padStart(2, '0')}.${y}`,
      weekday: WEEKDAY_NAMES[dt.getDay()] || ''
    };
  }

  function getDefaultDailyDate(month) {
    const now = new Date();
    const ty = now.getFullYear();
    const tm = now.getMonth() + 1;
    const td = now.getDate();
    const y = Number(month && month.year) || ty;
    const m = Number(month && month.month) || tm;
    const maxDay = new Date(y, m, 0).getDate();
    const d = Math.min(td, maxDay);
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  function findCurrentCalendarMonth() {
    if (!state.months.length) return null;
    const now = new Date();
    const curY = now.getFullYear();
    const curM = now.getMonth() + 1;

    const exact = state.months.find((m) => {
      const r = resolveMonthYear(m);
      return r.year === curY && r.month === curM;
    });
    if (exact) return exact;

    const curKey = curY * 12 + curM;
    let best = state.months[state.months.length - 1];
    let bestDiff = Infinity;
    state.months.forEach((m) => {
      const r = resolveMonthYear(m);
      const diff = Math.abs((r.year * 12 + r.month) - curKey);
      if (diff <= bestDiff) {
        bestDiff = diff;
        best = m;
      }
    });
    return best;
  }

  function isInvestmentType(type) {
    return type === 'investment' || type === 'emergency';
  }

  function isPortfolioInvestmentAsset(inst) {
    if (!inst) return false;
    if (isGoalType(inst.type)) return false;
    if (inst.isCash || inst.type === 'cash') return false;
    if (inst.isUsdCash || isUsdCashName(inst.name)) return false;
    if (inst.type === 'emergency' || isEmergencyIdrName(inst.name) || /^dana\s+darurat/i.test(String(inst.name || '').trim())) return false;
    return inst.type === 'investment';
  }

  function isEmergencyCategoryInstrument(inst) {
    if (!inst) return false;
    if (isGoalType(inst.type)) return false;
    if (inst.isCash || inst.type === 'cash') return false;
    if (inst.type === 'emergency') return true;
    if (inst.isUsdCash || isUsdCashName(inst.name)) return true;
    if (isEmergencyIdrName(inst.name) || /^dana\s+darurat/i.test(String(inst.name || '').trim())) return true;
    return false;
  }

  function computeMonthMetrics(month) {
    const totalIncome = month.income.reduce((s, it) => s + (Number(it.amount) || 0), 0);
    const totalAllocation = month.allocations.reduce((s, it) => s + (Number(it.amount) || 0), 0);
    const totalInvested = month.allocations
      .filter((it) => isInvestmentType(it.type) || isGoalType(it.type) || isUsdCashName(it.name))
      .reduce((s, it) => s + (Number(it.amount) || 0), 0);
    const dailyList = Array.isArray(month.dailyExpenses) ? month.dailyExpenses : [];
    const totalDailyExpenses = dailyList.reduce((s, it) => s + (Number(it.amount) || 0), 0);
    const allocExpenses = totalAllocation - totalInvested;
    const totalExpenses = allocExpenses + totalDailyExpenses;
    const netCash = totalIncome - totalAllocation - totalDailyExpenses;
    const activeAllocCount = month.allocations.filter((it) => (Number(it.amount) || 0) > 0).length;
    const investRate = totalIncome > 0 ? totalInvested / totalIncome : 0;
    const expenseRate = totalIncome > 0 ? totalExpenses / totalIncome : 0;
    const netCashRate = totalIncome > 0 ? netCash / totalIncome : 0;
    return {
      totalIncome,
      totalAllocation,
      totalInvested,
      allocExpenses,
      totalDailyExpenses,
      dailyCount: dailyList.length,
      totalExpenses,
      netCash,
      activeAllocCount,
      investRate,
      expenseRate,
      netCashRate
    };
  }

  function matchAllocationToGoal(alloc, goal) {
    if (!alloc || !goal || !isGoalType(alloc.type)) return false;
    if (alloc.goalId && goal.id) return String(alloc.goalId) === String(goal.id);
    return String(alloc.name || '').trim().toLowerCase() === String(goal.name || '').trim().toLowerCase();
  }

  function buildExclusiveGoalContributionsMap(goalsList) {
    const validGoals = (Array.isArray(goalsList) ? goalsList : []).filter(Boolean);
    const map = new Map();
    validGoals.forEach((g) => {
      map.set(g.id, { principalTotal: 0, history: [] });
    });

    (Array.isArray(state.months) ? state.months : []).forEach((m) => {
      if (!m || !Array.isArray(m.allocations)) return;
      const rmy = resolveMonthYear(m);
      m.allocations.forEach((alloc) => {
        if (!alloc || !isGoalType(alloc.type)) return;
        const amt = Math.round(Number(alloc.amount) || 0);
        if (amt <= 0) return;

        let matched = null;
        if (alloc.goalId) {
          matched = validGoals.find((g) => g.id && String(alloc.goalId) === String(g.id)) || null;
        }
        if (!matched && !alloc.goalId) {
          const allocLow = String(alloc.name || '').trim().toLowerCase();
          if (allocLow) {
            matched = validGoals.find((g) => g.status === 'active' && String(g.name || '').trim().toLowerCase() === allocLow)
              || validGoals.find((g) => g.status !== 'active' && String(g.name || '').trim().toLowerCase() === allocLow)
              || null;
          }
        }
        if (!matched) return;

        const bucket = map.get(matched.id);
        if (!bucket) return;
        bucket.principalTotal += amt;
        bucket.history.push({
          monthId: m.id,
          monthLabel: m.label || `${MONTH_NAMES[rmy.month - 1]} ${rmy.year}`,
          year: rmy.year,
          month: rmy.month,
          itemId: alloc.id,
          amount: amt,
          note: String(alloc.note || '').trim()
        });
      });
    });

    map.forEach((bucket) => {
      bucket.history.sort((a, b) => (b.year * 100 + b.month) - (a.year * 100 + a.month));
    });
    return map;
  }

  function getGoalCashflowContributions(goal) {
    const map = buildExclusiveGoalContributionsMap(state.financialGoals);
    if (goal && goal.id && map.has(goal.id)) {
      return map.get(goal.id);
    }
    return { principalTotal: 0, history: [] };
  }

  function cleanupGoalCashflowAllocations(goal, mode = 'remove') {
    if (!goal || !goal.id) return;
    const contribMap = buildExclusiveGoalContributionsMap(state.financialGoals);
    const bucket = contribMap.get(goal.id);
    const matchedIdsByMonth = new Map();
    if (bucket && Array.isArray(bucket.history)) {
      bucket.history.forEach((h) => {
        if (!matchedIdsByMonth.has(h.monthId)) matchedIdsByMonth.set(h.monthId, new Set());
        matchedIdsByMonth.get(h.monthId).add(h.itemId);
      });
    }

    (state.months || []).forEach((m) => {
      if (!m || !Array.isArray(m.allocations)) return;
      const matchedSet = matchedIdsByMonth.get(m.id);
      if (mode === 'convert_expense') {
        m.allocations.forEach((alloc) => {
          if (!alloc || !isGoalType(alloc.type)) return;
          const isMatch = (matchedSet && matchedSet.has(alloc.id)) || (alloc.goalId && String(alloc.goalId) === String(goal.id));
          if (isMatch) {
            alloc.type = 'expense';
            delete alloc.goalId;
          }
        });
      } else {
        m.allocations = m.allocations.filter((alloc) => {
          if (!alloc || !isGoalType(alloc.type)) return true;
          const isMatch = (matchedSet && matchedSet.has(alloc.id)) || (alloc.goalId && String(alloc.goalId) === String(goal.id));
          return !isMatch;
        });
      }
    });

    // Preserve Sisa Kas / Total Aset if a returned yield goal had settledAmount !== principal
    if (mode === 'return_cash_history') {
      const principal = bucket ? Math.round(Number(bucket.principalTotal) || 0) : 0;
      const hasYield = isYieldGoalInstrument(goal.instrument);
      const yieldDelta = hasYield ? Math.round(Number(goal.manualYieldDelta) || 0) : 0;
      const fallbackVal = Math.max(0, Math.round(principal + yieldDelta));
      const retAmt = Math.max(0, Math.round(Number(goal.settledAmount) || fallbackVal));
      const netDelta = retAmt - principal;
      if (netDelta !== 0) {
        const settledIso = goal.settledAt ? String(goal.settledAt).slice(0, 10) : '';
        const targetMonth = (/^\d{4}-\d{2}-\d{2}$/.test(settledIso)
          ? resolveOrCreateMonthForDate(settledIso)
          : (findCurrentCalendarMonth() || (state.months.length ? state.months[state.months.length - 1] : null)));
        if (targetMonth) {
          if (netDelta > 0) {
            if (!Array.isArray(targetMonth.income)) targetMonth.income = [];
            targetMonth.income.push({
              id: uid(),
              name: `Imbal Hasil Target (${goal.name})`,
              amount: netDelta,
              note: 'Imbal hasil target yang dikembalikan ke Sisa Kas'
            });
          } else {
            if (!Array.isArray(targetMonth.allocations)) targetMonth.allocations = [];
            targetMonth.allocations.push({
              id: uid(),
              name: `Selisih Target (${goal.name})`,
              type: 'expense',
              amount: Math.abs(netDelta),
              note: 'Selisih nilai target saat dicairkan ke Sisa Kas'
            });
          }
        }
      }
    }
  }

  function formatGoalRemainingTime(monthsRemaining, isPast) {
    if (isPast) return 'Jatuh tempo';
    if (monthsRemaining <= 0) return 'Bulan ini';
    const yrs = Math.floor(monthsRemaining / 12);
    const mos = monthsRemaining % 12;
    if (yrs > 0 && mos > 0) return `${yrs} thn ${mos} bln`;
    if (yrs > 0) return `${yrs} thn`;
    return `${mos} bln`;
  }

  function computeGoalPlanMetrics(params) {
    const now = params.nowDate instanceof Date ? params.nowDate : new Date();
    const targetAmount = Math.max(0, Math.round(Number(params.targetAmount) || 0));
    const currentValue = Math.max(0, Math.round(Number(params.currentValue) || 0));
    const targetYear = parseInt(params.targetYear, 10) || now.getFullYear();
    const targetMonth = Math.min(12, Math.max(1, parseInt(params.targetMonth, 10) || (now.getMonth() + 1)));
    const instrument = normalizeGoalInstrument(params.instrument);
    const hasYield = isYieldGoalInstrument(instrument);
    const scheme = params.scheme === 'weekly' ? 'weekly' : 'monthly';
    const rawRet = parseFloat(params.expectedReturnPct);
    const expectedReturnPct = Number.isFinite(rawRet) ? Math.min(50, Math.max(0, rawRet)) : getGoalDefaultReturnPct(instrument);

    const nowYM = now.getFullYear() * 12 + (now.getMonth() + 1);
    const tgtYM = targetYear * 12 + targetMonth;
    const isPast = tgtYM < nowYM;
    const monthsRemaining = Math.max(0, tgtYM - nowYM);
    const effMonths = Math.max(1, monthsRemaining);

    const endOfTargetMonth = new Date(targetYear, targetMonth, 0, 23, 59, 59);
    const diffDays = Math.ceil((endOfTargetMonth.getTime() - now.getTime()) / 86400000);
    const weeksRemaining = diffDays > 0 ? Math.max(1, Math.ceil(diffDays / 7)) : 0;
    const effWeeks = Math.max(1, weeksRemaining);

    const remainingAmount = Math.max(0, targetAmount - currentValue);
    const monthlyNeeded = remainingAmount > 0 ? Math.ceil(remainingAmount / effMonths) : 0;
    const weeklyNeeded = remainingAmount > 0 ? Math.ceil(remainingAmount / effWeeks) : 0;
    const routineDeposit = scheme === 'weekly' ? weeklyNeeded : monthlyNeeded;
    const routineUnit = scheme === 'weekly' ? 'mgg' : 'bln';

    let rdpuRoutineDeposit = routineDeposit;
    let rdpuSavingsPerPeriod = 0;
    let rdpuEstimatedYield = 0;
    if (hasYield && expectedReturnPct > 0 && remainingAmount > 0) {
      const periods = scheme === 'weekly' ? effWeeks : effMonths;
      const r = (expectedReturnPct / 100) / (scheme === 'weekly' ? 52 : 12);
      if (r > 0 && periods > 0) {
        const growthFactor = Math.pow(1 + r, periods);
        const fvOfCurrent = currentValue * growthFactor;
        const fvNeeded = Math.max(0, targetAmount - fvOfCurrent);
        const annuityFactor = (growthFactor - 1) / r;
        rdpuRoutineDeposit = annuityFactor > 0 ? Math.ceil(fvNeeded / annuityFactor) : routineDeposit;
        rdpuSavingsPerPeriod = Math.max(0, routineDeposit - rdpuRoutineDeposit);
        const totalPrincipalNeeded = rdpuRoutineDeposit * periods;
        rdpuEstimatedYield = Math.max(0, Math.round(targetAmount - currentValue - totalPrincipalNeeded));
      }
    }

    const progressRatio = targetAmount > 0 ? Math.min(1, currentValue / targetAmount) : (currentValue > 0 ? 1 : 0);
    const progressPct = targetAmount > 0 ? Math.min(100, (currentValue / targetAmount) * 100) : (currentValue > 0 ? 100 : 0);
    const targetMonthLabel = `${MONTH_SHORT_NAMES[targetMonth - 1] || ''} ${targetYear}`;
    const remainingTimeLabel = remainingAmount <= 0 && targetAmount > 0
      ? 'Tercapai'
      : formatGoalRemainingTime(monthsRemaining, isPast);

    return {
      targetAmount,
      currentValue,
      remainingAmount,
      monthsRemaining,
      weeksRemaining,
      effMonths,
      effWeeks,
      isPast,
      monthlyNeeded,
      weeklyNeeded,
      routineDeposit,
      routineUnit,
      rdpuRoutineDeposit,
      rdpuSavingsPerPeriod,
      rdpuEstimatedYield,
      progressRatio,
      progressPct,
      targetMonthLabel,
      remainingTimeLabel
    };
  }

  function computeGoalScheduleStatus(goal, currentValue, nowDate = new Date()) {
    const targetAmount = Math.max(0, Math.round(Number(goal.targetAmount) || 0));
    if (targetAmount > 0 && currentValue >= targetAmount) {
      return { status: 'achieved', label: 'Tercapai', shortfall: 0, expectedNow: targetAmount };
    }
    const created = new Date(goal.createdAt || nowDate.toISOString());
    const validCreated = Number.isFinite(created.getTime()) ? created : nowDate;
    let expectedNow = 0;

    if (goal.scheme === 'weekly') {
      const endTarget = new Date(goal.targetYear, goal.targetMonth, 0, 23, 59, 59);
      const totalDays = Math.max(7, (endTarget.getTime() - validCreated.getTime()) / 86400000);
      const elapsedDays = Math.max(0, Math.min(totalDays, (nowDate.getTime() - validCreated.getTime()) / 86400000));
      const elapsedWeeks = Math.floor(elapsedDays / 7);
      const totalWeeks = Math.max(1, Math.ceil(totalDays / 7));
      expectedNow = elapsedWeeks <= 0
        ? 0
        : Math.min(targetAmount, Math.round(targetAmount * (elapsedWeeks / totalWeeks)));
    } else {
      const startYM = validCreated.getFullYear() * 12 + (validCreated.getMonth() + 1);
      const nowYM = nowDate.getFullYear() * 12 + (nowDate.getMonth() + 1);
      const tgtYM = goal.targetYear * 12 + goal.targetMonth;
      const totalMonths = Math.max(1, tgtYM - startYM);
      const elapsedMonths = Math.max(0, Math.min(totalMonths, nowYM - startYM));
      expectedNow = elapsedMonths <= 0
        ? 0
        : Math.min(targetAmount, Math.round(targetAmount * (elapsedMonths / totalMonths)));
    }

    if (currentValue >= expectedNow) {
      return { status: 'on_track', label: 'Sesuai Jadwal', shortfall: 0, expectedNow };
    }
    const shortfall = Math.max(0, Math.round(expectedNow - currentValue));
    return {
      status: 'behind',
      label: `Tertinggal ${formatRp(shortfall)}`,
      shortfall,
      expectedNow
    };
  }

  function computeFinancialGoalsSummary() {
    const rawGoals = Array.isArray(state.financialGoals) ? state.financialGoals : [];
    const contribMap = buildExclusiveGoalContributionsMap(rawGoals);
    const nowDate = new Date();
    const all = [];
    const active = [];
    const history = [];

    let totalActiveValue = 0;
    let totalActiveTarget = 0;
    let totalActivePrincipal = 0;
    let totalActiveRdpuYieldDelta = 0;
    let totalSpentPrincipal = 0;
    let totalReturnedCashIn = 0;
    let totalReturnedPrincipal = 0;

    rawGoals.forEach((goal) => {
      if (!goal) return;
      const contrib = contribMap.get(goal.id) || { principalTotal: 0, history: [] };
      const principal = contrib.principalTotal;
      const hasYield = isYieldGoalInstrument(goal.instrument);
      const yieldDelta = hasYield ? (Math.round(Number(goal.manualYieldDelta) || 0)) : 0;
      const computedActiveVal = Math.max(0, Math.round(principal + yieldDelta));
      const isActive = goal.status === 'active';
      const displayValue = isActive
        ? computedActiveVal
        : Math.max(0, Math.round(Number(goal.settledAmount) || computedActiveVal));

      const plan = computeGoalPlanMetrics({
        targetAmount: goal.targetAmount,
        currentValue: displayValue,
        targetYear: goal.targetYear,
        targetMonth: goal.targetMonth,
        instrument: goal.instrument,
        scheme: goal.scheme,
        expectedReturnPct: goal.expectedReturnPct,
        nowDate
      });
      const schedule = computeGoalScheduleStatus(goal, displayValue, nowDate);

      const enriched = {
        ...goal,
        principal,
        yieldDelta,
        currentValue: displayValue,
        history: contrib.history,
        plan,
        schedule
      };
      all.push(enriched);

      if (isActive) {
        active.push(enriched);
        totalActiveValue += displayValue;
        totalActiveTarget += goal.targetAmount;
        totalActivePrincipal += principal;
        totalActiveRdpuYieldDelta += (displayValue - principal);
      } else {
        history.push(enriched);
        if (goal.settledMode === 'return_cash' || goal.status === 'returned') {
          const retAmt = Math.max(0, Math.round(Number(goal.settledAmount) || computedActiveVal));
          totalReturnedCashIn += retAmt;
          totalReturnedPrincipal += principal;
        } else {
          // Gunakan Dana (Selesai) -> keluar dari Total Aset
          totalSpentPrincipal += principal;
        }
      }
    });

    active.sort((a, b) => (a.targetYear * 100 + a.targetMonth) - (b.targetYear * 100 + b.targetMonth));
    history.sort((a, b) => String(b.settledAt || '').localeCompare(String(a.settledAt || '')));

    return {
      all,
      active,
      history,
      totalActiveValue,
      totalActiveTarget,
      totalActivePrincipal,
      totalActiveRdpuYieldDelta,
      totalSpentPrincipal,
      totalReturnedCashIn,
      totalReturnedPrincipal
    };
  }

  function depositToGoalInCurrentMonth(goalId, amount, note = '') {
    const goal = (state.financialGoals || []).find((g) => g.id === goalId && g.status === 'active');
    if (!goal) return { ok: false, error: 'Target tidak ditemukan atau sudah selesai' };
    const cleanAmt = Math.round(Number(amount) || 0);
    if (!Number.isFinite(cleanAmt) || cleanAmt <= 0) {
      return { ok: false, error: 'Nominal setoran harus lebih dari Rp 0' };
    }
    const summary = computePortfolioSummary();
    const realSisaKas = Math.round(Number(summary.totalCashWithInitial) || 0);
    if (cleanAmt > realSisaKas) {
      return { ok: false, error: `Melebihi Sisa Kas tersedia (${formatRp(Math.max(0, realSisaKas))})` };
    }

    let targetMonth = findCurrentCalendarMonth();
    if (!targetMonth) {
      state.months = createSeedData();
      targetMonth = state.months[0];
    }
    if (!Array.isArray(targetMonth.allocations)) targetMonth.allocations = [];

    pushUndoSnapshot(`Setor Target ${goal.name}`);
    const existing = targetMonth.allocations.find((alloc) => matchAllocationToGoal(alloc, goal));
    const trimmedNote = String(note || '').trim();
    if (existing) {
      existing.amount = Math.round(Number(existing.amount) || 0) + cleanAmt;
      existing.name = goal.name;
      existing.goalId = goal.id;
      existing.type = 'goal';
      if (trimmedNote) {
        existing.note = existing.note ? `${existing.note}; ${trimmedNote}` : trimmedNote;
      }
    } else {
      targetMonth.allocations.push({
        id: uid(),
        name: goal.name,
        amount: cleanAmt,
        type: 'goal',
        goalId: goal.id,
        note: trimmedNote
      });
    }
    if (isYieldGoalInstrument(goal.instrument) && goal.manualCurrentValue !== null) {
      goal.manualCurrentValue = Math.max(0, Math.round(Number(goal.manualCurrentValue) || 0) + cleanAmt);
    }
    saveState();
    renderAll();
    return { ok: true, monthLabel: targetMonth.label, amount: cleanAmt };
  }

  function computeMonthAvailableFunds(month) {
    const met = computeMonthMetrics(month);
    const rawMonthIncome = Math.round(met.totalIncome || 0);
    const monthIncome = Math.max(0, rawMonthIncome);
    const monthDailyExpenses = Math.round(met.totalDailyExpenses || 0);
    const initialCash = Math.round(Number(state.initialAssets && state.initialAssets.cash) || 0);

    const targetMY = resolveMonthYear(month);
    const targetYM = targetMY.year * 100 + targetMY.month;
    const targetIdx = state.months.findIndex((m) => m.id === month.id);

    let prevMonthsNetCash = 0;
    let hasLaterMonths = false;
    state.months.forEach((m, idx) => {
      if (!m || m.id === month.id) return;
      const my = resolveMonthYear(m);
      const ym = my.year * 100 + my.month;
      if (ym < targetYM || (ym === targetYM && targetIdx >= 0 && idx < targetIdx)) {
        prevMonthsNetCash += Math.round(computeMonthMetrics(m).netCash || 0);
      } else {
        hasLaterMonths = true;
      }
    });

    let journalCashIn = 0;
    if (window.AssetJournalStore && typeof window.AssetJournalStore.computeAssetPortfolio === 'function') {
      const journalAssets = ['BTC', 'Saham ID', 'US ETF', 'US Stock', 'RDPU', 'Bonds', 'USD Cash', 'Gold'];
      journalAssets.forEach((assetName) => {
        const aData = window.AssetJournalStore.computeAssetPortfolio(assetName, state.fx.rate, {
          allocatedIdr: getAssetTotalAllocation(assetName)
        });
        if (aData && Array.isArray(aData.transactions) && aData.transactions.length > 0) {
          journalCashIn += Math.round((Number(aData.withdrawnToCashIdr) || 0) + (Number(aData.withdrawToCashIdr) || 0));
        }
      });
    }

    const goalsSum = computeFinancialGoalsSummary();
    const goalReturnedCashIn = Math.round(goalsSum.totalReturnedCashIn || 0);

    const accumulatedPriorCash = initialCash + prevMonthsNetCash + journalCashIn + goalReturnedCashIn;
    const availablePriorCash = Math.max(0, accumulatedPriorCash);
    const totalAvailableFunds = monthIncome + availablePriorCash;
    const isLocked = rawMonthIncome <= 0 && accumulatedPriorCash <= 0;

    return {
      rawMonthIncome,
      monthIncome,
      monthDailyExpenses,
      initialCash,
      prevMonthsNetCash,
      hasLaterMonths,
      journalCashIn,
      goalReturnedCashIn,
      accumulatedPriorCash,
      availablePriorCash,
      totalAvailableFunds,
      isLocked
    };
  }

  function getAssetTotalAllocation(assetName) {
    const target = canonicalInstrumentKey(assetName).toLowerCase();
    let total = 0;
    const initAssetsList = Array.isArray(state.initialAssets && state.initialAssets.assets)
      ? state.initialAssets.assets
      : [];
    initAssetsList.forEach((item) => {
      if (!item) return;
      if (!isInvestmentType(item.type) && !isUsdCashName(item.name)) return;
      if (canonicalInstrumentKey(item.name).toLowerCase() === target) {
        total += Number(item.amount) || 0;
      }
    });
    (Array.isArray(state.months) ? state.months : []).forEach((m) => {
      (Array.isArray(m.allocations) ? m.allocations : []).forEach((item) => {
        if (!item) return;
        if (!isInvestmentType(item.type) && !isUsdCashName(item.name)) return;
        if (canonicalInstrumentKey(item.name).toLowerCase() === target) {
          total += Number(item.amount) || 0;
        }
      });
    });
    return Math.round(total);
  }

  function getAssetAllocationHistory(assetName) {
    const target = canonicalInstrumentKey(assetName).toLowerCase();
    const history = [];
    const initAssetsList = Array.isArray(state.initialAssets && state.initialAssets.assets)
      ? state.initialAssets.assets
      : [];
    initAssetsList.forEach((item, idx) => {
      if (!item) return;
      if (!isInvestmentType(item.type) && !isUsdCashName(item.name)) return;
      if (canonicalInstrumentKey(item.name).toLowerCase() !== target) return;
      const amt = Math.round(Number(item.amount) || 0);
      if (amt <= 0) return;
      const noteText = typeof item.note === 'string' ? item.note.trim() : '';
      history.push({
        id: `init_${item.id || idx}`,
        source: 'initial',
        label: 'Saldo Awal',
        subLabel: noteText ? `Aset Awal · ${noteText}` : 'Otomatis dari Aset Awal',
        dateIso: '0000-00-00',
        dateText: 'Aset Awal',
        amount: amt
      });
    });

    (Array.isArray(state.months) ? state.months : []).forEach((m) => {
      (Array.isArray(m.allocations) ? m.allocations : []).forEach((item, idx) => {
        if (!item) return;
        if (!isInvestmentType(item.type) && !isUsdCashName(item.name)) return;
        if (canonicalInstrumentKey(item.name).toLowerCase() !== target) return;
        const amt = Math.round(Number(item.amount) || 0);
        if (amt <= 0) return;
        const yyyy = String(m.year || 0).padStart(4, '0');
        const mm = String(m.month || 1).padStart(2, '0');
        const periodLabel = m.label || `${mm}/${yyyy}`;
        const noteText = typeof item.note === 'string' ? item.note.trim() : '';
        history.push({
          id: `alloc_${m.id}_${item.id || idx}`,
          source: 'allocation',
          label: `Alokasi ${periodLabel}`,
          subLabel: noteText ? `Cashflow/Alokasi · ${noteText}` : 'Otomatis dari Cashflow/Alokasi',
          dateIso: `${yyyy}-${mm}-01`,
          dateText: periodLabel,
          amount: amt
        });
      });
    });

    return history;
  }

  /**
   * Single Source of Truth untuk perhitungan Total PnL (nominal & persentase) di halaman Home:
   * - Total Equity = Total Aset saat ini (portofolio investasi + RDN + Dana Darurat + Sisa Kas)
   * - Akumulasi Modal = Total Modal seluruh aset (modal investasi + RDN + Dana Darurat + Sisa Kas)
   * - Total PnL (Rp) = explicitPnlIdr (penjumlahan PnL murni seluruh instrumen investasi:
   *   Unrealized P/L + Realized P/L + Dividen/Yield) jika diberikan; fallback (Total Equity - Akumulasi Modal)
   * - Persentase Total PnL (%) = (Total PnL / pctBase) * 100 (0,00% jika pctBase = 0)
   *   Di kartu Home, pctBase adalah Total Modal Investasi saja (mengeluarkan Sisa Kas & Dana Darurat).
   */
  function computeTotalAssetPnl(equityVal, modalVal, pctBaseModalVal, explicitPnlIdr) {
    const totalEquity = Math.round(Number(equityVal) || 0);
    const totalModal = Math.max(0, Math.round(Number(modalVal) || 0));
    const hasExplicitPnl = typeof explicitPnlIdr === 'number' && Number.isFinite(explicitPnlIdr);
    const pnlIdr = hasExplicitPnl ? Math.round(explicitPnlIdr) : (totalEquity - totalModal);
    const hasCustomBase = pctBaseModalVal !== undefined && pctBaseModalVal !== null;
    const pctBase = hasCustomBase
      ? Math.max(0, Math.round(Number(pctBaseModalVal) || 0))
      : totalModal;
    const pnlRatio = pctBase > 0 ? (pnlIdr / pctBase) : 0;
    const pnlPct = pctBase > 0 ? (pnlIdr / pctBase) * 100 : 0;
    const isProfit = pnlIdr >= 0;
    const sign = isProfit ? '+' : '-';
    const arrow = isProfit ? '▲' : '▼';
    const nominalText = `${sign}Rp ${Math.abs(pnlIdr).toLocaleString('id-ID')}`;
    const pctText = pctBase > 0 && Number.isFinite(pnlPct)
      ? `${sign}${Math.abs(pnlPct).toLocaleString('id-ID', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })}%`
      : '0,00%';
    return {
      totalEquity,
      totalModal,
      pctBase,
      pnlIdr,
      pnlRatio,
      pnlPct,
      isProfit,
      sign,
      arrow,
      nominalText,
      pctText
    };
  }

  function computePortfolioSummary() {
    const byInstrument = new Map();
    const monthlySeries = [];

    const initAssetsList = Array.isArray(state.initialAssets && state.initialAssets.assets)
      ? state.initialAssets.assets
      : [];
    const initialCash = Number(state.initialAssets && state.initialAssets.cash) || 0;
    let initialInvestedTotal = 0;
    let initialPortfolioInvestedTotal = 0;

    initAssetsList.forEach((item) => {
      if (!item) return;
      const amt = Number(item.amount) || 0;
      if (isGoalType(item.type)) return;
      if (!isInvestmentType(item.type) && !isUsdCashName(item.name)) return;
      initialInvestedTotal += amt;
      const key = canonicalInstrumentKey(item.name);
      const isUsd = isUsdCashName(key);
      if (isPortfolioInvestmentAsset({ name: key, type: item.type, isUsdCash: isUsd })) {
        initialPortfolioInvestedTotal += amt;
      }
      const prev = byInstrument.get(key) || {
        name: key,
        type: isUsd ? 'emergency' : item.type,
        amount: 0,
        color: getCategoryColor({ ...item, name: key }),
        isUsdCash: isUsd
      };
      prev.amount += amt;
      byInstrument.set(key, prev);
    });

    const initialTotalWealth = initialInvestedTotal + initialCash;
    let cumulative = initialTotalWealth;
    let cumulativePortfolioInvestModal = initialPortfolioInvestedTotal;
    let cumulativeGoals = 0;
    let monthlyAccumulated = 0;
    let totalInvestedAll = 0;
    let totalNetCashAll = 0;
    let totalIncomeAll = 0;
    let totalExpenseAll = 0;

    state.months.forEach((m) => {
      const met = computeMonthMetrics(m);
      const monthlySaved = met.totalInvested + met.netCash;
      totalInvestedAll += met.totalInvested;
      totalNetCashAll += met.netCash;
      monthlyAccumulated += monthlySaved;
      cumulative += monthlySaved;
      totalIncomeAll += met.totalIncome;
      totalExpenseAll += met.totalExpenses;

      let monthPortfolioInvested = 0;
      let monthGoalsDeposit = 0;
      m.allocations.forEach((item) => {
        if (isGoalType(item.type)) {
          monthGoalsDeposit += Number(item.amount) || 0;
          return;
        }
        if (!isInvestmentType(item.type) && !isUsdCashName(item.name)) return;
        const key = canonicalInstrumentKey(item.name);
        const amt = Number(item.amount) || 0;
        const isUsd = isUsdCashName(key);
        if (isPortfolioInvestmentAsset({ name: key, type: item.type, isUsdCash: isUsd })) {
          monthPortfolioInvested += amt;
        }
        const prev = byInstrument.get(key) || {
          name: key,
          type: isUsd ? 'emergency' : item.type,
          amount: 0,
          color: getCategoryColor({ ...item, name: key }),
          isUsdCash: isUsd
        };
        prev.amount += amt;
        byInstrument.set(key, prev);
      });
      cumulativePortfolioInvestModal += monthPortfolioInvested;
      cumulativeGoals += monthGoalsDeposit;

      const rmy = resolveMonthYear(m);
      const shortMon = MONTH_SHORT_NAMES[rmy.month - 1] || m.label.split(' ')[0].slice(0, 3);
      monthlySeries.push({
        id: m.id,
        label: m.label,
        month: rmy.month,
        year: rmy.year,
        shortLabel: `${shortMon} ${rmy.year}`,
        deposit: monthlySaved,
        investedOnly: met.totalInvested,
        portfolioDeposit: Math.max(0, Math.round(monthPortfolioInvested)),
        activeAllocCount: met.activeAllocCount,
        netCash: met.netCash,
        cumulative,
        cumulativePortfolioInvestModal,
        cumulativeGoals,
        income: met.totalIncome,
        expenses: met.totalExpenses,
        investRate: met.investRate,
        saveRate: met.totalIncome > 0 ? monthlySaved / met.totalIncome : 0
      });
    });

    let pureModalTotal = cumulative;
    let totalCashWithInitial = totalNetCashAll + initialCash;
    let totalWithdrawToEmergency = 0;
    let totalWithdrawToExternal = 0;

    let portfolioRealizedPlIdr = 0;
    let portfolioDividendIdr = 0;
    const portfolioIncomeBreakdown = [];

    const syncJournalAsset = (assetName, trackLivePrice = true) => {
      if (!window.AssetJournalStore) return;
      let entry = byInstrument.get(assetName);
      const aData = window.AssetJournalStore.computeAssetPortfolio(assetName, state.fx.rate, {
        allocatedIdr: entry ? entry.amount : 0
      });
      if (aData.transactions.length > 0) {
        const isUsd = isUsdCashName(assetName);
        const isInvestPortfolio = isPortfolioInvestmentAsset({
          name: assetName,
          type: isUsd ? 'emergency' : 'investment',
          isUsdCash: isUsd
        });
        if (isInvestPortfolio) {
          const realPl = Math.round(Number(aData.realizedPlIdr) || 0);
          const divIdr = Math.round(Number(aData.dividendIdr) || 0);
          portfolioRealizedPlIdr += realPl;
          portfolioDividendIdr += divIdr;
          if (realPl !== 0 || divIdr !== 0) {
            portfolioIncomeBreakdown.push({
              name: assetName,
              color: entry ? entry.color : getCategoryColor({ name: assetName, type: 'investment' }),
              realizedPlIdr: realPl,
              dividendIdr: divIdr,
              totalIdr: realPl + divIdr
            });
          }
        }
        if (!entry) {
          const fallbackType = isUsd ? 'emergency' : 'investment';
          entry = {
            name: assetName,
            type: fallbackType,
            amount: 0,
            color: getCategoryColor({ name: assetName, type: fallbackType }),
            isUsdCash: isUsd
          };
          byInstrument.set(assetName, entry);
        }
        const allocated = entry.amount;
        const displayValue = Math.max(0, Math.round(Number(aData.totalCombinedValueIdr) || 0));
        const delta = displayValue - allocated;
        const allocBase = (aData.totalModalIdr || 0) + (aData.availableBalanceIdr || 0);
        const allocPlPct = allocBase > 0 ? (aData.unrealizedPlIdr || 0) / allocBase : 0;
        const cashOutIdr = (aData.withdrawnToCashIdr || 0) + (aData.withdrawToCashIdr || 0);
        const emOutIdr = aData.withdrawToEmergencyIdr || 0;
        const extOutIdr = aData.withdrawToExternalIdr || 0;

        entry.amount = displayValue;
        entry.netModalIdr = Math.max(
          Math.round(Number(aData.totalModalIdr) || 0),
          Math.max(0, Math.round(allocated - cashOutIdr - emOutIdr - extOutIdr))
        );
        entry.btcLiveMeta = {
          hasActivePosition: aData.holdings.length > 0,
          unrealizedPlPct: allocPlPct,
          unrealizedPlIdr: aData.unrealizedPlIdr,
          realizedPlIdr: Math.round(Number(aData.realizedPlIdr) || 0),
          dividendIdr: Math.round(Number(aData.dividendIdr) || 0),
          totalModalIdr: aData.totalModalIdr || 0,
          totalEquityIdr: aData.totalEquityIdr || 0,
          livePriceUsed: trackLivePrice ? aData.livePriceUsed : false
        };
        if (cashOutIdr > 0) {
          totalCashWithInitial += cashOutIdr;
        }
        if (emOutIdr > 0) {
          totalWithdrawToEmergency += emOutIdr;
        }
        if (extOutIdr > 0) {
          totalWithdrawToExternal += extOutIdr;
          pureModalTotal -= extOutIdr;
        }
        cumulative += (delta + cashOutIdr);
      }
    };

    // Sync all 8 supported investment instruments (realtime valuation, RDN flow, & Withdraw destinations)
    syncJournalAsset('BTC', true);
    syncJournalAsset('Saham ID', true);
    syncJournalAsset('US ETF', true);
    syncJournalAsset('US Stock', true);
    syncJournalAsset('RDPU', false);
    syncJournalAsset('Bonds', false);
    syncJournalAsset('USD Cash', true);
    syncJournalAsset('Gold', true);

    // Sync Dana Darurat (Kas Siaga): Saldo = max(0, (Alokasi Masuk + Transfer Withdraw) - Total Digunakan)
    // Tetap masuk dalam Total Aset di Home, tetapi dikecualikan dari Total PnL & totalLiveDelta
    let totalEmergencyUsed = 0;
    if (window.AssetJournalStore) {
      const existingEm = byInstrument.get('Dana Darurat');
      const emData = window.AssetJournalStore.computeAssetPortfolio('Dana Darurat', state.fx.rate, {
        allocatedIdr: existingEm ? existingEm.amount : 0
      });
      const usedIdr = emData.totalUsedIdr || 0;
      const incomingWithdrawIdr = emData.incomingWithdrawTotalIdr || 0;
      let emergencyEntry = existingEm;
      if (!emergencyEntry && (totalWithdrawToEmergency > 0 || incomingWithdrawIdr > 0 || usedIdr > 0)) {
        emergencyEntry = {
          name: 'Dana Darurat',
          type: 'emergency',
          amount: 0,
          color: getCategoryColor({ name: 'Dana Darurat', type: 'emergency' }),
          isUsdCash: false
        };
        byInstrument.set('Dana Darurat', emergencyEntry);
      }
      if (emergencyEntry) {
        if (emData.allocatedIdr > 0 || usedIdr > 0 || incomingWithdrawIdr > 0) {
          emergencyEntry.hasEmergencyHistory = true;
        }
        if (usedIdr > 0 || incomingWithdrawIdr > 0) {
          const nextBal = Math.max(0, Math.round(emData.currentBalanceIdr));
          const delta = nextBal - emergencyEntry.amount;
          emergencyEntry.amount = nextBal;
          cumulative += delta;
          if (usedIdr > 0) {
            const effectiveUsed = Math.min(usedIdr, Math.max(0, Math.round(emData.allocatedIdr || 0)));
            totalEmergencyUsed = effectiveUsed;
            pureModalTotal -= effectiveUsed;
          }
        } else if (emergencyEntry.amount < 0) {
          emergencyEntry.amount = 0;
        }
      }
    }

    // Sync Target Keuangan (Financial Goals / Sinking Fund):
    // - Berdiri sendiri di seksi Target Keuangan (terpisah dari Portofolio Investasi & Total PnL)
    // - Total Aset = Portofolio Investasi + Dana Darurat + Sisa Kas + Total Saldo Target Aktif
    const goalsSummary = computeFinancialGoalsSummary();
    if (goalsSummary.totalActiveRdpuYieldDelta !== 0) {
      cumulative += goalsSummary.totalActiveRdpuYieldDelta;
      pureModalTotal += goalsSummary.totalActiveRdpuYieldDelta;
    }
    if (goalsSummary.totalSpentPrincipal > 0) {
      cumulative -= goalsSummary.totalSpentPrincipal;
      pureModalTotal -= goalsSummary.totalSpentPrincipal;
    }
    if (goalsSummary.totalReturnedCashIn > 0) {
      totalCashWithInitial += goalsSummary.totalReturnedCashIn;
      const returnedDelta = goalsSummary.totalReturnedCashIn - goalsSummary.totalReturnedPrincipal;
      if (returnedDelta !== 0) {
        cumulative += returnedDelta;
        pureModalTotal += returnedDelta;
      }
    }

    // Total Modal Investasi, Nilai Portofolio Investasi, & Unrealized PnL murni (mengeluarkan Sisa Kas, Dana Darurat, & Target Keuangan)
    let totalInvestmentModalIdr = 0;
    let totalInvestmentValueIdr = 0;
    let totalPortfolioUnrealizedPlIdr = 0;
    byInstrument.forEach((inst) => {
      if (!isPortfolioInvestmentAsset(inst)) return;
      const modalPart = typeof inst.netModalIdr === 'number'
        ? inst.netModalIdr
        : Math.max(0, Math.round(Number(inst.amount) || 0));
      totalInvestmentModalIdr += modalPart;
      totalInvestmentValueIdr += Math.max(0, Math.round(Number(inst.amount) || 0));
      if (inst.btcLiveMeta) {
        totalPortfolioUnrealizedPlIdr += Math.round(Number(inst.btcLiveMeta.unrealizedPlIdr) || 0);
      }
    });

    const instruments = Array.from(byInstrument.values())
      .filter((inst) => inst.amount > 0 || (inst.btcLiveMeta && inst.btcLiveMeta.hasActivePosition) || inst.hasEmergencyHistory);

    if (state.months.length > 0 || initialCash !== 0) {
      instruments.push({
        name: 'Sisa Kas',
        type: 'cash',
        amount: totalCashWithInitial,
        color: totalCashWithInitial < 0 ? '#EF4444' : '#10B981',
        isCash: true,
        isDeficit: totalCashWithInitial < 0
      });
    }

    // Group investment assets + USD Cash at top (A-Z), Dana Darurat & other items next (A-Z), and Sisa Kas last
    instruments.sort((a, b) => {
      const getGroup = (inst) => {
        if (inst && (inst.isCash || inst.type === 'cash')) return 2;
        if (inst && (isPortfolioInvestmentAsset(inst) || inst.isUsdCash || isUsdCashName(inst.name))) return 0;
        return 1;
      };
      const groupA = getGroup(a);
      const groupB = getGroup(b);
      if (groupA !== groupB) return groupA - groupB;
      return String(a.name || '').localeCompare(String(b.name || ''), 'id', { sensitivity: 'base' });
    });

    // Unified Dana Darurat summary (IDR + USD Cash + Pos Lainnya berkategori Dana Darurat)
    const idrEmergencyInst = byInstrument.get('Dana Darurat') || null;
    const usdEmergencyInst = byInstrument.get('USD Cash') || null;
    const otherEmergencyInsts = instruments.filter((inst) => (
      isEmergencyCategoryInstrument(inst) &&
      inst !== idrEmergencyInst &&
      inst !== usdEmergencyInst &&
      !isEmergencyIdrName(inst.name) &&
      !isUsdCashName(inst.name)
    ));
    const emIdrAmount = Math.max(0, Math.round(Number(idrEmergencyInst && idrEmergencyInst.amount) || 0));
    const emUsdAmountIdr = Math.max(0, Math.round(Number(usdEmergencyInst && usdEmergencyInst.amount) || 0));
    const emOthersAmountIdr = otherEmergencyInsts.reduce((s, it) => s + Math.max(0, Math.round(Number(it.amount) || 0)), 0);
    const emTotalIdr = emIdrAmount + emUsdAmountIdr + emOthersAmountIdr;
    const emHasIdr = Boolean(idrEmergencyInst && (emIdrAmount > 0 || idrEmergencyInst.hasEmergencyHistory));
    const emHasUsd = Boolean(usdEmergencyInst && (emUsdAmountIdr > 0 || (usdEmergencyInst.btcLiveMeta && usdEmergencyInst.btcLiveMeta.hasActivePosition)));
    const emHasOthers = otherEmergencyInsts.length > 0;
    const emHasAny = emHasIdr || emHasUsd || emHasOthers;
    const emSubParts = [];
    if (emIdrAmount > 0 || (emHasIdr && !emHasUsd && !emHasOthers)) emSubParts.push('IDR');
    if (emUsdAmountIdr > 0 || (emHasUsd && !emHasIdr && !emHasOthers)) emSubParts.push('USD');
    if (emHasOthers) emSubParts.push('Lainnya');
    if (!emSubParts.length && emHasAny) emSubParts.push('IDR');
    const emergencySummary = {
      totalIdr: emTotalIdr,
      idrAmount: emIdrAmount,
      usdAmountIdr: emUsdAmountIdr,
      othersAmountIdr: emOthersAmountIdr,
      otherItems: otherEmergencyInsts.map((it) => ({
        name: it.name,
        amount: Math.max(0, Math.round(Number(it.amount) || 0)),
        color: it.color || getCategoryColor({ name: it.name, type: 'emergency' })
      })),
      hasIdr: emHasIdr,
      hasUsd: emHasUsd,
      hasOthers: emHasOthers,
      hasAny: emHasAny,
      subLabel: emSubParts.join(' + '),
      color: getCategoryColor({ name: 'Dana Darurat', type: 'emergency' })
    };

    // Nominal Total PnL murni dari instrumen investasi (Unrealized P/L + Realized P/L + Dividen/Yield):
    // 100% sinkron dengan (Statistik -> Performa Aset) + (Total Realized P/L & Dividen/Yield).
    // Perubahan Saldo Kas / Rekening Awal, Sisa Kas, atau Dana Darurat IDR tidak pernah terhitung sebagai PnL.
    const pureInvestmentPnlIdr = Math.round(
      totalPortfolioUnrealizedPlIdr +
      Math.round(portfolioRealizedPlIdr) +
      Math.round(portfolioDividendIdr)
    );

    // Single Source of Truth untuk Total Aset (Kekayaan Bersih):
    // Total Aset = Portofolio Investasi + (opsional: Dana Darurat + Sisa Kas) + Target Keuangan Aktif
    const includeCashEmergency = state.includeCashEmergencyInTotalAssets !== false;
    const liveNetWorthInvest = Math.round(totalInvestmentValueIdr);
    const liveNetWorthCashEmergency = Math.round(emTotalIdr + Math.round(totalCashWithInitial));
    const liveNetWorthGoals = Math.max(0, Math.round(Number(goalsSummary && goalsSummary.totalActiveValue) || 0));
    const totalEquityFull = Math.round(
      liveNetWorthInvest + liveNetWorthCashEmergency + liveNetWorthGoals
    );
    const totalEquityCurrent = Math.round(
      liveNetWorthInvest + (includeCashEmergency ? liveNetWorthCashEmergency : 0) + liveNetWorthGoals
    );
    const totalModalFull = Math.max(
      0,
      Math.round(totalInvestmentModalIdr + liveNetWorthCashEmergency + liveNetWorthGoals)
    );
    const totalModalCurrent = Math.max(
      0,
      Math.round(totalInvestmentModalIdr + (includeCashEmergency ? liveNetWorthCashEmergency : 0) + liveNetWorthGoals)
    );
    const totalAssetPnl = computeTotalAssetPnl(
      totalEquityCurrent,
      totalModalCurrent,
      totalInvestmentModalIdr,
      pureInvestmentPnlIdr
    );

    // Enrich monthlySeries with Total Equity (live for current month, frozen snapshot or Modal fallback for past months)
    const totalLiveDelta = pureInvestmentPnlIdr;
    const externalWithdrawEntries = (window.AssetJournalStore && window.AssetJournalStore.getWithdrawExternalEntries)
      ? window.AssetJournalStore.getWithdrawExternalEntries()
      : [];
    const nowDate = new Date();
    const curYM = nowDate.getFullYear() * 100 + (nowDate.getMonth() + 1);
    const calIdx = monthlySeries.findIndex((s) => (s.year * 100 + s.month) === curYM);
    const lastSeriesItem = monthlySeries.length ? monthlySeries[monthlySeries.length - 1] : null;
    const lastYM = lastSeriesItem ? (lastSeriesItem.year * 100 + lastSeriesItem.month) : 0;
    const liveIdx = calIdx >= 0
      ? calIdx
      : (lastSeriesItem && lastYM >= curYM ? monthlySeries.length - 1 : -1);

    monthlySeries.forEach((s, idx) => {
      const monthKey = `${s.year}-${String(s.month).padStart(2, '0')}`;
      const itemYM = s.year * 100 + s.month;
      let extWithdrawDeduction = 0;
      if (externalWithdrawEntries.length > 0) {
        if (idx === liveIdx) {
          extWithdrawDeduction = totalWithdrawToExternal;
        } else {
          extWithdrawDeduction = externalWithdrawEntries.reduce((sum, w) => {
            const m = /^(\d{4})-(\d{2})/.exec(String(w.txDate || ''));
            if (!m) return sum;
            const wYM = parseInt(m[1], 10) * 100 + parseInt(m[2], 10);
            return wYM <= itemYM ? sum + (Number(w.amountIdr) || 0) : sum;
          }, 0);
        }
      }
      let modal = Math.max(0, Math.round((Number(s.cumulative) || 0) - extWithdrawDeduction - (idx === liveIdx ? totalEmergencyUsed : 0)));
      let equity = modal;
      let investModalBase = Math.max(0, Math.round((Number(s.cumulativePortfolioInvestModal) || 0) - extWithdrawDeduction));
      let explicitPtPnl;
      if (idx === liveIdx) {
        if (idx === monthlySeries.length - 1) {
          modal = totalModalFull;
          equity = totalEquityFull;
        } else {
          equity = Math.round(modal + totalLiveDelta);
        }
        investModalBase = totalInvestmentModalIdr;
        explicitPtPnl = pureInvestmentPnlIdr;
        recordEquitySnapshot(monthKey, equity);
      } else if (itemYM < curYM || (liveIdx >= 0 && idx < liveIdx)) {
        const snap = state.equitySnapshots && state.equitySnapshots[monthKey];
        if (typeof snap === 'number' && isFinite(snap)) {
          equity = Math.round(snap);
        }
      }
      const ptPnl = computeTotalAssetPnl(equity, modal, investModalBase, explicitPtPnl);
      s.monthKey = monthKey;
      s.modal = ptPnl.totalModal;
      s.equity = ptPnl.totalEquity;
      s.investModalBase = ptPnl.pctBase;
      s.pnl = ptPnl.pnlIdr;
      s.pnlPct = ptPnl.pnlRatio;
      s.pnlPctVal = ptPnl.pnlPct;
      s.pnlInfo = ptPnl;
      s.isCurrentMonth = (idx === liveIdx);

      // Murni Portofolio Investasi (keluarkan Sisa Kas, Dana Darurat, & Target Keuangan) untuk grafik Statistik
      const portfolioExtWithdrawDeduction = externalWithdrawEntries.reduce((sum, w) => {
        if (!isPortfolioInvestmentAsset({ name: w.assetName, type: 'investment', isUsdCash: isUsdCashName(w.assetName) })) {
          return sum;
        }
        const m = /^(\d{4})-(\d{2})/.exec(String(w.txDate || ''));
        if (!m) return sum;
        const wYM = parseInt(m[1], 10) * 100 + parseInt(m[2], 10);
        return wYM <= itemYM ? sum + (Number(w.amountIdr) || 0) : sum;
      }, 0);
      let portfolioModal = Math.max(0, Math.round((Number(s.cumulativePortfolioInvestModal) || 0) - portfolioExtWithdrawDeduction));
      let portfolioEquity = portfolioModal;
      let explicitPortPnl;
      if (idx === liveIdx) {
        if (idx === monthlySeries.length - 1) {
          portfolioModal = totalInvestmentModalIdr;
          portfolioEquity = liveNetWorthInvest;
          explicitPortPnl = pureInvestmentPnlIdr;
        } else {
          portfolioEquity = Math.round(portfolioModal + pureInvestmentPnlIdr);
        }
        recordPortfolioEquitySnapshot(monthKey, portfolioEquity);
      } else if (itemYM < curYM || (liveIdx >= 0 && idx < liveIdx)) {
        const pSnap = state.portfolioEquitySnapshots && state.portfolioEquitySnapshots[monthKey];
        if (typeof pSnap === 'number' && isFinite(pSnap)) {
          portfolioEquity = Math.round(pSnap);
        }
      }
      const portfolioPnlInfo = computeTotalAssetPnl(portfolioEquity, portfolioModal, portfolioModal, explicitPortPnl);
      s.portfolioModal = portfolioPnlInfo.totalModal;
      s.portfolioEquity = portfolioPnlInfo.totalEquity;
      s.portfolioPnl = portfolioPnlInfo.pnlIdr;
      s.portfolioPnlPct = portfolioPnlInfo.pnlRatio;
      s.portfolioPnlPctVal = portfolioPnlInfo.pnlPct;
      s.portfolioPnlInfo = portfolioPnlInfo;
    });

    // Total PnL khusus dari instrumen investasi saja (abaikan tabungan/kas & dana darurat)
    let totalInvestModalIdr = 0;
    let totalInvestEquityIdr = 0;
    byInstrument.forEach((inst) => {
      if (!isPortfolioInvestmentAsset(inst)) return;
      if (inst.btcLiveMeta && typeof inst.btcLiveMeta.totalModalIdr === 'number' && typeof inst.btcLiveMeta.totalEquityIdr === 'number') {
        totalInvestModalIdr += inst.btcLiveMeta.totalModalIdr;
        totalInvestEquityIdr += inst.btcLiveMeta.totalEquityIdr;
      }
    });
    const totalInvestPnlIdr = Math.round(totalInvestEquityIdr - totalInvestModalIdr);
    const totalInvestPnlPct = totalInvestModalIdr > 0 ? (totalInvestPnlIdr / totalInvestModalIdr) : 0;

    // Enrich monthlySeries with Total Aset (Kekayaan Bersih) & 3-komponen rincian untuk grafik Home
    monthlySeries.forEach((s, idx) => {
      if (idx === liveIdx) {
        s.netWorthFull = totalEquityFull;
        s.netWorth = totalEquityCurrent;
        s.netWorthInvest = liveNetWorthInvest;
        s.netWorthCashEmergency = liveNetWorthCashEmergency;
        s.netWorthGoals = liveNetWorthGoals;
      } else {
        const nwFull = Math.round(Number(s.equity != null ? s.equity : s.cumulative) || 0);
        const nwInvest = Math.max(0, Math.round(Number(s.portfolioEquity != null ? s.portfolioEquity : s.cumulativePortfolioInvestModal) || 0));
        const nwGoals = Math.max(0, Math.round(Number(s.cumulativeGoals) || 0));
        const nwCashEm = Math.round(nwFull - nwInvest - nwGoals);
        s.netWorthFull = nwFull;
        s.netWorth = includeCashEmergency ? nwFull : Math.round(nwInvest + nwGoals);
        s.netWorthInvest = nwInvest;
        s.netWorthGoals = nwGoals;
        s.netWorthCashEmergency = nwCashEm;
      }
    });

    const avgInvestRate = totalIncomeAll > 0 ? totalInvestedAll / totalIncomeAll : 0;
    const avgSaveRate = totalIncomeAll > 0 ? monthlyAccumulated / totalIncomeAll : 0;
    return {
      totalPortfolio: totalEquityCurrent,
      totalPortfolioFull: totalEquityFull,
      includeCashEmergencyInTotalAssets: includeCashEmergency,
      totalModalAll: totalModalCurrent,
      totalInvestmentModalIdr,
      totalInvestmentValueIdr,
      totalPortfolioUnrealizedPlIdr,
      pureInvestmentPnlIdr,
      totalAssetPnl,
      totalInvestModalIdr,
      totalInvestEquityIdr,
      totalInvestPnlIdr,
      totalInvestPnlPct,
      initialTotalWealth,
      initialInvestedTotal,
      initialCash,
      monthlyAccumulated,
      totalInvestedAll,
      totalNetCashAll,
      totalCashWithInitial,
      instruments,
      emergencySummary,
      goalsSummary,
      monthlySeries,
      totalIncomeAll,
      totalExpenseAll,
      avgInvestRate,
      avgSaveRate,
      portfolioRealizedPlIdr,
      portfolioDividendIdr,
      portfolioIncomeBreakdown: portfolioIncomeBreakdown.sort((a, b) => b.totalIdr - a.totalIdr)
    };
  }

  function getRdpuEquityIdr(summary) {
    if (window.AssetJournalStore && typeof window.AssetJournalStore.computeAssetPortfolio === 'function') {
      const rdpuData = window.AssetJournalStore.computeAssetPortfolio('RDPU', state.fx.rate);
      if (rdpuData) {
        return Math.max(0, Math.round((Number(rdpuData.availableBalanceIdr) || 0) + (Number(rdpuData.totalEquityIdr) || 0)));
      }
    }
    const insts = summary && Array.isArray(summary.instruments) ? summary.instruments : [];
    const rdpuInst = insts.find((it) => it && String(it.name || '').trim() === 'RDPU');
    return Math.max(0, Math.round(Number(rdpuInst && rdpuInst.amount) || 0));
  }

  function setIncludeRdpuInEmergency(enabled) {
    state.includeRdpuInEmergency = Boolean(enabled);
    try {
      localStorage.setItem(INCLUDE_RDPU_EMERGENCY_STORAGE_KEY, state.includeRdpuInEmergency ? '1' : '0');
    } catch (err) {}
    scheduleCloudSync();
    if (state.activeTab === 'asset-detail' && window.AssetDetailUI) {
      window.AssetDetailUI.render();
    } else if (state.activeTab === 'analytics') {
      renderAnalytics();
    }
  }

  function getEmergencyFundDetailContext(precomputedSummary) {
    const summary = precomputedSummary || computePortfolioSummary();
    const em = summary.emergencySummary || {
      totalIdr: 0,
      idrAmount: 0,
      usdAmountIdr: 0,
      othersAmountIdr: 0,
      otherItems: [],
      hasIdr: false,
      hasUsd: false,
      hasOthers: false,
      hasAny: false,
      subLabel: 'IDR',
      color: getCategoryColor({ name: 'Dana Darurat', type: 'emergency' })
    };
    const includeRdpuInEmergency = Boolean(state.includeRdpuInEmergency);
    const rdpuAmountIdr = getRdpuEquityIdr(summary);
    const effectiveTotalIdr = em.totalIdr + (includeRdpuInEmergency ? rdpuAmountIdr : 0);
    const totalMonths = (summary.monthlySeries || []).length;
    const avgExpense = totalMonths > 0 ? (summary.totalExpenseAll / totalMonths) : 0;
    const targetMonths = Math.max(1, Number(state.analytics.runwayTargetMonths) || 6);
    const hasExpenseData = totalMonths > 0 && avgExpense > 0;
    const runwayMonths = hasExpenseData ? (effectiveTotalIdr / avgExpense) : 0;
    const runwayPct = Math.min(100, Math.max(0, (runwayMonths / targetMonths) * 100));
    const runwayReached = hasExpenseData && runwayMonths >= targetMonths;
    return {
      totalIdr: em.totalIdr,
      effectiveTotalIdr,
      idrAmount: em.idrAmount,
      usdAmountIdr: em.usdAmountIdr,
      othersAmountIdr: em.othersAmountIdr,
      includeRdpuInEmergency,
      rdpuAmountIdr,
      subLabel: em.subLabel,
      otherItems: (em.otherItems || []).map((item) => ({
        ...item,
        history: getAssetAllocationHistory(item.name)
      })),
      runway: {
        targetMonths,
        avgExpense,
        hasExpenseData,
        runwayMonths,
        runwayPct,
        runwayReached
      }
    };
  }

  // ==========================================================================
  // Toast Helper
  // ==========================================================================

  let activeToastTimer = null;

  function dismissToast() {
    if (activeToastTimer) {
      clearTimeout(activeToastTimer);
      activeToastTimer = null;
    }
    const existing = document.getElementById('app-undo-toast');
    if (existing) {
      existing.classList.remove('is-visible');
      setTimeout(() => {
        if (existing.parentNode) existing.parentNode.removeChild(existing);
      }, 220);
    }
  }

  function showToast(message, opts = {}) {
    if (!message) return;
    // Show floating toast for Undo/action toasts and explicit trash feedback
    const hasAction = Boolean(opts && opts.actionLabel && typeof opts.onAction === 'function');
    if (!hasAction && !(opts && opts.force)) return;

    dismissToast();

    const duration = Math.max(1000, Number(opts.duration) || (hasAction ? 3500 : 3000));
    const toastEl = document.createElement('div');
    toastEl.id = 'app-undo-toast';
    toastEl.className = hasAction ? 'app-undo-toast app-undo-toast--action-only' : 'app-undo-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');

    if (hasAction) {
      toastEl.innerHTML = `<button type="button" class="app-undo-toast-btn app-undo-toast-btn--solo" id="app-undo-toast-action">${escapeHtml(opts.actionLabel)}</button>`;
    } else {
      toastEl.innerHTML = `
        <div class="app-undo-toast-body">
          <span class="app-undo-toast-msg">${escapeHtml(String(message))}</span>
        </div>
      `;
    }

    document.body.appendChild(toastEl);
    requestAnimationFrame(() => {
      toastEl.classList.add('is-visible');
    });

    if (hasAction) {
      const actionBtn = toastEl.querySelector('#app-undo-toast-action');
      if (actionBtn) {
        actionBtn.addEventListener('click', () => {
          dismissToast();
          try {
            opts.onAction();
          } catch (err) {
            console.warn('Toast action error:', err);
          }
        });
      }
    }

    activeToastTimer = setTimeout(() => {
      dismissToast();
    }, duration);
  }

  // ==========================================================================
  // SVG Charts
  // ==========================================================================

  // Measure the real available width inside the chart card so SVG viewBox maps
  // 1:1 to CSS pixels (keeps typography, bars & nodes crisp and proportional).
  function getChartWidth(viewId) {
    const view = document.getElementById(viewId);
    let base = view && view.clientWidth ? view.clientWidth : 0;
    if (!base) {
      const activeView = document.querySelector('.view-section.active');
      if (activeView && activeView.clientWidth) {
        base = activeView.clientWidth;
      }
    }
    if (!base) {
      const mainEl = document.querySelector('.main-container');
      if (mainEl && mainEl.clientWidth) {
        const cs = window.getComputedStyle(mainEl);
        const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
        base = mainEl.clientWidth - padX;
      } else {
        base = Math.min(1272, (window.innerWidth || 680) - 28);
      }
    }
    // Subtract .chart-card horizontal padding (18px * 2) + 2px border
    return Math.round(Math.max(272, Math.min(1236, base - 38)));
  }

  // Normalized axis label: Title-Case short ("Des 2026") or full ("Desember 2026")
  function chartAxisLabel(s, full) {
    const mIdx = (Number(s.month) || 0) - 1;
    const yr = s.year || (String(s.label || '').trim().split(/\s+/)[1] || '');
    if (mIdx >= 0 && mIdx < 12) {
      if (full) {
        const rawFull = MONTH_NAMES[mIdx];
        const titleMon = rawFull.charAt(0) + rawFull.slice(1).toLowerCase();
        return `${titleMon} ${yr}`.trim();
      }
      return `${MONTH_SHORT_NAMES[mIdx]} ${yr}`.trim();
    }
    const parts = String(s.label || '').trim().split(/\s+/);
    const raw = parts[0] || '';
    const mon = full
      ? (raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase())
      : (raw.charAt(0).toUpperCase() + raw.slice(1, 3).toLowerCase());
    return `${mon} ${parts[1] || ''}`.trim();
  }

  // Adaptive multi-month interval (1, 2, 3, 4, 6, 12, 24 months) so labels and
  // markers never collide even when the user records 9, 12, 24+ months.
  function computeLabelPlan(n, slotPx, isWide, allowFullName) {
    const minGap = isWide ? 126 : 64;
    let step = 1;
    if (n > 1 && slotPx < minGap) {
      const rawStep = Math.max(2, Math.ceil(minGap / Math.max(1, slotPx)));
      const niceSteps = [2, 3, 4, 6, 12, 24, 36];
      step = niceSteps.find((v) => v >= rawStep) || rawStep;
    }
    const lastRegular = n > 0 ? Math.floor((n - 1) / step) * step : 0;
    const includeLast = (n - 1 > lastRegular) && ((n - 1 - lastRegular) * slotPx >= minGap * 0.85);
    const useFull = Boolean(allowFullName && isWide && n <= 4 && slotPx >= 170);

    return {
      step,
      isShown: (i) => (i % step === 0) || (includeLast && i === n - 1),
      text: (s) => chartAxisLabel(s, useFull)
    };
  }

  function getChartStepForView(viewId, n) {
    if (n <= 1) return 1;
    const W = getChartWidth(viewId);
    const isWide = W >= 680;
    const padL = isWide ? 58 : 50;
    const padR = 24;
    const plotW = Math.max(120, W - padL - padR);
    return computeLabelPlan(n, plotW / n, isWide, false).step;
  }

  function niceScale(maxVal, tickCount) {
    const safeMax = Math.max(1000000, maxVal);
    const rawStep = safeMax / tickCount;
    const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const norm = rawStep / mag;
    const niceSteps = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    const niceNorm = niceSteps.find((v) => v >= norm) || 10;
    const step = niceNorm * mag;
    const ticks = [];
    for (let i = 0; i <= tickCount; i++) ticks.push(step * i);
    return { step, yMax: step * tickCount, ticks };
  }

  // Fritsch-Carlson monotone cubic spline (smooth fintech curve, zero overshoot)
  function buildMonotonePath(pts, yKey = 'yCum') {
    const n = pts.length;
    if (!n) return '';
    if (n === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0][yKey].toFixed(1)}`;
    if (n === 2) {
      return `M ${pts[0].x.toFixed(1)} ${pts[0][yKey].toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1][yKey].toFixed(1)}`;
    }
    const dx = [];
    const dy = [];
    const m = [];
    for (let i = 0; i < n - 1; i++) {
      dx[i] = Math.max(1e-6, pts[i + 1].x - pts[i].x);
      dy[i] = pts[i + 1][yKey] - pts[i][yKey];
      m[i] = dy[i] / dx[i];
    }
    const tangents = new Array(n);
    tangents[0] = m[0];
    tangents[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (m[i - 1] * m[i] <= 0) {
        tangents[i] = 0;
      } else {
        tangents[i] = (m[i - 1] + m[i]) / 2;
      }
    }
    for (let i = 0; i < n - 1; i++) {
      if (Math.abs(m[i]) < 1e-6) {
        tangents[i] = 0;
        tangents[i + 1] = 0;
      } else {
        const a = tangents[i] / m[i];
        const b = tangents[i + 1] / m[i];
        const h = Math.hypot(a, b);
        if (h > 3) {
          const t = 3 / h;
          tangents[i] = t * a * m[i];
          tangents[i + 1] = t * b * m[i];
        }
      }
    }
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0][yKey].toFixed(1)}`;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const seg = dx[i] / 3;
      const cp1x = p0.x + seg;
      const cp1y = p0[yKey] + tangents[i] * seg;
      const cp2x = p1.x - seg;
      const cp2y = p1[yKey] - tangents[i + 1] * seg;
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1[yKey].toFixed(1)}`;
    }
    return d;
  }

  const chartGeomCache = {
    growth: null,
    netWorth: null,
    sim: null,
    analytics: null
  };

  function renderGrowthChartSVG(series, selectedIdx) {
    if (!series.length) {
      chartGeomCache.growth = null;
      return '<div class="empty-state">Belum ada data bulan.</div>';
    }

    const n = series.length;
    const W = getChartWidth('view-analytics');
    const isWide = W >= 680;
    const H = isWide ? 216 : 198;
    const padL = isWide ? 60 : 52;
    const padR = 24;
    const padT = 14;
    const padB = 30;
    const plotW = Math.max(120, W - padL - padR);
    const plotH = H - padT - padB;

    const maxVal = Math.max(1000000, ...series.map((d) => {
      const eq = Number(d.portfolioEquity != null ? d.portfolioEquity : (d.equity != null ? d.equity : d.cumulative)) || 0;
      const mod = Number(d.portfolioModal != null ? d.portfolioModal : (d.modal != null ? d.modal : d.cumulative)) || 0;
      const dep = Math.max(0, Math.round(Number(d.portfolioDeposit != null ? d.portfolioDeposit : d.investedOnly) || 0));
      return Math.max(eq, mod, dep);
    }));
    const { yMax, ticks } = niceScale(maxVal * 1.06, 4);

    const slot = plotW / n;
    const getX = (i) => padL + slot * i + slot / 2;
    const getY = (val) => padT + plotH - (Math.max(0, val) / yMax) * plotH;
    const baseY = padT + plotH;

    const points = series.map((d, i) => {
      const modalRaw = d.portfolioModal != null ? d.portfolioModal : (d.modal != null ? d.modal : d.cumulative);
      const equityRaw = d.portfolioEquity != null ? d.portfolioEquity : (d.equity != null ? d.equity : d.cumulative);
      const pnlInfo = d.portfolioPnlInfo || computeTotalAssetPnl(equityRaw, modalRaw);
      const depVal = Math.max(0, Math.round(Number(d.portfolioDeposit != null ? d.portfolioDeposit : d.investedOnly) || 0));
      return {
        ...d,
        i,
        modal: pnlInfo.totalModal,
        equity: pnlInfo.totalEquity,
        pnl: pnlInfo.pnlIdr,
        pnlPctVal: pnlInfo.pnlPct,
        pnlInfo,
        depositVal: depVal,
        x: getX(i),
        yEquity: getY(pnlInfo.totalEquity),
        yModal: getY(pnlInfo.totalModal),
        yDep: getY(depVal),
        barH: depVal > 0 ? Math.max(4.5, baseY - getY(depVal)) : 2.5
      };
    });

    const equityPath = buildMonotonePath(points, 'yEquity');
    const modalPath = buildMonotonePath(points, 'yModal');
    const areaPath = points.length > 1
      ? `${equityPath} L ${points[n - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${points[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`
      : '';

    const barW = Math.max(3.5, Math.min(isWide ? 16 : 13, slot * 0.34));
    const barR = Math.min(4, barW / 2.3);
    const plan = computeLabelPlan(n, slot, isWide, true);
    const safeIdx = (selectedIdx != null && selectedIdx >= 0 && selectedIdx < n) ? selectedIdx : n - 1;
    const sel = points[safeIdx] || points[n - 1];
    const colHalfW = Math.min(slot * 0.46, 22);
    const scrubLeft = points[0].x;
    const scrubWidth = n > 1 ? Math.max(1, points[n - 1].x - points[0].x) : plotW;

    chartGeomCache.growth = {
      points,
      colHalfW,
      activeIdx: safeIdx
    };

    return `
      <svg class="chart-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"
        data-scrub-vbw="${W}" data-scrub-left="${scrubLeft.toFixed(2)}" data-scrub-width="${scrubWidth.toFixed(2)}" data-scrub-count="${n}"
        role="img" aria-label="Grafik Perkembangan Portofolio Investasi">
        <defs>
          <linearGradient id="areaEmeraldGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#10B981" stop-opacity="0.20"/>
            <stop offset="68%" stop-color="#10B981" stop-opacity="0.05"/>
            <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="barEmeraldSoft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#6EE7B7" stop-opacity="0.88"/>
            <stop offset="100%" stop-color="#A7F3D0" stop-opacity="0.58"/>
          </linearGradient>
          <linearGradient id="barEmeraldActive" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#10B981" stop-opacity="0.98"/>
            <stop offset="100%" stop-color="#34D399" stop-opacity="0.82"/>
          </linearGradient>
        </defs>

        <!-- Minimalist Gridlines & Y Labels -->
        ${ticks.map((t) => {
          const y = getY(t);
          return `
            <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}"
              stroke="${t === 0 ? '#E2E8F0' : '#F1F5F9'}" stroke-width="1"/>
            <text x="${padL - 10}" y="${(y + 3.5).toFixed(1)}" text-anchor="end"
              fill="#94A3B8" font-size="10.5" font-weight="500">${escapeHtml(state.hideBalance ? '••••' : formatRpCompact(t))}</text>
          `;
        }).join('')}

        <!-- Active Column Guide -->
        ${sel ? `
          <rect data-role="active-col" x="${(sel.x - colHalfW).toFixed(1)}" y="${padT}"
            width="${(colHalfW * 2).toFixed(1)}" height="${plotH.toFixed(1)}"
            rx="6" fill="#ECFDF5" fill-opacity="0.72"/>
          <line data-role="active-line" x1="${sel.x.toFixed(1)}" y1="${padT}" x2="${sel.x.toFixed(1)}" y2="${baseY.toFixed(1)}"
            stroke="#6EE7B7" stroke-width="1" stroke-dasharray="3 3"/>
        ` : ''}

        <!-- Smooth Emerald Gradient Area Fill (under Total Equity) -->
        ${areaPath ? `<path d="${areaPath}" fill="url(#areaEmeraldGrad)"/>` : ''}

        <!-- Mini Monthly Deposit Bars Aligned at Rp 0 Baseline -->
        ${points.map((p) => {
          const isSel = p.i === safeIdx;
          return `
            <rect data-bar-idx="${p.i}" x="${(p.x - barW / 2).toFixed(1)}" y="${(baseY - p.barH).toFixed(1)}"
              width="${barW.toFixed(1)}" height="${p.barH.toFixed(1)}" rx="${barR.toFixed(1)}"
              fill="${isSel ? 'url(#barEmeraldActive)' : 'url(#barEmeraldSoft)'}"/>
          `;
        }).join('')}

        <!-- Dashed Gray Curve: Akumulasi Modal -->
        ${points.length > 1
          ? `<path d="${modalPath}" fill="none" stroke="#94A3B8" stroke-width="1.9" stroke-dasharray="5 4" stroke-linecap="round" stroke-linejoin="round"/>`
          : ''}

        <!-- Solid Emerald Curve: Total Equity -->
        ${points.length > 1
          ? `<path d="${equityPath}" fill="none" stroke="#10B981" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`
          : ''}

        <!-- Data Nodes (aligned to adaptive interval) -->
        ${points.map((p) => {
          if (!plan.isShown(p.i)) return '';
          const showModalDot = Math.abs(p.yModal - p.yEquity) >= 1.5;
          return `
            ${showModalDot ? `
              <circle cx="${p.x.toFixed(1)}" cy="${p.yModal.toFixed(1)}" r="2.6"
                fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.8"/>
            ` : ''}
            <circle cx="${p.x.toFixed(1)}" cy="${p.yEquity.toFixed(1)}" r="3.3"
              fill="#FFFFFF" stroke="#10B981" stroke-width="2"/>
          `;
        }).join('')}

        <!-- Active Point Indicator Nodes -->
        ${sel ? `
          <g data-role="active-nodes">
            <circle data-role="active-modal-dot" cx="${sel.x.toFixed(1)}" cy="${sel.yModal.toFixed(1)}" r="3.8"
              fill="#64748B" stroke="#FFFFFF" stroke-width="1.8"/>
            <circle data-role="active-equity-halo" cx="${sel.x.toFixed(1)}" cy="${sel.yEquity.toFixed(1)}" r="8.5"
              fill="#10B981" fill-opacity="0.18"/>
            <circle data-role="active-equity-dot" cx="${sel.x.toFixed(1)}" cy="${sel.yEquity.toFixed(1)}" r="4.6"
              fill="#10B981" stroke="#FFFFFF" stroke-width="2"/>
          </g>
        ` : ''}

        <!-- Adaptive X-Axis Ticks & Labels -->
        ${points.map((p) => {
          if (!plan.isShown(p.i)) return '';
          const isSel = p.i === safeIdx;
          return `
            <line data-tick-idx="${p.i}" x1="${p.x.toFixed(1)}" y1="${baseY.toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${(baseY + 4).toFixed(1)}"
              stroke="${isSel ? '#10B981' : '#CBD5E1'}" stroke-width="1"/>
            <text data-label-idx="${p.i}" x="${p.x.toFixed(1)}" y="${H - 8}" text-anchor="middle"
              fill="${isSel ? '#047857' : '#64748B'}" font-size="11" font-weight="${isSel ? '700' : '500'}">${escapeHtml(plan.text(p))}</text>
          `;
        }).join('')}

        <!-- Interactive Full-Height Hit Columns -->
        ${points.map((p) => {
          const pnlNom = state.hideBalance ? 'Rp •••••••' : p.pnlInfo.nominalText;
          const pnlPct = p.pnlInfo.pctText;
          return `
            <rect class="chart-hit chart-hit-emerald" data-chart-idx="${p.i}" x="${(p.x - slot / 2).toFixed(1)}" y="${padT}"
              width="${slot.toFixed(1)}" height="${(H - padT).toFixed(1)}" fill="transparent" style="cursor:pointer">
              <title>${escapeHtml(chartAxisLabel(p, true))} — Equity ${escapeHtml(maskOverviewMoney(formatRp(p.equity)))} | Modal ${escapeHtml(maskOverviewMoney(formatRp(p.modal)))} | PnL ${escapeHtml(pnlNom)} (${escapeHtml(pnlPct)}) | Setoran ${escapeHtml(maskOverviewMoney(formatRp(p.depositVal)))}</title>
            </rect>
          `;
        }).join('')}
      </svg>
    `;
  }

  function computeNetWorthDeltaInfo(series, idx) {
    const list = Array.isArray(series) ? series : [];
    const cur = list[idx];
    const prev = idx > 0 ? list[idx - 1] : null;
    if (!cur || !prev) {
      return {
        hasPrev: false,
        delta: 0,
        pct: null,
        toneClass: 'is-neutral',
        text: 'Bulan pertama tercatat'
      };
    }
    const currVal = Math.round(Number(cur.netWorth != null ? cur.netWorth : cur.equity) || 0);
    const prevVal = Math.round(Number(prev.netWorth != null ? prev.netWorth : prev.equity) || 0);
    const delta = currVal - prevVal;
    const isNegative = delta < 0;
    const isPositive = delta > 0;
    const sign = isNegative ? '-' : '+';
    const nomText = state.hideBalance
      ? `${delta === 0 ? '' : sign}Rp •••••••`
      : (delta === 0 ? 'Rp 0' : `${sign}Rp ${Math.abs(delta).toLocaleString('id-ID')}`);
    let text = nomText;
    let pct = null;
    if (prevVal > 0) {
      pct = (delta / prevVal) * 100;
      if (Number.isFinite(pct)) {
        const pctStr = Math.abs(pct).toLocaleString('id-ID', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
        text = `${nomText} / ${delta === 0 ? '' : sign}${pctStr}%`;
      }
    } else if (prevVal === 0 && delta === 0) {
      pct = 0;
      text = `${nomText} / 0,00%`;
    }
    const toneClass = isNegative ? 'is-loss' : (isPositive ? 'is-emerald' : 'is-neutral');
    return {
      hasPrev: true,
      delta,
      pct,
      toneClass,
      text
    };
  }

  function renderNetWorthChartSVG(series, selectedIdx) {
    if (!series.length) {
      chartGeomCache.netWorth = null;
      return '<div class="empty-state">Belum ada data bulan.</div>';
    }

    const n = series.length;
    const W = getChartWidth('view-overview');
    const isWide = W >= 680;
    const H = isWide ? 208 : 190;
    const padL = isWide ? 60 : 52;
    const padR = 24;
    const padT = 14;
    const padB = 30;
    const plotW = Math.max(120, W - padL - padR);
    const plotH = H - padT - padB;

    const maxVal = Math.max(1000000, ...series.map((d) => {
      const nw = Number(d.netWorth != null ? d.netWorth : (d.equity != null ? d.equity : d.cumulative)) || 0;
      return Math.max(0, nw);
    }));
    const { yMax, ticks } = niceScale(maxVal * 1.08, 4);

    const slot = plotW / n;
    const getX = (i) => padL + slot * i + slot / 2;
    const getY = (val) => padT + plotH - (Math.max(0, val) / yMax) * plotH;
    const baseY = padT + plotH;

    const points = series.map((d, i) => {
      const nw = Math.round(Number(d.netWorth != null ? d.netWorth : (d.equity != null ? d.equity : d.cumulative)) || 0);
      const nwInvest = Math.round(Number(d.netWorthInvest != null ? d.netWorthInvest : d.portfolioEquity) || 0);
      const nwGoals = Math.round(Number(d.netWorthGoals != null ? d.netWorthGoals : d.cumulativeGoals) || 0);
      const nwCashEm = d.netWorthCashEmergency != null
        ? Math.round(Number(d.netWorthCashEmergency) || 0)
        : Math.round(nw - nwInvest - nwGoals);
      return {
        ...d,
        i,
        netWorth: nw,
        netWorthInvest: nwInvest,
        netWorthCashEmergency: nwCashEm,
        netWorthGoals: nwGoals,
        x: getX(i),
        y: getY(nw)
      };
    });

    const linePath = buildMonotonePath(points, 'y');
    const areaPath = points.length > 1
      ? `${linePath} L ${points[n - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${points[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`
      : '';

    const plan = computeLabelPlan(n, slot, isWide, true);
    const safeIdx = (selectedIdx != null && selectedIdx >= 0 && selectedIdx < n) ? selectedIdx : n - 1;
    const sel = points[safeIdx] || points[n - 1];
    const colHalfW = Math.min(slot * 0.44, 22);
    const scrubLeft = points[0].x;
    const scrubWidth = n > 1 ? Math.max(1, points[n - 1].x - points[0].x) : plotW;

    chartGeomCache.netWorth = {
      points,
      colHalfW,
      activeIdx: safeIdx
    };

    return `
      <svg class="chart-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"
        data-scrub-vbw="${W}" data-scrub-left="${scrubLeft.toFixed(2)}" data-scrub-width="${scrubWidth.toFixed(2)}" data-scrub-count="${n}"
        role="img" aria-label="Grafik Pertumbuhan Kekayaan Bersih">
        <defs>
          <linearGradient id="areaNetWorthGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2563EB" stop-opacity="0.20"/>
            <stop offset="68%" stop-color="#2563EB" stop-opacity="0.05"/>
            <stop offset="100%" stop-color="#2563EB" stop-opacity="0"/>
          </linearGradient>
        </defs>

        <!-- Minimalist Gridlines & Y Labels -->
        ${ticks.map((t) => {
          const y = getY(t);
          return `
            <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}"
              stroke="${t === 0 ? '#E2E8F0' : '#F1F5F9'}" stroke-width="1"/>
            <text x="${padL - 10}" y="${(y + 3.5).toFixed(1)}" text-anchor="end"
              fill="#94A3B8" font-size="10.5" font-weight="500">${escapeHtml(state.hideBalance ? '••••' : formatRpCompact(t))}</text>
          `;
        }).join('')}

        <!-- Active Column Guide -->
        ${sel ? `
          <rect data-role="nw-active-col" x="${(sel.x - colHalfW).toFixed(1)}" y="${padT}"
            width="${(colHalfW * 2).toFixed(1)}" height="${plotH.toFixed(1)}"
            rx="6" fill="#EFF6FF" fill-opacity="0.78"/>
          <line data-role="nw-active-line" x1="${sel.x.toFixed(1)}" y1="${padT}" x2="${sel.x.toFixed(1)}" y2="${baseY.toFixed(1)}"
            stroke="#93C5FD" stroke-width="1" stroke-dasharray="3 3"/>
        ` : ''}

        <!-- Clean Gradient Area Fill (Total Aset) -->
        ${areaPath ? `<path d="${areaPath}" fill="url(#areaNetWorthGrad)"/>` : ''}

        <!-- Single Primary Trend Curve: Total Aset -->
        ${points.length > 1
          ? `<path d="${linePath}" fill="none" stroke="#2563EB" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
          : ''}

        <!-- Data Nodes -->
        ${points.map((p) => {
          if (!plan.isShown(p.i)) return '';
          return `
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.3"
              fill="#FFFFFF" stroke="#2563EB" stroke-width="2"/>
          `;
        }).join('')}

        <!-- Active Point Indicator Node -->
        ${sel ? `
          <g data-role="nw-active-nodes">
            <circle data-role="nw-active-halo" cx="${sel.x.toFixed(1)}" cy="${sel.y.toFixed(1)}" r="8.5"
              fill="#2563EB" fill-opacity="0.16"/>
            <circle data-role="nw-active-dot" cx="${sel.x.toFixed(1)}" cy="${sel.y.toFixed(1)}" r="4.6"
              fill="#2563EB" stroke="#FFFFFF" stroke-width="2"/>
          </g>
        ` : ''}

        <!-- Adaptive X-Axis Ticks & Labels -->
        ${points.map((p) => {
          if (!plan.isShown(p.i)) return '';
          const isSel = p.i === safeIdx;
          return `
            <line data-nw-tick-idx="${p.i}" x1="${p.x.toFixed(1)}" y1="${baseY.toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${(baseY + 4).toFixed(1)}"
              stroke="${isSel ? '#2563EB' : '#CBD5E1'}" stroke-width="1"/>
            <text data-nw-label-idx="${p.i}" x="${p.x.toFixed(1)}" y="${H - 8}" text-anchor="middle"
              fill="${isSel ? '#1D4ED8' : '#64748B'}" font-size="11" font-weight="${isSel ? '700' : '500'}">${escapeHtml(plan.text(p))}</text>
          `;
        }).join('')}

        <!-- Interactive Full-Height Hit Columns -->
        ${points.map((p) => {
          const deltaInfo = computeNetWorthDeltaInfo(points, p.i);
          const includeCashEm = state.includeCashEmergencyInTotalAssets !== false;
          const cashEmTitlePart = includeCashEm
            ? ` • Kas &amp; Darurat ${escapeHtml(maskOverviewMoney(formatRpCompact(p.netWorthCashEmergency)))}`
            : '';
          return `
            <rect class="chart-hit chart-hit-networth" data-networth-chart-idx="${p.i}" x="${(p.x - slot / 2).toFixed(1)}" y="${padT}"
              width="${slot.toFixed(1)}" height="${(H - padT).toFixed(1)}" fill="transparent" style="cursor:pointer">
              <title>${escapeHtml(chartAxisLabel(p, true))} — Total Aset ${escapeHtml(maskOverviewMoney(formatRp(p.netWorth)))} (${escapeHtml(deltaInfo.text)}) | Investasi ${escapeHtml(maskOverviewMoney(formatRpCompact(p.netWorthInvest)))}${cashEmTitlePart} • Target ${escapeHtml(maskOverviewMoney(formatRpCompact(p.netWorthGoals)))}</title>
            </rect>
          `;
        }).join('')}
      </svg>
    `;
  }

  // ==========================================================================
  // Compounding (CAGR) Projection Calculator & Dual-Curve SVG Chart
  // ==========================================================================

  function getDefaultSimParams(summary) {
    const investInstruments = (summary.instruments || []).filter((inst) => isPortfolioInvestmentAsset(inst));
    const investTotal = investInstruments.reduce((sum, inst) => sum + Math.max(0, Number(inst.amount) || 0), 0);
    const initial = Math.max(0, Math.round(investTotal));
    const series = summary.monthlySeries || [];
    let monthly = 0;
    const monthsWithPureInvest = series.filter(
      (s) => s && (Number(s.portfolioDeposit) || 0) > 0
    );
    if (monthsWithPureInvest.length === 1) {
      monthly = Math.max(0, Math.round(Number(monthsWithPureInvest[0].portfolioDeposit) || 0));
    } else if (monthsWithPureInvest.length > 1) {
      const totalPureInvested = monthsWithPureInvest.reduce(
        (sum, s) => sum + Math.max(0, Number(s.portfolioDeposit) || 0),
        0
      );
      monthly = Math.round(totalPureInvested / monthsWithPureInvest.length);
    }
    return { initial, monthly, years: 10, cagr: 10 };
  }

  function getEffectiveSimParams(summary) {
    const defaults = getDefaultSimParams(summary);
    const years = Math.min(SIM_MAX_YEARS, Math.max(1, Math.round(Number(state.sim.years) || 10)));
    const cagrRaw = Number(state.sim.cagr);
    const cagr = isFinite(cagrRaw) ? Math.min(SIM_MAX_CAGR, Math.max(1, cagrRaw)) : 10;
    const initial = state.sim.customInitial !== null
      ? Math.max(0, Math.round(state.sim.customInitial))
      : defaults.initial;
    const monthly = state.sim.customMonthly !== null
      ? Math.max(0, Math.round(state.sim.customMonthly))
      : defaults.monthly;
    const isCustomized = years !== 10
      || Math.abs(cagr - 10) > 1e-6
      || state.sim.customInitial !== null
      || state.sim.customMonthly !== null;
    return { initial, monthly, years, cagr, defaults, isCustomized };
  }

  function computeCompoundingProjection({ initial, monthly, years, cagr }) {
    const rAnnual = Math.max(0, Number(cagr) || 0) / 100;
    const rMonthly = Math.pow(1 + rAnnual, 1 / 12) - 1;
    const points = [{
      year: 0,
      principal: Math.round(initial),
      asset: Math.round(initial),
      profit: 0
    }];

    let bal = initial;
    const totalMonths = years * 12;
    for (let m = 1; m <= totalMonths; m++) {
      bal = bal * (1 + rMonthly) + monthly;
      if (m % 12 === 0) {
        const yr = m / 12;
        const principal = Math.round(initial + monthly * m);
        const asset = Math.max(principal, Math.round(bal));
        points.push({
          year: yr,
          principal,
          asset,
          profit: asset - principal
        });
      }
    }

    const last = points[points.length - 1];
    const totalPrincipal = last.principal;
    const totalAsset = last.asset;
    const totalProfit = last.profit;
    const profitRatio = totalPrincipal > 0 ? totalProfit / totalPrincipal : 0;
    const multiple = totalPrincipal > 0 ? totalAsset / totalPrincipal : 1;

    return { points, totalPrincipal, totalAsset, totalProfit, profitRatio, multiple };
  }

  function renderCompoundingChartSVG(proj, selectedYear) {
    const pts = proj.points || [];
    if (!pts.length) {
      chartGeomCache.sim = null;
      return '';
    }

    const years = pts.length - 1;
    const W = getChartWidth('view-analytics');
    const isWide = W >= 680;
    const H = isWide ? 222 : 204;
    const padL = isWide ? 68 : 60;
    const padR = 24;
    const padT = 16;
    const padB = 30;
    const plotW = Math.max(120, W - padL - padR);
    const plotH = H - padT - padB;
    const baseY = padT + plotH;

    const maxVal = Math.max(1000000, proj.totalAsset, proj.totalPrincipal);
    const { yMax, ticks } = niceScale(maxVal * 1.06, 4);

    const sideInset = Math.min(18, plotW * 0.04);
    const innerW = Math.max(80, plotW - sideInset * 2);
    const getX = (yr) => years <= 0 ? padL + plotW / 2 : padL + sideInset + (yr / years) * innerW;
    const getY = (val) => padT + plotH - (Math.max(0, val) / yMax) * plotH;

    const coords = pts.map((p) => ({
      ...p,
      x: getX(p.year),
      yPrincipal: getY(p.principal),
      yAsset: getY(p.asset)
    }));

    const assetPath = buildMonotonePath(coords, 'yAsset');
    const principalPath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yPrincipal.toFixed(1)}`).join(' ');
    const assetAreaPath = coords.length > 1
      ? `${assetPath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`
      : '';
    const profitGapPath = coords.length > 1
      ? `${assetPath} L ${coords[coords.length - 1].x.toFixed(1)} ${coords[coords.length - 1].yPrincipal.toFixed(1)} L ${coords[0].x.toFixed(1)} ${coords[0].yPrincipal.toFixed(1)} Z`
      : '';

    const minLabelGap = isWide ? 68 : 50;
    const pxPerYear = years > 0 ? innerW / years : innerW;
    const candidateSteps = [1, 2, 3, 5, 10, 20, 25];
    const yearStep = candidateSteps.find((st) => st * pxPerYear >= minLabelGap) || 25;
    const isYearShown = (yr) => {
      if (yr === 0 || yr === years) return true;
      if (yr % yearStep !== 0) return false;
      return (years - yr) * pxPerYear >= minLabelGap * 0.7;
    };

    const activeIdx = (selectedYear != null && selectedYear >= 0 && selectedYear <= years) ? selectedYear : years;
    const sel = coords[activeIdx] || coords[coords.length - 1];
    const hitW = years > 0 ? innerW / years : plotW;
    const scrubLeft = coords[0].x;
    const scrubWidth = coords.length > 1 ? Math.max(1, coords[coords.length - 1].x - coords[0].x) : plotW;

    chartGeomCache.sim = {
      coords,
      activeIdx
    };

    return `
      <svg class="chart-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"
        data-scrub-vbw="${W}" data-scrub-left="${scrubLeft.toFixed(2)}" data-scrub-width="${scrubWidth.toFixed(2)}" data-scrub-count="${pts.length}"
        role="img" aria-label="Grafik Simulasi Pertumbuhan Aset Compounding">
        <defs>
          <linearGradient id="simEmeraldGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#10B981" stop-opacity="0.20"/>
            <stop offset="72%" stop-color="#10B981" stop-opacity="0.04"/>
            <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
          </linearGradient>
        </defs>

        <!-- Gridlines & Y Labels -->
        ${ticks.map((t) => {
          const y = getY(t);
          const yLabelText = state.hideBalance ? MASKED_SIM_NOMINAL : formatRpCompact(t);
          return `
            <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}"
              stroke="${t === 0 ? '#E2E8F0' : '#F1F5F9'}" stroke-width="1"/>
            <text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end"
              fill="#94A3B8" font-size="10.5" font-weight="500">${escapeHtml(yLabelText)}</text>
          `;
        }).join('')}

        <!-- Selected Year Guide -->
        ${sel ? `
          <line data-role="active-line" x1="${sel.x.toFixed(1)}" y1="${padT}" x2="${sel.x.toFixed(1)}" y2="${baseY.toFixed(1)}"
            stroke="#A7F3D0" stroke-width="1.2" stroke-dasharray="3 3"/>
        ` : ''}

        <!-- Soft Emerald Area Fill & Compounding Wedge -->
        ${assetAreaPath ? `<path d="${assetAreaPath}" fill="url(#simEmeraldGrad)"/>` : ''}
        ${profitGapPath ? `<path d="${profitGapPath}" fill="#10B981" fill-opacity="0.06"/>` : ''}

        <!-- Curve 1: Total Modal Disetor (Linear Soft Blue Dashed) -->
        ${coords.length > 1
          ? `<path d="${principalPath}" fill="none" stroke="#60A5FA" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round"/>`
          : ''}

        <!-- Curve 2: Estimasi Nilai Aset / Compounding (Exponential Emerald) -->
        ${coords.length > 1
          ? `<path d="${assetPath}" fill="none" stroke="#10B981" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
          : ''}

        <!-- Sampled Nodes on Both Curves -->
        ${coords.map((c) => {
          if (!isYearShown(c.year)) return '';
          return `
            <circle cx="${c.x.toFixed(1)}" cy="${c.yPrincipal.toFixed(1)}" r="2.6"
              fill="#FFFFFF" stroke="#60A5FA" stroke-width="1.8"/>
            <circle cx="${c.x.toFixed(1)}" cy="${c.yAsset.toFixed(1)}" r="3.2"
              fill="#FFFFFF" stroke="#10B981" stroke-width="2"/>
          `;
        }).join('')}

        <!-- Active Year Indicator Nodes -->
        ${sel ? `
          <g data-role="active-nodes">
            <circle data-role="active-principal-dot" cx="${sel.x.toFixed(1)}" cy="${sel.yPrincipal.toFixed(1)}" r="3.8"
              fill="#3B82F6" stroke="#FFFFFF" stroke-width="1.8"/>
            <circle data-role="active-asset-halo" cx="${sel.x.toFixed(1)}" cy="${sel.yAsset.toFixed(1)}" r="8.5"
              fill="#10B981" fill-opacity="0.18"/>
            <circle data-role="active-asset-dot" cx="${sel.x.toFixed(1)}" cy="${sel.yAsset.toFixed(1)}" r="4.6"
              fill="#10B981" stroke="#FFFFFF" stroke-width="2"/>
          </g>
        ` : ''}

        <!-- X-Axis Year Labels -->
        ${coords.map((c) => {
          if (!isYearShown(c.year)) return '';
          const isSel = c.year === activeIdx;
          return `
            <line data-tick-idx="${c.year}" x1="${c.x.toFixed(1)}" y1="${baseY.toFixed(1)}" x2="${c.x.toFixed(1)}" y2="${(baseY + 4).toFixed(1)}"
              stroke="${isSel ? '#10B981' : '#CBD5E1'}" stroke-width="1"/>
            <text data-label-idx="${c.year}" x="${c.x.toFixed(1)}" y="${H - 8}" text-anchor="middle"
              fill="${isSel ? '#047857' : '#64748B'}" font-size="11" font-weight="${isSel ? '700' : '500'}">Thn ${c.year}</text>
          `;
        }).join('')}

        <!-- Hit Columns for Hover / Tap Inspection -->
        ${coords.map((c) => {
          const minHit = years > 30 ? 3 : 8;
          const colW = Math.max(minHit, hitW);
          const hx = Math.max(padL, c.x - colW / 2);
          const hw = Math.min(W - padR - hx, colW);
          return `
            <rect class="chart-hit chart-hit-emerald" data-sim-year="${c.year}" x="${hx.toFixed(1)}" y="${padT}"
              width="${Math.max(2, hw).toFixed(1)}" height="${(H - padT).toFixed(1)}" fill="transparent" style="cursor:pointer">
              <title>Tahun ke-${c.year} — Nilai Aset ${escapeHtml(maskSimMoney(formatSimRp(c.asset)))} | Modal ${escapeHtml(maskSimMoney(formatSimRp(c.principal)))} | Profit ${escapeHtml(maskSimMoney('+' + formatSimRp(c.profit)))}</title>
            </rect>
          `;
        }).join('')}
      </svg>
    `;
  }

  function renderDonutSVG(month, metrics) {
    const activeItems = month.allocations
      .map((item, idx) => ({ ...item, amount: Number(item.amount) || 0, color: getCategoryColor(item, idx) }))
      .filter((item) => item.amount > 0);

    const total = activeItems.reduce((s, it) => s + it.amount, 0);
    const selId = state.selectedSlices[month.id] || null;
    const selectedItem = activeItems.find((i) => i.id === selId) || null;

    const size = 180;
    const cx = size / 2;
    const cy = size / 2;
    const r = 72;
    const strokeW = 16;
    const circumference = 2 * Math.PI * r;

    let slicesHtml = '';
    if (total <= 0 || activeItems.length === 0) {
      slicesHtml = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#E2E8F0" stroke-width="${strokeW}"/>`;
    } else {
      let accRatio = 0;
      const gapPx = activeItems.length > 1 ? 3 : 0;
      slicesHtml = activeItems.map((item) => {
        const ratio = total > 0 ? item.amount / total : 0;
        const segLen = Math.max(2, ratio * circumference - gapPx);
        const offset = -accRatio * circumference;
        accRatio += ratio;
        const isSel = selId === item.id;
        const dimmed = selId && !isSel;
        return `
          <circle
            class="donut-slice"
            data-month-id="${escapeHtml(month.id)}"
            data-slice-id="${escapeHtml(item.id)}"
            cx="${cx}" cy="${cy}" r="${r}"
            fill="none"
            stroke="${item.color}"
            stroke-width="${isSel ? strokeW + 3 : strokeW}"
            stroke-dasharray="${segLen.toFixed(2)} ${(circumference - segLen).toFixed(2)}"
            stroke-dashoffset="${offset.toFixed(2)}"
            opacity="${dimmed ? '0.35' : '1'}"
            transform="rotate(-90 ${cx} ${cy})"
          />
        `;
      }).join('');
    }

    const centerLabel = selectedItem ? selectedItem.name : 'TOTAL ALOKASI';
    const centerVal = selectedItem ? formatRp(selectedItem.amount) : formatRp(total);
    const pctBase = metrics.totalIncome > 0 ? metrics.totalIncome : total;
    const centerSub = selectedItem
      ? (pctBase > 0 ? formatPct(selectedItem.amount / pctBase) : '—')
      : '';

    const centerValSizeClass = centerVal.length >= 14 ? 'is-long' : (centerVal.length >= 12 ? 'is-mid' : '');

    return `
      <div class="donut-stage">
        <svg class="donut-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Porsi Alokasi Dana ${escapeHtml(month.label)}">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#EEF2F7" stroke-width="${strokeW}"/>
          ${slicesHtml}
        </svg>
        <div class="donut-center">
          <div class="donut-center-label">${escapeHtml(centerLabel)}</div>
          <div class="donut-center-val ${centerValSizeClass} tabular">${escapeHtml(centerVal)}</div>
          ${centerSub ? `<div class="donut-center-sub tabular">${escapeHtml(centerSub)}</div>` : ''}
        </div>
      </div>
    `;
  }

  function renderInitialAssetsDonutSVG(initialAssets) {
    const assets = Array.isArray(initialAssets && initialAssets.assets) ? initialAssets.assets : [];
    const cash = Number(initialAssets && initialAssets.cash) || 0;
    const totalAssets = assets.reduce((s, it) => s + (Number(it.amount) || 0), 0);
    const totalWealth = totalAssets + cash;

    const activeItems = assets
      .map((item, idx) => ({ ...item, amount: Number(item.amount) || 0, color: getCategoryColor(item, idx) }))
      .filter((item) => item.amount > 0);
    if (cash > 0) {
      activeItems.push({
        id: '__initial_cash__',
        name: 'Cash',
        amount: cash,
        color: '#10B981'
      });
    }

    const donutTotal = activeItems.reduce((s, it) => s + it.amount, 0);
    const selId = state.selectedSlices[INITIAL_ASSETS_TAB_ID] || null;
    const selectedItem = activeItems.find((i) => i.id === selId) || null;

    const size = 180;
    const cx = size / 2;
    const cy = size / 2;
    const r = 72;
    const strokeW = 16;
    const circumference = 2 * Math.PI * r;

    let slicesHtml = '';
    if (donutTotal <= 0 || activeItems.length === 0) {
      slicesHtml = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#E2E8F0" stroke-width="${strokeW}"/>`;
    } else {
      let accRatio = 0;
      const gapPx = activeItems.length > 1 ? 3 : 0;
      slicesHtml = activeItems.map((item) => {
        const ratio = item.amount / donutTotal;
        const segLen = Math.max(2, ratio * circumference - gapPx);
        const offset = -accRatio * circumference;
        accRatio += ratio;
        const isSel = selId === item.id;
        const dimmed = selId && !isSel;
        return `
          <circle
            class="donut-slice"
            data-month-id="${INITIAL_ASSETS_TAB_ID}"
            data-slice-id="${escapeHtml(item.id)}"
            cx="${cx}" cy="${cy}" r="${r}"
            fill="none"
            stroke="${item.color}"
            stroke-width="${isSel ? strokeW + 3 : strokeW}"
            stroke-dasharray="${segLen.toFixed(2)} ${(circumference - segLen).toFixed(2)}"
            stroke-dashoffset="${offset.toFixed(2)}"
            opacity="${dimmed ? '0.35' : '1'}"
            transform="rotate(-90 ${cx} ${cy})"
          />
        `;
      }).join('');
    }

    const centerLabel = selectedItem ? selectedItem.name : 'TOTAL ASET AWAL';
    const centerVal = selectedItem ? formatRp(selectedItem.amount) : formatRp(totalWealth);
    const centerSub = selectedItem
      ? formatPct(donutTotal > 0 ? selectedItem.amount / donutTotal : 0)
      : '';
    const centerValSizeClass = centerVal.length >= 14 ? 'is-long' : (centerVal.length >= 12 ? 'is-mid' : '');

    return `
      <div class="donut-stage">
        <svg class="donut-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Komposisi Aset Awal">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#EEF2F7" stroke-width="${strokeW}"/>
          ${slicesHtml}
        </svg>
        <div class="donut-center">
          <div class="donut-center-label">${escapeHtml(centerLabel)}</div>
          <div class="donut-center-val ${centerValSizeClass} tabular">${escapeHtml(centerVal)}</div>
          ${centerSub ? `<div class="donut-center-sub tabular">${escapeHtml(centerSub)}</div>` : ''}
        </div>
      </div>
    `;
  }

  function renderMonthlyComparisonSVG(series, selectedIdx) {
    if (!series.length) {
      chartGeomCache.analytics = null;
      return '';
    }
    const n = series.length;
    const W = getChartWidth('view-analytics');
    const isWide = W >= 680;
    const H = isWide ? 210 : 196;
    const padL = isWide ? 58 : 50;
    const padR = 24;
    const padT = 14;
    const padB = 30;
    const plotW = Math.max(120, W - padL - padR);
    const plotH = H - padT - padB;

    const maxVal = Math.max(1000000, ...series.map((s) => Math.max(s.income, s.expenses, s.investedOnly)));
    const { yMax, ticks } = niceScale(maxVal * 1.06, 4);
    const getY = (v) => padT + plotH - (Math.max(0, v) / yMax) * plotH;
    const baseY = padT + plotH;

    const groupW = plotW / n;
    const barGap = Math.max(1, Math.min(3.5, groupW * 0.04));
    const barW = Math.max(2.5, Math.min(isWide ? 15 : 12, (groupW * 0.64 - barGap * 2) / 3));
    const barR = Math.min(3.5, barW / 2.4);
    const plan = computeLabelPlan(n, groupW, isWide, false);
    const safeIdx = (selectedIdx != null && selectedIdx >= 0 && selectedIdx < n) ? selectedIdx : n - 1;
    const colHalfW = Math.min(groupW * 0.46, 26);
    const centers = series.map((_, i) => padL + groupW * i + groupW / 2);
    const selCx = centers[safeIdx];
    const scrubLeft = centers[0];
    const scrubWidth = n > 1 ? Math.max(1, centers[n - 1] - centers[0]) : plotW;

    chartGeomCache.analytics = {
      centers,
      colHalfW,
      activeIdx: safeIdx
    };

    return `
      <svg class="chart-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"
        data-scrub-vbw="${W}" data-scrub-left="${scrubLeft.toFixed(2)}" data-scrub-width="${scrubWidth.toFixed(2)}" data-scrub-count="${n}"
        role="img" aria-label="Perbandingan Income, Pengeluaran dan Alokasi / Disisihkan per Bulan">
        ${ticks.map((t) => {
          const y = getY(t);
          return `
            <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}"
              stroke="${t === 0 ? '#E2E8F0' : '#F1F5F9'}" stroke-width="1"/>
            <text x="${padL - 10}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="#94A3B8" font-size="10.5" font-weight="500">${escapeHtml(state.hideBalance ? '••••' : formatRpCompact(t))}</text>
          `;
        }).join('')}

        <!-- Active Column Guide -->
        <rect data-role="active-col" x="${(selCx - colHalfW).toFixed(1)}" y="${padT}"
          width="${(colHalfW * 2).toFixed(1)}" height="${plotH.toFixed(1)}"
          rx="6" fill="#EFF6FF" fill-opacity="0.88"/>
        <line data-role="active-line" x1="${selCx.toFixed(1)}" y1="${padT}" x2="${selCx.toFixed(1)}" y2="${baseY.toFixed(1)}"
          stroke="#93C5FD" stroke-width="1" stroke-dasharray="3 3"/>

        ${series.map((s, i) => {
          const isSel = i === safeIdx;
          const cx = centers[i];
          const totalGroupW = barW * 3 + barGap * 2;
          const x0 = cx - totalGroupW / 2;
          const bars = [
            { val: s.income, color: isSel ? '#94A3B8' : '#CBD5E1' },
            { val: s.expenses, color: isSel ? '#475569' : '#64748B' },
            { val: s.investedOnly, color: isSel ? '#1D4ED8' : '#2563EB' }
          ];
          return `
            <g data-bar-group="${i}">
              ${bars.map((b, bi) => {
                const bx = x0 + bi * (barW + barGap);
                const by = getY(b.val);
                const bh = Math.max(2, baseY - by);
                return `<rect data-bar-role="${bi}" x="${bx.toFixed(1)}" y="${(baseY - bh).toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="${barR.toFixed(1)}" fill="${b.color}"/>`;
              }).join('')}
            </g>
            ${plan.isShown(i) ? `
              <line data-tick-idx="${i}" x1="${cx.toFixed(1)}" y1="${baseY.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${(baseY + 4).toFixed(1)}" stroke="${isSel ? '#2563EB' : '#CBD5E1'}" stroke-width="1"/>
              <text data-label-idx="${i}" x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="${isSel ? '#1D4ED8' : '#64748B'}" font-size="11" font-weight="${isSel ? '700' : '500'}">${escapeHtml(plan.text(s))}</text>
            ` : ''}
          `;
        }).join('')}

        <!-- Interactive Full-Height Hit Columns -->
        ${series.map((s, i) => {
          const cx = centers[i];
          return `
            <rect class="chart-hit" data-analytics-chart-idx="${i}" x="${(cx - groupW / 2).toFixed(1)}" y="${padT}"
              width="${groupW.toFixed(1)}" height="${(H - padT).toFixed(1)}" fill="transparent" style="cursor:pointer">
              <title>${escapeHtml(chartAxisLabel(s, true))} — Income ${escapeHtml(maskAnalyticsMoney(formatRp(s.income)))} | Pengeluaran ${escapeHtml(maskAnalyticsMoney(formatRp(s.expenses)))} | Alokasi / Disisihkan ${escapeHtml(maskAnalyticsMoney(formatRp(s.investedOnly)))}</title>
            </rect>
          `;
        }).join('')}
      </svg>
    `;
  }

  // ==========================================================================
  // Renderers
  // ==========================================================================

  function renderHeaderMeta() {
    const eyebrow = document.getElementById('header-eyebrow');
    if (eyebrow) {
      eyebrow.textContent = `${state.months.length} Bulan Tercatat`;
    }
  }

  function formatMoneyInputLive(el) {
    const raw = String(el.value || '');
    const sel = el.selectionStart != null ? el.selectionStart : raw.length;
    const digitsRight = raw.slice(sel).replace(/[^\d]/g, '').length;
    const onlyDigits = raw.replace(/[^\d]/g, '');
    if (!onlyDigits) {
      el.value = '';
      return 0;
    }
    const num = Math.min(1000000000000, parseInt(onlyDigits, 10) || 0);
    const formatted = num.toLocaleString('id-ID');
    el.value = formatted;
    if (document.activeElement === el && typeof el.setSelectionRange === 'function') {
      let pos = formatted.length;
      if (digitsRight > 0) {
        let count = 0;
        for (let i = formatted.length - 1; i >= 0; i--) {
          if (/\d/.test(formatted[i])) count++;
          if (count === digitsRight) {
            pos = i;
            break;
          }
        }
      }
      try {
        el.setSelectionRange(pos, pos);
      } catch (err) {}
    }
    return num;
  }

  function renderGrowthReadoutHtml(pt) {
    if (!pt) return '';
    const modalRaw = pt.portfolioModal != null ? pt.portfolioModal : (pt.modal != null ? pt.modal : pt.cumulative);
    const equityRaw = pt.portfolioEquity != null ? pt.portfolioEquity : (pt.equity != null ? pt.equity : pt.cumulative);
    const pnlInfo = pt.portfolioPnlInfo || computeTotalAssetPnl(equityRaw, modalRaw);
    const depVal = Math.max(0, Math.round(Number(pt.portfolioDeposit != null ? pt.portfolioDeposit : pt.investedOnly) || 0));
    const pnlClass = pnlInfo.isProfit ? 'is-emerald' : 'is-loss';
    const pnlNominalText = state.hideBalance ? 'Rp •••••••' : pnlInfo.nominalText;
    const pnlPctText = pnlInfo.pctText;
    return `
      <div class="chart-readout-left">
        <span class="chart-readout-dot is-emerald"></span>
        <span class="chart-readout-month" data-ro="month">${escapeHtml(chartAxisLabel(pt, true))}</span>
      </div>
      <div class="chart-readout-metrics is-asset-metrics tabular">
        <span class="chart-metric-item"><span class="chart-metric-lbl">Equity</span><strong class="is-emerald" data-ro="equity">${escapeHtml(maskOverviewMoney(formatRp(pnlInfo.totalEquity)))}</strong></span>
        <span class="chart-metric-sep is-always" aria-hidden="true"></span>
        <span class="chart-metric-item"><span class="chart-metric-lbl">Modal</span><strong class="is-muted" data-ro="modal">${escapeHtml(maskOverviewMoney(formatRp(pnlInfo.totalModal)))}</strong></span>
        <span class="chart-metric-sep is-always" aria-hidden="true"></span>
        <span class="chart-metric-item"><span class="chart-metric-lbl">PnL</span><strong class="${pnlClass}" data-ro="pnl">${escapeHtml(pnlNominalText)} (${escapeHtml(pnlPctText)})</strong></span>
        <span class="chart-metric-sep is-always" aria-hidden="true"></span>
        <span class="chart-metric-item"><span class="chart-metric-lbl">Setoran</span><strong class="is-emerald-deep" data-ro="deposit">${escapeHtml(maskOverviewMoney(formatRp(depVal)))}</strong></span>
      </div>
    `;
  }

  function updateGrowthReadoutInPlace(elReadout, pt) {
    if (!elReadout || !pt) return;
    const elMonth = elReadout.querySelector('[data-ro="month"]');
    if (!elMonth) {
      elReadout.innerHTML = renderGrowthReadoutHtml(pt);
      return;
    }
    const modalRaw = pt.portfolioModal != null ? pt.portfolioModal : (pt.modal != null ? pt.modal : pt.cumulative);
    const equityRaw = pt.portfolioEquity != null ? pt.portfolioEquity : (pt.equity != null ? pt.equity : pt.cumulative);
    const pnlInfo = pt.portfolioPnlInfo || computeTotalAssetPnl(equityRaw, modalRaw);
    const pnlNominalText = state.hideBalance ? 'Rp •••••••' : pnlInfo.nominalText;
    const depVal = Math.max(0, Math.round(Number(pt.portfolioDeposit != null ? pt.portfolioDeposit : pt.investedOnly) || 0));
    elMonth.textContent = chartAxisLabel(pt, true);
    const elEq = elReadout.querySelector('[data-ro="equity"]');
    const elMod = elReadout.querySelector('[data-ro="modal"]');
    const elPnl = elReadout.querySelector('[data-ro="pnl"]');
    const elDep = elReadout.querySelector('[data-ro="deposit"]');
    if (elEq) elEq.textContent = maskOverviewMoney(formatRp(pnlInfo.totalEquity));
    if (elMod) elMod.textContent = maskOverviewMoney(formatRp(pnlInfo.totalModal));
    if (elPnl) {
      elPnl.textContent = `${pnlNominalText} (${pnlInfo.pctText})`;
      elPnl.className = pnlInfo.isProfit ? 'is-emerald' : 'is-loss';
    }
    if (elDep) elDep.textContent = maskOverviewMoney(formatRp(depVal));
  }

  function updateGrowthChartDOM(summary) {
    const series = (summary && summary.monthlySeries) || [];
    if (!series.length) return;
    const idx = Math.max(0, Math.min(series.length - 1, Number(state.selectedChartIdx) || 0));
    state.selectedChartIdx = idx;
    const elReadout = document.getElementById('growth-chart-readout');
    const elWrap = document.getElementById('growth-chart-wrap');
    updateGrowthReadoutInPlace(elReadout, series[idx]);

    if (!elWrap) return;
    const svg = elWrap.querySelector('svg.chart-svg');
    const cache = chartGeomCache.growth;
    if (!svg || !cache || !cache.points || cache.points.length !== series.length) {
      elWrap.innerHTML = renderGrowthChartSVG(series, idx);
      return;
    }

    const prevIdx = cache.activeIdx;
    const sel = cache.points[idx];
    if (!sel) return;
    const selX = sel.x.toFixed(1);

    const activeCol = svg.querySelector('[data-role="active-col"]');
    if (activeCol) activeCol.setAttribute('x', (sel.x - cache.colHalfW).toFixed(1));
    const activeLine = svg.querySelector('[data-role="active-line"]');
    if (activeLine) {
      activeLine.setAttribute('x1', selX);
      activeLine.setAttribute('x2', selX);
    }

    if (prevIdx !== idx) {
      const prevBar = svg.querySelector(`[data-bar-idx="${prevIdx}"]`);
      if (prevBar) prevBar.setAttribute('fill', 'url(#barEmeraldSoft)');
      const prevTick = svg.querySelector(`[data-tick-idx="${prevIdx}"]`);
      if (prevTick) prevTick.setAttribute('stroke', '#CBD5E1');
      const prevLbl = svg.querySelector(`[data-label-idx="${prevIdx}"]`);
      if (prevLbl) {
        prevLbl.setAttribute('fill', '#64748B');
        prevLbl.setAttribute('font-weight', '500');
      }
    }
    const nextBar = svg.querySelector(`[data-bar-idx="${idx}"]`);
    if (nextBar) nextBar.setAttribute('fill', 'url(#barEmeraldActive)');
    const nextTick = svg.querySelector(`[data-tick-idx="${idx}"]`);
    if (nextTick) nextTick.setAttribute('stroke', '#10B981');
    const nextLbl = svg.querySelector(`[data-label-idx="${idx}"]`);
    if (nextLbl) {
      nextLbl.setAttribute('fill', '#047857');
      nextLbl.setAttribute('font-weight', '700');
    }

    const modalDot = svg.querySelector('[data-role="active-modal-dot"]');
    if (modalDot) {
      modalDot.setAttribute('cx', selX);
      modalDot.setAttribute('cy', sel.yModal.toFixed(1));
    }
    const eqHalo = svg.querySelector('[data-role="active-equity-halo"]');
    if (eqHalo) {
      eqHalo.setAttribute('cx', selX);
      eqHalo.setAttribute('cy', sel.yEquity.toFixed(1));
    }
    const eqDot = svg.querySelector('[data-role="active-equity-dot"]');
    if (eqDot) {
      eqDot.setAttribute('cx', selX);
      eqDot.setAttribute('cy', sel.yEquity.toFixed(1));
    }

    cache.activeIdx = idx;
  }

  function renderNetWorthReadoutHtml(series, idx) {
    const list = Array.isArray(series) ? series : [];
    const pt = list[idx];
    if (!pt) return '';
    const includeCashEm = state.includeCashEmergencyInTotalAssets !== false;
    const nwVal = Math.round(Number(pt.netWorth != null ? pt.netWorth : (pt.equity != null ? pt.equity : pt.cumulative)) || 0);
    const nwInvest = Math.round(Number(pt.netWorthInvest != null ? pt.netWorthInvest : pt.portfolioEquity) || 0);
    const nwGoals = Math.round(Number(pt.netWorthGoals != null ? pt.netWorthGoals : pt.cumulativeGoals) || 0);
    const nwCashEm = pt.netWorthCashEmergency != null
      ? Math.round(Number(pt.netWorthCashEmergency) || 0)
      : Math.round(nwVal - nwInvest - nwGoals);
    const deltaInfo = computeNetWorthDeltaInfo(list, idx);
    return `
      <div class="nw-readout-top">
        <div class="chart-readout-left">
          <span class="chart-readout-dot"></span>
          <span class="chart-readout-month" data-ro="nw-month">${escapeHtml(chartAxisLabel(pt, true))}</span>
        </div>
        <div class="nw-readout-main tabular">
          <strong class="nw-readout-total" data-ro="nw-total">${escapeHtml(maskOverviewMoney(formatRp(nwVal)))}</strong>
          <span class="nw-readout-delta ${deltaInfo.toneClass}" data-ro="nw-delta">${escapeHtml(deltaInfo.text)}</span>
        </div>
      </div>
      <div class="nw-readout-breakdown tabular" data-ro="nw-breakdown">
        <span>Investasi <strong data-ro="nw-invest">${escapeHtml(maskOverviewMoney(formatRpCompact(nwInvest)))}</strong></span>
        ${includeCashEm ? `
          <span class="nw-bd-dot" aria-hidden="true">•</span>
          <span>Kas &amp; Darurat <strong data-ro="nw-cashem">${escapeHtml(maskOverviewMoney(formatRpCompact(nwCashEm)))}</strong></span>
        ` : ''}
        <span class="nw-bd-dot" aria-hidden="true">•</span>
        <span>Target <strong data-ro="nw-goals">${escapeHtml(maskOverviewMoney(formatRpCompact(nwGoals)))}</strong></span>
      </div>
    `;
  }

  function updateNetWorthReadoutInPlace(elReadout, series, idx) {
    if (!elReadout || !Array.isArray(series) || !series[idx]) return;
    const includeCashEm = state.includeCashEmergencyInTotalAssets !== false;
    const elMonth = elReadout.querySelector('[data-ro="nw-month"]');
    const elCashEmCheck = elReadout.querySelector('[data-ro="nw-cashem"]');
    if (!elMonth || Boolean(elCashEmCheck) !== includeCashEm) {
      elReadout.innerHTML = renderNetWorthReadoutHtml(series, idx);
      return;
    }
    const pt = series[idx];
    const nwVal = Math.round(Number(pt.netWorth != null ? pt.netWorth : (pt.equity != null ? pt.equity : pt.cumulative)) || 0);
    const nwInvest = Math.round(Number(pt.netWorthInvest != null ? pt.netWorthInvest : pt.portfolioEquity) || 0);
    const nwGoals = Math.round(Number(pt.netWorthGoals != null ? pt.netWorthGoals : pt.cumulativeGoals) || 0);
    const nwCashEm = pt.netWorthCashEmergency != null
      ? Math.round(Number(pt.netWorthCashEmergency) || 0)
      : Math.round(nwVal - nwInvest - nwGoals);
    const deltaInfo = computeNetWorthDeltaInfo(series, idx);

    elMonth.textContent = chartAxisLabel(pt, true);
    const elTotal = elReadout.querySelector('[data-ro="nw-total"]');
    const elDelta = elReadout.querySelector('[data-ro="nw-delta"]');
    const elInv = elReadout.querySelector('[data-ro="nw-invest"]');
    const elCashEm = elReadout.querySelector('[data-ro="nw-cashem"]');
    const elGoals = elReadout.querySelector('[data-ro="nw-goals"]');
    if (elTotal) elTotal.textContent = maskOverviewMoney(formatRp(nwVal));
    if (elDelta) {
      elDelta.textContent = deltaInfo.text;
      elDelta.className = `nw-readout-delta ${deltaInfo.toneClass}`;
    }
    if (elInv) elInv.textContent = maskOverviewMoney(formatRpCompact(nwInvest));
    if (elCashEm) elCashEm.textContent = maskOverviewMoney(formatRpCompact(nwCashEm));
    if (elGoals) elGoals.textContent = maskOverviewMoney(formatRpCompact(nwGoals));
  }

  function updateNetWorthChartDOM(summary) {
    const series = (summary && summary.monthlySeries) || [];
    if (!series.length) return;
    const idx = Math.max(0, Math.min(series.length - 1, Number(state.selectedNetWorthChartIdx) || 0));
    state.selectedNetWorthChartIdx = idx;
    const elReadout = document.getElementById('networth-chart-readout');
    const elWrap = document.getElementById('networth-chart-wrap');
    updateNetWorthReadoutInPlace(elReadout, series, idx);

    if (!elWrap) return;
    const svg = elWrap.querySelector('svg.chart-svg');
    const cache = chartGeomCache.netWorth;
    if (!svg || !cache || !cache.points || cache.points.length !== series.length) {
      elWrap.innerHTML = renderNetWorthChartSVG(series, idx);
      return;
    }

    const prevIdx = cache.activeIdx;
    const sel = cache.points[idx];
    if (!sel) return;
    const selX = sel.x.toFixed(1);

    const activeCol = svg.querySelector('[data-role="nw-active-col"]');
    if (activeCol) activeCol.setAttribute('x', (sel.x - cache.colHalfW).toFixed(1));
    const activeLine = svg.querySelector('[data-role="nw-active-line"]');
    if (activeLine) {
      activeLine.setAttribute('x1', selX);
      activeLine.setAttribute('x2', selX);
    }

    if (prevIdx !== idx) {
      const prevTick = svg.querySelector(`[data-nw-tick-idx="${prevIdx}"]`);
      if (prevTick) prevTick.setAttribute('stroke', '#CBD5E1');
      const prevLbl = svg.querySelector(`[data-nw-label-idx="${prevIdx}"]`);
      if (prevLbl) {
        prevLbl.setAttribute('fill', '#64748B');
        prevLbl.setAttribute('font-weight', '500');
      }
    }
    const nextTick = svg.querySelector(`[data-nw-tick-idx="${idx}"]`);
    if (nextTick) nextTick.setAttribute('stroke', '#2563EB');
    const nextLbl = svg.querySelector(`[data-nw-label-idx="${idx}"]`);
    if (nextLbl) {
      nextLbl.setAttribute('fill', '#1D4ED8');
      nextLbl.setAttribute('font-weight', '700');
    }

    const halo = svg.querySelector('[data-role="nw-active-halo"]');
    if (halo) {
      halo.setAttribute('cx', selX);
      halo.setAttribute('cy', sel.y.toFixed(1));
    }
    const dot = svg.querySelector('[data-role="nw-active-dot"]');
    if (dot) {
      dot.setAttribute('cx', selX);
      dot.setAttribute('cy', sel.y.toFixed(1));
    }

    cache.activeIdx = idx;
  }

  function getFilteredAnalyticsSeries(summary) {
    const all = (summary && Array.isArray(summary.monthlySeries)) ? summary.monthlySeries : [];
    const period = (state.analytics && state.analytics.period) || 'all';
    if (period === '3m') return all.slice(-3);
    if (period === '6m') return all.slice(-6);
    if (period === '1y') return all.slice(-12);
    return all;
  }

  function renderAnalyticsReadoutHtml(pt) {
    if (!pt) return '';
    return `
      <div class="chart-readout-left">
        <span class="chart-readout-dot"></span>
        <span class="chart-readout-month" data-ro="month">${escapeHtml(chartAxisLabel(pt, true))}</span>
      </div>
      <div class="chart-readout-metrics tabular">
        <span class="chart-metric-item"><span class="chart-metric-lbl">Income</span><strong class="is-blue-slate" data-ro="income">${escapeHtml(maskAnalyticsMoney(formatRp(pt.income)))}</strong></span>
        <span class="chart-metric-sep is-always" aria-hidden="true"></span>
        <span class="chart-metric-item"><span class="chart-metric-lbl">Pengeluaran</span><strong class="is-muted" data-ro="expenses">${escapeHtml(maskAnalyticsMoney(formatRp(pt.expenses)))}</strong></span>
        <span class="chart-metric-sep is-always" aria-hidden="true"></span>
        <span class="chart-metric-item"><span class="chart-metric-lbl">Alokasi / Disisihkan</span><strong data-ro="invest">${escapeHtml(maskAnalyticsMoney(formatRp(pt.investedOnly)))}</strong></span>
      </div>
    `;
  }

  function updateAnalyticsReadoutInPlace(elReadout, pt) {
    if (!elReadout || !pt) return;
    const elMonth = elReadout.querySelector('[data-ro="month"]');
    if (!elMonth) {
      elReadout.innerHTML = renderAnalyticsReadoutHtml(pt);
      return;
    }
    elMonth.textContent = chartAxisLabel(pt, true);
    const elInc = elReadout.querySelector('[data-ro="income"]');
    const elExp = elReadout.querySelector('[data-ro="expenses"]');
    const elInv = elReadout.querySelector('[data-ro="invest"]');
    if (elInc) elInc.textContent = maskAnalyticsMoney(formatRp(pt.income));
    if (elExp) elExp.textContent = maskAnalyticsMoney(formatRp(pt.expenses));
    if (elInv) elInv.textContent = maskAnalyticsMoney(formatRp(pt.investedOnly));
  }

  function updateAnalyticsChartDOM(summary) {
    const series = getFilteredAnalyticsSeries(summary);
    if (!series.length) return;
    const idx = Math.max(0, Math.min(series.length - 1, Number(state.selectedAnalyticsChartIdx) || 0));
    state.selectedAnalyticsChartIdx = idx;
    const elReadout = document.getElementById('analytics-chart-readout');
    const elWrap = document.getElementById('analytics-chart-wrap');
    updateAnalyticsReadoutInPlace(elReadout, series[idx]);

    if (!elWrap) return;
    const svg = elWrap.querySelector('svg.chart-svg');
    const cache = chartGeomCache.analytics;
    if (!svg || !cache || !cache.centers || cache.centers.length !== series.length) {
      elWrap.innerHTML = renderMonthlyComparisonSVG(series, idx);
      return;
    }

    const prevIdx = cache.activeIdx;
    const selCx = cache.centers[idx];
    const selCxStr = selCx.toFixed(1);

    const activeCol = svg.querySelector('[data-role="active-col"]');
    if (activeCol) activeCol.setAttribute('x', (selCx - cache.colHalfW).toFixed(1));
    const activeLine = svg.querySelector('[data-role="active-line"]');
    if (activeLine) {
      activeLine.setAttribute('x1', selCxStr);
      activeLine.setAttribute('x2', selCxStr);
    }

    const setGroupBarFills = (gIdx, colors) => {
      const grp = svg.querySelector(`[data-bar-group="${gIdx}"]`);
      if (!grp) return;
      const rects = grp.querySelectorAll('rect');
      for (let bi = 0; bi < rects.length && bi < colors.length; bi++) {
        rects[bi].setAttribute('fill', colors[bi]);
      }
    };

    if (prevIdx !== idx) {
      setGroupBarFills(prevIdx, ['#CBD5E1', '#64748B', '#2563EB']);
      const prevTick = svg.querySelector(`[data-tick-idx="${prevIdx}"]`);
      if (prevTick) prevTick.setAttribute('stroke', '#CBD5E1');
      const prevLbl = svg.querySelector(`[data-label-idx="${prevIdx}"]`);
      if (prevLbl) {
        prevLbl.setAttribute('fill', '#64748B');
        prevLbl.setAttribute('font-weight', '500');
      }
    }
    setGroupBarFills(idx, ['#94A3B8', '#475569', '#1D4ED8']);
    const nextTick = svg.querySelector(`[data-tick-idx="${idx}"]`);
    if (nextTick) nextTick.setAttribute('stroke', '#2563EB');
    const nextLbl = svg.querySelector(`[data-label-idx="${idx}"]`);
    if (nextLbl) {
      nextLbl.setAttribute('fill', '#1D4ED8');
      nextLbl.setAttribute('font-weight', '700');
    }

    cache.activeIdx = idx;
  }

  function renderSimReadoutPlaceholderHtml() {
    return '<span class="sim-tooltip-placeholder">Sentuh atau geser grafik untuk melihat rincian per tahun</span>';
  }

  function renderSimReadoutHtml(pt) {
    if (!pt) return renderSimReadoutPlaceholderHtml();
    return `
      <div class="sim-tooltip-row sim-tooltip-row-top">
        <div class="sim-tooltip-head">
          <span class="chart-readout-dot is-emerald"></span>
          <span class="chart-readout-month" data-ro="year">Thn ${pt.year}</span>
        </div>
        <span class="sim-tooltip-item tabular"><span class="chart-metric-lbl">Aset</span><strong class="is-emerald-deep" data-ro="asset">${escapeHtml(maskSimMoney(formatSimRp(pt.asset)))}</strong></span>
      </div>
      <div class="sim-tooltip-row sim-tooltip-row-bottom tabular">
        <span class="sim-tooltip-item"><span class="chart-metric-lbl">Modal</span><strong class="is-blue-slate" data-ro="principal">${escapeHtml(maskSimMoney(formatSimRp(pt.principal)))}</strong></span>
        <span class="sim-tooltip-item"><span class="chart-metric-lbl">Profit</span><strong class="is-emerald" data-ro="profit">${escapeHtml(maskSimMoney('+' + formatSimRp(pt.profit)))}</strong></span>
      </div>
    `;
  }

  function updateSimReadoutInPlace(elReadout, pt) {
    if (!elReadout) return;
    const visible = Boolean(state.sim.isInspecting && pt);
    elReadout.classList.toggle('is-visible', visible);
    if (!visible) {
      if (!elReadout.querySelector('.sim-tooltip-placeholder')) {
        elReadout.innerHTML = renderSimReadoutPlaceholderHtml();
      }
      return;
    }
    const elYear = elReadout.querySelector('[data-ro="year"]');
    if (!elYear) {
      elReadout.innerHTML = renderSimReadoutHtml(pt);
      return;
    }
    elYear.textContent = `Thn ${pt.year}`;
    const elPrincipal = elReadout.querySelector('[data-ro="principal"]');
    const elProfit = elReadout.querySelector('[data-ro="profit"]');
    const elAsset = elReadout.querySelector('[data-ro="asset"]');
    if (elPrincipal) elPrincipal.textContent = maskSimMoney(formatSimRp(pt.principal));
    if (elProfit) elProfit.textContent = maskSimMoney('+' + formatSimRp(pt.profit));
    if (elAsset) elAsset.textContent = maskSimMoney(formatSimRp(pt.asset));
  }

  function updateSimChartOnlyDOM(summary) {
    const simParams = getEffectiveSimParams(summary);
    const proj = computeCompoundingProjection(simParams);
    const activeYr = (state.sim.selectedYear != null && state.sim.selectedYear >= 0 && state.sim.selectedYear <= simParams.years)
      ? state.sim.selectedYear
      : simParams.years;
    const activePt = proj.points[activeYr] || proj.points[proj.points.length - 1];
    const elReadout = document.getElementById('sim-chart-readout');
    const elWrap = document.getElementById('sim-chart-wrap');
    updateSimReadoutInPlace(elReadout, activePt);

    if (!elWrap) return;
    const svg = elWrap.querySelector('svg.chart-svg');
    const cache = chartGeomCache.sim;
    if (!svg || !cache || !cache.coords || cache.coords.length !== proj.points.length) {
      elWrap.innerHTML = renderCompoundingChartSVG(proj, activeYr);
      return;
    }

    const prevIdx = cache.activeIdx;
    const sel = cache.coords[activeYr];
    if (!sel) return;
    const selX = sel.x.toFixed(1);

    const activeLine = svg.querySelector('[data-role="active-line"]');
    if (activeLine) {
      activeLine.setAttribute('x1', selX);
      activeLine.setAttribute('x2', selX);
    }

    if (prevIdx !== activeYr) {
      const prevTick = svg.querySelector(`[data-tick-idx="${prevIdx}"]`);
      if (prevTick) prevTick.setAttribute('stroke', '#CBD5E1');
      const prevLbl = svg.querySelector(`[data-label-idx="${prevIdx}"]`);
      if (prevLbl) {
        prevLbl.setAttribute('fill', '#64748B');
        prevLbl.setAttribute('font-weight', '500');
      }
    }
    const nextTick = svg.querySelector(`[data-tick-idx="${activeYr}"]`);
    if (nextTick) nextTick.setAttribute('stroke', '#10B981');
    const nextLbl = svg.querySelector(`[data-label-idx="${activeYr}"]`);
    if (nextLbl) {
      nextLbl.setAttribute('fill', '#047857');
      nextLbl.setAttribute('font-weight', '700');
    }

    const pDot = svg.querySelector('[data-role="active-principal-dot"]');
    if (pDot) {
      pDot.setAttribute('cx', selX);
      pDot.setAttribute('cy', sel.yPrincipal.toFixed(1));
    }
    const aHalo = svg.querySelector('[data-role="active-asset-halo"]');
    if (aHalo) {
      aHalo.setAttribute('cx', selX);
      aHalo.setAttribute('cy', sel.yAsset.toFixed(1));
    }
    const aDot = svg.querySelector('[data-role="active-asset-dot"]');
    if (aDot) {
      aDot.setAttribute('cx', selX);
      aDot.setAttribute('cy', sel.yAsset.toFixed(1));
    }

    cache.activeIdx = activeYr;
  }

  let lastScrubHapticAt = 0;

  function triggerScrubHaptic() {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        const now = Date.now();
        if (now - lastScrubHapticAt < 30) return;
        lastScrubHapticAt = now;
        navigator.vibrate(2);
      }
    } catch (_) {}
  }

  // Smooth horizontal touch/pointer scrubbing bound on static outer wrapper (never on inner SVG)
  function bindChartScrub(wrapEl, onSelectIdx) {
    if (!wrapEl) return;
    wrapEl._onScrubSelect = onSelectIdx;
    if (wrapEl.dataset.scrubBound === '1') return;
    wrapEl.dataset.scrubBound = '1';

    const pickIdx = (clientX) => {
      const svg = wrapEl.querySelector('svg.chart-svg');
      if (!svg) return null;
      const totalPoints = Number(svg.dataset.scrubCount) || 0;
      if (totalPoints <= 0) return null;
      if (totalPoints === 1) return 0;

      const rect = svg.getBoundingClientRect();
      if (!rect.width) return null;
      const vbW = Number(svg.dataset.scrubVbw) || rect.width;
      const svgLeft = Number(svg.dataset.scrubLeft) || 0;
      const svgWidth = Number(svg.dataset.scrubWidth) || vbW;
      const scale = rect.width / vbW;
      const plotLeft = rect.left + svgLeft * scale;
      const plotWidth = Math.max(1, svgWidth * scale);
      const rawIdx = Math.round(((clientX - plotLeft) / plotWidth) * (totalPoints - 1));
      return Math.max(0, Math.min(totalPoints - 1, rawIdx));
    };

    const emitIdx = (idx, isTouch) => {
      if (idx === null || idx === undefined) return;
      const fn = wrapEl._onScrubSelect;
      if (typeof fn !== 'function') return;
      const changed = fn(idx);
      if (isTouch && changed) {
        triggerScrubHaptic();
      }
    };

    let activePointerId = null;
    let isPointerDown = false;
    let startX = 0;
    let startY = 0;
    let gestureLock = null; // 'x' | 'y' | null
    let pointerMoved = false;
    let lastTouchTime = 0;

    wrapEl.addEventListener('pointerdown', (e) => {
      if (e.isPrimary === false) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      activePointerId = e.pointerId;
      isPointerDown = true;
      startX = e.clientX;
      startY = e.clientY;
      gestureLock = e.pointerType === 'mouse' ? 'x' : null;
      pointerMoved = false;

      if (e.pointerType !== 'mouse') {
        lastTouchTime = Date.now();
      }

      if (typeof wrapEl.setPointerCapture === 'function') {
        try {
          wrapEl.setPointerCapture(e.pointerId);
        } catch (_) {}
      }

      if (e.pointerType === 'mouse') {
        emitIdx(pickIdx(e.clientX), false);
      }
    });

    wrapEl.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' && !isPointerDown) {
        if (Date.now() - lastTouchTime < 500) return;
        emitIdx(pickIdx(e.clientX), false);
        return;
      }

      if (!isPointerDown || (activePointerId !== null && e.pointerId !== activePointerId)) return;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!gestureLock && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
        if (Math.abs(dx) > Math.abs(dy)) {
          gestureLock = 'x';
        } else {
          gestureLock = 'y';
          if (typeof wrapEl.releasePointerCapture === 'function') {
            try {
              wrapEl.releasePointerCapture(e.pointerId);
            } catch (_) {}
          }
        }
      }

      if (gestureLock === 'x') {
        if (e.cancelable) e.preventDefault();
        pointerMoved = true;
        if (e.pointerType !== 'mouse') lastTouchTime = Date.now();
        emitIdx(pickIdx(e.clientX), e.pointerType !== 'mouse');
      }
    });

    const finishPointer = (e, isTapCandidate) => {
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      if (isPointerDown && isTapCandidate && !pointerMoved && gestureLock !== 'y' && e.pointerType !== 'mouse') {
        emitIdx(pickIdx(e.clientX), true);
      }
      if (typeof wrapEl.releasePointerCapture === 'function') {
        try {
          if (!wrapEl.hasPointerCapture || wrapEl.hasPointerCapture(e.pointerId)) {
            wrapEl.releasePointerCapture(e.pointerId);
          }
        } catch (_) {}
      }
      if (e.pointerType !== 'mouse') lastTouchTime = Date.now();
      isPointerDown = false;
      activePointerId = null;
      gestureLock = null;
      pointerMoved = false;
    };

    wrapEl.addEventListener('pointerup', (e) => finishPointer(e, true));
    wrapEl.addEventListener('pointercancel', (e) => finishPointer(e, false));

    // Touch fallback + non-passive horizontal scroll lock so mobile browsers never interrupt scrubbing
    let touchStartX = 0;
    let touchStartY = 0;
    let touchLock = null; // 'x' | 'y' | null
    let touchMoved = false;

    wrapEl.addEventListener('touchstart', (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      const t = e.touches[0];
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchLock = null;
      touchMoved = false;
      lastTouchTime = Date.now();
    }, { passive: false });

    wrapEl.addEventListener('touchmove', (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;
      if (!touchLock && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
        touchLock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      }
      if (touchLock === 'x') {
        if (e.cancelable) e.preventDefault();
        touchMoved = true;
        lastTouchTime = Date.now();
        emitIdx(pickIdx(t.clientX), true);
      }
    }, { passive: false });

    wrapEl.addEventListener('touchend', (e) => {
      if (!touchMoved && touchLock !== 'y' && typeof window.PointerEvent === 'undefined' && e.changedTouches && e.changedTouches.length === 1) {
        emitIdx(pickIdx(e.changedTouches[0].clientX), true);
      }
      touchLock = null;
      touchMoved = false;
      lastTouchTime = Date.now();
    }, { passive: true });

    wrapEl.addEventListener('touchcancel', () => {
      touchLock = null;
      touchMoved = false;
      lastTouchTime = Date.now();
    }, { passive: true });
  }

  function syncSimMoneyInputDisplay(inputEl, numericVal) {
    if (!inputEl) return;
    const prefixEl = inputEl.parentElement ? inputEl.parentElement.querySelector('.sim-money-prefix') : null;
    const isEditing = document.activeElement === inputEl;
    if (state.hideBalance && !isEditing) {
      if (prefixEl) prefixEl.hidden = true;
      inputEl.value = MASKED_SIM_NOMINAL;
    } else {
      if (prefixEl) prefixEl.hidden = false;
      inputEl.value = Math.max(0, Math.round(Number(numericVal) || 0)).toLocaleString('id-ID');
    }
  }

  function updateSimOutputsDOM(summary) {
    const curSummary = summary || computePortfolioSummary();
    const simParams = getEffectiveSimParams(curSummary);
    const proj = computeCompoundingProjection(simParams);
    const activeYr = (state.sim.selectedYear != null && state.sim.selectedYear >= 0 && state.sim.selectedYear <= simParams.years)
      ? state.sim.selectedYear
      : simParams.years;
    const activePt = proj.points[activeYr] || proj.points[proj.points.length - 1];

    const elInitialInput = document.getElementById('sim-initial-input');
    const elMonthlyInput = document.getElementById('sim-monthly-input');
    const elPrincipal = document.getElementById('sim-sum-principal');
    const elProfit = document.getElementById('sim-sum-profit');
    const elProfitPct = document.getElementById('sim-sum-profit-pct');
    const elFinal = document.getElementById('sim-sum-final');
    const elReadout = document.getElementById('sim-chart-readout');
    const elWrap = document.getElementById('sim-chart-wrap');
    const elReset = document.getElementById('sim-reset-btn');

    if (elInitialInput && document.activeElement !== elInitialInput) {
      syncSimMoneyInputDisplay(elInitialInput, simParams.initial);
    }
    if (elMonthlyInput && document.activeElement !== elMonthlyInput) {
      syncSimMoneyInputDisplay(elMonthlyInput, simParams.monthly);
    }

    if (elPrincipal) {
      const pFmt = maskSimMoney(formatSimRp(proj.totalPrincipal));
      elPrincipal.textContent = pFmt;
      elPrincipal.classList.toggle('is-long', pFmt.length >= 16);
      elPrincipal.classList.toggle('is-xlong', pFmt.length >= 19);
    }
    if (elProfit) {
      const prFmt = maskSimMoney('+' + formatSimRp(proj.totalProfit));
      elProfit.textContent = prFmt;
      elProfit.classList.toggle('is-long', prFmt.length >= 16);
      elProfit.classList.toggle('is-xlong', prFmt.length >= 19);
    }
    if (elProfitPct) {
      elProfitPct.textContent = formatSimBadgeText(proj.profitRatio, proj.multiple);
    }
    if (elFinal) {
      const fFmt = maskSimMoney(formatSimRp(proj.totalAsset));
      elFinal.textContent = fFmt;
      elFinal.classList.toggle('is-long', fFmt.length >= 16);
      elFinal.classList.toggle('is-xlong', fFmt.length >= 19);
    }
    if (elReadout) {
      updateSimReadoutInPlace(elReadout, activePt);
    }
    if (elWrap) {
      elWrap.innerHTML = renderCompoundingChartSVG(proj, activeYr);
    }
    if (elReset) {
      elReset.hidden = !simParams.isCustomized;
    }
  }

  function bindSimulationControls(summary) {
    const initialInput = document.getElementById('sim-initial-input');
    const monthlyInput = document.getElementById('sim-monthly-input');
    const yearsInput = document.getElementById('sim-years-input');
    const yearsRange = document.getElementById('sim-years-range');
    const cagrInput = document.getElementById('sim-cagr-input');
    const cagrRange = document.getElementById('sim-cagr-range');
    const resetBtn = document.getElementById('sim-reset-btn');

    if (!initialInput || !monthlyInput || !yearsInput || !yearsRange || !cagrInput || !cagrRange) return;

    const getSummary = () => computePortfolioSummary() || summary;

    const setRangePct = (rangeEl, val, min, max) => {
      const pct = Math.min(100, Math.max(0, ((val - min) / (max - min)) * 100));
      rangeEl.style.setProperty('--pct', pct.toFixed(1) + '%');
    };

    initialInput.addEventListener('focus', () => {
      const curParams = getEffectiveSimParams(getSummary());
      const prefixEl = initialInput.parentElement ? initialInput.parentElement.querySelector('.sim-money-prefix') : null;
      if (prefixEl) prefixEl.hidden = false;
      initialInput.value = curParams.initial.toLocaleString('id-ID');
    });
    initialInput.addEventListener('input', () => {
      const prefixEl = initialInput.parentElement ? initialInput.parentElement.querySelector('.sim-money-prefix') : null;
      if (prefixEl) prefixEl.hidden = false;
      const num = formatMoneyInputLive(initialInput);
      state.sim.customInitial = num;
      updateSimOutputsDOM(getSummary());
    });
    initialInput.addEventListener('blur', () => {
      const curSummary = getSummary();
      if (initialInput.value !== MASKED_SIM_NOMINAL && !initialInput.value.replace(/[^\d]/g, '')) {
        state.sim.customInitial = 0;
        updateSimOutputsDOM(curSummary);
      }
      syncSimMoneyInputDisplay(initialInput, getEffectiveSimParams(curSummary).initial);
    });

    monthlyInput.addEventListener('focus', () => {
      const curParams = getEffectiveSimParams(getSummary());
      const prefixEl = monthlyInput.parentElement ? monthlyInput.parentElement.querySelector('.sim-money-prefix') : null;
      if (prefixEl) prefixEl.hidden = false;
      monthlyInput.value = curParams.monthly.toLocaleString('id-ID');
    });
    monthlyInput.addEventListener('input', () => {
      const prefixEl = monthlyInput.parentElement ? monthlyInput.parentElement.querySelector('.sim-money-prefix') : null;
      if (prefixEl) prefixEl.hidden = false;
      const num = formatMoneyInputLive(monthlyInput);
      state.sim.customMonthly = num;
      updateSimOutputsDOM(getSummary());
    });
    monthlyInput.addEventListener('blur', () => {
      const curSummary = getSummary();
      if (monthlyInput.value !== MASKED_SIM_NOMINAL && !monthlyInput.value.replace(/[^\d]/g, '')) {
        state.sim.customMonthly = 0;
        updateSimOutputsDOM(curSummary);
      }
      syncSimMoneyInputDisplay(monthlyInput, getEffectiveSimParams(curSummary).monthly);
    });

    yearsRange.addEventListener('input', () => {
      const yr = Math.min(SIM_MAX_YEARS, Math.max(1, parseInt(yearsRange.value, 10) || 10));
      state.sim.years = yr;
      saveSimPrefs();
      if (state.sim.selectedYear != null && state.sim.selectedYear > yr) {
        state.sim.selectedYear = null;
      }
      yearsInput.value = String(yr);
      setRangePct(yearsRange, yr, 1, SIM_MAX_YEARS);
      updateSimOutputsDOM(getSummary());
    });

    yearsInput.addEventListener('input', () => {
      const digits = yearsInput.value.replace(/[^\d]/g, '');
      if (!digits) return;
      let yr = parseInt(digits, 10);
      if (yr > SIM_MAX_YEARS) {
        yr = SIM_MAX_YEARS;
        yearsInput.value = String(SIM_MAX_YEARS);
      }
      const clamped = Math.min(SIM_MAX_YEARS, Math.max(1, yr));
      state.sim.years = clamped;
      saveSimPrefs();
      if (state.sim.selectedYear != null && state.sim.selectedYear > clamped) {
        state.sim.selectedYear = null;
      }
      yearsRange.value = String(clamped);
      setRangePct(yearsRange, clamped, 1, SIM_MAX_YEARS);
      updateSimOutputsDOM(getSummary());
    });
    yearsInput.addEventListener('blur', () => {
      const yr = Math.min(SIM_MAX_YEARS, Math.max(1, parseInt(yearsInput.value.replace(/[^\d]/g, ''), 10) || 10));
      state.sim.years = yr;
      saveSimPrefs();
      yearsInput.value = String(yr);
      yearsRange.value = String(yr);
      setRangePct(yearsRange, yr, 1, SIM_MAX_YEARS);
      updateSimOutputsDOM(getSummary());
    });

    cagrRange.addEventListener('input', () => {
      const cg = Math.min(SIM_MAX_CAGR, Math.max(1, parseFloat(cagrRange.value) || 10));
      state.sim.cagr = cg;
      saveSimPrefs();
      cagrInput.value = Number.isInteger(cg) ? String(cg) : cg.toFixed(1).replace('.', ',');
      setRangePct(cagrRange, cg, 1, SIM_MAX_CAGR);
      updateSimOutputsDOM(getSummary());
    });

    cagrInput.addEventListener('input', () => {
      const norm = cagrInput.value.replace(',', '.').replace(/[^0-9.]/g, '');
      if (!norm || norm === '.') return;
      let cg = parseFloat(norm);
      if (!isFinite(cg)) return;
      if (cg > SIM_MAX_CAGR) {
        cg = SIM_MAX_CAGR;
        cagrInput.value = String(SIM_MAX_CAGR);
      }
      const clamped = Math.min(SIM_MAX_CAGR, Math.max(1, Math.round(cg * 10) / 10));
      state.sim.cagr = clamped;
      saveSimPrefs();
      cagrRange.value = String(clamped);
      setRangePct(cagrRange, clamped, 1, SIM_MAX_CAGR);
      updateSimOutputsDOM(getSummary());
    });
    cagrInput.addEventListener('blur', () => {
      const norm = cagrInput.value.replace(',', '.').replace(/[^0-9.]/g, '');
      const parsed = parseFloat(norm);
      const cg = isFinite(parsed) ? Math.min(SIM_MAX_CAGR, Math.max(1, Math.round(parsed * 10) / 10)) : 10;
      state.sim.cagr = cg;
      saveSimPrefs();
      cagrInput.value = Number.isInteger(cg) ? String(cg) : cg.toFixed(1).replace('.', ',');
      cagrRange.value = String(cg);
      setRangePct(cagrRange, cg, 1, SIM_MAX_CAGR);
      updateSimOutputsDOM(getSummary());
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        const curSummary = getSummary();
        state.sim.years = 10;
        state.sim.cagr = 10;
        saveSimPrefs();
        state.sim.customInitial = null;
        state.sim.customMonthly = null;
        state.sim.selectedYear = null;
        state.sim.isInspecting = false;
        const defs = getDefaultSimParams(curSummary);
        syncSimMoneyInputDisplay(initialInput, defs.initial);
        syncSimMoneyInputDisplay(monthlyInput, defs.monthly);
        yearsInput.value = '10';
        yearsRange.value = '10';
        cagrInput.value = '10';
        cagrRange.value = '10';
        setRangePct(yearsRange, 10, 1, SIM_MAX_YEARS);
        setRangePct(cagrRange, 10, 1, SIM_MAX_CAGR);
        updateSimOutputsDOM(curSummary);
      });
    }
  }

  function computeHomeHeroCashflowSummary() {
    const months = Array.isArray(state.months) ? state.months : [];
    if (months.length === 0) {
      return {
        hasMonth: false,
        monthShort: '',
        income: 0,
        allocated: 0,
        allocatedRate: 0,
        totalExpenses: 0
      };
    }

    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    const currentMonthObj = months.find((m) => {
      const rmy = resolveMonthYear(m);
      return rmy.year === curYear && rmy.month === curMonth;
    });
    const targetMonthObj = currentMonthObj || months[months.length - 1];
    const rmy = resolveMonthYear(targetMonthObj);
    const monthShort = MONTH_SHORT_NAMES[rmy.month - 1] || '';
    const met = computeMonthMetrics(targetMonthObj);

    const income = Math.max(0, Math.round(Number(met.totalIncome) || 0));
    const allocated = Math.max(0, Math.round(Number(met.totalInvested) || 0));
    const allocatedRate = income > 0 && Number.isFinite(allocated / income)
      ? allocated / income
      : 0;
    const totalExpenses = Math.max(0, Math.round(Number(met.totalExpenses) || 0));

    return {
      hasMonth: true,
      monthShort,
      income,
      allocated,
      allocatedRate,
      totalExpenses
    };
  }

  function renderOverview() {
    const root = document.getElementById('view-overview');
    const summary = computePortfolioSummary();
    const heroCashflow = computeHomeHeroCashflowSummary();
    const series = summary.monthlySeries;
    if (state.selectedNetWorthChartIdx == null || state.selectedNetWorthChartIdx >= series.length) {
      state.selectedNetWorthChartIdx = Math.max(0, series.length - 1);
    }
    const activeNetWorthPoint = series[state.selectedNetWorthChartIdx];

    const fxPillText = state.fx.rate
      ? `1 USD ≈ ${formatRp(state.fx.rate)}`
      : (state.fx.loading ? '1 USD ≈ Memuat...' : '1 USD • Offline');

    const monthSuffix = heroCashflow.hasMonth && heroCashflow.monthShort
      ? ` (${heroCashflow.monthShort})`
      : '';
    const incomeText = maskOverviewMoney(formatRp(heroCashflow.income));
    const allocatedText = maskOverviewMoney(formatRp(heroCashflow.allocated));
    const allocatedPctText = formatPct(heroCashflow.allocatedRate);
    const expenseText = maskOverviewMoney(formatRp(heroCashflow.totalExpenses));
    const getHeroMetaSizeClass = (text) => {
      const len = String(text || '').length;
      if (len >= 15) return 'is-xlong';
      if (len >= 13) return 'is-long';
      return '';
    };
    const includeCashEmergency = state.includeCashEmergencyInTotalAssets !== false;
    const heroAmountText = maskOverviewMoney(formatRp(summary.totalPortfolio));

    const totalPnl = summary.totalAssetPnl || computeTotalAssetPnl(
      summary.totalPortfolio,
      summary.totalModalAll,
      summary.totalInvestmentModalIdr,
      summary.pureInvestmentPnlIdr
    );
    const pnlArrow = totalPnl.arrow;
    const pnlClass = totalPnl.isProfit ? 'is-profit' : 'is-loss';
    const pnlNominalDisplay = state.hideBalance ? 'Rp •••••••' : totalPnl.nominalText;
    const pnlPctDisplay = totalPnl.pctText;

    const eyeIconSvg = state.hideBalance
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';

    root.innerHTML = `
      <div class="stack-md">
        <!-- Clean White Hero Fintech Card (Gotrade Style) -->
        <section class="hero-card" data-onboarding-target="home-networth">
          <div class="hero-top">
            <div class="hero-title-row">
              <span class="hero-icon-box" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>
              </span>
              <div class="hero-title-stack">
                <span class="hero-label">Total Aset</span>
                ${!includeCashEmergency ? '<span class="hero-scope-note">Tanpa Kas &amp; Darurat</span>' : ''}
              </div>
            </div>
            <button type="button" class="hero-fx-pill tabular" data-action="refresh-fx" title="Ketuk untuk perbarui kurs USD/IDR">
              <span>${escapeHtml(fxPillText)}</span>
            </button>
          </div>

          <div class="hero-amount-row">
            <div class="hero-amount tabular">${escapeHtml(heroAmountText)}</div>
            <button type="button" class="hero-eye-btn" data-action="toggle-hide-balance"
              aria-pressed="${state.hideBalance ? 'true' : 'false'}"
              aria-label="${state.hideBalance ? 'Tampilkan saldo' : 'Sembunyikan saldo'}"
              title="${state.hideBalance ? 'Tampilkan saldo' : 'Sembunyikan saldo'}">
              ${eyeIconSvg}
            </button>
          </div>

          <div class="hero-pnl-row">
            <div class="hero-pnl-pill ${pnlClass} tabular" title="Total PnL terhadap Total Modal Investasi">
              <span class="hero-pnl-arrow" aria-hidden="true">${pnlArrow}</span>
              <span>${escapeHtml(pnlNominalDisplay)} (${escapeHtml(pnlPctDisplay)})</span>
              <span class="hero-pnl-sep" aria-hidden="true">•</span>
              <span class="hero-pnl-label">Total PnL</span>
            </div>
          </div>

          <div class="hero-meta-row">
            <div class="hero-meta-item">
              <span class="hero-meta-label">Pemasukan${escapeHtml(monthSuffix)}</span>
              <span class="hero-meta-value is-income ${getHeroMetaSizeClass(incomeText)} tabular" title="${escapeHtml(incomeText)}">${escapeHtml(incomeText)}</span>
            </div>
            <div class="hero-meta-item">
              <span class="hero-meta-label">Alokasi Dana${escapeHtml(monthSuffix)}</span>
              <div class="hero-meta-value-group">
                <span class="hero-meta-value is-blue ${getHeroMetaSizeClass(allocatedText)} tabular" title="${escapeHtml(allocatedText)}">${escapeHtml(allocatedText)}</span>
                <span class="hero-meta-pct-pill tabular" title="Rasio alokasi dana terhadap pemasukan">${escapeHtml(allocatedPctText)}</span>
              </div>
            </div>
            <div class="hero-meta-item">
              <span class="hero-meta-label">Pengeluaran${escapeHtml(monthSuffix)}</span>
              <span class="hero-meta-value is-expense ${getHeroMetaSizeClass(expenseText)} tabular" title="${escapeHtml(expenseText)}">${escapeHtml(expenseText)}</span>
            </div>
          </div>
        </section>

        <!-- Portfolio Instruments Breakdown -->
        <section class="card" data-onboarding-target="portfolio-card">
          <div class="section-head section-head-wrap">
            <h2 class="section-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>
              Rincian Portofolio &amp; Dana Darurat
            </h2>
            <button type="button"
              class="zero-toggle-btn ${state.hideZeroInstruments ? 'is-active' : ''}"
              data-action="toggle-hide-zero-instruments"
              role="switch"
              aria-checked="${state.hideZeroInstruments ? 'true' : 'false'}"
              title="Sembunyikan kartu yang masih bernilai Rp 0">
              <span class="zero-toggle-track" aria-hidden="true"><span class="zero-toggle-thumb"></span></span>
              <span class="zero-toggle-label">Sembunyikan Rp 0</span>
            </button>
          </div>
          ${(() => {
            const getSafeAmount = (inst) => {
              const n = Number(inst && inst.amount);
              return Number.isFinite(n) ? Math.round(n) : 0;
            };
            const isZeroInstrument = (inst) => {
              if (!inst) return false;
              const amt = getSafeAmount(inst);
              if (inst.isCash || inst.type === 'cash') return amt === 0;
              return amt <= 0;
            };

            // Grup 1: Kas & Dana Darurat (Dana Darurat + Sisa Kas)
            const emSum = summary.emergencySummary;
            const emTotalIdr = emSum && Number.isFinite(Number(emSum.totalIdr)) ? Math.round(Number(emSum.totalIdr)) : 0;
            const danaDaruratCard = {
              name: 'Dana Darurat',
              type: 'emergency',
              amount: emTotalIdr,
              color: (emSum && emSum.color) || getCategoryColor({ name: 'Dana Darurat', type: 'emergency' }),
              isUnifiedEmergency: true,
              emergencySubLabel: (emSum && emSum.subLabel) ? emSum.subLabel : 'IDR'
            };

            const existingCashInst = (summary.instruments || []).find((inst) => inst && (inst.isCash || inst.type === 'cash'));
            const cashAmt = existingCashInst
              ? getSafeAmount(existingCashInst)
              : (Number.isFinite(Number(summary.totalCashWithInitial)) ? Math.round(Number(summary.totalCashWithInitial)) : 0);
            const sisaKasCard = existingCashInst || {
              name: 'Sisa Kas',
              type: 'cash',
              amount: cashAmt,
              color: cashAmt < 0 ? '#EF4444' : '#10B981',
              isCash: true,
              isDeficit: cashAmt < 0
            };

            const cashEmergencyCards = [danaDaruratCard, sisaKasCard];
            const cashEmergencySubtotal = emTotalIdr + cashAmt;
            const visibleCashEmergency = state.hideZeroInstruments
              ? cashEmergencyCards.filter((inst) => !isZeroInstrument(inst))
              : cashEmergencyCards;

            // Grup 2: Portofolio Investasi
            const investmentCards = (summary.instruments || []).filter(
              (inst) => inst && !isEmergencyCategoryInstrument(inst) && !inst.isCash && inst.type !== 'cash'
            );
            const existingKeys = new Set(
              investmentCards.map((inst) => canonicalInstrumentKey(inst.name).toLowerCase())
            );
            STANDARD_HOME_INVESTMENT_NAMES.forEach((stdName) => {
              const key = canonicalInstrumentKey(stdName).toLowerCase();
              if (!existingKeys.has(key)) {
                investmentCards.push({
                  name: stdName,
                  type: 'investment',
                  amount: 0,
                  color: getCategoryColor({ name: stdName, type: 'investment' }),
                  isZeroPlaceholder: true
                });
                existingKeys.add(key);
              }
            });

            const investmentSubtotal = investmentCards.reduce((sum, inst) => sum + Math.max(0, getSafeAmount(inst)), 0);
            const visibleInvestments = state.hideZeroInstruments
              ? investmentCards.filter((inst) => !isZeroInstrument(inst))
              : investmentCards;

            visibleInvestments.sort((a, b) => {
              const zeroA = isZeroInstrument(a) ? 1 : 0;
              const zeroB = isZeroInstrument(b) ? 1 : 0;
              if (zeroA !== zeroB) return zeroA - zeroB;
              return String(a.name || '').localeCompare(String(b.name || ''), 'id', { sensitivity: 'base' });
            });

            // Always render instrument-groups so Target Keuangan remains accessible even when Sembunyikan Rp 0 hides zero instruments

            const safeTotalPortfolio = (Number.isFinite(Number(summary.totalPortfolio)) && Number(summary.totalPortfolio) > 0)
              ? Number(summary.totalPortfolio)
              : 0;

            const renderInstrumentCard = (inst, opts = {}) => {
              const isExcludedFromTotal = Boolean(opts.isExcludedFromTotal);
              const safeAmt = getSafeAmount(inst);
              const ratio = !isExcludedFromTotal && safeTotalPortfolio > 0 ? (safeAmt / safeTotalPortfolio) : 0;
              const isUnifiedEm = Boolean(inst.isUnifiedEmergency);
              const isInvAsset = isPortfolioInvestmentAsset(inst);
              const isClickableAsset = isUnifiedEm || isInvAsset || (window.AssetJournalStore && window.AssetJournalStore.isSupportedAssetName(inst.name));
              const isMutedZero = !inst.isCash && inst.type !== 'cash' && isZeroInstrument(inst);
              const baseCardClass = inst.isCash
                ? (inst.isDeficit ? 'instrument-card is-cash is-deficit' : 'instrument-card is-cash')
                : (isClickableAsset
                  ? (isMutedZero ? 'instrument-card is-investment is-muted' : 'instrument-card is-investment')
                  : (isMutedZero ? 'instrument-card is-muted' : 'instrument-card'));
              const cardClass = isExcludedFromTotal ? `${baseCardClass} is-excluded-total` : baseCardClass;
              const primaryValStr = maskOverviewMoney(formatRp(safeAmt));
              const valLenClass = primaryValStr.length >= 15 ? 'is-xlong' : (primaryValStr.length >= 13 ? 'is-long' : '');
              const arrowIconHtml = isClickableAsset
                ? '<span class="instrument-arrow" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg></span>'
                : '';
              const pctChipHtml = isExcludedFromTotal
                ? '<span class="pct-chip is-excluded tabular" title="Tidak dihitung dalam Total Aset">—</span>'
                : `<span class="pct-chip tabular">${escapeHtml(formatPct(ratio))}</span>`;
              return `
                <div class="${cardClass}"${isClickableAsset ? ` role="button" tabindex="0" data-action="open-asset-detail" data-asset-name="${escapeHtml(inst.name)}"` : ''}>
                  <div class="instrument-top">
                    <span class="instrument-name">${escapeHtml(inst.name)}</span>
                    <div class="instrument-top-right">
                      ${arrowIconHtml}
                      <span class="instrument-dot" style="background:${inst.color}"></span>
                    </div>
                  </div>
                  <div class="instrument-bottom">
                    ${isUnifiedEm ? `
                      <div class="instrument-val-stack">
                        <span class="instrument-val ${valLenClass} tabular">${escapeHtml(primaryValStr)}</span>
                        <span class="instrument-sub-val">${escapeHtml(inst.emergencySubLabel)}</span>
                      </div>
                    ` : (inst.btcLiveMeta && inst.btcLiveMeta.hasActivePosition ? `
                      <div class="instrument-val-stack">
                        <span class="instrument-val ${valLenClass} tabular">${escapeHtml(primaryValStr)}</span>
                        ${(() => {
                          const plPct = (inst.btcLiveMeta.unrealizedPlPct || 0) * 100;
                          const isNeg = inst.btcLiveMeta.unrealizedPlIdr < 0;
                          const isPos = inst.btcLiveMeta.unrealizedPlIdr > 0;
                          const arrow = isNeg ? '▼' : '▲';
                          const sign = isPos ? '+' : (isNeg ? '-' : '');
                          const cls = isNeg ? 'is-neg' : (isPos ? 'is-pos' : 'is-flat');
                          const pctStr = Math.abs(plPct).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
                          return `<span class="instrument-pl-sub ${cls} tabular">${arrow} ${sign}${pctStr}%</span>`;
                        })()}
                      </div>
                    ` : `
                      <span class="instrument-val ${valLenClass} tabular">${escapeHtml(primaryValStr)}</span>
                    `)}
                    ${pctChipHtml}
                  </div>
                </div>
              `;
            };

            const goalsSum = summary.goalsSummary || computeFinancialGoalsSummary();
            const activeGoals = Array.isArray(goalsSum.active) ? goalsSum.active : [];
            const historyGoals = Array.isArray(goalsSum.history) ? goalsSum.history : [];
            const activeGoalsSubtotal = Math.round(Number(goalsSum.totalActiveValue) || 0);

            const renderGoalCard = (g) => {
              const plan = g.plan || computeGoalPlanMetrics(g);
              const pctText = `${Math.round(plan.progressPct * 10) / 10}%`.replace('.', ',');
              const pctBarWidth = Math.max(0, Math.min(100, plan.progressPct));
              const collectedDisp = maskOverviewMoney(formatRpCompact(g.currentValue));
              const targetDisp = maskOverviewMoney(formatRpCompact(g.targetAmount));
              const routineVal = isYieldGoalInstrument(g.instrument) && g.expectedReturnPct > 0 && plan.rdpuRoutineDeposit < plan.routineDeposit
                ? plan.rdpuRoutineDeposit
                : plan.routineDeposit;
              const routineText = plan.remainingAmount <= 0 && g.targetAmount > 0
                ? 'Target tercapai'
                : `${maskOverviewMoney(formatRpCompact(routineVal))}/${plan.routineUnit}`;
              const instBadge = getGoalInstrumentLabel(g.instrument);
              const instClass = getGoalInstrumentBadgeClass(g.instrument);
              const isAchieved = plan.remainingAmount <= 0 && g.targetAmount > 0;
              return `
                <div class="goal-card ${isAchieved ? 'is-achieved' : ''}" role="button" tabindex="0"
                  data-action="open-goal-detail" data-goal-id="${escapeHtml(g.id)}">
                  <div class="goal-card-top">
                    <span class="goal-card-name">${escapeHtml(g.name)}</span>
                    <div class="goal-card-badges">
                      <span class="goal-inst-badge ${instClass}">${instBadge}</span>
                    </div>
                  </div>
                  <div class="goal-card-amounts tabular">
                    <span class="goal-card-collected">${escapeHtml(collectedDisp)}</span>
                    <span class="goal-card-sep">/</span>
                    <span class="goal-card-target">${escapeHtml(targetDisp)}</span>
                    <span class="goal-card-pct">${escapeHtml(pctText)}</span>
                  </div>
                  <div class="goal-progress-track" aria-hidden="true">
                    <div class="goal-progress-fill ${isAchieved ? 'is-achieved' : ''}" style="width:${pctBarWidth.toFixed(1)}%"></div>
                  </div>
                  <div class="goal-card-foot tabular">
                    <span class="goal-card-routine">${escapeHtml(routineText)}</span>
                    <span class="goal-card-time">${escapeHtml(plan.remainingTimeLabel)}</span>
                  </div>
                </div>
              `;
            };

            const showCashEmergencyGroup = visibleCashEmergency.length > 0 || !includeCashEmergency;

            return `
            <div class="instrument-groups">
              ${showCashEmergencyGroup ? `
                <div class="instrument-group ${!includeCashEmergency ? 'is-excluded-group' : ''}" data-onboarding-target="cash-emergency">
                  <div class="instrument-group-head">
                    <span class="instrument-group-title">
                      <span class="instrument-group-badge is-emergency" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                      </span>
                      <span>Kas &amp; Dana Darurat</span>
                    </span>
                    <span class="instrument-group-subtotal ${!includeCashEmergency ? 'is-excluded' : ''} tabular" title="${includeCashEmergency ? 'Termasuk dalam Total Aset' : 'Tidak dihitung dalam Total Aset'}">${escapeHtml(maskOverviewMoney(formatRp(cashEmergencySubtotal)))}</span>
                  </div>
                  <div class="instrument-group-subbar">
                    <button type="button"
                      class="zero-toggle-btn ${includeCashEmergency ? 'is-active' : ''}"
                      data-action="toggle-include-cash-emergency"
                      role="switch"
                      aria-checked="${includeCashEmergency ? 'true' : 'false'}"
                      title="Hitung atau kecualikan saldo Kas &amp; Dana Darurat dari Total Aset">
                      <span class="zero-toggle-track" aria-hidden="true"><span class="zero-toggle-thumb"></span></span>
                      <span class="zero-toggle-label">Hitung ke Total Aset</span>
                    </button>
                    ${!includeCashEmergency ? '<span class="instrument-excluded-note">Di luar Total Aset</span>' : ''}
                  </div>
                  ${visibleCashEmergency.length ? `
                    <div class="instrument-grid is-two-col">
                      ${visibleCashEmergency.map((inst) => renderInstrumentCard(inst, { isExcludedFromTotal: !includeCashEmergency })).join('')}
                    </div>
                  ` : `
                    <div class="goal-empty-strip">
                      <span>Saldo Kas &amp; Dana Darurat saat ini Rp 0 (disembunyikan).</span>
                    </div>
                  `}
                </div>
              ` : ''}
              ${visibleInvestments.length ? `
                <div class="instrument-group" data-onboarding-target="portfolio-overview">
                  <div class="instrument-group-head">
                    <span class="instrument-group-title">
                      <span class="instrument-group-badge is-investment" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
                      </span>
                      <span>Portofolio Investasi</span>
                    </span>
                    <span class="instrument-group-subtotal tabular">${escapeHtml(maskOverviewMoney(formatRp(investmentSubtotal)))}</span>
                  </div>
                  <div class="instrument-grid">
                    ${visibleInvestments.map((inst) => renderInstrumentCard(inst)).join('')}
                  </div>
                </div>
              ` : ''}
              <div class="instrument-group" data-onboarding-target="goals">
                <div class="instrument-group-head">
                  <span class="instrument-group-title">
                    <span class="instrument-group-badge is-goal" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>
                    </span>
                    <span>Target Keuangan</span>
                  </span>
                  <div class="goal-group-head-right">
                    <span class="instrument-group-subtotal tabular">${escapeHtml(maskOverviewMoney(formatRp(activeGoalsSubtotal)))}</span>
                    <button type="button" class="btn-add-goal-mini" data-action="add-goal">+ Target</button>
                  </div>
                </div>
                ${activeGoals.length ? `
                  <div class="goal-cards-grid">
                    ${activeGoals.map(renderGoalCard).join('')}
                  </div>
                ` : `
                  <div class="goal-empty-strip">
                    <span>Belum ada target aktif. Mulai sisihkan dana untuk tujuan spesifik (nikah, motor, liburan, dll).</span>
                  </div>
                `}
                ${historyGoals.length ? `
                  <div class="goal-history-link-row">
                    <button type="button" class="goal-history-link-btn" data-action="open-goal-history">
                      Riwayat Target Selesai (${historyGoals.length}) &rsaquo;
                    </button>
                  </div>
                ` : ''}
              </div>
            </div>
            `;
          })()}
        </section>

        <!-- Minimalist Net Worth Growth Chart (Total Aset) -->
        <section class="card chart-card" data-onboarding-target="networth-chart" aria-label="Grafik Pertumbuhan Kekayaan Bersih">
          <div class="chart-header">
            <h2 class="section-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
              Grafik Pertumbuhan Kekayaan Bersih
            </h2>
            <div class="chart-legend">
              ${(() => {
                const st = getChartStepForView('view-overview', series.length);
                return st > 1 ? `<span class="chart-step-chip">Interval ${st} bln</span>` : '';
              })()}
              <span class="legend-item"><span class="legend-line-solid is-blue"></span>Total Aset</span>
            </div>
          </div>

          ${activeNetWorthPoint ? `
            <div id="networth-chart-readout" class="chart-readout is-networth">
              ${renderNetWorthReadoutHtml(series, state.selectedNetWorthChartIdx)}
            </div>
          ` : ''}

          <div id="networth-chart-wrap" class="chart-wrap is-scrubbable">
            ${renderNetWorthChartSVG(series, state.selectedNetWorthChartIdx)}
          </div>
        </section>
      </div>
    `;

    const nwWrap = document.getElementById('networth-chart-wrap');
    bindChartScrub(nwWrap, (idx) => {
      if (idx === state.selectedNetWorthChartIdx) return false;
      state.selectedNetWorthChartIdx = idx;
      updateNetWorthChartDOM(summary);
      return true;
    });
    if (nwWrap) {
      nwWrap.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || e.buttons !== 0) return;
        const hit = e.target && e.target.closest ? e.target.closest('[data-networth-chart-idx]') : null;
        if (!hit) return;
        const idx = Number(hit.dataset.networthChartIdx);
        if (!Number.isInteger(idx) || idx === state.selectedNetWorthChartIdx) return;
        state.selectedNetWorthChartIdx = idx;
        updateNetWorthChartDOM(summary);
      });
    }
  }

  function renderDailyExpensesCard(month, met) {
    const dailyList = Array.isArray(month.dailyExpenses) ? month.dailyExpenses : [];
    const grouped = new Map();
    dailyList.forEach((item) => {
      const key = item.date || getDefaultDailyDate(month);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(item);
    });

    const sortedDates = Array.from(grouped.keys()).sort((a, b) => b.localeCompare(a));
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const resolved = resolveMonthYear(month);
    const isCurrentCalendarMonth = (resolved.year === now.getFullYear() && resolved.month === (now.getMonth() + 1));

    const isExpanded = Boolean(state.expandedDailyMonths[month.id]);
    let visibleDates = [];
    let showTodayEmpty = false;
    let hiddenCount = 0;

    if (sortedDates.length > 0) {
      if (isCurrentCalendarMonth) {
        const hasToday = grouped.has(todayStr);
        if (isExpanded) {
          visibleDates = sortedDates;
          hiddenCount = hasToday ? (sortedDates.length - 1) : sortedDates.length;
        } else if (hasToday) {
          visibleDates = [todayStr];
          hiddenCount = sortedDates.length - 1;
        } else {
          visibleDates = [];
          showTodayEmpty = true;
          hiddenCount = sortedDates.length;
        }
      } else {
        const DAILY_COLLAPSED_LIMIT = 1;
        hiddenCount = Math.max(0, sortedDates.length - DAILY_COLLAPSED_LIMIT);
        visibleDates = (!isExpanded && hiddenCount > 0)
          ? sortedDates.slice(0, DAILY_COLLAPSED_LIMIT)
          : sortedDates;
      }
    }

    const hasMoreDates = hiddenCount > 0;
    const todayParts = showTodayEmpty ? formatDailyDateParts(todayStr) : null;

    return `
      <section class="daily-card" ${month.id === state.selectedMonthId ? 'data-onboarding-target="daily-expenses"' : ''} aria-label="Pengeluaran Harian ${escapeHtml(month.label)}">
        <div class="daily-card-head">
          <div class="daily-head-left">
            <span class="daily-head-title">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              PENGELUARAN HARIAN
            </span>
            <span class="daily-head-sub">
              ${met.totalDailyExpenses > 0
                ? `Total <strong style="color:var(--danger)" class="tabular">-${escapeHtml(formatRp(met.totalDailyExpenses))}</strong> • Potong Sisa Kas`
                : 'Otomatis memotong dari Sisa Kas'}
            </span>
          </div>
          <div class="daily-head-right">
            <button class="daily-btn-add" data-action="add-daily" data-month-id="${escapeHtml(month.id)}">+ Tambah</button>
          </div>
        </div>

        ${sortedDates.length ? `
          <div class="daily-groups">
            ${showTodayEmpty && todayParts ? `
              <div class="daily-group daily-group-today-empty">
                <div class="daily-group-head">
                  <div class="daily-date-left">
                    <span class="daily-date-num tabular">${escapeHtml(todayParts.day)}</span>
                    <div class="daily-date-meta">
                      <span class="daily-date-my tabular">${escapeHtml(todayParts.monthYear)}</span>
                      ${todayParts.weekday ? `<span class="daily-weekday-pill">${escapeHtml(todayParts.weekday)}</span>` : ''}
                    </div>
                  </div>
                  <span class="daily-group-total is-zero tabular">Rp 0</span>
                </div>
                <div class="daily-today-empty-row">Belum ada pengeluaran hari ini</div>
              </div>
            ` : ''}
            ${visibleDates.map((dateStr) => {
              const items = grouped.get(dateStr).slice().reverse();
              const dayTotal = items.reduce((s, it) => s + (Number(it.amount) || 0), 0);
              const parts = formatDailyDateParts(dateStr);
              return `
                <div class="daily-group">
                  <div class="daily-group-head">
                    <div class="daily-date-left">
                      <span class="daily-date-num tabular">${escapeHtml(parts.day)}</span>
                      <div class="daily-date-meta">
                        <span class="daily-date-my tabular">${escapeHtml(parts.monthYear)}</span>
                        ${parts.weekday ? `<span class="daily-weekday-pill">${escapeHtml(parts.weekday)}</span>` : ''}
                      </div>
                    </div>
                    <span class="daily-group-total tabular">${escapeHtml(formatRp(dayTotal))}</span>
                  </div>
                  <div class="daily-rows">
                    ${items.map((item) => {
                      const dotColor = getDailyCategoryColor(item.category);
                      return `
                        <div class="daily-row" data-action="edit-daily"
                          data-month-id="${escapeHtml(month.id)}" data-daily-id="${escapeHtml(item.id)}">
                          <div class="daily-row-left">
                            <span class="daily-cat-dot" style="background:${dotColor}"></span>
                            <div class="daily-row-info">
                              <span class="daily-row-cat">${escapeHtml(item.category || 'Lainnya')}</span>
                              ${item.note ? `<span class="daily-row-note">${escapeHtml(item.note)}</span>` : ''}
                            </div>
                          </div>
                          <span class="daily-row-amount tabular">${escapeHtml(formatRp(item.amount))}</span>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          ${hasMoreDates ? `
            <div class="daily-more-wrap">
              <button type="button" class="daily-more-btn" data-action="toggle-daily-expand" data-month-id="${escapeHtml(month.id)}" aria-expanded="${isExpanded ? 'true' : 'false'}">
                <span>${isExpanded ? (isCurrentCalendarMonth ? 'Tampilkan Hari Ini Saja' : 'Tampilkan Lebih Sedikit') : `Lainnya (${hiddenCount} hari sebelumnya)`}</span>
                <svg class="daily-more-icon ${isExpanded ? 'is-up' : ''}" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
            </div>
          ` : ''}
        ` : `
          <div class="daily-empty">
            <p>Belum ada pengeluaran harian tercatat di bulan ini.</p>
            <button class="btn-secondary" data-action="add-daily" data-month-id="${escapeHtml(month.id)}">+ Catat Pengeluaran Pertama</button>
          </div>
        `}
      </section>
    `;
  }

  function getKpiValSizeClass(formattedRp) {
    const len = String(formattedRp || '').length;
    if (len >= 15) return 'is-xlong';
    if (len >= 13) return 'is-long';
    return '';
  }

  function renderMonthCard(month) {
    const met = computeMonthMetrics(month);
    const funds = computeMonthAvailableFunds(month);
    const selSlice = state.selectedSlices[month.id] || null;
    const cumulativeCashThruMonth = funds.accumulatedPriorCash + Math.round(met.netCash || 0);
    let netClass = '';
    let netStatus = 'Seimbang';
    if (met.netCash > 0) {
      netClass = 'surplus';
      netStatus = 'Surplus';
    } else if (met.netCash < 0) {
      if (cumulativeCashThruMonth >= 0) {
        netClass = 'amber';
        netStatus = 'Ambil dari Saldo Kas';
      } else {
        netClass = 'deficit';
        netStatus = 'Defisit Kas';
      }
    }

    const activeIncomeCount = month.income.filter((it) => (Number(it.amount) || 0) > 0).length;
    const incomeSub = activeIncomeCount > 0 ? `${activeIncomeCount} sumber pemasukan` : 'Belum ada pemasukan';

    let expenseSub = 'Belum ada pengeluaran';
    if (met.allocExpenses > 0 && met.totalDailyExpenses > 0) {
      const aStr = formatRpCompact(met.allocExpenses).replace(/ /g, '\u00A0');
      const dStr = formatRpCompact(met.totalDailyExpenses).replace(/ /g, '\u00A0');
      expenseSub = `Alokasi\u00A0${aStr} + Harian\u00A0${dStr}`;
    } else if (met.totalDailyExpenses > 0) {
      expenseSub = `Pengeluaran harian (${met.dailyCount}x)`;
    } else if (met.allocExpenses > 0) {
      expenseSub = 'Dari pos alokasi';
    }

    const activeInvestCount = month.allocations.filter((it) => (isInvestmentType(it.type) || isGoalType(it.type) || isUsdCashName(it.name)) && (Number(it.amount) || 0) > 0).length;
    const investSub = activeInvestCount > 0 ? `${activeInvestCount} pos • Investasi, Darurat & Target` : 'Investasi, Darurat & Target';

    const incomeFmt = formatRp(met.totalIncome);
    const expenseFmt = formatRp(met.totalExpenses);
    const investFmt = formatRp(met.totalInvested);
    const netFmt = formatRp(met.netCash);
    const expensePillText = met.totalIncome > 0 ? formatPct(met.expenseRate) : (met.totalExpenses > 0 ? '—' : '0,0%');
    const investPillText = met.totalIncome > 0 ? formatPct(met.investRate) : (met.totalInvested > 0 ? '—' : '0,0%');
    const netCashPillText = met.totalIncome > 0 ? formatPct(met.netCashRate) : (met.netCash !== 0 ? '—' : '0,0%');

    return `
      <div class="month-column-wrap">
        <article class="month-card" data-month-card="${escapeHtml(month.id)}" ${month.id === state.selectedMonthId ? 'data-onboarding-target="monthly-cashflow"' : ''}>
          <div class="month-card-head">
            <div>
              <p class="mc-eyebrow">MONTHLY CASH FLOW</p>
              <h2 class="mc-title">${escapeHtml(month.label)}</h2>
            </div>
            <div class="mc-actions">
              <button type="button" class="icon-btn mc-more-btn" title="Opsi Bulan" data-action="toggle-month-menu" data-month-id="${escapeHtml(month.id)}" aria-label="Opsi bulan ${escapeHtml(month.label)}" aria-haspopup="menu" aria-expanded="${state.openMonthMenuId === month.id ? 'true' : 'false'}">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
              </button>
              <div class="mc-dropdown${state.openMonthMenuId === month.id ? ' is-open' : ''}" data-month-menu="${escapeHtml(month.id)}" role="menu">
                <button type="button" class="mc-dropdown-item" role="menuitem" data-action="manage-month" data-month-id="${escapeHtml(month.id)}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  <span>Kelola / Ubah Bulan</span>
                </button>
                <button type="button" class="mc-dropdown-item" role="menuitem" data-action="duplicate-month" data-month-id="${escapeHtml(month.id)}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  <span>Duplikasi Bulan</span>
                </button>
                <div class="mc-dropdown-divider" role="separator"></div>
                <button type="button" class="mc-dropdown-item is-danger" role="menuitem" data-action="delete-month" data-month-id="${escapeHtml(month.id)}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  <span>Hapus Bulan</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Donut Allocation Card -->
          <div class="donut-panel">
            <div class="donut-panel-head">
              <span class="donut-panel-title">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>
                PORSI ALOKASI DANA
              </span>
              <span class="donut-panel-count">${met.activeAllocCount} pos aktif</span>
            </div>
            ${renderDonutSVG(month, met)}
          </div>

          <!-- 4 KPI Boxes (2x2 symmetrical grid on mobile/multi-col, 4-col row in wide 1-month mode) -->
          <div class="kpi-strip">
            <div class="kpi-box">
              <div class="kpi-top-row">
                <span class="kpi-label">Total Income</span>
                <span class="kpi-pill tabular">${met.totalIncome > 0 ? '100%' : '0,0%'}</span>
              </div>
              <span class="kpi-val ${getKpiValSizeClass(incomeFmt)} tabular" title="${escapeHtml(incomeFmt)}">${escapeHtml(incomeFmt)}</span>
              <span class="kpi-sub tabular">${escapeHtml(incomeSub)}</span>
            </div>
            <div class="kpi-box expense">
              <div class="kpi-top-row">
                <span class="kpi-label">Pengeluaran</span>
                <span class="kpi-pill expense tabular">${escapeHtml(expensePillText)}</span>
              </div>
              <span class="kpi-val ${getKpiValSizeClass(expenseFmt)} tabular" title="${escapeHtml(expenseFmt)}">${escapeHtml(expenseFmt)}</span>
              <span class="kpi-sub tabular">${escapeHtml(expenseSub)}</span>
            </div>
            <div class="kpi-box highlight">
              <div class="kpi-top-row">
                <span class="kpi-label">Dialokasikan</span>
                <span class="kpi-pill highlight tabular">${escapeHtml(investPillText)}</span>
              </div>
              <span class="kpi-val ${getKpiValSizeClass(investFmt)} tabular" title="${escapeHtml(investFmt)}">${escapeHtml(investFmt)}</span>
              <span class="kpi-sub tabular">${escapeHtml(investSub)}</span>
            </div>
            <div class="kpi-box ${netClass}">
              <div class="kpi-top-row">
                <span class="kpi-label">Sisa Kas</span>
                <span class="kpi-pill ${netClass} tabular">${escapeHtml(netCashPillText)}</span>
              </div>
              <span class="kpi-val ${getKpiValSizeClass(netFmt)} tabular" title="${escapeHtml(netFmt)}">${escapeHtml(netFmt)}</span>
              <span class="kpi-sub tabular">${escapeHtml(netStatus)}</span>
            </div>
          </div>

          <!-- Income Ledger -->
          <div class="ledger-block">
            <div class="ledger-head">
              <span class="ledger-title">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/></svg>
                INCOME
              </span>
              <div class="ledger-head-right">
                <span class="ledger-col-hint">JUMLAH &amp; PORSI</span>
                <button class="btn-add-pill is-green" data-action="add-item" data-month-id="${escapeHtml(month.id)}" data-section="income">+ Tambah</button>
              </div>
            </div>
            <div class="ledger-rows">
              ${month.income.map((item) => {
                const amt = Number(item.amount) || 0;
                const pct = met.totalIncome !== 0 ? amt / met.totalIncome : 0;
                return `
                  <div class="ledger-row ${amt === 0 ? 'is-zero' : ''}" data-action="edit-item"
                    data-month-id="${escapeHtml(month.id)}" data-section="income" data-item-id="${escapeHtml(item.id)}">
                    <div class="row-left">
                      <div class="row-info">
                        <span class="row-name">${escapeHtml(item.name)}</span>
                        ${item.note ? `<span class="row-note">${escapeHtml(item.note)}</span>` : ''}
                      </div>
                    </div>
                    <div class="row-right tabular">
                      <span class="row-amount ${amt < 0 ? 'is-negative' : ''}">${escapeHtml(formatRp(amt))}</span>
                      <span class="row-pct">${escapeHtml(formatPct(pct))}</span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Budget Allocation Ledger -->
          <div class="ledger-block">
            <div class="ledger-head">
              <span class="ledger-title">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/></svg>
                ALOKASI DANA
              </span>
              <div class="ledger-head-right">
                <button class="btn-add-pill is-blue" data-action="add-item" data-month-id="${escapeHtml(month.id)}" data-section="allocations"
                  ${funds.isLocked ? 'disabled aria-disabled="true" title="Isi Income bulan ini atau Saldo Cash Awal terlebih dahulu"' : ''}>+ Tambah</button>
              </div>
            </div>
            <div class="ledger-tools-bar">
              <button type="button"
                class="zero-toggle-btn ${state.hideZeroAllocations ? 'is-active' : ''}"
                data-action="toggle-hide-zero-allocations"
                role="switch"
                aria-checked="${state.hideZeroAllocations ? 'true' : 'false'}"
                title="Sembunyikan pos alokasi yang masih bernilai Rp 0">
                <span class="zero-toggle-track" aria-hidden="true"><span class="zero-toggle-thumb"></span></span>
                <span class="zero-toggle-label">Sembunyikan Rp 0</span>
              </button>
              <span class="ledger-col-hint">JUMLAH &amp; PORSI</span>
            </div>
            ${funds.isLocked ? `<div class="alloc-income-lock-hint">Isi <strong>Income</strong> bulan ini atau <strong>Cash Awal</strong> (di Aset Awal) terlebih dahulu untuk mengisi Alokasi Dana.</div>` : ''}
            <div class="ledger-rows">
              ${(() => {
                const indexedAllocs = month.allocations.map((item, idx) => ({ item, idx }));
                const visibleAllocs = state.hideZeroAllocations
                  ? indexedAllocs.filter(({ item }) => (Number(item.amount) || 0) !== 0)
                  : indexedAllocs;
                if (visibleAllocs.length === 0) {
                  return state.hideZeroAllocations && month.allocations.length > 0
                    ? `<div class="ledger-empty-hint">Semua pos alokasi bulan ini masih bernilai Rp 0. Matikan <strong>Sembunyikan Rp 0</strong> untuk melihat atau mengisinya.</div>`
                    : `<div class="ledger-empty-hint">Belum ada pos alokasi dana.</div>`;
                }
                return visibleAllocs.map(({ item, idx }) => {
                  const amt = Number(item.amount) || 0;
                  const color = getCategoryColor(item, idx);
                  const allocPctBase = met.totalIncome > 0 ? met.totalIncome : met.totalAllocation;
                  const pct = allocPctBase > 0 ? amt / allocPctBase : 0;
                  const isSelected = selSlice === item.id;
                  return `
                    <div class="ledger-row ${amt === 0 ? 'is-zero' : ''} ${isSelected ? 'active-slice' : ''}"
                      data-action="edit-item" data-month-id="${escapeHtml(month.id)}"
                      data-section="allocations" data-item-id="${escapeHtml(item.id)}">
                      <div class="row-left">
                        <span class="row-dot" style="background:${color}"></span>
                        <div class="row-info">
                          <span class="row-name">${escapeHtml(item.name)}</span>
                          ${item.note ? `<span class="row-note">${escapeHtml(item.note)}</span>` : ''}
                        </div>
                      </div>
                      <div class="row-right tabular">
                        <span class="row-amount">${escapeHtml(formatRp(amt))}</span>
                        <span class="row-pct">${escapeHtml(formatPct(pct))}</span>
                      </div>
                    </div>
                  `;
                }).join('');
              })()}
            </div>
          </div>
        </article>

        ${renderDailyExpensesCard(month, met)}
      </div>
    `;
  }

  function renderInitialAssetsCard() {
    const init = state.initialAssets || createDefaultInitialAssets();
    const assets = Array.isArray(init.assets) ? init.assets : [];
    const cash = Number(init.cash) || 0;
    const selSlice = state.selectedSlices[INITIAL_ASSETS_TAB_ID] || null;

    const positiveAssetsTotal = assets.reduce((s, it) => s + Math.max(0, Number(it.amount) || 0), 0);
    const totalForPct = positiveAssetsTotal + Math.max(0, cash);
    const activeCount = assets.filter((it) => (Number(it.amount) || 0) > 0).length + (cash > 0 ? 1 : 0);
    const cashPct = totalForPct > 0 && cash > 0 ? cash / totalForPct : 0;

    return `
      <div class="month-column-wrap">
        <article class="month-card initial-assets-card" data-month-card="${INITIAL_ASSETS_TAB_ID}">
          <div class="month-card-head">
            <div>
              <p class="mc-eyebrow">TITIK AWAL KEKAYAAN</p>
              <h2 class="mc-title">Aset Awal</h2>
            </div>
          </div>

          <!-- Donut Komposisi Aset Awal -->
          <div class="donut-panel">
            <div class="donut-panel-head">
              <span class="donut-panel-title">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>
                KOMPOSISI ASET AWAL
              </span>
              <span class="donut-panel-count">${activeCount} pos aktif</span>
            </div>
            ${renderInitialAssetsDonutSVG(init)}
          </div>

          <!-- Bagian 1: ASET SAAT INI -->
          <div class="ledger-block">
            <div class="ledger-head">
              <span class="ledger-title">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/></svg>
                ASET SAAT INI
              </span>
              <div class="ledger-head-right">
                <span class="ledger-col-hint">JUMLAH &amp; PORSI</span>
                <button class="btn-add-pill is-blue" data-action="add-initial-asset">+ Tambah</button>
              </div>
            </div>
            <div class="ledger-rows">
              ${assets.length ? assets.map((item, idx) => {
                const amt = Number(item.amount) || 0;
                const color = getCategoryColor(item, idx);
                const pct = totalForPct > 0 ? amt / totalForPct : 0;
                const isSelected = selSlice === item.id;
                return `
                  <div class="ledger-row ${amt === 0 ? 'is-zero' : ''} ${isSelected ? 'active-slice' : ''}"
                    data-action="edit-initial-asset" data-item-id="${escapeHtml(item.id)}">
                    <div class="row-left">
                      <span class="row-dot" style="background:${color}"></span>
                      <div class="row-info">
                        <span class="row-name">${escapeHtml(item.name)}</span>
                        ${item.note ? `<span class="row-note">${escapeHtml(item.note)}</span>` : ''}
                      </div>
                    </div>
                    <div class="row-right tabular">
                      <span class="row-amount">${escapeHtml(formatRp(amt))}</span>
                      <span class="row-pct">${escapeHtml(formatPct(pct))}</span>
                    </div>
                  </div>
                `;
              }).join('') : `
                <div class="initial-empty-row">
                  Belum ada aset awal. Ketuk <strong>+ Tambah</strong> untuk mencatat investasi atau dana darurat awal.
                </div>
              `}
            </div>
          </div>

          <!-- Bagian 2: CASH -->
          <div class="ledger-block">
            <div class="ledger-head">
              <span class="ledger-title">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/></svg>
                CASH
              </span>
              <div class="ledger-head-right">
                <span class="ledger-col-hint tabular">${cash > 0 ? escapeHtml(formatPct(cashPct)) : 'TUNAI &amp; REKENING'}</span>
              </div>
            </div>
            <div class="initial-cash-box ${selSlice === '__initial_cash__' ? 'active-slice' : ''}">
              <div class="initial-cash-meta">
                <div class="row-left">
                  <span class="row-dot" style="background:#10B981"></span>
                  <div class="row-info">
                    <span class="row-name">Saldo Kas / Rekening Awal</span>
                    <span class="row-note">Otomatis diakumulasi ke Sisa Kas &amp; Total Dana</span>
                  </div>
                </div>
              </div>
              <form class="initial-cash-form" data-form="initial-cash" autocomplete="off">
                <label class="sim-money-field initial-cash-field">
                  <span class="sim-money-prefix">Rp</span>
                  <input
                    type="text"
                    inputmode="numeric"
                    class="sim-money-input tabular initial-cash-input"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    placeholder="0"
                    value="${escapeHtml(cash ? Math.round(cash).toLocaleString('id-ID') : '')}"
                    aria-label="Nominal Cash Awal (Rupiah)"
                  />
                </label>
                <button type="submit" class="btn-primary initial-cash-save-btn">Simpan</button>
              </form>
            </div>
          </div>

          ${shouldAutoOpenInitialAssets() ? `
            <div class="initial-skip-wrap">
              <button type="button" class="initial-skip-btn" data-action="skip-initial-assets">
                Lewati (Mulai dari Rp 0) &rarr;
              </button>
            </div>
          ` : ''}
        </article>
      </div>
    `;
  }

  let cleanupMonthPillsListeners = null;

  function bindMonthPillsInteraction(pillsEl, wrapEl) {
    if (typeof cleanupMonthPillsListeners === 'function') {
      cleanupMonthPillsListeners();
      cleanupMonthPillsListeners = null;
    }
    if (!pillsEl || !wrapEl) return;

    const updateFade = () => {
      const maxScroll = pillsEl.scrollWidth - pillsEl.clientWidth;
      if (maxScroll <= 2) {
        wrapEl.classList.remove('has-fade-left', 'has-fade-right');
        return;
      }
      wrapEl.classList.toggle('has-fade-left', pillsEl.scrollLeft > 2);
      wrapEl.classList.toggle('has-fade-right', pillsEl.scrollLeft < maxScroll - 2);
    };

    const onWheel = (e) => {
      if (e.deltaY !== 0) {
        e.preventDefault();
        pillsEl.scrollLeft += e.deltaY * 1.2;
        updateFade();
      } else if (e.deltaX !== 0) {
        e.preventDefault();
        pillsEl.scrollLeft += e.deltaX;
        updateFade();
      }
    };

    let isDown = false;
    let startX = 0;
    let startScrollLeft = 0;
    let hasDragged = false;
    let suppressNextClick = false;

    const onMouseDown = (e) => {
      if (e.button !== 0) return;
      isDown = true;
      hasDragged = false;
      startX = e.pageX;
      startScrollLeft = pillsEl.scrollLeft;
    };

    const onMouseMove = (e) => {
      if (!isDown) return;
      const dx = e.pageX - startX;
      if (!hasDragged && Math.abs(dx) > 4) {
        hasDragged = true;
        pillsEl.classList.add('is-dragging');
      }
      if (hasDragged) {
        e.preventDefault();
        pillsEl.scrollLeft = startScrollLeft - dx;
        updateFade();
      }
    };

    const onMouseUp = () => {
      if (!isDown) return;
      isDown = false;
      pillsEl.classList.remove('is-dragging');
      if (hasDragged) {
        suppressNextClick = true;
        setTimeout(() => {
          suppressNextClick = false;
        }, 60);
      }
      hasDragged = false;
    };

    const onClickCapture = (e) => {
      if (suppressNextClick) {
        e.preventDefault();
        e.stopPropagation();
        suppressNextClick = false;
      }
    };

    pillsEl.addEventListener('wheel', onWheel, { passive: false });
    pillsEl.addEventListener('scroll', updateFade, { passive: true });
    pillsEl.addEventListener('mousedown', onMouseDown);
    pillsEl.addEventListener('click', onClickCapture, true);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    updateFade();
    requestAnimationFrame(updateFade);

    cleanupMonthPillsListeners = () => {
      pillsEl.removeEventListener('wheel', onWheel);
      pillsEl.removeEventListener('scroll', updateFade);
      pillsEl.removeEventListener('mousedown', onMouseDown);
      pillsEl.removeEventListener('click', onClickCapture, true);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }

  function renderCashflow(opts = {}) {
    const root = document.getElementById('view-cashflow');

    const isInitialSelected = state.selectedMonthId === INITIAL_ASSETS_TAB_ID;
    if (!isInitialSelected && !state.months.some((m) => m.id === state.selectedMonthId)) {
      const curMonth = findCurrentCalendarMonth();
      state.selectedMonthId = (curMonth && curMonth.id)
        || (state.months.length ? state.months[state.months.length - 1].id : INITIAL_ASSETS_TAB_ID);
    }

    // Persistent shell: the segmented control is kept across re-renders so its
    // sliding thumb can animate; only the panel body below it is replaced.
    const panel = state.cashflowPanel === 'calendar' ? 'calendar' : 'list';
    let seg = root.querySelector(':scope > .cf-view-seg');
    let body = root.querySelector(':scope > .cf-view-body');
    if (!seg || !body) {
      root.innerHTML = `
        <div class="cf-view-seg" role="tablist" aria-label="Tampilan Cashflow">
          <span class="cf-view-seg-thumb" aria-hidden="true"></span>
          <button type="button" class="cf-view-seg-btn" role="tab" data-action="set-cf-panel" data-panel="list">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
            <span>Daftar</span>
          </button>
          <button type="button" class="cf-view-seg-btn" role="tab" data-action="set-cf-panel" data-panel="calendar">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            <span>Kalender</span>
          </button>
        </div>
        <div class="cf-view-body"></div>
      `;
      seg = root.querySelector(':scope > .cf-view-seg');
      body = root.querySelector(':scope > .cf-view-body');
    }
    seg.dataset.panel = panel;
    seg.querySelectorAll('.cf-view-seg-btn').forEach((btn) => {
      const isActive = btn.dataset.panel === panel;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    const panelChanged = body.dataset.panel !== undefined && body.dataset.panel !== panel;
    body.dataset.panel = panel;
    if (panelChanged) {
      body.classList.remove('is-entering');
      void body.offsetWidth; // restart the enter animation
      body.classList.add('is-entering');
    }

    if (panel === 'calendar') {
      body.innerHTML = renderCashflowCalendarCard();
      return;
    }

    const isDesktopGrid = state.cashflowViewMode === 'grid' && window.innerWidth >= 900;

    const prevGrid = root.querySelector('.cashflow-grid.multi-col');
    const prevScroll = prevGrid ? prevGrid.scrollLeft : null;
    const prevPills = root.querySelector('.month-pills');
    const prevPillsScroll = prevPills ? prevPills.scrollLeft : null;

    let cardsHtml = '';
    if (isDesktopGrid) {
      cardsHtml = renderInitialAssetsCard() + state.months.map((m) => renderMonthCard(m)).join('');
    } else if (state.selectedMonthId === INITIAL_ASSETS_TAB_ID) {
      cardsHtml = renderInitialAssetsCard();
    } else {
      const selMonth = state.months.find((m) => m.id === state.selectedMonthId);
      cardsHtml = selMonth ? renderMonthCard(selMonth) : renderInitialAssetsCard();
    }

    body.innerHTML = `
      <div class="month-toolbar">
        <div class="month-pills-wrap">
          <div class="month-pills scrollbar-hide" role="tablist" aria-label="Pilih Bulan">
            <button class="month-pill month-pill-initial ${!isDesktopGrid && state.selectedMonthId === INITIAL_ASSETS_TAB_ID ? 'active' : ''}"
              data-action="select-month" data-month-id="${INITIAL_ASSETS_TAB_ID}">
              Aset Awal
            </button>
            ${state.months.map((m) => `
              <button class="month-pill ${!isDesktopGrid && m.id === state.selectedMonthId ? 'active' : ''}"
                data-action="select-month" data-month-id="${escapeHtml(m.id)}">
                ${escapeHtml(m.label)}
              </button>
            `).join('')}
          </div>
        </div>
        <div class="view-mode-toggle" aria-label="Mode tampilan">
          <button class="view-mode-btn ${state.cashflowViewMode === 'single' ? 'active' : ''}" data-action="set-cf-mode" data-mode="single">1 Bulan</button>
          <button class="view-mode-btn ${state.cashflowViewMode === 'grid' ? 'active' : ''}" data-action="set-cf-mode" data-mode="grid">Semua</button>
        </div>
      </div>

      <div class="cashflow-grid ${isDesktopGrid ? 'multi-col' : ''}">
        ${cardsHtml}
      </div>
    `;

    const pillsWrap = root.querySelector('.month-pills-wrap');
    const pillsEl = root.querySelector('.month-pills');

    const scrollPillIntoView = (pillEl) => {
      if (!pillsEl || !pillEl) return;
      const targetLeft = pillEl.offsetLeft - (pillsEl.clientWidth - pillEl.offsetWidth) / 2;
      pillsEl.scrollLeft = Math.max(0, targetLeft);
    };

    if (isDesktopGrid) {
      if (pillsEl && prevPillsScroll !== null) {
        pillsEl.scrollLeft = prevPillsScroll;
      } else if (pillsEl && state.selectedMonthId) {
        const targetPill = pillsEl.querySelector(`[data-month-id="${CSS.escape(state.selectedMonthId)}"]`);
        scrollPillIntoView(targetPill);
        requestAnimationFrame(() => scrollPillIntoView(targetPill));
      }
      const grid = root.querySelector('.cashflow-grid.multi-col');
      if (grid) {
        grid.style.scrollBehavior = 'auto';
        const targetId = opts && opts.focusMonthId ? opts.focusMonthId : (prevScroll === null ? state.selectedMonthId : null);
        if (targetId) {
          const card = grid.querySelector(`[data-month-card="${CSS.escape(targetId)}"]`);
          const col = card && card.closest('.month-column-wrap');
          if (col) {
            const left = col.getBoundingClientRect().left - grid.getBoundingClientRect().left + grid.scrollLeft;
            grid.scrollLeft = left;
          } else {
            grid.scrollLeft = grid.scrollWidth;
          }
        } else {
          grid.scrollLeft = prevScroll;
        }
        grid.style.scrollBehavior = '';
      }
    } else {
      const activePill = root.querySelector('.month-pill.active');
      scrollPillIntoView(activePill);
      requestAnimationFrame(() => scrollPillIntoView(activePill));
    }

    bindMonthPillsInteraction(pillsEl, pillsWrap);
  }

  function scrollCashflowToMonth(monthId) {
    const grid = document.querySelector('#view-cashflow .cashflow-grid.multi-col');
    if (!grid) return false;
    const card = grid.querySelector(`[data-month-card="${CSS.escape(monthId)}"]`);
    const col = card && card.closest('.month-column-wrap');
    if (!col) return false;
    const left = col.getBoundingClientRect().left - grid.getBoundingClientRect().left + grid.scrollLeft;
    grid.scrollTo({ left, behavior: 'smooth' });
    col.classList.add('flash');
    setTimeout(() => col.classList.remove('flash'), 1200);
    return true;
  }

  function computeMoMIndicator(currVal, prevVal, opts = {}) {
    const invertGood = Boolean(opts.invertGood);
    if (prevVal === null || prevVal === undefined || !isFinite(prevVal)) {
      return { text: 'Belum ada bln lalu', toneClass: 'is-neutral' };
    }
    const curr = Number(currVal) || 0;
    const prev = Number(prevVal) || 0;
    if (prev === 0 && curr === 0) {
      return { text: '0% vs bln lalu', toneClass: 'is-neutral' };
    }
    if (prev === 0 && curr !== 0) {
      const up = curr > 0;
      const isGood = invertGood ? !up : up;
      return {
        text: up ? '▲ Baru bln ini' : '▼ Turun bln ini',
        toneClass: isGood ? 'is-pos' : 'is-neg'
      };
    }
    const rawPct = ((curr - prev) / Math.abs(prev)) * 100;
    const rounded = Math.abs(rawPct) < 10 && Math.abs(rawPct) >= 0.05
      ? Math.round(rawPct * 10) / 10
      : Math.round(rawPct);
    if (rounded === 0) {
      return { text: '0% vs bln lalu', toneClass: 'is-neutral' };
    }
    const isUp = rounded > 0;
    const isGood = invertGood ? !isUp : isUp;
    const arrow = isUp ? '▲' : '▼';
    const sign = isUp ? '+' : '-';
    const absStr = Math.abs(rounded).toLocaleString('id-ID', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1
    });
    return {
      text: `${arrow} ${sign}${absStr}% vs bln lalu`,
      toneClass: isGood ? 'is-pos' : 'is-neg'
    };
  }

  function renderAnalyticsDonutSVG(items, total, selectedKey, opts = {}) {
    const dataAttr = opts.dataAttr || 'data-analytics-slice';
    const defaultLabel = opts.defaultLabel || 'TOTAL';
    const defaultSub = opts.defaultSub || '';
    const ariaLabel = opts.ariaLabel || 'Grafik Donat';
    const compactDefault = opts.compactDefault !== false;

    const validItems = (Array.isArray(items) ? items : []).filter((it) => (Number(it.amount) || 0) > 0);
    const safeTotal = total > 0 ? total : validItems.reduce((s, it) => s + (Number(it.amount) || 0), 0);
    const selectedItem = selectedKey
      ? validItems.find((it) => it.key === selectedKey) || null
      : null;

    const size = 176;
    const cx = size / 2;
    const cy = size / 2;
    const r = 70;
    const strokeW = 16;
    const circumference = 2 * Math.PI * r;

    let slicesHtml = '';
    if (safeTotal <= 0 || validItems.length === 0) {
      slicesHtml = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#E2E8F0" stroke-width="${strokeW}"/>`;
    } else {
      let accRatio = 0;
      const gapPx = validItems.length > 1 ? 2.5 : 0;
      slicesHtml = validItems.map((it) => {
        const ratio = it.amount / safeTotal;
        const segLen = Math.max(2, ratio * circumference - gapPx);
        const offset = -accRatio * circumference;
        accRatio += ratio;
        const isSel = selectedItem && selectedItem.key === it.key;
        const dimmed = Boolean(selectedItem && !isSel);
        return `
          <circle
            class="donut-slice"
            ${dataAttr}="${escapeHtml(it.key)}"
            cx="${cx}" cy="${cy}" r="${r}"
            fill="none"
            stroke="${it.color}"
            stroke-width="${isSel ? strokeW + 3 : strokeW}"
            stroke-dasharray="${segLen.toFixed(2)} ${(circumference - segLen).toFixed(2)}"
            stroke-dashoffset="${offset.toFixed(2)}"
            opacity="${dimmed ? '0.32' : '1'}"
            transform="rotate(-90 ${cx} ${cy})"
          >
            <title>${escapeHtml(it.name)} — ${escapeHtml(maskAnalyticsMoney(formatRp(it.amount)))} (${escapeHtml(formatPct(ratio))})</title>
          </circle>
        `;
      }).join('');
    }

    const centerLabel = selectedItem ? selectedItem.name : defaultLabel;
    const rawCenterVal = selectedItem
      ? formatRp(selectedItem.amount)
      : (compactDefault ? formatRpCompact(safeTotal) : formatRp(safeTotal));
    const centerVal = maskAnalyticsMoney(rawCenterVal);
    const centerSub = selectedItem
      ? formatPct(safeTotal > 0 ? selectedItem.amount / safeTotal : 0)
      : defaultSub;
    const centerValSizeClass = centerVal.length >= 14 ? 'is-long' : (centerVal.length >= 11 ? 'is-mid' : '');

    return `
      <div class="donut-stage analytics-donut-stage">
        <svg class="donut-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="${escapeHtml(ariaLabel)}">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#EEF2F7" stroke-width="${strokeW}"/>
          ${slicesHtml}
        </svg>
        <div class="donut-center">
          <div class="donut-center-label">${escapeHtml(centerLabel)}</div>
          <div class="donut-center-val ${centerValSizeClass} tabular">${escapeHtml(centerVal)}</div>
          ${centerSub ? `<div class="donut-center-sub tabular">${escapeHtml(centerSub)}</div>` : ''}
        </div>
      </div>
    `;
  }

  function openAnalyticsTargetModal(kind) {
    const isRunway = kind === 'runway';
    const currentVal = isRunway
      ? state.analytics.runwayTargetMonths
      : state.analytics.saveRateTargetPct;
    const title = isRunway ? 'Target Runway Dana Darurat' : 'Target Rasio Surplus / Saving Rate';
    const label = isRunway ? 'Target ideal (bulan pengeluaran)' : 'Target persentase dari income (%)';
    const unit = isRunway ? 'bln' : '%';
    const presets = isRunway ? [3, 6, 9, 12] : [10, 20, 30, 50];
    const minVal = 1;
    const maxVal = isRunway ? 36 : 100;
    const stepVal = isRunway ? '0.5' : '1';

    openModal(`
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h3 class="sheet-title">${escapeHtml(title)}</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">&times;</button>
      </div>
      <form id="analytics-target-form" class="sheet-form">
        <div class="form-group">
          <label class="form-label" for="analytics-target-input">${escapeHtml(label)}</label>
          <div class="analytics-target-input-row">
            <input
              id="analytics-target-input"
              class="form-input tabular"
              type="number"
              inputmode="decimal"
              min="${minVal}"
              max="${maxVal}"
              step="${stepVal}"
              value="${escapeHtml(String(currentVal))}"
              required
            />
            <span class="analytics-target-unit">${escapeHtml(unit)}</span>
          </div>
          <div class="analytics-preset-row">
            ${presets.map((p) => `
              <button type="button" class="analytics-preset-chip ${Number(currentVal) === p ? 'active' : ''}" data-preset-val="${p}">
                ${p}${isRunway ? ' bln' : '%'}
              </button>
            `).join('')}
          </div>
        </div>
        <div class="sheet-footer">
          <button type="button" class="btn-secondary" data-action="close-modal">Batal</button>
          <button type="submit" class="btn-primary" style="flex:1">Simpan Target</button>
        </div>
      </form>
    `);

    const form = document.getElementById('analytics-target-form');
    const inp = document.getElementById('analytics-target-input');
    if (form && inp) {
      form.querySelectorAll('[data-preset-val]').forEach((btn) => {
        btn.addEventListener('click', () => {
          inp.value = btn.dataset.presetVal;
          form.querySelectorAll('[data-preset-val]').forEach((b) => b.classList.toggle('active', b === btn));
        });
      });
      form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const parsed = parseFloat(inp.value);
        if (!isFinite(parsed) || parsed < minVal || parsed > maxVal) return;
        if (isRunway) {
          state.analytics.runwayTargetMonths = Math.round(parsed * 10) / 10;
        } else {
          state.analytics.saveRateTargetPct = Math.round(parsed);
        }
        saveAnalyticsPrefs();
        closeModal();
        renderAnalytics();
        if (state.activeTab === 'asset-detail' && window.AssetDetailUI) {
          window.AssetDetailUI.render();
        }
      });
    }
  }

  function classifyPortfolioAsset(inst) {
    const low = String((inst && inst.name) || '').trim().toLowerCase();
    const isAggressive = (
      low === 'saham id' ||
      low === 'us stock' ||
      low === 'us etf' ||
      low === 'btc' ||
      low === 'bitcoin'
    );
    const isUsdGlobal = (
      Boolean(inst && inst.isUsdCash) ||
      low === 'usd cash' ||
      low === 'us stock' ||
      low === 'us etf' ||
      low === 'btc' ||
      low === 'bitcoin'
    );
    return { isAggressive, isUsdGlobal };
  }

  const CALENDAR_MONTH_NAMES_TITLE = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const CALENDAR_WEEKDAYS_MON = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

  function toIsoDateString(year, month, day) {
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function extractCalendarIsoDate(raw, fallbackIso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(raw || '').trim());
    if (!m) return fallbackIso;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (y < 2000 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return fallbackIso;
    return toIsoDateString(y, mo, d);
  }

  function formatCalendarFullDateId(isoDate) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
    if (!m) return '';
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const dt = new Date(y, mo - 1, d);
    const weekday = WEEKDAY_NAMES[dt.getDay()] || '';
    const monthName = CALENDAR_MONTH_NAMES_TITLE[mo - 1] || '';
    return `${weekday}, ${d} ${monthName} ${y}`;
  }

  function formatCalendarCellNominal(amount, prefix) {
    if (state.hideBalance) return MASKED_ANALYTICS_NOMINAL;
    return `${prefix || ''}${formatRpCompact(amount)}`;
  }

  function collectCashflowCalendarMonthData(targetYear, targetMonth) {
    const targetPrefix = `${targetYear}-${String(targetMonth).padStart(2, '0')}-`;
    const daysMap = new Map();
    let monthIncome = 0;
    let monthExpense = 0;
    let monthInvestment = 0;

    const addTx = (isoDate, tx) => {
      if (!isoDate || !isoDate.startsWith(targetPrefix)) return;
      if (!daysMap.has(isoDate)) {
        daysMap.set(isoDate, { income: 0, expense: 0, investment: 0, items: [] });
      }
      const bucket = daysMap.get(isoDate);
      bucket.items.push(tx);
      if (tx.txType === 'income') {
        bucket.income += tx.amount;
        monthIncome += tx.amount;
      } else if (tx.txType === 'investment') {
        bucket.investment += tx.amount;
        monthInvestment += tx.amount;
      } else {
        bucket.expense += tx.amount;
        monthExpense += tx.amount;
      }
    };

    (Array.isArray(state.months) ? state.months : []).forEach((m) => {
      const { year: mYear, month: mMonth } = resolveMonthYear(m);
      const fallbackIso = toIsoDateString(mYear, mMonth, 1);

      (Array.isArray(m.income) ? m.income : []).forEach((it) => {
        const amt = Math.round(Number(it && it.amount) || 0);
        if (amt <= 0) return;
        const posTitle = String(it.name || '').trim() || 'Pemasukan';
        const rawEntries = Array.isArray(it.entries)
          ? it.entries.filter((e) => e && Math.round(Number(e.amount) || 0) > 0)
          : [];

        if (rawEntries.length > 0) {
          let remaining = amt;
          rawEntries.forEach((entry) => {
            if (remaining <= 0) return;
            const entryAmt = Math.min(remaining, Math.round(Number(entry.amount) || 0));
            if (entryAmt <= 0) return;
            remaining -= entryAmt;
            const entryIso = extractCalendarIsoDate(entry.date || it.date || it.tx_date || it.createdAt, fallbackIso);
            addTx(entryIso, {
              id: entry.id || uid(),
              date: entryIso,
              txType: 'income',
              title: posTitle,
              category: 'Pemasukan',
              note: String(entry.note || '').trim(),
              amount: entryAmt
            });
          });
          if (remaining > 0) {
            const baseIso = extractCalendarIsoDate(it.date || it.tx_date || it.createdAt, fallbackIso);
            addTx(baseIso, {
              id: it.id || uid(),
              date: baseIso,
              txType: 'income',
              title: posTitle,
              category: 'Pemasukan',
              note: String(it.note || '').trim(),
              amount: remaining
            });
          }
          return;
        }

        const iso = extractCalendarIsoDate(it.date || it.tx_date || it.createdAt, fallbackIso);
        addTx(iso, {
          id: it.id || uid(),
          date: iso,
          txType: 'income',
          title: posTitle,
          category: 'Pemasukan',
          note: String(it.note || '').trim(),
          amount: amt
        });
      });

      (Array.isArray(m.allocations) ? m.allocations : []).forEach((it) => {
        const amt = Math.round(Number(it && it.amount) || 0);
        if (amt <= 0) return;
        const iso = extractCalendarIsoDate(it.date || it.tx_date || it.createdAt, fallbackIso);
        const isUsdCash = isUsdCashName(it.name);
        const isInv = isInvestmentType(it.type) || isUsdCash;
        const isGoal = isGoalType(it.type);
        const isEmergency = it.type === 'emergency' || isUsdCash;
        addTx(iso, {
          id: it.id || uid(),
          date: iso,
          txType: (isInv || isGoal) ? 'investment' : 'expense',
          title: String(it.name || '').trim() || (isGoal ? 'Target Keuangan' : (isEmergency ? 'Dana Darurat' : (isInv ? 'Investasi' : 'Pengeluaran'))),
          category: isGoal ? 'Target Keuangan' : (isEmergency ? 'Dana Darurat' : (isInv ? 'Investasi' : 'Alokasi Pengeluaran')),
          note: String(it.note || '').trim(),
          amount: amt
        });
      });

      (Array.isArray(m.dailyExpenses) ? m.dailyExpenses : []).forEach((d) => {
        const amt = Math.round(Number(d && d.amount) || 0);
        if (amt <= 0) return;
        const iso = extractCalendarIsoDate(d.date, fallbackIso);
        const cat = normalizeDailyExpenseCategory(d.category, { fallbackText: d.note });
        const rawNote = String(d.note || '').trim();
        addTx(iso, {
          id: d.id || uid(),
          date: iso,
          txType: 'expense',
          title: rawNote || cat,
          category: cat,
          note: '',
          amount: amt
        });
      });
    });

    const typeOrder = { income: 0, investment: 1, expense: 2 };
    daysMap.forEach((bucket) => {
      bucket.items.sort((a, b) => {
        const diff = (typeOrder[a.txType] ?? 9) - (typeOrder[b.txType] ?? 9);
        if (diff !== 0) return diff;
        return b.amount - a.amount;
      });
    });

    return {
      daysMap,
      monthIncome,
      monthExpense,
      monthInvestment
    };
  }

  function renderCashflowCalendarCard() {
    const now = new Date();
    const todayYear = now.getFullYear();
    const todayMonth = now.getMonth() + 1;
    const todayDay = now.getDate();
    const todayIso = toIsoDateString(todayYear, todayMonth, todayDay);

    let calYear = Number(state.analytics.calendarYear);
    let calMonth = Number(state.analytics.calendarMonth);
    if (!isFinite(calYear) || calYear < 2000 || calYear > 2100) calYear = todayYear;
    if (!isFinite(calMonth) || calMonth < 1 || calMonth > 12) calMonth = todayMonth;
    state.analytics.calendarYear = calYear;
    state.analytics.calendarMonth = calMonth;

    const monthPrefix = `${calYear}-${String(calMonth).padStart(2, '0')}-`;
    const calData = collectCashflowCalendarMonthData(calYear, calMonth);

    // Ensure selected date belongs to the active calendar month
    let selectedIso = state.analytics.calendarSelectedDate;
    if (!selectedIso || !String(selectedIso).startsWith(monthPrefix)) {
      if (calYear === todayYear && calMonth === todayMonth) {
        selectedIso = todayIso;
      } else {
        const sortedDates = Array.from(calData.daysMap.keys()).sort();
        selectedIso = sortedDates.length > 0 ? sortedDates[0] : toIsoDateString(calYear, calMonth, 1);
      }
      state.analytics.calendarSelectedDate = selectedIso;
    }

    const monthLabel = `${CALENDAR_MONTH_NAMES_TITLE[calMonth - 1]} ${calYear}`;
    const firstOfMonth = new Date(calYear, calMonth - 1, 1);
    const leadingEmpty = (firstOfMonth.getDay() + 6) % 7; // Monday = 0 ... Sunday = 6
    const daysInMonth = new Date(calYear, calMonth, 0).getDate();
    const totalCells = Math.ceil((leadingEmpty + daysInMonth) / 7) * 7;
    const trailingEmpty = totalCells - leadingEmpty - daysInMonth;

    const cellsHtml = [];
    for (let i = 0; i < leadingEmpty; i++) {
      cellsHtml.push('<div class="cf-cal-cell is-empty" aria-hidden="true"></div>');
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toIsoDateString(calYear, calMonth, day);
      const bucket = calData.daysMap.get(iso) || null;
      const isToday = iso === todayIso;
      const isSelected = iso === selectedIso;
      const hasTx = Boolean(bucket && bucket.items.length > 0);
      const hasInc = Boolean(bucket && bucket.income > 0);
      const hasExp = Boolean(bucket && bucket.expense > 0);
      const hasInv = Boolean(bucket && bucket.investment > 0);
      const fullDateAria = formatCalendarFullDateId(iso);

      cellsHtml.push(`
        <button
          type="button"
          class="cf-cal-cell ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''} ${hasTx ? 'has-tx' : ''}"
          data-action="cf-cal-select-date"
          data-date="${iso}"
          aria-pressed="${isSelected ? 'true' : 'false'}"
          aria-label="${escapeHtml(fullDateAria)}"
        >
          <span class="cf-cal-day-top">
            <span class="cf-cal-day-num tabular">${day}</span>
            ${isToday ? '<span class="cf-cal-today-tag" aria-hidden="true"></span>' : ''}
          </span>
          ${hasTx ? `
            <span class="cf-cal-amounts" aria-hidden="true">
              ${hasInc ? `<span class="cf-cal-amt is-income tabular">${escapeHtml(formatCalendarCellNominal(bucket.income, '+'))}</span>` : ''}
              ${hasExp ? `<span class="cf-cal-amt is-expense tabular">${escapeHtml(formatCalendarCellNominal(bucket.expense, '-'))}</span>` : ''}
              ${hasInv ? `<span class="cf-cal-amt is-invest tabular">${escapeHtml(formatCalendarCellNominal(bucket.investment, ''))}</span>` : ''}
            </span>
            <span class="cf-cal-dots" aria-hidden="true">
              ${hasInc ? '<span class="cf-cal-dot is-income"></span>' : ''}
              ${hasExp ? '<span class="cf-cal-dot is-expense"></span>' : ''}
              ${hasInv ? '<span class="cf-cal-dot is-invest"></span>' : ''}
            </span>
          ` : ''}
        </button>
      `);
    }

    for (let i = 0; i < trailingEmpty; i++) {
      cellsHtml.push('<div class="cf-cal-cell is-empty" aria-hidden="true"></div>');
    }

    const selectedBucket = calData.daysMap.get(selectedIso) || { income: 0, expense: 0, investment: 0, items: [] };
    const selectedFullDate = formatCalendarFullDateId(selectedIso);
    const txCount = selectedBucket.items.length;

    const detailItemsHtml = txCount > 0
      ? `
        <div class="cf-cal-tx-list">
          ${selectedBucket.items.map((tx) => {
            const typeClass = tx.txType === 'income' ? 'is-income' : (tx.txType === 'investment' ? 'is-invest' : 'is-expense');
            const typeLabel = tx.txType === 'income' ? 'Masuk' : (tx.txType === 'investment' ? 'Investasi' : 'Keluar');
            const typeIcon = tx.txType === 'income'
              ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>'
              : (tx.txType === 'investment'
                ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>'
                : '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>');
            const formattedAmt = state.hideBalance
              ? MASKED_ANALYTICS_NOMINAL
              : `${tx.txType === 'income' ? '+' : (tx.txType === 'expense' ? '-' : '')}${formatRp(tx.amount)}`;

            return `
              <div class="cf-cal-tx-item">
                <div class="cf-cal-tx-ico ${typeClass}" title="${typeLabel}">${typeIcon}</div>
                <div class="cf-cal-tx-body">
                  <div class="cf-cal-tx-title">${escapeHtml(tx.title)}</div>
                  <div class="cf-cal-tx-meta">
                    <span class="cf-cal-tx-badge ${typeClass}">${typeLabel}</span>
                    <span class="cf-cal-tx-cat">${escapeHtml(tx.category)}</span>
                    ${tx.note ? `<span class="cf-cal-tx-note">• ${escapeHtml(tx.note)}</span>` : ''}
                  </div>
                </div>
                <div class="cf-cal-tx-amt ${typeClass} tabular">${escapeHtml(formattedAmt)}</div>
              </div>
            `;
          }).join('')}
        </div>
      `
      : `
        <div class="cf-cal-empty">
          Tidak ada transaksi pada tanggal ini
        </div>
      `;

    return `
      <section class="card cf-calendar-card" id="cf-calendar-card">
        <div class="cf-cal-head">
          <div class="cf-cal-title-wrap">
            <h2 class="section-title">Kalender Arus Kas</h2>
            <p class="analytics-card-sub">Ringkasan transaksi harian &amp; bulanan</p>
          </div>
          <div class="cf-cal-nav" role="group" aria-label="Navigasi bulan kalender">
            <button type="button" class="cf-cal-nav-btn" data-action="cf-cal-prev" aria-label="Bulan sebelumnya">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <span class="cf-cal-month-label">${escapeHtml(monthLabel)}</span>
            <button type="button" class="cf-cal-nav-btn" data-action="cf-cal-next" aria-label="Bulan berikutnya">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
        </div>

        <div class="cf-cal-month-summary">
          <div class="cf-cal-sum-pill is-income">
            <span class="cf-cal-sum-lbl"><span class="cf-cal-dot is-income"></span>Pemasukan</span>
            <strong class="cf-cal-sum-val tabular">${escapeHtml(maskAnalyticsMoney(formatRp(calData.monthIncome)))}</strong>
          </div>
          <div class="cf-cal-sum-pill is-expense">
            <span class="cf-cal-sum-lbl"><span class="cf-cal-dot is-expense"></span>Pengeluaran</span>
            <strong class="cf-cal-sum-val tabular">${escapeHtml(maskAnalyticsMoney(formatRp(calData.monthExpense)))}</strong>
          </div>
          <div class="cf-cal-sum-pill is-invest">
            <span class="cf-cal-sum-lbl"><span class="cf-cal-dot is-invest"></span>Alokasi</span>
            <strong class="cf-cal-sum-val tabular">${escapeHtml(maskAnalyticsMoney(formatRp(calData.monthInvestment)))}</strong>
          </div>
        </div>

        <div class="cf-cal-layout">
          <div class="cf-cal-main">
            <div class="cf-cal-weekdays" aria-hidden="true">
              ${CALENDAR_WEEKDAYS_MON.map((w, idx) => `<div class="cf-cal-weekday ${idx >= 5 ? 'is-weekend' : ''}">${w}</div>`).join('')}
            </div>
            <div class="cf-cal-grid" role="grid" aria-label="Kalender Arus Kas ${escapeHtml(monthLabel)}">
              ${cellsHtml.join('')}
            </div>
          </div>

          <aside class="cf-cal-detail" aria-live="polite">
            <div class="cf-cal-detail-head">
              <div>
                <h3 class="cf-cal-detail-date">${escapeHtml(selectedFullDate)}</h3>
                <span class="cf-cal-detail-count">${txCount > 0 ? `${txCount} transaksi tercatat` : 'Belum ada catatan'}</span>
              </div>
              ${selectedIso === todayIso ? '<span class="cf-cal-detail-today-pill">Hari Ini</span>' : ''}
            </div>

            <div class="cf-cal-day-totals">
              <div class="cf-cal-day-tot is-income">
                <span class="cf-cal-day-tot-lbl">Masuk</span>
                <strong class="cf-cal-day-tot-val tabular">${escapeHtml(maskAnalyticsMoney(formatRp(selectedBucket.income)))}</strong>
              </div>
              <div class="cf-cal-day-tot is-expense">
                <span class="cf-cal-day-tot-lbl">Keluar</span>
                <strong class="cf-cal-day-tot-val tabular">${escapeHtml(maskAnalyticsMoney(formatRp(selectedBucket.expense)))}</strong>
              </div>
              <div class="cf-cal-day-tot is-invest">
                <span class="cf-cal-day-tot-lbl">Alokasi</span>
                <strong class="cf-cal-day-tot-val tabular">${escapeHtml(maskAnalyticsMoney(formatRp(selectedBucket.investment)))}</strong>
              </div>
            </div>

            ${detailItemsHtml}
          </aside>
        </div>
      </section>
    `;
  }

  function renderAnalyticsCashflowSubtab(summary) {
    const allSeries = summary.monthlySeries || [];
    const filteredSeries = getFilteredAnalyticsSeries(summary);
    const totalMonths = state.months.length;
    const n = totalMonths || 1;

    const avgIncome = summary.totalIncomeAll / n;
    const avgInvest = summary.totalInvestedAll / n;
    const avgExpense = summary.totalExpenseAll / n;

    // MoM comparison from latest 2 recorded months
    const currPt = allSeries.length >= 1 ? allSeries[allSeries.length - 1] : null;
    const prevPt = allSeries.length >= 2 ? allSeries[allSeries.length - 2] : null;
    const showMoM = allSeries.length >= 2;
    const momIncome = computeMoMIndicator(currPt ? currPt.income : 0, prevPt ? prevPt.income : null, { invertGood: false });
    const momInvest = computeMoMIndicator(currPt ? currPt.investedOnly : 0, prevPt ? prevPt.investedOnly : null, { invertGood: false });
    const momExpense = computeMoMIndicator(currPt ? currPt.expenses : 0, prevPt ? prevPt.expenses : null, { invertGood: true });
    const includeCashEmergencyInTotal = state.includeCashEmergencyInTotalAssets !== false;
    const currEquity = currPt ? (currPt.netWorth != null ? currPt.netWorth : (currPt.equity != null ? currPt.equity : currPt.cumulative)) : 0;
    const prevEquity = prevPt ? (prevPt.netWorth != null ? prevPt.netWorth : (prevPt.equity != null ? prevPt.equity : prevPt.cumulative)) : null;
    const momAccum = computeMoMIndicator(currEquity, prevEquity, { invertGood: false });

    // Runway Dana Darurat calculation (gabungan seluruh sub-kantong: Dana Darurat IDR + USD Cash + Pos Lainnya, opsional + RDPU)
    const baseEmergencyBalance = summary.emergencySummary
      ? Math.max(0, Math.round(Number(summary.emergencySummary.totalIdr) || 0))
      : Math.max(0, Math.round((summary.instruments || [])
        .filter((inst) => isEmergencyCategoryInstrument(inst))
        .reduce((s, inst) => s + Math.max(0, Number(inst.amount) || 0), 0)));
    const includeRdpuForRunway = Boolean(state.includeRdpuInEmergency);
    const rdpuRunwayAdd = includeRdpuForRunway ? getRdpuEquityIdr(summary) : 0;
    const emergencyBalance = baseEmergencyBalance + rdpuRunwayAdd;
    const runwayTarget = Math.max(1, Number(state.analytics.runwayTargetMonths) || 6);
    const hasExpenseData = totalMonths > 0 && avgExpense > 0;
    const runwayMonths = hasExpenseData ? (emergencyBalance / avgExpense) : 0;
    const runwayPct = Math.min(100, Math.max(0, (runwayMonths / runwayTarget) * 100));
    const runwayReached = hasExpenseData && runwayMonths >= runwayTarget;
    const runwayMonthsText = runwayMonths.toLocaleString('id-ID', {
      minimumFractionDigits: runwayMonths > 0 && runwayMonths < 10 ? 1 : 0,
      maximumFractionDigits: 1
    });
    const runwayTargetText = runwayTarget.toLocaleString('id-ID', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1
    });
    const runwaySummaryText = hasExpenseData
      ? `Cukup untuk ${runwayMonthsText} bulan pengeluaran`
      : '0 bulan — belum ada data pengeluaran bulanan';
    const runwayBarColor = runwayReached
      ? '#059669'
      : (runwayPct >= 50 ? '#2563EB' : '#F59E0B');

    // Comparison chart selection
    if (state.selectedAnalyticsChartIdx == null || state.selectedAnalyticsChartIdx >= filteredSeries.length) {
      state.selectedAnalyticsChartIdx = Math.max(0, filteredSeries.length - 1);
    }
    const activeAnalyticsPoint = filteredSeries[state.selectedAnalyticsChartIdx] || null;

    // Save rate target
    const saveTargetPct = Math.min(100, Math.max(1, Number(state.analytics.saveRateTargetPct) || 20));

    // Expense categories: "Bulan Ini" vs "Akumulasi"
    const expenseScope = state.analytics.expenseScope === 'current' ? 'current' : 'all';
    const currentMonthObj = findCurrentCalendarMonth() || (state.months.length ? state.months[state.months.length - 1] : null);
    const expenseSourceMonths = expenseScope === 'current'
      ? (currentMonthObj ? [currentMonthObj] : [])
      : state.months;

    const expMap = new Map();
    let scopeExpenseTotal = 0;
    expenseSourceMonths.forEach((m) => {
      (Array.isArray(m.allocations) ? m.allocations : []).forEach((it, idx) => {
        if (isInvestmentType(it.type) || isGoalType(it.type) || isUsdCashName(it.name)) return;
        const amt = Number(it.amount) || 0;
        if (amt <= 0) return;
        const rawName = String(it.name || '').trim() || 'Lainnya';
        let groupName = rawName;
        const low = rawName.toLowerCase();
        if (low.startsWith('biaya hidup')) groupName = 'Biaya Hidup';
        else if (low.startsWith('lain-lain')) groupName = 'Lain-lain';
        const prev = expMap.get(groupName) || { key: groupName, name: groupName, amount: 0, color: getCategoryColor(it, idx) };
        prev.amount += amt;
        expMap.set(groupName, prev);
        scopeExpenseTotal += amt;
      });
      (Array.isArray(m.dailyExpenses) ? m.dailyExpenses : []).forEach((d) => {
        const amt = Number(d.amount) || 0;
        if (amt <= 0) return;
        const cat = normalizeDailyExpenseCategory(d.category, { fallbackText: d.note });
        const prev = expMap.get(cat) || { key: cat, name: cat, amount: 0, color: getDailyCategoryColor(cat) };
        prev.amount += amt;
        expMap.set(cat, prev);
        scopeExpenseTotal += amt;
      });
    });
    const expensesSorted = Array.from(expMap.values())
      .filter((e) => e.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    if (state.analytics.selectedExpenseSlice && !expensesSorted.some((e) => e.key === state.analytics.selectedExpenseSlice)) {
      state.analytics.selectedExpenseSlice = null;
    }

    const TOP_EXPENSE_LIMIT = 5;
    const hasMoreExpenses = expensesSorted.length > TOP_EXPENSE_LIMIT;
    const showAllExpenses = Boolean(state.analytics.showAllExpenseCategories);
    const visibleExpenses = (hasMoreExpenses && !showAllExpenses)
      ? expensesSorted.slice(0, TOP_EXPENSE_LIMIT)
      : expensesSorted;

    const periods = [
      { id: '3m', label: '3B' },
      { id: '6m', label: '6B' },
      { id: '1y', label: '1T' },
      { id: 'all', label: 'Semua' }
    ];
    const activePeriod = state.analytics.period || 'all';

    return `
      <div class="analytics-filter-bar" role="group" aria-label="Filter periode statistik arus kas">
        <span class="analytics-filter-label">Periode Grafik &amp; Rasio</span>
        <div class="analytics-period-pills">
          ${periods.map((p) => `
            <button
              type="button"
              class="analytics-period-btn ${activePeriod === p.id ? 'active' : ''}"
              data-action="set-analytics-period"
              data-period="${p.id}"
              aria-pressed="${activePeriod === p.id ? 'true' : 'false'}"
            >${p.label}</button>
          `).join('')}
        </div>
      </div>

      <div class="analytics-kpis">
        <div class="stat-card">
          <div class="stat-label">Rata-rata Income</div>
          <div class="stat-value tabular">${escapeHtml(maskAnalyticsMoney(formatRpCompact(avgIncome)))}</div>
          <div class="stat-sub">per bulan</div>
          ${showMoM ? `<div class="stat-mom ${momIncome.toneClass} tabular">${escapeHtml(momIncome.text)}</div>` : ''}
        </div>
        <div class="stat-card">
          <div class="stat-label">Rata-rata Alokasi / Disisihkan</div>
          <div class="stat-value blue tabular">${escapeHtml(maskAnalyticsMoney(formatRpCompact(avgInvest)))}</div>
          <div class="stat-sub tabular">${escapeHtml(formatPct(summary.avgInvestRate))} dari income</div>
          ${showMoM ? `<div class="stat-mom ${momInvest.toneClass} tabular">${escapeHtml(momInvest.text)}</div>` : ''}
        </div>
        <div class="stat-card">
          <div class="stat-label">Rata-rata Pengeluaran</div>
          <div class="stat-value tabular">${escapeHtml(maskAnalyticsMoney(formatRpCompact(avgExpense)))}</div>
          <div class="stat-sub">non-alokasi</div>
          ${showMoM ? `<div class="stat-mom ${momExpense.toneClass} tabular">${escapeHtml(momExpense.text)}</div>` : ''}
        </div>
        <div class="stat-card">
          <div class="stat-label">Total Aset</div>
          <div class="stat-value blue tabular">${escapeHtml(maskAnalyticsMoney(formatRpCompact(summary.totalPortfolio)))}</div>
          <div class="stat-sub">${includeCashEmergencyInTotal ? `${totalMonths} bulan tercatat` : 'Tanpa Kas &amp; Darurat'}</div>
          ${showMoM ? `<div class="stat-mom ${momAccum.toneClass} tabular">${escapeHtml(momAccum.text)}</div>` : ''}
        </div>
      </div>

      <section class="card runway-card">
        <div class="section-head">
          <div>
            <h2 class="section-title">Ketahanan Finansial</h2>
            <p class="analytics-card-sub">Runway Dana Darurat</p>
          </div>
          <button
            type="button"
            class="pct-chip is-interactive"
            data-action="edit-runway-target"
            title="Klik untuk ubah target bulan ideal"
          >Target ${escapeHtml(runwayTargetText)} bln <span class="chip-edit-ico" aria-hidden="true">✎</span></button>
        </div>
        <div class="runway-hero-row">
          <div class="runway-months-val tabular ${runwayReached ? 'is-reached' : ''}">
            ${escapeHtml(hasExpenseData ? `${runwayMonthsText} bulan` : '0 bulan')}
          </div>
          <span class="runway-status-pill ${runwayReached ? 'is-pos' : (runwayPct >= 50 ? 'is-blue' : 'is-warn')} tabular">
            ${escapeHtml(runwayReached ? '✓ Target Tercapai' : `${Math.round(runwayPct)}% dari target`)}
          </span>
        </div>
        <p class="runway-desc">${escapeHtml(runwaySummaryText)}</p>
        <div class="progress-track runway-track">
          <div class="progress-fill" style="width:${runwayPct.toFixed(1)}%;background:${runwayBarColor}"></div>
        </div>
        <div class="runway-meta-grid">
          <div class="runway-meta-item">
            <span class="runway-meta-lbl">Dana Darurat Saat Ini${includeRdpuForRunway ? ' (+ RDPU)' : ''}</span>
            <strong class="runway-meta-val tabular">${escapeHtml(maskAnalyticsMoney(formatRp(emergencyBalance)))}</strong>
          </div>
          <div class="runway-meta-item">
            <span class="runway-meta-lbl">Rata-rata Pengeluaran / Bln</span>
            <strong class="runway-meta-val tabular">${escapeHtml(maskAnalyticsMoney(formatRp(avgExpense)))}</strong>
          </div>
        </div>
      </section>

      <section class="card chart-card">
        <div class="chart-header">
          <h2 class="section-title">Perbandingan Income, Pengeluaran &amp; Alokasi / Disisihkan</h2>
          <div class="chart-legend">
            ${(() => {
              const st = getChartStepForView('view-analytics', filteredSeries.length);
              return st > 1 ? `<span class="chart-step-chip">Interval ${st} bln</span>` : '';
            })()}
            <span class="legend-item"><span class="legend-dot" style="background:#CBD5E1"></span>Income</span>
            <span class="legend-item"><span class="legend-dot" style="background:#64748B"></span>Pengeluaran</span>
            <span class="legend-item"><span class="legend-dot" style="background:#2563EB"></span>Alokasi / Disisihkan</span>
          </div>
        </div>
        ${filteredSeries.length > 0 ? `
          ${activeAnalyticsPoint ? `
            <div id="analytics-chart-readout" class="chart-readout">
              ${renderAnalyticsReadoutHtml(activeAnalyticsPoint)}
            </div>
          ` : ''}
          <div id="analytics-chart-wrap" class="chart-wrap is-scrubbable">
            ${renderMonthlyComparisonSVG(filteredSeries, state.selectedAnalyticsChartIdx)}
          </div>
        ` : `
          <div class="analytics-empty-state">
            Belum ada data arus kas bulanan untuk ditampilkan.
          </div>
        `}
      </section>

      <section class="card">
        <div class="section-head">
          <h2 class="section-title">Rasio Surplus / Saving Rate per Bulan</h2>
          <button
            type="button"
            class="pct-chip is-interactive"
            data-action="edit-save-target"
            title="Klik untuk ubah target rasio"
          >Target ${saveTargetPct}% <span class="chip-edit-ico" aria-hidden="true">✎</span></button>
        </div>
        ${filteredSeries.length > 0 ? `
          <div class="bar-list">
            ${filteredSeries.map((s) => {
              const rawPct = Math.max(0, s.saveRate * 100);
              const pctNum = Math.min(100, rawPct);
              const hitTarget = rawPct >= saveTargetPct;
              const fill = hitTarget ? '#2563EB' : '#93C5FD';
              return `
                <div class="bar-item ${hitTarget ? 'is-target-hit' : ''}">
                  <div class="bar-item-top">
                    <span class="bar-item-name">
                      ${escapeHtml(s.label)}
                      ${hitTarget ? `<span class="target-hit-badge" title="Melampaui target ${saveTargetPct}%">✓ Target</span>` : ''}
                    </span>
                    <span class="bar-item-val tabular">${escapeHtml(maskAnalyticsMoney(formatRp(s.deposit)))} • <strong class="${hitTarget ? 'is-blue-strong' : ''}">${escapeHtml(formatPct(s.saveRate))}</strong></span>
                  </div>
                  <div class="progress-track has-target-marker">
                    <div class="progress-fill" style="width:${pctNum.toFixed(1)}%;background:${fill}"></div>
                    <span class="progress-target-line" style="left:${saveTargetPct}%" title="Target ${saveTargetPct}%"></span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="analytics-empty-state">
            Belum ada data bulanan pada periode ini.
          </div>
        `}
      </section>

      <section class="card">
        <div class="section-head analytics-exp-head">
          <div>
            <h2 class="section-title">Top Kategori Pengeluaran</h2>
            <p class="analytics-card-sub tabular">
              ${expenseScope === 'current'
                ? (currentMonthObj ? `${escapeHtml(currentMonthObj.label)} • ` : 'Bulan Ini • ')
                : 'Akumulasi • '}${escapeHtml(maskAnalyticsMoney(formatRp(scopeExpenseTotal)))}
            </p>
          </div>
          <div class="analytics-mini-toggle" role="group" aria-label="Filter cakupan pengeluaran">
            <button
              type="button"
              class="analytics-mini-toggle-btn ${expenseScope === 'current' ? 'active' : ''}"
              data-action="set-analytics-expense-scope"
              data-scope="current"
            >Bulan Ini</button>
            <button
              type="button"
              class="analytics-mini-toggle-btn ${expenseScope === 'all' ? 'active' : ''}"
              data-action="set-analytics-expense-scope"
              data-scope="all"
            >Akumulasi</button>
          </div>
        </div>
        ${expensesSorted.length > 0 ? `
          <div class="analytics-donut-layout">
            <div class="analytics-donut-col">
              ${renderAnalyticsDonutSVG(expensesSorted, scopeExpenseTotal, state.analytics.selectedExpenseSlice, {
                dataAttr: 'data-analytics-exp-slice',
                defaultLabel: expenseScope === 'current' ? 'BULAN INI' : 'AKUMULASI',
                defaultSub: `${expensesSorted.length} kategori`,
                ariaLabel: 'Proporsi Kategori Pengeluaran'
              })}
            </div>
            <div class="analytics-donut-list bar-list">
              ${visibleExpenses.map((e) => {
                const ratio = scopeExpenseTotal > 0 ? e.amount / scopeExpenseTotal : 0;
                const isSel = state.analytics.selectedExpenseSlice === e.key;
                return `
                  <div class="bar-item is-clickable ${isSel ? 'is-selected' : ''}" data-analytics-exp-slice="${escapeHtml(e.key)}">
                    <div class="bar-item-top">
                      <span class="bar-item-name"><span class="row-dot" style="background:${e.color}"></span>${escapeHtml(e.name)}</span>
                      <span class="bar-item-val tabular">${escapeHtml(maskAnalyticsMoney(formatRp(e.amount)))} (${escapeHtml(formatPct(ratio))})</span>
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill" style="width:${(ratio * 100).toFixed(1)}%;background:${e.color}"></div>
                    </div>
                  </div>
                `;
              }).join('')}
              ${hasMoreExpenses ? `
                <button
                  type="button"
                  class="analytics-exp-toggle-btn"
                  data-action="toggle-analytics-expense-all"
                  aria-expanded="${showAllExpenses ? 'true' : 'false'}"
                >${showAllExpenses ? 'Sembunyikan' : `Lihat Semua (${expensesSorted.length})`}</button>
              ` : ''}
            </div>
          </div>
        ` : `
          <div class="analytics-empty-state">
            Belum ada pengeluaran tercatat${expenseScope === 'current' ? ' pada bulan ini' : ''}.
          </div>
        `}
      </section>
    `;
  }

  function renderAnalyticsPortfolioSubtab(summary) {
    const allInstruments = Array.isArray(summary.instruments) ? summary.instruments : [];
    const activePositiveAssets = allInstruments
      .filter((inst) => inst && Math.round(Number(inst.amount) || 0) > 0)
      .map((inst) => ({
        key: inst.name,
        name: inst.name,
        amount: Math.round(Number(inst.amount) || 0),
        color: inst.color || '#2563EB',
        raw: inst
      }))
      .sort((a, b) => b.amount - a.amount);

    const totalActiveAssets = activePositiveAssets.reduce((s, a) => s + a.amount, 0);

    // Alokasi Aset & Profil Risiko — murni 7 instrumen investasi (keluarkan Sisa Kas & Dana Darurat termasuk IDR/USD Cash)
    const activeInvestmentAssets = activePositiveAssets.filter((item) => isPortfolioInvestmentAsset(item.raw));
    const totalInvestmentPortfolio = activeInvestmentAssets.reduce((s, a) => s + a.amount, 0);

    if (state.analytics.selectedPortfolioSlice && !activeInvestmentAssets.some((a) => a.key === state.analytics.selectedPortfolioSlice)) {
      state.analytics.selectedPortfolioSlice = null;
    }

    // Risk Profile aggregation — investment instruments only
    let aggressiveTotal = 0;
    let defensiveTotal = 0;
    activeInvestmentAssets.forEach((item) => {
      const cls = classifyPortfolioAsset(item.raw);
      if (cls.isAggressive) aggressiveTotal += item.amount;
      else defensiveTotal += item.amount;
    });

    const aggrRatio = totalInvestmentPortfolio > 0 ? aggressiveTotal / totalInvestmentPortfolio : 0;
    const defRatio = totalInvestmentPortfolio > 0 ? defensiveTotal / totalInvestmentPortfolio : 0;

    // Currency Exposure aggregation — murni instrumen investasi (keluarkan Kas & Dana Darurat)
    let idrTotal = 0;
    let usdGlobalTotal = 0;
    activeInvestmentAssets.forEach((item) => {
      const cls = classifyPortfolioAsset(item.raw);
      if (cls.isUsdGlobal) usdGlobalTotal += item.amount;
      else idrTotal += item.amount;
    });

    const idrRatio = totalInvestmentPortfolio > 0 ? idrTotal / totalInvestmentPortfolio : 0;
    const usdRatio = totalInvestmentPortfolio > 0 ? usdGlobalTotal / totalInvestmentPortfolio : 0;

    // Asset Performance (Best & Worst) — investment instruments only (exclude Sisa Kas, USD Cash, Dana Darurat)
    const investPerfList = allInstruments
      .filter((inst) => isPortfolioInvestmentAsset(inst) && ((Number(inst.amount) || 0) > 0 || (inst.btcLiveMeta && inst.btcLiveMeta.hasActivePosition)))
      .map((inst) => {
        const meta = inst.btcLiveMeta || null;
        const pnlIdr = meta ? Math.round(Number(meta.unrealizedPlIdr) || 0) : 0;
        const pnlPct = meta ? (Number(meta.unrealizedPlPct) || 0) : 0;
        const supported = Boolean(window.AssetJournalStore && window.AssetJournalStore.isSupportedAssetName && window.AssetJournalStore.isSupportedAssetName(inst.name));
        return {
          name: inst.name,
          color: inst.color || '#2563EB',
          amount: Math.round(Number(inst.amount) || 0),
          pnlIdr,
          pnlPct,
          supported
        };
      })
      .sort((a, b) => (b.pnlPct - a.pnlPct) || (b.pnlIdr - a.pnlIdr));

    // Realized P/L & Dividend / Yield
    const realizedPlIdr = Math.round(Number(summary.portfolioRealizedPlIdr) || 0);
    const dividendIdr = Math.round(Number(summary.portfolioDividendIdr) || 0);
    const combinedRealizedDivIdr = realizedPlIdr + dividendIdr;
    const incomeBreakdown = Array.isArray(summary.portfolioIncomeBreakdown) ? summary.portfolioIncomeBreakdown : [];

    const formatSignedMoney = (val) => {
      if (state.hideBalance) return MASKED_ANALYTICS_NOMINAL;
      const num = Math.round(Number(val) || 0);
      if (num === 0) return 'Rp 0';
      return `${num > 0 ? '+' : '-'}${formatRp(Math.abs(num))}`;
    };

    const formatSignedPct = (ratio) => {
      const pct = (Number(ratio) || 0) * 100;
      if (Math.abs(pct) < 0.05) return '0,0%';
      const sign = pct > 0 ? '+' : '-';
      return `${sign}${Math.abs(pct).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
    };

    const riskProfileLabel = totalInvestmentPortfolio > 0
      ? (aggrRatio >= 0.6 ? 'Agresif' : (aggrRatio >= 0.35 ? 'Moderat' : 'Defensif'))
      : 'Belum Ada';

    return `
      <section class="card">
        <div class="section-head">
          <div>
            <h2 class="section-title">Alokasi Aset &amp; Profil Risiko</h2>
            <p class="analytics-card-sub">Ketuk segmen donat atau aset untuk melihat detail</p>
          </div>
          <span class="pct-chip tabular">${activeInvestmentAssets.length} Aset</span>
        </div>
        ${activeInvestmentAssets.length > 0 ? `
          <div class="analytics-donut-layout">
            <div class="analytics-donut-col">
              ${renderAnalyticsDonutSVG(activeInvestmentAssets, totalInvestmentPortfolio, state.analytics.selectedPortfolioSlice, {
                dataAttr: 'data-analytics-port-slice',
                defaultLabel: 'TOTAL ASET',
                defaultSub: totalInvestmentPortfolio > 0 ? '100,0% Portofolio' : '0,0% Portofolio',
                ariaLabel: 'Alokasi Aset Portofolio'
              })}
            </div>
            <div class="analytics-donut-list portfolio-alloc-list">
              ${activeInvestmentAssets.map((a) => {
                const ratio = totalInvestmentPortfolio > 0 ? a.amount / totalInvestmentPortfolio : 0;
                const isSel = state.analytics.selectedPortfolioSlice === a.key;
                return `
                  <button
                    type="button"
                    class="portfolio-alloc-row ${isSel ? 'is-selected' : ''}"
                    data-analytics-port-slice="${escapeHtml(a.key)}"
                  >
                    <span class="portfolio-alloc-left">
                      <span class="row-dot" style="background:${a.color}"></span>
                      <span class="portfolio-alloc-name">${escapeHtml(a.name)}</span>
                    </span>
                    <span class="portfolio-alloc-right tabular">
                      <span class="portfolio-alloc-val">${escapeHtml(maskAnalyticsMoney(formatRp(a.amount)))}</span>
                      <span class="portfolio-alloc-pct">${escapeHtml(formatPct(ratio))}</span>
                    </span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : `
          <div class="analytics-empty-state">
            Belum ada instrumen investasi aktif pada portofolio Anda.
          </div>
        `}

        <div class="risk-profile-box">
          <div class="risk-profile-head">
            <span class="risk-profile-title">Profil Risiko Otomatis</span>
            <span class="risk-profile-tag tabular">${riskProfileLabel}</span>
          </div>
          <div class="stacked-bar-track" role="img" aria-label="Profil Risiko Agresif vs Defensif">
            <div class="stacked-bar-seg is-aggr" style="width:${(aggrRatio * 100).toFixed(1)}%"></div>
            <div class="stacked-bar-seg is-def" style="width:${(defRatio * 100).toFixed(1)}%"></div>
          </div>
          <div class="stacked-legend-grid">
            <div class="stacked-legend-card">
              <div class="stacked-legend-top">
                <span class="legend-dot" style="background:#2563EB"></span>
                <span class="stacked-legend-lbl">Agresif</span>
                <strong class="stacked-legend-pct tabular">${escapeHtml(formatPct(aggrRatio))}</strong>
              </div>
              <div class="stacked-legend-amt tabular">${escapeHtml(maskAnalyticsMoney(formatRp(aggressiveTotal)))}</div>
            </div>
            <div class="stacked-legend-card">
              <div class="stacked-legend-top">
                <span class="legend-dot" style="background:#38BDF8"></span>
                <span class="stacked-legend-lbl">Defensif &amp; Likuid</span>
                <strong class="stacked-legend-pct tabular">${escapeHtml(formatPct(defRatio))}</strong>
              </div>
              <div class="stacked-legend-amt tabular">${escapeHtml(maskAnalyticsMoney(formatRp(defensiveTotal)))}</div>
            </div>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="section-head">
          <div>
            <h2 class="section-title">Eksposur Mata Uang (IDR vs USD/Global)</h2>
            <p class="analytics-card-sub">Perbandingan aset berbasis Rupiah &amp; Dolar/Global</p>
          </div>
        </div>
        ${totalInvestmentPortfolio > 0 ? `
          <div class="stacked-bar-track is-currency" role="img" aria-label="Eksposur Mata Uang IDR vs USD Global">
            <div class="stacked-bar-seg is-idr" style="width:${(idrRatio * 100).toFixed(1)}%"></div>
            <div class="stacked-bar-seg is-usd" style="width:${(usdRatio * 100).toFixed(1)}%"></div>
          </div>
          <div class="stacked-legend-grid">
            <div class="stacked-legend-card">
              <div class="stacked-legend-top">
                <span class="legend-dot" style="background:#1D4ED8"></span>
                <span class="stacked-legend-lbl">Berbasis IDR</span>
                <strong class="stacked-legend-pct tabular">${escapeHtml(formatPct(idrRatio))}</strong>
              </div>
              <div class="stacked-legend-amt tabular">${escapeHtml(maskAnalyticsMoney(formatRp(idrTotal)))}</div>
            </div>
            <div class="stacked-legend-card">
              <div class="stacked-legend-top">
                <span class="legend-dot" style="background:#0EA5E9"></span>
                <span class="stacked-legend-lbl">USD / Global</span>
                <strong class="stacked-legend-pct tabular">${escapeHtml(formatPct(usdRatio))}</strong>
              </div>
              <div class="stacked-legend-amt tabular">${escapeHtml(maskAnalyticsMoney(formatRp(usdGlobalTotal)))}</div>
            </div>
          </div>
        ` : `
          <div class="analytics-empty-state">
            Belum ada data aset untuk menghitung eksposur mata uang.
          </div>
        `}
      </section>

      <section class="card">
        <div class="section-head">
          <div>
            <h2 class="section-title">Performa Aset (Best &amp; Worst)</h2>
            <p class="analytics-card-sub">Urutan PnL instrumen investasi dari tertinggi ke terendah</p>
          </div>
          <span class="pct-chip tabular">${investPerfList.length} Instrumen</span>
        </div>
        ${investPerfList.length > 0 ? `
          <div class="perf-rank-list">
            ${investPerfList.map((item, idx) => {
              const toneClass = item.pnlPct > 0.0001 || item.pnlIdr > 0
                ? 'is-pos'
                : (item.pnlPct < -0.0001 || item.pnlIdr < 0 ? 'is-neg' : 'is-neutral');
              const clickableAttrs = item.supported
                ? `data-action="open-asset-detail" data-asset-name="${escapeHtml(item.name)}"`
                : '';
              return `
                <div class="perf-rank-row ${item.supported ? 'is-clickable' : ''}" ${clickableAttrs}>
                  <div class="perf-rank-left">
                    <span class="perf-rank-num tabular">${idx + 1}</span>
                    <span class="row-dot" style="background:${item.color}"></span>
                    <div class="perf-rank-info">
                      <span class="perf-rank-name">${escapeHtml(item.name)}</span>
                      <span class="perf-rank-val tabular">Nilai: ${escapeHtml(maskAnalyticsMoney(formatRp(item.amount)))}</span>
                    </div>
                  </div>
                  <div class="perf-rank-right tabular">
                    <span class="perf-rank-pnl ${toneClass}">${escapeHtml(formatSignedMoney(item.pnlIdr))}</span>
                    <span class="perf-pct-badge ${toneClass}">${escapeHtml(formatSignedPct(item.pnlPct))}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="analytics-empty-state">
            Belum ada instrumen investasi aktif. Tambahkan transaksi pada Jurnal Aset untuk memantau performa.
          </div>
        `}
      </section>

      ${renderPortfolioGrowthCard(summary)}

      <section class="card realized-compact-card">
        <div class="realized-compact-head">
          <h2 class="section-title">Realized P/L &amp; Dividen</h2>
          <div class="realized-compact-total tabular ${combinedRealizedDivIdr > 0 ? 'is-pos' : (combinedRealizedDivIdr < 0 ? 'is-neg' : '')}">
            ${escapeHtml(formatSignedMoney(combinedRealizedDivIdr))}
          </div>
        </div>
        <div class="realized-sub-grid">
          <div class="realized-sub-card">
            <span class="realized-sub-lbl">Realized P/L</span>
            <strong class="realized-sub-val tabular ${realizedPlIdr > 0 ? 'is-pos' : (realizedPlIdr < 0 ? 'is-neg' : '')}">
              ${escapeHtml(formatSignedMoney(realizedPlIdr))}
            </strong>
          </div>
          <div class="realized-sub-card">
            <span class="realized-sub-lbl">Dividen / Yield</span>
            <strong class="realized-sub-val tabular ${dividendIdr > 0 ? 'is-pos' : ''}">
              ${escapeHtml(formatSignedMoney(dividendIdr))}
            </strong>
          </div>
        </div>
        ${incomeBreakdown.length > 0 ? `
          <div class="realized-breakdown">
            <div class="realized-breakdown-title">Rincian per Instrumen</div>
            ${incomeBreakdown.map((b) => {
              const tTone = b.totalIdr > 0 ? 'is-pos' : (b.totalIdr < 0 ? 'is-neg' : 'is-neutral');
              return `
                <div class="realized-breakdown-row">
                  <span class="realized-breakdown-name">
                    <span class="row-dot" style="background:${b.color}"></span>
                    ${escapeHtml(b.name)}
                  </span>
                  <span class="realized-breakdown-vals tabular">
                    <strong class="${tTone}">${escapeHtml(formatSignedMoney(b.totalIdr))}</strong>
                  </span>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
      </section>

      ${renderCompoundingSimulationCard(summary)}
    `;
  }

  function renderPortfolioGrowthCard(summary) {
    const series = (summary && Array.isArray(summary.monthlySeries)) ? summary.monthlySeries : [];
    if (state.selectedChartIdx == null || state.selectedChartIdx >= series.length) {
      state.selectedChartIdx = Math.max(0, series.length - 1);
    }
    const activePoint = series[state.selectedChartIdx];
    const step = getChartStepForView('view-analytics', series.length);

    return `
      <!-- Portfolio Investment Growth Combo Chart (Total Equity vs Akumulasi Modal + Setoran Bulanan) -->
      <section class="card chart-card" aria-label="Grafik Perkembangan Portofolio Investasi">
        <div class="chart-header">
          <h2 class="section-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
            Grafik Perkembangan Portofolio Investasi
          </h2>
          <div class="chart-legend">
            ${step > 1 ? `<span class="chart-step-chip">Interval ${step} bln</span>` : ''}
            <span class="legend-item"><span class="legend-line-solid is-emerald"></span>Total Equity</span>
            <span class="legend-item"><span class="legend-line-dashed is-gray"></span>Akumulasi Modal</span>
            <span class="legend-item"><span class="legend-bar is-emerald-soft"></span>Setoran Bulanan</span>
          </div>
        </div>

        ${activePoint ? `
          <div id="growth-chart-readout" class="chart-readout is-emerald">
            ${renderGrowthReadoutHtml(activePoint)}
          </div>
        ` : ''}

        <div id="growth-chart-wrap" class="chart-wrap is-scrubbable">
          ${renderGrowthChartSVG(series, state.selectedChartIdx)}
        </div>
      </section>
    `;
  }

  function renderCompoundingSimulationCard(summary) {
    const simParams = getEffectiveSimParams(summary);
    const simProj = computeCompoundingProjection(simParams);
    const activeSimYear = (state.sim.selectedYear != null && state.sim.selectedYear >= 0 && state.sim.selectedYear <= simParams.years)
      ? state.sim.selectedYear
      : simParams.years;
    const activeSimPt = simProj.points[activeSimYear] || simProj.points[simProj.points.length - 1];
    const yearsRangePct = (((simParams.years - 1) / (SIM_MAX_YEARS - 1)) * 100).toFixed(1);
    const cagrRangePct = (((simParams.cagr - 1) / (SIM_MAX_CAGR - 1)) * 100).toFixed(1);
    const cagrDisplay = Number.isInteger(simParams.cagr)
      ? String(simParams.cagr)
      : simParams.cagr.toFixed(1).replace('.', ',');
    const badgeDisplay = formatSimBadgeText(simProj.profitRatio, simProj.multiple);

    const pFmt = maskSimMoney(formatSimRp(simProj.totalPrincipal));
    const prFmt = maskSimMoney('+' + formatSimRp(simProj.totalProfit));
    const fFmt = maskSimMoney(formatSimRp(simProj.totalAsset));
    const simInitialDisplay = state.hideBalance ? MASKED_SIM_NOMINAL : simParams.initial.toLocaleString('id-ID');
    const simMonthlyDisplay = state.hideBalance ? MASKED_SIM_NOMINAL : simParams.monthly.toLocaleString('id-ID');
    const simPrefixHiddenAttr = state.hideBalance ? ' hidden' : '';

    return `
      <!-- Asset Growth Simulation Card (Compounding / CAGR) -->
      <section class="card chart-card sim-card" aria-label="Simulasi Pertumbuhan Aset Compounding">
        <div class="sim-header">
          <h2 class="section-title sim-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15c3.5-1 6.5-3.5 11-10"/><polyline points="14 5 18 5 18 9"/></svg>
            <span>Simulasi Pertumbuhan Aset</span>
          </h2>
          <button type="button" id="sim-reset-btn" class="sim-reset-btn" ${simParams.isCustomized ? '' : 'hidden'}>Reset Default</button>
        </div>

        <!-- Compact Controls: 2-col Money Inputs + Unified Sliders Container -->
        <div class="sim-controls-stack">
          <div class="sim-money-grid">
            <div class="sim-control-box">
              <label class="sim-control-label" for="sim-initial-input">Modal Awal</label>
              <div class="sim-money-field">
                <span class="sim-money-prefix"${simPrefixHiddenAttr}>Rp</span>
                <input id="sim-initial-input" class="sim-money-input tabular" type="text" inputmode="numeric"
                  value="${escapeHtml(simInitialDisplay)}" aria-label="Modal Awal Rupiah" />
              </div>
            </div>

            <div class="sim-control-box">
              <label class="sim-control-label" for="sim-monthly-input">Setoran Bulanan</label>
              <div class="sim-money-field">
                <span class="sim-money-prefix"${simPrefixHiddenAttr}>Rp</span>
                <input id="sim-monthly-input" class="sim-money-input tabular" type="text" inputmode="numeric"
                  value="${escapeHtml(simMonthlyDisplay)}" aria-label="Setoran Bulanan Rupiah" />
              </div>
            </div>
          </div>

          <div class="sim-sliders-box">
            <div class="sim-slider-row">
              <div class="sim-slider-top">
                <label class="sim-control-label" for="sim-years-input">Jangka Waktu</label>
                <div class="sim-pill-input">
                  <input id="sim-years-input" class="sim-inline-num tabular" type="text" inputmode="numeric"
                    value="${simParams.years}" aria-label="Jangka Waktu Tahun" />
                  <span>Tahun</span>
                </div>
              </div>
              <input id="sim-years-range" class="sim-range is-blue" type="range" min="1" max="${SIM_MAX_YEARS}" step="1"
                value="${simParams.years}" style="--pct:${yearsRangePct}%" aria-label="Geser Jangka Waktu Tahun" />
              <div class="sim-range-scale tabular"><span>1 thn</span><span>35 thn</span><span>70 thn</span></div>
            </div>

            <div class="sim-slider-row">
              <div class="sim-slider-top">
                <label class="sim-control-label" for="sim-cagr-input">Estimasi Return / CAGR</label>
                <div class="sim-pill-input is-emerald">
                  <input id="sim-cagr-input" class="sim-inline-num tabular" type="text" inputmode="decimal"
                    value="${escapeHtml(cagrDisplay)}" aria-label="Estimasi Return CAGR Persen per Tahun" />
                  <span>% / thn</span>
                </div>
              </div>
              <input id="sim-cagr-range" class="sim-range is-emerald" type="range" min="1" max="${SIM_MAX_CAGR}" step="0.5"
                value="${simParams.cagr}" style="--pct:${cagrRangePct}%" aria-label="Geser Estimasi Return CAGR" />
              <div class="sim-range-scale tabular"><span>1%</span><span>35%</span><span>70%</span></div>
            </div>
          </div>
        </div>

        <!-- Compact Single Simulation Result Summary Block -->
        <div class="sim-summary-box">
          <div class="sim-summary-top">
            <span class="sim-sum-label is-final-lbl">Total Nilai Akhir</span>
            <div class="sim-summary-hero">
              <span id="sim-sum-final" class="sim-sum-hero-val ${fFmt.length >= 16 ? 'is-long' : ''} ${fFmt.length >= 19 ? 'is-xlong' : ''} tabular">${escapeHtml(fFmt)}</span>
              <span id="sim-sum-profit-pct" class="sim-sum-badge tabular">${escapeHtml(badgeDisplay)}</span>
            </div>
          </div>
          <div class="sim-summary-bottom">
            <div class="sim-sum-col">
              <span class="sim-sum-label">Total Modal</span>
              <span id="sim-sum-principal" class="sim-sum-val ${pFmt.length >= 16 ? 'is-long' : ''} ${pFmt.length >= 19 ? 'is-xlong' : ''} tabular">${escapeHtml(pFmt)}</span>
            </div>
            <div class="sim-sum-col">
              <span class="sim-sum-label">Estimasi Profit</span>
              <span id="sim-sum-profit" class="sim-sum-val is-emerald ${prFmt.length >= 16 ? 'is-long' : ''} ${prFmt.length >= 19 ? 'is-xlong' : ''} tabular">${escapeHtml(prFmt)}</span>
            </div>
          </div>
        </div>

        <!-- Legend & Chart Area with Dynamic Hover/Touch Tooltip Bar -->
        <div class="sim-chart-stage">
          <div class="chart-legend sim-chart-legend">
            <span class="legend-item"><span class="legend-line-dashed"></span>Total Modal Disetor</span>
            <span class="legend-item"><span class="legend-dot" style="background:#10B981"></span>Estimasi Nilai Aset</span>
          </div>

          <div id="sim-chart-readout" class="sim-chart-tooltip${state.sim.isInspecting ? ' is-visible' : ''}" aria-live="polite">
            ${state.sim.isInspecting ? renderSimReadoutHtml(activeSimPt) : renderSimReadoutPlaceholderHtml()}
          </div>

          <div id="sim-chart-wrap" class="chart-wrap is-scrubbable">
            ${renderCompoundingChartSVG(simProj, activeSimYear)}
          </div>
        </div>
      </section>
    `;
  }

  function renderAnalytics() {
    const root = document.getElementById('view-analytics');
    if (!root) return;
    const summary = computePortfolioSummary();
    const activeSubTab = (state.analytics && state.analytics.subTab === 'portfolio') ? 'portfolio' : 'cashflow';

    if (!isEffectivePro()) {
      root.innerHTML = `
        <div class="pro-paywall-stage pro-paywall-stage--analytics">
          <div class="pro-paywall-blur-layer pro-paywall-blur-layer--analytics" aria-hidden="true">
            <div class="stack-md analytics-view-wrap">
              <div class="analytics-subtab-bar">
                <span class="analytics-subtab-btn ${activeSubTab === 'cashflow' ? 'active' : ''}">Arus Kas</span>
                <span class="analytics-subtab-btn ${activeSubTab === 'portfolio' ? 'active' : ''}">Portofolio</span>
              </div>
              ${activeSubTab === 'portfolio'
                ? renderAnalyticsPortfolioSubtab(summary)
                : renderAnalyticsCashflowSubtab(summary)
              }
            </div>
          </div>

          <div class="pro-paywall-overlay">
            <div class="pro-paywall-card" data-onboarding-target="stats-${activeSubTab}" role="region" aria-label="Fitur GrowFlow PRO">
              <div class="pro-paywall-badge-row">
                <span class="pro-paywall-lock-icon" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </span>
                <span class="pro-paywall-pill">GrowFlow PRO</span>
              </div>
              <h2 class="pro-paywall-title">Buka Analisis Lengkap di GrowFlow PRO</h2>
              <ul class="pro-paywall-points">
                <li>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                  <span>Analisis Arus Kas &amp; Runway Dana Darurat</span>
                </li>
                <li>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                  <span>Profil Risiko &amp; Eksposur Mata Uang</span>
                </li>
                <li>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                  <span>Simulasi Compounding Aset</span>
                </li>
              </ul>
              <button type="button" class="btn-primary pro-paywall-cta" data-action="open-upgrade-pro-modal">
                Upgrade ke PRO
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    root.innerHTML = `
      <div class="stack-md analytics-view-wrap" data-onboarding-target="stats-${activeSubTab}">
        <div class="analytics-subtab-bar" role="tablist" aria-label="Sub-menu Statistik">
          <button
            type="button"
            role="tab"
            class="analytics-subtab-btn ${activeSubTab === 'cashflow' ? 'active' : ''}"
            data-action="set-analytics-subtab"
            data-subtab="cashflow"
            aria-selected="${activeSubTab === 'cashflow' ? 'true' : 'false'}"
          >Arus Kas</button>
          <button
            type="button"
            role="tab"
            class="analytics-subtab-btn ${activeSubTab === 'portfolio' ? 'active' : ''}"
            data-action="set-analytics-subtab"
            data-subtab="portfolio"
            aria-selected="${activeSubTab === 'portfolio' ? 'true' : 'false'}"
          >Portofolio</button>
        </div>

        ${activeSubTab === 'portfolio'
          ? renderAnalyticsPortfolioSubtab(summary)
          : renderAnalyticsCashflowSubtab(summary)
        }
      </div>
    `;

    if (activeSubTab === 'cashflow') {
      const chartWrap = document.getElementById('analytics-chart-wrap');
      if (chartWrap) {
        bindChartScrub(chartWrap, (idx) => {
          if (idx === state.selectedAnalyticsChartIdx) return false;
          state.selectedAnalyticsChartIdx = idx;
          updateAnalyticsChartDOM(summary);
          return true;
        });
      }
    } else {
      const growthChartWrap = document.getElementById('growth-chart-wrap');
      if (growthChartWrap) {
        bindChartScrub(growthChartWrap, (idx) => {
          if (idx === state.selectedChartIdx) return false;
          state.selectedChartIdx = idx;
          updateGrowthChartDOM(summary);
          return true;
        });
      }
      bindSimulationControls(summary);
      const simChartWrap = document.getElementById('sim-chart-wrap');
      if (simChartWrap) {
        bindChartScrub(simChartWrap, (yr) => {
          const wasInspecting = state.sim.isInspecting;
          const curActive = state.sim.selectedYear != null ? state.sim.selectedYear : state.sim.years;
          if (wasInspecting && yr === curActive) return false;
          state.sim.isInspecting = true;
          state.sim.selectedYear = yr === state.sim.years ? null : yr;
          updateSimChartOnlyDOM(summary);
          return true;
        });
        if (simChartWrap.dataset.simHoverBound !== '1') {
          simChartWrap.dataset.simHoverBound = '1';
          simChartWrap.addEventListener('pointerleave', (e) => {
            if (e.pointerType === 'mouse' && state.sim.isInspecting) {
              state.sim.isInspecting = false;
              state.sim.selectedYear = null;
              updateSimChartOnlyDOM(computePortfolioSummary());
            }
          });
        }
      }
    }
  }

  function renderAuthCard() {
    const user = state.auth.user;
    const status = state.auth.syncStatus;
    const journalSync = (window.AssetJournalStore && typeof window.AssetJournalStore.getSyncStatus === 'function')
      ? window.AssetJournalStore.getSyncStatus()
      : { pendingCount: 0, syncing: false, lastError: null };
    const isSyncingNow = status === 'syncing' || Boolean(journalSync.syncing) || resumeSyncInFlight;
    const hasPendingJournal = Number(journalSync.pendingCount) > 0;
    const hasPendingAny = Boolean(pendingCloudSync) || hasPendingJournal;
    const syncErrorMsg = state.auth.syncError || journalSync.lastError || null;

    let badgeClass = 'is-local';
    let badgeText = 'Mode Lokal';
    if (user) {
      if (isSyncingNow) {
        badgeClass = 'is-syncing';
        badgeText = 'Menyinkronkan...';
      } else if (status === 'offline' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        badgeClass = 'is-offline';
        badgeText = hasPendingJournal ? `Offline (${journalSync.pendingCount} Antre)` : 'Offline (Antre Sync)';
      } else if (status === 'error' || (hasPendingJournal && journalSync.lastError)) {
        badgeClass = 'is-error';
        badgeText = hasPendingJournal ? `Gagal Sync (${journalSync.pendingCount})` : 'Gagal Sync';
      } else if (hasPendingAny) {
        badgeClass = 'is-offline';
        badgeText = hasPendingJournal ? `Antre Sync (${journalSync.pendingCount})` : 'Menunggu Sync';
      } else if (status === 'synced') {
        badgeClass = 'is-synced';
        badgeText = 'Tersinkron Cloud';
      } else {
        badgeClass = 'is-synced';
        badgeText = 'Terhubung';
      }
    }

    if (user) {
      const meta = user.user_metadata || {};
      const displayName = meta.full_name || meta.name || (user.email ? user.email.split('@')[0] : 'Pengguna');
      const email = user.email || '';
      const rawAvatarUrl = String(meta.avatar_url || meta.picture || '').trim();
      const avatarUrl = /^https:\/\//i.test(rawAvatarUrl) ? rawAvatarUrl : '';
      const initial = String(displayName || 'U').trim().charAt(0).toUpperCase();
      const lastSync = formatSyncTime(state.auth.lastSyncedAt);

      let tierBadgeHtml = '';
      if (isMasterAccount()) {
        tierBadgeHtml = `
          <div class="account-tier-row">
            <span class="tier-badge is-master">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
              <span>Master</span>
            </span>
          </div>
        `;
      } else if (isEffectivePro()) {
        const expText = state.access.pro_expires_at
          ? `PRO • Berlaku s/d ${formatProDateId(state.access.pro_expires_at)}`
          : 'PRO • Lifetime';
        tierBadgeHtml = `
          <div class="account-tier-row">
            <span class="tier-badge is-pro">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
              <span>${escapeHtml(expText)}</span>
            </span>
          </div>
        `;
      } else {
        tierBadgeHtml = `
          <div class="account-tier-row">
            <span class="tier-badge is-free">Free</span>
            <button type="button" class="btn-upgrade-inline" data-action="open-upgrade-pro-modal">Upgrade PRO</button>
          </div>
        `;
      }

      const pendingMetaNote = hasPendingJournal
        ? ` <strong>${journalSync.pendingCount} transaksi jurnal</strong> belum tersinkron ke cloud — ketuk <em>Sinkronkan Sekarang</em>.`
        : (pendingCloudSync ? ' Ada perubahan lokal menunggu sinkronisasi ke cloud.' : '');
      const errorMetaNote = syncErrorMsg && (status === 'error' || hasPendingJournal)
        ? ` Detail: ${escapeHtml(String(syncErrorMsg).slice(0, 120))}.`
        : '';

      return `
        <section class="card" data-onboarding-target="account-cloud">
          <div class="section-head">
            <div class="auth-brand-head">
              <span class="auth-brand-logo" aria-hidden="true">
                <img src="./icons/logo-growflow.png?v=3" alt="GrowFlow" />
              </span>
              <h2 class="section-title">Akun GrowFlow &amp; Cloud</h2>
            </div>
            <span class="auth-status-badge ${badgeClass}">${escapeHtml(badgeText)}</span>
          </div>
          <div class="auth-profile-row">
            ${avatarUrl
              ? `<img class="auth-avatar" src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(displayName)}" referrerpolicy="no-referrer" />`
              : `<span class="auth-avatar" aria-hidden="true">${escapeHtml(initial)}</span>`
            }
            <div class="auth-profile-info">
              <p class="auth-profile-name">${escapeHtml(displayName)}</p>
              <p class="auth-profile-email">${escapeHtml(email)}</p>
              ${tierBadgeHtml}
            </div>
            <button type="button" class="btn-logout-compact" data-action="google-logout" ${state.auth.busy ? 'disabled' : ''} title="Keluar dari akun Google">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              <span>Keluar</span>
            </button>
          </div>
          <p class="auth-sync-meta">
            Data otomatis tersinkron secara realtime dan dilindungi akses privat (hanya akun Anda yang dapat mengakses).${lastSync ? ` Terakhir sinkron: <strong class="tabular">${escapeHtml(lastSync)}</strong>.` : ''}${pendingMetaNote}${errorMetaNote}
          </p>
          <div class="auth-actions-row">
            <button type="button" class="btn-secondary auth-sync-btn" data-action="sync-cloud-now" ${isSyncingNow || state.auth.busy ? 'disabled' : ''}>
              ${isSyncingNow ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}
            </button>
          </div>
        </section>
      `;
    }

    return `
      <section class="card" data-onboarding-target="account-cloud">
        <div class="section-head">
          <div class="auth-brand-head">
            <span class="auth-brand-logo" aria-hidden="true">
              <img src="./icons/logo-growflow.png?v=3" alt="GrowFlow" />
            </span>
            <h2 class="section-title">Akun GrowFlow &amp; Cloud</h2>
          </div>
          <span class="auth-status-badge ${badgeClass}">${escapeHtml(badgeText)}</span>
        </div>
        <p style="margin:0 0 12px;color:var(--ink-secondary);font-size:13px;">
          Masuk dengan Google ke <strong>GrowFlow</strong> untuk menyimpan &amp; menyinkronkan data keuangan Anda secara realtime antar perangkat. Data lokal yang sudah Anda catat akan otomatis dimigrasi saat pertama kali login.
        </p>
        <button type="button" class="btn-google-login" data-action="google-login" ${state.auth.busy ? 'disabled' : ''}>
          ${state.auth.busy
            ? '<span class="btn-google-spinner" aria-hidden="true"></span>'
            : `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              </svg>`
          }
          <span>${state.auth.busy ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}</span>
        </button>
      </section>
    `;
  }

  function isRunningStandalonePwa() {
    try {
      if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
        return true;
      }
      if (typeof window !== 'undefined' && window.navigator && window.navigator.standalone === true) {
        return true;
      }
    } catch (err) {}
    return false;
  }

  function getTrashBadgeClass(item) {
    if (!item) return 'is-neutral';
    if (item.kind === 'month') return 'is-blue';
    if (item.kind === 'asset_tx') {
      const b = String(item.badge || '').toLowerCase();
      if (b.includes('saham') || b.includes('us') || b.includes('btc')) return 'is-indigo';
      if (b.includes('bonds') || b.includes('rdpu') || b.includes('gold')) return 'is-amber';
      if (b.includes('darurat')) return 'is-teal';
      return 'is-emerald';
    }
    if (item.kind === 'initial_asset') return 'is-emerald';
    return 'is-slate';
  }

  function renderTrashView() {
    const root = document.getElementById('view-data');
    const items = Array.isArray(state.trash) ? state.trash : [];
    const count = items.length;

    const listHtml = count === 0
      ? `
        <div class="trash-empty-state">
          <div class="trash-empty-icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </div>
          <h3>Sampah Kosong</h3>
          <p>Bulan Cashflow atau transaksi yang Anda hapus akan tersimpan sementara di sini (maks. ${TRASH_MAX_ITEMS} item terakhir) agar mudah dipulihkan.</p>
        </div>
      `
      : `
        <div class="trash-list">
          ${items.map((item) => {
            const badgeCls = getTrashBadgeClass(item);
            const nominalText = formatTrashNominal(item);
            const timeText = formatTrashTimestamp(item.deletedAt);
            return `
              <article class="trash-item-card" data-trash-id="${escapeHtml(item.trashId)}">
                <div class="trash-item-top">
                  <span class="trash-type-badge ${badgeCls}">${escapeHtml(item.badge)}</span>
                  <span class="trash-item-time">${escapeHtml(timeText)}</span>
                </div>
                <div class="trash-item-mid">
                  <div class="trash-item-info">
                    <h4 class="trash-item-title">${escapeHtml(item.title)}</h4>
                    ${item.subtitle ? `<p class="trash-item-sub">${escapeHtml(item.subtitle)}</p>` : ''}
                  </div>
                  <div class="trash-item-amount tabular">${escapeHtml(nominalText)}</div>
                </div>
                <div class="trash-item-actions">
                  <button type="button" class="trash-btn-restore" data-action="restore-trash-item" data-trash-id="${escapeHtml(item.trashId)}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
                    <span>Pulihkan</span>
                  </button>
                  <button type="button" class="trash-btn-perm-del" data-action="perm-delete-trash-item" data-trash-id="${escapeHtml(item.trashId)}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    <span>Hapus Permanen</span>
                  </button>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `;

    root.innerHTML = `
      <div class="stack-md">
        <section class="card trash-page-card">
          <div class="trash-page-head">
            <div class="trash-page-head-left">
              <button type="button" class="icon-btn trash-back-btn" data-action="close-trash-view" aria-label="Kembali ke Akun">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <div>
                <div class="trash-title-row">
                  <h2 class="section-title">Sampah (Riwayat Hapus)</h2>
                  <span class="trash-quota-pill tabular">${count}/${TRASH_MAX_ITEMS}</span>
                </div>
                <p class="trash-page-sub">Maksimal ${TRASH_MAX_ITEMS} item terakhir yang dihapus</p>
              </div>
            </div>
            <button type="button" class="btn-danger-soft trash-empty-btn" data-action="empty-trash" ${count === 0 ? 'disabled' : ''}>
              Kosongkan Sampah
            </button>
          </div>

          <div class="trash-info-banner">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
            <span>Item di Sampah tidak dihitung dalam Total Aset, Sisa Kas, maupun Statistik. Jika melebihi ${TRASH_MAX_ITEMS} item, item terlama otomatis dihapus permanen.</span>
          </div>

          ${listHtml}
        </section>
      </div>
    `;
  }

  // ==========================================================================
  // Panel Master (Khusus role === 'master')
  // ==========================================================================

  async function loadMasterPanelData() {
    if (!supabaseClient || !isMasterAccount()) return;
    state.masterPanel.loading = true;
    state.masterPanel.error = null;
    if (state.activeTab === 'data' && state.accountSubView === 'master') {
      renderMasterPanelView();
    }

    try {
      const [summaryRes, usersRes] = await Promise.all([
        supabaseClient.rpc('master_get_dashboard_summary'),
        supabaseClient.rpc('master_list_users')
      ]);

      if (summaryRes.error) throw summaryRes.error;
      if (usersRes.error) throw usersRes.error;

      state.masterPanel.summary = (summaryRes.data && typeof summaryRes.data === 'object')
        ? summaryRes.data
        : null;
      state.masterPanel.users = Array.isArray(usersRes.data) ? usersRes.data : [];
      state.masterPanel.loading = false;
      state.masterPanel.error = null;

      if (state.masterPanel.summary && typeof state.masterPanel.summary.pro_daily_ai_limit === 'number') {
        state.access.pro_daily_ai_limit = state.masterPanel.summary.pro_daily_ai_limit;
      }
    } catch (err) {
      console.warn('loadMasterPanelData error:', err);
      state.masterPanel.loading = false;
      state.masterPanel.error = (err && err.message) || 'Gagal memuat data Panel Master.';
    }

    if (state.activeTab === 'data' && state.accountSubView === 'master') {
      renderMasterPanelView();
    }
  }

  function getFilteredMasterUsers() {
    const users = Array.isArray(state.masterPanel.users) ? state.masterPanel.users : [];
    const q = String(state.masterPanel.search || '').trim().toLowerCase();
    const filter = state.masterPanel.filter || 'all';
    const sevenDaysAgo = Date.now() - 7 * 86400000;

    return users.filter((u) => {
      if (filter === 'pro' && u.effective_plan !== 'pro' && u.role !== 'master') return false;
      if (filter === 'free' && (u.effective_plan === 'pro' || u.role === 'master')) return false;
      if (filter === 'active7d') {
        const ts = Date.parse(u.last_active_at || '');
        if (!Number.isFinite(ts) || ts < sevenDaysAgo) return false;
      }
      if (q) {
        const hay = `${u.full_name || ''} ${u.email || ''} ${u.admin_note || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderMasterUsersListHtml() {
    const mp = state.masterPanel;
    const dailyLimit = Math.max(1, Math.round(Number(
      (mp.summary && mp.summary.pro_daily_ai_limit) || state.access.pro_daily_ai_limit || 20
    )));

    if (mp.loading && (!mp.users || mp.users.length === 0)) {
      return `
        <div class="master-empty-state">
          <p>Memuat daftar pengguna...</p>
        </div>
      `;
    }

    const filtered = getFilteredMasterUsers();
    if (filtered.length === 0) {
      return `
        <div class="master-empty-state">
          <p>Tidak ada pengguna yang cocok dengan filter atau pencarian saat ini.</p>
        </div>
      `;
    }

    return `
      <div class="master-user-list">
        ${filtered.map((u) => {
          const isMasterRow = u.role === 'master';
          const isProRow = isMasterRow || u.effective_plan === 'pro';
          const name = String(u.full_name || '').trim() || (u.email ? String(u.email).split('@')[0] : 'Pengguna');
          const email = String(u.email || '');
          const initial = name.charAt(0).toUpperCase();
          const lastActiveLabel = formatRelativeTimeId(u.last_active_at);
          const createdLabel = formatProDateId(u.created_at) || '—';
          const usedToday = Math.max(0, Math.round(Number(u.ai_used_today) || 0));
          const usedTotal = Math.max(0, Math.round(Number(u.ai_used_total) || 0));
          const noteText = String(u.admin_note || '').trim();

          let statusBadge = '';
          if (isMasterRow) {
            statusBadge = `<span class="tier-badge is-master">Master</span>`;
          } else if (isProRow) {
            const rem = u.pro_expires_at
              ? `PRO • ${formatProDateId(u.pro_expires_at)} (${formatRemainingProDays(u.pro_expires_at)})`
              : 'PRO • Lifetime';
            statusBadge = `<span class="tier-badge is-pro">${escapeHtml(rem)}</span>`;
          } else {
            const wasExpired = u.plan === 'pro' && u.pro_expires_at;
            statusBadge = `<span class="tier-badge is-free">${wasExpired ? 'Free (PRO Habis)' : 'Free'}</span>`;
          }

          return `
            <article class="master-user-card${u.ai_suspended ? ' is-suspended' : ''}">
              <div class="master-user-top">
                <div class="master-user-ident">
                  <span class="master-user-avatar${isMasterRow ? ' is-master' : (isProRow ? ' is-pro' : '')}" aria-hidden="true">${escapeHtml(initial)}</span>
                  <div class="master-user-copy">
                    <div class="master-user-name-row">
                      <h4>${escapeHtml(name)}</h4>
                    </div>
                    <p class="master-user-email">${escapeHtml(email)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  class="btn-secondary master-manage-btn"
                  data-action="open-master-edit-user"
                  data-user-id="${escapeHtml(u.user_id)}"
                >Atur Paket</button>
              </div>

              <div class="master-user-badges">
                ${statusBadge}
                ${u.ai_suspended ? `<span class="tier-badge is-suspended">AI Dibatasi</span>` : ''}
              </div>

              <div class="master-user-meta-grid">
                <div class="master-meta-item">
                  <span class="master-meta-label">Aktivitas</span>
                  <span class="master-meta-val">Terakhir aktif: <strong>${escapeHtml(lastActiveLabel)}</strong> • Daftar: ${escapeHtml(createdLabel)}</span>
                </div>
                <div class="master-meta-item">
                  <span class="master-meta-label">Pemakaian AI</span>
                  <span class="master-meta-val tabular">Hari ini: <strong>${isMasterRow ? `${usedToday}x (∞)` : `${usedToday}/${dailyLimit}`}</strong> • Total: <strong>${usedTotal}x</strong></span>
                </div>
              </div>

              ${noteText ? `
                <div class="master-user-note">
                  <span class="master-note-tag">Catatan</span>
                  <span>${escapeHtml(noteText)}</span>
                </div>
              ` : ''}
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderMasterPanelView() {
    if (!isMasterAccount()) {
      state.accountSubView = 'main';
      renderDataTab();
      return;
    }

    const root = document.getElementById('view-data');
    if (!root) return;

    const mp = state.masterPanel;
    const s = mp.summary || {};
    const users = Array.isArray(mp.users) ? mp.users : [];
    const sevenDaysAgo = Date.now() - 7 * 86400000;
    const totalCount = users.length;
    const proCount = users.filter((u) => u.role === 'master' || u.effective_plan === 'pro').length;
    const freeCount = users.filter((u) => u.role !== 'master' && u.effective_plan !== 'pro').length;
    const active7dCount = users.filter((u) => {
      const ts = Date.parse(u.last_active_at || '');
      return Number.isFinite(ts) && ts >= sevenDaysAgo;
    }).length;
    const currentLimit = Math.max(1, Math.round(Number(s.pro_daily_ai_limit || state.access.pro_daily_ai_limit || 20)));

    root.innerHTML = `
      <div class="stack-md master-panel-wrap">
        <section class="card master-header-card">
          <div class="master-page-head">
            <div class="trash-page-head-left">
              <button type="button" class="icon-btn trash-back-btn" data-action="close-master-panel" aria-label="Kembali ke Akun">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <div>
                <div class="trash-page-title-row">
                  <h2 class="section-title">Panel Master</h2>
                  <span class="tier-badge is-master">Master</span>
                </div>
                <p class="trash-page-sub">Kelola paket Free/PRO, kuota harian AI, &amp; aktivitas pengguna (metadata saja).</p>
              </div>
            </div>
            <button type="button" class="btn-secondary master-refresh-btn" data-action="refresh-master-panel" ${mp.loading ? 'disabled' : ''}>
              ${mp.loading ? 'Memuat...' : 'Segarkan'}
            </button>
          </div>

          ${mp.error ? `
            <div class="master-error-banner">${escapeHtml(mp.error)}</div>
          ` : ''}

          <div class="master-summary-grid">
            <div class="master-stat-card">
              <span class="master-stat-label">Total Pengguna</span>
              <strong class="master-stat-value tabular">${s.total_users != null ? Number(s.total_users).toLocaleString('id-ID') : '—'}</strong>
              <span class="master-stat-sub">Terdaftar di GrowFlow</span>
            </div>
            <div class="master-stat-card">
              <span class="master-stat-label">Aktif Hari Ini (DAU)</span>
              <strong class="master-stat-value tabular">${s.active_today != null ? Number(s.active_today).toLocaleString('id-ID') : '—'}</strong>
              <span class="master-stat-sub tabular">Aktif 7 hari: ${s.active_7d != null ? Number(s.active_7d).toLocaleString('id-ID') : '—'}</span>
            </div>
            <div class="master-stat-card is-pro">
              <span class="master-stat-label">Pengguna PRO Aktif</span>
              <strong class="master-stat-value tabular">${s.total_pro_active != null ? Number(s.total_pro_active).toLocaleString('id-ID') : '—'}</strong>
              <span class="master-stat-sub">Termasuk akun Master</span>
            </div>
            <div class="master-stat-card is-ai">
              <span class="master-stat-label">Total Chat AI Hari Ini</span>
              <strong class="master-stat-value tabular">${s.ai_requests_today != null ? Number(s.ai_requests_today).toLocaleString('id-ID') : '—'}</strong>
              <span class="master-stat-sub">Reset 00:00 WIB</span>
            </div>
          </div>
        </section>

        <section class="card master-limit-card">
          <div class="master-limit-row">
            <div class="master-limit-copy">
              <h4>Batas Kuota Harian AI (PRO)</h4>
              <p>Berlaku dinamis untuk semua pengguna PRO aktif tanpa perlu edit kode.</p>
            </div>
            <div class="master-limit-controls">
              <input
                type="number"
                id="master-ai-limit-input"
                class="master-limit-input tabular"
                min="1"
                max="500"
                step="1"
                value="${currentLimit}"
                aria-label="Batas kuota harian AI PRO"
              />
              <button type="button" class="btn-primary master-limit-save-btn" data-action="save-master-ai-limit" ${mp.savingLimit ? 'disabled' : ''}>
                ${mp.savingLimit ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </section>

        <section class="card master-users-section">
          <div class="master-users-toolbar">
            <div class="master-search-wrap">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input
                type="search"
                id="master-user-search"
                class="master-search-input"
                placeholder="Cari nama, email, atau catatan..."
                value="${escapeHtml(mp.search || '')}"
              />
            </div>
            <div class="master-filter-tabs" role="tablist" aria-label="Filter pengguna">
              <button type="button" class="master-filter-btn${mp.filter === 'all' ? ' active' : ''}" data-action="set-master-filter" data-filter="all">Semua <span class="tabular">${totalCount}</span></button>
              <button type="button" class="master-filter-btn${mp.filter === 'pro' ? ' active' : ''}" data-action="set-master-filter" data-filter="pro">PRO <span class="tabular">${proCount}</span></button>
              <button type="button" class="master-filter-btn${mp.filter === 'free' ? ' active' : ''}" data-action="set-master-filter" data-filter="free">Free <span class="tabular">${freeCount}</span></button>
              <button type="button" class="master-filter-btn${mp.filter === 'active7d' ? ' active' : ''}" data-action="set-master-filter" data-filter="active7d">Aktif 7 Hari <span class="tabular">${active7dCount}</span></button>
            </div>
          </div>

          <div id="master-users-list-container">
            ${renderMasterUsersListHtml()}
          </div>
        </section>
      </div>
    `;

    const searchInput = document.getElementById('master-user-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.masterPanel.search = e.target.value || '';
        const listBox = document.getElementById('master-users-list-container');
        if (listBox) listBox.innerHTML = renderMasterUsersListHtml();
      });
    }
  }

  function toDateInputValue(isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return '';
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function openMasterEditUserModal(targetUserId) {
    if (!isMasterAccount()) return;
    const userObj = (state.masterPanel.users || []).find((u) => u.user_id === targetUserId);
    if (!userObj) return;

    const isMasterRow = userObj.role === 'master';
    const currentPlan = isMasterRow ? 'pro' : (userObj.plan === 'pro' ? 'pro' : 'free');
    const currentExpiryDate = toDateInputValue(userObj.pro_expires_at);
    const isLifetime = currentPlan === 'pro' && !userObj.pro_expires_at;
    const displayName = String(userObj.full_name || '').trim() || (userObj.email ? String(userObj.email).split('@')[0] : 'Pengguna');

    openModal(`
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <div>
          <h3 class="sheet-title">Atur Paket Pengguna</h3>
          <p class="master-modal-sub">${escapeHtml(displayName)} • ${escapeHtml(userObj.email || '')}</p>
        </div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">&times;</button>
      </div>

      ${isMasterRow ? `
        <div class="master-info-note">
          Akun <strong>Master</strong> selalu memiliki paket PRO Lifetime tanpa batas dan tidak dapat diturunkan atau dibatasi. Anda tetap dapat memperbarui catatan admin.
        </div>
      ` : ''}

      <form id="master-edit-user-form" class="master-edit-form">
        <div class="form-group">
          <label class="form-label">Status Paket</label>
          <div class="master-plan-toggle" role="radiogroup" aria-label="Pilih Paket">
            <button type="button" class="master-plan-opt${currentPlan === 'free' ? ' active' : ''}" data-plan-choice="free" ${isMasterRow ? 'disabled' : ''}>Free</button>
            <button type="button" class="master-plan-opt${currentPlan === 'pro' ? ' active' : ''}" data-plan-choice="pro">GrowFlow PRO</button>
          </div>
          <input type="hidden" id="master-edit-plan" value="${currentPlan}" />
        </div>

        <div id="master-pro-expiry-wrap" class="form-group" style="${currentPlan === 'pro' && !isMasterRow ? '' : 'display:none'}">
          <label class="form-label" for="master-edit-expiry">Masa Aktif PRO</label>
          <div class="master-preset-row">
            <button type="button" class="master-preset-chip" data-pro-preset="30d">+30 Hari</button>
            <button type="button" class="master-preset-chip" data-pro-preset="1y">+1 Tahun</button>
            <button type="button" class="master-preset-chip${isLifetime ? ' active' : ''}" data-pro-preset="lifetime">Lifetime</button>
          </div>
          <input
            type="date"
            id="master-edit-expiry"
            class="form-input"
            value="${escapeHtml(currentExpiryDate)}"
          />
          <span class="form-hint" id="master-expiry-hint">
            ${isLifetime ? 'Kosongkan tanggal untuk akses PRO Lifetime (tanpa kedaluwarsa).' : 'Berlaku hingga akhir hari tanggal yang dipilih (23:59 WIB).'}
          </span>
        </div>

        ${!isMasterRow ? `
          <div class="master-suspend-row">
            <div class="master-suspend-copy">
              <h4>Batasi AI (Suspend)</h4>
              <p>Blokir akses GrowFlow AI sementara jika akun melakukan spam.</p>
            </div>
            <label class="switch-toggle">
              <input type="checkbox" id="master-edit-suspended" ${userObj.ai_suspended ? 'checked' : ''} />
              <span class="switch-slider"></span>
            </label>
          </div>
        ` : ''}

        <div class="form-group">
          <label class="form-label" for="master-edit-note">Catatan Admin</label>
          <textarea
            id="master-edit-note"
            class="form-input master-note-textarea"
            rows="2"
            maxlength="300"
            placeholder="Misal: Bukti transfer manual 24 Des, akun tester, dll."
          >${escapeHtml(userObj.admin_note || '')}</textarea>
        </div>

        <div class="sheet-footer">
          <button type="button" class="btn-secondary" data-action="close-modal">Batal</button>
          <button type="submit" id="master-edit-submit" class="btn-primary" style="flex:1">Simpan Perubahan</button>
        </div>
      </form>
    `);

    const form = document.getElementById('master-edit-user-form');
    const planInput = document.getElementById('master-edit-plan');
    const expiryWrap = document.getElementById('master-pro-expiry-wrap');
    const expiryInput = document.getElementById('master-edit-expiry');
    const expiryHint = document.getElementById('master-expiry-hint');
    const planBtns = form ? form.querySelectorAll('[data-plan-choice]') : [];
    const presetBtns = form ? form.querySelectorAll('[data-pro-preset]') : [];

    const syncPlanUi = (nextPlan) => {
      if (planInput) planInput.value = nextPlan;
      planBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-plan-choice') === nextPlan));
      if (expiryWrap) {
        expiryWrap.style.display = (nextPlan === 'pro' && !isMasterRow) ? '' : 'none';
      }
    };

    planBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (isMasterRow) return;
        const choice = btn.getAttribute('data-plan-choice') || 'free';
        syncPlanUi(choice);
      });
    });

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.getAttribute('data-pro-preset');
        presetBtns.forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        if (preset === 'lifetime') {
          if (expiryInput) expiryInput.value = '';
          if (expiryHint) expiryHint.textContent = 'Akses PRO Lifetime aktif (tanpa tanggal kedaluwarsa).';
        } else {
          const baseDate = new Date();
          if (preset === '30d') baseDate.setDate(baseDate.getDate() + 30);
          else if (preset === '1y') baseDate.setFullYear(baseDate.getFullYear() + 1);
          if (expiryInput) expiryInput.value = toDateInputValue(baseDate.toISOString());
          if (expiryHint) expiryHint.textContent = `Berlaku hingga akhir hari ${formatProDateId(baseDate.toISOString())} (23:59 WIB).`;
        }
      });
    });

    if (expiryInput) {
      expiryInput.addEventListener('input', () => {
        presetBtns.forEach((p) => p.classList.remove('active'));
        if (!expiryInput.value) {
          if (expiryHint) expiryHint.textContent = 'Kosongkan tanggal untuk akses PRO Lifetime (tanpa kedaluwarsa).';
        } else if (expiryHint) {
          expiryHint.textContent = `Berlaku hingga akhir hari ${formatProDateId(expiryInput.value + 'T00:00:00+07:00')} (23:59 WIB).`;
        }
      });
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!supabaseClient || !isMasterAccount()) return;
        const submitBtn = document.getElementById('master-edit-submit');
        const nextPlan = isMasterRow ? 'pro' : ((planInput && planInput.value === 'pro') ? 'pro' : 'free');
        const rawDate = expiryInput ? String(expiryInput.value || '').trim() : '';
        let nextExpiryIso = null;
        if (nextPlan === 'pro' && !isMasterRow && rawDate) {
          // End of selected day in WIB (+07:00)
          nextExpiryIso = `${rawDate}T23:59:59+07:00`;
        }
        const suspendCheckbox = document.getElementById('master-edit-suspended');
        const nextSuspended = isMasterRow ? false : Boolean(suspendCheckbox && suspendCheckbox.checked);
        const noteEl = document.getElementById('master-edit-note');
        const nextNote = noteEl ? String(noteEl.value || '').trim() : '';

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Menyimpan...';
        }

        try {
          const { error } = await supabaseClient.rpc('master_update_user_access', {
            target_user_id: targetUserId,
            new_plan: nextPlan,
            new_pro_expires_at: nextExpiryIso,
            new_ai_suspended: nextSuspended,
            new_admin_note: nextNote
          });
          if (error) throw error;
          closeModal();
          showToast(`Akses ${displayName} berhasil diperbarui`);
          await Promise.all([
            loadMasterPanelData(),
            fetchAccessProfile({ skipRender: true })
          ]);
        } catch (err) {
          console.warn('master_update_user_access error:', err);
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Simpan Perubahan';
          }
          showToast((err && err.message) || 'Gagal memperbarui akses pengguna');
        }
      });
    }
  }

  function renderDataTab() {
    if (state.accountSubView === 'trash') {
      renderTrashView();
      return;
    }
    if (state.accountSubView === 'master') {
      if (isMasterAccount()) {
        renderMasterPanelView();
        return;
      }
      state.accountSubView = 'main';
    }

    const root = document.getElementById('view-data');
    const storageBytes = new Blob([localStorage.getItem(STORAGE_KEY) || '']).size;
    const kb = (storageBytes / 1024).toFixed(1);
    const trashCount = Array.isArray(state.trash) ? state.trash.length : 0;
    const isLoggedIn = Boolean(state.auth.user);
    const isMaster = isMasterAccount();
    const isStandalonePwa = isRunningStandalonePwa();
    const fxUpdatedTime = formatSyncTime(state.fx.updatedAt);
    const supportEmail = (state.auth.user && state.auth.user.email && String(state.auth.user.email).trim())
      ? String(state.auth.user.email).trim()
      : 'Belum login';
    const supportWaText = `Halo Admin GrowFlow, saya mengalami kendala pada aplikasi GrowFlow v1.0.\nEmail akun: ${supportEmail}\nKendala: `;
    const supportWaUrl = `https://wa.me/628815374228?text=${encodeURIComponent(supportWaText)}`;

    root.innerHTML = `
      <div class="stack-md">
        ${renderAuthCard()}

        ${isMaster ? `
          <section class="card master-menu-card">
            <button type="button" class="trash-menu-trigger master-menu-trigger" data-action="open-master-panel">
              <div class="trash-menu-left">
                <span class="master-menu-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
                </span>
                <div class="trash-menu-copy">
                  <div class="trash-menu-title-row">
                    <h4>Panel Master</h4>
                    <span class="tier-badge is-master">Admin</span>
                  </div>
                  <p>Pantau DAU, kuota AI harian PRO, dan kelola akses paket pengguna.</p>
                </div>
              </div>
              <svg class="trash-menu-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </section>
        ` : ''}

        <section class="card trash-menu-card" data-onboarding-target="trash-history">
          <button type="button" class="trash-menu-trigger" data-action="open-trash-view">
            <div class="trash-menu-left">
              <span class="trash-menu-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
              </span>
              <div class="trash-menu-copy">
                <div class="trash-menu-title-row">
                  <h4>Sampah (Riwayat Hapus)</h4>
                  <span class="trash-quota-pill${trashCount > 0 ? ' is-active' : ''} tabular">${trashCount}/${TRASH_MAX_ITEMS}</span>
                </div>
                <p>Pulihkan bulan Cashflow atau transaksi yang terhapus (maks. ${TRASH_MAX_ITEMS} item terakhir).</p>
              </div>
            </div>
            <svg class="trash-menu-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </section>

        <section class="card trash-menu-card">
          <button type="button" class="trash-menu-trigger" data-action="replay-onboarding">
            <div class="trash-menu-left">
              <span class="onboarding-menu-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              </span>
              <div class="trash-menu-copy">
                <div class="trash-menu-title-row">
                  <h4>Putar Ulang Panduan</h4>
                </div>
                <p>Buka kembali tur interaktif 16 langkah untuk mengenal fitur utama GrowFlow.</p>
              </div>
            </div>
            <svg class="trash-menu-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </section>

        <section class="card trash-menu-card">
          <a
            href="${escapeHtml(supportWaUrl)}"
            class="trash-menu-trigger support-menu-trigger"
            target="_blank"
            rel="noopener noreferrer"
          >
            <div class="trash-menu-left">
              <span class="support-menu-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
              </span>
              <div class="trash-menu-copy">
                <div class="trash-menu-title-row">
                  <h4>Bantuan &amp; Hubungi Admin</h4>
                </div>
                <p>Jika ada kendala, hubungi admin di WA: 08815374228</p>
              </div>
            </div>
            <svg class="trash-menu-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </a>
        </section>

        <section class="card" data-onboarding-target="install-pwa">
          <div class="section-head">
            <h2 class="section-title">Penyimpanan Lokal &amp; PWA Offline</h2>
            <span class="status-badge-offline">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              ${isLoggedIn ? 'Siap Offline' : 'Tersimpan Lokal'}
            </span>
          </div>
          ${isLoggedIn ? `
            <p class="account-card-desc${isStandalonePwa ? ' is-last' : ''}">
              Salinan data (${state.months.length} bulan • ${kb} KB) juga disimpan lokal agar aplikasi tetap cepat &amp; dapat diakses saat offline, lalu otomatis tersinkron ke cloud saat online.
            </p>
          ` : `
            <p class="account-card-desc">
              Seluruh data arus kas (${state.months.length} bulan • ${kb} KB) disimpan di memori perangkat Anda (<strong>offline</strong>) dan tetap aman tanpa koneksi internet.
            </p>
            <div class="local-storage-note${isStandalonePwa ? ' is-last' : ''}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <span>Data lokal dapat hilang jika cache browser dihapus atau saat ganti perangkat. Disarankan login Google atau Export JSON secara berkala.</span>
            </div>
          `}
          ${!isStandalonePwa ? `
            ${state.deferredPrompt ? `
              <button type="button" class="btn-primary" data-action="install-pwa" style="width:100%;margin-bottom:10px">
                Install Aplikasi
              </button>
            ` : ''}
            <details class="install-accordion">
              <summary class="install-accordion-summary">
                <span>Cara Install ke Layar Utama HP</span>
                <svg class="install-accordion-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
              </summary>
              <div class="install-accordion-body">
                <ol class="install-steps">
                  <li><strong>Android (Chrome):</strong> Ketuk ikon menu ⋮ di pojok kanan atas &rarr; pilih <em>Tambahkan ke layar utama / Install app</em>.</li>
                  <li><strong>iPhone (Safari):</strong> Ketuk tombol <em>Share</em> (ikon kotak panah atas) &rarr; pilih <em>Add to Home Screen</em>.</li>
                </ol>
              </div>
            </details>
          ` : ''}
        </section>

        <section class="card">
          <div class="section-head">
            <h2 class="section-title">Sumber Kurs USD / IDR</h2>
            <span class="status-badge-offline">${escapeHtml(state.fx.source || 'Google Finance')}</span>
          </div>
          <div class="setting-row">
            <div class="setting-info">
              <h4 class="tabular">1 USD = ${state.fx.rate ? escapeHtml(formatRp(state.fx.rate)) : 'Memuat...'}</h4>
              <p>Otomatis diperbarui tiap 5 menit dari Google Finance (cadangan otomatis jika offline).${fxUpdatedTime ? ` Terakhir diperbarui: <strong class="tabular">${escapeHtml(fxUpdatedTime)}</strong>.` : ''}</p>
            </div>
            <button type="button" class="btn-secondary account-action-btn" data-action="refresh-fx" ${state.fx.loading ? 'disabled' : ''}>${state.fx.loading ? 'Memuat...' : 'Perbarui'}</button>
          </div>
        </section>

        <section class="card">
          <div class="section-head">
            <h2 class="section-title">Backup &amp; Ekspor Data</h2>
          </div>
          <div class="settings-group">
            <div class="setting-row">
              <div class="setting-info">
                <h4>Export Backup (JSON)</h4>
                <p>Simpan seluruh data untuk dipindahkan ke HP lain.</p>
              </div>
              <button type="button" class="btn-secondary account-action-btn" data-action="export-json">Export JSON</button>
            </div>
            <div class="setting-row">
              <div class="setting-info">
                <h4>Import Backup (JSON)</h4>
                <p>Pulihkan data dari file backup JSON sebelumnya.</p>
              </div>
              <button type="button" class="btn-secondary account-action-btn" data-action="trigger-import">Import</button>
              <input id="import-file-input" type="file" accept="application/json,.json" hidden />
            </div>
            <div class="setting-row">
              <div class="setting-info">
                <h4>Export Spreadsheet (CSV)</h4>
                <p>Buka kembali di Microsoft Excel atau Google Sheets.</p>
              </div>
              <button type="button" class="btn-secondary account-action-btn" data-action="export-csv">Export CSV</button>
            </div>
          </div>
        </section>

        <section class="card danger-zone-card">
          <div class="section-head">
            <h2 class="section-title danger-zone-title">Zona Bahaya</h2>
          </div>
          <div class="settings-group">
            <div class="setting-row danger-setting-row">
              <div class="setting-info">
                <h4>Hapus Semua Data (Mulai dari Rp 0)</h4>
                <p>Kosongkan seluruh data cashflow &amp; aset awal agar bisa mulai mencatat dari awal.</p>
              </div>
              <button type="button" class="btn-danger-soft account-action-btn" data-action="clear-all-data">Hapus Semua</button>
            </div>
            <div class="setting-row danger-setting-row">
              <div class="setting-info">
                <h4>Reset ke Data Contoh</h4>
                <p>Kembalikan ke 1 bulan data contoh awal.</p>
              </div>
              <button type="button" class="btn-danger-soft account-action-btn" data-action="reset-seed">Reset Data</button>
            </div>
          </div>
        </section>

        <footer class="account-footer">GrowFlow &bull; v1.0</footer>
      </div>
    `;

    const fileInput = document.getElementById('import-file-input');
    if (fileInput) {
      fileInput.addEventListener('change', handleImportFile);
    }
  }

  function renderAll(opts = {}) {
    try {
      if (state.activeTab !== 'asset-detail') {
        sessionStorage.setItem('my_cashflow_active_tab', state.activeTab);
      }
    } catch (err) {
      // ignore storage errors
    }
    renderHeaderMeta();

    const appShell = document.querySelector('.app-shell');
    if (appShell) {
      appShell.dataset.activeTab = state.activeTab;
    }

    // Update active tab visibility & nav buttons
    const navTab = state.activeTab === 'asset-detail' ? 'overview' : state.activeTab;
    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === 'view-' + state.activeTab);
    });
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === navTab);
    });

    if (state.activeTab === 'overview') renderOverview();
    if (state.activeTab === 'asset-detail' && window.AssetDetailUI) window.AssetDetailUI.render();
    if (state.activeTab === 'cashflow') renderCashflow(opts);
    if (state.activeTab === 'ai' && window.ChatAIUI) window.ChatAIUI.render();
    if (state.activeTab === 'analytics') renderAnalytics();
    if (state.activeTab === 'data') renderDataTab();
    disableNumericInputAutofill(document);
  }

  // ==========================================================================
  // Browser History Navigation Manager (Android Back Button / Gesture Support)
  // ==========================================================================

  let ignorePopstateCount = 0;

  function scrollAppToTop() {
    const shell = document.querySelector('.app-shell');
    if (shell && shell.scrollTop > 0) {
      shell.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function isModalOpen() {
    const backdrop = document.getElementById('modal-backdrop');
    return Boolean(backdrop && backdrop.classList.contains('open'));
  }

  function getCurrentHistoryViewName() {
    return state.activeTab === 'overview' ? 'home' : state.activeTab;
  }

  function getCurrentHistoryDepth() {
    const hState = window.history.state;
    if (hState && hState.appNav && typeof hState.depth === 'number') {
      return hState.depth;
    }
    return 0;
  }

  function buildHistoryState(view, extra = {}) {
    const payload = {
      view,
      appNav: true,
      depth: typeof extra.depth === 'number' ? extra.depth : 0
    };
    if (extra.asset) payload.asset = extra.asset;
    if (extra.modal) payload.modal = true;
    return payload;
  }

  function initHistoryNavigation() {
    try {
      window.history.replaceState(buildHistoryState('home', { depth: 0 }), '');
      if (state.activeTab && state.activeTab !== 'overview') {
        const currentView = getCurrentHistoryViewName();
        const extra = { depth: 1 };
        if (currentView === 'asset-detail' && window.AssetDetailUI) {
          const asset = window.AssetDetailUI.getActiveAssetName();
          if (asset) extra.asset = asset;
        }
        window.history.pushState(buildHistoryState(currentView, extra), '');
      }
    } catch (err) {
      // ignore history API errors in restricted contexts
    }
    window.addEventListener('popstate', handlePopState);
  }

  function pushNavigationState(view, opts = {}) {
    try {
      const hState = window.history.state;
      const curDepth = getCurrentHistoryDepth();
      const targetView = view === 'overview' ? 'home' : view;
      const asset = opts.asset || '';

      // Hindari push berulang jika halaman/tab yang diklik sudah aktif
      if (
        hState &&
        hState.appNav &&
        !hState.modal &&
        hState.view === targetView &&
        (targetView !== 'asset-detail' || hState.asset === asset)
      ) {
        return;
      }

      if (targetView === 'home') {
        window.history.replaceState(buildHistoryState('home', { depth: 0 }), '');
        return;
      }

      const nextState = buildHistoryState(targetView, {
        asset: targetView === 'asset-detail' ? asset : '',
        depth: 1
      });

      // Jika sedang di Home (depth 0), pushState baru; jika sudah di sub-halaman/tab lain (depth >= 1),
      // replaceState agar tombol Back selalu langsung kembali ke Home tanpa menumpuk state ganda.
      if (curDepth === 0) {
        window.history.pushState(nextState, '');
      } else {
        window.history.replaceState(nextState, '');
      }
    } catch (err) {
      // ignore history API errors
    }
  }

  function pushModalHistoryState() {
    try {
      const hState = window.history.state;
      if (hState && hState.appNav && hState.modal) {
        return;
      }
      const curDepth = getCurrentHistoryDepth();
      const currentView = getCurrentHistoryViewName();
      const asset = currentView === 'asset-detail' && window.AssetDetailUI
        ? window.AssetDetailUI.getActiveAssetName()
        : '';
      window.history.pushState(
        buildHistoryState(currentView, { asset, modal: true, depth: curDepth + 1 }),
        ''
      );
    } catch (err) {
      // ignore history API errors
    }
  }

  function navigateToTab(nextTab, opts = {}) {
    const targetTab = nextTab || 'overview';
    if (targetTab === 'overview') {
      if (state.activeTab === 'overview') {
        scrollAppToTop();
        return;
      }
      navigateBackToHome();
      return;
    }

    const isSameTab = state.activeTab === targetTab;
    state.activeTab = targetTab;
    let renderOpts = {};
    if (targetTab === 'cashflow') {
      // Opening a specific month always lands on the transaction list view.
      if (opts.focusMonthId) state.cashflowPanel = 'list';
      const targetId = opts.focusMonthId || getDefaultCashflowTargetId();
      state.selectedMonthId = targetId;
      renderOpts = { focusMonthId: targetId };
    }
    if (!isSameTab) {
      pushNavigationState(targetTab);
    }
    renderAll(renderOpts);
    scrollAppToTop();
  }

  function navigateToAssetDetail(assetName) {
    if (!assetName || !window.AssetDetailUI) return;
    const isSameAsset =
      state.activeTab === 'asset-detail' &&
      window.AssetDetailUI.getActiveAssetName() === assetName;
    state.activeTab = 'asset-detail';
    if (!isSameAsset) {
      pushNavigationState('asset-detail', { asset: assetName });
    }
    window.AssetDetailUI.open(assetName);
    renderAll();
    scrollAppToTop();
  }

  function navigateBackToHome() {
    const hState = window.history.state;
    const hasInternalPrev = Boolean(
      hState && hState.appNav && Number(hState.depth) > 0 && window.history.length > 1
    );
    if (hasInternalPrev) {
      window.history.back();
      return;
    }
    // Fallback langsung kembali ke Home jika riwayat internal kosong
    if (isModalOpen()) {
      closeModalDOM();
    }
    state.activeTab = 'overview';
    try {
      window.history.replaceState(buildHistoryState('home', { depth: 0 }), '');
    } catch (err) {}
    renderAll();
    scrollAppToTop();
  }

  function handlePopState(e) {
    if (ignorePopstateCount > 0) {
      ignorePopstateCount -= 1;
      return;
    }

    // 1. Jika ada modal/popup yang sedang terbuka -> tutup modal tersebut dan tetap di halaman saat ini
    if (isModalOpen()) {
      closeModalDOM();
      return;
    }

    // 2. Jika sedang di halaman detail aset -> kembali ke halaman Home
    if (state.activeTab === 'asset-detail') {
      state.activeTab = 'overview';
      renderAll();
      scrollAppToTop();
      return;
    }

    // 3. Jika sedang di tab selain Home (Cashflow, AI, Statistik, Akun) -> kembali ke tab Home
    if (state.activeTab !== 'overview') {
      state.activeTab = 'overview';
      renderAll();
      scrollAppToTop();
      return;
    }

    // 4. Jika sudah di Home dan tidak ada modal terbuka -> biarkan perilaku default sistem (keluar aplikasi).
    // Tangani navigasi Forward browser bila state tujuan adalah sub-halaman internal.
    const nextState = e && e.state;
    if (nextState && nextState.appNav && !nextState.modal) {
      if (nextState.view === 'asset-detail' && nextState.asset && window.AssetDetailUI) {
        state.activeTab = 'asset-detail';
        window.AssetDetailUI.open(nextState.asset);
        renderAll();
        scrollAppToTop();
      } else if (['cashflow', 'ai', 'analytics', 'data'].includes(nextState.view)) {
        state.activeTab = nextState.view;
        let renderOpts = {};
        if (nextState.view === 'cashflow') {
          const targetId = getDefaultCashflowTargetId();
          state.selectedMonthId = targetId;
          renderOpts = { focusMonthId: targetId };
        }
        renderAll(renderOpts);
        scrollAppToTop();
      }
    }
  }

  // ==========================================================================
  // Bottom Sheet Modals
  // ==========================================================================

  let modalViewportCleanup = null;
  let modalBaselineViewportHeight = 0;
  let modalLastViewportHeight = 0;
  let modalViewportRafId = 0;
  let modalSavedScrollY = 0;
  let modalFocusScrollTimer = null;
  let modalViewportScrollTimer = null;
  let modalBlurSyncTimers = [];

  function isMobileModalLayout() {
    return Boolean(window.matchMedia && window.matchMedia('(max-width: 639px)').matches);
  }

  function isModalFocusableField(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toUpperCase();
    if (tag === 'TEXTAREA') return true;
    if (tag !== 'INPUT') return false;
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    return !['hidden', 'checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'file', 'color'].includes(type);
  }

  function clearModalViewportTimers() {
    if (modalViewportRafId) {
      cancelAnimationFrame(modalViewportRafId);
      modalViewportRafId = 0;
    }
    if (modalFocusScrollTimer) {
      clearTimeout(modalFocusScrollTimer);
      modalFocusScrollTimer = null;
    }
    if (modalViewportScrollTimer) {
      clearTimeout(modalViewportScrollTimer);
      modalViewportScrollTimer = null;
    }
    if (modalBlurSyncTimers.length) {
      modalBlurSyncTimers.forEach((id) => clearTimeout(id));
      modalBlurSyncTimers = [];
    }
  }

  function resetModalBackdropViewportStyle(backdrop) {
    if (!backdrop) return;
    if (backdrop.style.top !== '') backdrop.style.top = '';
    if (backdrop.style.height !== '') backdrop.style.height = '';
    if (backdrop.style.bottom !== '') backdrop.style.bottom = '';
    backdrop.classList.remove('keyboard-open');
  }

  function syncModalViewport() {
    const backdrop = document.getElementById('modal-backdrop');
    if (!backdrop || !backdrop.classList.contains('open')) return;
    if (!isMobileModalLayout()) {
      resetModalBackdropViewportStyle(backdrop);
      return;
    }
    const vv = window.visualViewport;
    if (!vv) {
      resetModalBackdropViewportStyle(backdrop);
      return;
    }
    const layoutH = window.innerHeight || document.documentElement.clientHeight || vv.height;
    const vvHeight = Math.max(0, Math.round(vv.height));
    const vvOffsetTop = Math.max(0, Math.round(vv.offsetTop));

    if (vvHeight > modalBaselineViewportHeight) {
      modalBaselineViewportHeight = vvHeight;
    }
    if (layoutH > modalBaselineViewportHeight) {
      modalBaselineViewportHeight = layoutH;
    }

    const keyboardHeight = Math.max(
      0,
      Math.round(Math.max(layoutH, modalBaselineViewportHeight) - vvHeight)
    );
    const isKeyboardOpen = keyboardHeight > 80;
    if (backdrop.classList.contains('keyboard-open') !== isKeyboardOpen) {
      backdrop.classList.toggle('keyboard-open', isKeyboardOpen);
    }

    const nextTop = (isKeyboardOpen || vvOffsetTop > 0) ? `${vvOffsetTop}px` : '';
    const nextHeight = (isKeyboardOpen || vvOffsetTop > 0) ? `${vvHeight}px` : '';
    const nextBottom = (isKeyboardOpen || vvOffsetTop > 0) ? 'auto' : '';

    if (backdrop.style.top !== nextTop) backdrop.style.top = nextTop;
    if (backdrop.style.height !== nextHeight) backdrop.style.height = nextHeight;
    if (backdrop.style.bottom !== nextBottom) backdrop.style.bottom = nextBottom;
  }

  // Scroll only inside #modal-content (.sheet) so we never trigger outer-page or
  // visualViewport scrolling (which would fight with backdrop top/height syncing).
  function scrollFieldIntoModalSheet(content, target) {
    if (!content || !target || !content.contains(target)) return;
    if (content.scrollHeight <= content.clientHeight + 2) return;

    const contentRect = content.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const footer = content.querySelector('.sheet-footer');
    const footerHeight = (footer && getComputedStyle(footer).position === 'sticky')
      ? footer.getBoundingClientRect().height
      : 0;

    const topSafe = contentRect.top + 16;
    const bottomSafe = contentRect.bottom - footerHeight - 16;
    if (targetRect.top >= topSafe && targetRect.bottom <= bottomSafe) return;

    const visibleHeight = Math.max(0, bottomSafe - topSafe);
    const targetTopInContent = (targetRect.top - contentRect.top) + content.scrollTop;
    const maxScrollTop = Math.max(0, content.scrollHeight - content.clientHeight);
    const desiredScrollTop = Math.max(
      0,
      Math.min(
        maxScrollTop,
        Math.round(targetTopInContent - Math.max(16, (visibleHeight - targetRect.height) / 2))
      )
    );

    if (Math.abs(desiredScrollTop - content.scrollTop) < 4) return;
    try {
      content.scrollTo({ top: desiredScrollTop, behavior: 'smooth' });
    } catch (_) {
      content.scrollTop = desiredScrollTop;
    }
  }

  function scrollModalFieldIntoView(target, delayMs = 220) {
    if (!target || !isModalFocusableField(target)) return;
    if (modalFocusScrollTimer) clearTimeout(modalFocusScrollTimer);
    modalFocusScrollTimer = setTimeout(() => {
      modalFocusScrollTimer = null;
      const content = document.getElementById('modal-content');
      if (!isModalOpen() || !content || !content.contains(target)) return;
      if (document.activeElement !== target) return;
      syncModalViewport();
      scrollFieldIntoModalSheet(content, target);
    }, delayMs);
  }

  function detachModalViewportListeners() {
    clearModalViewportTimers();
    if (typeof modalViewportCleanup === 'function') {
      modalViewportCleanup();
      modalViewportCleanup = null;
    }
    modalBaselineViewportHeight = 0;
    modalLastViewportHeight = 0;
  }

  function attachModalViewportListeners() {
    detachModalViewportListeners();
    const content = document.getElementById('modal-content');
    const vv = window.visualViewport;
    modalBaselineViewportHeight = Math.max(
      window.innerHeight || 0,
      vv ? Math.round(vv.height) : 0
    );
    modalLastViewportHeight = vv ? Math.round(vv.height) : (window.innerHeight || 0);

    const scheduleViewportSync = () => {
      if (modalViewportRafId) return;
      modalViewportRafId = requestAnimationFrame(() => {
        modalViewportRafId = 0;
        syncModalViewport();
      });
    };

    const onViewportScroll = () => {
      // Only sync backdrop position on visualViewport scroll; never trigger
      // auto-scrolling here or it can create a self-sustaining bounce loop.
      scheduleViewportSync();
    };

    const onViewportResize = () => {
      scheduleViewportSync();
      if (!isMobileModalLayout() || !content) return;
      const nextH = vv ? Math.round(vv.height) : (window.innerHeight || 0);
      const shrunk = modalLastViewportHeight > 0 && (modalLastViewportHeight - nextH) > 20;
      modalLastViewportHeight = nextH;
      if (!shrunk) return;

      const activeEl = document.activeElement;
      if (activeEl && content.contains(activeEl) && isModalFocusableField(activeEl)) {
        if (modalViewportScrollTimer) clearTimeout(modalViewportScrollTimer);
        modalViewportScrollTimer = setTimeout(() => {
          modalViewportScrollTimer = null;
          if (!isModalOpen() || document.activeElement !== activeEl) return;
          syncModalViewport();
          scrollFieldIntoModalSheet(content, activeEl);
        }, 120);
      }
    };

    const onOrientationChange = () => {
      modalBaselineViewportHeight = 0;
      modalLastViewportHeight = 0;
      const t = setTimeout(() => syncModalViewport(), 120);
      modalBlurSyncTimers.push(t);
    };

    const onModalFocusIn = (e) => {
      if (modalBlurSyncTimers.length) {
        modalBlurSyncTimers.forEach((id) => clearTimeout(id));
        modalBlurSyncTimers = [];
      }
      if (isModalFocusableField(e.target)) {
        scrollModalFieldIntoView(e.target, 220);
      }
    };

    const onModalFocusOut = () => {
      const scheduleReset = (delay) => {
        const id = setTimeout(() => {
          if (!isModalOpen() || !isMobileModalLayout()) return;
          const activeEl = document.activeElement;
          if (activeEl && content && content.contains(activeEl) && isModalFocusableField(activeEl)) {
            return;
          }
          if (window.visualViewport && window.visualViewport.offsetTop > 0) {
            window.scrollTo(0, modalSavedScrollY);
          }
          syncModalViewport();
        }, delay);
        modalBlurSyncTimers.push(id);
      };
      scheduleReset(80);
      scheduleReset(280);
    };

    if (vv) {
      vv.addEventListener('resize', onViewportResize);
      vv.addEventListener('scroll', onViewportScroll);
    }
    window.addEventListener('resize', onViewportResize);
    window.addEventListener('orientationchange', onOrientationChange);
    if (content) {
      content.addEventListener('focusin', onModalFocusIn);
      content.addEventListener('focusout', onModalFocusOut);
    }

    modalViewportCleanup = () => {
      if (vv) {
        vv.removeEventListener('resize', onViewportResize);
        vv.removeEventListener('scroll', onViewportScroll);
      }
      window.removeEventListener('resize', onViewportResize);
      window.removeEventListener('orientationchange', onOrientationChange);
      if (content) {
        content.removeEventListener('focusin', onModalFocusIn);
        content.removeEventListener('focusout', onModalFocusOut);
      }
    };

    syncModalViewport();
  }

  function closeModalDOM() {
    const backdrop = document.getElementById('modal-backdrop');
    const content = document.getElementById('modal-content');
    const shell = document.querySelector('.app-shell');
    if (content && document.activeElement && content.contains(document.activeElement)) {
      try { document.activeElement.blur(); } catch (_) {}
    }
    detachModalViewportListeners();
    resetModalBackdropViewportStyle(backdrop);
    if (backdrop) backdrop.classList.remove('open');
    document.body.style.overflow = '';
    if (shell) shell.style.overflow = '';
    if (isMobileModalLayout() && window.visualViewport && window.visualViewport.offsetTop > 0) {
      window.scrollTo(0, modalSavedScrollY);
    }
  }

  let numericAutofillSeq = 0;

  function isNumericNominalInput(inp) {
    if (!inp || inp.tagName !== 'INPUT') return false;
    if (inp.readOnly || inp.disabled) return false;
    const im = (inp.getAttribute('inputmode') || '').toLowerCase();
    const tp = (inp.getAttribute('type') || '').toLowerCase();
    return im === 'numeric' || im === 'decimal' || tp === 'number';
  }

  function clearLeadingZeroOnFocus(inp) {
    if (!isNumericNominalInput(inp)) return;
    if (inp.value.trim() === '0') {
      inp.dataset.gfZeroRestorable = '1';
      inp.value = '';
    }
  }

  function restoreClearedZeroOnBlur(inp) {
    if (!inp || inp.tagName !== 'INPUT') return;
    if (inp.dataset.gfZeroRestorable !== '1') return;
    delete inp.dataset.gfZeroRestorable;
    if (inp.value.trim() === '') {
      inp.value = '0';
    }
  }

  function stripLeadingZeroOnInput(inp) {
    if (!isNumericNominalInput(inp)) return;
    const tp = (inp.getAttribute('type') || 'text').toLowerCase();
    if (tp === 'number') return;
    const raw = String(inp.value || '');
    if (!/^0+\d/.test(raw)) return;
    const sel = inp.selectionStart;
    const next = raw.replace(/^0+(?=\d)/, '');
    inp.value = next;
    if (sel != null && document.activeElement === inp && typeof inp.setSelectionRange === 'function') {
      const nextPos = Math.max(0, sel - (raw.length - next.length));
      try {
        inp.setSelectionRange(nextPos, nextPos);
      } catch (_) {}
    }
  }

  function applyNoAutofillToNumericInput(inp) {
    if (!inp || inp.tagName !== 'INPUT') return;
    const im = (inp.getAttribute('inputmode') || '').toLowerCase();
    const tp = (inp.getAttribute('type') || '').toLowerCase();
    if (im !== 'numeric' && im !== 'decimal' && tp !== 'number') return;
    if (inp.dataset.gfNoAutofill === '1') return;
    inp.dataset.gfNoAutofill = '1';
    inp.setAttribute('autocomplete', 'off');
    inp.setAttribute('autocorrect', 'off');
    inp.setAttribute('autocapitalize', 'off');
    inp.setAttribute('spellcheck', 'false');
    inp.setAttribute('data-lpignore', 'true');
    inp.setAttribute('data-form-type', 'other');
    numericAutofillSeq += 1;
    inp.setAttribute('name', `gf_num_${Date.now().toString(36)}_${numericAutofillSeq}`);
    if (inp.form) {
      inp.form.setAttribute('autocomplete', 'off');
    }
  }

  function disableNumericInputAutofill(rootEl) {
    if (!rootEl || typeof rootEl.querySelectorAll !== 'function') return;
    const inputs = rootEl.querySelectorAll(
      'input[inputmode="numeric"], input[inputmode="decimal"], input[type="number"]'
    );
    inputs.forEach(applyNoAutofillToNumericInput);
  }

  function openModal(html) {
    const backdrop = document.getElementById('modal-backdrop');
    const content = document.getElementById('modal-content');
    const shell = document.querySelector('.app-shell');
    const wasOpen = isModalOpen();
    if (!wasOpen) {
      modalSavedScrollY = window.scrollY || 0;
    }
    content.innerHTML = html;
    content.scrollTop = 0;
    disableNumericInputAutofill(content);
    backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (shell) shell.style.overflow = 'hidden';
    attachModalViewportListeners();
    if (!wasOpen) {
      pushModalHistoryState();
    }
  }

  function closeModal(opts = {}) {
    const wasOpen = isModalOpen();
    closeModalDOM();
    if (!wasOpen || opts.skipHistoryBack) return;
    try {
      const hState = window.history.state;
      if (hState && hState.appNav && hState.modal) {
        ignorePopstateCount += 1;
        window.history.back();
      }
    } catch (err) {
      // ignore history API errors
    }
  }

  const ALLOC_NAME_PRESETS = {
    investment: ['Bonds', 'BTC', 'Gold', 'RDPU', 'Saham ID', 'US ETF', 'US Stock'],
    emergency: ['Rupiah (IDR)', 'USD Cash']
  };
  const ALL_ALLOC_PRESET_NAMES = Object.values(ALLOC_NAME_PRESETS).flat();

  function bindMathOpButtons(inputEl, onUpdate) {
    if (!inputEl) return;
    const row = inputEl.closest('.amount-input-row');
    if (!row) return;
    row.querySelectorAll('[data-math-op]').forEach((btn) => {
      const applyOp = () => {
        const op = btn.dataset.mathOp;
        const cur = inputEl.value.trim();
        if (!cur) {
          if (op === '-') inputEl.value = '-';
        } else if (/[+-]$/.test(cur)) {
          inputEl.value = cur.slice(0, -1) + op;
        } else {
          inputEl.value = cur + op;
        }
        inputEl.focus();
        const len = inputEl.value.length;
        try { inputEl.setSelectionRange(len, len); } catch (_) {}
        if (typeof onUpdate === 'function') onUpdate();
      };
      // Prevent blur on pointerdown so the phone's numeric keyboard stays open
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        applyOp();
      });
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          applyOp();
        }
      });
    });
  }

  // ==========================================================================
  // Financial Goals (Target Keuangan / Sinking Fund) Modals
  // ==========================================================================

  function openGoalEditorModal(goalId = null, opts = {}) {
    const goalsSum = computeFinancialGoalsSummary();
    const existing = goalId ? goalsSum.all.find((g) => g.id === goalId) : null;
    const rawExisting = goalId ? (state.financialGoals || []).find((g) => g.id === goalId) : null;
    const now = new Date();
    const defaultDate = new Date(now.getFullYear() + 1, now.getMonth(), 1);

    const initName = existing ? existing.name : '';
    const initTarget = existing ? String(existing.targetAmount) : '';
    const initMonth = existing ? existing.targetMonth : (defaultDate.getMonth() + 1);
    const initYear = existing ? existing.targetYear : defaultDate.getFullYear();
    const initInst = existing ? normalizeGoalInstrument(existing.instrument) : 'cash';
    const initHasYield = isYieldGoalInstrument(initInst);
    const initInstLabel = getGoalInstrumentLabel(initInst);
    const initDefaultRetStr = String(getGoalDefaultReturnPct(initInst)).replace('.', ',');
    const initScheme = existing ? existing.scheme : 'monthly';
    const initReturn = existing
      ? String(existing.expectedReturnPct).replace('.', ',')
      : initDefaultRetStr;
    const currentValueForCalc = existing ? existing.currentValue : 0;

    const minYear = now.getFullYear();
    const maxYear = Math.max(initYear + 2, now.getFullYear() + 20);
    const yearOptions = [];
    for (let y = minYear; y <= maxYear; y++) yearOptions.push(y);

    openModal(`
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h3 class="sheet-title">${existing ? 'Edit Target Keuangan' : 'Tambah Target Keuangan'}</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">&times;</button>
      </div>
      <form id="goal-editor-form" class="form-stack">
        <div class="field">
          <label for="g-name">Nama Target</label>
          <input id="g-name" class="input-control" type="text" maxlength="60"
            placeholder="Contoh: Nikah, Beli Motor, Liburan"
            value="${escapeHtml(initName)}" />
        </div>

        <div class="field">
          <label for="g-target-amount">Nominal Target (Rp)</label>
          <div class="amount-input-row">
            <input id="g-target-amount" class="input-control tabular" type="text" inputmode="numeric"
              placeholder="Contoh: 25000000"
              value="${escapeHtml(initTarget)}" />
          </div>
          <div class="math-preview">
            <span>Target nominal:</span>
            <strong id="g-target-preview" class="tabular">${escapeHtml(formatRp(existing ? existing.targetAmount : 0))}</strong>
          </div>
          <div class="quick-chips">
            <button type="button" class="quick-chip" data-goal-add="1000000">+1jt</button>
            <button type="button" class="quick-chip" data-goal-add="5000000">+5jt</button>
            <button type="button" class="quick-chip" data-goal-add="10000000">+10jt</button>
            <button type="button" class="quick-chip" data-goal-add="25000000">+25jt</button>
            <button type="button" class="quick-chip" data-goal-add="50000000">+50jt</button>
          </div>
        </div>

        <div class="field">
          <label>Target Waktu</label>
          <div class="goal-date-row">
            <select id="g-target-month" class="input-control" aria-label="Bulan Target">
              ${MONTH_NAMES.map((mn, i) => `
                <option value="${i + 1}" ${i + 1 === initMonth ? 'selected' : ''}>${mn.charAt(0) + mn.slice(1).toLowerCase()}</option>
              `).join('')}
            </select>
            <select id="g-target-year" class="input-control tabular" aria-label="Tahun Target">
              ${yearOptions.map((y) => `<option value="${y}" ${y === initYear ? 'selected' : ''}>${y}</option>`).join('')}
            </select>
          </div>
          <div class="quick-chips">
            <button type="button" class="quick-chip" data-goal-dur="6">+6 bln</button>
            <button type="button" class="quick-chip" data-goal-dur="12">+1 thn</button>
            <button type="button" class="quick-chip" data-goal-dur="24">+2 thn</button>
            <button type="button" class="quick-chip" data-goal-dur="36">+3 thn</button>
            <button type="button" class="quick-chip" data-goal-dur="60">+5 thn</button>
          </div>
        </div>

        <div class="field">
          <label>Instrumen</label>
          <div class="segmented is-three-col" id="g-inst-group">
            <button type="button" class="seg-btn ${initInst === 'cash' ? 'active' : ''}" data-goal-inst="cash">Cash</button>
            <button type="button" class="seg-btn ${initInst === 'rdpu' ? 'active' : ''}" data-goal-inst="rdpu">RDPU</button>
            <button type="button" class="seg-btn ${initInst === 'bonds' ? 'active' : ''}" data-goal-inst="bonds">Bonds</button>
          </div>
          <input type="hidden" id="g-instrument" value="${escapeHtml(initInst)}" />
        </div>

        <div class="field">
          <label>Skema Setoran</label>
          <div class="segmented is-two-col" id="g-scheme-group">
            <button type="button" class="seg-btn ${initScheme === 'weekly' ? 'active' : ''}" data-goal-scheme="weekly">Mingguan</button>
            <button type="button" class="seg-btn ${initScheme === 'monthly' ? 'active' : ''}" data-goal-scheme="monthly">Bulanan</button>
          </div>
          <input type="hidden" id="g-scheme" value="${escapeHtml(initScheme)}" />
        </div>

        <div class="field" id="g-rdpu-return-field" ${initHasYield ? '' : 'hidden'}>
          <label id="g-return-label" for="g-return-pct">Asumsi Return Tahunan ${escapeHtml(initInstLabel)} (%) — opsional</label>
          <input id="g-return-pct" class="input-control tabular" type="text" inputmode="decimal"
            placeholder="${escapeHtml(initDefaultRetStr)}"
            value="${escapeHtml(initReturn)}" />
          <span id="g-return-helper" class="field-helper-text">Hanya sebagai simulasi perbandingan. Terpisah dari kartu ${escapeHtml(initInstLabel)} di Portofolio Investasi.</span>
        </div>

        <div id="g-calc-box" class="goal-calc-box" aria-live="polite"></div>

        <div class="sheet-footer">
          ${existing && existing.currentValue === 0 ? `<button type="button" class="btn-danger-soft" id="btn-delete-goal">Hapus</button>` : ''}
          <button type="submit" class="btn-primary is-cat-goal">${existing ? 'Simpan Perubahan' : 'Buat Target'}</button>
        </div>
      </form>
    `);

    const nameEl = document.getElementById('g-name');
    const amountEl = document.getElementById('g-target-amount');
    const previewEl = document.getElementById('g-target-preview');
    const monthEl = document.getElementById('g-target-month');
    const yearEl = document.getElementById('g-target-year');
    const instInput = document.getElementById('g-instrument');
    const schemeInput = document.getElementById('g-scheme');
    const rdpuField = document.getElementById('g-rdpu-return-field');
    const returnLabelEl = document.getElementById('g-return-label');
    const returnHelperEl = document.getElementById('g-return-helper');
    const returnEl = document.getElementById('g-return-pct');
    const calcBox = document.getElementById('g-calc-box');

    const parseReturnPct = () => {
      const s = String(returnEl.value || '').trim().replace(',', '.');
      if (!s) return 0;
      const n = parseFloat(s);
      const curInst = normalizeGoalInstrument(instInput.value);
      return Number.isFinite(n) ? Math.min(50, Math.max(0, n)) : getGoalDefaultReturnPct(curInst);
    };

    const updateCalculator = () => {
      const targetAmt = parseAmountExpression(amountEl.value);
      const validAmt = !isNaN(targetAmt) && targetAmt > 0 ? targetAmt : 0;
      if (isNaN(targetAmt)) {
        previewEl.textContent = 'Format angka tidak valid';
        previewEl.style.color = 'var(--danger)';
      } else {
        previewEl.textContent = formatRp(validAmt);
        previewEl.style.color = '#7C3AED';
      }

      const tMonth = parseInt(monthEl.value, 10) || (now.getMonth() + 1);
      const tYear = parseInt(yearEl.value, 10) || now.getFullYear();
      const inst = normalizeGoalInstrument(instInput.value);
      const hasYield = isYieldGoalInstrument(inst);
      const instLabel = getGoalInstrumentLabel(inst);
      const scheme = schemeInput.value === 'weekly' ? 'weekly' : 'monthly';
      const retPct = parseReturnPct();

      const plan = computeGoalPlanMetrics({
        targetAmount: validAmt,
        currentValue: currentValueForCalc,
        targetYear: tYear,
        targetMonth: tMonth,
        instrument: inst,
        scheme,
        expectedReturnPct: retPct
      });

      const unitLong = scheme === 'weekly' ? 'minggu' : 'bulan';
      const unitShort = plan.routineUnit;
      const periodCountText = scheme === 'weekly'
        ? `${plan.effWeeks} minggu (${plan.remainingTimeLabel})`
        : `${plan.effMonths} bulan (${plan.remainingTimeLabel})`;

      if (validAmt <= 0) {
        calcBox.innerHTML = `
          <div class="goal-calc-title">Kalkulator Setoran Otomatis</div>
          <div class="goal-calc-empty">Masukkan nominal target untuk menghitung kebutuhan setoran rutin per ${unitLong}.</div>
        `;
        return;
      }

      const yieldNoteHtml = (hasYield && retPct > 0 && plan.remainingAmount > 0) ? `
        <div class="goal-calc-rdpu-compare">
          <div class="goal-calc-rdpu-row">
            <span>Simulasi ${escapeHtml(instLabel)} (${String(retPct).replace('.', ',')}%/thn)</span>
            <strong class="tabular">${escapeHtml(formatRp(plan.rdpuRoutineDeposit))}/${unitShort}</strong>
          </div>
          <div class="goal-calc-rdpu-sub tabular">
            ${plan.rdpuSavingsPerPeriod > 0
              ? `Lebih ringan ~${escapeHtml(formatRp(plan.rdpuSavingsPerPeriod))}/${unitShort} (est. imbal hasil ${escapeHtml(formatRp(plan.rdpuEstimatedYield))})`
              : `Est. imbal hasil ${escapeHtml(formatRp(plan.rdpuEstimatedYield))} selama tenor`}
          </div>
        </div>
      ` : '';

      calcBox.innerHTML = `
        <div class="goal-calc-head">
          <span class="goal-calc-title">Kalkulator Setoran Otomatis</span>
          <span class="goal-calc-tenor tabular">${escapeHtml(periodCountText)}</span>
        </div>
        <div class="goal-calc-main tabular">
          <span class="goal-calc-lbl">Kebutuhan setoran rutin (${hasYield ? 'tanpa return' : 'Cash'}):</span>
          <strong class="goal-calc-val">${escapeHtml(formatRp(plan.routineDeposit))}/${unitShort}</strong>
        </div>
        ${existing && currentValueForCalc > 0 ? `
          <div class="goal-calc-sub tabular">Sisa kebutuhan: ${escapeHtml(formatRp(plan.remainingAmount))} (sudah terkumpul ${escapeHtml(formatRp(currentValueForCalc))})</div>
        ` : ''}
        ${yieldNoteHtml}
      `;
    };

    amountEl.addEventListener('input', updateCalculator);
    monthEl.addEventListener('change', updateCalculator);
    yearEl.addEventListener('change', updateCalculator);
    returnEl.addEventListener('input', updateCalculator);

    document.querySelectorAll('[data-goal-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cur = parseAmountExpression(amountEl.value);
        const base = isNaN(cur) ? 0 : cur;
        amountEl.value = String(base + Number(btn.dataset.goalAdd));
        updateCalculator();
      });
    });

    document.querySelectorAll('[data-goal-dur]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const addMonths = parseInt(btn.dataset.goalDur, 10) || 12;
        const d = new Date(now.getFullYear(), now.getMonth() + addMonths, 1);
        const y = d.getFullYear();
        const m = d.getMonth() + 1;
        if (!Array.from(yearEl.options).some((o) => Number(o.value) === y)) {
          const opt = document.createElement('option');
          opt.value = String(y);
          opt.textContent = String(y);
          yearEl.appendChild(opt);
        }
        monthEl.value = String(m);
        yearEl.value = String(y);
        updateCalculator();
      });
    });

    document.querySelectorAll('[data-goal-inst]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prevInst = normalizeGoalInstrument(instInput.value);
        const val = normalizeGoalInstrument(btn.dataset.goalInst);
        instInput.value = val;
        document.querySelectorAll('[data-goal-inst]').forEach((b) => b.classList.toggle('active', b === btn));
        const hasYield = isYieldGoalInstrument(val);
        if (rdpuField) rdpuField.hidden = !hasYield;
        if (hasYield) {
          const nextLabel = getGoalInstrumentLabel(val);
          const nextDefaultStr = String(getGoalDefaultReturnPct(val)).replace('.', ',');
          const prevDefaultStr = String(getGoalDefaultReturnPct(prevInst)).replace('.', ',');
          if (returnLabelEl) {
            returnLabelEl.textContent = `Asumsi Return Tahunan ${nextLabel} (%) — opsional`;
          }
          if (returnHelperEl) {
            returnHelperEl.textContent = `Hanya sebagai simulasi perbandingan. Terpisah dari kartu ${nextLabel} di Portofolio Investasi.`;
          }
          if (returnEl) {
            returnEl.placeholder = nextDefaultStr;
            const curValNorm = String(returnEl.value || '').trim().replace('.', ',');
            if (!curValNorm || prevInst === 'cash' || curValNorm === prevDefaultStr) {
              returnEl.value = nextDefaultStr;
            }
          }
        }
        updateCalculator();
      });
    });

    document.querySelectorAll('[data-goal-scheme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.goalScheme === 'weekly' ? 'weekly' : 'monthly';
        schemeInput.value = val;
        document.querySelectorAll('[data-goal-scheme]').forEach((b) => b.classList.toggle('active', b === btn));
        updateCalculator();
      });
    });

    const delBtn = document.getElementById('btn-delete-goal');
    if (delBtn && rawExisting) {
      delBtn.addEventListener('click', () => {
        pushUndoSnapshot(`Hapus Target ${rawExisting.name}`);
        cleanupGoalCashflowAllocations(rawExisting, 'remove');
        state.financialGoals = (state.financialGoals || []).filter((g) => g.id !== rawExisting.id);
        saveState();
        closeModal();
        renderAll();
        showToast(`Target "${rawExisting.name}" dihapus`, {
          actionLabel: 'Urungkan',
          onAction: () => performUndo(),
          duration: 3500
        });
      });
    }

    document.getElementById('goal-editor-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameEl.value.trim();
      const targetAmount = parseAmountExpression(amountEl.value);
      const targetMonth = parseInt(monthEl.value, 10) || (now.getMonth() + 1);
      const targetYear = parseInt(yearEl.value, 10) || now.getFullYear();
      const instrument = normalizeGoalInstrument(instInput.value);
      const scheme = schemeInput.value === 'weekly' ? 'weekly' : 'monthly';
      const expectedReturnPct = isYieldGoalInstrument(instrument)
        ? parseReturnPct()
        : getGoalDefaultReturnPct(instrument);

      if (!name) {
        showToast('Nama target wajib diisi', { force: true });
        nameEl.focus();
        return;
      }
      if (isNaN(targetAmount) || targetAmount <= 0) {
        showToast('Nominal target harus lebih dari Rp 0', { force: true });
        amountEl.focus();
        return;
      }

      const duplicate = (state.financialGoals || []).find(
        (g) => g.status === 'active'
          && g.id !== (rawExisting && rawExisting.id)
          && g.name.trim().toLowerCase() === name.toLowerCase()
      );
      if (duplicate) {
        showToast('Nama target aktif tersebut sudah ada', { force: true });
        nameEl.focus();
        return;
      }

      pushUndoSnapshot(rawExisting ? `Ubah Target ${rawExisting.name}` : `Tambah Target ${name}`);
      let savedGoalId = null;
      if (rawExisting) {
        const oldName = rawExisting.name;
        rawExisting.name = name;
        rawExisting.targetAmount = targetAmount;
        rawExisting.targetMonth = targetMonth;
        rawExisting.targetYear = targetYear;
        rawExisting.instrument = instrument;
        rawExisting.scheme = scheme;
        rawExisting.expectedReturnPct = expectedReturnPct;
        if (!isYieldGoalInstrument(instrument)) {
          rawExisting.manualYieldDelta = 0;
          rawExisting.manualCurrentValue = null;
        }
        // Sync renamed goal label across linked Cashflow allocations
        if (oldName !== name) {
          (state.months || []).forEach((m) => {
            (Array.isArray(m.allocations) ? m.allocations : []).forEach((alloc) => {
              if (isGoalType(alloc.type) && (alloc.goalId === rawExisting.id || (!alloc.goalId && String(alloc.name || '').trim().toLowerCase() === oldName.trim().toLowerCase()))) {
                alloc.name = name;
                alloc.goalId = rawExisting.id;
              }
            });
          });
        }
        savedGoalId = rawExisting.id;
        showToast(`Target "${name}" diperbarui`);
      } else {
        const newGoal = normalizeFinancialGoal({
          id: 'goal_' + uid(),
          name,
          targetAmount,
          targetMonth,
          targetYear,
          instrument,
          scheme,
          expectedReturnPct,
          status: 'active',
          createdAt: new Date().toISOString()
        });
        if (!Array.isArray(state.financialGoals)) state.financialGoals = [];
        state.financialGoals.push(newGoal);
        savedGoalId = newGoal.id;
        showToast(`Target "${name}" ditambahkan`);
      }
      saveState();
      renderAll();

      if (opts.returnToCashflowMonthId) {
        openItemEditor(opts.returnToCashflowMonthId, 'allocations', null, {
          initialType: 'goal',
          initialGoalId: savedGoalId
        });
      } else if (opts.returnToDetail && savedGoalId) {
        openGoalDetailModal(savedGoalId);
      } else {
        closeModal();
      }
    });

    updateCalculator();
    setTimeout(() => nameEl.focus(), 60);
  }

  function openGoalDetailModal(goalId) {
    const goalsSum = computeFinancialGoalsSummary();
    const goal = goalsSum.all.find((g) => g.id === goalId);
    if (!goal) {
      showToast('Target tidak ditemukan');
      return;
    }

    const isActive = goal.status === 'active';
    const inst = normalizeGoalInstrument(goal.instrument);
    const hasYield = isYieldGoalInstrument(inst);
    const instLabel = getGoalInstrumentLabel(inst);
    const instClass = getGoalInstrumentBadgeClass(inst);
    const plan = goal.plan;
    const schedule = goal.schedule;
    const pctText = `${Math.round(plan.progressPct * 10) / 10}%`.replace('.', ',');
    const pctBarWidth = Math.max(0, Math.min(100, plan.progressPct));
    const routineVal = hasYield && goal.expectedReturnPct > 0 && plan.rdpuRoutineDeposit < plan.routineDeposit
      ? plan.rdpuRoutineDeposit
      : plan.routineDeposit;
    const routineLabel = plan.remainingAmount <= 0 && goal.targetAmount > 0
      ? 'Target tercapai'
      : `${formatRp(routineVal)}/${plan.routineUnit}`;

    const scheduleClass = schedule.status === 'behind' ? 'is-behind' : 'is-ontrack';
    const settledStatusText = goal.settledMode === 'return_cash' || goal.status === 'returned'
      ? 'Dikembalikan ke Sisa Kas'
      : 'Selesai · Dana Digunakan';
    const settledDateText = goal.settledAt
      ? new Date(goal.settledAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
      : '';

    const yieldSignedText = goal.yieldDelta === 0
      ? 'Rp 0'
      : `${goal.yieldDelta > 0 ? '+' : '-'}${formatRp(Math.abs(goal.yieldDelta))}`;
    const yieldToneClass = goal.yieldDelta > 0 ? 'is-pos' : (goal.yieldDelta < 0 ? 'is-neg' : '');
    const manualHintText = inst === 'bonds'
      ? 'Perbarui nilai Bonds saat ini secara berkala tanpa jurnal unit/kupon. Terpisah dari kartu Bonds di Portofolio Investasi & Total PnL.'
      : 'Perbarui nilai RDPU saat ini secara berkala tanpa jurnal NAB/unit. Terpisah dari kartu RDPU di Portofolio Investasi & Total PnL.';

    openModal(`
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <div class="goal-detail-head-title">
          <h3 class="sheet-title">${escapeHtml(goal.name)}</h3>
          <div class="goal-detail-badges">
            <span class="goal-inst-badge ${instClass}">${escapeHtml(instLabel)}</span>
            ${isActive
              ? `<span class="goal-sched-badge ${scheduleClass}">${escapeHtml(schedule.label)}</span>`
              : `<span class="goal-settled-badge">${escapeHtml(settledStatusText)}</span>`}
          </div>
        </div>
        <div class="goal-detail-head-actions">
          ${isActive ? `
            <button type="button" class="icon-btn" id="btn-goal-edit" title="Edit Target" aria-label="Edit Target">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            </button>
          ` : ''}
          <button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">&times;</button>
        </div>
      </div>

      <div class="goal-detail-body">
        <div class="goal-detail-hero">
          <div class="goal-detail-hero-top tabular">
            <div>
              <div class="goal-detail-hero-lbl">Terkumpul</div>
              <div class="goal-detail-hero-val">${escapeHtml(maskOverviewMoney(formatRp(goal.currentValue)))}</div>
            </div>
            <div class="goal-detail-hero-right">
              <div class="goal-detail-hero-lbl">Target</div>
              <div class="goal-detail-hero-target">${escapeHtml(maskOverviewMoney(formatRp(goal.targetAmount)))}</div>
            </div>
          </div>

          <div class="goal-progress-track is-lg" aria-hidden="true">
            <div class="goal-progress-fill ${plan.remainingAmount <= 0 && goal.targetAmount > 0 ? 'is-achieved' : ''}" style="width:${pctBarWidth.toFixed(1)}%"></div>
          </div>

          <div class="goal-detail-hero-meta tabular">
            <span><strong>${escapeHtml(pctText)}</strong> tercapai</span>
            <span>Sisa: <strong>${escapeHtml(maskOverviewMoney(formatRp(plan.remainingAmount)))}</strong></span>
          </div>
        </div>

        <div class="goal-detail-stats-grid">
          <div class="goal-stat-tile">
            <span class="goal-stat-lbl">Estimasi Setoran</span>
            <strong class="goal-stat-val tabular">${escapeHtml(maskOverviewMoney(routineLabel))}</strong>
            <span class="goal-stat-sub">Skema ${goal.scheme === 'weekly' ? 'Mingguan' : 'Bulanan'}</span>
          </div>
          <div class="goal-stat-tile">
            <span class="goal-stat-lbl">Target Waktu</span>
            <strong class="goal-stat-val tabular">${escapeHtml(plan.targetMonthLabel)}</strong>
            <span class="goal-stat-sub">${escapeHtml(isActive ? plan.remainingTimeLabel : settledDateText)}</span>
          </div>
        </div>

        ${hasYield && isActive ? `
          <div class="goal-rdpu-panel">
            <div class="goal-rdpu-panel-head">
              <span class="goal-rdpu-panel-title">Update Nilai ${escapeHtml(instLabel)} (Manual)</span>
              <span class="goal-rdpu-return-chip tabular">Asumsi ${escapeHtml(String(goal.expectedReturnPct).replace('.', ','))}%/thn</span>
            </div>
            <div class="goal-rdpu-meta-row tabular">
              <span>Pokok Setoran: <strong>${escapeHtml(maskOverviewMoney(formatRp(goal.principal)))}</strong></span>
              <span>Imbal Hasil: <strong class="${yieldToneClass}">${escapeHtml(maskOverviewMoney(yieldSignedText))}</strong></span>
            </div>
            <form id="goal-rdpu-value-form" class="goal-rdpu-update-row">
              <input id="g-rdpu-cur-val" class="input-control tabular" type="text" inputmode="numeric"
                placeholder="Nilai Saat Ini (Rp)"
                value="${escapeHtml(Math.max(0, Math.round(Number(goal.currentValue) || 0)).toLocaleString('id-ID'))}" />
              <button type="submit" class="btn-secondary">Update Nilai</button>
            </form>
            <div class="goal-rdpu-hint">${escapeHtml(manualHintText)}</div>
          </div>
        ` : ''}

        ${isActive ? `
          <div class="goal-detail-actions">
            <button type="button" class="btn-primary is-cat-goal" id="btn-goal-deposit">+ Setor</button>
            <button type="button" class="btn-secondary" id="btn-goal-settle">Cairkan / Selesaikan</button>
          </div>
        ` : `
          <div class="goal-settled-info">
            Target ini sudah ditutup (${escapeHtml(settledStatusText)})${settledDateText ? ` pada ${escapeHtml(settledDateText)}` : ''}.
          </div>
        `}

        <div class="goal-history-block">
          <div class="goal-history-head">
            <span>Riwayat Setoran (Sinkron Cashflow)</span>
            <span class="tabular">${goal.history.length} transaksi</span>
          </div>
          ${goal.history.length ? `
            <div class="goal-history-list">
              ${goal.history.map((h) => `
                <div class="goal-history-row">
                  <div class="goal-history-row-left">
                    <span class="goal-history-month">${escapeHtml(h.monthLabel)}</span>
                    ${h.note ? `<span class="goal-history-note">${escapeHtml(h.note)}</span>` : ''}
                  </div>
                  <strong class="goal-history-amt tabular">+${escapeHtml(maskOverviewMoney(formatRp(h.amount)))}</strong>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="goal-history-empty">
              Belum ada setoran. Klik <strong>+ Setor</strong> di atas atau tambahkan alokasi kategori <strong>Target</strong> di menu Cashflow.
            </div>
          `}
        </div>

        ${!isActive ? `
          <div class="sheet-footer">
            <button type="button" class="btn-danger-soft" id="btn-delete-settled-goal" style="flex:1">Hapus dari Riwayat</button>
          </div>
        ` : ''}
      </div>
    `);

    const editBtn = document.getElementById('btn-goal-edit');
    if (editBtn) {
      editBtn.addEventListener('click', () => openGoalEditorModal(goal.id, { returnToDetail: true }));
    }

    const depositBtn = document.getElementById('btn-goal-deposit');
    if (depositBtn) {
      depositBtn.addEventListener('click', () => openGoalDepositModal(goal.id));
    }

    const settleBtn = document.getElementById('btn-goal-settle');
    if (settleBtn) {
      settleBtn.addEventListener('click', () => openGoalSettleModal(goal.id));
    }

    const rdpuValInput = document.getElementById('g-rdpu-cur-val');
    if (rdpuValInput) {
      rdpuValInput.addEventListener('input', () => {
        formatMoneyInputLive(rdpuValInput);
      });
    }

    const rdpuForm = document.getElementById('goal-rdpu-value-form');
    if (rdpuForm) {
      rdpuForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const rawInput = (rdpuValInput ? rdpuValInput.value : '').trim();
        const rawGoal = (state.financialGoals || []).find((g) => g.id === goal.id);
        if (!rawGoal) return;
        const gLabel = getGoalInstrumentLabel(rawGoal.instrument);
        if (!rawInput) {
          pushUndoSnapshot(`Reset Nilai ${gLabel} ${rawGoal.name}`);
          rawGoal.manualCurrentValue = null;
          rawGoal.manualYieldDelta = 0;
          saveState();
          renderAll();
          openGoalDetailModal(goal.id);
          showToast(`Nilai ${gLabel} dikembalikan ke pokok setoran`);
          return;
        }
        const parsed = parseAmountExpression(rawInput);
        if (isNaN(parsed) || parsed < 0) {
          showToast('Format nominal Nilai Saat Ini tidak valid', { force: true });
          return;
        }
        pushUndoSnapshot(`Update Nilai ${gLabel} ${rawGoal.name}`);
        rawGoal.manualCurrentValue = Math.round(parsed);
        rawGoal.manualYieldDelta = Math.round(parsed) - goal.principal;
        saveState();
        renderAll();
        openGoalDetailModal(goal.id);
        showToast(`Nilai Saat Ini "${rawGoal.name}" diperbarui`);
      });
    }

    const delSettledBtn = document.getElementById('btn-delete-settled-goal');
    if (delSettledBtn) {
      delSettledBtn.addEventListener('click', () => {
        pushUndoSnapshot(`Hapus Riwayat Target ${goal.name}`);
        const isReturnedGoal = goal.settledMode === 'return_cash' || goal.status === 'returned';
        cleanupGoalCashflowAllocations(goal, isReturnedGoal ? 'return_cash_history' : 'convert_expense');
        state.financialGoals = (state.financialGoals || []).filter((g) => g.id !== goal.id);
        saveState();
        closeModal();
        renderAll();
        showToast(`Riwayat "${goal.name}" dihapus`, {
          actionLabel: 'Urungkan',
          onAction: () => performUndo(),
          duration: 3500
        });
      });
    }
  }

  function openGoalDepositModal(goalId) {
    const summary = computePortfolioSummary();
    const goalsSum = summary.goalsSummary || computeFinancialGoalsSummary();
    const goal = goalsSum.active.find((g) => g.id === goalId);
    if (!goal) {
      showToast('Target aktif tidak ditemukan', { force: true });
      return;
    }
    const realSisaKas = Math.max(0, Math.round(Number(summary.totalCashWithInitial) || 0));
    const curMonth = findCurrentCalendarMonth();
    const curMonthLabel = curMonth ? curMonth.label : 'Bulan Berjalan';
    const suggestedRoutine = Math.min(realSisaKas, Math.max(0, goal.plan.routineDeposit || 0));

    openModal(`
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h3 class="sheet-title">Setor ke ${escapeHtml(goal.name)}</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">&times;</button>
      </div>
      <form id="goal-deposit-form" class="form-stack">
        <div class="goal-deposit-info-banner">
          <span>Otomatis tercatat di pos <strong>Target</strong> bulan <strong>${escapeHtml(curMonthLabel)}</strong> (menu Cashflow) &amp; memotong Sisa Kas tanpa double counting.</span>
        </div>

        <div class="field">
          <label for="gd-amount">Nominal Setoran (Rp)</label>
          <div class="amount-input-row">
            <input id="gd-amount" class="input-control tabular" type="text" inputmode="numeric"
              placeholder="Contoh: 500000" value="" />
            <div class="math-op-group">
              <button type="button" class="math-op-btn is-plus" data-math-op="+" aria-label="Tambah (+)">+</button>
              <button type="button" class="math-op-btn is-minus" data-math-op="-" aria-label="Kurang (-)">&minus;</button>
            </div>
          </div>
          <div class="math-preview">
            <span>Nominal disetor:</span>
            <strong id="gd-amount-preview" class="tabular">Rp 0</strong>
          </div>
          <div class="alloc-limit-hint tabular">
            Sisa Kas tersedia: <strong>${escapeHtml(formatRp(realSisaKas))}</strong>
          </div>
          <div class="quick-chips">
            ${suggestedRoutine > 0 ? `<button type="button" class="quick-chip" data-gd-set="${suggestedRoutine}">Rutin (${escapeHtml(formatRpCompact(suggestedRoutine))})</button>` : ''}
            <button type="button" class="quick-chip" data-gd-add="100000">+100rb</button>
            <button type="button" class="quick-chip" data-gd-add="250000">+250rb</button>
            <button type="button" class="quick-chip" data-gd-add="500000">+500rb</button>
            <button type="button" class="quick-chip" data-gd-add="1000000">+1jt</button>
            <button type="button" class="quick-chip is-max" data-gd-set="${realSisaKas}">Maks</button>
          </div>
        </div>

        <div class="field">
          <label for="gd-note">Catatan (opsional)</label>
          <input id="gd-note" class="input-control" type="text" placeholder="Misal: setoran minggu ke-2" />
        </div>

        <div class="sheet-footer">
          <button type="button" class="btn-secondary" id="btn-gd-back">Kembali</button>
          <button type="submit" class="btn-primary is-cat-goal" ${realSisaKas <= 0 ? 'disabled' : ''}>Simpan Setoran</button>
        </div>
      </form>
    `);

    const amountEl = document.getElementById('gd-amount');
    const previewEl = document.getElementById('gd-amount-preview');
    const noteEl = document.getElementById('gd-note');

    const updatePreview = () => {
      const val = parseAmountExpression(amountEl.value);
      if (isNaN(val)) {
        previewEl.textContent = 'Format angka tidak valid';
        previewEl.style.color = 'var(--danger)';
      } else if (val > realSisaKas) {
        previewEl.textContent = `${formatRp(val)} (Melebihi Sisa Kas ${formatRp(realSisaKas)})`;
        previewEl.style.color = 'var(--danger)';
      } else {
        previewEl.textContent = formatRp(Math.max(0, val));
        previewEl.style.color = '#7C3AED';
      }
    };

    amountEl.addEventListener('input', updatePreview);
    bindMathOpButtons(amountEl, updatePreview);

    document.querySelectorAll('[data-gd-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cur = parseAmountExpression(amountEl.value);
        const base = isNaN(cur) ? 0 : cur;
        amountEl.value = String(base + Number(btn.dataset.gdAdd));
        updatePreview();
      });
    });

    document.querySelectorAll('[data-gd-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        amountEl.value = btn.dataset.gdSet;
        updatePreview();
      });
    });

    document.getElementById('btn-gd-back').addEventListener('click', () => openGoalDetailModal(goal.id));

    document.getElementById('goal-deposit-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = parseAmountExpression(amountEl.value);
      if (isNaN(val) || val <= 0) {
        showToast('Masukkan nominal setoran yang valid', { force: true });
        amountEl.focus();
        return;
      }
      const res = depositToGoalInCurrentMonth(goal.id, val, noteEl.value);
      if (!res.ok) {
        showToast(res.error || 'Gagal menyimpan setoran', { force: true });
        return;
      }
      openGoalDetailModal(goal.id);
      showToast(`Setor ${formatRp(res.amount)} ke "${goal.name}" (${res.monthLabel})`, {
        actionLabel: 'Urungkan',
        onAction: () => performUndo(),
        duration: 3500
      });
    });

    setTimeout(() => amountEl.focus(), 60);
  }

  function openGoalSettleModal(goalId) {
    const goalsSum = computeFinancialGoalsSummary();
    const goal = goalsSum.active.find((g) => g.id === goalId);
    if (!goal) {
      showToast('Target aktif tidak ditemukan');
      return;
    }

    openModal(`
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h3 class="sheet-title">Cairkan / Selesaikan Target</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">&times;</button>
      </div>
      <div class="goal-settle-wrap">
        <div class="goal-settle-summary">
          <span>Saldo terkumpul <strong>${escapeHtml(goal.name)}</strong>:</span>
          <strong class="tabular">${escapeHtml(formatRp(goal.currentValue))}</strong>
        </div>
        <p class="goal-settle-prompt">Pilih perlakuan dana untuk menutup target ini:</p>

        <button type="button" class="goal-settle-option is-spent" id="btn-settle-spent">
          <div class="goal-settle-opt-title">Gunakan Dana (Selesai)</div>
          <div class="goal-settle-opt-desc">Pindahkan target ke riwayat selesai dan keluarkan <strong>${escapeHtml(formatRp(goal.currentValue))}</strong> dari <strong>Total Aset</strong> (uang sudah dibelanjakan untuk tujuan ini).</div>
        </button>

        <button type="button" class="goal-settle-option is-return" id="btn-settle-return">
          <div class="goal-settle-opt-title">Kembalikan ke Sisa Kas</div>
          <div class="goal-settle-opt-desc">Kembalikan <strong>${escapeHtml(formatRp(goal.currentValue))}</strong> ke <strong>Sisa Kas</strong>. Total Aset tetap sama, target ditutup/dibatalkan.</div>
        </button>

        <div class="sheet-footer">
          <button type="button" class="btn-secondary" id="btn-settle-back" style="flex:1">Batal</button>
        </div>
      </div>
    `);

    const applySettle = (mode) => {
      const rawGoal = (state.financialGoals || []).find((g) => g.id === goal.id);
      if (!rawGoal) return;
      pushUndoSnapshot(`${mode === 'spent' ? 'Selesaikan' : 'Kembalikan'} Target ${rawGoal.name}`);
      rawGoal.status = mode === 'spent' ? 'completed' : 'returned';
      rawGoal.settledMode = mode;
      rawGoal.settledAmount = goal.currentValue;
      rawGoal.settledAt = new Date().toISOString();
      saveState();
      closeModal();
      renderAll();
      showToast(
        mode === 'spent'
          ? `Target "${rawGoal.name}" selesai & dana dikeluarkan dari Total Aset`
          : `Saldo "${rawGoal.name}" (${formatRp(goal.currentValue)}) dikembalikan ke Sisa Kas`,
        {
          actionLabel: 'Urungkan',
          onAction: () => performUndo(),
          duration: 4000
        }
      );
    };

    document.getElementById('btn-settle-spent').addEventListener('click', () => applySettle('spent'));
    document.getElementById('btn-settle-return').addEventListener('click', () => applySettle('return_cash'));
    document.getElementById('btn-settle-back').addEventListener('click', () => openGoalDetailModal(goal.id));
  }

  function openGoalHistoryModal() {
    const goalsSum = computeFinancialGoalsSummary();
    const list = goalsSum.history || [];
    openModal(`
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h3 class="sheet-title">Riwayat Target Keuangan</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Tutup">&times;</button>
      </div>
      <div class="goal-history-modal-list">
        ${list.length ? list.map((g) => {
          const isReturned = g.settledMode === 'return_cash' || g.status === 'returned';
          const dt = g.settledAt ? new Date(g.settledAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
          return `
            <div class="goal-history-card" role="button" tabindex="0" data-action="open-goal-detail" data-goal-id="${escapeHtml(g.id)}">
              <div class="goal-history-card-top">
                <span class="goal-card-name">${escapeHtml(g.name)}</span>
                <span class="goal-inst-badge ${getGoalInstrumentBadgeClass(g.instrument)}">${escapeHtml(getGoalInstrumentLabel(g.instrument))}</span>
              </div>
              <div class="goal-history-card-mid tabular">
                <strong>${escapeHtml(maskOverviewMoney(formatRp(g.currentValue)))}</strong>
                <span>/ ${escapeHtml(maskOverviewMoney(formatRp(g.targetAmount)))}</span>
              </div>
              <div class="goal-history-card-foot">
                <span class="goal-settled-badge ${isReturned ? 'is-returned' : ''}">${isReturned ? 'Dikembalikan ke Sisa Kas' : 'Selesai · Dana Digunakan'}</span>
                <span class="goal-history-date">${escapeHtml(dt)}</span>
              </div>
            </div>
          `;
        }).join('') : '<div class="goal-history-empty">Belum ada riwayat target yang selesai.</div>'}
      </div>
    `);
  }

  function openItemEditor(monthId, section, itemId = null, editorOpts = {}) {
    const isInitialAsset = monthId === INITIAL_ASSETS_TAB_ID;
    const month = isInitialAsset ? null : state.months.find((m) => m.id === monthId);
    if (!isInitialAsset && !month) return;
    if (isInitialAsset && !state.initialAssets) {
      state.initialAssets = createDefaultInitialAssets();
    }
    const targetList = isInitialAsset ? state.initialAssets.assets : month[section];
    const isAlloc = isInitialAsset || section === 'allocations';
    const isMonthlyAlloc = !isInitialAsset && section === 'allocations';
    const existing = itemId ? targetList.find((i) => i.id === itemId) : null;

    let totalAvailableFunds = 0;
    let otherAllocTotal = 0;
    let maxAllocForItem = Infinity;
    let allocLimitDetailText = '';
    if (isMonthlyAlloc) {
      const funds = computeMonthAvailableFunds(month);
      totalAvailableFunds = funds.totalAvailableFunds;
      if (funds.isLocked && (!existing || (Number(existing.amount) || 0) <= 0)) {
        showToast('Isi Income bulan ini atau Saldo Kas terlebih dahulu sebelum mengisi Alokasi Dana');
        return;
      }
      otherAllocTotal = Math.round(
        (Array.isArray(month.allocations) ? month.allocations : []).reduce(
          (s, it) => s + (existing && it.id === existing.id ? 0 : (Number(it.amount) || 0)),
          0
        )
      );
      const summary = computePortfolioSummary();
      const homeSisaKas = Math.round(Number(summary.totalCashWithInitial) || 0);
      const existingAmount = existing ? Math.round(Number(existing.amount) || 0) : 0;
      const realCashMax = homeSisaKas + existingAmount;
      const monthLevelMax = (funds.rawMonthIncome + funds.accumulatedPriorCash) - funds.monthDailyExpenses - otherAllocTotal;
      const isCappedByMonthLevel = funds.hasLaterMonths && monthLevelMax < realCashMax;
      maxAllocForItem = Math.max(0, isCappedByMonthLevel ? monthLevelMax : realCashMax);

      if (isCappedByMonthLevel) {
        allocLimitDetailText = '(Income + Saldo Kas − Pengeluaran & Alokasi lain)';
      } else if (existing && existingAmount > 0) {
        allocLimitDetailText = `(Sisa Kas ${formatRp(homeSisaKas)} + pos ini ${formatRp(existingAmount)})`;
      } else {
        allocLimitDetailText = '(Sesuai Sisa Kas tersedia)';
      }
    }

    const title = isInitialAsset
      ? (existing ? 'Edit Pos Aset Awal' : 'Tambah Pos Aset Awal')
      : (existing
          ? `Edit Pos ${isAlloc ? 'Alokasi Dana' : 'Income'}`
          : `Tambah Pos ${isAlloc ? 'Alokasi Dana' : 'Income'}`);

    const initialType = isInitialAsset
      ? (existing && existing.type === 'emergency' ? 'emergency' : 'investment')
      : (existing ? (existing.type || 'expense') : (editorOpts && editorOpts.initialType ? editorOpts.initialType : 'expense'));
    const initialAmount = existing ? String(existing.amount) : '';
    const initialName = existing ? (existing.name || '') : '';
    const initialGoalId = existing && existing.goalId
      ? existing.goalId
      : (editorOpts && editorOpts.initialGoalId ? editorOpts.initialGoalId : null);

    const getNamePlaceholder = (type) => {
      if (!isAlloc) return 'Contoh: Gaji Bulanan, Bonus, Side';
      if (type === 'emergency') return 'Ketik nama pos dana darurat kustom...';
      if (type === 'investment') return 'Ketik nama pos investasi kustom...';
      if (type === 'goal') return 'Pilih target aktif di atas...';
      return 'Contoh: Biaya Hidup, Tempat Tinggal, Lifestyle & Hobi';
    };

    const getSubmitBtnClass = (type) => {
      if (!isAlloc) return 'btn-primary';
      if (type === 'investment') return 'btn-primary is-cat-investment';
      if (type === 'emergency') return 'btn-primary is-cat-emergency';
      if (type === 'goal') return 'btn-primary is-cat-goal';
      return 'btn-primary is-cat-expense';
    };

    openModal(`
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h3 class="sheet-title">${escapeHtml(title)}</h3>
        <button class="icon-btn" data-action="close-modal" aria-label="Tutup">&times;</button>
      </div>
      <form id="item-editor-form" class="form-stack">
        ${isAlloc ? `
          <div class="field">
            <label>${isInitialAsset ? 'Kategori Aset' : 'Kategori Alokasi'}</label>
            <div class="segmented ${isInitialAsset ? 'is-two-col' : 'is-grid-2x2'}" id="f-type-group">
              ${isInitialAsset ? `
                <button type="button" class="seg-btn ${initialType === 'investment' ? 'active' : ''}" data-type-val="investment">Investasi</button>
                <button type="button" class="seg-btn ${initialType === 'emergency' ? 'active' : ''}" data-type-val="emergency">Dana Darurat</button>
              ` : `
                <button type="button" class="seg-btn ${initialType === 'expense' ? 'active' : ''}" data-type-val="expense">Pengeluaran</button>
                <button type="button" class="seg-btn ${initialType === 'emergency' ? 'active' : ''}" data-type-val="emergency">Dana Darurat</button>
                <button type="button" class="seg-btn ${initialType === 'investment' ? 'active' : ''}" data-type-val="investment">Investasi</button>
                <button type="button" class="seg-btn ${initialType === 'goal' ? 'active' : ''}" data-type-val="goal">Target</button>
              `}
            </div>
            <input type="hidden" id="f-type" value="${escapeHtml(initialType)}" />
          </div>
        ` : ''}

        <div class="field">
          <label for="f-name">Nama Pos</label>
          ${isAlloc ? `<div class="preset-chips" id="f-name-presets" hidden></div>` : ''}
          <input id="f-name" class="input-control${isAlloc ? ' preset-custom-input' : ''}" type="text"
            placeholder="${escapeHtml(getNamePlaceholder(initialType))}"
            value="${escapeHtml(initialName)}" />
        </div>

        <div class="field">
          <label for="f-amount">Nominal (Rp) — mendukung hitung cepat (+ / -)</label>
          <div class="amount-input-row">
            <input id="f-amount" class="input-control tabular" type="text" inputmode="numeric"
              placeholder="Contoh: 1500000 atau 500000-300000"
              value="${escapeHtml(initialAmount)}" />
            <div class="math-op-group">
              <button type="button" class="math-op-btn is-plus" data-math-op="+" aria-label="Tambah (+)">+</button>
              <button type="button" class="math-op-btn is-minus" data-math-op="-" aria-label="Kurang (-)">&minus;</button>
            </div>
          </div>
          <div class="math-preview">
            <span>Hasil tersimpan:</span>
            <strong id="f-amount-preview" class="tabular">${escapeHtml(formatRp(existing ? existing.amount : 0))}</strong>
          </div>
          ${isMonthlyAlloc ? `
            <div class="alloc-limit-hint tabular">
              Maks. alokasi: <strong>${escapeHtml(formatRp(maxAllocForItem))}</strong>
              <span>${escapeHtml(allocLimitDetailText)}</span>
            </div>
          ` : ''}
          <div class="quick-chips">
            <button type="button" class="quick-chip" data-quick-add="50000">+50rb</button>
            <button type="button" class="quick-chip" data-quick-add="100000">+100rb</button>
            <button type="button" class="quick-chip" data-quick-add="250000">+250rb</button>
            <button type="button" class="quick-chip" data-quick-add="500000">+500rb</button>
            <button type="button" class="quick-chip" data-quick-add="1000000">+1jt</button>
            ${isMonthlyAlloc ? `<button type="button" class="quick-chip is-max" data-quick-set="${maxAllocForItem}">Maks</button>` : ''}
            <button type="button" class="quick-chip" data-quick-set="0">Rp 0</button>
          </div>
        </div>

        <div class="field">
          <label for="f-note">Catatan (opsional)</label>
          <input id="f-note" class="input-control" type="text"
            placeholder="Misal: rincian transaksi atau keterangan"
            value="${escapeHtml(existing ? (existing.note || '') : '')}" />
        </div>

        <div class="sheet-footer">
          ${existing ? `<button type="button" class="btn-danger-soft" id="btn-delete-item">Hapus</button>` : ''}
          <button type="submit" id="btn-submit-item" class="${getSubmitBtnClass(initialType)}">Simpan Perubahan</button>
        </div>
      </form>
    `);

    const nameInput = document.getElementById('f-name');
    const amountInput = document.getElementById('f-amount');
    const previewEl = document.getElementById('f-amount-preview');
    const submitBtn = document.getElementById('btn-submit-item');
    const presetsWrap = document.getElementById('f-name-presets');
    const typeInput = document.getElementById('f-type');

    let selectedPreset = null; // preset string, '__other__', or null
    let selectedGoalId = initialGoalId;

    const getActiveGoals = () => (Array.isArray(state.financialGoals) ? state.financialGoals : []).filter((g) => g && g.status === 'active');

    const syncPresetChipsUi = () => {
      if (!presetsWrap) return;
      presetsWrap.querySelectorAll('[data-preset-val]').forEach((chip) => {
        chip.classList.toggle('active', chip.dataset.presetVal === selectedPreset);
      });
      presetsWrap.querySelectorAll('[data-goal-pick-id]').forEach((chip) => {
        chip.classList.toggle('active', chip.dataset.goalPickId === selectedGoalId);
      });
    };

    const isKnownPresetName = (val) => (
      ALL_ALLOC_PRESET_NAMES.some((p) => p.toLowerCase() === val.toLowerCase()) || isEmergencyIdrName(val)
    );

    const renderGoalChips = () => {
      if (!presetsWrap) return;
      const activeGoals = getActiveGoals();
      presetsWrap.classList.remove('is-emergency');
      presetsWrap.classList.add('is-goal');

      if (!activeGoals.length) {
        presetsWrap.innerHTML = `
          <div class="goal-picker-empty">
            <span>Belum ada target keuangan aktif.</span>
            <button type="button" class="btn-add-goal-shortcut" id="btn-shortcut-new-goal">+ Buat Target Baru</button>
          </div>
        `;
        const shortcutBtn = document.getElementById('btn-shortcut-new-goal');
        if (shortcutBtn) {
          shortcutBtn.addEventListener('click', () => {
            openGoalEditorModal(null, { returnToCashflowMonthId: monthId });
          });
        }
        return;
      }

      presetsWrap.innerHTML = [
        ...activeGoals.map((g) => `
          <button type="button" class="preset-chip goal-pick-chip" data-goal-pick-id="${escapeHtml(g.id)}" data-goal-pick-name="${escapeHtml(g.name)}">
            <span>${escapeHtml(g.name)}</span>
            <span class="goal-pick-inst">${escapeHtml(getGoalInstrumentLabel(g.instrument))}</span>
          </button>
        `),
        '<button type="button" class="preset-chip goal-pick-new" id="btn-shortcut-new-goal">+ Target Baru</button>'
      ].join('');

      presetsWrap.querySelectorAll('[data-goal-pick-id]').forEach((chip) => {
        chip.addEventListener('click', () => {
          selectedGoalId = chip.dataset.goalPickId;
          nameInput.value = chip.dataset.goalPickName || '';
          nameInput.hidden = true;
          syncPresetChipsUi();
        });
      });

      const shortcutBtn = document.getElementById('btn-shortcut-new-goal');
      if (shortcutBtn) {
        shortcutBtn.addEventListener('click', () => {
          openGoalEditorModal(null, { returnToCashflowMonthId: monthId });
        });
      }
    };

    const renderPresetChipsForType = (type) => {
      if (!presetsWrap) return;
      const presets = ALLOC_NAME_PRESETS[type] || [];
      presetsWrap.classList.remove('is-goal');
      presetsWrap.classList.toggle('is-emergency', type === 'emergency');
      presetsWrap.innerHTML = [
        ...presets.map((preset) => `<button type="button" class="preset-chip" data-preset-val="${escapeHtml(preset)}">${escapeHtml(preset)}</button>`),
        '<button type="button" class="preset-chip" data-preset-val="__other__">Lainnya</button>'
      ].join('');

      presetsWrap.querySelectorAll('[data-preset-val]').forEach((chip) => {
        chip.addEventListener('click', () => {
          const val = chip.dataset.presetVal;
          selectedPreset = val;
          syncPresetChipsUi();
          if (val === '__other__') {
            const curTrim = nameInput.value.trim();
            if (isKnownPresetName(curTrim)) {
              nameInput.value = '';
            }
            nameInput.hidden = false;
            nameInput.focus();
          } else {
            nameInput.value = val;
            nameInput.hidden = true;
          }
        });
      });
    };

    const syncAllocCategoryUi = (type, { isInitial = false } = {}) => {
      if (!isAlloc) return;
      if (submitBtn) submitBtn.className = getSubmitBtnClass(type);
      nameInput.placeholder = getNamePlaceholder(type);

      if (type === 'goal') {
        selectedPreset = null;
        renderGoalChips();
        if (presetsWrap) presetsWrap.hidden = false;
        nameInput.classList.add('preset-custom-input');
        const activeGoals = getActiveGoals();
        const trimmed = nameInput.value.trim();
        let matchedGoal = selectedGoalId ? activeGoals.find((g) => g.id === selectedGoalId) : null;
        if (!matchedGoal && trimmed) {
          matchedGoal = activeGoals.find((g) => g.name.trim().toLowerCase() === trimmed.toLowerCase()) || null;
        }
        if (matchedGoal) {
          selectedGoalId = matchedGoal.id;
          nameInput.value = matchedGoal.name;
          nameInput.hidden = true;
        } else if (existing && isGoalType(existing.type) && trimmed && isInitial) {
          // Editing an allocation linked to a previously settled goal
          nameInput.hidden = false;
        } else {
          selectedGoalId = null;
          if (!isInitial) nameInput.value = '';
          nameInput.hidden = true;
        }
        syncPresetChipsUi();
        return;
      }

      if (presetsWrap) presetsWrap.classList.remove('is-goal');
      const presets = ALLOC_NAME_PRESETS[type];
      if (presets && presets.length) {
        renderPresetChipsForType(type);
        if (presetsWrap) presetsWrap.hidden = false;
        nameInput.classList.add('preset-custom-input');
        const trimmed = nameInput.value.trim();
        const matched = presets.find((p) => p.toLowerCase() === trimmed.toLowerCase())
          || (type === 'emergency' && isEmergencyIdrName(trimmed) ? 'Rupiah (IDR)' : null);
        const isOtherCatPreset = isKnownPresetName(trimmed);
        if (matched) {
          selectedPreset = matched;
          nameInput.value = matched;
          nameInput.hidden = true;
        } else if (trimmed && !isOtherCatPreset && (isInitial || selectedPreset === '__other__')) {
          selectedPreset = '__other__';
          nameInput.hidden = false;
        } else {
          if (!isInitial && isOtherCatPreset) nameInput.value = '';
          selectedPreset = null;
          nameInput.hidden = true;
        }
        syncPresetChipsUi();
      } else {
        if (presetsWrap) presetsWrap.hidden = true;
        nameInput.classList.remove('preset-custom-input');
        if (!isInitial && (selectedPreset && selectedPreset !== '__other__' || selectedGoalId)) {
          nameInput.value = '';
        }
        selectedPreset = null;
        selectedGoalId = null;
        nameInput.hidden = false;
      }
    };

    if (isAlloc) {
      syncAllocCategoryUi(initialType, { isInitial: true });
    }

    const updatePreview = () => {
      const val = parseAmountExpression(amountInput.value);
      if (isNaN(val)) {
        previewEl.textContent = 'Format angka tidak valid';
        previewEl.style.color = 'var(--danger)';
      } else if (val < 0) {
        previewEl.textContent = 'Nominal tidak boleh negatif';
        previewEl.style.color = 'var(--danger)';
      } else if (isMonthlyAlloc && val > maxAllocForItem) {
        previewEl.textContent = `${formatRp(val)} (Melebihi limit ${formatRp(maxAllocForItem)})`;
        previewEl.style.color = 'var(--danger)';
      } else {
        previewEl.textContent = formatRp(val);
        previewEl.style.color = 'var(--blue-primary)';
      }
    };
    amountInput.addEventListener('input', updatePreview);
    bindMathOpButtons(amountInput, updatePreview);

    document.querySelectorAll('[data-quick-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cur = parseAmountExpression(amountInput.value);
        const base = isNaN(cur) ? 0 : cur;
        amountInput.value = String(base + Number(btn.dataset.quickAdd));
        updatePreview();
      });
    });

    document.querySelectorAll('[data-quick-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        amountInput.value = btn.dataset.quickSet;
        updatePreview();
      });
    });

    document.querySelectorAll('[data-type-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextType = btn.dataset.typeVal;
        document.querySelectorAll('[data-type-val]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (typeInput) typeInput.value = nextType;
        syncAllocCategoryUi(nextType);
      });
    });

    const delBtn = document.getElementById('btn-delete-item');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        const listRef = isInitialAsset ? state.initialAssets.assets : month[section];
        const origIdx = listRef.findIndex((i) => i.id === itemId);
        const targetItem = origIdx !== -1 ? listRef[origIdx] : null;
        if (!targetItem) return;

        const itemLabel = targetItem.name ? targetItem.name : (isInitialAsset ? 'Aset awal' : 'Pos');
        const itemSnapshot = JSON.parse(JSON.stringify(targetItem));
        const typeLabelMap = {
          investment: 'Investasi',
          emergency: 'Dana Darurat',
          expense: 'Pengeluaran',
          goal: 'Target'
        };
        const trashRec = isInitialAsset
          ? addToTrash({
              kind: 'initial_asset',
              badge: 'Aset Awal',
              title: itemLabel,
              subtitle: `Aset Awal (${typeLabelMap[itemSnapshot.type] || 'Investasi'})${itemSnapshot.note ? ' • ' + itemSnapshot.note : ''}`,
              amountIdr: Number(itemSnapshot.amount) || 0,
              payload: { item: itemSnapshot, originalIndex: origIdx }
            })
          : addToTrash({
              kind: section === 'income' ? 'cashflow_income' : 'cashflow_allocation',
              badge: 'Cashflow',
              title: itemLabel,
              subtitle: `${section === 'income' ? 'Income' : ('Alokasi ' + (typeLabelMap[itemSnapshot.type] || ''))} • ${month.label}${itemSnapshot.note ? ' • ' + itemSnapshot.note : ''}`,
              amountIdr: Number(itemSnapshot.amount) || 0,
              payload: {
                monthId: month.id,
                monthLabel: month.label,
                monthYear: month.year,
                monthNum: month.month,
                section,
                item: itemSnapshot,
                originalIndex: origIdx
              }
            });

        pushUndoSnapshot(`Hapus ${itemLabel}`);
        if (isInitialAsset) {
          state.initialAssets.assets = state.initialAssets.assets.filter((i) => i.id !== itemId);
        } else {
          month[section] = month[section].filter((i) => i.id !== itemId);
        }
        saveState();
        closeModal();
        renderAll();
        showToast(`${itemLabel} dipindahkan ke Sampah`, {
          actionLabel: 'Urungkan',
          onAction: () => {
            if (trashRec) restoreTrashItem(trashRec.trashId);
            else performUndo();
          },
          duration: 3500
        });
      });
    }

    document.getElementById('item-editor-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const currentType = isAlloc && typeInput ? typeInput.value : null;
      const safeType = isInitialAsset
        ? (currentType === 'emergency' ? 'emergency' : 'investment')
        : currentType;
      const hasPresets = Boolean(isAlloc && safeType && ALLOC_NAME_PRESETS[safeType]);
      const activeGoals = getActiveGoals();
      const pickedGoal = safeType === 'goal'
        ? (activeGoals.find((g) => g.id === selectedGoalId) || null)
        : null;
      const name = safeType === 'goal'
        ? (pickedGoal ? pickedGoal.name : nameInput.value.trim())
        : ((hasPresets && selectedPreset && selectedPreset !== '__other__')
          ? selectedPreset
          : nameInput.value.trim());
      const amount = parseAmountExpression(amountInput.value);
      const note = document.getElementById('f-note').value.trim();
      if (!name) {
        const emptyMsg = safeType === 'goal'
          ? 'Pilih target aktif terlebih dahulu (atau buat target baru)'
          : (safeType === 'investment'
            ? 'Pilih atau isi nama pos investasi terlebih dahulu'
            : (safeType === 'emergency'
              ? 'Pilih atau isi nama pos dana darurat terlebih dahulu'
              : 'Nama pos wajib diisi'));
        showToast(emptyMsg, { force: true });
        if (!nameInput.hidden) nameInput.focus();
        return;
      }
      if (isNaN(amount) || amount < 0) {
        showToast(amount < 0 ? 'Nominal tidak boleh negatif' : 'Periksa kembali format nominal', { force: true });
        amountInput.focus();
        return;
      }
      if (isMonthlyAlloc) {
        if (totalAvailableFunds <= 0 && amount > 0) {
          showToast('Isi Income bulan ini atau Saldo Kas terlebih dahulu sebelum mengisi Alokasi Dana', { force: true });
          return;
        }
        if (amount > maxAllocForItem) {
          showToast(`Nominal melebihi Dana Tersedia (maks. ${formatRp(maxAllocForItem)})`, { force: true });
          amountInput.focus();
          return;
        }
      }

      pushUndoSnapshot(existing ? `Ubah ${existing.name || name}` : `Tambah ${name}`);
      if (existing) {
        existing.name = name;
        existing.amount = amount;
        existing.note = note;
        if (isAlloc) {
          existing.type = safeType;
          if (safeType === 'goal') {
            if (pickedGoal) existing.goalId = pickedGoal.id;
          } else {
            delete existing.goalId;
          }
        }
        showToast(isInitialAsset ? 'Aset awal diperbarui' : 'Pos diperbarui');
      } else {
        const newItem = { id: uid(), name, amount, note };
        if (isAlloc) {
          newItem.type = safeType;
          if (safeType === 'goal' && pickedGoal) {
            newItem.goalId = pickedGoal.id;
          }
        }
        targetList.push(newItem);
        showToast(isInitialAsset ? 'Aset awal ditambahkan' : 'Pos baru ditambahkan');
      }
      saveState();
      closeModal();
      renderAll();
    });

    if (!nameInput.hidden) {
      setTimeout(() => nameInput.focus(), 60);
    }
  }

  const WHEEL_ITEM_H = 42;

  function resolveMonthYear(m) {
    const now = new Date();
    let monthNum = Number(m && m.month);
    let yearNum = Number(m && m.year);
    if ((!monthNum || monthNum < 1 || monthNum > 12 || !yearNum) && m && m.label) {
      const upper = String(m.label).toUpperCase();
      const foundM = MONTH_NAMES.findIndex((mn) => upper.includes(mn));
      if (foundM >= 0 && (!monthNum || monthNum < 1 || monthNum > 12)) monthNum = foundM + 1;
      const yMatch = upper.match(/\b(20\d{2})\b/);
      if (yMatch && !yearNum) yearNum = Number(yMatch[1]);
    }
    if (!monthNum || monthNum < 1 || monthNum > 12) monthNum = now.getMonth() + 1;
    if (!yearNum || yearNum < 2000 || yearNum > 2100) yearNum = now.getFullYear();
    return { month: monthNum, year: yearNum };
  }

  function sortMonthsChronologically() {
    state.months.sort((a, b) => {
      const ra = resolveMonthYear(a);
      const rb = resolveMonthYear(b);
      return (ra.year - rb.year) || (ra.month - rb.month);
    });
  }

  function isMonthYearTaken(monthNum, yearNum, excludeId = null) {
    const targetLabel = `${MONTH_NAMES[monthNum - 1]} ${yearNum}`;
    return state.months.some((m) => {
      if (excludeId && m.id === excludeId) return false;
      return String(m.label || '').trim().toUpperCase() === targetLabel;
    });
  }

  function findNextAvailableMonthYear(startMonth, startYear, excludeId = null) {
    let m = startMonth;
    let y = startYear;
    for (let i = 0; i < 240; i++) {
      if (!isMonthYearTaken(m, y, excludeId)) return { month: m, year: y };
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
    return { month: startMonth, year: startYear };
  }

  function getCalendarYearsList(focusYear) {
    const nowY = new Date().getFullYear();
    let minY = Math.min(2020, nowY - 5, focusYear - 2);
    let maxY = Math.max(2045, nowY + 15, focusYear + 5);
    state.months.forEach((m) => {
      const ry = resolveMonthYear(m).year;
      if (ry < minY) minY = ry;
      if (ry > maxY) maxY = ry;
    });
    const list = [];
    for (let y = minY; y <= maxY; y++) list.push(y);
    return list;
  }

  function renderMonthYearWheelHtml(years) {
    return `
      <div class="wheel-field">
        <div class="wheel-field-top">
          <span class="wheel-field-label">Pilih Bulan &amp; Tahun</span>
          <span id="wheel-selected-badge" class="wheel-selected-badge tabular"></span>
        </div>
        <div class="wheel-picker-box">
          <div class="wheel-col-headers">
            <span>BULAN</span>
            <span>TAHUN</span>
          </div>
          <div class="wheel-drum">
            <div class="wheel-highlight" aria-hidden="true"></div>
            <div class="wheel-mask top" aria-hidden="true"></div>
            <div class="wheel-mask bottom" aria-hidden="true"></div>

            <div id="wheel-col-month" class="wheel-col" role="listbox" tabindex="0" aria-label="Gulir pilihan bulan">
              <div class="wheel-spacer"></div>
              ${MONTH_NAMES.map((mn, idx) => `
                <div class="wheel-item" role="option" data-idx="${idx}" data-val="${idx + 1}">${mn}</div>
              `).join('')}
              <div class="wheel-spacer"></div>
            </div>

            <div class="wheel-divider" aria-hidden="true"></div>

            <div id="wheel-col-year" class="wheel-col wheel-col-year" role="listbox" tabindex="0" aria-label="Gulir pilihan tahun">
              <div class="wheel-spacer"></div>
              ${years.map((yr, idx) => `
                <div class="wheel-item tabular" role="option" data-idx="${idx}" data-val="${yr}">${yr}</div>
              `).join('')}
              <div class="wheel-spacer"></div>
            </div>
          </div>
        </div>
        <div class="wheel-footer-meta">
          <span class="wheel-hint">Gulir ke atas/bawah atau ketuk untuk memilih</span>
          <span id="wheel-dup-warn" class="wheel-dup-warn" hidden>Sudah tercatat</span>
        </div>
      </div>
    `;
  }

  function setupMonthYearWheel({ years, initialMonth, initialYear, excludeMonthId = null }) {
    const monthCol = document.getElementById('wheel-col-month');
    const yearCol = document.getElementById('wheel-col-year');
    const badgeEl = document.getElementById('wheel-selected-badge');
    const warnEl = document.getElementById('wheel-dup-warn');

    const monthItems = Array.from(monthCol.querySelectorAll('.wheel-item'));
    const yearItems = Array.from(yearCol.querySelectorAll('.wheel-item'));

    let curMonthIdx = Math.max(0, Math.min(11, (Number(initialMonth) || 1) - 1));
    let curYearIdx = Math.max(0, years.indexOf(Number(initialYear)));
    if (curYearIdx < 0) curYearIdx = 0;

    function clampIdx(v, max) {
      return Math.max(0, Math.min(max, v));
    }

    function applyVisualClasses(items, activeIdx) {
      items.forEach((el, i) => {
        const diff = Math.abs(i - activeIdx);
        el.classList.toggle('is-selected', diff === 0);
        el.classList.toggle('is-near', diff === 1);
        el.setAttribute('aria-selected', diff === 0 ? 'true' : 'false');
      });
    }

    function updateReadout() {
      const mNum = curMonthIdx + 1;
      const yNum = years[curYearIdx];
      const label = `${MONTH_NAMES[curMonthIdx]} ${yNum}`;
      if (badgeEl) badgeEl.textContent = label;
      const taken = isMonthYearTaken(mNum, yNum, excludeMonthId);
      if (warnEl) warnEl.hidden = !taken;
      if (badgeEl) badgeEl.classList.toggle('is-taken', taken);
    }

    function bindColumn(col, items, getIdx, setIdx) {
      const maxIdx = items.length - 1;
      let targetIdx = getIdx();
      let wheelAnimTimer = null;
      let lastWheelAt = 0;

      col.addEventListener('scroll', () => {
        const idx = clampIdx(Math.round(col.scrollTop / WHEEL_ITEM_H), maxIdx);
        if (idx !== getIdx()) {
          setIdx(idx);
          applyVisualClasses(items, idx);
          updateReadout();
        }
        if (!wheelAnimTimer) targetIdx = idx;
      }, { passive: true });

      // Click any row above/below center to snap it into selection
      let pointerDragged = false;
      col.addEventListener('click', (e) => {
        if (pointerDragged) {
          pointerDragged = false;
          return;
        }
        const item = e.target.closest('.wheel-item');
        if (!item) return;
        const idx = clampIdx(Number(item.dataset.idx), maxIdx);
        targetIdx = idx;
        col.scrollTo({ top: idx * WHEEL_ITEM_H, behavior: 'smooth' });
      });

      // Mouse drag support on desktop/laptop
      col.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        pointerDragged = false;
        const startY = e.clientY;
        const startScroll = col.scrollTop;
        col.classList.add('is-dragging');
        e.preventDefault();

        const onMove = (ev) => {
          const dy = ev.clientY - startY;
          if (Math.abs(dy) > 4) pointerDragged = true;
          col.scrollTop = startScroll - dy;
        };
        const onUp = () => {
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
          col.classList.remove('is-dragging');
          const idx = clampIdx(Math.round(col.scrollTop / WHEEL_ITEM_H), maxIdx);
          targetIdx = idx;
          col.scrollTo({ top: idx * WHEEL_ITEM_H, behavior: 'smooth' });
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      });

      // Discrete notched mouse-wheel steps cleanly 1 item per notch; trackpad glides natively
      col.addEventListener('wheel', (e) => {
        const now = Date.now();
        const isNotchedMouse = e.deltaMode === 1 || (Math.abs(e.deltaY) >= 80 && (now - lastWheelAt > 45));
        lastWheelAt = now;
        if (!isNotchedMouse) return;
        e.preventDefault();
        const dir = e.deltaY > 0 ? 1 : -1;
        const base = wheelAnimTimer ? targetIdx : getIdx();
        targetIdx = clampIdx(base + dir, maxIdx);
        clearTimeout(wheelAnimTimer);
        wheelAnimTimer = setTimeout(() => { wheelAnimTimer = null; }, 260);
        col.scrollTo({ top: targetIdx * WHEEL_ITEM_H, behavior: 'smooth' });
      }, { passive: false });

      // Keyboard Up/Down accessibility
      col.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        e.preventDefault();
        const dir = e.key === 'ArrowDown' ? 1 : -1;
        targetIdx = clampIdx(getIdx() + dir, maxIdx);
        col.scrollTo({ top: targetIdx * WHEEL_ITEM_H, behavior: 'smooth' });
      });
    }

    bindColumn(monthCol, monthItems, () => curMonthIdx, (v) => { curMonthIdx = v; });
    bindColumn(yearCol, yearItems, () => curYearIdx, (v) => { curYearIdx = v; });

    function jumpInstant() {
      monthCol.scrollTop = curMonthIdx * WHEEL_ITEM_H;
      yearCol.scrollTop = curYearIdx * WHEEL_ITEM_H;
      applyVisualClasses(monthItems, curMonthIdx);
      applyVisualClasses(yearItems, curYearIdx);
      updateReadout();
    }

    jumpInstant();
    requestAnimationFrame(jumpInstant);

    return {
      getSelection() {
        const mNum = curMonthIdx + 1;
        const yNum = years[curYearIdx];
        return {
          month: mNum,
          year: yNum,
          label: `${MONTH_NAMES[curMonthIdx]} ${yNum}`
        };
      }
    };
  }

  function resolveOrCreateMonthForDate(dateStr) {
    const now = new Date();
    const parts = typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
      ? dateStr.split('-')
      : null;
    const year = parts ? (parseInt(parts[0], 10) || now.getFullYear()) : now.getFullYear();
    const monthNum = parts ? (parseInt(parts[1], 10) || (now.getMonth() + 1)) : (now.getMonth() + 1);

    let targetMonth = state.months.find((m) => {
      const r = resolveMonthYear(m);
      return r.year === year && r.month === monthNum;
    });

    if (!targetMonth) {
      const label = `${MONTH_NAMES[Math.max(0, Math.min(11, monthNum - 1))]} ${year}`;
      targetMonth = {
        id: uid(),
        label,
        year,
        month: monthNum,
        income: createDefaultIncomeItems(false),
        allocations: createDefaultAllocationItems(false),
        dailyExpenses: []
      };
      state.months.push(targetMonth);
      sortMonthsChronologically();
    }

    if (!Array.isArray(targetMonth.dailyExpenses)) targetMonth.dailyExpenses = [];
    return targetMonth;
  }

  function openQuickDailyExpenseFromHome() {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    const todayIso = toIsoDateString(curYear, curMonth, now.getDate());
    const exactMonth = state.months.find((m) => {
      const r = resolveMonthYear(m);
      return r.year === curYear && r.month === curMonth;
    });
    openDailyExpenseEditor(exactMonth ? exactMonth.id : null, null, {
      initialDate: todayIso,
      resolveMonthByDate: true
    });
  }

  function openDailyExpenseEditor(monthId, dailyId = null, opts = {}) {
    const resolveMonthByDate = Boolean(opts && opts.resolveMonthByDate);
    const month = monthId ? state.months.find((m) => m.id === monthId) : null;
    if (!month && !resolveMonthByDate) return;
    if (month && !Array.isArray(month.dailyExpenses)) month.dailyExpenses = [];
    const existing = (month && dailyId) ? month.dailyExpenses.find((d) => d.id === dailyId) : null;

    const now = new Date();
    const todayIso = toIsoDateString(now.getFullYear(), now.getMonth() + 1, now.getDate());
    const initialDate = existing
      ? existing.date
      : ((opts && opts.initialDate) || (month ? getDefaultDailyDate(month) : todayIso));
    const initialCategory = existing ? (existing.category || 'Makanan') : 'Makanan';
    const initialAmount = existing ? String(existing.amount) : '';
    const initialNote = existing ? (existing.note || '') : '';
    const summary = computePortfolioSummary();
    const realSisaKas = Number.isFinite(Number(summary.totalCashWithInitial))
      ? Math.round(Number(summary.totalCashWithInitial))
      : 0;
    const availableBeforeThis = realSisaKas + (existing ? (Number(existing.amount) || 0) : 0);

    openModal(`
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h3 class="sheet-title">${existing ? 'Edit Pengeluaran Harian' : 'Tambah Pengeluaran Harian'}</h3>
        <button class="icon-btn" data-action="close-modal" aria-label="Tutup">&times;</button>
      </div>
      <form id="daily-editor-form" class="form-stack" autocomplete="off">
        <div class="field">
          <label for="d-date">Tanggal</label>
          <input id="d-date" class="input-control tabular" type="date" required value="${escapeHtml(initialDate)}" />
        </div>

        <div class="field">
          <label for="d-category">Kategori</label>
          <div class="cat-chips-grid" id="d-cat-chips" style="margin-bottom:8px;">
            ${DAILY_CATEGORIES.map((cat) => `
              <button type="button" class="cat-chip ${cat.toLowerCase() === initialCategory.toLowerCase() ? 'active' : ''}" data-cat-pick="${escapeHtml(cat)}">${escapeHtml(cat)}</button>
            `).join('')}
          </div>
          <input id="d-category" class="input-control" type="text" required autocomplete="off"
            placeholder="Pilih di atas atau ketik kategori sendiri"
            value="${escapeHtml(initialCategory)}" />
        </div>

        <div class="field">
          <label for="d-amount">Nominal (Rp) — otomatis memotong Sisa Kas</label>
          <div class="amount-input-row">
            <input id="d-amount" class="input-control tabular" type="text" inputmode="numeric" required
              autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
              placeholder="Contoh: 25000 atau 15000+10000"
              value="${escapeHtml(initialAmount)}" />
            <div class="math-op-group">
              <button type="button" class="math-op-btn is-plus" data-math-op="+" aria-label="Tambah (+)">+</button>
              <button type="button" class="math-op-btn is-minus" data-math-op="-" aria-label="Kurang (-)">&minus;</button>
            </div>
          </div>
          <div class="math-preview">
            <span>Sisa Kas setelah ini:</span>
            <strong id="d-sisa-preview" class="tabular">${escapeHtml(formatRp(availableBeforeThis - (existing ? (Number(existing.amount) || 0) : 0)))}</strong>
          </div>
          <div class="quick-chips">
            <button type="button" class="quick-chip" data-d-add="5000">+5rb</button>
            <button type="button" class="quick-chip" data-d-add="10000">+10rb</button>
            <button type="button" class="quick-chip" data-d-add="15000">+15rb</button>
            <button type="button" class="quick-chip" data-d-add="20000">+20rb</button>
            <button type="button" class="quick-chip" data-d-add="50000">+50rb</button>
            <button type="button" class="quick-chip" data-d-add="100000">+100rb</button>
          </div>
        </div>

        <div class="field">
          <label for="d-note">Catatan (opsional)</label>
          <input id="d-note" class="input-control" type="text"
            placeholder="Misal: Makan siang, Pertamax, Kopi"
            value="${escapeHtml(initialNote)}" />
        </div>

        <div class="sheet-footer">
          ${existing ? `<button type="button" class="btn-danger-soft" id="btn-delete-daily">Hapus</button>` : ''}
          <button type="submit" class="btn-primary">${existing ? 'Simpan Perubahan' : 'Simpan Pengeluaran'}</button>
        </div>
      </form>
    `);

    const catInput = document.getElementById('d-category');
    const amountInput = document.getElementById('d-amount');
    const sisaPreview = document.getElementById('d-sisa-preview');

    const syncCatChips = () => {
      const cur = catInput.value.trim().toLowerCase();
      document.querySelectorAll('[data-cat-pick]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.catPick.toLowerCase() === cur);
      });
    };

    document.querySelectorAll('[data-cat-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        catInput.value = btn.dataset.catPick;
        syncCatChips();
      });
    });
    catInput.addEventListener('input', syncCatChips);

    const updateSisaPreview = () => {
      const val = parseAmountExpression(amountInput.value);
      if (isNaN(val) || val < 0) {
        sisaPreview.textContent = 'Format angka tidak valid';
        sisaPreview.style.color = 'var(--danger)';
        return;
      }
      const nextSisa = availableBeforeThis - val;
      sisaPreview.textContent = formatRp(nextSisa);
      sisaPreview.style.color = nextSisa < 0 ? 'var(--danger)' : (nextSisa > 0 ? 'var(--success)' : 'var(--blue-primary)');
    };
    amountInput.addEventListener('input', updateSisaPreview);
    bindMathOpButtons(amountInput, updateSisaPreview);
    updateSisaPreview();

    document.querySelectorAll('[data-d-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cur = parseAmountExpression(amountInput.value);
        const base = isNaN(cur) || cur < 0 ? 0 : cur;
        amountInput.value = String(base + Number(btn.dataset.dAdd));
        updateSisaPreview();
      });
    });

    const delBtn = document.getElementById('btn-delete-daily');
    if (delBtn && month) {
      delBtn.addEventListener('click', () => {
        const origIdx = month.dailyExpenses.findIndex((d) => d.id === dailyId);
        const targetDaily = origIdx !== -1 ? month.dailyExpenses[origIdx] : null;
        if (!targetDaily) return;

        const dailyLabel = targetDaily.category ? targetDaily.category : 'Pengeluaran harian';
        const dailySnapshot = JSON.parse(JSON.stringify(targetDaily));
        const trashRec = addToTrash({
          kind: 'cashflow_daily',
          badge: 'Cashflow',
          title: dailyLabel,
          subtitle: `Pengeluaran Harian • ${dailySnapshot.date || month.label}${dailySnapshot.note ? ' • ' + dailySnapshot.note : ''}`,
          amountIdr: Number(dailySnapshot.amount) || 0,
          payload: {
            monthId: month.id,
            monthLabel: month.label,
            monthYear: month.year,
            monthNum: month.month,
            item: dailySnapshot,
            originalIndex: origIdx
          }
        });

        pushUndoSnapshot(`Hapus ${dailyLabel}`);
        month.dailyExpenses = month.dailyExpenses.filter((d) => d.id !== dailyId);
        saveState();
        closeModal();
        renderAll();
        showToast(`${dailyLabel} dipindahkan ke Sampah`, {
          actionLabel: 'Urungkan',
          onAction: () => {
            if (trashRec) restoreTrashItem(trashRec.trashId);
            else performUndo();
          },
          duration: 3500
        });
      });
    }

    document.getElementById('daily-editor-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const date = document.getElementById('d-date').value;
      const category = catInput.value.trim() || 'Lainnya';
      const amount = parseAmountExpression(amountInput.value);
      const note = document.getElementById('d-note').value.trim();

      if (!date) return showToast('Pilih tanggal terlebih dahulu', { force: true });
      if (isNaN(amount) || amount <= 0) return showToast('Masukkan nominal lebih dari Rp 0', { force: true });

      pushUndoSnapshot(existing ? `Ubah ${existing.category || category}` : `Catat ${category}`);
      if (existing) {
        existing.date = date;
        existing.category = category;
        existing.amount = amount;
        existing.note = note;
        // If date was changed to a different calendar month, move expense to that month
        if (month && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
          const [dY, dM] = date.split('-').map((p) => parseInt(p, 10));
          const curRM = resolveMonthYear(month);
          if (dY && dM && (dY !== curRM.year || dM !== curRM.month)) {
            month.dailyExpenses = month.dailyExpenses.filter((d) => d.id !== existing.id);
            const nextMonth = resolveOrCreateMonthForDate(date);
            if (nextMonth) {
              if (!Array.isArray(nextMonth.dailyExpenses)) nextMonth.dailyExpenses = [];
              nextMonth.dailyExpenses.push(existing);
            }
          }
        }
        showToast('Pengeluaran harian diperbarui');
      } else {
        const targetMonth = resolveMonthByDate
          ? resolveOrCreateMonthForDate(date)
          : month;
        if (!targetMonth) return;
        if (!Array.isArray(targetMonth.dailyExpenses)) targetMonth.dailyExpenses = [];
        targetMonth.dailyExpenses.push({
          id: uid(),
          date,
          category,
          amount,
          note
        });
        showToast(`-${formatRp(amount)} dicatat (potong Sisa Kas)`);
      }

      saveState();
      closeModal();
      renderAll();
    });

    if (!existing) {
      setTimeout(() => amountInput.focus(), 60);
    }
  }

  function cloneAllocationsForDuplicatedMonth(allocations) {
    const activeGoals = (Array.isArray(state.financialGoals) ? state.financialGoals : []).filter((g) => g && g.status === 'active');
    const activeGoalIds = new Set(activeGoals.map((g) => g.id));
    const activeGoalNames = new Set(activeGoals.map((g) => String(g.name || '').trim().toLowerCase()));
    return (Array.isArray(allocations) ? allocations : [])
      .filter((a) => {
        if (!a || !isGoalType(a.type)) return true;
        if (a.goalId) return activeGoalIds.has(a.goalId);
        return activeGoalNames.has(String(a.name || '').trim().toLowerCase());
      })
      .map((a) => ({ ...a, id: uid() }));
  }

  function openManageMonthModal(monthId) {
    const month = state.months.find((m) => m.id === monthId);
    if (!month) return;

    const current = resolveMonthYear(month);
    const years = getCalendarYearsList(current.year);

    openModal(`
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h3 class="sheet-title">Kelola Bulan</h3>
        <button class="icon-btn" data-action="close-modal" aria-label="Tutup">&times;</button>
      </div>
      <form id="rename-month-form" class="form-stack">
        ${renderMonthYearWheelHtml(years)}
        <div class="sheet-footer">
          <button type="button" class="btn-secondary" id="btn-dup-month">Duplikasi</button>
          <button type="submit" class="btn-primary">Simpan Bulan</button>
        </div>
      </form>
    `);

    const wheel = setupMonthYearWheel({
      years,
      initialMonth: current.month,
      initialYear: current.year,
      excludeMonthId: month.id
    });

    document.getElementById('rename-month-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const { month: mNum, year: yNum, label } = wheel.getSelection();
      if (isMonthYearTaken(mNum, yNum, month.id)) {
        showToast(`${label} sudah tercatat`, { force: true });
        return;
      }
      pushUndoSnapshot(`Ubah bulan ${month.label}`);
      month.month = mNum;
      month.year = yNum;
      month.label = label;
      sortMonthsChronologically();
      saveState();
      closeModal();
      renderAll();
      scrollCashflowToMonth(month.id);
      showToast(`Diubah menjadi ${label}`);
    });

    document.getElementById('btn-dup-month').addEventListener('click', () => {
      const startM = current.month === 12 ? 1 : current.month + 1;
      const startY = current.month === 12 ? current.year + 1 : current.year;
      const nextSlot = findNextAvailableMonthYear(startM, startY);
      const dupLabel = `${MONTH_NAMES[nextSlot.month - 1]} ${nextSlot.year}`;
      pushUndoSnapshot(`Duplikasi ${dupLabel}`);
      const copy = {
        id: `${nextSlot.year}-${String(nextSlot.month).padStart(2, '0')}_${Date.now().toString(36).slice(-3)}`,
        label: dupLabel,
        year: nextSlot.year,
        month: nextSlot.month,
        income: month.income.map((i) => ({ ...i, id: uid() })),
        allocations: cloneAllocationsForDuplicatedMonth(month.allocations),
        dailyExpenses: []
      };
      state.months.push(copy);
      sortMonthsChronologically();
      state.selectedMonthId = copy.id;
      saveState();
      closeModal();
      renderAll();
      scrollCashflowToMonth(copy.id);
      showToast(`Diduplikasi ke ${dupLabel}`);
    });
  }

  // ==========================================================================
  // Import / Export Handlers
  // ==========================================================================

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function getExportDateStamp() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function exportJSON() {
    const payload = {
      app: 'GrowFlow PWA',
      exportedAt: new Date().toISOString(),
      initialAssets: state.initialAssets,
      months: state.months,
      financialGoals: state.financialGoals || [],
      equitySnapshots: state.equitySnapshots || {},
      portfolioEquitySnapshots: state.portfolioEquitySnapshots || {}
    };
    downloadFile(`growflow-backup-${getExportDateStamp()}.json`, JSON.stringify(payload, null, 2), 'application/json');
    showToast('Backup JSON diunduh');
  }

  function exportCSV() {
    const rows = [['Bulan', 'Bagian', 'Pos / Tanggal', 'Kategori', 'Nominal', 'Catatan']];
    const initAssets = Array.isArray(state.initialAssets && state.initialAssets.assets)
      ? state.initialAssets.assets
      : [];
    const initCash = Number(state.initialAssets && state.initialAssets.cash) || 0;
    initAssets.forEach((a) => rows.push(['Aset Awal', 'Aset Saat Ini', a.name, a.type, a.amount, a.note || '']));
    if (initCash !== 0) {
      rows.push(['Aset Awal', 'Cash', 'Cash Awal', 'cash', initCash, '']);
    }
    state.months.forEach((m) => {
      m.income.forEach((i) => rows.push([m.label, 'Income', i.name, 'income', i.amount, i.note || '']));
      m.allocations.forEach((a) => rows.push([m.label, 'Alokasi Dana', a.name, a.type, a.amount, a.note || '']));
      (Array.isArray(m.dailyExpenses) ? m.dailyExpenses : []).forEach((d) => {
        rows.push([m.label, 'Pengeluaran Harian', d.date, d.category, d.amount, d.note || '']);
      });
    });
    const csvCell = (val) => {
      if (typeof val === 'number') return `"${String(val)}"`;
      let str = String(val == null ? '' : val);
      if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`;
      }
      return `"${str.replace(/"/g, '""')}"`;
    };
    const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
    downloadFile(`growflow-export-${getExportDateStamp()}.csv`, '\uFEFF' + csv, 'text/csv;charset=utf-8');
    showToast('File CSV diunduh');
  }

  function normalizeImportedMonth(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const now = new Date();
    const year = Math.min(2100, Math.max(2000, parseInt(raw.year, 10) || now.getFullYear()));
    const month = Math.min(12, Math.max(1, parseInt(raw.month, 10) || (now.getMonth() + 1)));
    const label = String(raw.label || `${MONTH_NAMES[month - 1]} ${year}`).trim().slice(0, 60);
    const id = String(raw.id || raw.client_id || uid()).trim().slice(0, 80) || uid();

    const income = (Array.isArray(raw.income) ? raw.income : [])
      .filter((it) => it && typeof it === 'object')
      .map((it) => ({
        id: String(it.id || uid()),
        name: String(it.name || 'Pemasukan').trim().slice(0, 80) || 'Pemasukan',
        amount: Math.max(0, Math.round(Number(it.amount) || 0)),
        note: String(it.note || '').trim().slice(0, 200),
        ...(it.date ? { date: String(it.date).slice(0, 10) } : {}),
        ...(Array.isArray(it.entries) ? { entries: it.entries } : {})
      }));

    const allocations = (Array.isArray(raw.allocations) ? raw.allocations : [])
      .filter((it) => it && typeof it === 'object')
      .map((it) => ({
        id: String(it.id || uid()),
        name: String(it.name || 'Alokasi').trim().slice(0, 80) || 'Alokasi',
        amount: Math.max(0, Math.round(Number(it.amount) || 0)),
        type: ['expense', 'emergency', 'investment', 'goal'].includes(String(it.type || ''))
          ? String(it.type)
          : 'expense',
        note: String(it.note || '').trim().slice(0, 200),
        ...(it.goalId ? { goalId: String(it.goalId) } : {})
      }));

    const dailyExpenses = (Array.isArray(raw.dailyExpenses) ? raw.dailyExpenses : [])
      .filter((d) => d && typeof d === 'object')
      .map((d) => ({
        id: String(d.id || uid()),
        date: /^\d{4}-\d{2}-\d{2}/.test(String(d.date || '')) ? String(d.date).slice(0, 10) : '',
        category: String(d.category || 'Lainnya').trim().slice(0, 60) || 'Lainnya',
        amount: Math.max(0, Math.round(Number(d.amount) || 0)),
        note: String(d.note || '').trim().slice(0, 200)
      }));

    return { id, label, year, month, income, allocations, dailyExpenses };
  }

  function handleImportFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.months) || !parsed.months.length) {
          throw new Error('Struktur JSON tidak sesuai');
        }
        const normalizedMonths = parsed.months
          .map(normalizeImportedMonth)
          .filter(Boolean);
        if (!normalizedMonths.length) {
          throw new Error('Data bulan pada file JSON tidak valid');
        }
        pushUndoSnapshot('Import JSON');
        state.months = normalizedMonths;
        state.initialAssets = normalizeInitialAssets(parsed.initialAssets);
        state.financialGoals = normalizeFinancialGoals(parsed.financialGoals);
        if (parsed.equitySnapshots && typeof parsed.equitySnapshots === 'object') {
          state.equitySnapshots = normalizeEquitySnapshots(parsed.equitySnapshots);
          saveEquitySnapshots();
        }
        if (parsed.portfolioEquitySnapshots && typeof parsed.portfolioEquitySnapshots === 'object') {
          state.portfolioEquitySnapshots = normalizeEquitySnapshots(parsed.portfolioEquitySnapshots);
          savePortfolioEquitySnapshots();
        }
        cleanLegacySeedNotes(state.months);
        state.sim.customInitial = null;
        state.sim.customMonthly = null;
        state.sim.selectedYear = null;
        state.selectedMonthId = getDefaultCashflowTargetId();
        saveState();
        renderAll();
        showToast(`Berhasil import ${state.months.length} bulan`, {
          actionLabel: 'Urungkan',
          onAction: () => performUndo(),
          duration: 3500
        });
      } catch (err) {
        showToast('Gagal import: file JSON tidak valid');
      }
    };
    reader.readAsText(file);
  }

  // ==========================================================================
  // Event Delegation & Boot
  // ==========================================================================

  function closeOpenMonthMenus() {
    if (!state.openMonthMenuId) return;
    state.openMonthMenuId = null;
    document.querySelectorAll('.mc-dropdown.is-open').forEach((el) => el.classList.remove('is-open'));
    document.querySelectorAll('.mc-more-btn[aria-expanded="true"]').forEach((btn) => btn.setAttribute('aria-expanded', 'false'));
  }

  function setupEvents() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.openMonthMenuId) {
        closeOpenMonthMenus();
      }
    });

    document.addEventListener('click', (e) => {
      if (state.openMonthMenuId && !e.target.closest('.mc-actions')) {
        closeOpenMonthMenus();
      }

      // Tab navigation
      const tabBtn = e.target.closest('[data-tab]');
      if (tabBtn) {
        if (tabBtn.dataset.tab === 'data') {
          state.accountSubView = 'main';
        }
        navigateToTab(tabBtn.dataset.tab);
        return;
      }

      // Growth chart point selection
      const chartHit = e.target.closest('[data-chart-idx]');
      if (chartHit) {
        state.selectedChartIdx = Number(chartHit.dataset.chartIdx);
        updateGrowthChartDOM(computePortfolioSummary());
        return;
      }

      // Net Worth chart point selection (Home)
      const nwChartHit = e.target.closest('[data-networth-chart-idx]');
      if (nwChartHit) {
        state.selectedNetWorthChartIdx = Number(nwChartHit.dataset.networthChartIdx);
        updateNetWorthChartDOM(computePortfolioSummary());
        return;
      }

      // Analytics comparison chart month selection
      const analyticsHit = e.target.closest('[data-analytics-chart-idx]');
      if (analyticsHit) {
        state.selectedAnalyticsChartIdx = Number(analyticsHit.dataset.analyticsChartIdx);
        updateAnalyticsChartDOM(computePortfolioSummary());
        return;
      }

      // Analytics expense donut slice / category selection
      const expSliceEl = e.target.closest('[data-analytics-exp-slice]');
      if (expSliceEl) {
        const key = expSliceEl.dataset.analyticsExpSlice;
        state.analytics.selectedExpenseSlice = state.analytics.selectedExpenseSlice === key ? null : key;
        renderAnalytics();
        return;
      }

      // Analytics portfolio donut slice / asset selection
      const portSliceEl = e.target.closest('[data-analytics-port-slice]');
      if (portSliceEl) {
        const key = portSliceEl.dataset.analyticsPortSlice;
        state.analytics.selectedPortfolioSlice = state.analytics.selectedPortfolioSlice === key ? null : key;
        renderAnalytics();
        return;
      }

      // Compounding simulation chart year selection
      const simHit = e.target.closest('[data-sim-year]');
      if (simHit) {
        const yr = Number(simHit.dataset.simYear);
        state.sim.isInspecting = true;
        state.sim.selectedYear = (yr === state.sim.years) ? null : yr;
        updateSimChartOnlyDOM(computePortfolioSummary());
        return;
      }

      if (state.sim.isInspecting && !e.target.closest('#sim-chart-wrap')) {
        state.sim.isInspecting = false;
        state.sim.selectedYear = null;
        updateSimChartOnlyDOM(computePortfolioSummary());
      }

      // Donut slice selection
      const sliceEl = e.target.closest('[data-slice-id]');
      if (sliceEl) {
        const mId = sliceEl.dataset.monthId;
        const sId = sliceEl.dataset.sliceId;
        state.selectedSlices[mId] = state.selectedSlices[mId] === sId ? null : sId;
        renderCashflow();
        return;
      }

      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) {
        if (e.target.id === 'modal-backdrop') closeModal();
        return;
      }

      const action = actionEl.dataset.action;
      if (action === 'close-modal') {
        closeModal();
      } else if (action === 'undo-state') {
        performUndo();
      } else if (action === 'redo-state') {
        performRedo();
      } else if (action === 'go-cashflow') {
        navigateToTab('cashflow', { focusMonthId: getDefaultCashflowTargetId() });
      } else if (action === 'skip-initial-assets') {
        pushUndoSnapshot('Lewati Aset Awal');
        if (!state.initialAssets) state.initialAssets = createDefaultInitialAssets();
        state.initialAssets.skipped = true;
        const curMonth = findCurrentCalendarMonth();
        const nextId = (curMonth && curMonth.id)
          || (state.months.length ? state.months[state.months.length - 1].id : INITIAL_ASSETS_TAB_ID);
        state.selectedMonthId = nextId;
        saveState();
        renderCashflow({ focusMonthId: nextId });
        scrollAppToTop();
        showToast('Aset Awal dilewati (mulai dari Rp 0)');
      } else if (action === 'open-month') {
        navigateToTab('cashflow', { focusMonthId: actionEl.dataset.monthId });
      } else if (action === 'select-month') {
        state.selectedMonthId = actionEl.dataset.monthId;
        if (state.cashflowViewMode === 'grid' && scrollCashflowToMonth(actionEl.dataset.monthId)) return;
        state.cashflowViewMode = 'single';
        renderCashflow();
      } else if (action === 'set-cf-mode') {
        state.cashflowViewMode = actionEl.dataset.mode;
        renderCashflow();
      } else if (action === 'set-cf-panel') {
        const nextPanel = actionEl.dataset.panel === 'calendar' ? 'calendar' : 'list';
        if (state.cashflowPanel !== nextPanel) {
          if (nextPanel === 'calendar' && state.selectedMonthId && state.selectedMonthId !== INITIAL_ASSETS_TAB_ID) {
            const selMonth = state.months.find((m) => m.id === state.selectedMonthId);
            if (selMonth) {
              const resolved = resolveMonthYear(selMonth);
              if (state.analytics.calendarYear !== resolved.year || state.analytics.calendarMonth !== resolved.month) {
                state.analytics.calendarYear = resolved.year;
                state.analytics.calendarMonth = resolved.month;
                state.analytics.calendarSelectedDate = null;
              }
            }
          }
          state.cashflowPanel = nextPanel;
          renderCashflow();
        }
      } else if (action === 'add-item') {
        openItemEditor(actionEl.dataset.monthId, actionEl.dataset.section, null);
      } else if (action === 'edit-item') {
        openItemEditor(actionEl.dataset.monthId, actionEl.dataset.section, actionEl.dataset.itemId);
      } else if (action === 'add-initial-asset') {
        openItemEditor(INITIAL_ASSETS_TAB_ID, 'assets', null);
      } else if (action === 'edit-initial-asset') {
        openItemEditor(INITIAL_ASSETS_TAB_ID, 'assets', actionEl.dataset.itemId);
      } else if (action === 'quick-add-daily') {
        openQuickDailyExpenseFromHome();
      } else if (action === 'add-daily') {
        openDailyExpenseEditor(actionEl.dataset.monthId, null);
      } else if (action === 'edit-daily') {
        openDailyExpenseEditor(actionEl.dataset.monthId, actionEl.dataset.dailyId);
      } else if (action === 'toggle-daily-expand') {
        const mId = actionEl.dataset.monthId;
        state.expandedDailyMonths[mId] = !state.expandedDailyMonths[mId];
        renderCashflow();
      } else if (action === 'toggle-month-menu') {
        const mId = actionEl.dataset.monthId;
        const willOpen = state.openMonthMenuId !== mId;
        closeOpenMonthMenus();
        if (willOpen) {
          state.openMonthMenuId = mId;
          const menuEl = document.querySelector(`.mc-dropdown[data-month-menu="${CSS.escape(mId)}"]`);
          if (menuEl) menuEl.classList.add('is-open');
          actionEl.setAttribute('aria-expanded', 'true');
        }
      } else if (action === 'manage-month') {
        closeOpenMonthMenus();
        openManageMonthModal(actionEl.dataset.monthId);
      } else if (action === 'duplicate-month') {
        closeOpenMonthMenus();
        const mId = actionEl.dataset.monthId;
        const month = state.months.find((x) => x.id === mId);
        if (!month) return;
        const current = resolveMonthYear(month);
        const startM = current.month === 12 ? 1 : current.month + 1;
        const startY = current.month === 12 ? current.year + 1 : current.year;
        const nextSlot = findNextAvailableMonthYear(startM, startY);
        const dupLabel = `${MONTH_NAMES[nextSlot.month - 1]} ${nextSlot.year}`;
        pushUndoSnapshot(`Duplikasi ${dupLabel}`);
        const copy = {
          id: `${nextSlot.year}-${String(nextSlot.month).padStart(2, '0')}_${Date.now().toString(36).slice(-3)}`,
          label: dupLabel,
          year: nextSlot.year,
          month: nextSlot.month,
          income: month.income.map((i) => ({ ...i, id: uid() })),
          allocations: cloneAllocationsForDuplicatedMonth(month.allocations),
          dailyExpenses: []
        };
        state.months.push(copy);
        sortMonthsChronologically();
        state.selectedMonthId = copy.id;
        saveState();
        renderAll();
        scrollCashflowToMonth(copy.id);
      } else if (action === 'delete-month') {
        closeOpenMonthMenus();
        const mId = actionEl.dataset.monthId;
        const m = state.months.find((x) => x.id === mId);
        if (!m) return;
        const met = computeMonthMetrics(m);
        const incCount = Array.isArray(m.income) ? m.income.filter((i) => (Number(i.amount) || 0) > 0).length : 0;
        const allocCount = Array.isArray(m.allocations) ? m.allocations.filter((a) => (Number(a.amount) || 0) > 0).length : 0;
        const dailyCount = Array.isArray(m.dailyExpenses) ? m.dailyExpenses.length : 0;
        const incDisp = maskOverviewMoney(formatRp(met.totalIncome));
        const expDisp = maskOverviewMoney(formatRp(met.totalExpenses));
        const invDisp = maskOverviewMoney(formatRp(met.totalInvested));
        const netDisp = maskOverviewMoney(formatRp(met.netCash));

        openModal(`
          <div class="sheet-handle"></div>
          <div class="sheet-head">
            <h3 class="sheet-title">Hapus Bulan ${escapeHtml(m.label)}?</h3>
            <button type="button" class="icon-btn" data-action="close-modal">&times;</button>
          </div>
          <p style="margin:0 0 10px;color:var(--ink-secondary);font-size:13.5px;line-height:1.5;">
            Bulan <strong>${escapeHtml(m.label)}</strong> beserta seluruh catatannya akan dipindahkan ke <strong>Sampah (Riwayat Hapus)</strong> dan dapat dipulihkan kembali kapan saja.
          </p>
          <div class="del-month-summary">
            <div class="del-month-summary-row">
              <span>Total Income (${incCount} pos)</span>
              <strong class="tabular">${escapeHtml(incDisp)}</strong>
            </div>
            <div class="del-month-summary-row">
              <span>Pengeluaran (${dailyCount} harian)</span>
              <strong class="tabular">${escapeHtml(expDisp)}</strong>
            </div>
            <div class="del-month-summary-row">
              <span>Diinvestasikan (${allocCount} alokasi)</span>
              <strong class="tabular">${escapeHtml(invDisp)}</strong>
            </div>
            <div class="del-month-summary-row is-total">
              <span>Sisa Kas</span>
              <strong class="tabular">${escapeHtml(netDisp)}</strong>
            </div>
          </div>
          <div class="sheet-footer">
            <button type="button" class="btn-secondary" data-action="close-modal">Batal</button>
            <button type="button" class="btn-danger-solid" id="confirm-del-month" style="flex:1">Pindahkan ke Sampah</button>
          </div>
        `);
        document.getElementById('confirm-del-month').addEventListener('click', () => {
          const monthSnapshot = JSON.parse(JSON.stringify(m));
          const summarySub = `${incCount} income • ${allocCount} alokasi • ${dailyCount} harian`;
          const trashRec = addToTrash({
            kind: 'month',
            badge: 'Bulan Cashflow',
            title: m.label,
            subtitle: summarySub,
            amountIdr: Number(met.totalIncome) || 0,
            payload: { month: monthSnapshot }
          });

          pushUndoSnapshot(`Hapus ${m.label}`);
          state.months = state.months.filter((x) => x.id !== mId);
          if (state.selectedMonthId === mId) {
            state.selectedMonthId = state.months.length ? state.months[state.months.length - 1].id : INITIAL_ASSETS_TAB_ID;
          }
          saveState();
          closeModal();
          renderAll();
          showToast(`${m.label} dipindahkan ke Sampah`, {
            actionLabel: 'Urungkan',
            onAction: () => {
              if (trashRec) restoreTrashItem(trashRec.trashId);
              else performUndo();
            },
            duration: 3500
          });
        });
      } else if (action === 'open-trash-view') {
        state.accountSubView = 'trash';
        renderDataTab();
      } else if (action === 'replay-onboarding') {
        if (window.GrowFlowOnboarding && typeof window.GrowFlowOnboarding.start === 'function') {
          window.GrowFlowOnboarding.start({ isReplay: true });
        }
      } else if (action === 'close-trash-view') {
        state.accountSubView = 'main';
        renderDataTab();
      } else if (action === 'open-upgrade-pro-modal') {
        openUpgradeProModal();
      } else if (action === 'copy-admin-email') {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(MASTER_ADMIN_EMAIL)
            .then(() => showToast('Email admin disalin: ' + MASTER_ADMIN_EMAIL))
            .catch(() => showToast('Email admin: ' + MASTER_ADMIN_EMAIL));
        } else {
          showToast('Email admin: ' + MASTER_ADMIN_EMAIL);
        }
      } else if (action === 'open-master-panel') {
        if (!isMasterAccount()) return;
        state.accountSubView = 'master';
        renderDataTab();
        loadMasterPanelData();
      } else if (action === 'close-master-panel') {
        state.accountSubView = 'main';
        renderDataTab();
      } else if (action === 'refresh-master-panel') {
        if (!isMasterAccount()) return;
        loadMasterPanelData();
      } else if (action === 'set-master-filter') {
        if (!isMasterAccount()) return;
        const nextFilter = actionEl.dataset.filter || 'all';
        state.masterPanel.filter = nextFilter;
        renderMasterPanelView();
      } else if (action === 'save-master-ai-limit') {
        if (!isMasterAccount() || !supabaseClient) return;
        const inputEl = document.getElementById('master-ai-limit-input');
        const nextVal = Math.round(Number(inputEl && inputEl.value));
        if (!Number.isFinite(nextVal) || nextVal < 1 || nextVal > 500) {
          showToast('Batas kuota harian PRO harus antara 1 sampai 500');
          return;
        }
        state.masterPanel.savingLimit = true;
        renderMasterPanelView();
        supabaseClient.rpc('master_update_ai_limit', { new_limit: nextVal })
          .then(async ({ error }) => {
            state.masterPanel.savingLimit = false;
            if (error) {
              showToast(error.message || 'Gagal menyimpan batas kuota AI');
              renderMasterPanelView();
              return;
            }
            state.access.pro_daily_ai_limit = nextVal;
            if (state.masterPanel.summary) {
              state.masterPanel.summary.pro_daily_ai_limit = nextVal;
            }
            showToast(`Kuota harian AI PRO diperbarui menjadi ${nextVal}x/hari`);
            await loadMasterPanelData();
          })
          .catch((err) => {
            state.masterPanel.savingLimit = false;
            showToast((err && err.message) || 'Gagal menyimpan batas kuota AI');
            renderMasterPanelView();
          });
      } else if (action === 'open-master-edit-user') {
        if (!isMasterAccount()) return;
        const targetUid = actionEl.dataset.userId;
        if (targetUid) openMasterEditUserModal(targetUid);
      } else if (action === 'restore-trash-item') {
        const trashId = actionEl.dataset.trashId;
        if (trashId) {
          actionEl.disabled = true;
          restoreTrashItem(trashId);
        }
      } else if (action === 'perm-delete-trash-item') {
        const trashId = actionEl.dataset.trashId;
        const target = state.trash.find((t) => t.trashId === trashId);
        if (!target) return;
        const nomText = formatTrashNominal(target);
        openModal(`
          <div class="sheet-handle"></div>
          <div class="sheet-head">
            <h3 class="sheet-title">Hapus Permanen?</h3>
            <button type="button" class="icon-btn" data-action="close-modal">&times;</button>
          </div>
          <p style="margin:0;color:var(--ink-secondary);font-size:13.5px;line-height:1.5;">
            Item <strong>${escapeHtml(target.title)}</strong> (${escapeHtml(target.badge)}) senilai <strong class="tabular">${escapeHtml(nomText)}</strong> akan dihapus secara permanen dan tidak bisa dipulihkan lagi.
          </p>
          <div class="sheet-footer">
            <button type="button" class="btn-secondary" data-action="close-modal">Batal</button>
            <button type="button" class="btn-danger-solid" id="confirm-perm-del-trash" style="flex:1">Hapus Permanen</button>
          </div>
        `);
        document.getElementById('confirm-perm-del-trash').addEventListener('click', () => {
          closeModal();
          deleteTrashItemPermanently(trashId);
        });
      } else if (action === 'empty-trash') {
        if (!state.trash.length) return;
        const cnt = state.trash.length;
        openModal(`
          <div class="sheet-handle"></div>
          <div class="sheet-head">
            <h3 class="sheet-title">Kosongkan Sampah?</h3>
            <button type="button" class="icon-btn" data-action="close-modal">&times;</button>
          </div>
          <p style="margin:0;color:var(--ink-secondary);font-size:13.5px;line-height:1.5;">
            Seluruh <strong>${cnt} item</strong> di dalam Sampah akan dihapus secara permanen dan tidak bisa dipulihkan kembali.
          </p>
          <div class="sheet-footer">
            <button type="button" class="btn-secondary" data-action="close-modal">Batal</button>
            <button type="button" class="btn-danger-solid" id="confirm-empty-trash" style="flex:1">Ya, Kosongkan Sampah</button>
          </div>
        `);
        document.getElementById('confirm-empty-trash').addEventListener('click', () => {
          closeModal();
          emptyTrashBin();
        });
      } else if (action === 'export-json') {
        exportJSON();
      } else if (action === 'export-csv') {
        exportCSV();
      } else if (action === 'trigger-import') {
        const inp = document.getElementById('import-file-input');
        if (inp) inp.click();
      } else if (action === 'clear-all-data') {
        openModal(`
          <div class="sheet-handle"></div>
          <div class="sheet-head">
            <h3 class="sheet-title">Hapus Semua Data?</h3>
            <button type="button" class="icon-btn" data-action="close-modal">&times;</button>
          </div>
          <p style="margin:0;color:var(--ink-secondary);font-size:13.5px;line-height:1.5;">
            Seluruh data arus kas bulanan, aset awal, target keuangan, dan jurnal transaksi investasi akan dikosongkan ke <strong>Rp 0</strong> agar Anda bisa mulai mencatat dari awal.${state.auth.user ? ' Perubahan ini juga akan tersinkron ke akun cloud Anda.' : ''} Pastikan Anda sudah Export Backup JSON terlebih dahulu bila diperlukan.
          </p>
          <div class="sheet-footer">
            <button type="button" class="btn-secondary" data-action="close-modal">Batal</button>
            <button type="button" class="btn-danger-solid" id="confirm-clear-all" style="flex:1">Ya, Hapus Semua</button>
          </div>
        `);
        document.getElementById('confirm-clear-all').addEventListener('click', () => {
          pushUndoSnapshot('Hapus Semua Data');
          state.months = createSeedData();
          state.initialAssets = createDefaultInitialAssets();
          state.financialGoals = [];
          state.equitySnapshots = {};
          state.portfolioEquitySnapshots = {};
          try {
            localStorage.removeItem(EQUITY_SNAPSHOTS_STORAGE_KEY);
            localStorage.removeItem(PORTFOLIO_EQUITY_SNAPSHOTS_STORAGE_KEY);
          } catch (err) {}
          if (window.AssetJournalStore && typeof window.AssetJournalStore.clearAllTransactions === 'function') {
            window.AssetJournalStore.clearAllTransactions();
          }
          state.selectedMonthId = getDefaultCashflowTargetId();
          state.selectedChartIdx = state.months.length - 1;
          state.selectedNetWorthChartIdx = state.months.length - 1;
          state.sim.customInitial = null;
          state.sim.customMonthly = null;
          state.sim.selectedYear = null;
          saveState();
          closeModal();
          renderAll();
          showToast('Semua data dikosongkan (mulai dari Rp 0)', {
            actionLabel: 'Urungkan',
            onAction: () => performUndo(),
            duration: 5000
          });
        });
      } else if (action === 'reset-seed') {
        openModal(`
          <div class="sheet-handle"></div>
          <div class="sheet-head">
            <h3 class="sheet-title">Reset ke Data Contoh?</h3>
            <button type="button" class="icon-btn" data-action="close-modal">&times;</button>
          </div>
          <p style="margin:0;color:var(--ink-secondary);font-size:13.5px;line-height:1.5;">
            Seluruh data saat ini akan diganti dengan 1 bulan data contoh awal.${state.auth.user ? ' Perubahan ini juga akan tersinkron ke akun cloud Anda.' : ''} Pastikan Anda sudah Export Backup JSON terlebih dahulu bila diperlukan.
          </p>
          <div class="sheet-footer">
            <button type="button" class="btn-secondary" data-action="close-modal">Batal</button>
            <button type="button" class="btn-danger-soft" id="confirm-reset" style="flex:1">Ya, Reset Data</button>
          </div>
        `);
        document.getElementById('confirm-reset').addEventListener('click', () => {
          pushUndoSnapshot('Reset ke Data Contoh');
          state.months = createSampleSeedData();
          state.initialAssets = createDefaultInitialAssets();
          state.financialGoals = [];
          state.selectedMonthId = state.months[0].id;
          state.selectedChartIdx = state.months.length - 1;
      state.selectedNetWorthChartIdx = state.months.length - 1;
          state.sim.customInitial = null;
          state.sim.customMonthly = null;
          state.sim.selectedYear = null;
          saveState();
          closeModal();
          renderAll();
          showToast('Data dikembalikan ke data contoh awal', {
            actionLabel: 'Urungkan',
            onAction: () => performUndo(),
            duration: 5000
          });
        });
      } else if (action === 'toggle-hide-balance') {
        state.hideBalance = !state.hideBalance;
        try {
          localStorage.setItem(HIDE_BALANCE_STORAGE_KEY, state.hideBalance ? '1' : '0');
        } catch (err) {}
        scheduleCloudSync();
        renderOverview();
        if (state.activeTab === 'analytics') renderAnalytics();
        if (state.activeTab === 'asset-detail' && window.AssetDetailUI) window.AssetDetailUI.render();
      } else if (action === 'toggle-hide-zero-instruments') {
        state.hideZeroInstruments = !state.hideZeroInstruments;
        try {
          localStorage.setItem(HIDE_ZERO_INSTRUMENTS_STORAGE_KEY, state.hideZeroInstruments ? '1' : '0');
        } catch (err) {}
        scheduleCloudSync();
        renderOverview();
      } else if (action === 'toggle-include-cash-emergency') {
        state.includeCashEmergencyInTotalAssets = state.includeCashEmergencyInTotalAssets === false;
        try {
          localStorage.setItem(
            INCLUDE_CASH_EMERGENCY_IN_TOTAL_STORAGE_KEY,
            state.includeCashEmergencyInTotalAssets ? '1' : '0'
          );
        } catch (err) {}
        scheduleCloudSync();
        renderOverview();
        if (state.activeTab === 'analytics') renderAnalytics();
      } else if (action === 'toggle-hide-zero-allocations') {
        state.hideZeroAllocations = !state.hideZeroAllocations;
        try {
          localStorage.setItem(HIDE_ZERO_ALLOCATIONS_STORAGE_KEY, state.hideZeroAllocations ? '1' : '0');
        } catch (err) {}
        scheduleCloudSync();
        renderCashflow();
      } else if (action === 'set-analytics-subtab') {
        const nextSub = actionEl.dataset.subtab === 'portfolio' ? 'portfolio' : 'cashflow';
        if (state.analytics.subTab !== nextSub) {
          state.analytics.subTab = nextSub;
          renderAnalytics();
        }
      } else if (action === 'set-analytics-period') {
        const nextPeriod = actionEl.dataset.period || 'all';
        if (['3m', '6m', '1y', 'all'].includes(nextPeriod) && state.analytics.period !== nextPeriod) {
          state.analytics.period = nextPeriod;
          state.selectedAnalyticsChartIdx = null;
          renderAnalytics();
        }
      } else if (action === 'set-analytics-expense-scope') {
        const nextScope = actionEl.dataset.scope === 'current' ? 'current' : 'all';
        if (state.analytics.expenseScope !== nextScope) {
          state.analytics.expenseScope = nextScope;
          state.analytics.selectedExpenseSlice = null;
          state.analytics.showAllExpenseCategories = false;
          renderAnalytics();
        }
      } else if (action === 'toggle-analytics-expense-all') {
        state.analytics.showAllExpenseCategories = !state.analytics.showAllExpenseCategories;
        renderAnalytics();
      } else if (action === 'edit-runway-target') {
        openAnalyticsTargetModal('runway');
      } else if (action === 'edit-save-target') {
        openAnalyticsTargetModal('save-rate');
      } else if (action === 'cf-cal-prev' || action === 'cf-cal-next') {
        const delta = action === 'cf-cal-prev' ? -1 : 1;
        const curY = Number(state.analytics.calendarYear) || new Date().getFullYear();
        const curM = Number(state.analytics.calendarMonth) || (new Date().getMonth() + 1);
        const dt = new Date(curY, curM - 1 + delta, 1);
        const nextY = Math.min(2100, Math.max(2000, dt.getFullYear()));
        const nextM = dt.getMonth() + 1;
        state.analytics.calendarYear = nextY;
        state.analytics.calendarMonth = nextM;
        state.analytics.calendarSelectedDate = null;
        const matchedMonth = state.months.find((m) => {
          const r = resolveMonthYear(m);
          return r.year === nextY && r.month === nextM;
        });
        if (matchedMonth) {
          state.selectedMonthId = matchedMonth.id;
        }
        const calCard = document.getElementById('cf-calendar-card');
        if (calCard) {
          calCard.outerHTML = renderCashflowCalendarCard();
        } else {
          renderCashflow();
        }
      } else if (action === 'cf-cal-select-date') {
        const pickedDate = actionEl.dataset.date;
        if (pickedDate && /^\d{4}-\d{2}-\d{2}$/.test(pickedDate) && state.analytics.calendarSelectedDate !== pickedDate) {
          state.analytics.calendarSelectedDate = pickedDate;
          const calCard = document.getElementById('cf-calendar-card');
          if (calCard) {
            calCard.outerHTML = renderCashflowCalendarCard();
          } else {
            renderCashflow();
          }
        }
      } else if (action === 'google-login') {
        signInWithGoogle();
      } else if (action === 'open-asset-detail') {
        const assetName = actionEl.dataset.assetName;
        if (assetName && window.AssetDetailUI) {
          navigateToAssetDetail(assetName);
        }
      } else if (action === 'add-goal') {
        openGoalEditorModal(null);
      } else if (action === 'open-goal-detail') {
        const gId = actionEl.dataset.goalId;
        if (gId) openGoalDetailModal(gId);
      } else if (action === 'open-goal-history') {
        openGoalHistoryModal();
      } else if (action === 'sync-cloud-now') {
        if (state.auth.user) {
          syncAllWithCloud({ manual: true, forceRefreshPrices: true });
        }
      } else if (action === 'google-logout') {
        openModal(`
          <div class="sheet-handle"></div>
          <div class="sheet-head">
            <h3 class="sheet-title">Keluar dari Akun Google?</h3>
            <button class="icon-btn" data-action="close-modal">&times;</button>
          </div>
          <p style="margin:0;color:var(--ink-secondary);font-size:13.5px;">
            Data Anda tetap tersimpan aman di cloud. Untuk menjaga privasi, data lokal di perangkat ini akan dibersihkan setelah keluar.
          </p>
          <div class="sheet-footer">
            <button type="button" class="btn-secondary" data-action="close-modal">Batal</button>
            <button type="button" class="btn-danger-soft" id="confirm-google-logout" style="flex:1">Ya, Keluar</button>
          </div>
        `);
        document.getElementById('confirm-google-logout').addEventListener('click', () => {
          closeModal();
          signOutFromGoogle();
        });
      } else if (action === 'refresh-fx') {
        fetchUsdToIdr(true);
      } else if (action === 'install-pwa' && state.deferredPrompt) {
        state.deferredPrompt.prompt();
        state.deferredPrompt.userChoice.then(() => {
          state.deferredPrompt = null;
          renderDataTab();
        });
      }
    });

    document.addEventListener('pointerdown', (e) => {
      if (e.target && e.target.tagName === 'INPUT') {
        applyNoAutofillToNumericInput(e.target);
      }
    }, true);

    document.addEventListener('focusin', (e) => {
      if (e.target && e.target.tagName === 'INPUT') {
        applyNoAutofillToNumericInput(e.target);
        clearLeadingZeroOnFocus(e.target);
      }
    });

    document.addEventListener('focusout', (e) => {
      if (e.target && e.target.tagName === 'INPUT') {
        restoreClearedZeroOnBlur(e.target);
      }
    });

    document.addEventListener('input', (e) => {
      if (e.target && e.target.tagName === 'INPUT') {
        stripLeadingZeroOnInput(e.target);
      }
    }, true);

    document.addEventListener('input', (e) => {
      if (e.target && e.target.classList && e.target.classList.contains('initial-cash-input')) {
        formatMoneyInputLive(e.target);
      }
    });

    document.addEventListener('submit', (e) => {
      const form = e.target && e.target.closest ? e.target.closest('[data-form="initial-cash"]') : null;
      if (!form) return;
      e.preventDefault();
      const input = form.querySelector('.initial-cash-input');
      const raw = input ? input.value.trim() : '';
      const val = raw ? parseAmountExpression(raw) : 0;
      if (isNaN(val) || val < 0) {
        showToast('Periksa kembali nominal Cash awal', { force: true });
        if (input) input.focus();
        return;
      }
      pushUndoSnapshot('Ubah Cash awal');
      if (!state.initialAssets) state.initialAssets = createDefaultInitialAssets();
      const prevCash = Math.round(Number(state.initialAssets.cash) || 0);
      const nextCash = Math.round(val);
      state.initialAssets.cash = nextCash;
      shiftEquitySnapshotsByCashDelta(nextCash - prevCash);
      saveState();
      renderAll();
      showToast('Nominal Cash awal disimpan');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
        return;
      }
      const isMod = e.ctrlKey || e.metaKey;
      if (!isMod || e.altKey) return;

      const active = document.activeElement;
      const isEditable = Boolean(
        active && (
          active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable
        )
      );
      if (isEditable) return;

      const key = String(e.key || '').toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        if (undoStack.length > 0) {
          e.preventDefault();
          performUndo();
        }
      } else if ((key === 'z' && e.shiftKey) || (key === 'y' && !e.shiftKey)) {
        if (redoStack.length > 0) {
          e.preventDefault();
          performRedo();
        }
      }
    });

    let resizeTimer = null;
    let lastResizeW = window.innerWidth;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (Math.abs(window.innerWidth - lastResizeW) < 8) return;
        lastResizeW = window.innerWidth;
        if (state.activeTab === 'cashflow') {
          const active = document.activeElement;
          const cashflowView = document.getElementById('view-cashflow');
          if (active && cashflowView && cashflowView.contains(active) && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
            return;
          }
          renderCashflow();
        } else if (state.activeTab === 'overview') renderOverview();
        else if (state.activeTab === 'analytics') renderAnalytics();
        else if (state.activeTab === 'asset-detail' && window.AssetDetailUI) window.AssetDetailUI.render();
      }, 160);
    });

    window.addEventListener('online', () => {
      if (state.auth.user) {
        const hadPending = Boolean(pendingCloudSync) || (
          window.AssetJournalStore
          && typeof window.AssetJournalStore.getSyncStatus === 'function'
          && window.AssetJournalStore.getSyncStatus().pendingCount > 0
        );
        syncAllWithCloud({
          manual: false,
          refreshPrices: true,
          forceRefreshPrices: false,
          toastOnSuccess: hadPending ? 'Kembali online — data tersinkron ke cloud' : null
        });
      } else {
        fetchUsdToIdr(false);
        if (window.AssetJournalStore && window.AssetJournalStore.fetchBtcIdrPrice) {
          window.AssetJournalStore.fetchBtcIdrPrice(false);
        }
        if (window.AssetJournalStore && window.AssetJournalStore.fetchIdxPricesForAsset) {
          window.AssetJournalStore.fetchIdxPricesForAsset(false);
        }
        if (window.AssetJournalStore && window.AssetJournalStore.fetchUsPricesForAsset) {
          window.AssetJournalStore.fetchUsPricesForAsset(false);
        }
      }
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredPrompt = e;
      if (state.activeTab === 'data') renderDataTab();
    });

    window.addEventListener('appinstalled', () => {
      state.deferredPrompt = null;
      if (window.GrowFlowOnboarding && typeof window.GrowFlowOnboarding.resetCompletion === 'function') {
        window.GrowFlowOnboarding.resetCompletion();
      }
      if (state.activeTab === 'data') renderDataTab();
    });
  }

  function registerSW() {
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloaded) return;
        reloaded = true;
        location.reload();
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          if (reg && typeof reg.update === 'function') reg.update().catch(() => {});
        })
        .catch(() => {});
    }
  }

  function dismissSplashScreen() {
    if (AppLoader.isVisible() && AppLoader.getMode() === 'launch') {
      AppLoader.completeLaunch(state.auth.user || null);
    }
  }

  function buildAiFinancialContext() {
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const yestDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yesterdayIso = `${yestDate.getFullYear()}-${String(yestDate.getMonth() + 1).padStart(2, '0')}-${String(yestDate.getDate()).padStart(2, '0')}`;
    const currentYear = now.getFullYear();
    const currentMonthNum = now.getMonth() + 1;

    const months = Array.isArray(state.months) ? state.months : [];
    const sortedMonths = [...months].sort((a, b) => (a.year - b.year) || (a.month - b.month));
    const currentMonthObj = sortedMonths.find((m) => m.year === currentYear && m.month === currentMonthNum)
      || sortedMonths[sortedMonths.length - 1]
      || null;

    let currentMonthSummary = null;
    if (currentMonthObj) {
      const met = computeMonthMetrics(currentMonthObj);
      const catTotals = new Map();
      const fixedExpenses = [];
      (Array.isArray(currentMonthObj.dailyExpenses) ? currentMonthObj.dailyExpenses : []).forEach((d) => {
        const key = normalizeDailyExpenseCategory(d.category, { fallbackText: d.note });
        catTotals.set(key, (catTotals.get(key) || 0) + (Number(d.amount) || 0));
      });
      (Array.isArray(currentMonthObj.allocations) ? currentMonthObj.allocations : []).forEach((a) => {
        const amt = Number(a.amount) || 0;
        if (!isInvestmentType(a.type) && !isGoalType(a.type) && !isUsdCashName(a.name) && amt > 0) {
          const key = String(a.name || 'Pengeluaran Tetap').trim();
          catTotals.set(key, (catTotals.get(key) || 0) + amt);
          fixedExpenses.push({ name: key, amount: Math.round(amt) });
        }
      });
      const topExpenseCategories = Array.from(catTotals.entries())
        .map(([category, total]) => ({ category, total: Math.round(total) }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 8);

      const incomeItems = (Array.isArray(currentMonthObj.income) ? currentMonthObj.income : []).map((it) => ({
        name: String(it.name || '').trim(),
        amount: Math.round(Number(it.amount) || 0)
      }));

      currentMonthSummary = {
        label: currentMonthObj.label,
        year: currentMonthObj.year,
        month: currentMonthObj.month,
        totalIncome: Math.round(met.totalIncome),
        incomeItems,
        totalExpenses: Math.round(met.totalExpenses),
        totalDailyExpenses: Math.round(met.totalDailyExpenses),
        fixedExpenses,
        totalInvested: Math.round(met.totalInvested),
        netCash: Math.round(met.netCash),
        investRatePct: Math.round(met.investRate * 1000) / 10,
        expenseRatePct: Math.round(met.expenseRate * 1000) / 10,
        topExpenseCategories
      };
    }

    const allDailyItems = [];
    sortedMonths.forEach((m) => {
      const list = Array.isArray(m.dailyExpenses) ? m.dailyExpenses : [];
      list.forEach((d, idx) => {
        if (!d) return;
        const amt = Math.round(Number(d.amount) || 0);
        if (amt <= 0) return;
        const rawDate = String(d.date || '').slice(0, 10);
        const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : getDefaultDailyDate(m);
        const category = normalizeDailyExpenseCategory(d.category, { fallbackText: d.note });
        const note = String(d.note || '').replace(/\s+/g, ' ').trim().slice(0, 100);
        allDailyItems.push({ date: dateStr, category, amount: amt, note, _idx: idx });
      });
    });

    const todayItems = allDailyItems
      .filter((it) => it.date === todayIso)
      .sort((a, b) => (b.amount - a.amount) || (b._idx - a._idx));
    const todayCatTotals = new Map();
    let todayTotalIdr = 0;
    todayItems.forEach((it) => {
      todayTotalIdr += it.amount;
      todayCatTotals.set(it.category, (todayCatTotals.get(it.category) || 0) + it.amount);
    });
    const todayByCategory = Array.from(todayCatTotals.entries())
      .map(([category, total]) => ({ category, total: Math.round(total) }))
      .sort((a, b) => b.total - a.total);
    const todayExpenses = {
      date: todayIso,
      totalIdr: Math.round(todayTotalIdr),
      count: todayItems.length,
      largestItem: todayItems.length > 0
        ? { category: todayItems[0].category, amount: todayItems[0].amount, note: todayItems[0].note }
        : null,
      byCategory: todayByCategory,
      items: todayItems.map(({ category, amount, note }) => ({ category, amount, note }))
    };

    const recentDailyExpenses = [...allDailyItems]
      .sort((a, b) => {
        const dCmp = a.date === b.date ? 0 : (b.date > a.date ? 1 : -1);
        if (dCmp !== 0) return dCmp;
        return b._idx - a._idx;
      })
      .slice(0, 60)
      .map(({ date, category, amount, note }) => ({ date, category, amount, note }));

    const recentMonths = sortedMonths.slice(-6).map((m) => {
      const met = computeMonthMetrics(m);
      return {
        label: m.label,
        income: Math.round(met.totalIncome),
        expenses: Math.round(met.totalExpenses),
        invested: Math.round(met.totalInvested),
        netCash: Math.round(met.netCash)
      };
    });

    const summary = computePortfolioSummary();
    const includeCashEmergencyInTotalAssets = state.includeCashEmergencyInTotalAssets !== false;
    const totalPort = Number(summary.totalPortfolio) || 0;
    const instruments = (Array.isArray(summary.instruments) ? summary.instruments : []).map((inst) => {
      const value = Math.round(Number(inst.amount) || 0);
      const modal = inst.btcLiveMeta && typeof inst.btcLiveMeta.totalModalIdr === 'number'
        ? Math.round(inst.btcLiveMeta.totalModalIdr)
        : value;
      const equity = inst.btcLiveMeta && typeof inst.btcLiveMeta.totalEquityIdr === 'number'
        ? Math.round(inst.btcLiveMeta.totalEquityIdr)
        : value;
      const pnl = equity - modal;
      const isExcludedCashEm = !includeCashEmergencyInTotalAssets && (
        inst.isCash || inst.type === 'cash' || isEmergencyCategoryInstrument(inst)
      );
      return {
        name: inst.name,
        type: inst.type || 'other',
        valueIdr: value,
        modalIdr: modal,
        equityIdr: equity,
        pnlIdr: pnl,
        pnlPct: modal > 0 ? Math.round((pnl / modal) * 1000) / 10 : 0,
        sharePct: !isExcludedCashEm && totalPort > 0 ? Math.round((value / totalPort) * 1000) / 10 : 0
      };
    });

    const holdings = [];
    const availableBalances = [];
    let recentJournal = [];
    try {
      const store = window.AssetJournalStore;
      if (store && typeof store.computeAssetPortfolio === 'function') {
        const fxRate = Number(state.fx && state.fx.rate) || 16000;
        const holdingInstruments = new Set(['Saham ID', 'US Stock', 'US ETF', 'RDPU', 'Gold', 'Bonds', 'BTC']);
        const equityWeightInstruments = new Set(['Saham ID', 'US Stock', 'US ETF']);
        const journalInstruments = ['Saham ID', 'US Stock', 'US ETF', 'RDPU', 'Gold', 'Bonds', 'BTC', 'USD Cash'];
        const rawJournal = [];

        journalInstruments.forEach((instName) => {
          const aData = store.computeAssetPortfolio(instName, fxRate);
          if (!aData) return;

          if (holdingInstruments.has(instName) && Array.isArray(aData.holdings)) {
            const qtyDecimals = instName === 'BTC' ? 8 : 4;
            aData.holdings.forEach((h) => {
              if (!h) return;
              const wPct = Number(h.weightPct);
              holdings.push({
                instrument: instName,
                ticker: String(h.ticker || instName),
                qty: Number(Number(h.qty || 0).toFixed(qtyDecimals)),
                modal: Math.round(Number(h.costIdr) || 0),
                currentValue: Math.round(Number(h.marketValueIdr) || 0),
                pnlRp: Math.round(Number(h.unrealizedPlIdr) || 0),
                pnlPct: Math.round((Number(h.unrealizedPlPct) || 0) * 10000) / 100,
                weightPct: Number.isFinite(wPct) && wPct > 0 ? Number(wPct.toFixed(1)) : 0
              });
            });
          }

          if (equityWeightInstruments.has(instName)) {
            const availIdr = Math.max(0, Math.round(Number(aData.availableBalanceIdr) || 0));
            const totalEqIdr = Math.max(0, Math.round(Number(aData.totalCombinedValueIdr) || 0));
            const hasActiveHoldings = Array.isArray(aData.holdings) && aData.holdings.length > 0;
            if (totalEqIdr > 0 || availIdr > 0 || hasActiveHoldings) {
              const availW = Number(aData.availableBalanceWeightPct);
              availableBalances.push({
                instrument: instName,
                label: `Saldo Tersedia (RDN ${instName})`,
                balanceIdr: availIdr,
                totalEquityIdr: totalEqIdr,
                weightPct: Number.isFinite(availW) && availW > 0 ? Number(availW.toFixed(1)) : 0
              });
            }
          }

          const txs = Array.isArray(aData.transactions) ? aData.transactions : [];
          const realizedMap = aData.txRealizedById || {};
          txs.forEach((tx) => {
            if (!tx || (tx.action_type !== 'buy' && tx.action_type !== 'sell')) return;
            if (tx.ticker === '__RDPU_SIP_CONFIG__') return;
            if (typeof store.isWithdrawTx === 'function' && store.isWithdrawTx(tx)) return;

            const isSell = tx.action_type === 'sell';
            const rawNote = typeof store.stripInternalTags === 'function'
              ? store.stripInternalTags(tx.note)
              : String(tx.note || '');
            const cleanNote = String(rawNote || '').replace(/\s+/g, ' ').trim().slice(0, 120);

            const item = {
              date: String(tx.tx_date || '').slice(0, 10),
              instrument: instName,
              ticker: String(tx.ticker || (aData.config && aData.config.defaultTicker) || instName),
              action: isSell ? 'Jual' : 'Beli',
              amount: Math.round(Number(tx.total_idr) || 0)
            };

            if (isSell && tx.id && realizedMap[tx.id]) {
              const rInfo = realizedMap[tx.id];
              item.realizedPnlRp = Math.round(Number(rInfo.realizedPnlRp) || 0);
              if (typeof rInfo.realizedPnlPct === 'number' && Number.isFinite(rInfo.realizedPnlPct)) {
                item.realizedPnlPct = rInfo.realizedPnlPct;
              }
            }

            item.notes = cleanNote;
            rawJournal.push({
              entry: item,
              createdAt: String(tx.created_at || '')
            });
          });
        });

        holdings.sort((a, b) => b.currentValue - a.currentValue);
        rawJournal.sort((a, b) => {
          const dateCmp = String(b.entry.date || '').localeCompare(String(a.entry.date || ''));
          if (dateCmp !== 0) return dateCmp;
          return b.createdAt.localeCompare(a.createdAt);
        });
        recentJournal = rawJournal.slice(0, 30).map((r) => r.entry);
      }
    } catch (_) {
      // Fallback safely to empty arrays if journal computation encounters unexpected local data
    }

    const emCtx = getEmergencyFundDetailContext(summary);
    const includeRdpuInEmergency = Boolean(emCtx && emCtx.includeRdpuInEmergency);
    const emergencyFundTotal = Math.max(0, Math.round(Number(emCtx && emCtx.effectiveTotalIdr) || 0));
    const runwayMonths = Math.round((Number(emCtx && emCtx.runway && emCtx.runway.runwayMonths) || 0) * 10) / 10;
    const runwayTargetMonths = Math.max(1, Number(emCtx && emCtx.runway && emCtx.runway.targetMonths) || 6);

    const goalsSummary = computeFinancialGoalsSummary();
    const financialTargets = {
      activeCount: goalsSummary.active.length,
      totalActiveCollectedIdr: Math.round(Number(goalsSummary.totalActiveValue) || 0),
      totalActiveTargetIdr: Math.round(Number(goalsSummary.totalActiveTarget) || 0),
      active: goalsSummary.active.map((g) => {
        const plan = g.plan || {};
        const schedule = g.schedule || {};
        const estimasiSetoranRutin = isYieldGoalInstrument(g.instrument)
          ? Math.round(Number(plan.rdpuRoutineDeposit ?? plan.routineDeposit) || 0)
          : Math.round(Number(plan.routineDeposit) || 0);
        const statusProgres = schedule.status === 'achieved'
          ? 'Tercapai'
          : (schedule.status === 'behind' ? 'Tertinggal' : 'Sesuai Jadwal');
        return {
          id: String(g.id || ''),
          nama: String(g.name || '').trim(),
          instrumen: getGoalInstrumentLabel(g.instrument),
          saldoTerkumpul: Math.round(Number(g.currentValue) || 0),
          nominalTarget: Math.round(Number(g.targetAmount) || 0),
          sisaTarget: Math.round(Number(plan.remainingAmount) || 0),
          persenProgres: Math.round((Number(plan.progressPct) || 0) * 10) / 10,
          skemaSetoran: g.scheme === 'weekly' ? 'Mingguan' : 'Bulanan',
          estimasiSetoranRutin,
          targetBulan: String(plan.targetMonthLabel || ''),
          sisaWaktu: String(plan.remainingTimeLabel || ''),
          statusProgres,
          detailStatusProgres: String(schedule.label || statusProgres)
        };
      }),
      completedCount: goalsSummary.history.length,
      completed: goalsSummary.history.slice(0, 15).map((g) => ({
        id: String(g.id || ''),
        nama: String(g.name || '').trim(),
        instrumen: getGoalInstrumentLabel(g.instrument),
        saldoAkhir: Math.round(Number(g.currentValue) || 0),
        nominalTarget: Math.round(Number(g.targetAmount) || 0),
        status: (g.settledMode === 'return_cash' || g.status === 'returned')
          ? 'Dikembalikan ke Kas'
          : 'Selesai / Digunakan',
        tanggalSelesai: String(g.settledAt || '').slice(0, 10)
      }))
    };

    return {
      today: todayIso,
      yesterday: yesterdayIso,
      usdToIdrRate: Math.round(Number(state.fx && state.fx.rate) || 16000),
      includeRdpuInEmergency,
      emergencyFundTotal,
      runwayMonths,
      runwayTargetMonths,
      emergencyFund: {
        totalIdr: emergencyFundTotal,
        baseTotalIdr: Math.max(0, Math.round(Number(emCtx && emCtx.totalIdr) || 0)),
        idrAmount: Math.max(0, Math.round(Number(emCtx && emCtx.idrAmount) || 0)),
        usdAmountIdr: Math.max(0, Math.round(Number(emCtx && emCtx.usdAmountIdr) || 0)),
        othersAmountIdr: Math.max(0, Math.round(Number(emCtx && emCtx.othersAmountIdr) || 0)),
        includeRdpuInEmergency,
        rdpuAmountIdr: Math.max(0, Math.round(Number(emCtx && emCtx.rdpuAmountIdr) || 0)),
        avgMonthlyExpenseIdr: Math.max(0, Math.round(Number(emCtx && emCtx.runway && emCtx.runway.avgExpense) || 0)),
        runwayMonths,
        runwayTargetMonths
      },
      financialTargets,
      todayExpenses,
      recentDailyExpenses,
      currentMonth: currentMonthSummary,
      recentMonths,
      portfolio: {
        totalPortfolioIdr: Math.round(totalPort),
        totalPortfolioFullIdr: Math.round(Number(summary.totalPortfolioFull) || totalPort),
        includeCashEmergencyInTotalAssets,
        totalInvestModalIdr: Math.round(Number(summary.totalInvestModalIdr) || 0),
        totalInvestEquityIdr: Math.round(Number(summary.totalInvestEquityIdr) || 0),
        totalInvestPnlIdr: Math.round(Number(summary.totalInvestPnlIdr) || 0),
        totalInvestPnlPct: Math.round((Number(summary.totalInvestPnlPct) || 0) * 1000) / 10,
        totalCashIdr: Math.round(Number(summary.totalCashWithInitial) || 0),
        avgInvestRatePct: Math.round((Number(summary.avgInvestRate) || 0) * 1000) / 10,
        avgSaveRatePct: Math.round((Number(summary.avgSaveRate) || 0) * 1000) / 10,
        instruments,
        holdings,
        availableBalances,
        recentJournal
      }
    };
  }

  function refreshNonAiViews() {
    renderHeaderMeta();
    renderOverview();
    renderCashflow();
    renderAnalytics();
  }

  function isGenericAiIncomeLabel(raw) {
    const str = String(raw || '').trim();
    if (!str) return true;
    return /^(pemasukan|income|uang\s*masuk|transfer\s*masuk|dana\s*masuk|pendapatan|lainnya|other|-)$/i.test(str);
  }

  function matchAiIncomeKeyword(text) {
    const str = String(text || '').trim();
    if (!str) return null;
    if (/(gaji|salary|payroll|upah)/i.test(str)) return 'Gaji Bulanan';
    if (/(bonus|thr|insentif)/i.test(str)) return 'Bonus';
    if (/(dividen|dividend)/i.test(str)) return 'Dividen';
    if (/(side|freelance|proyek|project|sampingan|komisi)/i.test(str)) return 'Side';
    if (/(hadiah|kado|gift|angpao)/i.test(str)) return 'Hadiah';
    if (/(cashback)/i.test(str)) return 'Cashback';
    return null;
  }

  function resolveAiIncomeTargetPos(targetMonth, rawPos, rawItemName, rawNote) {
    const list = Array.isArray(targetMonth && targetMonth.income) ? targetMonth.income : [];
    const primary = String(rawPos || '').trim();
    const itemName = String(rawItemName || '').trim();
    const note = String(rawNote || '').trim();

    const findExactInMonth = (name) => {
      const low = String(name || '').trim().toLowerCase();
      if (!low) return null;
      return list.find((it) => it && String(it.name || '').trim().toLowerCase() === low) || null;
    };

    let resolvedName = '';

    if (!isGenericAiIncomeLabel(primary)) {
      const exactPrimary = findExactInMonth(primary);
      if (exactPrimary) {
        return { existingPos: exactPrimary, posName: String(exactPrimary.name || primary).trim() };
      }
      resolvedName = matchAiIncomeKeyword(primary) || primary;
    } else if (!isGenericAiIncomeLabel(itemName)) {
      const exactItem = findExactInMonth(itemName);
      if (exactItem) {
        return { existingPos: exactItem, posName: String(exactItem.name || itemName).trim() };
      }
      resolvedName = matchAiIncomeKeyword(itemName) || itemName;
    } else {
      resolvedName = matchAiIncomeKeyword(note) || '';
      if (!resolvedName && note) {
        const noteLow = note.toLowerCase();
        const existingInNote = list.find((it) => {
          const n = String((it && it.name) || '').trim();
          return n.length >= 3 && noteLow.includes(n.toLowerCase());
        });
        if (existingInNote) {
          return { existingPos: existingInNote, posName: String(existingInNote.name || '').trim() };
        }
      }
      if (!resolvedName) resolvedName = 'Gaji Bulanan';
    }

    // Match existing pos in targetMonth (exact case-insensitive first, including Rp 0 rows)
    const exactMatch = findExactInMonth(resolvedName);
    if (exactMatch) {
      return { existingPos: exactMatch, posName: String(exactMatch.name || resolvedName).trim() };
    }

    // Fallback fuzzy match against existing pos names for standard buckets
    let fuzzyMatch = null;
    if (resolvedName === 'Gaji Bulanan') {
      fuzzyMatch = list.find((it) => it && /(gaji|salary)/i.test(String(it.name || '')));
    } else if (resolvedName === 'Bonus') {
      fuzzyMatch = list.find((it) => it && /(bonus|thr|insentif)/i.test(String(it.name || '')));
    } else if (resolvedName === 'Side') {
      fuzzyMatch = list.find((it) => it && /(side|freelance|proyek|sampingan|komisi)/i.test(String(it.name || '')));
    } else if (resolvedName === 'Dividen') {
      fuzzyMatch = list.find((it) => it && /(dividen|dividend)/i.test(String(it.name || '')));
    }

    if (fuzzyMatch) {
      return { existingPos: fuzzyMatch, posName: String(fuzzyMatch.name || resolvedName).trim() };
    }

    return { existingPos: null, posName: resolvedName };
  }

  async function saveAiIncomeTransaction(tx) {
    const now = new Date();
    const fallbackDate = toIsoDateString(now.getFullYear(), now.getMonth() + 1, now.getDate());
    const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(tx.date || '').slice(0, 10))
      ? String(tx.date).slice(0, 10)
      : fallbackDate;
    const [yStr, mStr] = dateStr.split('-');
    const year = parseInt(yStr, 10) || now.getFullYear();
    const monthNum = parseInt(mStr, 10) || (now.getMonth() + 1);

    const amount = Math.round(Number(tx.totalAmount) || 0);
    if (amount <= 0) {
      return { ok: false, error: 'Nominal pemasukan harus lebih dari Rp 0.' };
    }

    let targetMonth = state.months.find((m) => Number(m.year) === year && Number(m.month) === monthNum);
    if (!targetMonth) {
      const label = `${MONTH_NAMES[Math.max(0, Math.min(11, monthNum - 1))]} ${year}`;
      targetMonth = {
        id: uid(),
        label,
        year,
        month: monthNum,
        income: createDefaultIncomeItems(false),
        allocations: createDefaultAllocationItems(false),
        dailyExpenses: []
      };
      state.months.push(targetMonth);
      state.months.sort((a, b) => (a.year - b.year) || (a.month - b.month));
    }
    if (!Array.isArray(targetMonth.income)) targetMonth.income = [];

    const note = String(tx.note || '').trim();
    const { existingPos, posName } = resolveAiIncomeTargetPos(
      targetMonth,
      tx.categoryOrInstrument,
      tx.itemName,
      note
    );

    pushUndoSnapshot(`AI Catat Pemasukan ${posName}`);

    const incomeEntry = {
      id: uid(),
      date: dateStr,
      amount,
      note
    };

    if (existingPos) {
      const prevAmount = Math.round(Number(existingPos.amount) || 0);
      existingPos.amount = prevAmount + amount;
      if (!Array.isArray(existingPos.entries)) existingPos.entries = [];
      existingPos.entries.push(incomeEntry);
      if (!existingPos.date) existingPos.date = dateStr;
      if (note) {
        const curNote = String(existingPos.note || '').trim();
        if (!curNote) {
          existingPos.note = note;
        } else if (!curNote.includes(note)) {
          existingPos.note = `${curNote} • ${note}`;
        }
      }
    } else {
      targetMonth.income.push({
        id: uid(),
        name: posName,
        amount,
        date: dateStr,
        note,
        entries: [incomeEntry]
      });
    }

    saveState();
    refreshNonAiViews();

    let synced = false;
    if (supabaseClient && state.auth.user) {
      synced = await pushStateToCloud();
    }
    return {
      ok: true,
      synced,
      message: synced
        ? `Pemasukan (${posName}) ditambahkan ke ${targetMonth.label} & Supabase`
        : `Pemasukan (${posName}) ditambahkan ke ${targetMonth.label} (Lokal)`
    };
  }

  async function saveAiExpenseTransaction(tx) {
    const now = new Date();
    const fallbackDate = toIsoDateString(now.getFullYear(), now.getMonth() + 1, now.getDate());
    const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(tx.date || '').slice(0, 10))
      ? String(tx.date).slice(0, 10)
      : fallbackDate;
    const [yStr, mStr] = dateStr.split('-');
    const year = parseInt(yStr, 10) || now.getFullYear();
    const monthNum = parseInt(mStr, 10) || (now.getMonth() + 1);

    let targetMonth = state.months.find((m) => Number(m.year) === year && Number(m.month) === monthNum);
    if (!targetMonth) {
      const label = `${MONTH_NAMES[Math.max(0, Math.min(11, monthNum - 1))]} ${year}`;
      targetMonth = {
        id: uid(),
        label,
        year,
        month: monthNum,
        income: createDefaultIncomeItems(false),
        allocations: createDefaultAllocationItems(false),
        dailyExpenses: []
      };
      state.months.push(targetMonth);
      state.months.sort((a, b) => (a.year - b.year) || (a.month - b.month));
    }
    if (!Array.isArray(targetMonth.dailyExpenses)) targetMonth.dailyExpenses = [];

    const itemName = String(tx.itemName || '').trim();
    const extraNote = String(tx.note || '').trim();
    const category = normalizeDailyExpenseCategory(tx.categoryOrInstrument, {
      strict: true,
      fallbackText: `${itemName} ${extraNote}`
    });
    const noteParts = [];
    if (itemName && itemName.toLowerCase() !== category.toLowerCase()) noteParts.push(itemName);
    if (extraNote && !noteParts.some((p) => p.toLowerCase() === extraNote.toLowerCase())) noteParts.push(extraNote);

    pushUndoSnapshot(`AI Catat ${category}`);
    targetMonth.dailyExpenses.push({
      id: uid(),
      date: dateStr,
      category,
      amount: Math.round(Number(tx.totalAmount) || 0),
      note: noteParts.join(' — ')
    });

    saveState();
    refreshNonAiViews();
    let synced = false;
    if (supabaseClient && state.auth.user) {
      synced = await pushStateToCloud();
    }
    return {
      ok: true,
      synced,
      message: synced
        ? `Pengeluaran disimpan ke ${targetMonth.label} & Supabase`
        : `Pengeluaran disimpan ke ${targetMonth.label} (Lokal)`
    };
  }

  function getAiInstrumentAvailableBalance(assetName) {
    const name = String(assetName || '').trim();
    if (!name) return { availableIdr: 0, allocatedIdr: 0 };
    const allocatedIdr = Math.max(0, Math.round(Number(getAssetTotalAllocation(name)) || 0));
    const isEmergencyName = isEmergencyIdrName(name) || /^dana\s+darurat/i.test(name);
    if (!isEmergencyName && allocatedIdr <= 0) {
      return { availableIdr: 0, allocatedIdr: 0 };
    }
    if (window.AssetJournalStore && typeof window.AssetJournalStore.computeAssetPortfolio === 'function') {
      const data = window.AssetJournalStore.computeAssetPortfolio(name, state.fx.rate || 16000, {
        allocatedIdr
      });
      if (data) {
        const isEmergency = isEmergencyName || Boolean(
          data.isEmergencyFund ||
          (data.config && (data.config.subGroup === 'emergency_cash' || data.config.name === 'Dana Darurat'))
        );
        const avail = isEmergency
          ? Math.max(0, Math.round(Number(data.currentBalanceIdr) || 0))
          : Math.max(0, Math.round(Number(data.availableBalanceIdr) || 0));
        return {
          availableIdr: avail,
          allocatedIdr: Math.max(0, Math.round(Number(data.allocatedIdr ?? allocatedIdr) || 0))
        };
      }
    }
    return { availableIdr: allocatedIdr, allocatedIdr };
  }

  async function saveAiAssetTransaction(tx) {
    if (!window.AssetJournalStore || typeof window.AssetJournalStore.createTransaction !== 'function') {
      return { ok: false, error: 'Modul Jurnal Aset tidak tersedia.' };
    }
    const assetName = String(tx.categoryOrInstrument || 'Saham ID').trim();
    const isUsdAsset = ['US Stock', 'US ETF', 'USD Cash'].includes(assetName);
    const fxRate = Number(tx.fxRateIdr) >= 1000
      ? Math.round(Number(tx.fxRateIdr))
      : Math.round(Number(state.fx.rate) || 16000);
    let quantity = Math.max(0.00000001, Number(tx.quantity) || 1);

    let totalUsd = isUsdAsset ? Math.max(0, Number(tx.totalUsd) || 0) : 0;
    let grandTotalIdr = Math.round(Number(tx.totalAmount) || 0);
    if (isUsdAsset) {
      if (totalUsd > 0 && grandTotalIdr <= 0) {
        grandTotalIdr = Math.round(totalUsd * fxRate);
      } else if (grandTotalIdr > 0 && totalUsd <= 0 && fxRate > 0) {
        totalUsd = Math.round((grandTotalIdr / fxRate) * 10000) / 10000;
      }
    }

    const rawFeeUsd = isUsdAsset ? Math.max(0, Number(tx.feeUsd) || 0) : 0;
    const feeIdr = rawFeeUsd > 0
      ? Math.round(rawFeeUsd * fxRate)
      : Math.max(0, Math.round(Number(tx.feeIdr) || 0));

    if (!Number.isFinite(grandTotalIdr) || grandTotalIdr <= 0 || (isUsdAsset && totalUsd <= 0)) {
      return {
        ok: false,
        error: isUsdAsset
          ? 'Nominal pembelian harus lebih dari $0.00.'
          : 'Nominal pembelian harus lebih dari Rp 0.'
      };
    }

    const feeAlreadyIncluded = Boolean(tx.feeIncludedInTotal) && feeIdr > 0 && grandTotalIdr > feeIdr;
    const baseTotalIdr = feeAlreadyIncluded ? (grandTotalIdr - feeIdr) : grandTotalIdr;
    const neededTotalIdr = baseTotalIdr + feeIdr;

    // Hard guard: verify remaining allocation balance before persisting to localStorage / Supabase
    const bal = getAiInstrumentAvailableBalance(assetName);
    if (bal.availableIdr <= 0) {
      return {
        ok: false,
        error: `Alokasi dana ${assetName} masih Rp 0. Isi terlebih dahulu di menu Cashflow sebelum mencatat pembelian.`
      };
    }
    if (bal.availableIdr < neededTotalIdr) {
      const neededText = (isUsdAsset && totalUsd > 0)
        ? `${formatUsdAmountSimple(totalUsd)} (${formatRp(neededTotalIdr)})`
        : formatRp(neededTotalIdr);
      return {
        ok: false,
        error: `Saldo alokasi ${assetName} tidak cukup (Tersedia: ${formatRp(bal.availableIdr)}, Butuh: ${neededText}). Tambah alokasi di menu Cashflow dulu.`
      };
    }

    let pricePerUnit = Number(tx.pricePerUnit) || 0;
    if (assetName === 'USD Cash') {
      quantity = totalUsd > 0 ? Math.round(totalUsd * 10000) / 10000 : quantity;
      pricePerUnit = fxRate;
    } else if (baseTotalIdr > 0 && quantity > 0) {
      if (assetName === 'Saham ID') {
        const expectedIdr = quantity * 100 * pricePerUnit;
        if (pricePerUnit <= 0 || Math.abs(expectedIdr - baseTotalIdr) / baseTotalIdr > 0.15) {
          pricePerUnit = Math.round(baseTotalIdr / (quantity * 100));
        }
      } else if (isUsdAsset) {
        const baseUsd = feeAlreadyIncluded && rawFeeUsd > 0
          ? Math.max(0, totalUsd - rawFeeUsd)
          : (totalUsd > 0 ? totalUsd : (baseTotalIdr / fxRate));
        const expectedUsd = quantity * pricePerUnit;
        if (pricePerUnit <= 0 || (baseUsd > 0 && Math.abs(expectedUsd - baseUsd) / baseUsd > 0.15)) {
          pricePerUnit = Math.round((baseUsd / quantity) * 10000) / 10000;
        }
      } else if (assetName === 'BTC' || assetName === 'Gold') {
        const expectedIdr = quantity * pricePerUnit;
        if (pricePerUnit <= 0 || Math.abs(expectedIdr - baseTotalIdr) / baseTotalIdr > 0.15) {
          pricePerUnit = Math.round((baseTotalIdr / quantity) * 100) / 100;
        }
      } else if (pricePerUnit <= 0) {
        pricePerUnit = Math.round((baseTotalIdr / quantity) * 100) / 100;
      }
    }

    const res = await window.AssetJournalStore.createTransaction({
      asset_name: assetName,
      action_type: 'buy',
      ticker: String(tx.itemName || assetName).trim().toUpperCase(),
      quantity,
      price_per_unit: pricePerUnit,
      fx_rate_idr: isUsdAsset ? fxRate : 1,
      total_idr: baseTotalIdr,
      fee_idr: feeIdr,
      currency: isUsdAsset ? 'USD' : 'IDR',
      tx_date: tx.date,
      note: String(tx.note || '').trim()
    });

    if (!res || !res.ok) {
      return { ok: false, error: (res && res.error && res.error.message) || 'Gagal menyimpan ke Jurnal Aset.' };
    }
    if ((assetName === 'US Stock' || assetName === 'US ETF') && res.entry && res.entry.ticker && typeof window.AssetJournalStore.fetchUsStockPrice === 'function') {
      window.AssetJournalStore.fetchUsStockPrice(res.entry.ticker).catch(() => {});
    }
    return {
      ok: true,
      synced: Boolean(res.synced),
      message: res.synced
        ? `Transaksi ${assetName} disimpan ke Jurnal & Supabase`
        : `Transaksi ${assetName} disimpan ke Jurnal (Lokal)`
    };
  }

  function getAiActiveFinancialGoals() {
    const goalsSummary = computeFinancialGoalsSummary();
    return goalsSummary.active.map((g) => {
      const plan = g.plan || {};
      const schedule = g.schedule || {};
      const inst = normalizeGoalInstrument(g.instrument);
      return {
        id: String(g.id || ''),
        name: String(g.name || '').trim(),
        instrument: inst,
        currentValue: Math.round(Number(g.currentValue) || 0),
        targetAmount: Math.round(Number(g.targetAmount) || 0),
        progressPct: Math.round((Number(plan.progressPct) || 0) * 10) / 10,
        scheme: g.scheme === 'weekly' ? 'weekly' : 'monthly',
        routineDeposit: isYieldGoalInstrument(inst)
          ? Math.round(Number(plan.rdpuRoutineDeposit ?? plan.routineDeposit) || 0)
          : Math.round(Number(plan.routineDeposit) || 0),
        remainingTimeLabel: String(plan.remainingTimeLabel || ''),
        statusLabel: String(schedule.label || 'Sesuai Jadwal')
      };
    });
  }

  function getAiRealSisaKas() {
    const summary = computePortfolioSummary();
    return Math.max(0, Math.round(Number(summary.totalCashWithInitial) || 0));
  }

  function findAiMatchingActiveGoal(goalIdOrQuery, fallbackName) {
    const active = getAiActiveFinancialGoals();
    if (!active.length) return null;
    const candidates = [goalIdOrQuery, fallbackName]
      .map((v) => String(v || '').trim())
      .filter(Boolean);
    for (const raw of candidates) {
      const byId = active.find((g) => g.id === raw);
      if (byId) return byId;
      const norm = raw.toLowerCase().replace(/\s+/g, ' ');
      const byExact = active.find((g) => g.name.toLowerCase().replace(/\s+/g, ' ') === norm);
      if (byExact) return byExact;
      const byPartial = active.find((g) => {
        const gName = g.name.toLowerCase().replace(/\s+/g, ' ');
        return gName.includes(norm) || norm.includes(gName);
      });
      if (byPartial) return byPartial;
    }
    return null;
  }

  async function saveAiGoalDepositTransaction(tx) {
    const amount = Math.round(Number(tx && tx.totalAmount) || 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Nominal setoran harus lebih dari Rp 0.' };
    }

    const matchedGoal = findAiMatchingActiveGoal(tx && tx.goalId, tx && tx.itemName);
    if (!matchedGoal) {
      return {
        ok: false,
        error: `Target Keuangan "${String((tx && tx.itemName) || '-').trim()}" belum ditemukan. Buat target terlebih dahulu di menu Home.`
      };
    }

    const note = String((tx && tx.note) || '').trim();
    const res = depositToGoalInCurrentMonth(matchedGoal.id, amount, note);
    if (!res || !res.ok) {
      return { ok: false, error: (res && res.error) || 'Gagal mencatat setoran ke Target Keuangan.' };
    }

    refreshNonAiViews();
    let synced = false;
    if (supabaseClient && state.auth.user) {
      synced = await pushStateToCloud();
    }

    return {
      ok: true,
      synced,
      message: synced
        ? `Setoran ${formatRp(amount)} ke target "${matchedGoal.name}" tercatat di ${res.monthLabel} & Supabase`
        : `Setoran ${formatRp(amount)} ke target "${matchedGoal.name}" tercatat di ${res.monthLabel} (Lokal)`
    };
  }

  function init() {
    AppLoader.boot();
    try {
      const savedTab = sessionStorage.getItem('my_cashflow_active_tab');
      if (['overview', 'cashflow', 'ai', 'analytics', 'data'].includes(savedTab)) {
        state.activeTab = savedTab;
      }
      state.hideBalance = localStorage.getItem(HIDE_BALANCE_STORAGE_KEY) === '1';
      state.hideZeroInstruments = localStorage.getItem(HIDE_ZERO_INSTRUMENTS_STORAGE_KEY) === '1';
      state.hideZeroAllocations = localStorage.getItem(HIDE_ZERO_ALLOCATIONS_STORAGE_KEY) === '1';
      state.includeRdpuInEmergency = localStorage.getItem(INCLUDE_RDPU_EMERGENCY_STORAGE_KEY) === '1';
      const savedIncludeCashEm = localStorage.getItem(INCLUDE_CASH_EMERGENCY_IN_TOTAL_STORAGE_KEY);
      state.includeCashEmergencyInTotalAssets = savedIncludeCashEm === null ? true : savedIncludeCashEm === '1';
    } catch (err) {
      // ignore storage errors
    }
    loadState();
    loadEquitySnapshots();
    loadUndoHistory();
    loadTrashBin();
    loadSimPrefs();
    loadAnalyticsPrefs();
    loadFxCache();
    if (window.AssetJournalStore) {
      window.AssetJournalStore.init({
        getSupabase: () => supabaseClient,
        getUser: () => state.auth.user,
        getAssetAllocation: getAssetTotalAllocation,
        onChange: () => {
          if (state.activeTab === 'asset-detail' && window.AssetDetailUI) {
            window.AssetDetailUI.render();
          } else if (state.activeTab === 'overview') {
            renderOverview();
          } else if (state.activeTab === 'analytics') {
            renderAnalytics();
          } else if (state.activeTab === 'ai' && window.ChatAIUI) {
            window.ChatAIUI.render();
          } else if (state.activeTab === 'data') {
            renderDataTab();
          }
        },
        onMarketPriceChange: () => {
          if (state.activeTab === 'asset-detail' && window.AssetDetailUI) {
            window.AssetDetailUI.render();
          } else if (state.activeTab === 'overview') {
            renderOverview();
          } else if (state.activeTab === 'analytics') {
            renderAnalytics();
          }
        },
        onSyncStatusChange: () => {
          if (state.activeTab === 'data') {
            renderDataTab();
          }
        },
        onPriceOverridesChange: () => {
          scheduleCloudSync();
        },
        onToast: showToast
      });
    }
    if (window.AssetDetailUI) {
      window.AssetDetailUI.init({
        openModal,
        closeModal,
        showToast,
        formatRp,
        escapeHtml,
        getUsdRate: () => state.fx.rate || 16000,
        getFxState: () => ({ ...state.fx }),
        refreshUsdRate: (force) => fetchUsdToIdr(Boolean(force)),
        getHideBalance: () => state.hideBalance,
        getAuthUser: () => state.auth.user,
        getAssetAllocationHistory,
        getEmergencyContext: getEmergencyFundDetailContext,
        getIncludeRdpuInEmergency: () => Boolean(state.includeRdpuInEmergency),
        setIncludeRdpuInEmergency,
        openAssetDetail: (assetName) => navigateToAssetDetail(assetName),
        openRunwayTargetModal: () => openAnalyticsTargetModal('runway'),
        onAssetTxDeleted: handleAssetTxDeleted,
        onBackToHome: () => {
          navigateBackToHome();
        },
        onGoToCashflow: () => {
          navigateToTab('cashflow');
        }
      });
    }
    if (window.ChatAIUI) {
      window.ChatAIUI.init({
        getSupabase: () => supabaseClient,
        getUser: () => state.auth.user,
        getAccessProfile: () => ({ ...state.access }),
        getFinancialContext: buildAiFinancialContext,
        getInstrumentBalance: getAiInstrumentAvailableBalance,
        getActiveFinancialGoals: getAiActiveFinancialGoals,
        getRealSisaKas: getAiRealSisaKas,
        saveIncomeTransaction: saveAiIncomeTransaction,
        saveExpenseTransaction: saveAiExpenseTransaction,
        saveAssetTransaction: saveAiAssetTransaction,
        saveGoalDepositTransaction: saveAiGoalDepositTransaction,
        formatRp,
        escapeHtml,
        getUsdRate: () => state.fx.rate || 16000,
        onGoToHome: () => {
          navigateToTab('overview');
        },
        onGoToCashflow: () => {
          navigateToTab('cashflow');
        },
        onGoToAccount: () => {
          navigateToTab('data');
        },
        onOpenUpgradeModal: () => {
          openUpgradeProModal();
        },
        onQuotaUpdated: (quota) => {
          if (!quota || typeof quota !== 'object') return;
          if (typeof quota.used === 'number') state.access.ai_used_today = quota.used;
          if (typeof quota.limit === 'number') state.access.pro_daily_ai_limit = quota.limit;
          if (typeof quota.remaining === 'number') state.access.ai_remaining_today = quota.remaining;
        },
        onRefreshAccessProfile: () => {
          fetchAccessProfile();
        }
      });
    }
    if (window.GrowFlowOnboarding && typeof window.GrowFlowOnboarding.init === 'function') {
      window.GrowFlowOnboarding.init({
        getUser: () => state.auth.user,
        escapeHtml,
        closeActiveModal: () => {
          if (isModalOpen()) {
            closeModal({ fromPopstate: false });
          }
        },
        goToStep: (stepId) => {
          const ensureHomeTab = () => {
            if (state.activeTab !== 'overview') {
              state.activeTab = 'overview';
              try {
                window.history.replaceState(buildHistoryState('home', { depth: 0 }), '');
              } catch (err) {}
              renderAll();
            }
          };

          const getCurrentMonthTargetId = () => {
            const curMonth = findCurrentCalendarMonth();
            return (curMonth && curMonth.id)
              || (state.months.length ? state.months[state.months.length - 1].id : INITIAL_ASSETS_TAB_ID);
          };

          if (stepId === 'install-app' || stepId === 'account-cloud' || stepId === 'trash-history') {
            const needRender = state.activeTab !== 'data' || state.accountSubView !== 'main';
            state.accountSubView = 'main';
            if (needRender) {
              navigateToTab('data');
            }
          } else if (stepId === 'initial-assets') {
            state.cashflowPanel = 'list';
            navigateToTab('cashflow', { focusMonthId: INITIAL_ASSETS_TAB_ID });
          } else if (stepId === 'monthly-cashflow' || stepId === 'daily-expenses') {
            const targetMonthId = getCurrentMonthTargetId();
            const alreadyShowingMonth = (
              state.activeTab === 'cashflow'
              && state.cashflowPanel === 'list'
              && state.selectedMonthId === targetMonthId
            );
            state.cashflowPanel = 'list';
            if (!alreadyShowingMonth) {
              navigateToTab('cashflow', { focusMonthId: targetMonthId });
            }
          } else if (stepId === 'cashflow-calendar') {
            state.cashflowPanel = 'calendar';
            navigateToTab('cashflow');
          } else if (
            stepId === 'home-networth'
            || stepId === 'cash-emergency'
            || stepId === 'portfolio-overview'
            || stepId === 'financial-goals'
            || stepId === 'networth-chart'
            || stepId === 'quick-expense-fab'
          ) {
            ensureHomeTab();
          } else if (stepId === 'stats-cashflow') {
            if (!state.analytics) state.analytics = {};
            state.analytics.subTab = 'cashflow';
            navigateToTab('analytics');
          } else if (stepId === 'stats-portfolio') {
            if (!state.analytics) state.analytics = {};
            state.analytics.subTab = 'portfolio';
            navigateToTab('analytics');
          } else if (stepId === 'ai-assistant') {
            navigateToTab('ai');
          }
        },
        goToHome: () => {
          state.activeTab = 'overview';
          try {
            window.history.replaceState(buildHistoryState('home', { depth: 0 }), '');
          } catch (err) {}
          renderAll();
          scrollAppToTop();
        }
      });
    }
    initHistoryNavigation();
    setupEvents();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        touchUserActivity(false);
        if (state.auth.user) {
          syncAllWithCloud({ throttled: true, refreshPrices: true, forceRefreshPrices: false });
        } else {
          fetchUsdToIdr(false);
          if (window.AssetJournalStore) {
            if (window.AssetJournalStore.fetchBtcIdrPrice) window.AssetJournalStore.fetchBtcIdrPrice(false);
            if (window.AssetJournalStore.fetchIdxPricesForAsset) window.AssetJournalStore.fetchIdxPricesForAsset(false);
            if (window.AssetJournalStore.fetchUsPricesForAsset) window.AssetJournalStore.fetchUsPricesForAsset(false);
          }
        }
      } else if (document.visibilityState === 'hidden') {
        flushPendingCloudNow();
        if (window.AssetJournalStore && typeof window.AssetJournalStore.flushPendingSync === 'function') {
          window.AssetJournalStore.flushPendingSync();
        }
      }
    });
    window.addEventListener('focus', () => {
      if (state.auth.user) {
        syncAllWithCloud({ throttled: true, refreshPrices: true, forceRefreshPrices: false });
      }
    });
    window.addEventListener('pagehide', () => {
      flushPendingCloudNow();
      if (window.AssetJournalStore && typeof window.AssetJournalStore.flushPendingSync === 'function') {
        window.AssetJournalStore.flushPendingSync();
      }
    });
    document.addEventListener('pointerdown', () => {
      touchUserActivity(false);
    }, { passive: true });
    renderAll();
    fetchUsdToIdr(false);
    if (window.AssetJournalStore && window.AssetJournalStore.fetchBtcIdrPrice) {
      window.AssetJournalStore.fetchBtcIdrPrice(false);
    }
    if (window.AssetJournalStore && window.AssetJournalStore.fetchIdxPricesForAsset) {
      window.AssetJournalStore.fetchIdxPricesForAsset(false);
    }
    if (window.AssetJournalStore && window.AssetJournalStore.fetchUsPricesForAsset) {
      window.AssetJournalStore.fetchUsPricesForAsset(false);
    }
    window.addEventListener('pageshow', (event) => {
      if (event && event.persisted && AppLoader.isVisible() && AppLoader.getMode() === 'oauth-redirect') {
        state.auth.busy = false;
        AppLoader.clearOAuthPendingFlag();
        AppLoader.hide({ revealApp: false, immediate: true });
        if (state.activeTab === 'data') renderDataTab();
      }
      if (event && event.persisted && state.auth.user) {
        syncAllWithCloud({ throttled: true, refreshPrices: true, forceRefreshPrices: false });
      }
    });
    initSupabaseAuth();
    registerSW();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
