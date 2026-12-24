/* ==========================================================================
   GrowFlow — Interactive Onboarding (6-Step Product Tour)
   Clean, minimal fintech floating card (desktop) & bottom sheet (mobile).
   ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_PREFIX = 'growflow_onboarding_done_';

  const STEPS = [
    {
      id: 'initial-assets',
      badge: 'Aset Awal',
      title: '1. Mulai dari Aset Awal',
      description:
        'Catat saldo awal yang kamu miliki saat ini (kas, rekening bank, saham, emas, dll.) agar total kekayaan bersihmu langsung tercatat akurat sejak hari pertama.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/></svg>',
      highlightSelector: '[data-month-card="__initial_assets__"]'
    },
    {
      id: 'monthly-cashflow',
      badge: 'Arus Kas Bulanan',
      title: '2. Atur Arus Kas Bulanan',
      description:
        'Catat pemasukan bulanan, atur pos alokasi anggaran (termasuk dana investasi), dan pantau pengeluaran harianmu dengan rapi di sini.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
      highlightSelector: '#view-cashflow .month-card:not(.initial-assets-card)'
    },
    {
      id: 'portfolio-assets',
      badge: 'Portofolio Multi-Aset',
      title: '3. Pantau Investasi Multi-Aset',
      description:
        'Kelola detail portofoliomu secara terpisah—mulai dari Saham ID, US ETF, Reksa Dana, Emas, hingga Crypto—lengkap dengan bobot alokasi asetmu.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
      highlightSelector: '#view-asset-detail .ad-summary-card'
    },
    {
      id: 'financial-goals',
      badge: 'Target Keuangan',
      title: '4. Pasang Target Keuangan',
      description:
        'Tentukan tujuan finansialmu (dana darurat, properti, dana pensiun, dll.) dan pantau progres serta simulasi pertumbuhannya dari waktu ke waktu.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>',
      highlightSelector: '[data-onboarding-target="goals"]'
    },
    {
      id: 'analytics-calendar',
      badge: 'Kalender & Statistik',
      title: '5. Evaluasi Lewat Visual & Kalender',
      description:
        'Pantau Kalender Arus Kas harian secara visual di sini, lalu buka tab Statistik untuk melihat ringkasan kesehatan keuangan dan tren pengeluaran bulananmu.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
      highlightSelector: '#cf-calendar-card'
    },
    {
      id: 'ai-assistant',
      badge: 'Asisten AI (PRO)',
      title: '6. Tanya Asisten AI GrowFlow',
      description:
        'Butuh evaluasi portofolio atau saran pengelolaan kas? Tanyakan langsung ke Asisten AI GrowFlow yang terhubung dengan data keuanganmu. Semua sudah siap!',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z"/></svg>',
      highlightSelector: '[data-tab="ai"]'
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
    activeHighlightEls: []
  };

  let rootEl = null;
  let keydownBound = false;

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

  function clearHighlight() {
    if (state.activeHighlightEls.length) {
      state.activeHighlightEls.forEach((el) => {
        if (el && el.classList) {
          el.classList.remove('gf-ob-highlight');
        }
      });
      state.activeHighlightEls = [];
    }
  }

  function applyHighlight(step) {
    clearHighlight();
    if (!step || !step.highlightSelector) return;
    requestAnimationFrame(() => {
      const matches = Array.from(document.querySelectorAll(step.highlightSelector));
      if (!matches.length) return;
      matches.forEach((el) => {
        el.classList.add('gf-ob-highlight');
      });
      state.activeHighlightEls = matches;
      if (step.id === 'financial-goals' && matches[0]) {
        try {
          matches[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch (err) {
          matches[0].scrollIntoView();
        }
      }
    });
  }

  function ensureRootEl() {
    if (rootEl && document.body.contains(rootEl)) return rootEl;
    rootEl = document.createElement('div');
    rootEl.id = 'gf-onboarding-root';
    rootEl.className = 'gf-ob-root';
    rootEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(rootEl);

    rootEl.addEventListener('click', (e) => {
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
      } else if (action === 'jump') {
        const idx = Number(btn.dataset.stepIndex);
        if (Number.isInteger(idx) && idx >= 0 && idx < STEPS.length) {
          goTo(idx);
        }
      }
    });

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

    return rootEl;
  }

  function render() {
    const el = ensureRootEl();
    if (!state.active) {
      el.classList.remove('is-open');
      el.setAttribute('aria-hidden', 'true');
      return;
    }

    const total = STEPS.length;
    const step = STEPS[state.stepIndex];
    const isFirst = state.stepIndex === 0;
    const isLast = state.stepIndex === total - 1;
    const progressPct = Math.round(((state.stepIndex + 1) / total) * 100);

    const dotsHtml = STEPS.map((s, idx) => {
      const statusCls = idx === state.stepIndex ? 'is-current' : (idx < state.stepIndex ? 'is-done' : '');
      return `
        <button
          type="button"
          class="gf-ob-dot ${statusCls}"
          data-ob-action="jump"
          data-step-index="${idx}"
          aria-label="Langkah ${idx + 1}: ${ctx.escapeHtml(s.badge)}"
          ${idx === state.stepIndex ? 'aria-current="step"' : ''}
        ></button>
      `;
    }).join('');

    el.innerHTML = `
      <div class="gf-ob-backdrop" aria-hidden="true"></div>
      <div class="gf-ob-card-wrap">
        <div class="gf-ob-card" role="dialog" aria-modal="true" aria-labelledby="gf-ob-title" aria-describedby="gf-ob-desc">
          <div class="gf-ob-sheet-handle" aria-hidden="true"></div>

          <div class="gf-ob-top">
            <div class="gf-ob-step-meta">
              <span class="gf-ob-icon" aria-hidden="true">${step.icon}</span>
              <div class="gf-ob-step-labels">
                <span class="gf-ob-counter tabular">${state.stepIndex + 1} dari ${total}</span>
                <span class="gf-ob-badge">${ctx.escapeHtml(step.badge)}</span>
              </div>
            </div>
            <button type="button" class="gf-ob-skip-btn" data-ob-action="skip">
              Lewati
            </button>
          </div>

          <div class="gf-ob-progress-track" role="progressbar" aria-valuenow="${state.stepIndex + 1}" aria-valuemin="1" aria-valuemax="${total}">
            <div class="gf-ob-progress-fill" style="width:${progressPct}%"></div>
          </div>

          <div class="gf-ob-body" key="${step.id}">
            <h2 id="gf-ob-title" class="gf-ob-title">${ctx.escapeHtml(step.title)}</h2>
            <p id="gf-ob-desc" class="gf-ob-desc">${ctx.escapeHtml(step.description)}</p>
          </div>

          <div class="gf-ob-footer">
            <div class="gf-ob-dots" aria-label="Progres panduan">
              ${dotsHtml}
            </div>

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
      </div>
    `;

    el.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => {
      if (state.active && rootEl) {
        rootEl.classList.add('is-open');
      }
    });
  }

  function navigateForStep(index) {
    const step = STEPS[index];
    if (!step) return;
    if (typeof ctx.closeActiveModal === 'function') {
      ctx.closeActiveModal();
    }
    if (typeof ctx.goToStep === 'function') {
      ctx.goToStep(step.id, index);
    }
    setTimeout(() => {
      if (state.active && state.stepIndex === index) {
        applyHighlight(step);
      }
    }, 80);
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
    if (rootEl) {
      rootEl.classList.remove('is-open');
      rootEl.setAttribute('aria-hidden', 'true');
      setTimeout(() => {
        if (!state.active && rootEl) {
          rootEl.innerHTML = '';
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
    isActive,
    hasCompletedForUser
  };
})(window);
