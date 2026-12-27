/**
 * js/modules/debt.js
 * Family Finance - Unified Credit Cards & Debt Tracker Module
 */

window.DebtModule = {
  storageKey: 'family-finance:debt-plans',
  activeViewTab: 'cards',
  sortField: 'date',
  sortOrder: 'desc',
  getUserContext() {
    try {
      const sbKey = Object.keys(localStorage).find(k => k.startsWith('sb-') && k.endsWith('-auth-token'));
      const sbData = sbKey ? JSON.parse(localStorage.getItem(sbKey)) : null;
      const userEmail = (sbData?.user?.email || '').toLowerCase();

      const pageText = document.body ? document.body.innerText : '';
      const isExplicitMember = pageText.includes('(MEMBER)') || pageText.includes('สมาชิก');
      const isExplicitAdmin = pageText.includes('(ADMIN)') || pageText.includes('ผู้ดูแล');

      const nameEl = document.querySelector('#current-user-name, .user-name, [class*="name"]');
      let rawName = (nameEl ? nameEl.textContent : '').trim();
      if (!rawName && userEmail) rawName = userEmail.split('@')[0];

      const isMemberUser = !isExplicitAdmin && (
        isExplicitMember ||
        rawName.includes('พลอย') ||
        rawName.toLowerCase().includes('ploy') ||
        userEmail.includes('ploy') ||
        userEmail.includes('member')
      );

      // ใช้คีย์มาตรฐานชื่อเดียวกับบัญชีผู้ดูแล
      // การแยกข้อมูลรายคนเกิดจาก DataScope (#u<uid>) ใน js/supabase.js
      if (isMemberUser) {
        return {
          isMember: true,
          storageKey: this.storageKey,
          cashflowKey: 'family-finance:cashflow:v2'
        };
      }
    } catch (e) {}

    return {
      isMember: false,
      storageKey: this.storageKey,
      cashflowKey: 'family-finance:cashflow:v2'
    };
  },
  defaultDebts: [
    {
      id: 'debt-condo',
      name: 'ผ่อนคอนโด',
      accountName: 'กรุงไทย',
      totalDebt: 1208772.64,
      monthlyPayment: 22000.00,
      startDate: '2025-12-26',
      endDate: '2030-06-26',
      paidAmount: 242000.00,
      paidMonths: 11,
      totalMonths: 55,
      isClosed: false,
      closedDate: null
    },
    {
      id: 'debt-fridge',
      name: 'ผ่อนตู้เย็น',
      accountName: 'บัตรเครดิตกรุงศรี',
      totalDebt: 10793.48,
      monthlyPayment: 1798.92,
      startDate: '2026-04-27',
      endDate: '2026-09-27',
      paidAmount: 10793.48,
      paidMonths: 6,
      totalMonths: 6,
      isClosed: true,
      closedDate: '2026-09-27'
    },
    {
      id: 'debt-camera',
      name: 'ผ่อนกล้อง',
      accountName: 'บัตรเครดิตกรุงศรี',
      totalDebt: 4792.00,
      monthlyPayment: 798.67,
      startDate: '2026-04-27',
      endDate: '2026-09-27',
      paidAmount: 4792.00,
      paidMonths: 6,
      totalMonths: 6,
      isClosed: true,
      closedDate: '2026-09-27'
    },
    {
      id: 'debt-car-service-old',
      name: 'ผ่อนเช็คระยะรถ',
      accountName: 'บัตรเครดิตกรุงศรี',
      totalDebt: 4331.38,
      monthlyPayment: 721.90,
      startDate: '2026-03-27',
      endDate: '2026-08-27',
      paidAmount: 4331.38,
      paidMonths: 6,
      totalMonths: 6,
      isClosed: true,
      closedDate: '2026-08-27'
    },
    {
      id: 'debt-car-service-new',
      name: 'เช็คระยะรถ',
      accountName: 'บัตรเครดิตกรุงศรี',
      totalDebt: 9499.58,
      monthlyPayment: 1583.26,
      startDate: '2026-10-11',
      endDate: '2027-03-11',
      paidAmount: 1583.26,
      paidMonths: 1,
      totalMonths: 6,
      isClosed: false,
      closedDate: null
    }
  ],

  init() {
    this.checkHash();
    if (!this._eventsBound) {
      this._eventsBound = true;
      this.bindEvents();
    }
    if (typeof CreditCardModule !== 'undefined' && CreditCardModule.init) {
      CreditCardModule.init();
    }
  },

  // คืน true เมื่อ hash ปัจจุบันเป็นหน้าหนี้สิน/บัตร (ใช้ให้ hashchange รู้ว่าควรวาดซ้ำไหม)
  checkHash() {
    const hash = (window.location.hash || '').toLowerCase();
    if (hash === '#debts' || hash === '#debts-list' || hash === '#installments') {
      this.activeViewTab = 'debts';
      return true;
    }
    if (hash === '#bills' || hash === '#bill') {
      this.activeViewTab = 'bills';
      return true;
    }
    if (hash === '#credit-cards' || hash === '#credit-card') {
      this.activeViewTab = 'cards';
      return true;
    }
    if (this.activeViewTab === 'debts' || this.activeViewTab === 'bills') {
      this.activeViewTab = 'cards';
    }
    return false;
  },

  // สลับแท็บพร้อมอัปเดต hash ใน URL เพื่อให้ refresh แล้วอยู่แท็บเดิม (replaceState ไม่ทำให้ยิง hashchange ซ้ำ)
  switchTab(view) {
    if (!view) return;
    const hashMap = { cards: '#credit-cards', debts: '#debts', bills: '#bills' };
    const targetHash = hashMap[view];
    const curHash = (window.location.hash || '').toLowerCase();
    const hashMatches = !targetHash || curHash === targetHash;
    if (this.activeViewTab === view && hashMatches) return;
    this.activeViewTab = view;
    if (targetHash && !hashMatches) {
      try {
        window.history.replaceState(null, '', targetHash);
      } catch (e) {
        window.location.hash = targetHash;
      }
    }
    this.render();
  },

  getDebts() {
    const ctx = this.getUserContext();
    // บทบาทจาก profiles.role (cache ตอน login) เชื่อถือได้กว่าอ่านข้อความในหน้า
    // เพราะ render ครั้งแรกเกิดก่อน badge แสดง ทำให้เดาจากหน้าแล้ว member ถูกมองเป็น admin
    const dataRole = (typeof CashFlowModule !== 'undefined' && typeof CashFlowModule.getDataRole === 'function')
      ? CashFlowModule.getDataRole()
      : null;

    // ถ้าเป็น Member เริ่มต้นที่ 0 สัญญาผ่อน (ไม่ดึงหนี้ของพ่อบี)
    if (dataRole === 'member' || (dataRole === null && ctx.isMember)) {
      try {
        const raw = localStorage.getItem(ctx.storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            // กู้ข้อมูลสมาชิกที่เคยถูก seed สัญญา default ของผู้ดูแลเข้าไปโดยผิดพลาด (เวอร์ชันเก่า)
            const defaultIds = this.defaultDebts.map(d => d.id);
            const isLegacySeed = parsed.length === defaultIds.length && parsed.every(d => defaultIds.includes(d.id));
            if (!isLegacySeed) return this.withLedgerPaid(parsed);
          }
        }
      } catch (e) {}
      return [];
    }

    // ยังไม่ทราบบทบาท (login ยังไม่เสร็จ): อย่า seed อะไร รอ re-render หลังระบุตัวตน
    if (dataRole === null) return [];

    // Admin (พ่อบี): ดึงข้อมูลหนี้และสัญญาผ่อนหลักตามปกติ
    try {
      const raw = localStorage.getItem(ctx.storageKey);
      if (raw) return this.withLedgerPaid(JSON.parse(raw));
    } catch (e) {}
    localStorage.setItem(ctx.storageKey, JSON.stringify(this.defaultDebts));
    return this.withLedgerPaid(this.defaultDebts);
  },

  // "จ่ายแล้ว / งวด / ปิดหนี้" ให้คำนวณจากรายการที่บันทึกไว้ในรายรับรายจ่ายก่อน
  // สัญญาไหนไม่มีรายการผูกเลย (เช่น ผ่อนผ่านบัตรที่ไม่ได้บันทึกงวด) จึงใช้ยอดที่กรอกไว้ในสัญญา
  withLedgerPaid(debts) {
    if (!Array.isArray(debts)) return [];
    if (typeof CashFlowModule === 'undefined' || typeof CashFlowModule.deriveDebtPaid !== 'function') return debts;
    let transactions = [];
    try {
      const state = CashFlowModule.getState();
      transactions = Array.isArray(state.transactions) ? state.transactions : [];
    } catch (e) {
      return debts;
    }
    if (!transactions.length) return debts;
    return debts.map(debt => {
      const derived = CashFlowModule.deriveDebtPaid(debt, transactions);
      return derived ? { ...debt, ...derived } : debt;
    });
  },

  saveDebts(debts) {
    try {
      const ctx = this.getUserContext();
      localStorage.setItem(ctx.storageKey, JSON.stringify(debts));
    } catch (e) {}
  },
  // สัญญาผ่อนที่ผูกบัตรเครดิต: นับ "เดือน" ที่จ่ายแล้วจากรอบบิลบัตรที่มีรายการ "จ่ายบัตรเครดิต"
  // เช่น รอบ ธ.ค. ถูกชำระแล้ว → ค่างวดที่เรียกเก็บในรอบนั้นนับเป็น 1 งวด
  withCardPaidProgress(debts) {
    if (!Array.isArray(debts) || !debts.length) return debts;
    if (typeof CreditCardModule === 'undefined' || typeof CreditCardModule.getCardConfigs !== 'function') return debts;
    let cards = [];
    let allTx = [];
    try {
      cards = CreditCardModule.getCardConfigs() || [];
      const st = CreditCardModule.getState();
      allTx = Array.isArray(st.transactions) ? st.transactions : [];
    } catch (e) {
      return debts;
    }
    if (!cards.length || !allTx.length) return debts;

    const isTxMatchCard = (t, card) => {
      if (!card || !t) return false;
      if (t.accountId && t.accountId === card.id) return true;
      const targetAcc = (t.account || t.accountName || '').toLowerCase().trim();
      const matchKeywords = (card.accountMatchNames || [card.name]).map(n => String(n || '').toLowerCase());
      return matchKeywords.some(kw => kw && targetAcc.includes(kw));
    };
    const normTxt = (v) => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const cycleYmOfDate = (card, dateStr) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr || '').trim());
      if (!m) return '';
      const sDay = parseInt(card.statementDay, 10) || 10;
      let y = parseInt(m[1], 10);
      let mo = parseInt(m[2], 10);
      if (parseInt(m[3], 10) > sDay) { mo += 1; if (mo > 12) { mo = 1; y += 1; } }
      return `${y}-${String(mo).padStart(2, '0')}`;
    };
    const ymIdx = (ym) => parseInt(ym.slice(0, 4), 10) * 12 + (parseInt(ym.slice(5, 7), 10) - 1);
    const ymFromIdx = (i) => `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
    const round2 = (n) => Math.round(n * 100) / 100;

    const usedOpeningIds = new Set();
    allTx.forEach(t => { if (t && t.debtOpening && t.id) usedOpeningIds.add(t.id); });

    return debts.map(d => {
      if (!d || d.isClosed) return d;
      const debtCard = cards.find(c => isTxMatchCard({ account: d.accountName, accountName: d.accountName }, c));
      if (!debtCard) return d;

      let openingTx = allTx.find(t => t && t.debtOpening && t.contractId && t.contractId === d.id) || null;
      if (!openingTx) {
        const totalDebt = parseFloat(d.totalDebt) || 0;
        if (totalDebt > 0) {
          const dName = normTxt(d.name);
          const dStart = String(d.startDate || '').slice(0, 10);
          const startMs = /^\d{4}-\d{2}-\d{2}$/.test(dStart) ? new Date(dStart + 'T00:00:00').getTime() : NaN;
          openingTx = allTx.find(t => {
            if (!t || !t.id || usedOpeningIds.has(t.id) || t.debtOpening) return false;
            if (t.type && t.type !== 'รายจ่าย' && t.type !== 'บิล') return false;
            if (!isTxMatchCard(t, debtCard)) return false;
            if (Math.abs((parseFloat(t.amount) || 0) - totalDebt) > 1) return false;
            const rawDate = String(t.date || '').trim();
            if (!/^\d{4}-\d{2}-\d{2}/.test(rawDate)) return false;
            const txMs = new Date(rawDate.slice(0, 10) + 'T00:00:00').getTime();
            const dateNear = !isNaN(startMs) && Math.abs(txMs - startMs) <= 14 * 86400000;
            const txDesc = normTxt([t.detail, t.desc, t.description].filter(Boolean).join(' '));
            const nameHit = !!(dName && txDesc && (txDesc.includes(dName) || dName.includes(txDesc)));
            return dateNear || nameHit;
          }) || null;
        }
      }

      const rawStartYm = (d.startDate || '').slice(0, 7);
      const openingYm = openingTx ? cycleYmOfDate(debtCard, openingTx.date) : '';
      const startYm = openingYm || rawStartYm;
      if (!/^\d{4}-\d{2}$/.test(startYm)) return d;
      const terms = parseInt(d.totalMonths, 10) || 0;
      const deriveEndYm = (baseYm) => {
        if (terms <= 0) return baseYm;
        return ymFromIdx(ymIdx(baseYm) + terms - 1);
      };
      let endYm = (d.endDate || '').slice(0, 7);
      if (openingYm && openingYm !== rawStartYm) endYm = deriveEndYm(startYm);
      else if (!/^\d{4}-\d{2}$/.test(endYm)) endYm = deriveEndYm(startYm);
      if (!/^\d{4}-\d{2}$/.test(endYm)) return d;

      const sDay = parseInt(debtCard.statementDay, 10) || 10;
      const now = new Date();
      const latestRef = new Date(now.getFullYear(), now.getMonth(), 1);
      if (now.getDate() < sDay) latestRef.setMonth(latestRef.getMonth() - 1);
      const latestYm = `${latestRef.getFullYear()}-${String(latestRef.getMonth() + 1).padStart(2, '0')}`;
      const names = (debtCard.accountMatchNames || [debtCard.name]).map(n => normTxt(n)).filter(Boolean);
      const endLimitIdx = Math.min(ymIdx(endYm), ymIdx(latestYm));
      let paidCycles = 0;
      for (let i = ymIdx(startYm); i <= endLimitIdx; i++) {
        const cycleEnd = `${ymFromIdx(i)}-${String(sDay).padStart(2, '0')}`;
        const nextEnd = `${ymFromIdx(i + 1)}-${String(sDay).padStart(2, '0')}`;
        const hasPay = allTx.some(t => {
          if (!t) return false;
          if (!['บิล', 'รายจ่าย', 'bill', 'expense'].includes(String(t.type || '').trim())) return false;
          if (String(t.category || '').trim() !== 'จ่ายบัตรเครดิต') return false;
          if ((parseFloat(t.amount) || 0) <= 0) return false;
          const rawDate = String(t.date || '').trim();
          if (!/^\d{4}-\d{2}-\d{2}/.test(rawDate)) return false;
          const date = rawDate.slice(0, 10);
          if (date <= cycleEnd || date > nextEnd) return false;
          const acc = String(t.account || t.accountName || '').toLowerCase();
          if (/บัตร|เครดิต|credit/.test(acc)) return false;
          const hay = [t.detail, t.desc, t.description, t.toAccount, t.accountName, t.account].filter(Boolean).join(' ').toLowerCase().replace(/\s+/g, ' ');
          return names.some(n => hay.includes(n));
        });
        if (hasPay) paidCycles++;
      }
      if (paidCycles <= 0) return d;

      const storedPaidMonths = parseInt(d.paidMonths, 10) || 0;
      const derivedMonths = terms > 0 ? Math.min(paidCycles, terms) : paidCycles;
      if (derivedMonths <= storedPaidMonths) return d;
      const totalDebt = parseFloat(d.totalDebt) || 0;
      const monthly = parseFloat(d.monthlyPayment) || 0;
      const derivedAmt = round2(monthly * derivedMonths);
      return {
        ...d,
        paidMonths: derivedMonths,
        paidAmount: Math.max(parseFloat(d.paidAmount) || 0, totalDebt > 0 ? Math.min(totalDebt, derivedAmt) : derivedAmt)
      };
    });
  },


  formatDateTh(dateStr) {
    if (!dateStr) return '-';
    const parts = dateStr.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
  },

  bindEvents() {
    document.addEventListener('click', (e) => {
      const viewTabBtn = e.target.closest('.debt-main-tab');
      if (viewTabBtn) {
        this.switchTab(viewTabBtn.dataset.view);
        return;
      }

      const cardBox = e.target.closest('.cc-card-item');
      if (cardBox && !e.target.closest('.btn-edit-cc-card')) {
        const idx = parseInt(cardBox.dataset.index, 10);
        if (typeof CreditCardModule !== 'undefined') {
          CreditCardModule.activeCardIndex = idx;
        }
        this.render();
        return;
      }

      const thSort = e.target.closest('.th-sortable');
      if (thSort) {
        const field = thSort.dataset.field;
        if (this.sortField === field) {
          this.sortOrder = this.sortOrder === 'desc' ? 'asc' : 'desc';
        } else {
          this.sortField = field;
          this.sortOrder = 'desc';
        }
        this.render();
        return;
      }

      const addBtn = e.target.closest('#btn-open-add-debt');
      if (addBtn) {
        this.openDebtModal();
        return;
      }

      const manageBtn = e.target.closest('.btn-manage-debt');
      if (manageBtn) {
        const id = manageBtn.dataset.id;
        this.openDebtModal(id);
        return;
      }
    });

    document.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'cc-select-card-dropdown') {
        const idx = parseInt(e.target.value, 10) || 0;
        if (typeof CreditCardModule !== 'undefined') {
          CreditCardModule.activeCardIndex = idx;
        }
        this.render();
      }
      if (e.target && e.target.id === 'cc-select-month-dropdown') {
        if (typeof CreditCardModule !== 'undefined') {
          CreditCardModule.selectedCycleMonth = e.target.value;
        }
        this.render();
      }
    });

    window.addEventListener('hashchange', () => {
      const isDebtPage = this.checkHash();
      if (isDebtPage) {
        this.render();
      }
    });
  },

  openDebtModal(debtId = null) {
    const debts = this.getDebts();
    const isEdit = !!debtId;
    const item = isEdit ? debts.find(d => d.id === debtId) : null;

    let existing = document.getElementById('modal-debt-plan');
    if (existing) existing.remove();

    const name = item ? item.name : '';
    const total = item ? item.totalDebt : '';
    const monthly = item ? item.monthlyPayment : '';
    const start = item ? item.startDate : new Date().toISOString().slice(0, 10);
    const end = item ? item.endDate : '';
    const paidM = item ? item.paidMonths : 1;
    const totalM = item ? item.totalMonths : 6;
    const isClosed = item ? item.isClosed : false;

    const modalHtml = `
      <div id="modal-debt-plan" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 999999;">
        <div style="background: var(--panel); border-radius: 14px; width: 480px; max-width: 95vw; padding: 22px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); text-align: left;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--line-soft); padding-bottom: 12px; margin-bottom: 16px;">
            <h3 style="margin: 0; font-size: 16px; font-weight: 800; color: var(--txt-strong);">
              ${isEdit ? '⚙️ จัดการข้อมูลหนี้ / สัญญาผ่อน' : '➕ เพิ่มสัญญาผ่อน / หนี้สินใหม่'}
            </h3>
            <button id="btn-close-debt-modal" style="background: none; border: none; font-size: 22px; color: var(--txt-faint); cursor: pointer;">&times;</button>
          </div>
          <div style="display: flex; flex-direction: column; gap: 12px;">
            <div>
              <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">ชื่อรายการ</label>
              <input type="text" id="debt-input-name" value="${name}" placeholder="เช่น ผ่อนคอนโด, ผ่อนมือถือ" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13.5px; font-weight: 700;">
            </div>
            <div style="display: flex; gap: 10px;">
              <div style="flex: 1.2;">
                <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">ยอดหนี้เต็ม (บาท)</label>
                <input type="number" id="debt-input-total" value="${total}" step="any" placeholder="0.00" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 14px; font-weight: 800; color: var(--txt-strong);">
              </div>
              <div style="flex: 1;">
                <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">ผ่อนต่องวด (บาท)</label>
                <input type="number" id="debt-input-monthly" value="${monthly}" step="any" placeholder="0.00" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 14px; font-weight: 800; color: var(--down);">
              </div>
            </div>
            <div style="display: flex; gap: 10px;">
              <div style="flex: 1;">
                <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">งวดที่จ่ายแล้ว</label>
                <input type="number" id="debt-input-paid-months" value="${paidM}" min="0" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px; font-weight: 700;">
              </div>
              <div style="flex: 1;">
                <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">จำนวนงวดทั้งหมด</label>
                <input type="number" id="debt-input-total-months" value="${totalM}" min="1" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px; font-weight: 700;">
              </div>
            </div>
            <div style="display: flex; gap: 10px;">
              <div style="flex: 1;">
                <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">วันที่เริ่ม</label>
                <input type="date" id="debt-input-start" value="${start}" style="width: 100%; box-sizing: border-box; padding: 7px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 12.5px;">
              </div>
              <div style="flex: 1;">
                <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">วันที่ครบ</label>
                <input type="date" id="debt-input-end" value="${end}" style="width: 100%; box-sizing: border-box; padding: 7px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 12.5px;">
              </div>
            </div>
            <div style="display: flex; align-items: center; gap: 8px; background: var(--panel-2); padding: 10px 12px; border-radius: 6px; border: 1px solid var(--line); margin-top: 4px;">
              <input type="checkbox" id="debt-check-closed" ${isClosed ? 'checked' : ''} style="width: 16px; height: 16px; cursor: pointer;">
              <label for="debt-check-closed" style="font-size: 13px; font-weight: 700; color: var(--up); cursor: pointer;">
                ✅ ปิดหนี้เรียบร้อยแล้ว (ชำระครบถ้วน)
              </label>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 14px; border-top: 1px solid var(--line-soft); padding-top: 14px;">
              ${isEdit ? `
                <button id="btn-delete-debt" style="background: var(--down-soft); color: var(--down); border: 1px solid var(--down-line); padding: 8px 14px; border-radius: 6px; font-size: 12.5px; font-weight: 700; cursor: pointer;">ลบรายการ</button>
              ` : '<div></div>'}
              <div style="display: flex; gap: 8px;">
                <button id="btn-cancel-debt-modal" style="background: var(--panel); border: 1px solid var(--line-2); padding: 8px 16px; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer;">ยกเลิก</button>
                <button id="btn-save-debt-modal" style="background: var(--solid-ink); color: var(--on-ink); border: none; padding: 8px 20px; border-radius: 6px; font-weight: 700; font-size: 13px; cursor: pointer;">💾 บันทึก</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    const closeModal = () => document.getElementById('modal-debt-plan')?.remove();
    document.getElementById('btn-close-debt-modal').onclick = closeModal;
    document.getElementById('btn-cancel-debt-modal').onclick = closeModal;

    const totalEl = document.getElementById('debt-input-total');
    const totalMEl = document.getElementById('debt-input-total-months');
    const monthlyEl = document.getElementById('debt-input-monthly');

    const autoCalcMonthly = () => {
      const tot = parseFloat(totalEl.value) || 0;
      const m = parseInt(totalMEl.value, 10) || 0;
      if (tot > 0 && m > 0 && (!monthlyEl.value || !isEdit)) {
        monthlyEl.value = (tot / m).toFixed(2);
      }
    };
    totalEl.oninput = autoCalcMonthly;
    totalMEl.oninput = autoCalcMonthly;

    const delBtn = document.getElementById('btn-delete-debt');
    if (delBtn) {
      delBtn.onclick = () => {
        if (confirm(`ยืนยันลบรายการ "${item.name}"?`)) {
          const updated = debts.filter(d => d.id !== debtId);
          this.saveDebts(updated);
          closeModal();
          this.render();
        }
      };
    }

    document.getElementById('btn-save-debt-modal').onclick = () => {
      const nameVal = document.getElementById('debt-input-name').value.trim();
      const totalVal = parseFloat(totalEl.value) || 0;
      const monthlyVal = parseFloat(monthlyEl.value) || 0;
      const paidMVal = parseInt(document.getElementById('debt-input-paid-months').value, 10) || 0;
      const totalMVal = parseInt(totalMEl.value, 10) || 1;
      const startVal = document.getElementById('debt-input-start').value;
      const endVal = document.getElementById('debt-input-end').value;
      const closedVal = document.getElementById('debt-check-closed').checked;

      if (!nameVal) {
        alert('กรุณากรอกชื่อรายการ');
        return;
      }

      const calculatedPaidAmt = closedVal ? totalVal : (monthlyVal * paidMVal);

      if (isEdit) {
        item.name = nameVal;
        item.totalDebt = totalVal;
        item.monthlyPayment = monthlyVal;
        item.paidMonths = paidMVal;
        item.totalMonths = totalMVal;
        item.startDate = startVal;
        item.endDate = endVal;
        item.isClosed = closedVal;
        item.paidAmount = calculatedPaidAmt;
        if (closedVal && !item.closedDate) {
          item.closedDate = endVal || new Date().toISOString().slice(0, 10);
        }
      } else {
        debts.push({
          id: 'debt-' + Date.now(),
          name: nameVal,
          accountName: 'บัตรเครดิตกรุงศรี',
          totalDebt: totalVal,
          monthlyPayment: monthlyVal,
          startDate: startVal,
          endDate: endVal,
          paidAmount: calculatedPaidAmt,
          paidMonths: paidMVal,
          totalMonths: totalMVal,
          isClosed: closedVal,
          closedDate: closedVal ? (endVal || new Date().toISOString().slice(0, 10)) : null
        });
      }

      this.saveDebts(debts);
      closeModal();
      this.render();
    };
  },

  render(targetContainer = null) {
    const container = targetContainer 
                   || document.getElementById('content-area')
                   || document.getElementById('cashflow-subview')
                   || document.querySelector('.content-area')
                   || document.getElementById('main-content');

    if (!container) return;

    // ฟังก์ชันจัดรูปแบบตัวเลข (ประกาศครั้งเดียวใช้ได้ทั้งฟังก์ชัน)
    const fmt = (num) => Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // จำนวนบิลที่เกินกำหนด/จะครบใน 7 วัน → ใช้ติดป้ายเตือนบนแท็บ
    let billAlertCount = 0;
    if (typeof BillModule !== 'undefined') {
      try {
        billAlertCount = BillModule.getTrackedItems().filter((i) => i.days <= BillModule.BANNER_DAYS).length;
      } catch (e) {}
    }

    const renderTopTabs = () => `
      <div style="display: flex; gap: 8px; margin-bottom: 20px;">
        <button class="debt-main-tab" data-view="cards" style="border: none; padding: 9px 20px; border-radius: 8px; font-size: 13.5px; font-weight: 700; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; gap: 6px; background: ${this.activeViewTab === 'cards' ? 'var(--accent)' : 'var(--inset)'}; color: ${this.activeViewTab === 'cards' ? 'var(--on-accent)' : 'var(--txt-soft)'}; box-shadow: ${this.activeViewTab === 'cards' ? '0 2px 4px rgba(2,132,199,0.25)' : 'none'};">
          <span>💳</span> รอบบิลบัตรเครดิต & รูดใช้จ่าย
        </button>
        <button class="debt-main-tab" data-view="debts" style="border: none; padding: 9px 20px; border-radius: 8px; font-size: 13.5px; font-weight: 700; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; gap: 6px; background: ${this.activeViewTab === 'debts' ? 'var(--accent)' : 'var(--inset)'}; color: ${this.activeViewTab === 'debts' ? 'var(--on-accent)' : 'var(--txt-soft)'}; box-shadow: ${this.activeViewTab === 'debts' ? '0 2px 4px rgba(2,132,199,0.25)' : 'none'};">
          <span>🏷️</span> สัญญาผ่อนชำระ & หนี้สิน
        </button>
        <button class="debt-main-tab" data-view="bills" style="border: none; padding: 9px 20px; border-radius: 8px; font-size: 13.5px; font-weight: 700; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; gap: 6px; background: ${this.activeViewTab === 'bills' ? 'var(--accent)' : 'var(--inset)'}; color: ${this.activeViewTab === 'bills' ? 'var(--on-accent)' : 'var(--txt-soft)'}; box-shadow: ${this.activeViewTab === 'bills' ? '0 2px 4px rgba(2,132,199,0.25)' : 'none'};">
          <span>🧾</span> บิลครบกำหนด & รอบชำระ
          ${billAlertCount ? `<span style="background: ${this.activeViewTab === 'bills' ? 'rgba(255,255,255,0.3)' : 'var(--down)'}; color: var(--on-accent); border-radius: 20px; padding: 1px 7px; font-size: 11px; font-weight: 800;">${billAlertCount}</span>` : ''}
        </button>
      </div>
    `;

    // ----------------------------------------------------
    // โหมด 3: บิลครบกำหนด & รอบชำระ (BillModule วาดรายการเอง)
    // ----------------------------------------------------
    if (this.activeViewTab === 'bills') {
      container.innerHTML = `
        <div class="portfolio-container" style="width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 0 0 30px 0 !important; text-align: left;">
          <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 16px;">
            <div style="background: var(--warn-soft); color: var(--warn-3); width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; border-radius: 10px; font-size: 22px; flex-shrink: 0;">🧾</div>
            <div style="text-align: left;">
              <div style="font-size: 11px; text-transform: uppercase; color: var(--txt-muted); font-weight: 700; letter-spacing: 0.5px;">RECURRING BILL SCHEDULE</div>
              <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: var(--txt-strong);">บิลครบกำหนด &amp; รอบชำระ</h1>
              <div style="font-size: 11.5px; color: var(--txt-muted); font-weight: 600; margin-top: 2px;">นับรอบจากประวัติการจ่ายอัตโนมัติ · ไม่มีบริการภายนอก</div>
            </div>
          </div>
          ${renderTopTabs()}
          <div id="bills-view-container"></div>
        </div>
      `;
      const host = document.getElementById('bills-view-container');
      if (typeof BillModule !== 'undefined') BillModule.renderBillsView(host);
      else if (host) host.innerHTML = '<div style="color: var(--down); font-size: 13px; font-weight: 700;">ไม่พบโมดูลบิล (js/modules/bill.js) ในหน้านี้</div>';
      return;
    }

    // ----------------------------------------------------
    // โหมด 1: รอบบิลบัตรเครดิต & รูดใช้จ่าย
    // ----------------------------------------------------
    if (this.activeViewTab === 'cards') {
      const cards = (typeof CreditCardModule !== 'undefined') ? CreditCardModule.getCardConfigs() : [];
      let rawState = null;
      try {
        const ctx = this.getUserContext();
        const raw = localStorage.getItem(ctx.cashflowKey) || (!ctx.isMember ? localStorage.getItem('family-finance:cashflow:v1') : null);
        rawState = raw ? JSON.parse(raw) : {};
      } catch (e) {}
      const allTx = Array.isArray(rawState) ? rawState : (rawState?.transactions || []);
      const activeIdx = (typeof CreditCardModule !== 'undefined') ? CreditCardModule.activeCardIndex : 0;
      const curCard = cards[activeIdx] || cards[0] || { id: '', name: 'ไม่มีบัตรเครดิต', statementDay: 1, dueDay: 1 };

      const isTxMatchCard = (t, card) => {
        if (!card || !t) return false;
        if (t.accountId && t.accountId === card.id) return true;
        const targetAcc = (t.account || t.accountName || '').toLowerCase().trim();
        const matchKeywords = (card.accountMatchNames || [card.name, 'กรุงศรี', 'bay', 'ktc', 'ttb']).map(n => n.toLowerCase());
        return matchKeywords.some(kw => targetAcc.includes(kw) || (card.name && targetAcc.includes(card.name.toLowerCase())));
      };

      const stmtDay = curCard ? curCard.statementDay : 10;
      const dueDay = curCard ? curCard.dueDay : 30;

      // เดือนรอบบิลล่าสุด = เดือนนี้ถ้าเลยวันตัดรอบแล้ว ไม่งั้นเป็นเดือนก่อนหน้า
      const today = new Date();
      const latestRef = new Date(today.getFullYear(), today.getMonth(), 1);
      if (today.getDate() < stmtDay) latestRef.setMonth(latestRef.getMonth() - 1);
      const latestYm = `${latestRef.getFullYear()}-${String(latestRef.getMonth() + 1).padStart(2, '0')}`;

      // 12 เดือนย้อนหลัง + เดือนของรอบบิลที่มีรายการจริงของบัตรนี้
      const monthSet = {};
      for (let i = 0; i < 12; i++) {
        const d = new Date(latestRef.getFullYear(), latestRef.getMonth() - i, 1);
        monthSet[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`] = true;
      }
      allTx.filter(t => isTxMatchCard(t, curCard)).forEach(t => {
        const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(t.date || ''));
        if (!m) return;
        let ty = parseInt(m[1], 10);
        let tm = parseInt(m[2], 10);
        if (parseInt(m[3], 10) > stmtDay) { tm += 1; if (tm > 12) { tm = 1; ty += 1; } }
        monthSet[`${ty}-${String(tm).padStart(2, '0')}`] = true;
      });
      const monthOptions = Object.keys(monthSet).sort().reverse();

      let selYm = (typeof CreditCardModule !== 'undefined') ? CreditCardModule.selectedCycleMonth : null;
      if (!selYm || monthOptions.indexOf(selYm) === -1) selYm = latestYm;
      let selYear = parseInt(selYm.split('-')[0], 10);
      let selMonth = parseInt(selYm.split('-')[1], 10);

      let prevMonth = selMonth - 1;
      let prevYear = selYear;
      if (prevMonth === 0) {
        prevMonth = 12;
        prevYear -= 1;
      }

      const startCycleDate = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(stmtDay + 1).padStart(2, '0')}`;
      const endCycleDate = `${selYear}-${String(selMonth).padStart(2, '0')}-${String(stmtDay).padStart(2, '0')}`;
      const dueDate = `${selYear}-${String(selMonth).padStart(2, '0')}-${String(dueDay).padStart(2, '0')}`;

      let totalDebtAllCards = 0;
      let totalLimitAllCards = 0;

      // ค่างวดจากสัญญาผ่อนชำระที่ผูกกับบัตรแต่ละใบและอยู่ในรอบบิลที่เลือก
      const allDebts = this.getDebts();
      const currentCycleYm = `${selYear}-${String(selMonth).padStart(2, '0')}`;

      // รายการซื้อเต็มก้อนที่ถูกแบ่งชำระเป็นสัญญาผ่อนแล้ว → ซ่อนจากรอบบิล (แสดงเป็นค่างวดรายเดือนแทน)
      // 1) รายการเปิดสัญญาที่บันทึกผ่านประเภท "หนี้สิน" (debtOpening)
      // 2) สัญญาที่เพิ่มเองในหน้าหนี้สิน: จับคู่รายการซื้อด้วย บัตรเดียวกัน + ยอดเท่ากับยอดหนี้เต็ม + วันที่ใกล้วันเริ่ม/ชื่อตรงกัน
      const normTxt = (v) => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();
      // เดือนรอบบิลของวันที่รายการ (วันที่เกินวันตัดรอบบิลไปนับรอบถัดไป)
      const cycleYmOfDate = (card, dateStr) => {
        const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr || '').trim());
        if (!m) return '';
        const sDay = parseInt(card.statementDay, 10) || stmtDay;
        let y = parseInt(m[1], 10);
        let mo = parseInt(m[2], 10);
        if (parseInt(m[3], 10) > sDay) { mo += 1; if (mo > 12) { mo = 1; y += 1; } }
        return `${y}-${String(mo).padStart(2, '0')}`;
      };
      const openingTxIds = new Set();
      const openingTxByDebtId = new Map();
      allTx.forEach(t => { if (t && t.debtOpening && t.id) openingTxIds.add(t.id); });
      allDebts.forEach(d => {
        if (!d || !d.id) return;
        const linked = allTx.find(t => t && t.debtOpening && t.contractId && t.contractId === d.id);
        if (linked) { openingTxByDebtId.set(d.id, linked); return; }
        const totalDebt = parseFloat(d.totalDebt) || 0;
        if (totalDebt <= 0) return;
        const debtCard = cards.find(c => isTxMatchCard({ account: d.accountName, accountName: d.accountName }, c));
        if (!debtCard) return;
        const dName = normTxt(d.name);
        const dStart = String(d.startDate || '').slice(0, 10);
        const startMs = /^\d{4}-\d{2}-\d{2}$/.test(dStart) ? new Date(dStart + 'T00:00:00').getTime() : NaN;
        let matched = null;
        allTx.forEach(t => {
          if (matched) return;
          if (!t || !t.id || openingTxIds.has(t.id) || t.debtOpening) return;
          if (t.type && t.type !== 'รายจ่าย' && t.type !== 'บิล') return;
          if (!isTxMatchCard(t, debtCard)) return;
          if (Math.abs((parseFloat(t.amount) || 0) - totalDebt) > 1) return;
          const rawDate = String(t.date || '').trim();
          if (!/^\d{4}-\d{2}-\d{2}/.test(rawDate)) return;
          const txMs = new Date(rawDate.slice(0, 10) + 'T00:00:00').getTime();
          const dateNear = !isNaN(startMs) && Math.abs(txMs - startMs) <= 14 * 86400000;
          const txDesc = normTxt([t.detail, t.desc, t.description].filter(Boolean).join(' '));
          const nameHit = !!(dName && txDesc && (txDesc.includes(dName) || dName.includes(txDesc)));
          if (dateNear || nameHit) { openingTxIds.add(t.id); matched = t; }
        });
        if (matched) openingTxByDebtId.set(d.id, matched);
      });

      const getCardInstallments = (card) => {
        const rows = [];
        let total = 0;
        allDebts.forEach(d => {
          // ตรวจสอบว่าสัญญานี้ผูกกับบัตรใบนี้หรือไม่
          const isDebtMatchCard = isTxMatchCard({ account: d.accountName, accountName: d.accountName }, card);
          if (!isDebtMatchCard) return;

          // ตรวจสอบช่วงเวลาผ่อนชำระ (startDate ถึง endDate)
          // งวดแรกนับจากรอบบิลที่รายการซื้อถูกเรียกเก็บจริง (ถ้าจับคู่รายการซื้อได้) ไม่งั้นใช้เดือนของ startDate
          const rawStartYm = (d.startDate || '').slice(0, 7);
          const openingTx = openingTxByDebtId.get(d.id);
          const openingYm = openingTx ? cycleYmOfDate(card, openingTx.date) : '';
          const startYm = openingYm || rawStartYm;
          if (!/^\d{4}-\d{2}$/.test(startYm)) return;
          const terms = parseInt(d.totalMonths, 10) || 0;
          const deriveEndYm = (baseYm) => {
            if (terms <= 0) return baseYm;
            const sY = parseInt(baseYm.slice(0, 4), 10);
            const sM = parseInt(baseYm.slice(5, 7), 10);
            const eIdx = (sM - 1) + (terms - 1);
            return `${sY + Math.floor(eIdx / 12)}-${String((eIdx % 12) + 1).padStart(2, '0')}`;
          };
          let endYm = (d.endDate || '').slice(0, 7);
          if (openingYm && openingYm !== rawStartYm) {
            endYm = deriveEndYm(startYm);
          } else if (!/^\d{4}-\d{2}$/.test(endYm)) {
            endYm = deriveEndYm(startYm);
          }

          if (currentCycleYm >= startYm && currentCycleYm <= endYm) {
            // คำนวณลำดับงวดปัจจุบัน (เช่น งวดที่ 1/6)
            const startParts = startYm.split('-');
            const startYear = parseInt(startParts[0], 10) || selYear;
            const startMonth = parseInt(startParts[1], 10) || selMonth;
            const currentTermIndex = (selYear - startYear) * 12 + (selMonth - startMonth) + 1;
            const safeTerm = Math.min(Math.max(1, currentTermIndex), d.totalMonths || 6);
            const amt = Number(d.monthlyPayment || 0);

            total += amt;
            rows.push({
              id: 'inst-' + d.id + '-' + currentCycleYm,
              date: endCycleDate, // แสดง ณ วันสรุปยอดรอบบิล
              type: 'ผ่อนชำระ',
              category: 'แบ่งจ่ายรายเดือน',
              amount: amt,
              accountName: card.name,
              desc: `${d.name} (ผ่อนชำระงวดที่ ${String(safeTerm).padStart(2, '0')}/${String(d.totalMonths || 6).padStart(2, '0')})`,
              isInstallmentRow: true
            });
          }
        });
        return { rows, total };
      };

      // รายการ "จ่ายบัตรเครดิต" ที่จ่ายเข้าบัตรใบนี้สำหรับรอบบิลที่เลือก
      // งวดชำระของรอบบิล = หลังวันสรุปยอดของรอบนั้น ถึงวันสรุปยอดของรอบถัดไป
      const getCardPayments = (card, stmt) => {
        const sDay = parseInt(stmt, 10) || stmtDay;
        const cardEnd = `${selYear}-${String(selMonth).padStart(2, '0')}-${String(sDay).padStart(2, '0')}`;
        const nextRef = new Date(selYear, selMonth, 1);
        const nextEnd = `${nextRef.getFullYear()}-${String(nextRef.getMonth() + 1).padStart(2, '0')}-${String(sDay).padStart(2, '0')}`;
        const names = (card.accountMatchNames || [card.name]).map(n => String(n || '').toLowerCase().replace(/\s+/g, ' ').trim()).filter(Boolean);
        return allTx.filter(t => {
          if (!t) return false;
          if (!['บิล', 'รายจ่าย', 'bill', 'expense'].includes(String(t.type || '').trim())) return false;
          if (String(t.category || '').trim() !== 'จ่ายบัตรเครดิต') return false;
          if ((parseFloat(t.amount) || 0) <= 0) return false;
          const rawDate = String(t.date || '').trim();
          if (!/^\d{4}-\d{2}-\d{2}/.test(rawDate)) return false;
          const date = rawDate.slice(0, 10);
          if (date <= cardEnd || date > nextEnd) return false;
          const acc = String(t.account || t.accountName || '').toLowerCase();
          if (/บัตร|เครดิต|credit/.test(acc)) return false;
          const hay = [t.detail, t.desc, t.description, t.toAccount, t.accountName, t.account].filter(Boolean).join(' ').toLowerCase().replace(/\s+/g, ' ');
          return names.some(n => hay.includes(n));
        });
      };

      const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const getPayStatus = (card) => {
        const dDay = parseInt(card.dueDay, 10) || dueDay;
        const cardDue = `${selYear}-${String(selMonth).padStart(2, '0')}-${String(dDay).padStart(2, '0')}`;
        const payments = getCardPayments(card, card.statementDay);
        const totalPaid = payments.reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
        const latestDate = payments.map(t => String(t.date || '').slice(0, 10)).sort().pop() || null;
        const daysLeft = Math.round((new Date(cardDue + 'T00:00:00') - new Date(todayIso + 'T00:00:00')) / 86400000);
        return { paid: payments.length > 0, payments, totalPaid, latestDate, dueDate: cardDue, overdue: !payments.length && daysLeft < 0, daysLeft };
      };

      const cardStats = cards.map((c, idx) => {
        const txs = allTx.filter(t => isTxMatchCard(t, c) && !openingTxIds.has(t.id) && !(t.type === 'หนี้สิน' && t.contractId) && t.date >= startCycleDate && t.date <= endCycleDate);
        const usedAmt = txs.reduce((sum, t) => sum + (t.type === 'รายจ่าย' || t.type === 'บิล' || t.type === 'หนี้สิน' ? Number(t.amount || 0) : -Number(t.amount || 0)), 0);
        const inst = getCardInstallments(c);
        const netUsed = Math.max(0, usedAmt + inst.total);
        totalDebtAllCards += netUsed;
        totalLimitAllCards += c.limit;

        return {
          ...c,
          used: netUsed,
          available: Math.max(0, c.limit - netUsed),
          utilPct: c.limit > 0 ? ((netUsed / c.limit) * 100).toFixed(1) : '0.0',
          txs: txs,
          payStatus: getPayStatus(c),
          isActive: idx === activeIdx
        };
      });

      const activeStat = cardStats[activeIdx] || cardStats[0];
      const totalAvailAll = Math.max(0, totalLimitAllCards - totalDebtAllCards);
      const totalUtilPct = totalLimitAllCards > 0 ? ((totalDebtAllCards / totalLimitAllCards) * 100).toFixed(1) : '0.0';

      // 1. ดึงรายการรูดใช้จ่ายปกติ (ไม่รวมยอดหนี้สินก้อนใหญ่)
      let activeTxs = allTx.filter(t => isTxMatchCard(t, curCard) && t.type !== 'หนี้สิน' && !openingTxIds.has(t.id) && t.date >= startCycleDate && t.date <= endCycleDate);

      // 2. ดึงค่างวดจากสัญญาผ่อนชำระ (Debts) ที่ตรงกับบัตรใบนี้และอยู่ในช่วงรอบบิล
      const curInstallments = getCardInstallments(curCard);
      const installmentRows = curInstallments.rows;
      const totalInstallmentAmt = curInstallments.total;

      // รวมรายการรูดปกติ + รายการค่างวดผ่อนประจำเดือน
      activeTxs = [...installmentRows, ...activeTxs];

      // คำนวณยอดใช้บัตร (รูดปกติ + ค่างวดผ่อน)
      const regularUsage = activeTxs
        .filter(t => !t.isInstallmentRow && (t.type === 'รายจ่าย' || t.type === 'บิล'))
        .reduce((s, t) => s + Number(t.amount || 0), 0);

      const cardUsageTotal = regularUsage + totalInstallmentAmt;

      const creditRefundTotal = activeTxs
        .filter(t => t.type === 'รายรับ' || t.type === 'เงินคืน')
        .reduce((s, t) => s + Number(t.amount || 0), 0);

      const netUsageTotal = Math.max(0, cardUsageTotal - creditRefundTotal);

      // สถานะชำระของรอบบิลที่เลือก + แสดงรายการชำระในตาราง (ไม่นับรวมในยอดใช้บัตร)
      const curPay = getPayStatus(curCard);
      const curPayPartial = curPay.paid && curPay.totalPaid + 0.01 < netUsageTotal;
      const paymentRows = curPay.payments.map(t => ({
        id: 'pay-' + (t.id || (String(t.date || '').slice(0, 10) + '-' + t.amount)),
        date: String(t.date || '').slice(0, 10),
        type: 'ชำระบัตร',
        category: 'จ่ายบัตรเครดิต',
        amount: parseFloat(t.amount) || 0,
        account: t.account || t.accountName || '-',
        detail: t.detail || t.desc || t.description || '-',
        isPaymentRow: true
      }));
      activeTxs = [...activeTxs, ...paymentRows];

      activeTxs.sort((a, b) => {
        if (this.sortField === 'amount') {
          const amtA = Number(a.amount || 0);
          const amtB = Number(b.amount || 0);
          return this.sortOrder === 'desc' ? amtB - amtA : amtA - amtB;
        }
        return new Date(b.date) - new Date(a.date);
      });

      const thMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
      const selYmStr = `${selYear}-${String(selMonth).padStart(2, '0')}`;
      const monthOptionsHtml = monthOptions.map(val => {
        const parts = val.split('-');
        const m = parseInt(parts[1], 10);
        const isSel = (val === selYmStr) ? 'selected' : '';
        return `<option value="${val}" ${isSel}>${thMonths[m - 1]} ${parts[0]}</option>`;
      }).join('');

      const cardBoxesHtml = cardStats.map((c, idx) => {
        const ps = c.payStatus || {};
        const payPill = ps.paid
          ? `✅ รอบ ${thMonths[selMonth - 1]} ชำระแล้ว${ps.latestDate ? ` · ${this.formatDateTh(ps.latestDate)}` : ''}`
          : ps.overdue
            ? `⚠️ รอบ ${thMonths[selMonth - 1]} เลยกำหนด ${this.formatDateTh(ps.dueDate)}`
            : `⏳ รอบ ${thMonths[selMonth - 1]} ยังไม่ชำระ · ครบ ${this.formatDateTh(ps.dueDate)}`;
        const payColor = ps.paid ? '#15803d' : ps.overdue ? '#b91c1c' : '#b45309';
        return `
        <div class="cc-card-item" data-index="${idx}" style="background: ${c.theme}; border-radius: 14px; padding: 20px; color: var(--on-ink); box-shadow: ${c.isActive ? '0 8px 18px -2px rgba(0,0,0,0.25), 0 0 0 3px var(--accent)' : '0 4px 6px -1px rgba(0,0,0,0.1)'}; position: relative; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; min-height: 215px; cursor: pointer; transform: ${c.isActive ? 'scale(1.015)' : 'none'}; transition: all 0.2s;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start;">
            <div>
              <div style="font-size: 11px; font-weight: 700; opacity: 0.85; letter-spacing: 0.5px;">${c.bank}</div>
              <div style="font-size: 18px; font-weight: 800; margin-top: 4px;">${c.name}</div>
              <div style="font-size: 11.5px; opacity: 0.85; margin-top: 2px;">${c.benefit}</div>
            </div>
            <div style="font-size: 14px; font-weight: 700; opacity: 0.85; letter-spacing: 2px;">•••• ${c.cardNo}</div>
          </div>

          <div style="margin: 16px 0 10px;">
            <div style="display: flex; justify-content: space-between; align-items: baseline;">
              <div>
                <div style="font-size: 11px; opacity: 0.85;">ยอดค้างชำระปัจจุบัน</div>
                <div style="font-size: 24px; font-weight: 900; letter-spacing: -0.5px;">฿${fmt(c.used)}</div>
              </div>
              <div style="text-align: right;">
                <div style="font-size: 11px; opacity: 0.85;">วงเงินบัตร</div>
                <div style="font-size: 14px; font-weight: 700;">฿${fmt(c.limit)}</div>
              </div>
            </div>
            
            <div style="margin-top: 8px;">
              <div style="display: flex; justify-content: space-between; font-size: 11px; opacity: 0.85; margin-bottom: 4px;">
                <span>ใช้วงเงินไป: ${c.utilPct}%</span>
                <span>คงเหลือ: ฿${fmt(c.available)}</span>
              </div>
              <div style="height: 5px; background: rgba(255,255,255,0.25); border-radius: 3px; overflow: hidden;">
                <div style="width: ${c.utilPct}%; height: 100%; background: var(--panel); border-radius: 3px;"></div>
              </div>
            </div>
          </div>

          <div style="background: rgba(0,0,0,0.25); border-radius: 8px; padding: 8px 12px; font-size: 11.5px; display: flex; flex-direction: column; gap: 7px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <div>📅 สรุปยอดรอบบิล: <strong>ทุกวันที่ ${c.statementDay}</strong></div>
              <div>⏰ ครบกำหนดชำระ: <strong>ทุกวันที่ ${c.dueDay}</strong></div>
            </div>
            <div style="display: flex; justify-content: center;">
              <span style="background: rgba(255,255,255,0.95); color: ${payColor}; border-radius: 20px; padding: 3px 11px; font-size: 11px; font-weight: 800; white-space: nowrap;">${payPill}</span>
            </div>
          </div>

          <button class="btn-edit-cc-card" data-id="${c.id}" style="margin-top: 10px; width: 100%; background: rgba(255,255,255,0.95); color: var(--solid-ink); border: none; padding: 7px; border-radius: 6px; font-size: 12px; font-weight: 700; cursor: pointer;">
            ✏️ แก้ไขวงเงินและรอบบิล
          </button>
        </div>
      `;
      }).join('');

      const rowsHtml = activeTxs.map(t => {
        const isExpense = t.type === 'รายจ่าย' || t.type === 'หนี้สิน';
        const isBill = t.type === 'บิล';
        const isIncome = t.type === 'รายรับ' || t.type === 'เงินคืน';
        const isInstallment = t.type === 'ผ่อนชำระ';
        const isPayment = t.isPaymentRow === true;

        let badgeBg = 'var(--down-soft)';
        let badgeColor = 'var(--down)';
        let typeLabel = t.type || 'รายจ่าย';

        if (isPayment) {
          badgeBg = 'var(--up-soft-3)';
          badgeColor = 'var(--up-2)';
        } else if (isInstallment) {
          badgeBg = 'var(--warn-soft-2)';
          badgeColor = 'var(--orange)';
        } else if (isIncome) {
          badgeBg = 'var(--up-soft)';
          badgeColor = 'var(--up-2)';
        } else if (isBill) {
          badgeBg = 'var(--amber-soft)';
          badgeColor = 'var(--warn)';
        }

        const amtSign = (isIncome || isPayment) ? `+${fmt(t.amount)}` : `-${fmt(t.amount)}`;
        const amtColor = (isIncome || isPayment) ? 'var(--up-2)' : 'var(--down)';

        return `
          <tr style="border-bottom: 1px solid var(--line-soft); transition: background 0.15s;" onmouseover="this.style.background='var(--panel-2)'" onmouseout="this.style.background='transparent'">
            <td style="padding: 12px 14px; font-size: 13px; color: var(--txt-mid); white-space: nowrap;">${this.formatDateTh(t.date)}</td>
            <td style="padding: 12px 14px; white-space: nowrap;">
              <span style="background: ${badgeBg}; color: ${badgeColor}; border: 1px solid var(--line); font-size: 11.5px; font-weight: 700; padding: 3px 8px; border-radius: 12px; display: inline-block;">
                ${typeLabel}
              </span>
            </td>
            <td style="padding: 12px 14px; font-size: 13px; font-weight: 600; color: var(--txt-mid); white-space: nowrap;">${t.category || t.categoryDetail || '-'}</td>
            <td style="padding: 12px 14px; font-size: 13.5px; font-weight: 800; color: ${amtColor}; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums;">
              ${amtSign}
            </td>
            <td style="padding: 12px 14px; font-size: 13px; color: var(--txt-soft); white-space: nowrap;">${t.account || t.accountName || curCard.name}</td>
            <td style="padding: 12px 14px; font-size: 13px; color: var(--txt-muted);">${t.detail || t.desc || t.note || t.memo || t.description || '-'}</td>
            <td style="padding: 12px 14px; font-size: 13px; color: var(--txt-faint); text-align: center;">-</td>
          </tr>
        `;
      }).join('');

      container.innerHTML = `
        <div class="portfolio-container" style="width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 0 0 30px 0 !important; text-align: left;">
          
          <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 16px;">
            <div style="background: var(--amber-soft); color: var(--warn); width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; border-radius: 10px; font-size: 22px; flex-shrink: 0;">💳</div>
            <div style="text-align: left;">
              <div style="font-size: 11px; text-transform: uppercase; color: var(--txt-muted); font-weight: 700; letter-spacing: 0.5px;">CREDIT CARDS & DEBT MANAGEMENT</div>
              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: var(--txt-strong);">รอบบิลบัตรเครดิต & หนี้สิน</h1>
                <span style="background: var(--inset); color: var(--txt-soft); padding: 2px 8px; border-radius: 6px; font-size: 12px; font-weight: 600;">${cards.length} ใบ</span>
              </div>
            </div>
          </div>

          ${renderTopTabs()}

          <div class="summary-cards-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; margin-bottom: 24px;">
            <div class="stat-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
              <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">🔴 หนี้ค้างชำระรวม (Total Debt)</div>
              <div class="card-value" style="font-size: 22px; font-weight: 900; color: var(--down);">฿${fmt(totalDebtAllCards)}</div>
              <div class="card-subtext" style="font-size: 11px; color: var(--txt-muted); margin-top: 6px;">ยอดรูดสะสมที่ต้องชำระรอบนี้</div>
            </div>

            <div class="stat-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
              <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">🛡️ วงเงินคงเหลือรวม (Available Credit)</div>
              <div class="card-value" style="font-size: 22px; font-weight: 900; color: var(--up-2);">฿${fmt(totalAvailAll)}</div>
              <div class="card-subtext" style="font-size: 11px; color: var(--txt-muted); margin-top: 6px;">จากวงเงินรวม ฿${fmt(totalLimitAllCards)}</div>
            </div>

            <div class="stat-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
              <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">📊 อัตราการใช้วงเงิน (Credit Utilization)</div>
              <div class="card-value" style="font-size: 22px; font-weight: 900; color: var(--accent);">${totalUtilPct}%</div>
              <div class="card-subtext" style="font-size: 11px; color: var(--accent); margin-top: 6px;">เกณฑ์แนะนำควรต่ำกว่า 30-40%</div>
            </div>

            <div class="stat-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
              <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">💳 บัตรที่เปิดใช้งาน</div>
              <div class="card-value" style="font-size: 22px; font-weight: 900; color: var(--txt-strong);">${cards.length} ใบ</div>
              <div class="card-subtext" style="font-size: 11px; color: var(--up); margin-top: 6px;">ชำระเต็มจำนวน ไม่มีดอกเบี้ยสะสม</div>
            </div>
          </div>

          <h3 style="margin: 0 0 14px; font-size: 15px; font-weight: 800; color: var(--txt-strong);">บัตรเครดิต & รอบบิลของคุณ (${cards.length} ใบ):</h3>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; margin-bottom: 26px;">
            ${cardBoxesHtml}
          </div>

          <div style="background: var(--panel); border: 1.5px solid var(--line); border-radius: 14px; padding: 22px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 18px; flex-wrap: wrap; gap: 14px;">
              <div>
                <h3 style="margin: 0; font-size: 16px; font-weight: 800; color: var(--txt-strong); display: flex; align-items: center; gap: 6px;">
                  <span>🧾</span> รายการรูดใช้จ่ายบัตรเครดิต (${curCard ? curCard.name : 'ไม่มีบัตร'})
                </h3>
                <div style="font-size: 12.5px; color: var(--txt-muted); margin-top: 4px;">
                  รอบบิล: <strong>${startCycleDate}</strong> ถึง <strong>${endCycleDate}</strong> | ครบกำหนดชำระ: <strong style="color: var(--down);">${dueDate}</strong>
                </div>
              </div>

              <div style="display: flex; gap: 10px; align-items: center;">
                <div>
                  <label style="display: block; font-size: 11px; font-weight: 700; color: var(--txt-muted); margin-bottom: 3px;">บัตรเครดิต</label>
                  <select id="cc-select-card-dropdown" style="padding: 7px 12px; border: 1.5px solid var(--line-2); border-radius: 8px; font-size: 13px; font-weight: 700; color: var(--txt-strong); background: var(--panel); cursor: pointer;">
                    ${cards.length > 0 ? cards.map((c, i) => `<option value="${i}" ${i === activeIdx ? 'selected' : ''}>${c.name}</option>`).join('') : '<option value="">ไม่มีบัตรเครดิต</option>'}
                  </select>
                </div>

                <div>
                  <label style="display: block; font-size: 11px; font-weight: 700; color: var(--txt-muted); margin-bottom: 3px;">รอบบิล</label>
                  <select id="cc-select-month-dropdown" style="padding: 7px 12px; border: 1.5px solid var(--line-2); border-radius: 8px; font-size: 13px; font-weight: 700; color: var(--txt-strong); background: var(--panel); cursor: pointer;">
                    ${monthOptionsHtml}
                  </select>
                </div>
              </div>
            </div>

            ${(() => {
              const cycleLabel = `${thMonths[selMonth - 1]} ${selYear}`;
              const sc = curPay.paid
                ? { bg: 'var(--up-soft)', border: 'var(--up-line)', color: 'var(--up-2)' }
                : curPay.overdue
                  ? { bg: 'var(--down-soft)', border: 'var(--down-line)', color: 'var(--down)' }
                  : { bg: 'var(--warn-soft)', border: 'var(--warn-line)', color: 'var(--warn-3)' };
              const mainText = curPay.paid
                ? `✅ ชำระรอบบิล ${cycleLabel} แล้ว · ${this.formatDateTh(curPay.latestDate)}${curPay.totalPaid ? ` · ฿${fmt(curPay.totalPaid)}` : ''}`
                : curPay.overdue
                  ? `⚠️ ยังไม่พบการชำระรอบบิล ${cycleLabel} · เลยกำหนด ${this.formatDateTh(curPay.dueDate)} แล้ว ${Math.abs(curPay.daysLeft)} วัน`
                  : curPay.daysLeft === 0
                    ? `⏳ ยังไม่พบการชำระรอบบิล ${cycleLabel} · ครบกำหนดวันนี้ (${this.formatDateTh(curPay.dueDate)})`
                    : `⏳ ยังไม่พบการชำระรอบบิล ${cycleLabel} · ครบกำหนด ${this.formatDateTh(curPay.dueDate)} (อีก ${curPay.daysLeft} วัน)`;
              const subText = curPay.paid
                ? (curPayPartial
                    ? `ชำระบางส่วน · ยอดใช้สุทธิรอบนี้ ฿${fmt(netUsageTotal)}`
                    : `ชำระครบตามยอดใช้สุทธิรอบนี้ (฿${fmt(netUsageTotal)})`)
                : 'ตรวจจากรายการประเภท "จ่ายบัตรเครดิต" ที่บันทึกไว้';
              return `
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; border: 1px solid ${sc.border}; background: ${sc.bg}; border-radius: 10px; padding: 11px 14px; margin-bottom: 16px;">
                  <div style="font-size: 13px; font-weight: 800; color: ${sc.color};">${mainText}</div>
                  <div style="font-size: 11.5px; font-weight: 600; color: var(--txt-muted);">${subText}</div>
                </div>
              `;
            })()}

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-bottom: 20px;">
              <div style="border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; background: var(--panel-flat);">
                <div style="font-size: 11.5px; font-weight: 600; color: var(--txt-muted); margin-bottom: 6px;">ช่วงรอบบิล</div>
                <div style="font-size: 15px; font-weight: 800; color: var(--txt-strong);">${this.formatDateTh(startCycleDate)} - ${this.formatDateTh(endCycleDate)}</div>
              </div>

              <div style="border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; background: var(--panel-flat);">
                <div style="font-size: 11.5px; font-weight: 600; color: var(--txt-muted); margin-bottom: 6px;">ยอดใช้บัตร</div>
                <div style="font-size: 18px; font-weight: 900; color: var(--down);">฿${fmt(cardUsageTotal)}</div>
              </div>

              <div style="border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; background: var(--panel-flat);">
                <div style="font-size: 11.5px; font-weight: 600; color: var(--txt-muted); margin-bottom: 6px;">เครดิตคืนเข้าบัตร</div>
                <div style="font-size: 18px; font-weight: 900; color: var(--up-2);">฿${fmt(creditRefundTotal)}</div>
              </div>

              <div style="border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; background: var(--panel-flat);">
                <div style="font-size: 11.5px; font-weight: 600; color: var(--txt-muted); margin-bottom: 6px;">ยอดใช้สุทธิ</div>
                <div style="font-size: 18px; font-weight: 900; color: var(--down);">฿${fmt(netUsageTotal)}</div>
              </div>
            </div>

            <div style="overflow-x: auto; border: 1px solid var(--line-soft); border-radius: 10px;">
              <table class="custom-table" style="width: 100%; border-collapse: collapse; font-size: 13px; text-align: left;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--line); color: var(--txt-soft); font-size: 12px; font-weight: 700; background: var(--panel-2);">
                    <th class="th-sortable" data-field="date" style="padding: 12px 14px; white-space: nowrap; cursor: pointer; user-select: none;">
                      วันที่ ${this.sortField === 'date' ? (this.sortOrder === 'desc' ? '🔽' : '🔼') : '↕️'}
                    </th>
                    <th style="padding: 12px 14px; white-space: nowrap;">ประเภท</th>
                    <th style="padding: 12px 14px; white-space: nowrap;">หมวดหมู่ย่อย</th>
                    <th class="th-sortable" data-field="amount" style="padding: 12px 14px; text-align: right; white-space: nowrap; cursor: pointer; user-select: none;">
                      จำนวนเงิน ${this.sortField === 'amount' ? (this.sortOrder === 'desc' ? '🔽' : '🔼') : '↕️'}
                    </th>
                    <th style="padding: 12px 14px; white-space: nowrap;">บัญชี</th>
                    <th style="padding: 12px 14px;">รายละเอียด</th>
                    <th style="padding: 12px 14px; text-align: center; white-space: nowrap;">บัญชีปลายทาง</th>
                  </tr>
                </thead>
                <tbody>
                  ${rowsHtml || '<tr><td colspan="7" style="text-align: center; padding: 36px; color: var(--txt-faint); font-size: 13.5px;">ไม่มีรายการใช้จ่ายในรอบบิลนี้</td></tr>'}
                </tbody>
              </table>
            </div>

          </div>

        </div>
      `;
      return;
    }

    // ----------------------------------------------------
    // โหมด 2: สัญญาผ่อนชำระ & หนี้สิน
    // ----------------------------------------------------
    const debts = this.withCardPaidProgress(this.getDebts());
    const activeDebts = debts.filter(d => !d.isClosed);
    const totalRemainingDebt = activeDebts.reduce((sum, d) => sum + Math.max(0, d.totalDebt - d.paidAmount), 0);
    const totalMonthlyBurden = activeDebts.reduce((sum, d) => sum + d.monthlyPayment, 0);
    const closedCount = debts.filter(d => d.isClosed).length;

    const rowsHtml = debts.map(d => {
      const remaining = Math.max(0, d.totalDebt - d.paidAmount);
      const pct = d.totalMonths > 0 ? Math.min(100, Math.round((d.paidMonths / d.totalMonths) * 100)) : 0;
      const isComplete = d.isClosed || d.paidMonths >= d.totalMonths || remaining <= 0;

      let endCellHtml = '';
      if (isComplete) {
        endCellHtml = `
          <div style="display: inline-flex; flex-direction: column; align-items: center; background: var(--up-soft); border: 1px solid var(--up-line-2); padding: 3px 8px; border-radius: 16px;">
            <span style="color: var(--up-2); font-size: 11px; font-weight: 800; line-height: 1.2;">ปิดหนี้แล้ว</span>
            <span style="color: var(--up-4); font-size: 10.5px; font-weight: 600; line-height: 1.2;">${this.formatDateTh(d.closedDate || d.endDate)}</span>
          </div>
        `;
      } else {
        endCellHtml = `<span style="font-weight: 700; color: var(--txt-strong); font-size: 12.5px;">${this.formatDateTh(d.endDate)}</span>`;
      }

      const barColor = isComplete ? 'var(--up-3)' : 'var(--orange)';
      const dotColor = isComplete ? 'var(--up-3)' : 'var(--orange)';

      return `
        <tr style="border-bottom: 1px solid var(--line-soft); transition: background 0.15s;" onmouseover="this.style.background='var(--panel-2)'" onmouseout="this.style.background='transparent'">
          <td style="padding: 12px 14px; font-weight: 800; color: var(--txt-strong); font-size: 13.5px; white-space: nowrap;">
            ${d.name}
          </td>
          <td style="padding: 12px 14px; text-align: right; font-weight: 800; color: var(--txt-strong); font-size: 13.5px; white-space: nowrap; font-variant-numeric: tabular-nums;">
            ${fmt(d.totalDebt)}
          </td>
          <td style="padding: 12px 14px; text-align: right; font-weight: 800; color: var(--txt-strong); font-size: 13px; white-space: nowrap; font-variant-numeric: tabular-nums;">
            ${fmt(d.monthlyPayment)}
          </td>
          <td style="padding: 12px 14px; text-align: center; color: var(--txt-soft); font-size: 12px; font-weight: 600; white-space: nowrap;">
            ${this.formatDateTh(d.startDate)}
          </td>
          <td style="padding: 12px 14px; text-align: center; white-space: nowrap;">
            ${endCellHtml}
          </td>
          <td style="padding: 12px 14px; text-align: right; font-weight: 800; color: var(--up-2); font-size: 13px; white-space: nowrap; font-variant-numeric: tabular-nums;">
            ${fmt(d.paidAmount)}
          </td>
          <td style="padding: 12px 14px; text-align: right; font-weight: 800; color: ${remaining > 0 ? 'var(--down)' : 'var(--txt-muted)'}; font-size: 13.5px; white-space: nowrap; font-variant-numeric: tabular-nums;">
            ${fmt(remaining)}
          </td>
          <td style="padding: 12px 14px; text-align: center; font-weight: 800; color: var(--txt-strong); font-size: 12.5px; white-space: nowrap;">
            ${String(d.paidMonths).padStart(2, '0')}/${String(d.totalMonths).padStart(2, '0')}
          </td>
          <td style="padding: 12px 14px; width: 100px; vertical-align: middle;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="width: 7px; height: 7px; border-radius: 50%; background: ${dotColor}; flex-shrink: 0;"></span>
              <div style="flex: 1; height: 6px; background: var(--line); border-radius: 3px; overflow: hidden; width: 60px;">
                <div style="width: ${pct}%; height: 100%; background: ${barColor}; border-radius: 3px;"></div>
              </div>
            </div>
          </td>
          <td style="padding: 12px 14px; text-align: center; white-space: nowrap;">
            <button class="btn-manage-debt" data-id="${d.id}" style="background: var(--solid-slate-3); color: var(--on-ink); border: none; padding: 5px 12px; border-radius: 6px; font-size: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; box-shadow: 0 1px 2px rgba(0,0,0,0.08);">
              <span>⚙️️</span> จัดการ
            </button>
          </td>
        </tr>
      `;
    }).join('');

    container.innerHTML = `
      <div class="portfolio-container" style="width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 0 0 30px 0 !important; text-align: left;">
        
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 14px; width: 100%;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div style="background: var(--pink-soft); color: var(--pink-ink); width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; border-radius: 10px; font-size: 22px; flex-shrink: 0;">🏷️</div>
            <div style="text-align: left;">
              <div style="font-size: 11px; text-transform: uppercase; color: var(--txt-muted); font-weight: 700; letter-spacing: 0.5px;">DEBT & INSTALLMENT TRACKER</div>
              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: var(--txt-strong);">ภาระหนี้สิน & สัญญาผ่อนชำระ</h1>
                <span style="background: var(--inset); color: var(--txt-soft); padding: 2px 8px; border-radius: 6px; font-size: 12px; font-weight: 600;">${debts.length} สัญญา</span>
              </div>
            </div>
          </div>

          <div>
            <button id="btn-open-add-debt" style="background: var(--accent); color: var(--on-accent); border: none; font-weight: 700; padding: 8px 16px; border-radius: 6px; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.08);">
              <span>➕</span> เพิ่มสัญญาผ่อนใหม่
            </button>
          </div>
        </div>

        ${renderTopTabs()}

        <div class="summary-cards-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; margin-bottom: 22px;">
          <div class="stat-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
            <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">🔴 หนี้สินคงค้างทั้งหมด (Remaining Debt)</div>
            <div class="card-value" style="font-size: 22px; font-weight: 900; color: var(--down);">฿${fmt(totalRemainingDebt)}</div>
            <div class="card-subtext" style="font-size: 11px; color: var(--txt-muted); margin-top: 6px;">ยอดหนี้ที่ต้องชำระจนจบสัญญา</div>
          </div>

          <div class="stat-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
            <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">⚡ ภาระผ่อนต่องวดปัจจุบัน (Monthly Burden)</div>
            <div class="card-value" style="font-size: 22px; font-weight: 900; color: var(--accent);">฿${fmt(totalMonthlyBurden)}</div>
            <div class="card-subtext" style="font-size: 11px; color: var(--accent); margin-top: 6px;">ยอดที่ต้องจ่ายในแต่ละเดือน</div>
          </div>

          <div class="stat-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
            <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">🎉 ปิดหนี้สำเร็จแล้ว (Closed Contracts)</div>
            <div class="card-value" style="font-size: 22px; font-weight: 900; color: var(--up-2);">${closedCount} รายการ</div>
            <div class="card-subtext" style="font-size: 11px; color: var(--up); margin-top: 6px;">ผ่อนหมดครบงวดเรียบร้อย</div>
          </div>
        </div>

        <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.03); overflow: hidden;">
          <div style="overflow-x: auto; width: 100%;">
            <table class="custom-table" style="width: 100%; min-width: 900px; border-collapse: collapse; font-size: 13px; text-align: left;">
              <thead>
                <tr style="background: var(--panel-2); border-bottom: 2px solid var(--line); color: var(--txt-soft); font-size: 12px; font-weight: 800;">
                  <th style="padding: 12px 14px; white-space: nowrap;">รายการ</th>
                  <th style="padding: 12px 14px; text-align: right; white-space: nowrap;">ยอดหนี้</th>
                  <th style="padding: 12px 14px; text-align: right; white-space: nowrap;">ผ่อน/เดือน</th>
                  <th style="padding: 12px 14px; text-align: center; white-space: nowrap;">วันที่เริ่ม</th>
                  <th style="padding: 12px 14px; text-align: center; white-space: nowrap;">วันที่ครบ</th>
                  <th style="padding: 12px 14px; text-align: right; white-space: nowrap;">จ่ายแล้ว</th>
                  <th style="padding: 12px 14px; text-align: right; white-space: nowrap;">คงเหลือ</th>
                  <th style="padding: 12px 14px; text-align: center; white-space: nowrap;">เดือน</th>
                  <th style="padding: 12px 14px; text-align: center; white-space: nowrap;">ความคืบหน้า</th>
                  <th style="padding: 12px 14px; text-align: center; white-space: nowrap;">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml || '<tr><td colspan="10" style="text-align: center; padding: 30px; color: var(--txt-faint);">ยังไม่มีรายการหนี้สินหรือสัญญาผ่อนชำระ</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    `;
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => DebtModule.init());
} else {
  DebtModule.init();
}