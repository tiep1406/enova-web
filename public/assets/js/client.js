import {calculateSolar, calculateSolarDetailed, CUSTOMER_SEGMENTS, SYSTEM_TYPES, ROOF_TYPES} from './calculator.mjs';

const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));
const number = (n, digits=0) => new Intl.NumberFormat('vi-VN', {maximumFractionDigits: digits}).format(n);
const escapeHtml = str => String(str || '').replace(/[&<>'"]/g, tag => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  "'": '&#39;',
  '"': '&quot;'
}[tag] || tag));
function simplify(value) {
  return String(value || '')
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}
if (typeof window !== 'undefined') {
  window.escapeHtml = escapeHtml;
  window.simplify = simplify;
}
if (typeof globalThis !== 'undefined') {
  globalThis.simplify = simplify;
}

// ================= SOLAR IN-APP LUXURY DIALOG (THAY THẾ HOÀN TOÀN WINDOW.ALERT & CONFIRM) =================
function getSolarDialogElements() {
  const backdrop = $('#solar-dialog-backdrop');
  if (!backdrop) return null;
  return {
    backdrop,
    card: backdrop.querySelector('.solar-dialog-card'),
    icon: $('#solar-dialog-icon'),
    title: $('#solar-dialog-title'),
    subtitle: $('#solar-dialog-subtitle'),
    message: $('#solar-dialog-message'),
    actions: $('#solar-dialog-actions'),
    btnConfirm: $('#solar-dialog-btn-confirm'),
    btnCancel: $('#solar-dialog-btn-cancel'),
    btnClose: $('#solar-dialog-btn-close')
  };
}

window.solarConfirm = function(message, options = {}) {
  return new Promise((resolve) => {
    const els = getSolarDialogElements();
    if (!els) {
      resolve(true);
      return;
    }

    const {
      title = 'Xác Nhận Hành Động',
      subtitle = 'ENOVA • Hệ Thống Quản Trị & Khách Hàng',
      confirmText = 'Đồng Ý',
      cancelText = 'Hủy Bỏ',
      type = 'question'
    } = options;

    if (els.title) els.title.textContent = title;
    if (els.subtitle) els.subtitle.textContent = subtitle;
    if (els.message) {
      els.message.innerHTML = typeof message === 'string'
        ? message.replace(/\n/g, '<br/>')
        : String(message);
    }

    if (els.icon) {
      if (type === 'danger') {
        els.icon.textContent = '🗑️';
        els.icon.style.borderColor = '#ef4444';
        els.icon.style.background = 'rgba(239, 68, 68, 0.15)';
      } else if (type === 'warning') {
        els.icon.textContent = '⚠️';
        els.icon.style.borderColor = '#f59e0b';
        els.icon.style.background = 'rgba(245, 158, 11, 0.15)';
      } else {
        els.icon.textContent = '⚡';
        els.icon.style.borderColor = '#d4af37';
        els.icon.style.background = 'rgba(212, 175, 55, 0.15)';
      }
    }

    if (els.btnConfirm) {
      els.btnConfirm.textContent = confirmText;
      els.btnConfirm.className = (type === 'danger') ? 'btn btn-danger' : 'btn btn-emerald';
      els.btnConfirm.hidden = false;
    }

    if (els.btnCancel) {
      els.btnCancel.textContent = cancelText;
      els.btnCancel.hidden = false;
    }

    function cleanUp(result) {
      els.backdrop.hidden = true;
      document.removeEventListener('keydown', keyHandler);
      resolve(result);
    }

    function keyHandler(e) {
      if (e.key === 'Escape') cleanUp(false);
      else if (e.key === 'Enter') cleanUp(true);
    }

    els.btnConfirm.onclick = () => cleanUp(true);
    els.btnCancel.onclick = () => cleanUp(false);
    if (els.btnClose) els.btnClose.onclick = () => cleanUp(false);

    document.addEventListener('keydown', keyHandler);
    els.backdrop.hidden = false;
    els.btnConfirm.focus();
  });
};

