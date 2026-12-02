/**
 * js/modules/price-center.js
 * ศูนย์ราคา · ทะเบียนทั้งตลาด — ราคาปิด/NAV ล่าสุด + กราฟและตารางข้อมูลย้อนหลัง
 *   โหมด "ตัวที่ติดตาม" โหลดทั้งชุดมาเรียงตาม % เปลี่ยนในเบราว์เซอร์
 *   โหมด "ทั้งทะเบียน"  ค้นหาและแบ่งหน้าฝั่งเซิร์ฟเวอร์ + กดขอประวัติย้อนหลังได้
 * อ่าน prices_daily / fund_nav_history / v_security_latest / v_coverage แบบ anon (RLS read-only)
 * เขียนตาราง history_requests อย่างเดียว ผ่านนโยบาย RLS ของคิวขอประวัติ
 */
var PriceCenterModule = {
  STALE_DAYS: 4,
  THIN_POINTS: 100,
  HISTORY_LIMIT: 500,
  HISTORY_ROWS: 12,
  PAGE_SIZE: 50,     // โหมดทั้งทะเบียน — อ่านทีละหน้า ไม่ดึงสองหมื่นแถวมาไว้ในเบราว์เซอร์
  CHUNK_SIZE: 1000,  // โหมดที่ติดตาม — วนอ่านทีละก้อน กันข้อมูลถูกตัดเงียบ ๆ เมื่อมีเกิน 1,000 ตัว
  ID_CHUNK: 200,     // ขนาดรายการ security_id ต่อคำขอ .in()

  TYPE_LABELS: {
    'thai-stock': 'หุ้นไทย',
    'foreign-stock': 'หุ้นต่างประเทศ',
    'etf': 'ETF',
    'mutual-fund': 'กองทุน',
    'reit': 'REIT'
  },

  FILTERS: [
    { key: 'all', label: 'ทั้งหมด' },
    { key: 'thai-stock', label: 'หุ้นไทย' },
    { key: 'foreign-stock', label: 'หุ้นต่างประเทศ' },
    { key: 'etf', label: 'ETF' },
    { key: 'mutual-fund', label: 'กองทุน' },
    { key: 'reit', label: 'REIT' }
  ],

  SCOPES: [
    { key: 'tracked', label: '🔔 ตัวที่ติดตาม' },
    { key: 'registry', label: '🗄️ ทั้งทะเบียน' }
  ],

  RANGES: [
    { key: '1M', label: '1 เดือน', days: 31 },
    { key: '3M', label: '3 เดือน', days: 92 },
    { key: '6M', label: '6 เดือน', days: 183 },
    { key: '1Y', label: '1 ปี', days: 366 },
    { key: 'ALL', label: 'ทั้งหมด', days: null }
  ],

  state: {
    scope: 'tracked',
    rows: [],
    filter: 'all',
    search: '',
    page: 0,
    total: 0,
    stats: { total: 0, counts: {}, missingTracked: 0 },
    selectedId: null,
    range: '1Y',
    chart: null,
    historyCache: new Map()
  },

  // ---------------------------------------------------------------- helpers
  num(value, digits) {
    const v = Number(value);
    if (!Number.isFinite(v)) return '—';
    return v.toLocaleString('th-TH', {
      minimumFractionDigits: digits == null ? 2 : digits,
      maximumFractionDigits: digits == null ? 4 : digits
    });
  },

  money(value, currency) {
    if (value == null || value === '') return '—';
    const v = Number(value);
    if (!Number.isFinite(v)) return '—';
    const symbol = currency === 'USD' ? '$' : (currency === 'THB' ? '฿' : '');
    const digits = Math.abs(v) >= 100 ? 2 : 4;
    const sign = v < 0 ? '-' : '';
    return sign + symbol + Math.abs(v).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: digits });
  },

  pct(value) {
    const v = Number(value);
    if (!Number.isFinite(v)) return '—';
    return (v > 0 ? '+' : '') + v.toFixed(2) + '%';
  },

  thDate(day) {
    if (!day) return '—';
    const [y, m, d] = String(day).slice(0, 10).split('-');
    if (!y || !m || !d) return '—';
    return `${d}/${m}/${y}`;
  },

  thTime(stamp) {
    if (!stamp) return '—';
    const date = new Date(stamp);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString('th-TH', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
    });
  },

  escape(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  },

  daysSince(day) {
    if (!day) return null;
    const then = Date.parse(String(day).slice(0, 10) + 'T00:00:00Z');
    if (!Number.isFinite(then)) return null;
    const now = new Date();
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    return Math.round((today - then) / 86400000);
  },

  // คุณภาพข้อมูลของแต่ละตัว — ใช้ทั้ง 2 โหมดว่าประวัติครบหรือยัง
  statusOf(row) {
    if (!row.dataPoints) return { key: 'missing', label: 'ไม่มีข้อมูล', color: 'var(--down)' };
    if (row.daysOld != null && row.daysOld > this.STALE_DAYS) return { key: 'stale', label: 'ค้าง', color: 'var(--down-2)' };
    if (row.dataPoints < this.THIN_POINTS) return { key: 'thin', label: 'ข้อมูลบาง', color: '#fbbf24' };
    return { key: 'ok', label: 'ครบ', color: 'var(--up)' };
  },

  chipStyle(active, extra) {
    const skin = active
      ? 'background: rgba(96, 165, 250, 0.22); border: 1px solid rgba(96, 165, 250, 0.55); color: #dbeafe;'
      : 'background: transparent; border: 1px solid rgba(129, 140, 248, 0.22); color: var(--txt-soft);';
    return skin + 'padding: 6px 11px; border-radius: 999px; font-size: 12px; font-weight: 700; cursor: pointer;' + (extra || '');
  },

  chip(tag, item, active, extra) {
    return `<button type="button" data-${tag}="${item.key}" style="${this.chipStyle(active, extra)}">${item.label}</button>`;
  },

  paintChips(host, tag, activeKey, extra) {
    if (!host) return;
    host.querySelectorAll(`button[data-${tag}]`).forEach(button => {
      button.style.cssText = this.chipStyle(button.dataset[tag] === activeKey, extra);
    });
  },

  // ---------------------------------------------------------------- loading
  async init() {
    this.container = document.getElementById('content-area');
    if (!this.container) return;
    if (typeof supabaseClient === 'undefined' || !supabaseClient) {
      this.renderError(new Error('โหลด Supabase client ไม่สำเร็จ'));
      return;
    }
    try {
      await this.load();
    } catch (error) {
      console.error('[PriceCenter] load error', error);
      this.renderError(error);
      return;
    }
    this.renderAll();
  },

  async load() {
    if (this.state.scope === 'registry') return this.loadRegistry();
    // Supabase ตอบ statement timeout เป็นครั้งคราวตอนยิงหลาย query พร้อมกัน — ลองซ้ำหนึ่งครั้ง
    try {
      return await this.loadTracked();
    } catch (error) {
      console.warn('[PriceCenter] retry after', error && error.message);
      await new Promise(resolve => setTimeout(resolve, 900));
      return this.loadTracked();
    }
  },

  isTracked() {
    return this.state.scope === 'tracked';
  },

  // ---------------------------------------------------------------- โหมดที่ติดตาม
  async loadTracked() {
    const latest = await this.fetchTrackedRows();
    const ids = latest.map(row => row.security_id);
    const fundIds = latest.filter(row => row.asset_type === 'mutual-fund').map(row => row.security_id);
    const [coverage, navRows] = await Promise.all([
      this.fetchByIds('v_coverage', 'security_id,data_points,first_date,last_date,last_fetched_at,sources', ids),
      this.fetchFundNav(fundIds)
    ]);
    [coverage, navRows].forEach(result => {
      if (result.error) throw result.error;
    });

    const covById = new Map((coverage.data || []).map(row => [row.security_id, row]));
    const fundChanges = this.buildFundChanges(navRows.data || []);

    this.state.rows = latest.map(row => {
      const cov = covById.get(row.security_id) || {};
      const change = row.asset_type === 'mutual-fund'
        ? (fundChanges.get(row.security_id) || {}).change
        : (row.change_pct == null ? null : Number(row.change_pct));
      return this.buildRow(row, cov, change, null);
    }).filter(row => Number.isFinite(row.value))
      .sort((a, b) => Math.abs(b.changePct || 0) - Math.abs(a.changePct || 0));
    this.state.total = this.state.rows.length;
  },

  // ทะเบียนทั้งตลาดมีหลักหมื่นตัว แต่ตัวที่ติดตามมีหลักร้อย — วนอ่านทีละก้อน
  // เพื่อว่าวันหนึ่งเพิ่มเกิน 1,000 ตัวแล้วหน้าจะไม่แสดงข้อมูลขาดไปเงียบ ๆ
  async fetchTrackedRows() {
    const rows = [];
    for (let from = 0; ; from += this.CHUNK_SIZE) {
      const { data, error } = await supabaseClient.from('v_security_latest')
        .select('*').eq('track_history', true)
        .order('symbol', { ascending: true })
        .range(from, from + this.CHUNK_SIZE - 1);
      if (error) throw error;
      rows.push(...(data || []));
      if (!data || data.length < this.CHUNK_SIZE) return rows;
    }
  },

  // จุด NAV ล่าสุด 2 วันของแต่ละกอง (ข้ามแหล่งข้อมูลที่ให้วันเดียวกันซ้ำ)
  async fetchFundNav(fundIds) {
    if (!fundIds.length) return { data: [], error: null };
    const results = [];
    for (let i = 0; i < fundIds.length; i += this.ID_CHUNK) {
      const batch = fundIds.slice(i, i + this.ID_CHUNK);
      const { data, error } = await supabaseClient.from('fund_nav_history')
        .select('security_id,nav_date,nav')
        .in('security_id', batch)
        .order('nav_date', { ascending: false })
        .limit(batch.length * 4);
      results.push({ data, error });
    }
    const failed = results.find(result => result.error);
    if (failed) return failed;
    return { data: results.reduce((all, result) => all.concat(result.data || []), []), error: null };
  },

  buildFundChanges(navRows) {
    const result = new Map();
    const done = new Set();
    navRows.forEach(row => {
      if (done.has(row.security_id)) return;
      let entry = result.get(row.security_id);
      if (!entry) {
        entry = { last: null, prev: null, dates: new Set() };
        result.set(row.security_id, entry);
      }
      if (entry.dates.has(row.nav_date)) return;
      entry.dates.add(row.nav_date);
      if (!entry.last) { entry.last = row; return; }
      entry.prev = row;
      done.add(row.security_id);
    });
    const changes = new Map();
    result.forEach((entry, securityId) => {
      const last = Number(entry.last && entry.last.nav);
      const prev = Number(entry.prev && entry.prev.nav);
      changes.set(securityId, {
        change: prev > 0 && last > 0 ? (last / prev - 1) * 100 : null
      });
    });
    return changes;
  },

  // ---------------------------------------------------------------- ทั้งทะเบียน
  async loadRegistry() {
    await this.fetchRegistryPage();
    // ตัวเลขสรุปเป็นของประกอบ — พังไม่ควรทำให้ทั้งหน้าล่ม
    try {
      await this.loadRegistryStats();
    } catch (error) {
      console.warn('[PriceCenter] stats error', error && error.message);
    }
  },

  registryQuery() {
    const { filter, search, page } = this.state;
    const from = page * this.PAGE_SIZE;
    let query = supabaseClient.from('v_security_latest').select('*', { count: 'exact' });
    if (filter !== 'all') query = query.eq('asset_type', filter);
    // ตัดอักขระที่ทำให้ไวยากรณ์ or() ของ PostgREST พัง (ค้นหาว่าง = ไม่กรอง)
    const term = String(search || '').replace(/[%,()*]/g, ' ').trim();
    if (term.length > 0 && term.length <= 3) {
      // คำสั้น = พิมพ์ชื่อย่อ → match เฉพาะ symbol ขึ้นต้น ไม่แตะชื่อ (มิฉะนั้น "tu" จะไปโดน "Infra-stru-cture")
      query = query.ilike('symbol', `${term}*`);
    } else if (term) {
      query = query.or(`symbol.ilike.%${term}%,name_th.ilike.%${term}%,name_en.ilike.%${term}%`);
    }
    return query.order('symbol', { ascending: true }).range(from, from + this.PAGE_SIZE - 1);
  },

  async fetchRegistryPage() {
    const { data, error, count } = await this.registryQuery();
    if (error) throw error;
    const rows = data || [];
    this.state.total = count || 0;
    if (!rows.length && this.state.page > 0) {
      // ข้อมูลเปลี่ยนจนหน้านี้หาย (เช่นค้นหาผลแคบลง) → ถอยกลับหน้าแรก
      this.state.page = 0;
      return this.fetchRegistryPage();
    }
    this.state.rows = await this.decorate(rows);
  },

  // เติมเฉพาะข้อมูลของแถวในหน้านี้ — ไม่ดึงทั้งทะเบียนมาคำนวณในเบราว์เซอร์
  async decorate(rows) {
    if (!rows.length) return [];
    const ids = rows.map(row => row.security_id);
    const fundIds = rows.filter(row => row.asset_type === 'mutual-fund').map(row => row.security_id);
    const [coverage, details] = await Promise.all([
      this.fetchByIds('v_coverage', 'security_id,data_points,first_date,last_date,last_fetched_at,sources', ids),
      fundIds.length
        ? this.fetchByIds('fund_details', 'security_id,fund_type,expense_ratio,nav_date,latest_nav,prev_nav', fundIds)
        : Promise.resolve({ data: [], error: null })
    ]);
    [coverage, details].forEach(result => { if (result.error) throw result.error; });

    const covById = new Map((coverage.data || []).map(row => [row.security_id, row]));
    const detailById = new Map((details.data || []).map(row => [row.security_id, row]));

    return rows.map(row => {
      const cov = covById.get(row.security_id) || {};
      const detail = detailById.get(row.security_id) || null;
      const isFund = row.asset_type === 'mutual-fund';
      const nav = Number(detail && detail.latest_nav);
      const prevNav = Number(detail && detail.prev_nav);
      const change = isFund
        ? (nav > 0 && prevNav > 0 ? (nav / prevNav - 1) * 100 : null)
        : (row.change_pct == null ? null : Number(row.change_pct));
      return this.buildRow(row, cov, change, detail);
    });
  },

  // ยอดรวมทั้งทะเบียนสำหรับการ์ดสรุป — นับฝั่งเซิร์ฟเวอร์ด้วย head request (ไม่ดึงแถวจริง)
  async loadRegistryStats() {
    const types = this.FILTERS.filter(item => item.key !== 'all').map(item => item.key);
    const results = await Promise.all([
      supabaseClient.from('v_security_latest').select('security_id', { count: 'exact', head: true }),
      ...types.map(type => supabaseClient.from('v_security_latest')
        .select('security_id', { count: 'exact', head: true }).eq('asset_type', type)),
      supabaseClient.from('v_coverage').select('security_id', { count: 'exact', head: true })
        .eq('track_history', true).eq('data_points', 0)
    ]);
    results.forEach(result => { if (result.error) throw result.error; });
    const counts = {};
    types.forEach((type, index) => { counts[type] = results[index + 1].count || 0; });
    this.state.stats = {
      total: results[0].count || 0,
      counts,
      missingTracked: results[results.length - 1].count || 0
    };
  },

  // ---------------------------------------------------------------- shared shapers
  buildRow(row, cov, change, detail) {
    const isFund = row.asset_type === 'mutual-fund';
    const lastDate = isFund ? row.fund_nav_date : row.price_date;
    return {
      securityId: row.security_id,
      symbol: row.symbol,
      name: row.name_th || row.name_en || '',
      assetType: row.asset_type,
      currency: row.currency,
      isFund,
      value: Number(isFund ? row.fund_nav : row.price),
      prevClose: isFund ? null : (row.prev_close == null ? null : Number(row.prev_close)),
      lastDate: lastDate || null,
      changePct: Number.isFinite(change) ? change : null,
      dataPoints: Number(cov.data_points) || 0,
      firstDate: cov.first_date || null,
      lastFetchedAt: cov.last_fetched_at || null,
      sources: Array.isArray(cov.sources) ? cov.sources : [],
      fundDetail: detail || null,
      daysOld: this.daysSince(lastDate)
    };
  },

  // แยกคำขอเป็นก้อน — รายชื่อ id ยาวเกินไปจะทำให้ URL ล้น
  async fetchByIds(table, columns, ids) {
    const data = [];
    for (let i = 0; i < ids.length; i += this.ID_CHUNK) {
      const { rows, error } = await this.fetchOnce(table, columns, ids.slice(i, i + this.ID_CHUNK));
      if (error) return { error };
      data.push(...(rows || []));
    }
    return { data, error: null };
  },

  fetchOnce(table, columns, batch) {
    return supabaseClient.from(table).select(columns).in('security_id', batch)
      .then(result => ({ rows: result.data, error: result.error }));
  },

  async fetchHistory(row) {
    const cached = this.state.historyCache.get(row.securityId);
    if (cached) return cached;
    const table = row.isFund ? 'fund_nav_history' : 'prices_daily';
    const dateCol = row.isFund ? 'nav_date' : 'trade_date';
    const valueCol = row.isFund ? 'nav' : 'close';
    const { data, error } = await supabaseClient
      .from(table)
      .select(`${dateCol},${valueCol},source_code`)
      .eq('security_id', row.securityId)
      .order(dateCol, { ascending: false })
      .limit(this.HISTORY_LIMIT);
    if (error) throw error;
    const points = (data || []).reverse().map(item => ({
      day: item[dateCol],
      value: Number(item[valueCol]),
      source: item.source_code || ''
    }));
    this.state.historyCache.set(row.securityId, points);
    return points;
  },

  // ---------------------------------------------------------------- interaction
  async switchScope(scope) {
    if (scope === this.state.scope) return;
    this.state.scope = scope;
    this.state.page = 0;
    this.state.selectedId = null;
    this.paintChips(document.getElementById('pc-scopes'), 'scope', scope);
    this.renderSubtitle();
    this.showBusy();
    try {
      await this.load();
    } catch (error) {
      console.error('[PriceCenter] scope error', error);
      this.renderError(error);
      return;
    }
    this.renderKpis();
    this.renderTable();
    this.renderPager();
    this.renderSubtitle();
    this.syncSelection();
  },

  async applyFilters(patch) {
    Object.assign(this.state, patch);
    if (this.isTracked()) {
      this.renderTable();
      this.syncSelection();
      return;
    }
    this.state.page = 0;
    await this.reload();
  },

  async changePage(page) {
    if (this.isTracked()) return;
    const pages = Math.max(1, Math.ceil(this.state.total / this.PAGE_SIZE));
    if (page < 0 || page >= pages || page === this.state.page) return;
    this.state.page = page;
    await this.reload();
  },

  async reload() {
    this.showBusy();
    try {
      await this.load();
    } catch (error) {
      console.error('[PriceCenter] reload error', error);
      return;
    }
    this.renderKpis();
    this.renderSubtitle();
    this.renderTable();
    this.renderPager();
    this.syncSelection();
  },

  showBusy() {
    const body = document.getElementById('pc-table-body');
    if (body) body.innerHTML = `<tr><td colspan="7" style="text-align:center; color: var(--txt-faint); padding: 24px;">กำลังโหลดข้อมูล…</td></tr>`;
  },

  onSearchInput(value) {
    if (this.isTracked()) {
      this.state.search = value;
      this.renderTable();
      this.syncSelection();
      return;
    }
    // โหมดทั้งทะเบียนค้นหาฝั่งเซิร์ฟเวอร์ — หน่วงไว้ไม่ให้ได้คำขอทุกตัวอักษร
    clearTimeout(this.state.searchTimer);
    this.state.search = value;
    this.state.searchTimer = setTimeout(() => this.applyFilters({ search: value }), 350);
  },

  // ---------------------------------------------------------------- render
  renderError(error) {
    this.container.innerHTML = `
      <div class="pf-glass" style="padding: 28px;">
        <div class="pf-card" style="padding: 22px 24px; color: var(--txt-soft);">
          <div style="font-weight: 800; font-size: 15px; margin-bottom: 6px;">โหลดข้อมูลราคาไม่สำเร็จ</div>
          <div style="font-size: 13px;">${this.escape(error && error.message ? error.message : error)}</div>
        </div>
      </div>`;
  },

  renderAll() {
    this.container.innerHTML = `
      <div class="pf-glass" style="padding: 22px 24px 30px;">
        <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 14px;">
          <div>
            <div style="font-size: 20px; font-weight: 800; color: var(--txt-strong);">ศูนย์ราคา · ทะเบียนทั้งตลาด</div>
            <div id="pc-subtitle" style="font-size: 12.5px; color: var(--txt-muted); margin-top: 4px;"></div>
          </div>
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            <div id="pc-scopes" style="display: flex; gap: 6px;"></div>
            <button type="button" id="pc-refresh" style="background: rgba(96, 165, 250, 0.10); border: 1px solid rgba(129, 140, 248, 0.32); color: #c7d2fe; padding: 8px 16px; border-radius: 10px; font-size: 12.5px; font-weight: 700; cursor: pointer;">↻ โหลดใหม่</button>
          </div>
        </div>

        <div id="pc-kpis" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 18px;"></div>

        <div style="display: grid; grid-template-columns: minmax(0, 1.45fr) minmax(320px, 1fr); gap: 16px; align-items: start;" class="pc-grid">
          <div class="pf-card" style="padding: 18px 18px 12px;">
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 12px;">
              <input id="pc-search" type="text" placeholder="ค้นหาสัญลักษณ์หรือชื่อ…"
                style="flex: 1 1 220px; min-width: 180px; background: rgba(9, 13, 38, 0.5); border: 1px solid rgba(129, 140, 248, 0.22); border-radius: 9px; padding: 8px 12px; color: var(--txt); font-size: 13px; outline: none;">
              <div id="pc-filters" style="display: flex; gap: 6px; flex-wrap: wrap;"></div>
            </div>
            <div style="max-height: 620px; overflow: auto;">
              <table class="pc-table">
                <thead>
                  <tr>
                    <th>สัญลักษณ์</th>
                    <th>ประเภท</th>
                    <th style="text-align: right;">ราคาล่าสุด</th>
                    <th style="text-align: right;">เปลี่ยน</th>
                    <th style="text-align: right;">%</th>
                    <th>วันที่</th>
                    <th style="text-align: right;">ประวัติ</th>
                  </tr>
                </thead>
                <tbody id="pc-table-body"></tbody>
              </table>
            </div>
            <div id="pc-pager" style="display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 2px 4px; font-size: 12.5px; color: var(--txt-muted);"></div>
          </div>

          <div id="pc-detail"></div>
        </div>
      </div>`;

    this.renderSubtitle();
    document.getElementById('pc-refresh').addEventListener('click', () => window.location.reload());

    const scopes = document.getElementById('pc-scopes');
    scopes.innerHTML = this.SCOPES.map(item =>
      this.chip('scope', item, item.key === this.state.scope, 'padding: 7px 13px; font-size: 12.5px;')
    ).join('');
    scopes.addEventListener('click', event => {
      const button = event.target.closest('button[data-scope]');
      if (button) this.switchScope(button.dataset.scope);
    });

    const search = document.getElementById('pc-search');
    search.value = this.state.search || '';
    search.addEventListener('input', event => this.onSearchInput(event.target.value.trim()));

    const filters = document.getElementById('pc-filters');
    filters.innerHTML = this.FILTERS.map(item =>
      this.chip('filter', item, item.key === this.state.filter)
    ).join('');
    filters.addEventListener('click', event => {
      const button = event.target.closest('button[data-filter]');
      if (!button) return;
      this.paintChips(filters, 'filter', button.dataset.filter);
      this.applyFilters({ filter: button.dataset.filter });
    });

    document.getElementById('pc-pager').addEventListener('click', event => {
      const button = event.target.closest('button[data-page]');
      if (button && !button.disabled) this.changePage(Number(button.dataset.page));
    });

    document.getElementById('pc-table-body').addEventListener('click', event => {
      const tr = event.target.closest('tr[data-id]');
      if (tr) this.selectSecurity(tr.dataset.id);
    });

    this.renderKpis();
    this.renderTable();
    this.renderPager();
    const first = this.visibleRows()[0];
    if (first) this.selectSecurity(first.securityId);
    else this.renderDetail(null);
  },

  renderSubtitle() {
    const host = document.getElementById('pc-subtitle');
    if (!host) return;
    const from = this.state.rows.reduce((best, row) => {
      if (!row.lastFetchedAt) return best;
      return !best || row.lastFetchedAt > best ? row.lastFetchedAt : best;
    }, null);
    const stamp = from ? ` · ดึงข้อมูลล่าสุด ${this.escape(this.thTime(from))}` : '';
    host.innerHTML = this.isTracked()
      ? `ราคาปิด/NAV ล่าสุดของหลักทรัพย์ที่ติดตาม พร้อมกราฟและข้อมูลย้อนหลังจาก <span style="color: var(--txt-soft);">prices_daily · fund_nav_history</span>${stamp}`
      : `ทุกสัญลักษณ์ในทะเบียน <span style="color: var(--txt-soft);">securities</span> — ค้นหาและแบ่งหน้าฝั่งเซิร์ฟเวอร์ ตัวที่ยังไม่มีประวัติกดขอประวัติย้อนหลังจากแผงรายละเอียดได้${stamp}`;
  },

  renderKpis() {
    const host = document.getElementById('pc-kpis');
    if (!host) return;
    const card = (icon, label, value, hint) => `
      <div class="pf-card" style="padding: 14px 16px; display: flex; gap: 12px; align-items: flex-start;">
        <div class="pf-icon-chip">${icon}</div>
        <div style="min-width: 0;">
          <div style="font-size: 11px; font-weight: 700; letter-spacing: .4px; text-transform: uppercase; color: var(--txt-faint);">${label}</div>
          <div class="pf-num-grad" style="font-size: 22px; font-weight: 800; line-height: 1.25;">${value}</div>
          <div style="font-size: 11.5px; color: var(--txt-muted);">${hint}</div>
        </div>
      </div>`;
    host.innerHTML = this.isTracked()
      ? this.trackedCards(card)
      : this.registryCards(card);
  },

  trackedCards(card) {
    const rows = this.state.rows;
    const funds = rows.filter(row => row.isFund).length;
    const others = rows.length - funds;
    const withChange = rows.filter(row => row.changePct != null);
    const up = withChange.filter(row => row.changePct > 0).length;
    const down = withChange.filter(row => row.changePct < 0).length;
    const newest = this.newestDate(rows);
    return [
      card('📚', 'หลักทรัพย์ที่ติดตาม', this.num(rows.length, 0), `หุ้น/ETF/REIT ${others} · กองทุน ${funds}`),
      card('🗓️', 'ราคาปิดล่าสุด', newest ? this.thDate(newest) : '—',
        newest && this.daysSince(newest) != null ? `${this.daysSince(newest)} วันก่อน` : 'ยังไม่มีข้อมูล'),
      card('📊', 'ตลาดวันนี้', `<span style="color: var(--up);">▲ ${up}</span> <span style="color: var(--txt-faint);">/</span> <span style="color: var(--down);">▼ ${down}</span>`,
        `ไม่เปลี่ยน ${withChange.length - up - down} · ไม่มีข้อมูล ${rows.length - withChange.length}`),
      card('🕑', 'ข้อมูลที่ค้าง', this.num(rows.filter(row => this.statusOf(row).key === 'stale').length, 0),
        'ราคาเก่าเกิน 4 วันนับจากวันนี้')
    ].join('');
  },

  registryCards(card) {
    const rows = this.state.rows;
    const stats = this.state.stats || {};
    const counts = stats.counts || {};
    const newest = this.newestDate(rows);
    const start = this.state.page * this.PAGE_SIZE + 1;
    const shown = rows.length ? `${start}–${start + rows.length - 1} จาก ${this.num(this.state.total, 0)}` : 'ไม่มีแถว';
    return [
      card('🗄️', 'หลักทรัพย์ในทะเบียน', this.num(stats.total || 0, 0),
        `หุ้นไทย ${this.num(counts['thai-stock'] || 0, 0)} · หุ้นนอก ${this.num(counts['foreign-stock'] || 0, 0)} · ETF ${this.num(counts['etf'] || 0, 0)} · กองทุน ${this.num(counts['mutual-fund'] || 0, 0)}`),
      card('🔎', 'ผลที่ตรงกับเงื่อนไข', this.num(this.state.total, 0), `กำลังแสดง ${shown}`),
      card('🗓️', 'ข้อมูลล่าสุดในหน้านี้', newest ? this.thDate(newest) : '—',
        newest && this.daysSince(newest) != null ? `${this.daysSince(newest)} วันก่อน` : 'ยังไม่มีข้อมูล'),
      card('⚠️', 'ตัวที่ติดตามยังไม่มีข้อมูล', this.num(stats.missingTracked || 0, 0), 'นับเฉพาะ track_history = true')
    ].join('');
  },

  newestDate(rows) {
    return rows.reduce((best, row) => (row.lastDate && (!best || row.lastDate > best) ? row.lastDate : best), null);
  },

  // โหมดที่ติดตามกรองในเบราว์เซอร์ / โหมดทั้งทะเบียนกรองที่เซิร์ฟเวอร์มาแล้ว
  visibleRows() {
    if (!this.isTracked()) return this.state.rows;
    const { filter, rows } = this.state;
    const term = String(this.state.search || '').trim().toLowerCase();
    return rows.filter(row => {
      if (filter !== 'all' && row.assetType !== filter) return false;
      if (!term) return true;
      return row.symbol.toLowerCase().includes(term) || row.name.toLowerCase().includes(term);
    });
  },

  renderTable() {
    const body = document.getElementById('pc-table-body');
    if (!body) return;
    const rows = this.visibleRows();
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="7" style="text-align:center; color: var(--txt-faint); padding: 24px;">ไม่พบหลักทรัพย์ที่ตรงกับตัวกรอง</td></tr>';
      return;
    }
    body.innerHTML = rows.map(row => {
      const change = row.changePct == null ? null : row.changePct;
      const color = change == null ? 'var(--txt-faint)' : (change >= 0 ? 'var(--up)' : 'var(--down)');
      const amount = row.prevClose == null ? null : row.value - row.prevClose;
      const status = this.statusOf(row);
      return `
        <tr data-id="${row.securityId}" class="${row.securityId === this.state.selectedId ? 'is-active' : ''}">
          <td><span class="pc-symbol">${this.escape(row.symbol)}</span></td>
          <td style="font-size: 12px; color: var(--txt-soft);">${this.TYPE_LABELS[row.assetType] || this.escape(row.assetType)}</td>
          <td style="text-align: right; font-weight: 700; color: var(--txt-strong);">${this.money(row.value, row.currency)}</td>
          <td style="text-align: right; color: ${color}; font-weight: 700;">${change == null ? '—' : this.money(amount, row.currency)}</td>
          <td style="text-align: right; color: ${color}; font-weight: 700;">${this.pct(change)}</td>
          <td style="font-size: 12px;">${this.thDate(row.lastDate)}</td>
          <td style="text-align: right; font-size: 12px; white-space: nowrap;">
            <span style="color: ${status.color}; font-weight: 700;">${status.label}</span>
            <span style="color: var(--txt-faint);"> ${this.num(row.dataPoints, 0)}</span>
          </td>
        </tr>`;
    }).join('');
  },

  renderPager() {
    const host = document.getElementById('pc-pager');
    if (!host) return;
    if (this.isTracked()) {
      host.innerHTML = `<span style="color: var(--txt-faint);">โหมดตัวที่ติดตาม เรียงตาม % เปลี่ยนมากสุดก่อน — กรองและค้นหาในหน้านี้ได้เลย</span>`;
      return;
    }
    const total = this.state.total;
    if (!total) {
      host.innerHTML = '';
      return;
    }
    const pages = Math.max(1, Math.ceil(total / this.PAGE_SIZE));
    const page = this.state.page;
    const button = (label, target, disabled) => `
      <button type="button" data-page="${target}" ${disabled ? 'disabled' : ''}
        style="background: ${disabled ? 'transparent' : 'rgba(96, 165, 250, 0.10)'};
               border: 1px solid rgba(129, 140, 248, ${disabled ? '0.15' : '0.32'});
               color: ${disabled ? 'var(--txt-faint)' : '#c7d2fe'};
               padding: 6px 12px; border-radius: 9px; font-size: 12px; font-weight: 700;
               cursor: ${disabled ? 'default' : 'pointer'};">${label}</button>`;
    host.innerHTML = `
      ${button('← ก่อนหน้า', page - 1, page <= 0)}
      <span>หน้า ${page + 1} / ${pages} · ${this.num(total, 0)} รายการ</span>
      ${button('ถัดไป →', page + 1, page >= pages - 1)}`;
  },

  selectSecurity(securityId) {
    const row = this.state.rows.find(item => item.securityId === securityId);
    if (!row) return;
    this.state.selectedId = securityId;
    document.querySelectorAll('#pc-table-body tr[data-id]').forEach(tr => {
      tr.classList.toggle('is-active', tr.dataset.id === securityId);
    });
    this.renderDetail(row);
  },

  // ตัวที่เลือกอยู่อาจถูกกรองหายไป — เลือกตัวแรกที่ยังเห็นแทน เพื่อไม่ให้แผงรายละเอียดขัดกับตาราง
  syncSelection() {
    const rows = this.visibleRows();
    if (rows.some(row => row.securityId === this.state.selectedId)) return;
    if (rows.length) {
      this.selectSecurity(rows[0].securityId);
    } else {
      this.state.selectedId = null;
      this.renderDetail(null);
    }
  },

  renderDetail(row) {
    const host = document.getElementById('pc-detail');
    if (!host) return;
    if (this.state.chart) { this.state.chart.destroy(); this.state.chart = null; }

    if (!row) {
      host.innerHTML = `<div class="pf-card" style="padding: 22px; color: var(--txt-muted); font-size: 13px;">เลือกหลักทรัพย์จากตารางเพื่อดูกราฟและข้อมูลย้อนหลัง</div>`;
      return;
    }

    const change = row.changePct;
    const changeColor = change == null ? 'var(--txt-faint)' : (change >= 0 ? 'var(--up)' : 'var(--down)');
    const status = this.statusOf(row);
    const detail = row.fundDetail || {};
    const sourceChips = (row.sources || []).map(source =>
      `<span style="background: rgba(96, 165, 250, 0.12); border: 1px solid rgba(96, 165, 250, 0.28); color: #c7d2fe; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700;">${this.escape(source)}</span>`
    ).join(' ') || '<span style="color: var(--txt-faint); font-size: 12px;">—</span>';

    const fundRows = row.isFund && row.fundDetail ? `
      <div style="display: flex; justify-content: space-between; gap: 12px; font-size: 12.5px; padding: 6px 0; border-bottom: 1px solid var(--line-soft);">
        <span style="color: var(--txt-muted);">ประเภทกองทุน</span>
        <span style="color: var(--txt-soft); font-weight: 700;">${this.escape(detail.fund_type || '—')}</span>
      </div>
      <div style="display: flex; justify-content: space-between; gap: 12px; font-size: 12.5px; padding: 6px 0; border-bottom: 1px solid var(--line-soft);">
        <span style="color: var(--txt-muted);">ค่าธรรมเนียมรวม</span>
        <span style="color: var(--txt-soft); font-weight: 700;">${detail.expense_ratio == null ? '—' : Number(detail.expense_ratio).toFixed(2) + '% / ปี'}</span>
      </div>` : '';

    const rangeChips = this.RANGES.map(item =>
      this.chip('range', item, item.key === this.state.range, 'padding: 4px 10px; font-size: 11.5px;')
    ).join('');

    host.innerHTML = `
      <div class="pf-card" style="padding: 18px 18px 20px;">
        <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;">
          <div style="min-width: 0;">
            <div style="font-size: 18px; font-weight: 800; color: var(--txt-strong);">${this.escape(row.symbol)}</div>
            <div style="font-size: 12px; color: var(--txt-muted); margin-top: 2px;">${this.escape(row.name)}</div>
          </div>
          <span style="color: ${status.color}; font-size: 11.5px; font-weight: 800; white-space: nowrap;">${status.label}</span>
        </div>

        <div style="display: flex; align-items: baseline; gap: 10px; margin: 14px 0 4px;">
          <span class="pf-num-grad" style="font-size: 26px; font-weight: 800;">${this.money(row.value, row.currency)}</span>
          <span style="font-size: 13px; font-weight: 700; color: ${changeColor};">${this.pct(change)}</span>
        </div>
        <div style="font-size: 12px; color: var(--txt-muted); margin-bottom: 12px;">
          ${row.isFund ? 'NAV' : 'ราคาปิด'} ณ ${this.thDate(row.lastDate)} · ${this.escape(row.currency || '')} · ${this.TYPE_LABELS[row.assetType] || this.escape(row.assetType)}
        </div>

        <div id="pc-ranges" style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px;">${rangeChips}</div>
        <div class="pc-chart-box"><canvas id="pc-chart"></canvas></div>
        <div id="pc-chart-note" style="font-size: 11.5px; color: var(--txt-faint); margin-bottom: 12px;">กำลังโหลดกราฟ…</div>

        <div id="pc-stats" style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px;"></div>

        <div style="font-size: 12px; font-weight: 800; color: var(--txt-soft); margin-bottom: 6px;">คุณภาพข้อมูล</div>
        <div style="font-size: 12.5px; margin-bottom: 14px;">
          <div style="display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; border-bottom: 1px solid var(--line-soft);">
            <span style="color: var(--txt-muted);">ช่วงข้อมูล</span>
            <span style="color: var(--txt-soft); font-weight: 700;">${this.thDate(row.firstDate)} → ${this.thDate(row.lastDate)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; border-bottom: 1px solid var(--line-soft);">
            <span style="color: var(--txt-muted);">จำนวนจุด</span>
            <span style="color: var(--txt-soft); font-weight: 700;">${this.num(row.dataPoints, 0)}</span>
          </div>
          ${fundRows}
          <div style="display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; align-items: center;">
            <span style="color: var(--txt-muted);">แหล่งข้อมูล</span>
            <span style="text-align: right;">${sourceChips}</span>
          </div>
        </div>

        <div style="font-size: 12px; font-weight: 800; color: var(--txt-soft); margin-bottom: 6px;">ข้อมูลย้อนหลังล่าสุด</div>
        <div style="max-height: 220px; overflow: auto;">
          <table class="pc-table" style="font-size: 12px;">
            <thead>
              <tr>
                <th>วันที่</th>
                <th style="text-align: right;">ราคา</th>
                <th style="text-align: right;">เปลี่ยน</th>
                <th style="text-align: right;">แหล่ง</th>
              </tr>
            </thead>
            <tbody id="pc-history-body"></tbody>
          </table>
        </div>

        <div id="pc-history-request" style="margin-top: 10px;"></div>
      </div>`;

    document.getElementById('pc-ranges').addEventListener('click', event => {
      const button = event.target.closest('button[data-range]');
      if (!button) return;
      this.state.range = button.dataset.range;
      this.renderDetail(row);
    });

    this.drawDetail(row);
    this.renderHistoryRequest(row);
  },

  // ตัวที่ยังไม่มีประวัติ (ทะเบียนทั้งตลาด) — ให้กดขอเข้าคิว history_requests
  // collector รอบรายวันค่อย ๆ ดึง ~1 ปีย้อนหลังให้ทีละชุด
  async renderHistoryRequest(row) {
    const host = document.getElementById('pc-history-request');
    if (!host) return;
    if (row.dataPoints > 0) { host.innerHTML = ''; return; }

    const btnStyle = 'width: 100%; padding: 9px 12px; border-radius: 10px; font-size: 12.5px; font-weight: 700; '
      + 'background: rgba(56, 189, 248, 0.12); border: 1px solid rgba(56, 189, 248, 0.35); '
      + 'color: #7dd3fc; cursor: pointer;';
    host.innerHTML = `
      <button id="pc-request-history" style="${btnStyle}">📥 ขอประวัติย้อนหลัง (~1 ปี)</button>
      <div id="pc-request-note" style="font-size: 11.5px; color: var(--txt-faint); margin-top: 6px;"></div>`;

    const btn = document.getElementById('pc-request-history');
    const note = document.getElementById('pc-request-note');
    btn.addEventListener('click', () => this.requestHistory(row, btn, note));

    try {
      const { data } = await supabaseClient.from('history_requests')
        .select('status,message').eq('security_id', row.securityId).maybeSingle();
      if (!data) return;
      if (data.status === 'pending') {
        btn.disabled = true;
        btn.style.opacity = '0.55';
        btn.textContent = '⏳ อยู่ในคิวแล้ว';
        note.textContent = 'ระบบจะดึงประวัติให้ในรอบเก็บข้อมูลถัดไป (ราคาราว 17:45 / 05:30)';
      } else if (data.status === 'failed') {
        note.textContent = 'รอบก่อนล้มเหลว: ' + (data.message || 'ไม่ทราบสาเหตุ') + ' — กดปุ่มเพื่อขอใหม่';
      }
    } catch (error) {
      // ตารางคิวยังไม่ถูกสร้าง (migration ยังไม่รัน) — ปล่อยปุ่มไว้ให้กด จะมีข้อความผิดพลาดชัดเจน
    }
  },

  async requestHistory(row, btn, note) {
    btn.disabled = true;
    if (note) note.textContent = 'กำลังส่งคำขอ…';
    try {
      // แยกตามสถานะเดิม: คิวใหม่ insert · คิวที่เคยล้มเหลว update กลับเป็น pending
      // (upsert/on_conflict ใช้ไม่ได้ — RLS ของ UPDATE แยกจาก INSERT และ PostgREST
      // ต้องผ่าน USING ของ policy อัปเดตแม้แถวจะยังไม่เคยมี)
      const { data: existing } = await supabaseClient.from('history_requests')
        .select('status').eq('security_id', row.securityId).maybeSingle();
      let error = null;
      if (!existing) {
        ({ error } = await supabaseClient.from('history_requests')
          .insert({ security_id: row.securityId, status: 'pending' }));
      } else if (existing.status === 'failed') {
        ({ error } = await supabaseClient.from('history_requests')
          .update({ status: 'pending', message: null, processed_at: null,
                    requested_at: new Date().toISOString() })
          .eq('security_id', row.securityId));
      }
      if (error) throw error;
      btn.style.opacity = '0.55';
      btn.textContent = '⏳ อยู่ในคิวแล้ว';
      if (note) note.textContent = 'ระบบจะดึงประวัติให้ในรอบเก็บข้อมูลถัดไป (ราคาราว 17:45 / 05:30)';
    } catch (error) {
      btn.disabled = false;
      if (note) note.textContent = 'ส่งคำขอไม่สำเร็จ: ' + (error.message || error)
        + ' — ถ้าเพิ่งอัปเดตระบบ ลองรีเฟรชหน้านี้หนึ่งครั้ง';
    }
  },

  rangeCutoff(rangeKey) {
    const range = this.RANGES.find(item => item.key === rangeKey);
    if (!range || range.days == null) return null;
    const cutoff = new Date();
    cutoff.setUTCDate(cutoff.getUTCDate() - range.days);
    return cutoff.toISOString().slice(0, 10);
  },

  async drawDetail(row) {
    const note = document.getElementById('pc-chart-note');
    let points = [];
    try {
      points = await this.fetchHistory(row);
    } catch (error) {
      if (note) note.textContent = 'โหลดกราฟไม่สำเร็จ: ' + (error.message || error);
      return;
    }
    if (!document.getElementById('pc-chart') || this.state.selectedId !== row.securityId) return;

    const entries = points.map((point, index) => ({
      day: point.day,
      value: point.value,
      source: point.source,
      prev: index ? points[index - 1].value : null
    }));
    const cutoff = this.rangeCutoff(this.state.range);
    const visible = cutoff ? entries.filter(entry => entry.day >= cutoff) : entries;

    if (note) note.textContent = visible.length
      ? `${visible.length} จุดข้อมูล · ${this.thDate(visible[0].day)} → ${this.thDate(visible[visible.length - 1].day)}`
      : 'ยังไม่มีข้อมูลย้อนหลังในช่วงที่เลือก';

    this.renderStats(row, visible);
    this.renderHistoryTable(row, visible);
    this.drawChart(row, visible);
  },

  renderStats(row, points) {
    const host = document.getElementById('pc-stats');
    if (!host) return;
    const values = points.map(point => point.value).filter(Number.isFinite);
    const box = (label, value, color) => `
      <div style="background: rgba(9, 13, 38, 0.45); border: 1px solid var(--line-soft); border-radius: 9px; padding: 8px 10px;">
        <div style="font-size: 10.5px; font-weight: 700; color: var(--txt-faint); text-transform: uppercase; letter-spacing: .3px;">${label}</div>
        <div style="font-size: 14px; font-weight: 800; color: ${color || 'var(--txt-strong)'};">${value}</div>
      </div>`;
    if (!values.length) {
      host.innerHTML = box('สูงสุด', '—') + box('ต่ำสุด', '—') + box('เฉลี่ย', '—') + box('เปลี่ยนตามช่วง', '—');
      return;
    }
    const max = Math.max(...values);
    const min = Math.min(...values);
    const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
    const first = values[0];
    const last = values[values.length - 1];
    const rangeChange = first > 0 ? (last / first - 1) * 100 : null;
    const color = rangeChange == null ? 'var(--txt-faint)' : (rangeChange >= 0 ? 'var(--up)' : 'var(--down)');
    host.innerHTML =
      box('สูงสุด', this.money(max, row.currency)) +
      box('ต่ำสุด', this.money(min, row.currency)) +
      box('เฉลี่ย', this.money(avg, row.currency)) +
      box('เปลี่ยนตามช่วง', this.pct(rangeChange), color);
  },

  renderHistoryTable(row, points) {
    const body = document.getElementById('pc-history-body');
    if (!body) return;
    const rows = points.slice(-this.HISTORY_ROWS).reverse();
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="4" style="text-align:center; color: var(--txt-faint); padding: 14px;">ไม่มีข้อมูล</td></tr>';
      return;
    }
    body.innerHTML = rows.map(point => {
      const change = point.prev != null && point.prev > 0 ? (point.value / point.prev - 1) * 100 : null;
      const color = change == null ? 'var(--txt-faint)' : (change >= 0 ? 'var(--up)' : 'var(--down)');
      return `
        <tr>
          <td>${this.thDate(point.day)}</td>
          <td style="text-align: right; font-weight: 700;">${this.money(point.value, row.currency)}</td>
          <td style="text-align: right; color: ${color}; font-weight: 700;">${this.pct(change)}</td>
          <td style="text-align: right; font-size: 11px; color: var(--txt-muted);">${this.escape(point.source || '—')}</td>
        </tr>`;
    }).join('');
  },

  drawChart(row, points) {
    const canvas = document.getElementById('pc-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (this.state.chart) { this.state.chart.destroy(); this.state.chart = null; }
    if (!points.length) return;

    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 220);
    gradient.addColorStop(0, 'rgba(56, 189, 248, 0.32)');
    gradient.addColorStop(1, 'rgba(56, 189, 248, 0.02)');

    this.state.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: points.map(point => this.thDate(point.day).slice(0, 5)),
        datasets: [{
          data: points.map(point => point.value),
          borderColor: '#38bdf8',
          backgroundColor: gradient,
          borderWidth: 2,
          pointRadius: points.length < 3 ? 3 : 0,
          pointHoverRadius: 3,
          fill: true,
          tension: 0.25
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: items => this.thDate(points[items[0].dataIndex].day),
              label: context => this.money(context.parsed.y, row.currency)
            }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(129, 140, 248, 0.10)' },
            ticks: { color: '#93a2cf', maxTicksLimit: 6, font: { size: 10 } }
          },
          y: {
            grid: { color: 'rgba(129, 140, 248, 0.10)' },
            ticks: { color: '#93a2cf', font: { size: 10 } }
          }
        }
      }
    });
  }
};

window.PriceCenterModule = PriceCenterModule;
