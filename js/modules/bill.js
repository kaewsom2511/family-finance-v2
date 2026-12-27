/**
 * js/modules/bill.js
 * รอบบิลประจำ (ค่าไฟ/ค่าน้ำ/ค่าโทรศัพท์/ค่าอินเทอร์เน็ต/ประกัน) และวันครบชำระของบัตรเครดิต
 * ตรวจจับรอบจากประวัติรายการในบัญชีรายรับรายจ่าย แล้วนับวันครบกำหนดเองทั้งหมด (ไม่มี backend)
 */

const BillModule = {
  STORAGE_KEY: 'family-finance:bill-schedules',
  HORIZON_DAYS: 30,
  BANNER_DAYS: 7,
  MIN_SAMPLES: 3,
  LOOKBACK_MONTHS: 12,
  DEFAULT_ALERT_DAYS: 3,

  _storeCache: null,

  // ----------------------------------------------------
  // ตัวช่วยวันที่ (ใช้ UTC ทั้งหมด กันวันเลื่อนตาม timezone)
  // ----------------------------------------------------
  pad(n) { return String(n).padStart(2, '0'); },

  fmt(dt) { return `${dt.getUTCFullYear()}-${this.pad(dt.getUTCMonth() + 1)}-${this.pad(dt.getUTCDate())}`; },

  parseIso(iso) {
    const p = String(iso || '').slice(0, 10).split('-').map(Number);
    if (p.length !== 3 || p.some((n) => !Number.isFinite(n))) return null;
    return { y: p[0], m: p[1], d: p[2] };
  },

  asDate(iso) {
    const p = this.parseIso(iso);
    return p ? new Date(Date.UTC(p.y, p.m - 1, p.d)) : null;
  },

  todayIso() {
    const n = new Date();
    return `${n.getFullYear()}-${this.pad(n.getMonth() + 1)}-${this.pad(n.getDate())}`;
  },

  daysInMonth(y, m1) { return new Date(Date.UTC(y, m1, 0)).getUTCDate(); },

  addDaysIso(iso, n) {
    const d = this.asDate(iso);
    return d ? this.fmt(new Date(d.getTime() + n * 86400000)) : '';
  },

  // วันสุดท้ายของเดือนต้องปัดลง (เช่น รอบที่ 31 → ก.พ. เป็น 28) ไม่ใช่เลยไปเดือนถัดไป
  addMonthsIso(iso, n) {
    const d = this.asDate(iso);
    if (!d) return '';
    const months = d.getUTCMonth() + n;
    const y = d.getUTCFullYear() + Math.floor(months / 12);
    const m = ((months % 12) + 12) % 12;
    const day = Math.min(d.getUTCDate(), this.daysInMonth(y, m + 1));
    return this.fmt(new Date(Date.UTC(y, m, day)));
  },

  daysBetween(fromIso, toIso) {
    const a = this.asDate(fromIso);
    const b = this.asDate(toIso);
    if (!a || !b) return null;
    return Math.round((b - a) / 86400000);
  },

  // ----------------------------------------------------
  // ที่เก็บ schedule
  // ----------------------------------------------------
  getStore() {
    if (this._storeCache) return this._storeCache;
    let parsed = { schedules: [], dismissed: [] };
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data)) parsed = { schedules: data, dismissed: [] };
        else if (data && Array.isArray(data.schedules)) parsed = { schedules: data.schedules, dismissed: data.dismissed || [] };
      }
    } catch (e) {}
    this._storeCache = parsed;
    return parsed;
  },

  saveStore(patch) {
    const next = { schedules: patch.schedules || [], dismissed: patch.dismissed || [] };
    this._storeCache = next;
    try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(next)); } catch (e) {}
    return next;
  },

  getSchedules() { return this.getStore().schedules.slice(); },

  saveSchedule(patchSchedule) {
    const store = this.getStore();
    const list = store.schedules.slice();
    const idx = list.findIndex((s) => s.id === patchSchedule.id);
    const clean = {
      id: patchSchedule.id,
      name: String(patchSchedule.name || '').trim(),
      category: patchSchedule.category || 'ค่าไฟ',
      cadence: patchSchedule.cadence || 'monthly',
      anchorDay: Math.min(31, Math.max(1, parseInt(patchSchedule.anchorDay, 10) || 1)),
      anchorMonth: patchSchedule.anchorMonth || null,
      anchorFrom: patchSchedule.anchorFrom || null,
      amount: Number(patchSchedule.amount) || 0,
      alertDays: Math.min(30, Math.max(1, parseInt(patchSchedule.alertDays, 10) || this.DEFAULT_ALERT_DAYS)),
      enabled: patchSchedule.enabled !== false,
      source: patchSchedule.source || 'manual',
      key: patchSchedule.key || this.keyFor(patchSchedule)
    };
    if (idx === -1) list.unshift(clean);
    else list[idx] = { ...list[idx], ...clean };
    // มีบิลชื่อนี้อยู่แล้ว → เลิกซ่อนข้อเสนอที่ตรงกัน (เคยลบ/เคยกด "ไม่ต้องเตือน" ไว้)
    const dismissed = store.dismissed.filter((k) => k !== clean.key);
    this.saveStore({ schedules: list, dismissed });
    return clean;
  },

  // คีย์ใช้จับคู่ "บิลที่ติดตาม" กับ "กลุ่มที่ตรวจจับได้จากประวัติ"
  // ทุก schedule มีคีย์เสมอ (แม้เพิ่มเอง) ไม่งั้นบิลที่เพิ่มมือจะโผล่ซ้ำเป็นข้อเสนออัตโนมัติอีกใบ
  keyFor(schedule) {
    return `${String(schedule.category || '').trim()}|${this.normText(schedule.name)}`;
  },

  removeSchedule(id) {
    const store = this.getStore();
    const gone = store.schedules.find((s) => s.id === id);
    const dismissed = store.dismissed.slice();
    // ลบ = ไม่ต้องการบิลนี้ → ปิดข้อเสนอของบิลเดียวกันที่ตรวจจับจากประวัติด้วย ไม่งั้นมันเด้งกลับมาทันที
    if (gone && gone.key && !dismissed.includes(gone.key)) dismissed.push(gone.key);
    this.saveStore({ schedules: store.schedules.filter((s) => s.id !== id), dismissed });
  },

  setScheduleEnabled(id, enabled) {
    const store = this.getStore();
    this.saveStore({
      schedules: store.schedules.map((s) => (s.id === id ? { ...s, enabled } : s)),
      dismissed: store.dismissed
    });
  },

  dismissCandidate(key) {
    const store = this.getStore();
    const dismissed = store.dismissed.slice();
    if (key && !dismissed.includes(key)) dismissed.push(key);
    this.saveStore({ schedules: store.schedules, dismissed });
  },

  restoreDismissed(key) {
    const store = this.getStore();
    this.saveStore({
      schedules: store.schedules,
      dismissed: store.dismissed.filter((k) => k !== key)
    });
  },

  // ----------------------------------------------------
  // แหล่งข้อมูล: รายการเงินเข้าออก (อ่านตรงกับที่หน้าหนี้สินใช้)
  // ----------------------------------------------------
  getTransactions() {
    try {
      let key = 'family-finance:cashflow:v2';
      let allowLegacy = false;
      if (typeof CreditCardModule !== 'undefined' && CreditCardModule.getUserContext) {
        const ctx = CreditCardModule.getUserContext();
        key = ctx.cashflowKey || key;
        allowLegacy = !ctx.isMember;
      }
      const raw = localStorage.getItem(key) || (allowLegacy ? localStorage.getItem('family-finance:cashflow:v1') : null);
      if (!raw) return [];
      const state = JSON.parse(raw);
      const list = Array.isArray(state) ? state : (state && state.transactions) || [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  },

  normText(v) {
    return String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();
  },

  txDetail(t) {
    return String(t.detail || t.desc || t.description || '').trim();
  },

  // ----------------------------------------------------
  // ตรวจจับรอบจากประวัติ: กลุ่มละ >= 3 ตัวอย่างใน 12 เดือนล่าสุด
  // ----------------------------------------------------
  detectCandidates() {
    const today = this.todayIso();
    const since = this.addMonthsIso(today, -this.LOOKBACK_MONTHS);
    const groups = {};

    this.getTransactions().forEach((t) => {
      if (!t || t.type !== 'บิล') return;
      const date = String(t.date || '').slice(0, 10);
      const amount = parseFloat(t.amount) || 0;
      const category = String(t.category || '').trim();
      const detail = this.txDetail(t);
      if (!date || date < since || amount <= 0 || !category) return;
      const key = `${category}|${this.normText(detail)}`;
      if (!groups[key]) groups[key] = { key, category, detail, samples: [] };
      groups[key].samples.push({ date, amount, day: this.parseIso(date).d });
    });

    const store = this.getStore();
    const trackedKeys = new Set(store.schedules.map((s) => s.key).filter(Boolean));
    // รายการ "จ่ายบัตรเครดิต" ของบัตรที่ติดตามอยู่แล้ว ไม่ต้องเสนอซ้ำเป็นบิลใหม่
    const cardNames = [];
    this.getCardSchedules().forEach((cs) => (cs.matchNames || []).forEach((n) => cardNames.push(n)));
    const isTrackedCardPayment = (g) => {
      if (String(g.category || '').trim() !== 'จ่ายบัตรเครดิต') return false;
      const detail = this.normText(g.detail);
      return !!detail && cardNames.some((n) => n && detail.includes(n));
    };

    return Object.values(groups)
      .filter((g) => g.samples.length >= this.MIN_SAMPLES)
      .filter((g) => !trackedKeys.has(g.key) && !store.dismissed.includes(g.key))
      .filter((g) => !isTrackedCardPayment(g))
      .map((g) => {
        const sorted = g.samples.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
        const gaps = [];
        for (let i = 1; i < sorted.length; i++) gaps.push(this.daysBetween(sorted[i - 1].date, sorted[i].date));
        const medianGap = this.median(gaps);
        const cadence = this.cadenceFromGap(medianGap);
        return {
          key: g.key,
          name: g.detail || g.category,
          category: g.category,
          cadence,
          anchorDay: Math.round(this.median(g.samples.map((s) => s.day))),
          anchorMonth: this.parseIso(sorted[0].date).m,
          anchorFrom: sorted[0].date,
          amount: Math.round(this.median(g.samples.map((s) => s.amount)) * 100) / 100,
          samples: g.samples.length,
          lastPaidDate: sorted[sorted.length - 1].date,
          medianGap
        };
      })
      .sort((a, b) => (a.lastPaidDate < b.lastPaidDate ? 1 : -1));
  },

  median(values) {
    const nums = (values || []).map(Number).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
    if (!nums.length) return 0;
    const mid = Math.floor(nums.length / 2);
    return nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
  },

  // ระยะห่างมาตรฐานของบิลไทย: รายสัปดาห์ 7 / เดือน ~30 / ไตรมาส ~91 / ปี ~365
  cadenceFromGap(medianGap) {
    const g = Number(medianGap) || 0;
    if (!g) return 'monthly';
    if (g <= 10) return 'weekly';
    if (g <= 50) return 'monthly';
    if (g <= 140) return 'quarterly';
    return 'annual';
  },

  // ----------------------------------------------------
  // บัตรเครดิต: projecting จาก config เดิม ไม่เก็บซ้ำ
  // ----------------------------------------------------
  getCardSchedules() {
    if (typeof CreditCardModule === 'undefined' || !CreditCardModule.getCardConfigs) return [];
    return (CreditCardModule.getCardConfigs() || []).map((c) => ({
      id: `card:${c.id}`,
      name: c.name || 'บัตรเครดิต',
      category: 'จ่ายบัตรเครดิต',
      cadence: 'monthly',
      anchorDay: parseInt(c.dueDay, 10) || 1,
      statementDay: parseInt(c.statementDay, 10) || null,
      amount: 0,
      alertDays: this.DEFAULT_ALERT_DAYS,
      enabled: true,
      source: 'card',
      cardId: c.id,
      matchNames: (c.accountMatchNames || []).concat(c.name || []).map((n) => this.normText(n)).filter(Boolean)
    }));
  },

  // "จ่ายแล้ว" อ่านจากประวัติรายการเสมอ (เก็บเฉพาะรอบ/วันที่ไว้ ไม่เก็บยอดจ่าย)
  // ยอมรับทั้งประเภท "บิล" และ "รายจ่าย" เพราะบางบ้านบันทึกบิลเป็นรายจ่ายธรรมดา
  paymentDates(schedule) {
    const PAYABLE_TYPES = ['บิล', 'รายจ่าย', 'bill', 'expense'];
    const target = this.normText(schedule.name);
    const matches = this.getTransactions().filter((t) => {
      if (!t || !PAYABLE_TYPES.includes(String(t.type || '').trim())) return false;
      if (String(t.category || '').trim() !== String(schedule.category || '').trim()) return false;
      const date = String(t.date || '').slice(0, 10);
      if (!date || (parseFloat(t.amount) || 0) <= 0) return false;
      if (schedule.source === 'card') {
        const haystack = this.normText(this.txDetail(t)) + ' ' + this.normText(t.account || t.accountName || '');
        return (schedule.matchNames || []).some((n) => haystack.includes(n));
      }
      if (!target) return true;
      const detail = this.normText(this.txDetail(t));
      return !detail || detail === target || detail.includes(target) || target.includes(detail);
    });
    return Array.from(new Set(matches.map((t) => String(t.date).slice(0, 10)))).sort();
  },

  lastPaymentDate(schedule) {
    const dates = this.paymentDates(schedule);
    return dates.length ? dates[dates.length - 1] : null;
  },

  // ----------------------------------------------------
  // เอนจินวันครบกำหนด (pure — ทดสอบใน Node ได้)
  // ----------------------------------------------------
  occurrencesInRange(schedule, startIso, endIso) {
    const out = [];
    if (schedule.cadence === 'weekly') {
      const step = schedule.intervalDays || 7;
      const start = this.asDate(startIso);
      const end = this.asDate(endIso);
      let d = this.asDate(schedule.anchorFrom || schedule.lastPaidDate || startIso);
      if (!d || !start || !end) return out;
      while (d.getTime() > start.getTime()) d = new Date(d.getTime() - step * 86400000);
      let guard = 0;
      while (d.getTime() <= end.getTime() && guard++ < 200) {
        if (d.getTime() >= start.getTime()) out.push(this.fmt(d));
        d = new Date(d.getTime() + step * 86400000);
      }
      return out;
    }

    const stepM = { monthly: 1, quarterly: 3, annual: 12 }[schedule.cadence] || 1;
    const sp = this.parseIso(startIso);
    const ep = this.parseIso(endIso);
    if (!sp || !ep) return out;
    let y = sp.y;
    let m = sp.m;
    const anchorMonth = schedule.anchorMonth || (schedule.anchorFrom ? this.parseIso(schedule.anchorFrom).m : null);
    if (anchorMonth) {
      let guard = 0;
      while (((m - anchorMonth) % stepM + stepM * 2) % stepM !== 0 && guard++ < 12) {
        m++;
        if (m > 12) { m = 1; y++; }
      }
    }
    let guard = 0;
    while (guard++ < 160) {
      const occ = this.occurrenceInMonth(schedule, y, m);
      if (occ > endIso) break;
      if (occ >= startIso) out.push(occ);
      m += stepM;
      while (m > 12) { m -= 12; y++; }
    }
    return out;
  },

  occurrenceInMonth(schedule, y, m1) {
    const day = Math.min(parseInt(schedule.anchorDay, 10) || 1, this.daysInMonth(y, m1));
    return `${y}-${this.pad(m1)}-${this.pad(day)}`;
  },

  // บัตรเครดิต: รอบบิลเดือนไหนไม่มีการใช้จ่าย (และไม่มีค่างวดผ่อนชำระ) = ไม่มีบิลรอบนั้น ไม่ต้องเตือน
  cardCycleHasBill(schedule, occIso) {
    if (!schedule || schedule.source !== 'card') return true;
    const p = this.parseIso(occIso);
    if (!p) return true;
    const sDay = parseInt(schedule.statementDay, 10) || 0;
    const dDay = parseInt(schedule.anchorDay, 10) || p.d;
    // เดือนของรอบบิล = เดือนของวันครบกำหนด (ถ้าวันครบไม่เกินวันตัดรอบ = เป็นบิลของรอบเดือนก่อนหน้า)
    let cy = p.y, cm = p.m;
    if (sDay && dDay <= sDay) { cm -= 1; if (cm === 0) { cm = 12; cy -= 1; } }
    if (!sDay) return true;
    const cycleEnd = `${cy}-${this.pad(cm)}-${this.pad(Math.min(sDay, this.daysInMonth(cy, cm)))}`;
    const prevMonth = cm - 1;
    const py = prevMonth === 0 ? cy - 1 : cy;
    const pm = prevMonth === 0 ? 12 : prevMonth;
    const cycleStart = `${py}-${this.pad(pm)}-${this.pad(Math.min(sDay + 1, this.daysInMonth(py, pm)))}`;

    const names = (schedule.matchNames || []).map((n) => this.normText(n)).filter(Boolean);
    const isCardTx = (t) => {
      if (!t) return false;
      if (t.accountId && schedule.cardId && t.accountId === schedule.cardId) return true;
      const acc = this.normText(t.account || t.accountName || '');
      return !!acc && names.some((n) => acc.includes(n));
    };
    let usage = 0;
    this.getTransactions().forEach((t) => {
      if (!isCardTx(t)) return;
      const date = String(t.date || '').slice(0, 10);
      if (!date || date < cycleStart || date > cycleEnd) return;
      if (String(t.category || '').trim() === 'จ่ายบัตรเครดิต') return;
      const type = String(t.type || '').trim();
      const amt = parseFloat(t.amount) || 0;
      if (type === 'รายจ่าย' || type === 'บิล' || type === 'หนี้สิน') usage += amt;
      else if (type === 'รายรับ' || type === 'เงินคืน') usage -= amt;
    });
    if (usage > 0.005) return true;
    return this.cardHasActiveInstallment(schedule, cy, cm);
  },

  cardHasActiveInstallment(schedule, cy, cm) {
    try {
      const key = (typeof DebtModule !== 'undefined' && DebtModule.getUserContext && DebtModule.getUserContext()?.storageKey) || 'family-finance:debt-plans';
      const raw = localStorage.getItem(key);
      if (!raw) return false;
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return false;
      const names = (schedule.matchNames || []).map((n) => this.normText(n)).filter(Boolean);
      const cycleIdx = cy * 12 + (cm - 1);
      return list.some((d) => {
        if (!d || d.isClosed) return false;
        const acc = this.normText(d.accountName || '');
        if (!acc || !names.some((n) => acc.includes(n))) return false;
        const terms = parseInt(d.totalMonths, 10) || 0;
        const startYm = String(d.startDate || '').slice(0, 7);
        if (!/^\d{4}-\d{2}$/.test(startYm)) return false;
        let endYm = String(d.endDate || '').slice(0, 7);
        if (!/^\d{4}-\d{2}$/.test(endYm)) {
          if (terms <= 0) return false;
          const si = parseInt(startYm.slice(0, 4), 10) * 12 + (parseInt(startYm.slice(5, 7), 10) - 1);
          const ei = si + terms - 1;
          endYm = `${Math.floor(ei / 12)}-${this.pad((ei % 12) + 1)}`;
        }
        const sIdx = parseInt(startYm.slice(0, 4), 10) * 12 + (parseInt(startYm.slice(5, 7), 10) - 1);
        const eIdx = parseInt(endYm.slice(0, 4), 10) * 12 + (parseInt(endYm.slice(5, 7), 10) - 1);
        return cycleIdx >= sIdx && cycleIdx <= eIdx;
      });
    } catch (e) {
      return false;
    }
  },

  // คืนสถานะรอบถัดไปของบิลหนึ่งรายการเทียบกับวันนี้
  dueState(schedule, todayIso) {
    const today = todayIso || this.todayIso();
    const payDates = schedule.lastPaidDate !== undefined
      ? (schedule.lastPaidDate ? [String(schedule.lastPaidDate).slice(0, 10)] : [])
      : this.paymentDates(schedule);
    const lastPaid = payDates.length ? payDates[payDates.length - 1] : null;
    // กรอบมองข้างหน้าต้องยาวพอสำหรับรอบปี/รอบไตรมาส ไม่งั้นบิลประเภทนี้จะหาวันครบถัดไปไม่เจอ
    const forwardDays = { annual: 400, quarterly: 130 }[schedule.cadence] || (this.HORIZON_DAYS + 15);
    // เผื่อรอบหัว/ท้ายไว้กำหนดขอบเขตการจ่ายล่วงหน้า (early) หรือจ่ายช้า (late)
    const start = this.addMonthsIso(today, -16);
    const end = this.addDaysIso(today, forwardDays + 40);
    const occAll = this.occurrencesInRange(
      { ...schedule, lastPaidDate: lastPaid },
      start,
      end
    );
    const evalStart = this.addMonthsIso(today, -13);
    const evalEnd = this.addDaysIso(today, forwardDays);
    const inEval = (o) => o >= evalStart && o <= evalEnd;

    // จ่ายก่อนวันครบกำหนด (เช่น จ่ายวันที่ 27 สำหรับบิลครบ 30) ให้นับเป็นของรอบนั้น
    // เงินจ่ายแต่ละครั้งจับคู่กับรอบที่ยังไม่ถูกจ่ายซึ่งวันครบกำหนดใกล้ที่สุด (เท่ากันเลือกวันเก่ากว่า)
    const settled = new Array(occAll.length).fill(false);
    payDates.forEach((p) => {
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < occAll.length; i++) {
        if (settled[i]) continue;
        const dist = Math.abs(this.daysBetween(p, occAll[i]));
        if (dist < bestDist) { bestDist = dist; bestIdx = i; }
      }
      if (bestIdx !== -1) settled[bestIdx] = true;
    });
    const firstSettled = settled.indexOf(true);

    // บัตรเครดิต: รอบที่ไม่มีรายการใช้จ่าย/ค่างวด ไม่ต้องแสดงบิลเดือนนั้น
    // (แต่ยังใช้ทุกรอบในการจับคู่การจ่าย เพื่อไม่ให้เงินที่จ่ายรอบอื่นไปนับรอบนี้)
    const isBillable = (i) => schedule.source !== 'card' || this.cardCycleHasBill(schedule, occAll[i]);

    let unpaid;
    if (!payDates.length) {
      // บิลที่ยังไม่เคยมีประวัติจ่าย: เริ่มนับจากวันนี้เป็นต้นไป ห้ามบอกว่าเป็นหนี้ค้างย้อนหลัง
      unpaid = occAll.filter((o, i) => o >= today && inEval(o) && isBillable(i));
    } else if (firstSettled === -1) {
      unpaid = occAll.filter((o, i) => !settled[i] && o > lastPaid && inEval(o) && isBillable(i));
    } else {
      unpaid = occAll.filter((o, i) => !settled[i] && i >= firstSettled && inEval(o) && isBillable(i));
    }
    const nextDue = unpaid.length ? unpaid[0] : null;
    const days = nextDue ? this.daysBetween(today, nextDue) : null;
    const missed = unpaid.filter((o) => o <= today).length;

    let status = 'no-data';
    if (nextDue && days < 0) status = 'overdue';
    else if (nextDue && days === 0) status = 'due-today';
    else if (nextDue && days <= (schedule.alertDays || this.DEFAULT_ALERT_DAYS)) status = 'due-soon';
    else if (nextDue) status = 'upcoming';

    return { nextDue, days, missed, status, lastPaidDate: lastPaid, occurrences: unpaid.slice(0, 3) };
  },

  // ทุกบิลที่ "ติดตามอยู่" (ยืนยันแล้ว + ที่ตั้งเอง + บัตรเครดิต) พร้อมสถานะ
  getTrackedItems(todayIso) {
    const today = todayIso || this.todayIso();
    const items = this.getSchedules()
      .concat(this.getCardSchedules())
      .filter((s) => s.enabled !== false)
      .map((s) => ({ ...s, ...this.dueState(s, today) }))
      .filter((s) => Number.isFinite(s.days))
      .sort((a, b) => a.days - b.days);
    return items;
  },

  // ----------------------------------------------------
  // ฝั่งแสดงผล
  // ----------------------------------------------------
  fmtBaht(n) { return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); },

  // คีย์ตรวจจับมีข้อความที่ผู้ใช้พิมพ์ปนอยู่ → escape ก่อนใส่ใน attribute
  esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  },

  dismissedLabel(key) {
    const parts = String(key || '').split('|');
    return parts.length > 1 ? parts.slice(1).join('|') : String(key || '');
  },

  fmtDate(iso) {
    const p = this.parseIso(iso);
    if (!p) return '-';
    return `${this.pad(p.d)}/${this.pad(p.m)}/${p.y + 543}`;
  },

  countdownLabel(item) {
    if (item.status === 'overdue') return `เกินกำหนด ${Math.abs(item.days)} วัน`;
    if (item.days === 0) return 'ครบกำหนดวันนี้';
    return `ครบใน ${item.days} วัน`;
  },

  statusStyle(item) {
    if (item.status === 'overdue' || item.status === 'due-today') return { bg: 'var(--down-soft)', border: 'var(--down-line)', color: 'var(--down)' };
    if (item.status === 'due-soon') return { bg: 'var(--warn-soft)', border: 'var(--warn-line)', color: 'var(--warn-3)' };
    return { bg: 'var(--accent-softer)', border: 'var(--accent-line)', color: 'var(--accent-3)' };
  },

  sourceLabel(s) {
    if (s.source === 'card') return 'บัตรเครดิต';
    if (s.source === 'auto') return 'ตรวจจับอัตโนมัติ';
    return 'ตั้งเอง';
  },

  bannerHtml(items) {
    const inWindow = items.filter((i) => i.days <= this.BANNER_DAYS);
    if (!inWindow.length) return '';
    const overdue = inWindow.filter((i) => i.status === 'overdue');
    const total = inWindow.reduce((s, i) => s + (i.amount || 0), 0);
    const nearest = inWindow[0];
    const tone = overdue.length ? { bg: 'var(--down-soft)', border: 'var(--down-line)', accent: 'var(--down)' }
      : { bg: 'var(--panel-2)', border: 'var(--line)', accent: 'var(--accent)' };

    return `
      <div id="bill-banner-inner" style="background: ${tone.bg}; border: 1px solid ${tone.border}; border-radius: 14px; padding: 16px 18px; display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; cursor: pointer;" data-bill-action="open-bills">
        <div style="min-width: 0;">
          <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: ${tone.accent}; font-weight: 800;">
            ${overdue.length ? `มีบิลเกินกำหนด ${overdue.length} รายการ` : `รอบบิลอีก ${this.BANNER_DAYS} วัน: ${inWindow.length} รายการ`}
          </div>
          <div style="font-size: 15px; font-weight: 800; color: var(--txt-strong); margin-top: 4px;">
            ${nearest.name} · ${this.countdownLabel(nearest)}
            ${nearest.amount ? `· ฿${this.fmtBaht(nearest.amount)}` : ''}
          </div>
          ${total ? `<div style="font-size: 12px; color: var(--txt-muted); font-weight: 600; margin-top: 3px;">รวมที่ต้องชำระช่วงนี้ ฿${this.fmtBaht(total)}</div>` : ''}
        </div>
        <div style="display: flex; align-items: center; gap: 10px;">
          ${inWindow.slice(0, 4).map((i) => {
            const st = this.statusStyle(i);
            return `<span style="background: ${st.bg}; color: ${st.color}; border: 1px solid ${st.border}; border-radius: 20px; padding: 4px 11px; font-size: 11.5px; font-weight: 700; white-space: nowrap;">${this.countdownLabel(i)}</span>`;
          }).join('')}
          <span style="font-size: 12.5px; font-weight: 700; color: ${tone.accent}; white-space: nowrap;">ดูทั้งหมด →</span>
        </div>
      </div>
    `;
  },

  renderDashboardBanner() {
    const host = document.getElementById('bill-dashboard-banner');
    if (!host) return;
    let items = [];
    try { items = this.getTrackedItems(); } catch (e) {}
    host.innerHTML = this.bannerHtml(items);
    host.style.display = host.innerHTML ? '' : 'none';
    this.updateTitleBadge(items);
  },

  updateTitleBadge(items) {
    const overdue = (items || []).filter((i) => i.status === 'overdue').length;
    const base = (this._baseTitle = this._baseTitle || document.title);
    document.title = overdue ? `(!${overdue}) ${base}` : base;
  },

  rowHtml(item, mode) {
    const st = this.statusStyle(item);
    const actions = mode === 'candidate'
      ? `<button data-bill-action="confirm" data-id="${this.esc(item.key)}" style="background: var(--accent); color: var(--on-accent); border: none; border-radius: 7px; padding: 6px 13px; font-size: 12px; font-weight: 700; cursor: pointer;">ติดตามบิลนี้</button>
         <button data-bill-action="dismiss" data-id="${this.esc(item.key)}" style="background: var(--panel); color: var(--txt-muted); border: 1px solid var(--line-2); border-radius: 7px; padding: 6px 11px; font-size: 12px; font-weight: 600; cursor: pointer;">ไม่ต้องเตือน</button>`
      : `${item.source !== 'card' ? `<button data-bill-action="edit" data-id="${item.id}" style="background: var(--panel); color: var(--txt-soft); border: 1px solid var(--line-2); border-radius: 7px; padding: 6px 11px; font-size: 12px; font-weight: 600; cursor: pointer;">แก้ไข</button>` : ''}
         <button data-bill-action="pay" data-id="${item.id}" style="background: var(--accent); color: var(--on-accent); border: none; border-radius: 7px; padding: 6px 13px; font-size: 12px; font-weight: 700; cursor: pointer;">บันทึกชำระ</button>`;

    return `
      <div style="display: flex; align-items: center; gap: 14px; padding: 13px 16px; border: 1px solid var(--line); border-radius: 11px; background: var(--panel); flex-wrap: wrap;">
        <div style="width: 46px; text-align: center;">
          <div style="font-size: 17px; font-weight: 900; color: ${st.color}; line-height: 1.1;">${mode === 'candidate' ? '?' : Math.max(item.days, 0)}</div>
          <div style="font-size: 9.5px; color: var(--txt-faint); font-weight: 700; text-transform: uppercase;">${mode === 'candidate' ? 'คาดการ' : item.days < 0 ? 'เกินวัน' : 'วัน'}</div>
        </div>
        <div style="flex: 1; min-width: 180px;">
          <div style="font-size: 13.5px; font-weight: 800; color: var(--txt-strong);">${item.name}</div>
          <div style="font-size: 11.5px; color: var(--txt-muted); font-weight: 600; margin-top: 2px;">
            ${item.category} · ${this.sourceLabel(item)} · ${this.cadenceLabel(item)}
            ${item.nextDue ? ` · ครบ ${this.fmtDate(item.nextDue)}` : ''}
            ${item.amount ? ` · ฿${this.fmtBaht(item.amount)}` : ''}
          </div>
          ${item.lastPaidDate ? `<div style="font-size: 11px; color: var(--txt-faint); margin-top: 2px;">จ่ายล่าสุด ${this.fmtDate(item.lastPaidDate)}${item.missed > 1 ? ` · ตกหล่น ${item.missed} รอบ` : ''}</div>` : '<div style="font-size: 11px; color: var(--txt-faint); margin-top: 2px;">ยังไม่เคยบันทึกรอบนี้</div>'}
        </div>
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <span style="background: ${st.bg}; color: ${st.color}; border: 1px solid ${st.border}; border-radius: 8px; padding: 5px 11px; font-size: 11.5px; font-weight: 800; white-space: nowrap;">${this.countdownLabel(item)}</span>
          ${actions}
        </div>
      </div>
    `;
  },

  cadenceLabel(s) {
    return { weekly: 'รายสัปดาห์', monthly: 'รายเดือน', quarterly: 'ทุก 3 เดือน', annual: 'รายปี' }[s.cadence] || 'รายเดือน';
  },

  renderBillsView(container) {
    const host = container || document.getElementById('bills-view-container');
    if (!host) return;
    const today = this.todayIso();
    const store = this.getStore();
    const items = this.getTrackedItems(today);
    const dueSoon = items.filter((i) => i.days <= this.HORIZON_DAYS);
    const later = items.filter((i) => i.days > this.HORIZON_DAYS);
    const candidates = this.detectCandidates().map((c) => ({ ...c, source: 'auto', ...this.dueState({ ...c, source: 'auto' }, today) }))
      .filter((c) => Number.isFinite(c.days));

    host.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 16px;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
          <div>
            <div style="font-size: 15px; font-weight: 800; color: var(--txt-strong);">กำหนดชำระใน 30 วัน</div>
            <div style="font-size: 11.5px; color: var(--txt-muted); font-weight: 600;">นับรอบจากประวัติรายการจ่ายจริง · ${items.length} รายการที่ติดตาม</div>
          </div>
          <button data-bill-action="add" style="background: var(--panel); border: 1px solid var(--accent); color: var(--accent); border-radius: 8px; padding: 7px 15px; font-size: 12.5px; font-weight: 700; cursor: pointer;">+ เพิ่มบิลเอง</button>
        </div>

        ${dueSoon.length ? dueSoon.map((i) => this.rowHtml(i, 'tracked')).join('')
          : '<div style="padding: 22px; text-align: center; color: var(--txt-faint); font-size: 13px; font-weight: 600; background: var(--panel-2); border: 1px dashed var(--line-2); border-radius: 11px;">อีก 30 วันข้างหน้าไม่มีบิลครบกำหนด</div>'}

        ${later.length ? `
          <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: var(--txt-faint); font-weight: 800; margin-top: 4px;">รอบถัดไป</div>
          ${later.slice(0, 6).map((i) => this.rowHtml(i, 'tracked')).join('')}
        ` : ''}

        ${candidates.length ? `
          <div style="background: var(--panel-2); border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px;">
            <div style="font-size: 13px; font-weight: 800; color: var(--txt-strong); margin-bottom: 4px;">พบบิลที่จ่ายซ้ำในประวัติ แต่ยังไม่ได้ติดตาม</div>
            <div style="font-size: 11.5px; color: var(--txt-muted); font-weight: 600; margin-bottom: 12px;">ตรวจจับจากรายการประเภท "บิล" ที่จ่ายซ้ำอย่างน้อย ${this.MIN_SAMPLES} ครั้งใน ${this.LOOKBACK_MONTHS} เดือนล่าสุด · กดติดตามเพื่อรับเตือน</div>
            <div style="display: flex; flex-direction: column; gap: 9px;">
              ${candidates.slice(0, 8).map((c) => this.rowHtml(c, 'candidate')).join('')}
            </div>
          </div>
        ` : `
          <div style="background: var(--panel-2); border: 1px dashed var(--line-2); border-radius: 12px; padding: 16px;">
            <div style="font-size: 12.5px; font-weight: 700; color: var(--txt-muted);">ยังไม่มีบิลอัตโนมัติที่ตรวจจับเพิ่ม</div>
            <div style="font-size: 11.5px; color: var(--txt-faint); margin-top: 3px;">เมื่อคุณบันทึกรายการประเภท "บิล" ซ้ำอย่างน้อย ${this.MIN_SAMPLES} ครั้ง ระบบจะเสนอรอบชำระให้อัตโนมัติ</div>
          </div>
        `}

        ${store.dismissed.length ? `
          <div style="font-size: 11.5px; color: var(--txt-faint); font-weight: 600; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span>บิลที่ปิดการเตือนไว้ (กู้คืนเพื่อให้กลับมาเสนอใหม่):</span>
            ${store.dismissed.map((k) => `<span style="background: var(--inset); border: 1px solid var(--line); border-radius: 20px; padding: 3px 10px; display: inline-flex; gap: 8px; align-items: center;">${this.esc(this.dismissedLabel(k))}<button data-bill-action="restore" data-id="${this.esc(k)}" style="background: none; border: none; color: var(--accent); font-size: 11.5px; font-weight: 800; cursor: pointer; padding: 0;">กู้คืน</button></span>`).join('')}
          </div>
        ` : ''}
      </div>
    `;
  },

  // ----------------------------------------------------
  // ฟอร์มเพิ่ม/แก้ schedule
  // ----------------------------------------------------
  categoryOptions(selected) {
    let cats = ['ค่าไฟ', 'ค่าน้ำ', 'ค่าโทรศัพท์', 'ค่าอินเทอร์เน็ต', 'ค่าส่วนกลาง', 'เบี้ยประกัน (รถยนต์,ชีวิต)', 'จ่ายบัตรเครดิต'];
    try {
      if (typeof CashFlowModule !== 'undefined' && CashFlowModule.getSystemCategories) {
        const all = CashFlowModule.getSystemCategories();
        if (all && Array.isArray(all['บิล']) && all['บิล'].length) cats = all['บิล'];
      }
    } catch (e) {}
    const uniq = Array.from(new Set(cats.concat(selected ? [selected] : [])));
    return uniq.map((c) => `<option value="${c}" ${c === selected ? 'selected' : ''}>${c}</option>`).join('');
  },

  monthNames: ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'],

  monthOptions(selected) {
    const val = parseInt(selected, 10) || (new Date().getMonth() + 1);
    return this.monthNames.map((n, i) => `<option value="${i + 1}" ${i + 1 === val ? 'selected' : ''}>${n}</option>`).join('');
  },

  openEditModal(id) {
    const existing = this.getSchedules().find((s) => s.id === id);
    const model = id && existing ? existing : {
      id: 'bill-' + Date.now(),
      name: '',
      category: 'ค่าไฟ',
      cadence: 'monthly',
      anchorDay: 10,
      amount: '',
      alertDays: this.DEFAULT_ALERT_DAYS,
      enabled: true,
      source: 'manual'
    };
    const cadences = [['weekly', 'รายสัปดาห์'], ['monthly', 'รายเดือน'], ['quarterly', 'ทุก 3 เดือน'], ['annual', 'รายปี']];
    let modal = document.getElementById('modal-edit-bill');
    if (modal) modal.remove();

    const html = `
      <div id="modal-edit-bill" style="position: fixed; inset: 0; background: rgba(15,23,42,0.6); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 999999; padding: 16px;">
        <div style="background: var(--panel); border-radius: 12px; width: 430px; max-width: 100%; max-height: 92vh; overflow: auto; padding: 22px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.25); text-align: left;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--line-soft); padding-bottom: 10px; margin-bottom: 16px;">
            <h3 style="margin: 0; font-size: 16px; font-weight: 800; color: var(--txt-strong);">${id ? 'แก้ไขบิลประจำ' : 'เพิ่มบิลประจำ'}</h3>
            <button id="btn-close-bill-modal" style="background: none; border: none; font-size: 20px; color: var(--txt-faint); cursor: pointer;">&times;</button>
          </div>
          <div style="display: flex; flex-direction: column; gap: 13px;">
            <div>
              <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">ชื่อบิล</label>
              <input id="input-bill-name" value="${model.name || ''}" placeholder="เช่น ค่าไฟ การไฟฟ้านครหลวง" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13.5px; font-weight: 700;">
            </div>
            <div>
              <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">หมวดบิล</label>
              <select id="select-bill-category" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13.5px; font-weight: 700; background: var(--panel);">
                ${this.categoryOptions(model.category)}
              </select>
            </div>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
              <div style="flex: 1; min-width: 120px;">
                <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">ความถี่</label>
                <select id="select-bill-cadence" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px; font-weight: 700; background: var(--panel);">
                  ${cadences.map(([v, l]) => `<option value="${v}" ${model.cadence === v ? 'selected' : ''}>${l}</option>`).join('')}
                </select>
              </div>
              <div style="width: 84px;">
                <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">วันที่ครบ</label>
                <input id="input-bill-day" type="number" min="1" max="31" value="${model.anchorDay}" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px; font-weight: 700;">
              </div>
              <div style="width: 118px;">
                <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">เดือนที่ครบ</label>
                <select id="select-bill-month" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px; font-weight: 700; background: var(--panel);">
                  ${this.monthOptions(model.anchorMonth)}
                </select>
              </div>
            </div>
            <div style="display: flex; gap: 10px;">
              <div style="flex: 1;">
                <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">ยอดโดยประมาณ (บาท)</label>
                <input id="input-bill-amount" type="number" step="any" value="${model.amount || ''}" placeholder="0.00" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px; font-weight: 700;">
              </div>
              <div style="width: 104px;">
                <label style="display: block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">เตือนล่วงหน้า (วัน)</label>
                <input id="input-bill-alert" type="number" min="1" max="30" value="${model.alertDays || this.DEFAULT_ALERT_DAYS}" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px; font-weight: 700;">
              </div>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
              <label style="display: inline-flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 700; color: var(--txt-soft); cursor: pointer;">
                <input id="input-bill-enabled" type="checkbox" ${model.enabled !== false ? 'checked' : ''}> ติดตามบิลนี้
              </label>
              ${id ? '<button id="btn-delete-bill" style="background: var(--panel); border: 1px solid var(--down-line); color: var(--down); border-radius: 7px; padding: 6px 12px; font-size: 12px; font-weight: 700; cursor: pointer;">ลบ</button>' : ''}
            </div>
            <div style="display: flex; justify-content: flex-end; gap: 8px; border-top: 1px solid var(--line-soft); padding-top: 12px;">
              <button id="btn-cancel-bill-modal" style="background: var(--panel); border: 1px solid var(--line-2); padding: 7px 16px; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer;">ยกเลิก</button>
              <button id="btn-save-bill-modal" style="background: var(--accent); color: var(--on-accent); border: none; padding: 7px 20px; border-radius: 6px; font-size: 13px; font-weight: 700; cursor: pointer;">บันทึก</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
    const close = () => document.getElementById('modal-edit-bill')?.remove();
    document.getElementById('btn-close-bill-modal').onclick = close;
    document.getElementById('btn-cancel-bill-modal').onclick = close;

    // "เดือนที่ครบ" มีความหมายเฉพาะรอบไตรมาส/รอบปี (รายเดือน/รายสัปดาห์ใช้วันที่เป็นหลัก)
    const monthSel = document.getElementById('select-bill-month');
    const cadenceSel = document.getElementById('select-bill-cadence');
    const syncMonthField = () => {
      const needsMonth = cadenceSel.value === 'quarterly' || cadenceSel.value === 'annual';
      monthSel.disabled = !needsMonth;
      monthSel.style.opacity = needsMonth ? '1' : '0.45';
    };
    cadenceSel.addEventListener('change', syncMonthField);
    syncMonthField();

    if (id) {
      document.getElementById('btn-delete-bill').onclick = () => {
        if (!confirm('เลิกติดตามบิลนี้?')) return;
        this.removeSchedule(id);
        close();
        this.refresh();
      };
    }

    document.getElementById('btn-save-bill-modal').onclick = () => {
      const name = document.getElementById('input-bill-name').value.trim();
      if (!name) { alert('กรุณาระบุชื่อบิล'); return; }
      const cadence = document.getElementById('select-bill-cadence').value;
      this.saveSchedule({
        ...model,
        name,
        category: document.getElementById('select-bill-category').value,
        cadence,
        anchorDay: parseInt(document.getElementById('input-bill-day').value, 10),
        anchorMonth: (cadence === 'quarterly' || cadence === 'annual')
          ? parseInt(monthSel.value, 10)
          : null,
        amount: parseFloat(document.getElementById('input-bill-amount').value) || 0,
        alertDays: parseInt(document.getElementById('input-bill-alert').value, 10),
        enabled: document.getElementById('input-bill-enabled').checked,
        source: model.source === 'auto' ? 'confirmed' : (model.source || 'manual')
      });
      close();
      this.refresh();
    };
  },

  confirmCandidate(key) {
    const hit = this.detectCandidates().find((c) => c.key === key);
    if (!hit) return;
    this.saveSchedule({
      id: 'bill-' + Date.now(),
      name: hit.name,
      category: hit.category,
      cadence: hit.cadence,
      anchorDay: hit.anchorDay,
      anchorMonth: hit.anchorMonth,
      anchorFrom: hit.anchorFrom,
      amount: hit.amount,
      alertDays: this.DEFAULT_ALERT_DAYS,
      enabled: true,
      source: 'confirmed',
      key: hit.key
    });
    this.refresh();
  },

  openMarkPaidModal(id) {
    const item = this.getTrackedItems().find((s) => s.id === id);
    if (!item) return;
    if (typeof CashFlowModule === 'undefined' || !CashFlowModule.openTransactionModal) {
      alert('เปิดแบบบันทึกรายการไม่ได้ กรุณาไปหน้าบัญชีรายรับรายจ่าย');
      return;
    }
    CashFlowModule.draftPrefill = {
      type: 'บิล',
      date: this.todayIso(),
      category: item.source === 'card' ? 'จ่ายบัตรเครดิต' : item.category,
      detail: item.name,
      amount: item.amount || ''
    };
    CashFlowModule.openTransactionModal();
  },

  refresh() {
    this._storeCache = null;
    this.renderDashboardBanner();
    if (typeof DebtModule !== 'undefined' && DebtModule.activeViewTab === 'bills') DebtModule.render();
  },

  bindEvents() {
    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest('[data-bill-action]');
      if (!btn) return;
      const action = btn.dataset.billAction;
      const id = btn.dataset.id;
      if (action === 'confirm') { this.confirmCandidate(id); return; }
      if (action === 'dismiss') { this.dismissCandidate(id); this.refresh(); return; }
      if (action === 'restore') { this.restoreDismissed(id); this.refresh(); return; }
      if (action === 'edit') { this.openEditModal(id); return; }
      if (action === 'add') { this.openEditModal(null); return; }
      if (action === 'pay') { this.openMarkPaidModal(id); return; }
      if (action === 'open-bills') {
        if (typeof DebtModule !== 'undefined') {
          if (typeof DebtModule.switchTab === 'function') DebtModule.switchTab('bills');
          else { DebtModule.activeViewTab = 'bills'; DebtModule.render(); }
        }
        const host = document.getElementById('bills-view-container');
        if (!host) window.location.href = 'cashflow.html#bills';
        else host.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }
};

window.BillModule = BillModule;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    BillModule.bindEvents();
    BillModule.renderDashboardBanner();
  });
} else {
  BillModule.bindEvents();
  BillModule.renderDashboardBanner();
}