window.solarAlert = function(message, options = {}) {
  return new Promise((resolve) => {
    const els = getSolarDialogElements();
    if (!els) {
      resolve();
      return;
    }

    const {
      title = 'Thông Báo',
      subtitle = 'ENOVA • Thông Tin Hệ Thống',
      okText = 'Đã Hiểu',
      type = 'info'
    } = options;

    if (els.title) els.title.textContent = title;
    if (els.subtitle) els.subtitle.textContent = subtitle;
    if (els.message) {
      els.message.innerHTML = typeof message === 'string'
        ? message.replace(/\n/g, '<br/>')
        : String(message);
    }

    if (els.icon) {
      const msgStr = typeof message === 'string' ? message : '';
      if (type === 'success' || msgStr.includes('✓') || msgStr.includes('thành công') || msgStr.includes('🎉') || msgStr.includes('✨')) {
        els.icon.textContent = '✅';
        els.icon.style.borderColor = '#10b981';
        els.icon.style.background = 'rgba(16, 185, 129, 0.15)';
      } else if (type === 'danger' || msgStr.includes('Lỗi') || msgStr.includes('Không thể') || msgStr.includes('CẢNH BÁO')) {
        els.icon.textContent = '❌';
        els.icon.style.borderColor = '#ef4444';
        els.icon.style.background = 'rgba(239, 68, 68, 0.15)';
      } else {
        els.icon.textContent = '⚡';
        els.icon.style.borderColor = '#d4af37';
        els.icon.style.background = 'rgba(212, 175, 55, 0.15)';
      }
    }

    if (els.btnConfirm) {
      els.btnConfirm.textContent = okText;
      els.btnConfirm.className = 'btn btn-emerald';
      els.btnConfirm.hidden = false;
    }

    if (els.btnCancel) {
      els.btnCancel.hidden = true;
    }

    function cleanUp() {
      els.backdrop.hidden = true;
      document.removeEventListener('keydown', keyHandler);
      resolve();
    }

    function keyHandler(e) {
      if (e.key === 'Escape' || e.key === 'Enter') cleanUp();
    }

    els.btnConfirm.onclick = () => cleanUp();
    if (els.btnClose) els.btnClose.onclick = () => cleanUp();

    document.addEventListener('keydown', keyHandler);
    els.backdrop.hidden = false;
    els.btnConfirm.focus();
  });
};

// Global override for window.alert
window.alert = function(msg) {
  return window.solarAlert(msg);
};


// ================= MOBILE DRAWER MENU =================
const menuToggle = $('[data-menu-toggle]');
const mobileDrawer = $('#mobile-drawer');
const drawerCloseBtns = $$('[data-drawer-close]');

function toggleDrawer(open) {
  if (!mobileDrawer) return;
  const show = typeof open === 'boolean' ? open : mobileDrawer.hidden;
  mobileDrawer.hidden = !show;
  document.body.style.overflow = show ? 'hidden' : '';
  if (menuToggle) {
    menuToggle.setAttribute('aria-expanded', String(show));
    menuToggle.setAttribute('aria-label', show ? 'Đóng menu' : 'Mở menu');
    menuToggle.classList.toggle('is-open', show);
  }
}

if (menuToggle && mobileDrawer) {
  menuToggle.addEventListener('click', () => toggleDrawer());
  drawerCloseBtns.forEach(btn => btn.addEventListener('click', () => toggleDrawer(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') toggleDrawer(false); });
}

// Accordion menu con trên Mobile Drawer (Mở/Đóng danh mục con mượt mà)
$$('[data-sub-toggle]').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const targetId = btn.dataset.subToggle;
    const subMenu = targetId ? document.getElementById(targetId) : btn.closest('.drawer-nav-group')?.querySelector('.drawer-sub');
    if (!subMenu) return;
    const willOpen = subMenu.hidden;
    subMenu.hidden = !willOpen;
    btn.setAttribute('aria-expanded', String(willOpen));
    btn.classList.toggle('open', willOpen);
  });
});

// ================= COOKIE BANNER =================
const cookieBanner = $('[data-cookie-banner]');
if (cookieBanner && !localStorage.getItem('sdx_cookie_choice')) {
  cookieBanner.hidden = false;
}
$$('[data-cookie-choice]').forEach(btn => btn.addEventListener('click', () => {
  localStorage.setItem('sdx_cookie_choice', btn.dataset.cookieChoice);
  if (cookieBanner) cookieBanner.hidden = true;
}));

// ================= BỘ LỌC DỰ ÁN =================
const projectButtons = $$('[data-project-filter]');
projectButtons.forEach(btn => btn.addEventListener('click', () => {
  const active = btn.dataset.projectFilter;
  projectButtons.forEach(b => b.classList.toggle('active', b === btn));
  let shown = 0;
  $$('.project-tile').forEach(card => {
    const match = active === 'Tất cả' || card.dataset.projectType === active;
    card.hidden = !match;
    if (match) shown++;
  });
  const empty = $('#projects-empty');
  if (empty) empty.hidden = !!shown;
}));

// ================= BỘ LỌC SẢN PHẨM THÔNG MINH =================
const productButtons = $$('[data-product-filter]');
const productSearch = $('[data-product-search]');
const clearSearchBtn = $('#catalog-search-clear');
const quickTagBtns = $$('[data-quick-filter]');
const resetFiltersBtn = $('#btn-reset-filters');
const countNumEl = $('#catalog-count-num');
let activeGroup = 'Tất cả';
let activeQuickFilter = 'all';

function filterProducts() {
  const search = simplify(productSearch?.value || '').trim();
  if (clearSearchBtn) {
    clearSearchBtn.classList.toggle('visible', search.length > 0);
  }
  let shown = 0;
  $$('.product-tile').forEach(card => {
    const matchGroup = activeGroup === 'Tất cả' || card.dataset.productType === activeGroup;
    const matchText = !search || simplify(card.dataset.productName || '').includes(search) || simplify(card.textContent || '').includes(search);
    let matchQuick = true;
    if (activeQuickFilter === 'fixed-price') {
      matchQuick = card.dataset.hasPrice === 'true';
    } else if (activeQuickFilter === 'has-video') {
      matchQuick = card.dataset.hasVideo === 'true';
    }
    const isVisible = matchGroup && matchText && matchQuick;
    card.hidden = !isVisible;
    if (isVisible) shown++;
  });
  if (countNumEl) countNumEl.textContent = shown;
  const empty = $('#products-empty');
  if (empty) empty.hidden = shown > 0;
}

