/* ==========================================================================
   GrowFlow — Interactive Onboarding (16-Step Product Tour)
   Clean, minimal fintech floating card (desktop) & bottom sheet (mobile).
   Backdrop & card wrap are mounted directly on document.body (portal-like)
   with explicit inline z-index layering so highlighted elements never
   cover the guide card.
   ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_PREFIX = 'growflow_onboarding_done_';

  const Z_INDEX = {
    backdrop: '9990',
    highlight: '9995',
    cardWrap: '99999'
  };

  const STEPS = [
    {
      id: 'install-app',
      badge: 'Install Aplikasi',
      title: '1. Install Aplikasi GrowFlow',
      description:
        'Install GrowFlow ke layar utama HP atau laptopmu agar tampil layar penuh seperti aplikasi asli, lebih cepat dibuka, dan tetap bisa diakses saat offline.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
      highlightSelector: ['[data-onboarding-target="install-pwa"]'],
      scrollBlock: 'center'
    },
    {
      id: 'account-cloud',
      badge: 'Akun & Cloud',
      title: '2. Login untuk Sinkronisasi & Fitur PRO',
      description:
        'Masuk dengan akun Google/emailmu agar seluruh data keuangan otomatis tersinkron ke cloud antar perangkat dan membuka akses fitur PRO.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>',
      highlightSelector: ['[data-onboarding-target="account-cloud"]'],
      scrollBlock: 'center'
    },
    {
      id: 'initial-assets',
      badge: 'Aset Awal',
      title: '3. Catat Aset Awal',
      description:
        'Masukkan saldo awal yang kamu miliki saat ini (kas, rekening, saham, emas, dll.) agar total kekayaan bersihmu langsung tercatat akurat sejak hari pertama.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/></svg>',
      highlightSelector: ['[data-month-card="__initial_assets__"]'],
      scrollBlock: 'start'
    },
    {
      id: 'monthly-cashflow',
      badge: 'Arus Kas Bulanan',
      title: '4. Atur Arus Kas Bulanan',
      description:
        'Catat sumber pemasukan bulananmu dan bagi ke dalam pos alokasi dana (investasi, dana darurat, dan target keuangan) dengan rapi di sini.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
      highlightSelector: [
        '[data-onboarding-target="monthly-cashflow"]',
        '#view-cashflow .month-card:not(.initial-assets-card)'
      ],
      scrollBlock: 'start'
    },
    {
      id: 'daily-expenses',
      badge: 'Pengeluaran Harian',
      title: '5. Catat Pengeluaran Harian',
      description:
        'Catat setiap transaksi pengeluaran harianmu agar sisa kas tetap terkontrol dan tidak melebihi anggaran bulanan.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="14" y2="13"/></svg>',
      highlightSelector: [
        '[data-onboarding-target="daily-expenses"]',
        '#view-cashflow .daily-card'
      ],
      scrollBlock: 'center'
    },
    {
      id: 'cashflow-calendar',
      badge: 'Kalender Arus Kas',
      title: '6. Pantau Kalender Arus Kas',
      description:
        'Lihat ringkasan pemasukan, pengeluaran, dan alokasi danamu per tanggal secara visual lewat tampilan kalender interaktif ini.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
      highlightSelector: ['#cf-calendar-card'],
      scrollBlock: 'center'
    },
    {
      id: 'home-networth',
      badge: 'Home • Total Aset',
      title: '7. Ringkasan Total Aset',
      description:
        'Di halaman Home ini kamu bisa langsung memantau total kekayaan bersih dan ringkasan kondisi keuanganmu secara menyeluruh.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
      highlightSelector: [
        '[data-onboarding-target="home-networth"]',
        '#view-overview .hero-card'
      ],
      scrollBlock: 'start'
    },
    {
      id: 'cash-emergency',
      badge: 'Kas & Dana Darurat',
      title: '8. Kelola Kas & Dana Darurat',
      description:
        'Pantau ketersediaan uang tunai, saldo rekening, dan kesiapan dana daruratmu di sini agar keamanan finansial tetap terjaga.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
      highlightSelector: [
        '[data-onboarding-target="cash-emergency"]',
        '[data-onboarding-target="portfolio-card"]'
      ],
      scrollBlock: 'center'
    },
    {
      id: 'portfolio-overview',
      badge: 'Portofolio & Investasi',
      title: '9. Portofolio & Investasi Multi-Aset',
      description:
        'Pantau seluruh aset investasimu secara terpadu di sini—mulai dari Saham ID, US Stock/ETF, RDPU, Emas, hingga Crypto. Ketuk masing-masing aset kapan saja untuk melihat atau mencatat detail transaksinya.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
      highlightSelector: [
        '[data-onboarding-target="portfolio-overview"]',
        '[data-onboarding-target="portfolio-card"]'
      ],
      scrollBlock: 'center'
    },
    {
      id: 'financial-goals',
      badge: 'Target Keuangan',
      title: '10. Pasang Target Keuangan',
      description:
        'Tentukan tujuan finansialmu (gadget, properti, dana pensiun, dll.) dan pantau progres pencapaiannya dari waktu ke waktu.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>',
      highlightSelector: [
        '[data-onboarding-target="goals"]',
        '[data-onboarding-target="portfolio-card"]'
      ],
      scrollBlock: 'center'
    },
    {
      id: 'networth-chart',
      badge: 'Grafik Kekayaan',
      title: '11. Grafik Pertumbuhan Kekayaan',
      description:
        'Lihat tren pertumbuhan total kekayaanmu dari bulan ke bulan secara visual untuk memantau progres keuangan jangka panjang.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
      highlightSelector: [
        '[data-onboarding-target="networth-chart"]',
        '#view-overview .chart-card'
      ],
      scrollBlock: 'center'
    },
    {
      id: 'quick-expense-fab',
      badge: 'Pengeluaran Cepat',
      title: '12. Catat Pengeluaran Cepat',
      description:
        "Ketuk tombol '+' melayang ini kapan saja untuk langsung mencatat pengeluaran harianmu dari halaman Home hanya dalam satu klik, tanpa perlu berpindah menu.",
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
      highlightSelector: [
        '[data-onboarding-target="quick-expense-fab"]',
        '#home-quick-expense-fab'
      ],
      isFixedTarget: true
    },
    {
      id: 'stats-cashflow',
      badge: 'Statistik • Arus Kas',
      title: '13. Statistik Arus Kas',
      description:
        'Analisis kesehatan arus kasmu secara mendalam: atur periode grafik & rasio, cek ketahanan finansial, perbandingan income vs pengeluaran & alokasi, rasio surplus/saving rate per bulan, hingga top kategori pengeluaran.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
      highlightSelector: [
        '[data-onboarding-target="stats-cashflow"]',
        '#view-analytics .analytics-view-wrap',
        '#view-analytics .pro-paywall-card'
      ],
      highlightSurface: 'slate',
      scrollBlock: 'start'
    },
    {
      id: 'stats-portfolio',
      badge: 'Statistik • Portofolio',
      title: '14. Statistik Portofolio Investasi',
      description:
        'Evaluasi investasimu lewat Alokasi Aset & Profil Risiko, Eksposur Mata Uang (IDR vs USD/Global), Performa Aset (Best & Worst), Grafik Perkembangan Portofolio, Realized P/L & Dividen, serta Simulasi Pertumbuhan Aset.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>',
      highlightSelector: [
        '[data-onboarding-target="stats-portfolio"]',
        '#view-analytics .analytics-view-wrap',
        '#view-analytics .pro-paywall-card'
      ],
      highlightSurface: 'slate',
      scrollBlock: 'start'
    },
    {
      id: 'trash-history',
      badge: 'Sampah & Pemulihan',
      title: '15. Sampah (Riwayat Hapus)',
      description:
        'Tidak sengaja menghapus transaksi atau bulan Cashflow? Tenang, kamu bisa memulihkannya kembali di sini (menyimpan hingga 30 riwayat hapus terakhir).',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>',
      highlightSelector: ['[data-onboarding-target="trash-history"]'],
      scrollBlock: 'center'
    },
    {
      id: 'ai-assistant',
      badge: 'GrowFlow AI',
      title: '16. Tanya GrowFlow AI',
      description:
        'Butuh evaluasi portofolio atau saran pengelolaan keuangan? Tanyakan langsung ke GrowFlow AI yang sudah terhubung dengan data keuanganmu. Semua sudah siap!',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z"/></svg>',
      highlightSelector: ['#view-ai .ai-chat-shell', '#view-ai'],
      highlightSurface: 'slate',
      scrollBlock: 'start'
    }
  ];

  let ctx = {
    getUser: () => null,
    closeActiveModal: () => {},
    goToStep: () => {},
    goToHome: () => {},
    escapeHtml: (str) => String(str || '')
  };

  let state = {
    active: false,
    stepIndex: 0,
    isReplay: false,
    activeHighlightEntries: []
  };

  let backdropEl = null;
  let cardWrapEl = null;
  let keydownBound = false;
  let highlightTimer = null;

  function getStorageKey(userId) {
    return `${STORAGE_PREFIX}${userId || 'guest'}`;
  }

  function hasCompletedForUser(userId) {
    if (!userId) return true;
    try {
      return localStorage.getItem(getStorageKey(userId)) === '1';
    } catch (err) {
      return false;
    }
  }

  function markCompletedForCurrentUser() {
    const user = typeof ctx.getUser === 'function' ? ctx.getUser() : null;
    if (!user || !user.id) return;
    try {
      localStorage.setItem(getStorageKey(user.id), '1');
    } catch (err) {
      // ignore storage errors
    }
  }

  function resetCompletion() {
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key && key.indexOf(STORAGE_PREFIX) === 0) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch (err) {
      // ignore storage errors
    }
  }

  // Reset onboarding status whenever the PWA is newly installed / reinstalled
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('appinstalled', () => {
      resetCompletion();
    });
  }

  function isTransparentBackground(el) {
    if (!el || !window.getComputedStyle) return false;
    const bg = String(window.getComputedStyle(el).backgroundColor || '').trim().toLowerCase();
    if (!bg || bg === 'transparent') return true;
    const rgbaMatch = bg.match(/^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9.]+)\s*\)$/);
    if (rgbaMatch && parseFloat(rgbaMatch[1]) < 0.05) return true;
    return false;
  }

  function resolveHighlightMatches(step) {
    if (!step || !step.highlightSelector) return [];
    const selectors = Array.isArray(step.highlightSelector)
      ? step.highlightSelector
      : [step.highlightSelector];
    for (let i = 0; i < selectors.length; i += 1) {
      const sel = selectors[i];
      if (!sel) continue;
      const found = Array.from(document.querySelectorAll(sel));
      if (found.length) return found;
    }
    return [];
  }

  function clearHighlight() {
    if (highlightTimer) {
      clearTimeout(highlightTimer);
      highlightTimer = null;
    }
    if (state.activeHighlightEntries.length) {
      state.activeHighlightEntries.forEach(({
        el,
        prevZIndex,
        prevPosition,
        prevScrollMarginTop,
        prevScrollMarginBottom
      }) => {
        if (!el) return;
        if (el.classList) {
          el.classList.remove(
            'gf-ob-highlight',
            'gf-ob-highlight-surface',
            'gf-ob-highlight-surface-slate'
          );
        }
        el.style.zIndex = prevZIndex;
        el.style.position = prevPosition;
        el.style.scrollMarginTop = prevScrollMarginTop;
        el.style.scrollMarginBottom = prevScrollMarginBottom;
      });
      state.activeHighlightEntries = [];
    }
  }

  function getScrollMetrics() {
    const se = document.scrollingElement || document.documentElement;
    const body = document.body;
    const scrollY = Math.max(
      window.scrollY || 0,
      window.pageYOffset || 0,
      se ? se.scrollTop : 0,
      body ? body.scrollTop : 0
    );
    const docH = Math.max(
      se ? se.scrollHeight : 0,
      document.documentElement ? document.documentElement.scrollHeight : 0,
      body ? body.scrollHeight : 0
    );
    const vh = window.innerHeight || (se ? se.clientHeight : 800) || 800;
    return { scrollY, docH, vh };
  }

  function getVisibleHeaderHeight() {
    const header = document.querySelector('.app-header');
    if (!header) return 0;
    const style = window.getComputedStyle ? window.getComputedStyle(header) : null;
    if (style && (style.display === 'none' || style.visibility === 'hidden')) return 0;
    return Math.round(header.getBoundingClientRect().height || 0);
  }

  function updateMobileCardPlacementAndScroll(primary, step) {
    if (!primary || !cardWrapEl) return;
    const isMobile = window.innerWidth < 768;
    const headerH = getVisibleHeaderHeight();

    if (step && step.isFixedTarget) {
      cardWrapEl.classList.toggle('is-top', isMobile);
      cardWrapEl.classList.toggle('is-above-fab', !isMobile);
      return;
    }

    cardWrapEl.classList.remove('is-above-fab');

    if (!isMobile) {
      cardWrapEl.classList.remove('is-top');
      primary.style.scrollMarginTop = `${headerH + 20}px`;
      if (typeof primary.scrollIntoView === 'function') {
        const block = (step && step.scrollBlock) || 'center';
        try {
          primary.scrollIntoView({ behavior: 'smooth', block, inline: 'nearest' });
        } catch (err) {
          primary.scrollIntoView();
        }
      }
      return;
    }

    const { scrollY, docH, vh } = getScrollMetrics();
    const cardEl = cardWrapEl.querySelector('.gf-ob-card');
    const cardH = cardEl ? Math.max(cardEl.getBoundingClientRect().height, 220) : 260;
    const rect = primary.getBoundingClientRect();
    const absTop = rect.top + scrollY;
    const absBottom = rect.bottom + scrollY;
    const spaceBelowInDoc = Math.max(0, docH - absBottom);

    // Flip the mobile guide card to the top when the highlighted target sits
    // near the bottom of the page so the bottom sheet never covers it.
    const shouldPlaceTop = spaceBelowInDoc < (cardH + 40) && absTop > (cardH + 24);
    cardWrapEl.classList.toggle('is-top', shouldPlaceTop);

    let block = 'start';
    if (shouldPlaceTop) {
      const safeTop = cardH + 28;
      const safeBottom = 96;
      primary.style.scrollMarginTop = `${safeTop}px`;
      primary.style.scrollMarginBottom = `${safeBottom}px`;
      const availableH = Math.max(120, vh - safeTop - safeBottom);
      block = rect.height <= availableH ? 'end' : 'start';
    } else {
      primary.style.scrollMarginTop = `${headerH + 18}px`;
      primary.style.scrollMarginBottom = `${cardH + 28}px`;
      block = 'start';
    }

    // Use native scrollIntoView so Samsung Internet, Android Chrome, and iOS Safari
    // always scroll whichever element is the active scroll container.
    if (typeof primary.scrollIntoView === 'function') {
      try {
        primary.scrollIntoView({ behavior: 'smooth', block, inline: 'nearest' });
      } catch (err) {
        primary.scrollIntoView();
      }
    }
  }

  function applyHighlight(step) {
    clearHighlight();
    if (!step || !step.highlightSelector) return;
    requestAnimationFrame(() => {
      if (!state.active) return;
      const matches = resolveHighlightMatches(step);
      if (!matches.length) return;
      state.activeHighlightEntries = matches.map((el) => {
        const entry = {
          el,
          prevZIndex: el.style.zIndex,
          prevPosition: el.style.position,
          prevScrollMarginTop: el.style.scrollMarginTop,
          prevScrollMarginBottom: el.style.scrollMarginBottom
        };
        const transparentBg = isTransparentBackground(el);
        el.classList.add('gf-ob-highlight');
        if (transparentBg) {
          el.classList.add(
            step.highlightSurface === 'slate'
              ? 'gf-ob-highlight-surface-slate'
              : 'gf-ob-highlight-surface'
          );
        }
        el.style.zIndex = Z_INDEX.highlight;
        const computedPos = window.getComputedStyle ? window.getComputedStyle(el).position : '';
        if (!computedPos || computedPos === 'static') {
          el.style.position = 'relative';
        }
        return entry;
      });

      const primary = matches[0];
      if (primary) {
        updateMobileCardPlacementAndScroll(primary, step);
      }
    });
  }

  function ensurePortalEls() {
    if (!backdropEl || !document.body.contains(backdropEl)) {
      backdropEl = document.createElement('div');
      backdropEl.id = 'gf-onboarding-backdrop';
      backdropEl.className = 'gf-ob-backdrop';
      backdropEl.setAttribute('aria-hidden', 'true');
      backdropEl.style.position = 'fixed';
      backdropEl.style.inset = '0';
      backdropEl.style.zIndex = Z_INDEX.backdrop;
      document.body.appendChild(backdropEl);
    }

    if (!cardWrapEl || !document.body.contains(cardWrapEl)) {
      cardWrapEl = document.createElement('div');
      cardWrapEl.id = 'gf-onboarding-card-wrap';
      cardWrapEl.className = 'gf-ob-card-wrap';
      cardWrapEl.setAttribute('aria-hidden', 'true');
      cardWrapEl.style.position = 'fixed';
      cardWrapEl.style.inset = '0';
      cardWrapEl.style.zIndex = Z_INDEX.cardWrap;
      document.body.appendChild(cardWrapEl);

      cardWrapEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-ob-action]');
        if (!btn) return;
        const action = btn.dataset.obAction;
        if (action === 'skip') {
          finish({ goHome: false });
        } else if (action === 'prev') {
          goTo(state.stepIndex - 1);
        } else if (action === 'next') {
          if (state.stepIndex >= STEPS.length - 1) {
            finish({ goHome: true });
          } else {
            goTo(state.stepIndex + 1);
          }
        }
      });
    } else {
      // Keep card wrap as the very last child of document.body with highest inline z-index
      backdropEl.style.zIndex = Z_INDEX.backdrop;
      cardWrapEl.style.zIndex = Z_INDEX.cardWrap;
      if (document.body.lastElementChild !== cardWrapEl) {
        document.body.appendChild(cardWrapEl);
      }
    }

    if (!keydownBound) {
      keydownBound = true;
      document.addEventListener('keydown', (e) => {
        if (!state.active) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          finish({ goHome: false });
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (state.stepIndex >= STEPS.length - 1) {
            finish({ goHome: true });
          } else {
            goTo(state.stepIndex + 1);
          }
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (state.stepIndex > 0) {
            goTo(state.stepIndex - 1);
          }
        }
      });
    }

    return { backdropEl, cardWrapEl };
  }

  function render() {
    const { backdropEl: bg, cardWrapEl: wrap } = ensurePortalEls();
    if (!state.active) {
      bg.classList.remove('is-open');
      wrap.classList.remove('is-open');
      bg.setAttribute('aria-hidden', 'true');
      wrap.setAttribute('aria-hidden', 'true');
      return;
    }

    const total = STEPS.length;
    const step = STEPS[state.stepIndex];
    const isFirst = state.stepIndex === 0;
    const isLast = state.stepIndex === total - 1;
    const progressPct = Math.round(((state.stepIndex + 1) / total) * 100);

    wrap.innerHTML = `
      <div class="gf-ob-card" role="dialog" aria-modal="true" aria-labelledby="gf-ob-title" aria-describedby="gf-ob-desc" style="z-index:${Z_INDEX.cardWrap}">
        <div class="gf-ob-sheet-handle" aria-hidden="true"></div>

        <div class="gf-ob-progress-track" role="progressbar" aria-label="Progres panduan" aria-valuenow="${state.stepIndex + 1}" aria-valuemin="1" aria-valuemax="${total}">
          <div class="gf-ob-progress-fill" style="width:${progressPct}%"></div>
        </div>

        <div class="gf-ob-top">
          <div class="gf-ob-step-meta">
            <span class="gf-ob-icon" aria-hidden="true">${step.icon}</span>
            <div class="gf-ob-step-labels">
              <span class="gf-ob-counter tabular">${state.stepIndex + 1} / ${total}</span>
              <span class="gf-ob-badge">${ctx.escapeHtml(step.badge)}</span>
            </div>
          </div>
          <button type="button" class="gf-ob-skip-btn" data-ob-action="skip">
            Lewati
          </button>
        </div>

        <div class="gf-ob-body" data-step-id="${step.id}">
          <h2 id="gf-ob-title" class="gf-ob-title">${ctx.escapeHtml(step.title)}</h2>
          <p id="gf-ob-desc" class="gf-ob-desc">${ctx.escapeHtml(step.description)}</p>
        </div>

        <div class="gf-ob-footer">
          <span class="gf-ob-step-pill tabular" aria-live="polite">
            ${state.stepIndex + 1} / ${total}
          </span>

          <div class="gf-ob-actions">
            ${!isFirst ? `
              <button type="button" class="gf-ob-btn-back" data-ob-action="prev">
                Kembali
              </button>
            ` : ''}
            <button type="button" class="gf-ob-btn-next ${isLast ? 'is-finish' : ''}" data-ob-action="next">
              ${isLast
                ? '<span>Mulai Pakai GrowFlow</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>'
                : '<span>Lanjut</span><span class="gf-ob-arrow" aria-hidden="true">&rarr;</span>'}
            </button>
          </div>
        </div>
      </div>
    `;

    bg.setAttribute('aria-hidden', 'false');
    wrap.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => {
      if (state.active && backdropEl && cardWrapEl) {
        backdropEl.classList.add('is-open');
        cardWrapEl.classList.add('is-open');
      }
    });
  }

  function navigateForStep(index) {
    const step = STEPS[index];
    if (!step) return;
    clearHighlight();
    if (typeof ctx.closeActiveModal === 'function') {
      ctx.closeActiveModal();
    }
    if (typeof ctx.goToStep === 'function') {
      ctx.goToStep(step.id, index);
    }
    highlightTimer = setTimeout(() => {
      if (state.active && state.stepIndex === index) {
        applyHighlight(step);
      }
    }, 90);
  }

  function goTo(index) {
    if (!state.active) return;
    const clamped = Math.max(0, Math.min(STEPS.length - 1, index));
    state.stepIndex = clamped;
    navigateForStep(clamped);
    render();
  }

  function start(opts = {}) {
    state.active = true;
    state.stepIndex = 0;
    state.isReplay = Boolean(opts.isReplay);
    document.body.classList.add('gf-onboarding-active');
    navigateForStep(0);
    render();
  }

  function finish(opts = {}) {
    const goHome = Boolean(opts.goHome);
    markCompletedForCurrentUser();
    state.active = false;
    clearHighlight();
    document.body.classList.remove('gf-onboarding-active');
    if (backdropEl) {
      backdropEl.classList.remove('is-open');
      backdropEl.setAttribute('aria-hidden', 'true');
    }
    if (cardWrapEl) {
      cardWrapEl.classList.remove('is-open', 'is-top', 'is-above-fab');
      cardWrapEl.setAttribute('aria-hidden', 'true');
      setTimeout(() => {
        if (!state.active && cardWrapEl) {
          cardWrapEl.innerHTML = '';
        }
      }, 260);
    }
    if (goHome && typeof ctx.goToHome === 'function') {
      ctx.goToHome();
    }
  }

  function maybeStartForUser(user) {
    if (!user || !user.id) return;
    if (state.active) return;
    if (hasCompletedForUser(user.id)) return;

    const launch = () => {
      if (state.active) return;
      const curUser = typeof ctx.getUser === 'function' ? ctx.getUser() : null;
      if (!curUser || curUser.id !== user.id) return;
      if (hasCompletedForUser(user.id)) return;
      start({ isReplay: false });
    };

    // Wait until splash screen (if still visible) finishes fading out
    const splash = document.getElementById('splash-screen');
    if (splash && !splash.classList.contains('is-hidden')) {
      setTimeout(launch, 650);
    } else {
      setTimeout(launch, 280);
    }
  }

  function isActive() {
    return Boolean(state.active);
  }

  function init(options = {}) {
    ctx = { ...ctx, ...options };
  }

  global.GrowFlowOnboarding = {
    init,
    start,
    finish,
    maybeStartForUser,
    resetCompletion,
    isActive,
    hasCompletedForUser
  };
})(window);
