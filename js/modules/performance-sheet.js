// ตารางผลตอบแทนรายเดือน/รายปีแบบ spreadsheet — มูลค่าสิ้นเดือนจาก ValueHistoryService
// ต้องโหลดหลัง js/modules/value-history.js บน portfolio.html
// สูตรตามแผ่นคำนวณของครอบครัว:
//   ผลกำไรเดือน = ปลายงวด - ต้นงวด - ลงทุนเพิ่ม + นำเงินออก
//   % เดือน     = ผลกำไร / ต้นงวด
//   รายปี/สะสม  = ทบต้น (1 + %เดือน) ต่อกันทุกเดือนที่มีข้อมูล

var PerformanceSheetService = {
  state: null,

  todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },

  addMonths(key, n) {
    const y = Number(key.slice(0, 4));
    const m = Number(key.slice(5, 7)) - 1 + n;
    const d = new Date(y, m, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  },

  lastDayOfMonth(key) {
    const y = Number(key.slice(0, 4));
    const m = Number(key.slice(5, 7));
    const d = new Date(y, m, 0);
    return `${key}-${String(d.getDate()).padStart(2, '0')}`;
  },

  normSymbol(s) {
    return String(s || '').trim().toUpperCase().replace(/\.BK$/i, '');
  },

  cashflowDividends(allTrades) {
    const out = [];
    try {
      const raw = localStorage.getItem('family-finance:cashflow:v2')
               || localStorage.getItem('family-finance:cashflow:v1')
               || localStorage.getItem('family-finance-db')
               || localStorage.getItem('transactions');
      if (!raw) return out;
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed.transactions) ? parsed.transactions : (Array.isArray(parsed) ? parsed : []);
      list.forEach((tx) => {
        const type = String(tx.type || '').trim();
        const cat = String(tx.category || tx.subCategory || '').trim();
        if ((type !== 'รายรับ' && type !== 'income') || !cat.includes('ปันผล')) return;
        const sym = this.normSymbol(String(tx.detail || tx.note || tx.description || ''));
        const amount = parseFloat(tx.amount || 0);
        const day = String(tx.date || '').slice(0, 10);
        if (!sym || !(amount > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
        const match = (allTrades || []).find((t) => this.normSymbol(t.symbol || t.ticker) === sym);
        out.push({ sym, day, month: day.slice(0, 7), amount, portfolioId: match ? match.portfolioId : 'ALL' });
      });
    } catch (e) {}
    return out;
  },

  compute(opts) {
    const V = ValueHistoryService;
    const trades = opts.trades || [];
    const positions = V.buildPositions({ trades }, null);
    const indexed = V.positionIndex(positions);
    const missingSymbols = [];
    // แถวที่ anchor กลืน (snapshot ยอดถือตอนนำเข้า) ไม่ใช่การซื้อจริง — ห้ามนับเป็นเงินเข้าออก
    const deadIds = new Set();
    Object.values(indexed.anchors || {}).forEach((a) => {
      (a && Array.isArray(a.supersedes) ? a.supersedes : []).forEach((id) => deadIds.add(String(id)));
    });
    // จุดเริ่มข้อมูล: เฉพาะตำแหน่งที่มี anchor (ไม่รู้ยอดถือก่อนวันนั้น) ที่ดันวันเริ่ม
    // การซื้อหุ้นใหม่ปกติไม่ควรดันวันเริ่ม เพราะก่อนวันซื้อรู้ว่าถือ 0 หน่วย
    let honestFrom = '0000-00-00';
    let firstStart = '9999-99-99';
    indexed.list.forEach((item) => {
      if (!item.series || !Object.keys(item.series.closes || {}).length) {
        missingSymbols.push(String(item.p.symbol));
        return;
      }
      if (item.anchor && item.anchor.asOf) {
        if (item.anchor.asOf > honestFrom) honestFrom = item.anchor.asOf;
      } else if (item.p.earliest < firstStart) {
        firstStart = item.p.earliest;
      }
    });
    if (honestFrom === '0000-00-00' && firstStart !== '9999-99-99') honestFrom = firstStart;
    const today = this.todayKey();
    if (honestFrom === '0000-00-00' || honestFrom.slice(0, 7) > today.slice(0, 7)) {
      return { empty: true, missingSymbols, hasTrades: trades.length > 0, portfolioId: opts.portfolioId, portLabel: opts.portLabel };
    }

    const startKey = honestFrom.slice(0, 4) + '-01';
    const endKey = today.slice(0, 7);
    const monthKeys = [];
    for (let k = startKey; k <= endKey; k = this.addMonths(k, 1)) monthKeys.push(k);
    const days = monthKeys.map((k) => {
      const e = this.lastDayOfMonth(k);
      return e < today ? e : today;
    });
    const curve = V.buildCurve(positions, days);

    const fxCloses = (indexed.fx && indexed.fx.closes) || {};
    const fxAt = (day) => {
      const hit = V.carry(fxCloses, day);
      return hit ? hit.value : (Number(opts.liveFx) || V.DEFAULT_FX);
    };
    const tradeFx = (t, day) => {
      if (opts.classify(t) !== 'foreign-stock') return 1;
      return parseFloat(t.fxRate) || fxAt(day) || Number(opts.liveFx) || V.DEFAULT_FX;
    };

    // ปันผล: รวมจากประวัติเทรด + บันทึกรายรับรายจ่าย กันนับซ้ำตัวเดียวกันสองที่
    const portDivs = [];
    trades.forEach((t) => {
      if (String(t.side || t.type || '').toLowerCase() !== 'dividend') return;
      const day = String(t.tradeDate || t.date || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
      const qty = parseFloat(t.quantity ?? t.shares ?? 0) || 0;
      const price = parseFloat(t.price ?? 0) || 0;
      const amount = (parseFloat(t.netAmount ?? 0) || (qty * price)) * tradeFx(t, day);
      if (!(amount > 0)) return;
      portDivs.push({ sym: this.normSymbol(t.symbol || t.ticker), day, month: day.slice(0, 7), amount });
    });
    const sel = opts.portfolioId || 'ALL';
    const cfDivs = this.cashflowDividends(opts.allTrades).filter((d) => {
      if (sel !== 'ALL' && d.portfolioId !== sel) return false;
      return !portDivs.some((p) => p.sym === d.sym &&
        (p.day === d.day || (p.month === d.month && Math.abs(p.amount - d.amount) < 0.5)));
    });
    const divByMonth = {};
    portDivs.concat(cfDivs).forEach((d) => {
      divByMonth[d.month] = (divByMonth[d.month] || 0) + d.amount;
    });

    // ปันผลจากคลาวด์ (yahoo ผ่าน collector) เติมเฉพาะเดือนที่ยังไม่มีบันทึกของสัญลักษณ์นั้น
    const recordedSymMonth = new Set(portDivs.concat(cfDivs).map((d) => `${d.sym}|${d.month}`));
    const marketRows = (this.marketDiv && this.marketDiv.rows) || [];
    const marketByMonth = {};
    positions.forEach((p) => {
      const sym = this.normSymbol(p.symbol);
      const anchor = indexed.anchors[p.key] || null;
      marketRows.forEach((r) => {
        if (this.normSymbol(r.symbol) !== sym || r.kind === 'capital_return') return;
        const month = r.exDate.slice(0, 7);
        if (month < startKey || month > endKey || r.exDate > today) return;
        if (recordedSymMonth.has(`${sym}|${month}`)) return;
        const units = V.positionUnits(p, r.exDate, anchor);
        if (units <= 1e-9) return;
        const fx = p.assetType === 'foreign-stock' ? fxAt(r.exDate) : 1;
        const amt = units * r.amount * fx;
        if (amt > 0) marketByMonth[month] = (marketByMonth[month] || 0) + amt;
      });
    });
    let marketMonths = 0;
    Object.keys(marketByMonth).forEach((m) => {
      divByMonth[m] = (divByMonth[m] || 0) + marketByMonth[m];
      marketMonths++;
    });

    // เงินไหลเข้า/ออก + ต้นทุนถัวเฉลี่ยสะสม เดินตามวันจริงแล้วถ่ายภาพสิ้นเดือน
    const sorted = trades
      .map((t) => ({ t, day: String(t.tradeDate || t.date || '').slice(0, 10) }))
      .filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.day))
      .sort((a, b) => a.day.localeCompare(b.day));
    const costState = {};
    const flows = {};
    const costAt = {};
    let cursor = 0;
    monthKeys.forEach((k, i) => {
      const day = days[i];
      const f = { buy: 0, sell: 0 };
      while (cursor < sorted.length && sorted[cursor].day <= day) {
        const { t } = sorted[cursor];
        cursor++;
        const side = String(t.side || t.type || '').toLowerCase();
        // แถว split เป็นเพียงบันทึกเหตุการณ์: ไม้ buy/sell ถูกปรับจำนวนตาม split มาแล้ว จึงไม่ต้องคูณ units ซ้ำ
        if (side !== 'buy' && side !== 'sell') continue;
        const sym = this.normSymbol(t.symbol || t.ticker);
        const st = costState[sym] || (costState[sym] = { units: 0, cost: 0 });
        const qty = parseFloat(t.quantity ?? t.shares ?? 0) || 0;
        const price = parseFloat(t.price ?? 0) || 0;
        const fee = parseFloat(t.fee ?? 0) || 0;
        const fx = tradeFx(t, sorted[cursor - 1].day);
        // snapshot ที่ anchor แทนที่แล้ว: ยังใช้เป็นฐานต้นทุน แต่ไม่ใช่เงินเข้าออกของเดือนนี้
        const isSnapshot = !!t.id && deadIds.has(String(t.id));
        if (side === 'buy') {
          const amt = (qty * price + fee) * fx;
          st.units += qty;
          st.cost += amt;
          if (!isSnapshot) f.buy += amt;
        } else if (side === 'sell') {
          const amt = (qty * price - fee) * fx;
          const avg = st.units > 1e-9 ? st.cost / st.units : 0;
          const q = Math.min(qty, st.units);
          st.cost -= avg * q;
          st.units -= q;
          if (!isSnapshot) f.sell += amt;
        }
      }
      flows[k] = f;
      costAt[k] = Object.values(costState).reduce((s, st) => s + Math.max(0, st.cost), 0);
    });

    // เดือนก่อนช่วงข้อมูลราคาครบทั้งพอร์ต: แสดงแถวได้แต่เว้นมูลค่าไว้ (ไม่เดาศูนย์ปลอม)
    const coveredFrom = honestFrom.slice(0, 7);
    const ends = monthKeys.map((k, i) => (k < coveredFrom ? null : (curve.points[i] || { valueTHB: 0 }).valueTHB));
    const months = monthKeys.map((k, i) => {
      const pt = curve.points[i] || { valueTHB: 0, unknown: 0, noPrice: 0 };
      const pre = k < coveredFrom;
      const end = ends[i];
      const begin = i > 0 ? ends[i - 1] : null;
      const f = flows[k];
      const pl = begin == null || end == null ? null : end - begin - f.buy + f.sell;
      const pct = begin > 0 && pl != null ? (pl / begin) * 100 : null;
      return {
        key: k, date: days[i], begin, div: divByMonth[k] || 0, out: f.sell, in: f.buy,
        cost: costAt[k], end, pl, pct, pre, divFromMarket: !!marketByMonth[k],
        unknown: pre ? 0 : (pt.unknown || 0), noPrice: pre ? 0 : (pt.noPrice || 0),
        isCurrent: k === endKey && days[i] !== this.lastDayOfMonth(k)
      };
    });

    const firstYear = Number(startKey.slice(0, 4));
    const lastYear = Number(endKey.slice(0, 4));
    // ตำแหน่งที่ถืออยู่ ณ วันนั้นแต่ยังไม่มีแถวต้นทุนบันทึกไว้ (เช่น นำเข้าด้วย anchor) → ประมาณการรายปีเชื่อถือไม่ได้
    const costGapAt = (day) => {
      let total = 0;
      let unknown = 0;
      indexed.list.forEach((item) => {
        if (!item.series) return;
        const units = V.positionUnits(item.p, day, item.anchor);
        if (units <= 1e-9) return;
        const hit = V.carry(item.series.closes, day);
        if (!hit || hit.ageDays > V.MAX_STALE_DAYS) return;
        const val = units * hit.value * (item.p.assetType === 'foreign-stock' ? fxAt(day) : 1);
        total += val;
        if (!item.p.rows.some((r) => r.day <= day && r.side === 'buy')) unknown += val;
      });
      return { total, unknown };
    };
    const years = [];
    for (let y = firstYear; y <= lastYear + 3; y++) {
      const inYear = months.filter((m) => Number(m.key.slice(0, 4)) === y);
      const withPct = inYear.filter((m) => m.pct != null);
      const ret = withPct.length ? (withPct.reduce((a, m) => a * (1 + m.pct / 100), 1) - 1) * 100 : null;
      const amount = inYear.length ? inYear[inYear.length - 1].end : null;
      const cost = inYear.length ? inYear[inYear.length - 1].cost : null;
      const gap = inYear.length ? costGapAt(inYear[inYear.length - 1].date) : { total: 0, unknown: 0 };
      const costIncomplete = gap.total > 0 && gap.unknown / gap.total > 0.005;
      // ปีที่ไม่มีมูลค่ารายเดือน: ประมาณการจากมูลค่าปลายปีเทียบต้นทุนสะสม (ใช้ในผลสะสมแบบ ≈)
      const est = (ret == null && y <= lastYear && Number(amount) > 0 && Number(cost) > 0 && !costIncomplete)
        ? ((Number(amount) / Number(cost)) - 1) * 100 : null;
      years.push({ year: y, ret, amount, cost, est, costIncomplete, monthCount: withPct.length, future: y > lastYear });
    }
    const withPct = months.filter((m) => m.pct != null);
    const cumulativeExact = withPct.length ? (withPct.reduce((a, m) => a * (1 + m.pct / 100), 1) - 1) * 100 : null;
    // ผลตอบแทนสะสม = ทบต้นผลรายปีทุกปี (เหมือน PRODUCT(1+L3:L15)-1 ในชีต)
    let cumFactor = 1;
    let cumYears = 0;
    let cumulativeEstimated = false;
    years.forEach((y) => {
      if (y.future) return;
      if (y.ret != null) { cumFactor *= 1 + y.ret / 100; cumYears++; }
      else if (y.est != null) { cumFactor *= 1 + y.est / 100; cumYears++; cumulativeEstimated = true; }
    });
    const cumulative = cumYears ? (cumFactor - 1) * 100 : null;

    return {
      empty: false, months, years, cumulative, cumulativeExact, cumulativeEstimated, missingSymbols,
      marketMonths, marketFailed: !!(this.marketDiv && this.marketDiv.failed),
      firstKey: startKey, lastKey: endKey, today,
      portfolioId: sel, portLabel: opts.portLabel || sel
    };
  },

  kickFetch(trades, onDone) {
    const V = ValueHistoryService;
    if (typeof V === 'undefined' || V.running) return;
    const positions = V.buildPositions({ trades }, null);
    const seen = new Set();
    const targets = [];
    positions.forEach((p) => {
      const k = V.entryKey(p.symbol, p.assetType);
      if (seen.has(k)) return;
      seen.add(k);
      targets.push({ symbol: p.symbol, assetType: p.assetType });
    });
    if (targets.length) V.ensure(targets, onDone);
    this.loadMarketDividends(onDone);
  },

  MARKET_DIV_KEY: 'wealthport:market-div-cache:v1',
  MARKET_DIV_TTL_MS: 6 * 3600 * 1000,
  MARKET_DIV_RETRY_MS: 10 * 60 * 1000,
  marketDiv: null,
  marketLoading: false,

  readMarketDivCache() {
    try {
      const raw = localStorage.getItem(this.MARKET_DIV_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  },

  // ดึงชุดปันผล yahoo จากคลาวด์ครั้งเดียวแล้วแคชไว้ — ตารางคำนวณแบบ sync จึงอ่านจากแคช
  loadMarketDividends(onDone) {
    const cached = this.readMarketDivCache();
    const age = Date.now() - (cached ? cached.fetchedAt || 0 : Infinity);
    if (cached && age < (cached.failed ? this.MARKET_DIV_RETRY_MS : this.MARKET_DIV_TTL_MS)) {
      this.marketDiv = cached;
      return;
    }
    if (this.marketLoading) return;
    if (typeof supabaseClient === 'undefined' || !supabaseClient) {
      this.marketDiv = cached || null;
      return;
    }
    this.marketLoading = true;
    (async () => {
      try {
        const rows = [];
        for (let page = 0; page < 6; page++) {
          const { data, error } = await supabaseClient.from('dividends')
            .select('security_id,kind,amount_per_share,currency,ex_date')
            .eq('source_code', 'yahoo')
            .not('ex_date', 'is', null)
            .order('id', { ascending: true })
            .range(page * 1000, page * 1000 + 999);
          if (error) throw error;
          rows.push(...(data || []));
          if (!data || data.length < 1000) break;
        }
        const ids = [...new Set(rows.map((r) => r.security_id).filter(Boolean))];
        const symById = {};
        if (ids.length) {
          const { data: secs, error: secErr } = await supabaseClient.from('securities')
            .select('security_id,symbol').in('security_id', ids);
          if (secErr) throw secErr;
          (secs || []).forEach((s) => { symById[s.security_id] = s.symbol; });
        }
        const mapped = rows
          .map((r) => ({
            symbol: symById[r.security_id] || '',
            kind: r.kind || 'dividend',
            exDate: String(r.ex_date || '').slice(0, 10),
            amount: Number(r.amount_per_share),
            currency: r.currency || ''
          }))
          .filter((r) => r.symbol && /^\d{4}-\d{2}-\d{2}$/.test(r.exDate) && r.amount > 0);
        this.marketDiv = { rows: mapped, fetchedAt: Date.now(), failed: false };
      } catch (e) {
        console.warn('[PerformanceSheet] โหลดปันผลจากคลาวด์ไม่สำเร็จ ใช้เฉพาะที่บันทึกไว้:', e && e.message);
        this.marketDiv = { rows: (cached && cached.rows) || [], fetchedAt: Date.now(), failed: true };
      }
      try { localStorage.setItem(this.MARKET_DIV_KEY, JSON.stringify(this.marketDiv)); } catch (e) {}
      this.marketLoading = false;
      if (onDone) onDone();
    })();
  },

  fmt(n, digits) {
    if (n == null || !Number.isFinite(Number(n))) return '';
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: digits == null ? 2 : digits, maximumFractionDigits: digits == null ? 2 : digits });
  },

  fmtDate(iso) {
    if (!iso) return '';
    return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
  },

  plCell(value, pct) {
    if (value == null) return '<td class="ps-num"></td><td class="ps-num"></td>';
    const pctCell = pct == null
      ? '<td class="ps-num"></td>'
      : `<td class="ps-num" style="background:${value >= 0 ? 'var(--up-soft)' : 'var(--down-soft)'};color:${value >= 0 ? 'var(--up)' : 'var(--down)'};font-weight:700;">${value >= 0 ? '+' : ''}${this.fmt(pct)}%</td>`;
    if (value === 0) return '<td class="ps-num">0.00</td>' + pctCell;
    const up = value > 0;
    const bg = up ? 'var(--up-soft)' : 'var(--down-soft)';
    const fg = up ? 'var(--up)' : 'var(--down)';
    return `<td class="ps-num" style="background:${bg};color:${fg};font-weight:700;">${up ? '+' : ''}${this.fmt(value)}</td>` + pctCell;
  },

  sparkline(months) {
    const vals = months.map((m) => m.end).filter((v) => v != null);
    if (vals.length < 2) return '';
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min || 1;
    const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * 100},${38 - ((v - min) / span) * 34}`);
    const area = `M0,40 L${pts.join(' L')} L100,40 Z`;
    return `
      <div style="margin: 10px 0 4px;">
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" style="width:100%;height:52px;display:block;" aria-hidden="true">
          <path d="${area}" fill="var(--accent-softer)" stroke="none"></path>
          <polyline points="${pts.join(' ')}" fill="none" stroke="var(--accent)" stroke-width="1.4" vector-effect="non-scaling-stroke"></polyline>
        </svg>
        <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--txt-faint);font-variant-numeric:tabular-nums;">
          <span>ต่ำสุด ฿${this.fmt(min, 0)}</span><span>สูงสุด ฿${this.fmt(max, 0)}</span>
        </div>
      </div>`;
  },

  renderHtml(state) {
    if (!state) return '';
    const head = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;margin-bottom:6px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div style="background:var(--accent-soft);color:var(--accent);width:40px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:10px;font-size:20px;flex-shrink:0;">🧾</div>
          <div>
            <div style="font-size:11px;text-transform:uppercase;color:var(--txt-muted);font-weight:700;letter-spacing:.5px;">MONTHLY & ANNUAL PERFORMANCE SHEET</div>
            <div style="font-size:17px;font-weight:800;color:var(--txt-strong);">ตารางผลตอบแทนรายเดือน · รายปี</div>
            <div style="font-size:11.5px;color:var(--txt-muted);margin-top:2px;">พอร์ต ${state.portLabel || 'ทุกพอร์ต'} · ${state.empty ? 'ยังไม่มีช่วงข้อมูลที่คำนวณได้' : `ช่วง ${this.fmtDate(state.firstKey + '-01')} – ${this.fmtDate(state.today)} · ${state.months.length} เดือน`}</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-shrink:0;">
          <button type="button" onclick="PerformanceSheetService.exportCsv('months')" style="padding:7px 12px;background:var(--inset);border:1px solid var(--line-2);color:var(--accent-3);border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;">⬇ CSV รายเดือน</button>
          <button type="button" onclick="PerformanceSheetService.exportCsv('years')" style="padding:7px 12px;background:var(--inset);border:1px solid var(--line-2);color:var(--accent-3);border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;">⬇ CSV รายปี</button>
        </div>
      </div>`;

    if (state.empty) {
      return `
        <div class="ps-sheet" style="background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px 20px;margin-bottom:22px;">
          ${head}
          <div style="padding:14px 4px 6px;font-size:13px;color:var(--txt-muted);">
            ${state.hasTrades
              ? 'ยังไม่มีประวัติราคาปิดพอสำหรับคำนวณมูลค่าสิ้นเดือน — ระบบกำลังดึงย้อนหลังให้ทีละชุด เปิดหน้านี้ทิ้งไว้สักครู่แล้วตารางจะเติมเอง'
              : 'ยังไม่มีรายการซื้อ-ขายในพอร์ตนี้ — บันทึกไม้ซื้อแรกแล้วตารางผลตอบแทนจะเริ่มเดินเอง'}
            ${state.missingSymbols && state.missingSymbols.length ? `<div style="margin-top:6px;font-size:12px;color:var(--txt-faint);">สัญลักษณ์ที่ยังไม่มีแหล่งราคา: ${state.missingSymbols.join(', ')}</div>` : ''}
          </div>
        </div>`;
    }

    const chips = [];
    if (state.missingSymbols.length) chips.push(`<span style="background:var(--down-soft);color:var(--down);border:1px solid var(--down-line);border-radius:6px;padding:2px 8px;font-size:11px;font-weight:700;">⚠ ไม่มีแหล่งราคา: ${state.missingSymbols.join(', ')} (ไม่รวมในมูลค่า)</span>`);
    const partial = state.months.filter((m) => m.unknown > 0 || m.noPrice > 0).length;
    if (partial) chips.push(`<span style="background:var(--inset);color:var(--txt-soft);border:1px solid var(--line);border-radius:6px;padding:2px 8px;font-size:11px;font-weight:600;" title="เดือนที่บางสถานะยังไม่รู้ยอดถือ หรือราคาปิดขาดบางวัน">ⓘ ${partial} เดือนที่ข้อมูลไม่ครบทั้งพอร์ต</span>`);
    if (state.months.some((m) => m.isCurrent)) chips.push(`<span style="background:var(--accent-softer);color:var(--accent);border:1px solid var(--line);border-radius:6px;padding:2px 8px;font-size:11px;font-weight:700;">เดือนปัจจุบันคิดมูลค่าถึงวันนี้</span>`);
    if (state.marketMonths) chips.push(`<span style="background:var(--accent-softer);color:var(--accent);border:1px solid var(--line);border-radius:6px;padding:2px 8px;font-size:11px;font-weight:700;" title="เดือนที่ยังไม่มีบันทึกปันผลในพอร์ต ระบบเติมจากเหตุการณ์ XD ของ Yahoo ในฐานข้อมูลกลาง: หน่วยที่ถือ ณ วัน XD × ปันผลต่อหน่วย × FX วัน XD">ⓘ เติมปันผล ${state.marketMonths} เดือนจาก Yahoo</span>`);
    if (state.marketFailed) chips.push(`<span style="background:var(--down-soft);color:var(--down);border:1px solid var(--down-line);border-radius:6px;padding:2px 8px;font-size:11px;font-weight:700;">⚠ โหลดปันผลจากคลาวด์ไม่สำเร็จ — แสดงเฉพาะที่บันทึกไว้</span>`);

    const monthRows = state.months.map((m) => `
      <tr style="${m.pre ? 'opacity:.55;' : ''}" title="${m.pre ? 'ก่อนช่วงข้อมูลราคาครบทั้งพอร์ต — ยังไม่มีมูลค่าให้คำนวณ' : ''}">
        <td style="white-space:nowrap;font-variant-numeric:tabular-nums;">${this.fmtDate(m.date)}${m.isCurrent ? ' <span style="color:var(--accent);font-size:10px;">●</span>' : ''}</td>
        <td class="ps-num">${this.fmt(m.begin)}</td>
        <td class="ps-num" style="${m.div ? 'color:var(--up);' : ''}" title="${m.divFromMarket ? 'ปันผลเดือนนี้เติมจาก Yahoo (ยังไม่มีบันทึกในพอร์ต)' : ''}">${m.div ? '+' + this.fmt(m.div) : this.fmt(0)}</td>
        <td class="ps-num">${this.fmt(m.out)}</td>
        <td class="ps-num">${this.fmt(m.in)}</td>
        <td class="ps-num">${this.fmt(m.cost)}</td>
        <td class="ps-num" style="font-weight:700;color:var(--txt-strong);">${this.fmt(m.end)}</td>
        ${this.plCell(m.pl, m.pct)}
      </tr>`).join('');

    const currentYearNum = Number(String(state.today || '').slice(0, 4));
    const yearRows = state.years.map((y) => {
      const up = y.ret != null && y.ret >= 0;
      const est = y.est != null ? y.est
        : (!y.costIncomplete && y.ret == null && !y.future && Number(y.amount) > 0 && Number(y.cost) > 0)
          ? ((Number(y.amount) / Number(y.cost)) - 1) * 100
          : null;
      const retCell = y.ret != null
        ? `<td class="ps-num" style="background:${up ? 'var(--up-soft)' : 'var(--down-soft)'};color:${up ? 'var(--up)' : 'var(--down)'};font-weight:700;">${up ? '+' : ''}${this.fmt(y.ret)}%</td>`
        : est != null
          ? `<td class="ps-num" title="ประมาณการ: มูลค่าปลายปีเทียบต้นทุนสะสม เพราะไม่มีมูลค่าต้นปีจากราคาตลาด (ไม่รวมเงินปันผล)" style="background:var(--inset);color:${est >= 0 ? 'var(--up)' : 'var(--down)'};font-weight:700;">≈${est >= 0 ? '+' : ''}${this.fmt(est)}%</td>`
          : y.costIncomplete
            ? '<td class="ps-num" title="ยังประมาณการไม่ได้: มีตำแหน่งที่ถืออยู่แต่ไม่มีต้นทุนบันทึกไว้ก่อนสิ้นปี (นำเข้ายอดถือโดยไม่มีประวัติซื้อ)"></td>'
            : '<td class="ps-num" title="ยังไม่มีมูลค่าต้นปีให้เทียบ — ไม่มีข้อมูลราคาเพียงพอ"></td>';
      const muted = y.future ? 'color:var(--txt-faint);' : '';
      const isThisYear = !y.future && y.year === currentYearNum;
      return `
        <tr style="${y.future ? 'opacity:.55;' : ''}">
          <td style="white-space:nowrap;${muted}font-variant-numeric:tabular-nums;">${y.year + 543} / ${y.year}${est != null ? ' <span style="color:var(--txt-muted);font-size:10px;font-weight:700;">ประมาณการ</span>' : ''}${isThisYear ? ' <span style="color:var(--accent);font-size:10px;font-weight:700;">ปีนี้ (YTD)</span>' : ''}</td>
          ${retCell}
          <td class="ps-num" style="${muted}">${this.fmt(y.amount)}</td>
        </tr>`;
    }).join('');

    const cum = state.cumulative;
    const cumExact = state.cumulativeExact;
    const cumEstimated = !!state.cumulativeEstimated;
    const cumUp = cum != null && cum >= 0;
    const firstPctMonth = state.months.find((m) => m.pct != null) || null;
    const curYearRow = state.years.find((y) => !y.future && y.year === currentYearNum) || null;
    const approxYears = state.years.filter((y) => !y.future && (y.est != null || (!y.costIncomplete && y.ret == null && Number(y.amount) > 0 && Number(y.cost) > 0))).map((y) => y.year + 543);
    const costGapYears = state.years.filter((y) => !y.future && y.costIncomplete && Number(y.amount) > 0).map((y) => y.year + 543);
    const showExactCum = cumEstimated && cumExact != null && firstPctMonth
      && Number(firstPctMonth.key.slice(0, 4)) < currentYearNum;

    return `
      <style id="ps-sheet-style">
        .ps-sheet .ps-scroll { max-height: 430px; overflow: auto; border: 1px solid var(--line); border-radius: 10px; scrollbar-width: thin; scrollbar-color: var(--line-2) var(--inset); }
        .ps-sheet .ps-scroll::-webkit-scrollbar { width: 10px; height: 10px; }
        .ps-sheet .ps-scroll::-webkit-scrollbar-track { background: var(--inset); border-radius: 8px; }
        .ps-sheet .ps-scroll::-webkit-scrollbar-thumb { background: var(--line-2); border-radius: 8px; border: 2px solid var(--inset); }
        .ps-sheet .ps-scroll::-webkit-scrollbar-thumb:hover { background: var(--accent); }
        .ps-sheet table.ps-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .ps-sheet table.ps-table th { position: sticky; top: 0; z-index: 2; box-sizing: border-box; height: 32px; background: var(--panel-2); color: var(--txt-soft); font-size: 11px; font-weight: 800; letter-spacing: .3px; padding: 6px 10px; border-bottom: 1px solid var(--line); text-align: left; white-space: nowrap; }
        .ps-sheet table.ps-table thead tr:nth-child(2) th { top: 32px; }
        .ps-sheet table.ps-table td { padding: 7px 10px; border-bottom: 1px solid var(--line-soft); color: var(--txt-mid); }
        .ps-sheet table.ps-table td.ps-num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
        .ps-sheet table.ps-table th.ps-num { text-align: right; }
        .ps-sheet table.ps-table tbody tr:hover td { background: var(--panel-2); }
        .ps-sheet table.ps-table tbody tr:hover td[style*="up-soft"] { background: var(--up-soft) !important; }
        .ps-sheet table.ps-table tbody tr:hover td[style*="down-soft"] { background: var(--down-soft) !important; }
      </style>
      <div class="ps-sheet" style="background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px 20px 20px;margin-bottom:22px;">
        ${head}
        ${chips.length ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 2px;">${chips.join('')}</div>` : ''}
        ${this.sparkline(state.months)}
        <div class="ps-scroll" style="margin-top:10px;">
          <table class="ps-table">
            <thead>
              <tr>
                <th rowspan="2">วันที่</th>
                <th rowspan="2" class="ps-num">มูลค่าต้นงวด</th>
                <th rowspan="2" class="ps-num">รับปันผล</th>
                <th rowspan="2" class="ps-num">นำเงินออก</th>
                <th rowspan="2" class="ps-num">ลงทุนเพิ่ม</th>
                <th rowspan="2" class="ps-num">ต้นทุน</th>
                <th rowspan="2" class="ps-num">มูลค่าปลายงวด</th>
                <th colspan="2" class="ps-num" style="text-align:center;">ผลกำไร (ขาดทุน)</th>
              </tr>
              <tr><th class="ps-num">บาท</th><th class="ps-num">%</th></tr>
            </thead>
            <tbody>${monthRows}</tbody>
          </table>
        </div>
        <div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:16px;align-items:stretch;">
          <div style="flex:1;min-width:260px;">
            <div style="font-size:12px;font-weight:800;color:var(--txt-strong);margin-bottom:6px;">📅 ผลตอบแทนรายปี (ทบต้นจากเดือน)</div>
            <div class="ps-scroll" style="max-height:300px;">
              <table class="ps-table">
                <thead><tr><th>ปี (พ.ศ. / ค.ศ.)</th><th class="ps-num">ผลตอบแทน</th><th class="ps-num">จำนวนเงินสิ้นปี</th></tr></thead>
                <tbody>${yearRows}</tbody>
              </table>
            </div>
            ${approxYears.length ? `<div style="margin-top:6px;font-size:11px;color:var(--txt-faint);line-height:1.5;">ปี ${approxYears.join(', ')} เป็นค่าประมาณการ (≈) จากมูลค่าปลายปีเทียบต้นทุนสะสม เพราะไม่มีมูลค่าต้นปีจากราคาตลาดให้คิดแบบทบต้นรายเดือน — ไม่รวมเงินปันผล</div>` : ''}
            ${costGapYears.length ? `<div style="margin-top:4px;font-size:11px;color:var(--txt-faint);line-height:1.5;">ปี ${costGapYears.join(', ')} ยังประมาณการไม่ได้: มีตำแหน่งที่นำเข้ามาโดยไม่มีต้นทุนบันทึกไว้ก่อนสิ้นปีนั้น</div>` : ''}
          </div>
          <div style="width:230px;flex-shrink:0;background:var(--inset);border:1px solid var(--line);border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;justify-content:center;">
            <div style="font-size:11px;font-weight:800;color:var(--txt-muted);letter-spacing:.4px;">ผลตอบแทนสะสม</div>
            <div style="font-size:30px;font-weight:800;color:${cum == null ? 'var(--txt-faint)' : cumUp ? 'var(--up)' : 'var(--down)'};font-variant-numeric:tabular-nums;margin:4px 0;">${cum == null ? '—' : (cumEstimated ? '≈' : '') + (cumUp ? '+' : '') + this.fmt(cum) + '%'}</div>
            <div style="font-size:11px;color:var(--txt-muted);line-height:1.5;">ทบต้นผลรายปีทุกปี${approxYears.length ? ` — ปี ${approxYears.join(', ')} ใช้ค่าประมาณ (≈)` : ` ตั้งแต่ ${firstPctMonth ? this.fmtDate(firstPctMonth.key + '-01') : '—'} ถึง ${this.fmtDate(state.today)}`} · ไม่รวมเงินปันผล (แสดงแยกคอลัมน์รับปันผล)</div>
            ${showExactCum ? `<div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--line);font-size:11.5px;color:var(--txt-soft);line-height:1.5;">เฉพาะเดือนที่มีข้อมูลจริง ตั้งแต่ ${this.fmtDate(firstPctMonth.key + '-01')}: <b style="color:${cumExact >= 0 ? 'var(--up)' : 'var(--down)'};font-variant-numeric:tabular-nums;">${cumExact >= 0 ? '+' : ''}${this.fmt(cumExact)}%</b></div>` : ''}
            ${curYearRow && curYearRow.ret != null ? `<div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--line);font-size:11.5px;color:var(--txt-soft);line-height:1.5;">ปีนี้ (${curYearRow.year + 543}) <b style="color:${curYearRow.ret >= 0 ? 'var(--up)' : 'var(--down)'};font-variant-numeric:tabular-nums;">${curYearRow.ret >= 0 ? '+' : ''}${this.fmt(curYearRow.ret)}%</b> · 1 ม.ค. ถึง ${this.fmtDate(state.today)}</div>` : ''}
          </div>
        </div>
      </div>`;
  },

  exportCsv(kind) {
    const s = this.state;
    if (!s || s.empty) { alert('ยังไม่มีข้อมูลพอส่งออก — รอระบบดึงประวัติราคาก่อน'); return; }
    const lines = [];
    if (kind === 'years') {
      lines.push(['ปี (พ.ศ.)', 'ปี (ค.ศ.)', 'ผลตอบแทน (%)', 'จำนวนเงินสิ้นปี (บาท)'].join(','));
      s.years.forEach((y) => {
        lines.push([y.year + 543, y.year, y.ret == null ? '' : y.ret.toFixed(2), y.amount == null ? '' : y.amount.toFixed(2)].join(','));
      });
      lines.push(['ผลตอบแทนสะสม', '', s.cumulative == null ? '' : s.cumulative.toFixed(2), ''].join(','));
    } else {
      lines.push(['วันที่', 'มูลค่าต้นงวด', 'รับปันผล', 'นำเงินออก', 'ลงทุนเพิ่ม', 'ต้นทุน', 'มูลค่าปลายงวด', 'ผลกำไร (บาท)', 'ผลกำไร (%)'].join(','));
      s.months.forEach((m) => {
        const n = (v) => v == null ? '' : v.toFixed(2);
        lines.push([m.date, n(m.begin), n(m.div), n(m.out), n(m.in), n(m.cost), n(m.end), n(m.pl), m.pct == null ? '' : m.pct.toFixed(2)].join(','));
      });
    }
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `performance-${kind}-${s.today}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
};