productButtons.forEach(btn => btn.addEventListener('click', () => {
  activeGroup = btn.dataset.productFilter;
  productButtons.forEach(b => b.classList.toggle('active', b === btn));
  filterProducts();
}));

quickTagBtns.forEach(btn => btn.addEventListener('click', () => {
  activeQuickFilter = btn.dataset.quickFilter;
  quickTagBtns.forEach(b => b.classList.toggle('active', b === btn));
  filterProducts();
}));

if (clearSearchBtn) {
  clearSearchBtn.addEventListener('click', () => {
    if (productSearch) {
      productSearch.value = '';
      productSearch.focus();
    }
    filterProducts();
  });
}

if (resetFiltersBtn) {
  resetFiltersBtn.addEventListener('click', () => {
    if (productSearch) productSearch.value = '';
    activeGroup = 'Tất cả';
    activeQuickFilter = 'all';
    productButtons.forEach(b => b.classList.toggle('active', b.dataset.productFilter === 'Tất cả'));
    quickTagBtns.forEach(b => b.classList.toggle('active', b.dataset.quickFilter === 'all'));
    filterProducts();
  });
}

productSearch?.addEventListener('input', filterProducts);

// ================= CHI TIẾT SẢN PHẨM: ĐỔI ẢNH GALLERY =================
document.addEventListener('click', e => {
  const thumb = e.target.closest('.detail-gallery-thumb');
  if (!thumb) return;
  const fullSrc = thumb.dataset.fullSrc;
  const mainImg = $('#product-main-view-img');
  if (mainImg && fullSrc) {
    mainImg.src = fullSrc;
    $$('.detail-gallery-thumb').forEach(t => {
      t.classList.toggle('active', t === thumb);
      t.style.borderColor = t === thumb ? '#10b981' : '#e2e8f0';
    });
  }
});

// ================= CÔNG CỤ TÍNH TIẾT KIỆM (Desktop & Mobile - Trang Chủ) =================
const calc = $('.home-calc-form[data-calculator]');
const billInput = $('#calc-bill-input');
const roofSlider = $('#calc-roof-slider');
const roofValBadge = $('#roof-val-badge');
const btnSub = $('[data-step-sub]');
const btnAdd = $('[data-step-add]');

function runDesktopCalc() {
  if (!calc) return;
  const d = new FormData(calc);
  const bill = Number(d.get('bill') || 3000000);
  const roof = Number(d.get('roof') || 50);
  const tariff = Number(d.get('tariff') || 2600);
  const dayShare = Number(d.get('dayShare') || 65);

  try {
    const result = calculateSolar({bill, tariff, roof, dayShare});
    const out = (key, val) => {
      const el = $('[data-result="' + key + '"]');
      if (el) el.innerHTML = val;
    };
    out('saving', '~ ' + number(result.saving) + ' <span class="unit">VND</span>');
    out('savingPercent', '~ ' + (result.savingPercent || Math.round((result.saving / bill) * 100)) + '%');
    out('capacity', 'khoảng ' + number(result.capacity, 1) + ' kWp');
    out('co2', '~ ' + (result.co2 || Number((result.generation * 12 * 0.72 / 1000).toFixed(1))) + ' tấn');
    out('generation', number(result.generation) + ' kWh');
    out('selfUse', number(result.selfUse) + ' kWh');
  } catch (err) {
    console.warn('Lỗi tính toán:', err);
  }
}

if (calc) {
  calc.addEventListener('submit', e => { e.preventDefault(); runDesktopCalc(); });
  calc.addEventListener('input', () => {
    if (roofSlider && roofValBadge) roofValBadge.textContent = roofSlider.value + ' m²';
    const daylightOut = $('#daylight-value');
    if (daylightOut && calc.elements.dayShare) daylightOut.textContent = calc.elements.dayShare.value + '%';
    runDesktopCalc();
  });

  if (btnSub && billInput) {
    btnSub.addEventListener('click', () => {
      const cur = Number(billInput.value || 3000000);
      billInput.value = Math.max(500000, cur - 500000);
      runDesktopCalc();
    });
  }
  if (btnAdd && billInput) {
    btnAdd.addEventListener('click', () => {
      const cur = Number(billInput.value || 3000000);
      billInput.value = cur + 500000;
      runDesktopCalc();
    });
  }

  runDesktopCalc();
}

// Mobile Calculator Wizard 3 bước (Hình 2 Screen 2)
const mobileCalc = $('[data-mobile-calc]');
if (mobileCalc) {
  let selectedBill = 3000000;
  let selectedRoof = 40;

  function updateMobileResult() {
    try {
      const res = calculateSolar({bill: selectedBill, tariff: 2600, roof: selectedRoof, dayShare: 65});
      const resSaving = $('[data-mobile-res-saving]');
      const resCap = $('[data-mobile-res-cap]');
      if (resSaving) resSaving.textContent = 'Tiết kiệm: ~' + number(resSaving ? res.saving : 1800000) + ' đ/tháng';
      if (resCap) resCap.textContent = 'Hệ: ~' + number(res.capacity, 1) + ' kWp';
    } catch (e) {
      console.warn(e);
    }
  }

  $$('[data-opt-bill] .opt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('[data-opt-bill] .opt-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedBill = Number(btn.dataset.val || 3000000);
      updateMobileResult();
    });
  });

  $$('[data-opt-type] .type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('[data-opt-type] .type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  $$('[data-opt-roof] .roof-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('[data-opt-roof] .roof-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedRoof = Number(btn.dataset.roof || 40);
      updateMobileResult();
    });
  });

  updateMobileResult();
}

// ================= TRANG TÍNH TOÁN & DỰ TOÁN BÁO GIÁ ĐIỆN MẶT TRỜI (QUOTE STUDIO) =================
(function initClientQuoteStudio() {
  const form = $('#quote-studio-form');
  if (!form) return;

  const state = {
    segment: 'family',
    systemType: 'ongrid',
    roofType: 'ton',
    bill: 3000000,
    roof: 50,
    dayShare: 65,
    quoteId: `SDX-2026-Q${Math.floor(1000 + Math.random() * 9000)}`
  };

  function renderQuote() {
    try {
      const currentResult = calculateSolarDetailed(state);

      // 1. Dash Header
      const codeEl = $('#quote-dash-code');
      if (codeEl) codeEl.textContent = `MÃ DỰ TOÁN: ${currentResult.quoteId}`;

      // 2. Bill display & badges
      const billDisp = $('#quote-bill-display');
      if (billDisp) billDisp.textContent = `${number(currentResult.monthlyBill)} VNĐ`;
      const roofBadge = $('#quote-roof-badge');
      if (roofBadge) roofBadge.textContent = `${state.roof} m²`;
      const dayBadge = $('#quote-dayshare-badge');
      if (dayBadge) dayBadge.textContent = `${state.dayShare}%`;

      // 3. 4 Golden Metrics
      const capEl = $('#res-disp-cap');
      if (capEl) capEl.textContent = `${currentResult.capacity} kWp`;
      const panelsEl = $('#res-disp-panels');
      if (panelsEl) panelsEl.textContent = `${currentResult.panelCount} tấm TOPCon 620W N-Type 2 Mặt Kính`;
      const roofEl = $('#res-disp-roof');
      if (roofEl) roofEl.textContent = `${currentResult.roofRequired} m²`;
      const savingEl = $('#res-disp-saving');
      if (savingEl) savingEl.textContent = `${number(currentResult.saving)} đ`;
      const savingYrEl = $('#res-disp-saving-yr');
      if (savingYrEl) savingYrEl.textContent = `~ ${number(currentResult.savingYear)} đ/năm`;
      const paybackEl = $('#res-disp-payback');
      if (paybackEl) paybackEl.textContent = `${currentResult.paybackYears} Năm`;

      // 4. Equipment models
      const panelModelEl = $('#res-disp-panel-model');
      if (panelModelEl) panelModelEl.textContent = currentResult.panelModel || 'Canadian Solar / Jinko N-Type TOPCon 620W Hai Mặt Kính (BH 30 năm)';
      const invModelEl = $('#res-disp-inverter-model');
      if (invModelEl) invModelEl.textContent = currentResult.inverterModel;
      const batModelEl = $('#res-disp-battery-model');
      if (batModelEl) batModelEl.textContent = currentResult.batteryModel;

      // 5. Total investment
      const totInvestEl = $('#res-disp-total-invest');
      if (totInvestEl) {
        const minInv = Math.round(currentResult.totalInvestment * 0.95 / 1000000) * 1000000;
        const maxInv = Math.round(currentResult.totalInvestment * 1.05 / 1000000) * 1000000;
        totInvestEl.textContent = `${number(minInv)} – ${number(maxInv)} VNĐ`;
      }
    } catch (err) {
      console.warn('Lỗi tính toán Quote Studio:', err);
    }
  }

  // Segment Buttons
  $$('[data-quote-seg]').forEach(btn => {
    btn.addEventListener('click', () => {
      const segId = btn.dataset.quoteSeg;
      if (!segId || !CUSTOMER_SEGMENTS[segId]) return;
      $$('[data-quote-seg]').forEach(b => b.classList.toggle('active', b === btn));
      const seg = CUSTOMER_SEGMENTS[segId];
      state.segment = segId;
      state.systemType = seg.defaultSystem;
      state.bill = seg.defaultBill;
      state.roof = seg.roofDefault;
      state.dayShare = seg.dayShare;

      const billIn = $('#quote-bill-input');
      if (billIn) billIn.value = state.bill;
      const roofIn = $('#quote-roof-slider');
      if (roofIn) roofIn.value = state.roof;
      const dayIn = $('#quote-dayshare-slider');
      if (dayIn) dayIn.value = state.dayShare;

      $$('[data-sys-group] [data-sys]').forEach(b => b.classList.toggle('active', b.dataset.sys === state.systemType));
      $$('[data-preset-bill]').forEach(c => c.classList.toggle('active', Number(c.dataset.presetBill) === state.bill));

      renderQuote();
    });
  });

  // System Group
  $$('[data-sys-group] [data-sys]').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('[data-sys-group] [data-sys]').forEach(b => b.classList.toggle('active', b === btn));
      state.systemType = btn.dataset.sys;
      renderQuote();
    });
  });

  // Roof Group
  $$('[data-roof-group] [data-rooftype]').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('[data-roof-group] [data-rooftype]').forEach(b => b.classList.toggle('active', b === btn));
      state.roofType = btn.dataset.rooftype;
      renderQuote();
    });
  });

  // Bill Presets
  $$('[data-preset-bill]').forEach(chip => {
    chip.addEventListener('click', () => {
      $$('[data-preset-bill]').forEach(c => c.classList.toggle('active', c === chip));
      const val = Number(chip.dataset.presetBill);
      state.bill = val;
      const billIn = $('#quote-bill-input');
      if (billIn) billIn.value = val;
      renderQuote();
    });
  });

  // Steppers
  const btnBillSub = $('#btn-bill-sub');
  const btnBillAdd = $('#btn-bill-add');
  const billInput = $('#quote-bill-input');
  if (btnBillSub && billInput) {
    btnBillSub.addEventListener('click', () => {
      const step = state.bill >= 20000000 ? 5000000 : 500000;
      state.bill = Math.max(500000, state.bill - step);
      billInput.value = state.bill;
      renderQuote();
    });
  }
  if (btnBillAdd && billInput) {
    btnBillAdd.addEventListener('click', () => {
      const step = state.bill >= 20000000 ? 5000000 : 500000;
      state.bill = state.bill + step;
      billInput.value = state.bill;
      renderQuote();
    });
  }
  if (billInput) {
    billInput.addEventListener('input', () => {
      const val = parseFloat(String(billInput.value).replace(/[^0-9]/g, '')) || 0;
      state.bill = val;
      renderQuote();
    });
    billInput.addEventListener('change', () => {
      const val = parseFloat(String(billInput.value).replace(/[^0-9]/g, '')) || 3000000;
      state.bill = Math.max(500000, val);
      billInput.value = state.bill;
      renderQuote();
    });
  }

  // Sliders
  const roofSlider = $('#quote-roof-slider');
  if (roofSlider) {
    const handleRoof = () => { state.roof = Number(roofSlider.value); renderQuote(); };
    roofSlider.addEventListener('input', handleRoof);
    roofSlider.addEventListener('change', handleRoof);
  }
  const daySlider = $('#quote-dayshare-slider');
  if (daySlider) {
    const handleDay = () => { state.dayShare = Number(daySlider.value); renderQuote(); };
    daySlider.addEventListener('input', handleDay);
    daySlider.addEventListener('change', handleDay);
  }

  $('#btn-recalc-quote')?.addEventListener('click', () => renderQuote());

  renderQuote();
})();

// ================= LEAD FORM SUBMIT (Hỗ trợ Zalo/Telegram & Chống Spam Bot) =================
$$('[data-lead-form]').forEach(form => {
  const formLoadTime = Date.now();
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const status = $('.form-status', form);
    const button = $('button[type=submit]', form);
    const data = Object.fromEntries(new FormData(form));
    data._ts = formLoadTime;

    if (!form.reportValidity()) return;
    button.disabled = true;
    status.textContent = 'Đang gửi yêu cầu và chuyển tiếp tới kỹ sư...';

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify(data)
      });
      const obj = await res.json();
      if (!res.ok) throw new Error(obj.error || 'Máy chủ không tiếp nhận yêu cầu.');
      status.innerHTML = '✓ Đã tiếp nhận yêu cầu thành công! Kỹ sư ENOVA sẽ liên hệ với bạn trong 15 phút.';
      form.reset();
    } catch (err) {
      status.textContent = 'Chưa gửi được: ' + err.message + ' Bạn có thể gọi trực tiếp hotline 0975 766 069.';
    } finally {
      button.disabled = false;
    }
  });
});

// ================= CHATBOT THÔNG MINH (Chuẩn Hình 2 Screen 3) =================
const floatingModal = $('#floating-chat-modal');

function toggleFloatingChat(open) {
  const modal = $('#floating-chat-modal');
  if (!modal) return;
  const show = typeof open === 'boolean' ? open : modal.hidden;
  modal.hidden = !show;
  if (show) {
    const input = $('#modal-chat-input');
    if (input) setTimeout(() => input.focus(), 80);
  }
}

// Bắt sự kiện click mở/đóng Chatbot toàn diện qua Event Delegation
document.addEventListener('click', (e) => {
  const openTrigger = e.target.closest('[data-open-chat="true"]');
  if (openTrigger) {
    e.preventDefault();
    toggleFloatingChat(true);
    return;
  }
  const closeTrigger = e.target.closest('[data-close-chat="true"]');
  if (closeTrigger) {
    e.preventDefault();
    toggleFloatingChat(false);
    return;
  }
});

function setupChat(shell, thread, form) {
  if (!shell || !thread || !form) return;

  const getTimeString = () => {
    const now = new Date();
    return String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  };

  const addMessage = (body, role, href) => {
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble ' + role;

    if (role === 'bot') {
      try {
        const cleanBody = String(body || '').replace(/<Questionnaire>[\s\S]*?<\/Questionnaire>/gi, '').trim();
        let formatted = escapeHtml(cleanBody);
        formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>');
        formatted = formatted.replace(/^###\s+(.*$)/gim, '<div style="font-weight:700;margin-top:6px;color:#065f46;">$1</div>');
        formatted = formatted.replace(/^##\s+(.*$)/gim, '<div style="font-weight:700;margin-top:6px;color:#065f46;">$1</div>');
        formatted = formatted.replace(/^\*\s+(.*$)/gim, '<div style="padding-left:10px;">• $1</div>');
        formatted = formatted.replace(/\n/g, '<br/>');
        bubble.innerHTML = formatted;
      } catch (fmtErr) {
        bubble.textContent = String(body || '');
      }
    } else {
      bubble.textContent = body;
    }

    const timeSpan = document.createElement('span');
    timeSpan.className = 'chat-time';
    timeSpan.textContent = getTimeString();
    bubble.appendChild(timeSpan);

    if (href && href.startsWith('/')) {
      const link = document.createElement('a');
      link.href = href;
      link.textContent = ' Xem chi tiết ↗';
      link.style.display = 'block';
      link.style.marginTop = '4px';
      bubble.appendChild(link);
    }
    thread.appendChild(bubble);
    scrollThreadToBottom();
    try { bubble.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
    return bubble;
  };

  const scrollThreadToBottom = () => {
    requestAnimationFrame(() => {
      if (thread) {
        thread.scrollTop = thread.scrollHeight + 2000;
        setTimeout(() => { if (thread) thread.scrollTop = thread.scrollHeight + 2000; }, 40);
        setTimeout(() => { if (thread) thread.scrollTop = thread.scrollHeight + 2000; }, 150);
      }
    });
  };

  const showTypingIndicator = () => {
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble bot typing-bubble';
    bubble.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
    thread.appendChild(bubble);
    scrollThreadToBottom();
    return bubble;
  };

  // Tự động nhận diện số điện thoại trong tin nhắn để bắn Lead về Zalo/Telegram
  const detectPhoneAndCaptureLead = async (msg) => {
    const phoneMatch = msg.match(/(0|\+84)[0-9\s.-]{8,14}/);
    if (phoneMatch) {
      const cleanPhone = phoneMatch[0].replace(/[\s.-]/g, '');
      if (cleanPhone.length >= 9) {
        try {
          await fetch('/api/leads', {
            method: 'POST',
            headers: {'content-type': 'application/json'},
            body: JSON.stringify({
              name: 'Khách hàng Chatbot',
              phone: cleanPhone,
              location: '',
              type: 'Tư vấn từ Chatbot AI',
              message: 'Nội dung chat: ' + msg,
              source: 'chatbot_lead',
              consent: 'on'
            })
          });
          return true;
        } catch (e) {
          console.warn('Lead capture error:', e);
        }
      }
    }
    return false;
  };

  const chatHistory = [];
  let isSubmitting = false;

  const submitMessage = async (message) => {
    const content = String(message || '').trim();
    if (!content || isSubmitting) return;
    isSubmitting = true;

    addMessage(content, 'user');
    chatHistory.push({ role: 'user', content });
    const input = form.querySelector('input[name="message"]');
    if (input) input.value = '';

    const sendBtn = form.querySelector('button[type="submit"]');
    if (sendBtn) sendBtn.disabled = true;

    const typing = showTypingIndicator();

    // Kiểm tra và bắt số điện thoại
    const isLeadCaptured = await detectPhoneAndCaptureLead(content);

    try {
      let fetchSignal;
      try {
        if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
          fetchSignal = AbortSignal.timeout(25000);
        } else if (typeof AbortController !== 'undefined') {
          const controller = new AbortController();
          setTimeout(() => controller.abort(), 25000);
          fetchSignal = controller.signal;
        }
      } catch (_) {}

      const fetchOptions = {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({
          message: content,
          history: chatHistory.slice(-6).map(h => ({
            role: h.role,
            content: String(h.content || '').slice(0, 400)
          }))
        })
      };
      if (fetchSignal) fetchOptions.signal = fetchSignal;

      const response = await fetch('/api/chat', fetchOptions);
      const result = await response.json().catch(() => ({}));

      try { if (typing && typing.parentNode) typing.remove(); } catch (_) {}

      if (!response.ok) {
        throw new Error(result.error || `Lỗi máy chủ (${response.status})`);
      }

      let botReply = result.answer || 'Cảm ơn bạn! Hãy để lại số điện thoại hoặc gọi 0975 766 069 để kỹ sư hỗ trợ ngay.';
      if (isLeadCaptured) {
        botReply = '✓ Cảm ơn quý khách! Kỹ sư ENOVA đã nhận được số điện thoại của bạn và sẽ liên hệ lại trong vòng 15 phút để tư vấn giải pháp chi tiết.';
      }

      chatHistory.push({ role: 'model', content: botReply });
      addMessage(botReply, 'bot', result.url);
    } catch (chatErr) {
      try { if (typing && typing.parentNode) typing.remove(); } catch (_) {}
      console.warn('Chat request fallback:', chatErr);
      addMessage('Chào bạn, tôi là Bộ phận Kỹ thuật ENOVA (ENOVA, Hotline 0975 766 069). Tôi luôn sẵn sàng tư vấn giải pháp điện mặt trời hòa lưới bám tải & Hybrid lưu trữ cho bạn. Bạn có thể để lại số điện thoại tại đây hoặc gọi ngay Hotline để kỹ sư hỗ trợ tức thì!', 'bot', '/lien-he');
    } finally {
      isSubmitting = false;
      if (sendBtn) sendBtn.disabled = false;
      if (input) input.focus();
    }
  };

  form.addEventListener('submit', e => {
    e.preventDefault();
    const input = form.querySelector('input[name="message"]');
    submitMessage(input?.value);
  });

  // Prompt cards
  shell.querySelectorAll('[data-chat-prompt]').forEach(btn => {
    btn.addEventListener('click', () => submitMessage(btn.dataset.chatPrompt));
  });

  // Nút kẹp ghim
  shell.querySelector('.chat-attach-btn')?.addEventListener('click', () => {
    alert('Bạn có thể gửi hình ảnh mái nhà hoặc hóa đơn tiền điện qua Zalo: 0975 766 069 để được kỹ sư thẩm định miễn phí!');
  });
}

// Khởi chạy Chatbot đồng bộ toàn diện trên cả trang chính /tro-ly-solar và Floating Modal
function initChatbots() {
  const mainChatShell = $('[data-chat]');
  if (mainChatShell && !mainChatShell.dataset.chatReady) {
    mainChatShell.dataset.chatReady = 'true';
    setupChat(mainChatShell, mainChatShell.querySelector('[data-chat-thread]'), mainChatShell.querySelector('[data-chat-form]'));
  }

  const modalEl = $('#floating-chat-modal');
  if (modalEl && !modalEl.dataset.chatReady) {
    modalEl.dataset.chatReady = 'true';
    setupChat(modalEl, $('#modal-chat-thread'), $('#modal-chat-form'));
  }
}

initChatbots();
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initChatbots);
}


// ================= HỆ THỐNG BẢO MẬT & CHỐNG ĐỤC CODE (ANTI-CODE-DRILLING SHIELD) =================
(function initAntiCodeDrillingShield() {
  // 1. Bản quyền & Thông điệp cảnh báo an ninh bảo mật trên DevTools Console
  try {
    const bannerStyle1 = 'color:#10b981;font-size:15px;font-weight:bold;background:#042f2e;padding:6px 12px;border-radius:6px;';
    const bannerStyle2 = 'color:#059669;font-size:12px;font-weight:600;line-height:1.6;';
    const bannerStyle3 = 'color:#f59e0b;font-size:12px;font-style:italic;';
    const bannerStyle4 = 'color:#ef4444;font-size:13px;font-weight:bold;';

    console.log('%c⚡ Công ty Cổ phần Dịch vụ Kỹ thuật và Năng lượng Enova', bannerStyle1);
    console.log('%cSmart Energy – Green Future', bannerStyle2);
    console.log('%c🛡️ Hệ thống giám sát an ninh mạng & chống quét mã nguồn (Anti-DDoS & Code-Drilling Shield) đang hoạt động 24/7.', bannerStyle3);
    console.log('%c⛔ CẢNH BÁO: Mọi hành vi dịch ngược, sao chép mã nguồn, trích xuất dữ liệu trái phép đều được ghi nhận nhật ký an ninh và xử lý theo quy định pháp luật.', bannerStyle4);
  } catch {}

  // 2. Chống chuột phải & chặn phím tắt Inspect/F12 cho khách truy cập thông thường (không chặn khi đang đăng nhập Admin)
  function isCurrentAdminLoggedIn() {
    const dash = document.querySelector('[data-admin-dashboard]');
    return dash && !dash.hidden;
  }

  // Khóa menu chuột phải ngoài công khai
  document.addEventListener('contextmenu', (e) => {
    if (isCurrentAdminLoggedIn()) return; // Cho phép kỹ sư admin làm việc bình thường
    if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    e.preventDefault();
  }, { passive: false });

  // Khóa các tổ hợp phím tắt đục mã nguồn: F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C, Ctrl+U, Ctrl+S
  document.addEventListener('keydown', (e) => {
    if (isCurrentAdminLoggedIn()) return; // Cho phép Admin/Dev thao tác
    // F12
    if (e.key === 'F12' || e.keyCode === 123) {
      e.preventDefault();
      return false;
    }
    // Ctrl + Shift + I / J / C (DevTools)
    if (e.ctrlKey && e.shiftKey && ['I', 'i', 'J', 'j', 'C', 'c'].includes(e.key)) {
      e.preventDefault();
      return false;
    }
    // Cmd + Option + I / J / C trên macOS
    if (e.metaKey && e.altKey && ['I', 'i', 'J', 'j', 'C', 'c'].includes(e.key)) {
      e.preventDefault();
      return false;
    }
    // Ctrl + U (Xem mã nguồn View Source)
    if ((e.ctrlKey || e.metaKey) && (e.key === 'u' || e.key === 'U')) {
      e.preventDefault();
      return false;
    }
    // Ctrl + S (Lưu trang web về máy)
    if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      return false;
    }
  }, { passive: false });

  // Ngăn chặn kéo thả hình ảnh để tải về hàng loạt trái phép
  document.addEventListener('dragstart', (e) => {
    if (isCurrentAdminLoggedIn()) return;
    if (e.target.tagName === 'IMG') {
      e.preventDefault();
    }
  });
})();

// Progressive Web App (PWA) - Hỗ trợ Cài đặt App Quản Trị lên điện thoại không qua Store
(function setupPwaInstallation() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' })
        .then(reg => {
          // console.log('PWA ServiceWorker registered with scope:', reg.scope);
        })
        .catch(err => console.warn('PWA ServiceWorker registration error:', err));
    });
  }

  let deferredPrompt = null;
  const installButtons = document.querySelectorAll('[data-pwa-install]');

  window.addEventListener('beforeinstallprompt', (e) => {
    // Ngăn chặn prompt mặc định nhỏ của mini-infobar
    e.preventDefault();
    deferredPrompt = e;
    // Hiển thị các nút cài đặt app trên sidebar & topbar
    installButtons.forEach(btn => {
      btn.style.display = 'inline-flex';
    });
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installButtons.forEach(btn => {
      btn.style.display = 'none';
    });
    console.log('ENOVA PWA đã được cài đặt thành công!');
  });

  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;

  // Nếu trên iOS Safari chưa cài app, vẫn hiển thị nút để hướng dẫn 3 bước
  if (isIos && !isStandalone) {
    installButtons.forEach(btn => {
      btn.style.display = 'inline-flex';
    });
  }

  installButtons.forEach(btn => {
    btn.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          installButtons.forEach(b => b.style.display = 'none');
        }
        deferredPrompt = null;
      } else if (isIos) {
        alert(
          '📱 HƯỚNG DẪN CÀI ĐẶT APP TRÊN IPHONE / IPAD:\n\n' +
          '1. Bấm vào nút "Chia sẻ" (Biểu tượng mũi tên hướng lên [↑] ở thanh dưới cùng của Safari).\n' +
          '2. Cuộn tìm và chọn mục "Thêm vào Màn hình chính" (Add to Home Screen).\n' +
          '3. Bấm "Thêm" ở góc trên bên phải màn hình.\n\n' +
          '✓ Biểu tượng ENOVA sẽ xuất hiện trên màn hình chính như ứng dụng App Store thực thụ!'
        );
      } else {
        alert(
          '📲 CÀI ĐẶT ỨNG DỤNG LÊN ĐIỆN THOẠI HOẶC MÁY TÍNH:\n\n' +
          '• Trình duyệt Chrome / Edge: Bấm biểu tượng Cài đặt [⊕] trên thanh địa chỉ hoặc vào Menu (3 chấm) > "Cài đặt ứng dụng".\n' +
          '• Android: Mở bằng Chrome > Menu (3 chấm) > "Thêm vào màn hình chính" hoặc "Cài đặt ứng dụng".'
        );
      }
    });
  });
})();

// ================= REAL VISITOR TELEMETRY BEACON =================
(function initVisitorTelemetry() {
  if (typeof window === 'undefined' || !window.fetch) return;
  const path = window.location.pathname;
  if (path.startsWith('/admin') || path.startsWith('/api')) return;
  try { if (localStorage.getItem('sdx_cookie_choice') === 'reject') return; } catch (_) {}

  // Session ID in sessionStorage
  let sid = '';
  try {
    sid = sessionStorage.getItem('sdx_sid');
    if (!sid) {
      sid = 's_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
      sessionStorage.setItem('sdx_sid', sid);
    }
  } catch (_) {
    sid = 's_anon_' + Date.now();
  }

  const payload = {
    path: path || '/',
    referrer: document.referrer || '',
    query: window.location.search.slice(0, 500),
    title: document.title || '',
    screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
    sid: sid,
    ts: Date.now()
  };

  try {
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/telemetry/hit', blob);
    } else {
      fetch('/api/telemetry/hit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(() => {});
    }
  } catch (_) {}
})();
