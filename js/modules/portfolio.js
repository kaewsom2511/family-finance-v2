/**
 * js/modules/portfolio.js
 * WealthPort - Portfolio Management Module (Multi-Currency USD & THB Support)
 * Synchronized with server.mjs API, Settrade Nuxt Live parser & Average Cost Modal
 */

// ฐานข้อมูลราคาสำรองอัจฉริยะ (สอดคล้องกับ calculators.js)
const stockPricePresetMap = {
  "TU": { priceRange: "12.50 – 13.50", yield: 5.5, sector: "อาหารและเครื่องดื่ม" },
  "SCB": { priceRange: "115.00 – 122.00", yield: 7.5, sector: "ธนาคารพาณิชย์" },
  "CPNREIT": { priceRange: "11.50 – 12.50", yield: 9.0, sector: "ค้าปลีก / ศูนย์การค้า" },
  "FTREIT": { priceRange: "11.00 – 11.80", yield: 7.0, sector: "คลังสินค้า / โรงงาน" },
  "AXTRART": { priceRange: "12.50 – 13.50", yield: 7.5, sector: "ไฮเปอร์มาร์เก็ต" },
  "WHART": { priceRange: "10.50 – 11.20", yield: 7.5, sector: "คลังสินค้า Built-to-Suit" },
  "WHABT": { priceRange: "9.50 – 10.20", yield: 7.5, sector: "คลังสินค้า / โรงงาน" },
  "WHABT.BK": { priceRange: "9.50 – 10.20", yield: 7.5, sector: "คลังสินค้า / โรงงาน" },
  "DIF": { priceRange: "7.50 – 8.00", yield: 9.5, sector: "โครงสร้างพื้นฐานสื่อสาร" },
  "PROSPECT": { priceRange: "8.50 – 9.50", yield: 7.8, sector: "คลังสินค้า / โรงงาน" },
  "KTC": { priceRange: "44.00 – 50.00", yield: 7.5, sector: "การเงินและสินเชื่อ" },
  "TISCO": { priceRange: "98.00 – 102.00", yield: 7.8, sector: "ธนาคารพาณิชย์" },
  "KBANK": { priceRange: "145.00 – 155.00", yield: 5.5, sector: "ธนาคารพาณิชย์" },
  "BBL": { priceRange: "135.00 – 145.00", yield: 5.8, sector: "ธนาคารพาณิชย์" },
  "KTB": { priceRange: "20.50 – 21.50", yield: 6.5, sector: "ธนาคารพาณิชย์" },
  "LH": { priceRange: "5.50 – 5.80", yield: 7.0, sector: "พัฒนาอสังหาริมทรัพย์" },
  "SIRI": { priceRange: "1.70 – 1.85", yield: 8.5, sector: "พัฒนาอสังหาริมทรัพย์" },
  "SPALI": { priceRange: "18.00 – 20.00", yield: 7.0, sector: "พัฒนาอสังหาริมทรัพย์" },
  "AP": { priceRange: "7.80 – 8.00", yield: 6.8, sector: "พัฒนาอสังหาริมทรัพย์" },
  "PTT": { priceRange: "31.00 – 34.00", yield: 6.0, sector: "พลังงาน / ปิโตรเคมี" },
  "PTTEP": { priceRange: "130.00 – 145.00", yield: 6.5, sector: "พลังงาน / สำรวจขุดเจาะ" },
  "EGCO": { priceRange: "115.00 – 125.00", yield: 6.5, sector: "พลังงาน / โรงไฟฟ้า" },
  "RATCH": { priceRange: "32.00 – 35.00", yield: 6.5, sector: "พลังงาน / โรงไฟฟ้า" },
  "ADVANC": { priceRange: "280.00 – 300.00", yield: 4.5, sector: "สื่อสารโทรคมนาคม" },
  "INTUCH": { priceRange: "85.00 – 95.00", yield: 4.8, sector: "สื่อสารโทรคมนาคม" },
  "BDMS": { priceRange: "20.00 – 20.50", yield: 3.0, sector: "การแพทย์ / โรงพยาบาล" },
  "CPALL": { priceRange: "43.50 – 44.50", yield: 2.8, sector: "ค้าปลีกพาณิชย์" },
  "ALLY": { priceRange: "4.74 – 4.82", yield: 8.0, sector: "ทรัสต์เพื่อการลงทุนในอสังหาริมทรัพย์" },
  "IRC": { priceRange: "13.20 – 13.60", yield: 6.5, sector: "ยานยนต์" },
  "CRC": { priceRange: "22.00 – 23.00", yield: 3.0, sector: "ค้าปลีกพาณิชย์" },
  "DMT": { priceRange: "11.80 – 12.30", yield: 7.0, sector: "คมนาคม" },
  "HMPRO": { priceRange: "9.50 – 10.00", yield: 3.5, sector: "ค้าปลีก" },
  "HTC": { priceRange: "18.00 – 19.00", yield: 6.0, sector: "เครื่องดื่ม" },
  "IMPACT": { priceRange: "10.20 – 10.80", yield: 6.5, sector: "อสังหาริมทรัพย์" },
  "KSL": { priceRange: "1.70 – 1.82", yield: 4.5, sector: "เกษตร" },
  "LANNA": { priceRange: "11.50 – 12.00", yield: 7.0, sector: "พลังงาน" },
  "Q-CON": { priceRange: "13.80 – 14.50", yield: 5.5, sector: "วัสดุก่อสร้าง" },
  "QH": { priceRange: "1.78 – 1.85", yield: 7.5, sector: "พัฒนาอสังหาริมทรัพย์" },
  "SAT": { priceRange: "14.20 – 14.80", yield: 7.0, sector: "ยานยนต์" },
  "TCAP": { priceRange: "51.50 – 53.00", yield: 7.5, sector: "การเงิน" },
  "TPIPP": { priceRange: "2.70 – 2.85", yield: 7.0, sector: "พลังงาน" },
  "UV": { priceRange: "2.30 – 2.50", yield: 4.0, sector: "พัฒนาอสังหาริมทรัพย์" },
  "VAYU1": { priceRange: "10.00 – 11.20", yield: 5.0, sector: "กองทุนรวมวายุภักษ์" },
  "DELTA": { priceRange: "260.00 – 265.00", yield: 1.0, sector: "อิเล็กทรอนิกส์" },
  "HANA": { priceRange: "49.00 – 52.00", yield: 3.5, sector: "อิเล็กทรอนิกส์" },
  "BJCHI": { priceRange: "3.20 – 3.40", yield: 4.0, sector: "วิศวกรรม" },
  "COMAN": { priceRange: "0.45 – 0.50", yield: 0.0, sector: "เทคโนโลยี" },
  "JAS": { priceRange: "0.72 – 0.78", yield: 0.0, sector: "สื่อสาร" },
  "SGC": { priceRange: "1.60 – 1.70", yield: 0.0, sector: "การเงิน" },
  "SCHD": { priceRange: "27.50 – 29.00", yield: 3.6, sector: "US Dividend 100 ETF", market: "US" },
  "JEPI": { priceRange: "56.00 – 58.50", yield: 7.5, sector: "Equity Premium Income ETF", market: "US" },
  "JEPQ": { priceRange: "52.00 – 55.00", yield: 9.0, sector: "Nasdaq Equity Premium ETF", market: "US" },
  "O": { priceRange: "53.00 – 56.00", yield: 5.4, sector: "Realty Income (Monthly Div)", market: "US" },
  "SMH": { priceRange: "230.00 – 240.00", yield: 0.8, sector: "Semiconductor ETF", market: "US" },
  "NVDA": { priceRange: "105.00 – 115.00", yield: 0.2, sector: "US Tech", market: "US" },
  "CRWD": { priceRange: "72.00 – 76.00", yield: 0.0, sector: "Cybersecurity", market: "US" },
  "MU": { priceRange: "90.00 – 95.00", yield: 0.5, sector: "Semiconductor", market: "US" },
  "ASML": { priceRange: "700.00 – 720.00", yield: 1.0, sector: "Semiconductor Equipment", market: "US" }
};

const presetMarketByAssetType = { "thai-stock": "TH", "mutual-fund": "TH", "foreign-stock": "US" };

// รายการที่ไม่มี market ถือเป็นหุ้นไทย ส่วนหุ้น/ETF สหรัฐฯ ต้องติด market: "US"
// กัน symbol ชื่อชนกันข้ามตลาด เช่น ALLY (ไทย) กับ Ally Financial (US)
function getStockPreset(symbol, assetType) {
  const key = String(symbol || '').trim().toUpperCase().replace(/\.BK$/i, '').replace(/\([A-Z0-9-]+\)$/i, '').trim();
  if (!key) return null;
  const preset = stockPricePresetMap[key];
  if (!preset) return null;
  const wantedMarket = presetMarketByAssetType[assetType];
  if (wantedMarket && (preset.market || "TH") !== wantedMarket) return null;
  return preset;
}

function normalizeCleanSymbol(str) {
  if (!str) return '';
  return String(str)
    .toUpperCase()
    .replace(/\.BK$/i, '')
    .replace(/[^A-Z0-9]/g, '');
}

function getPortfolioUserContext() {
  try {
    const sbKey = Object.keys(localStorage).find(k => k.startsWith('sb-') && k.endsWith('-auth-token'));
    const sbData = sbKey ? JSON.parse(localStorage.getItem(sbKey)) : null;
    const userEmail = (sbData?.user?.email || '').toLowerCase();

    const pageText = document.body ? document.body.innerText : '';
    const isExplicitMember = pageText.includes('(MEMBER)') || pageText.includes('สมาชิก');
    const isExplicitAdmin = pageText.includes('(ADMIN)') || pageText.includes('ผู้ดูแล');

    const nameEl = document.querySelector('#current-user-name, .user-name, [class*="name"]');
    let rawName = (nameEl ? nameEl.textContent : '').trim();
    if (!rawName && userEmail) {
      rawName = userEmail.split('@')[0];
    }

    const isMemberUser = !isExplicitAdmin && (
      isExplicitMember ||
      rawName.includes('พลอย') ||
      rawName.toLowerCase().includes('ploy') ||
      userEmail.includes('ploy') ||
      userEmail.includes('member')
    );

    if (isMemberUser) {
      const cleanName = (rawName || 'member').replace(/[^a-zA-Z0-9ก-๙]/g, '_');
      return {
        isMember: true,
        memberName: cleanName,
        // ทุกบทบาทใช้คีย์มาตรฐานเดียวกัน DataScope เป็นผู้เพิ่ม #u<uid> ของผู้ที่ล็อกอิน
        memberKey: 'stock-trading-log:v3'
      };
    }
  } catch (e) {}

  return { isMember: false, memberName: 'DAD', memberKey: null };
}

function savePortfolioDataHelper(data) {
  try {
    const { isMember, memberKey } = getPortfolioUserContext();

    if (isMember && memberKey) {
      localStorage.setItem(memberKey, JSON.stringify(data));
      return;
    }

    if (typeof DataStore !== 'undefined') {
      if (typeof DataStore.savePortfolioData === 'function') return DataStore.savePortfolioData(data);
      if (typeof DataStore.saveData === 'function') return DataStore.saveData(data);
      if (typeof DataStore.setPortfolioData === 'function') return DataStore.setPortfolioData(data);
      if (typeof DataStore.save === 'function') return DataStore.save(data);
    }
    localStorage.setItem('stock-trading-log:v3', JSON.stringify(data));
  } catch (err) {
    console.error('Error saving portfolio data:', err);
  }
}

function getPortfolioDataHelper() {
  try {
    const { isMember, memberKey } = getPortfolioUserContext();

    // ถ้าเป็น Member ให้ดึงกล่องข้อมูลของตัวเอง ถ้ายังไม่มีให้เป็นพอร์ตว่างเปล่า (0 บัญชี 0 สินทรัพย์)
    if (isMember && memberKey) {
      const rawMember = localStorage.getItem(memberKey);
      return rawMember ? JSON.parse(rawMember) : { portfolios: [], trades: [] };
    }

    // ถ้าเป็น Admin (พ่อบี) ดึงข้อมูลหลักตามปกติ
    if (typeof DataStore !== 'undefined') {
      if (typeof DataStore.getPortfolioData === 'function') return DataStore.getPortfolioData();
      if (typeof DataStore.getData === 'function') return DataStore.getData();
    }
    const raw = localStorage.getItem('stock-trading-log:v3');
    return raw ? JSON.parse(raw) : { portfolios: [], trades: [] };
  } catch (e) {
    return { portfolios: [], trades: [] };
  }
}

function getQuoteCacheHelper() {
  try {
    const raw = localStorage.getItem('stock-trading-log:quote-cache:v1');
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

// API ไม่ได้ส่งชื่อเต็มมาทุกครั้ง การเขียนแคชทับทั้งก้อนห้ามทำให้ชื่อที่เคยอดีตหายไปด้วย
function preserveCachedName(existing, quote) {
  const priorName = String(existing && existing.name || '').trim();
  if (String(quote.name || '').trim() || !priorName) return quote;
  return Object.assign({}, quote, { name: priorName });
}

window.WealthPortSettings = {
  closeModal() {
    const m = document.getElementById('wealthport-port-modal');
    if (m) m.remove();
  },

  toggleAddPanel() {
    const panel = document.getElementById('panel-add-port');
    if (panel) {
      const isHidden = panel.style.display === 'none' || !panel.style.display;
      panel.style.display = isHidden ? 'block' : 'none';
      if (isHidden) document.getElementById('new-port-name')?.focus();
    }
  },

  submitNewPort() {
    const nameInput = document.getElementById('new-port-name');
    const targetInput = document.getElementById('new-port-target');
    const name = (nameInput?.value || '').trim();
    const target = parseFloat(targetInput?.value || 0) || 0;

    if (!name) {
      alert('กรุณาระบุชื่อพอร์ตการลงทุน');
      nameInput?.focus();
      return;
    }

    const data = getPortfolioDataHelper();
    data.portfolios = data.portfolios || [];
    data.portfolios.push({
      id: 'port-' + Date.now(),
      name: name,
      targetAmount: target,
      createdAt: new Date().toISOString()
    });
    savePortfolioDataHelper(data);

    alert(`สร้างพอร์ต "${name}" เรียบร้อยแล้ว`);
    if (nameInput) nameInput.value = '';
    if (targetInput) targetInput.value = '';
    const panel = document.getElementById('panel-add-port');
    if (panel) panel.style.display = 'none';

    PortfolioModule.refreshPortfolioModalList();
    PortfolioModule.render();
  },

  selectPortToEdit(id, name, target) {
    const nameInput = document.getElementById('edit-port-name');
    const targetInput = document.getElementById('edit-port-target');
    const idInput = document.getElementById('edit-port-id-hidden');
    const labelTitle = document.getElementById('label-editing-port-title');

    if (nameInput) nameInput.value = name;
    if (targetInput) targetInput.value = target;
    if (idInput) idInput.value = id;
    if (labelTitle) labelTitle.textContent = `🎯 แก้ไขเป้าหมายและชื่อพอร์ต (${name})`;
    targetInput?.focus();
  },

  saveCurrentPort() {
    const nameInput = document.getElementById('edit-port-name');
    const targetInput = document.getElementById('edit-port-target');
    const idInput = document.getElementById('edit-port-id-hidden');

    const portId = idInput?.value;
    const newName = (nameInput?.value || '').trim();
    const newTarget = parseFloat(targetInput?.value || 0) || 0;

    if (!newName) {
      alert('กรุณาระบุชื่อพอร์ต');
      nameInput?.focus();
      return;
    }

    const data = getPortfolioDataHelper();
    data.portfolios = data.portfolios || [];

    const targetPort = data.portfolios.find(p => (p.id || p.portfolioId) === portId) || data.portfolios[0];
    if (targetPort) {
      targetPort.name = newName;
      targetPort.targetAmount = newTarget;
      savePortfolioDataHelper(data);
      alert(`บันทึกข้อมูลและเป้าหมายพอร์ต "${newName}" เรียบร้อย`);
      PortfolioModule.refreshPortfolioModalList();
      PortfolioModule.render();
    }
  },

  deletePort(id, name) {
    const data = getPortfolioDataHelper();
    data.portfolios = data.portfolios || [];
    data.trades = data.trades || [];

    const portTrades = data.trades.filter(t => (t.portfolioId === id || t.portId === id));
    let confirmMsg = `คุณแน่ใจหรือไม่ว่าต้องการลบพอร์ต "${name}"?`;
    if (portTrades.length > 0) {
      confirmMsg += `\n⚠️ พอร์ตนี้มีรายการธุรกรรมและหุ้นอยู่ ${portTrades.length} รายการ\nการลบจะลบรายการซื้อขายทั้งหมดของพอร์ตนี้ออกจากระบบด้วย`;
    }

    if (!confirm(confirmMsg)) return;

    data.portfolios = data.portfolios.filter(p => (p.id || p.portfolioId) !== id);
    data.trades = data.trades.filter(t => (t.portfolioId !== id && t.portId !== id));

    if (PortfolioModule.selectedPortfolioId === id) {
      PortfolioModule.selectedPortfolioId = data.portfolios[0]?.id || 'ALL';
    }

    savePortfolioDataHelper(data);
    alert(`ลบพอร์ต "${name}" เรียบร้อยแล้ว`);
    PortfolioModule.refreshPortfolioModalList();
    PortfolioModule.render();
  }
};

var QuoteSyncService = {
  // Backend (Render) ใช้เวลา cold start ได้ถึง ~14s จึงต้องตั้ง timeout ให้พอกับการรอครั้งแรก
  QUOTE_TIMEOUT_MS: 15000,
  REQUEST_GAP_MS: 300,
  RATE_LIMIT_BACKOFF_MS: 1200,
  RATE_LIMITED: false,

  getApiBaseUrl() {
    // ให้ชี้ไปที่ Backend Server ของ WealthPort เสมอ ไม่ว่าจะรันบน Local หรือ Web
    return 'https://wealthport.onrender.com';
  },

  async fetchExchangeRate() {
    const maxAgeDays = 4;
    const isFresh = (value) => {
      const t = value ? new Date(value).getTime() : NaN;
      return Number.isFinite(t) && (Date.now() - t) <= maxAgeDays * 24 * 60 * 60 * 1000;
    };
    const accept = (rate, asOf) => {
      const r = parseFloat(rate);
      if (!r || r <= 25 || r >= 45) return null;
      localStorage.setItem('wealthport:latest-usd-thb', JSON.stringify({ rate: r, asOf: asOf || null, updatedAt: Date.now() }));
      return r;
    };

    try {
      const res = await fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=THB');
      if (res.ok) {
        const data = await res.json();
        if (isFresh(data?.date)) {
          const r = accept(data?.rates?.THB, data?.date);
          if (r) return r;
        }
      }
    } catch (e) {}

    try {
      const res2 = await fetch('https://open.er-api.com/v6/latest/USD?t=' + Date.now());
      if (res2.ok) {
        const data2 = await res2.json();
        if (isFresh(data2?.time_last_update_utc)) {
          const r = accept(data2?.rates?.THB, data2?.time_last_update_utc);
          if (r) return r;
        }
      }
    } catch (e) {}

    const cached = JSON.parse(localStorage.getItem('wealthport:latest-usd-thb') || '{}');
    return cached.rate || 33.49;
  },

  buildQuoteCandidates(symbol, assetType) {
    const cleanSym = String(symbol || '').trim().toUpperCase();
    const list = [];
    const push = (s) => {
      const v = String(s || '').trim();
      if (v && !list.includes(v)) list.push(v);
    };

    if (assetType === 'thai-stock') {
      // ต้องมี .BK เท่านั้น: ถ้าส่ง ticker เปล่าไป backend อาจไปตอบหุ้น US ที่ชื่อชนกัน (เช่น KTB -> Kontoor Brands)
      push(cleanSym.endsWith('.BK') ? cleanSym : `${cleanSym}.BK`);
    } else if (assetType === 'mutual-fund') {
      push(cleanSym);
      if (!cleanSym.endsWith('-A') && !cleanSym.endsWith('(A)')) push(`${cleanSym}-A`);
      push(cleanSym.replace(/[-_](A|RMF|SSF)$/i, ''));
    } else {
      push(cleanSym);
    }
    return list;
  },

  async requestQuote(symbol, assetType) {
    this.RATE_LIMITED = false;
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), this.QUOTE_TIMEOUT_MS);
    try {
      const url = `${this.getApiBaseUrl()}/api/quote?symbol=${encodeURIComponent(symbol)}&assetType=${encodeURIComponent(assetType)}`;
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) {
        if (res.status === 429) this.RATE_LIMITED = true;
        return null;
      }
      const data = await res.json();
      const p = parseFloat(data.price || 0);
      if (!(p > 0)) {
        // Backend ตอบ 200 แต่บอกว่าแหล่งข้อมูลต้นทางถูก rate limit
        if (/429/.test(String(data.detail || ''))) this.RATE_LIMITED = true;
        return null;
      }
      const prev = parseFloat(data.previousClose || data.prevClose || 0);
      return {
        price: p,
        previousClose: prev > 0 ? prev : null,
        dividendRate: parseFloat(data.dividendRate || 0) || 0,
        source: data.source || (assetType === 'mutual-fund' ? 'Settrade' : 'Yahoo Finance'),
        name: String(data.name || '').trim() || null,
        currency: data.currency || null,
        updatedAt: data.marketTime || data.updatedAt || new Date().toISOString(),
        stale: false,
        isEstimate: false
      };
    } catch (e) {
      return null;
    } finally {
      clearTimeout(tid);
    }
  },

  // ยิงซ้ำเฉพาะกรณีโดน rate limit — ถ้าเป็น "ไม่พบ symbol" ยิงซ้ำก็ไม่ช่วย
  async requestQuoteWithRetry(symbol, assetType, attempts = 2) {
    for (let i = 0; i < attempts; i++) {
      const q = await this.requestQuote(symbol, assetType);
      if (q) return q;
      if (!this.RATE_LIMITED || i === attempts - 1) break;
      await new Promise(r => setTimeout(r, this.RATE_LIMIT_BACKOFF_MS * (i + 1)));
    }
    return null;
  },

  async fetchQuoteFromApi(symbol, assetType) {
    const cleanSym = String(symbol || '').trim().toUpperCase();
    const baseTicker = cleanSym.replace(/\.BK$/i, '').replace(/\([A-Z0-9-]+\)$/i, '').trim();

    for (const symToFetch of this.buildQuoteCandidates(cleanSym, assetType)) {
      const live = await this.requestQuoteWithRetry(symToFetch, assetType);
      if (live) return live;
    }

    const currentCache = getQuoteCacheHelper();
    const cached = currentCache[`${assetType}|${cleanSym}`] ||
                   currentCache[`${assetType}|${baseTicker}`] ||
                   currentCache[`${assetType}|${cleanSym}-A`] ||
                   currentCache[cleanSym] ||
                   currentCache[baseTicker];
    const cachedPrice = parseFloat(cached?.price || 0);
    if (cachedPrice > 0) {
      const oldSource = String(cached.source || '');
      const wasFakeLiveLabel = !oldSource || /Yahoo Live|Settrade Nuxt Live|Settrade API/i.test(oldSource);
      return {
        price: cachedPrice,
        previousClose: parseFloat(cached.previousClose || 0) || null,
        dividendRate: 0,
        source: wasFakeLiveLabel ? 'แคชในเครื่อง' : oldSource,
        name: String(cached.name || '').trim() || null,
        currency: cached.currency || null,
        updatedAt: cached.updatedAt || null,
        stale: true,
        isEstimate: false
      };
    }

    const preset = getStockPreset(baseTicker, assetType);
    if (preset) {
      const nums = String(preset.priceRange || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/g);
      if (nums && nums.length > 0) {
        const p = nums.length > 1 ? (Number(nums[0]) + Number(nums[1])) / 2 : Number(nums[0]);
        return {
          price: p,
          previousClose: null,
          dividendRate: 0,
          source: 'ประมาณการจากช่วงราคา',
          currency: null,
          updatedAt: null,
          stale: true,
          isEstimate: true
        };
      }
    }

    return null;
  },

  // เขียนแคชเฉพาะราคาที่ดึงสดได้จริง (ไม่บันทึกราคาประมาณการ/แคชเก่าทับของเดิม)
  cacheQuote(symbol, assetType, quote) {
    if (!quote || quote.stale || quote.isEstimate) return false;
    const cache = getQuoteCacheHelper();
    const cleanUpper = String(symbol).toUpperCase();
    const baseSym = cleanUpper.replace(/\.BK$/i, '').replace(/\([A-Z0-9-]+\)$/i, '').trim();
    [`${assetType}|${symbol}`, `${assetType}|${cleanUpper}`, `${assetType}|${baseSym}`].forEach((key) => {
      cache[key] = preserveCachedName(cache[key], quote);
    });
    localStorage.setItem('stock-trading-log:quote-cache:v1', JSON.stringify(cache));
    return true;
  },

  async syncSingleQuote(symbol, assetType) {
    const quote = await this.fetchQuoteFromApi(symbol, assetType);
    if (quote && parseFloat(quote.price) > 0) {
      this.cacheQuote(symbol, assetType, quote);
      return quote;
    }
    return null;
  },

  async syncSpecificQuotes(targetAssets, onProgress = null) {
    const cache = getQuoteCacheHelper();
    let liveCount = 0;
    let cachedCount = 0;
    const failedList = [];
    const failedAssets = [];
    const total = targetAssets.length;

    for (let i = 0; i < total; i++) {
      const item = targetAssets[i];
      if (onProgress) onProgress(i + 1, total, item.symbol);

      let quote = null;
      try {
        quote = await this.fetchQuoteFromApi(item.symbol, item.type);
      } catch (err) {
        quote = null;
      }

      if (quote && parseFloat(quote.price) > 0) {
        if (quote.stale || quote.isEstimate) {
          cachedCount++;
        } else {
          liveCount++;
          const cleanUpper = String(item.symbol).toUpperCase();
          const baseSym = cleanUpper.replace(/\.BK$/i, '').replace(/\([A-Z0-9-]+\)$/i, '').trim();
          [`${item.type}|${item.symbol}`, `${item.type}|${cleanUpper}`, `${item.type}|${baseSym}`].forEach((key) => {
            cache[key] = preserveCachedName(cache[key], quote);
          });
        }
      } else {
        failedList.push(item.symbol);
        failedAssets.push(item);
      }

      const gap = this.RATE_LIMITED ? 2500 : this.REQUEST_GAP_MS;
      await new Promise(r => setTimeout(r, gap));
    }

    localStorage.setItem('stock-trading-log:quote-cache:v1', JSON.stringify(cache));
    return { successCount: liveCount + cachedCount, liveCount, cachedCount, total, failedList, failedAssets };
  }
};

// ราคาปิดรายวันต่อสัญลักษณ์ ใช้เฉพาะแถว "เมื่อวานนี้" ของการ์ดสรุป
// โควตาของ backend จำกัด จึงดึงได้ไม่เกินวันละครั้งต่อสัญลักษณ์ แล้วเก็บสะสมไว้ในเครื่อง
var DailyCloseService = {
  STORAGE_KEY: 'wealthport:daily-close:v1',
  REFETCH_MS: 12 * 60 * 60 * 1000,
  REQUEST_GAP_MS: 300,
  MAX_PER_RUN: 25,
  running: false,

  read() {
    try { return JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '{}'); } catch (e) { return {}; }
  },

  write(store) {
    try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(store)); } catch (e) {}
  },

  entryKey(symbol, assetType) {
    return `${assetType || 'foreign-stock'}|${String(symbol || '').trim().toUpperCase().replace(/\.BK$/i, '')}`;
  },

  // เทียบสองวันทำการล่าสุดที่ตลาดปิดแล้ว (นับวันนี้เป็นแท่งค้างตลาดเสมอ)
  lastCompletedChange(store, symbol, assetType, todayStr) {
    const closes = store[this.entryKey(symbol, assetType)]?.closes || {};
    const dates = Object.keys(closes).filter(d => d < todayStr).sort();
    if (dates.length < 2) return null;
    const base = Number(closes[dates[dates.length - 2]]);
    const last = Number(closes[dates[dates.length - 1]]);
    if (!(base > 0) || !(last > 0)) return null;
    return { amount: last - base, base, date: dates[dates.length - 1] };
  },

  async fetchOne(symbol, assetType) {
    const clean = String(symbol || '').trim().toUpperCase().replace(/\.BK$/i, '');
    if (!clean) return null;
    const base = QuoteSyncService.getApiBaseUrl();
    const isFund = assetType === 'mutual-fund';
    const isThai = isFund || assetType === 'thai-stock';
    const url = isFund
      ? `${base}/api/fund-chart?symbol=${encodeURIComponent(clean)}&range=1m`
      : `${base}/api/chart?symbol=${encodeURIComponent(isThai ? `${clean}.BK` : clean)}&assetType=${isThai ? 'thai-stock' : 'foreign-stock'}&range=1mo&interval=1d`;

    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) return null;
      const data = await res.json();
      const closes = {};
      (Array.isArray(data?.points) ? data.points : []).forEach(p => {
        const d = String(p.time || '').slice(0, 10);
        const v = Number(isFund ? p.value : p.close);
        if (/^\d{4}-\d{2}-\d{2}$/.test(d) && v > 0) closes[d] = v;
      });
      return Object.keys(closes).length ? closes : null;
    } catch (e) {
      return null;
    } finally {
      clearTimeout(tid);
    }
  },

  // เรียกหลังเรนเดอร์: ข้ามสัญลักษณ์ที่ดึงมาแล้วภายใน 12 ชม. รวมถึงครั้งที่ดึงไม่สำเร็จ
  async ensure(holdings, onDone) {
    if (this.running) return;
    const store = this.read();
    const targets = [];
    for (const h of holdings) {
      const key = this.entryKey(h.symbol, h.assetType);
      const e = store[key];
      if (e && (Date.now() - (e.fetchedAt || 0)) < this.REFETCH_MS) continue;
      targets.push({ key, symbol: h.symbol, assetType: h.assetType });
      if (targets.length >= this.MAX_PER_RUN) break;
    }
    if (!targets.length) return;

    this.running = true;
    let changed = false;
    for (const t of targets) {
      // บันทึก fetchedAt แม้ดึงไม่ได้ มิฉะนั้นทุกครั้งที่เรนเดอร์จะยิง API ซ้ำ
      store[t.key] = { closes: (await this.fetchOne(t.symbol, t.assetType)) || {}, fetchedAt: Date.now() };
      changed = true;
      await new Promise(r => setTimeout(r, this.REQUEST_GAP_MS));
    }
    if (changed) this.write(store);
    this.running = false;
    if (changed && onDone) onDone();
  }
};

var PortfolioModule = {
  currentTab: 'overview',
  selectedPortfolioId: 'ALL',
  summaryPeriod: 'all',
  hideValues: false,
  searchQuery: '',
  filterCategory: 'all',
  perfSearchQuery: '',
  perfFilterCategory: 'all',
  sortColumn: '',
  sortDirection: 'desc',
  holdingsPage: 1,
  holdingsSize: 0,
  holdingsTotalPages: 1,
  selectedDivYear: 'ALL',
  selectedDivPortId: 'ALL',
  selectedPerfYear: 'ALL',
  selectedPerfPortId: 'ALL',
  currentChartSymbol: 'NASDAQ:AAPL',
  lastSyncFailures: [],
  eventsBound: false,

  formatFxLabel(rate) {
    let asOf = '';
    try {
      const meta = JSON.parse(localStorage.getItem('wealthport:latest-usd-thb') || '{}');
      if (meta.asOf) {
        asOf = new Date(meta.asOf).toLocaleDateString('th-TH', { day: '2-digit', month: 'short' });
      }
    } catch (e) {}
    return `💵 1 USD = ฿${Number(rate).toFixed(2)}${asOf ? ` <span style="font-weight:600; opacity:.75;">(${asOf})</span>` : ''}`;
  },

  init() {
    try {
      const data = getPortfolioDataHelper();
      if (this.selectedPortfolioId === 'ALL' && Array.isArray(data.portfolios) && data.portfolios.length > 0) {
        const blsPort = data.portfolios.find(p => (p.name || '').toUpperCase() === 'BLS');
        this.selectedPortfolioId = blsPort ? (blsPort.id || blsPort.portfolioId) : (data.portfolios[0].id || data.portfolios[0].portfolioId);
      }

      QuoteSyncService.fetchExchangeRate().then(liveRate => {
        if (!liveRate) return;
        const label = this.formatFxLabel(liveRate);
        const mainBadge = document.getElementById('main-fx-badge');
        if (mainBadge) mainBadge.innerHTML = label;
        const modalBadge = document.getElementById('avg-fx-badge');
        if (modalBadge) modalBadge.innerHTML = label;
      });

      this.checkRouteFromHash();
      this.bindSidebarNav();
      this.bindGlobalDelegatedEvents();

      window.addEventListener('hashchange', () => {
        this.checkRouteFromHash();
        this.render();
      });

      this.render();
    } catch (err) {
      console.error('PortfolioModule init error:', err);
    }
  },

  checkRouteFromHash() {
    const hash = (window.location.hash || '').toLowerCase();
    if (hash.includes('allocation')) {
      this.currentTab = 'allocation';
    } else if (hash.includes('plan')) {
      this.currentTab = 'plan';
    } else if (hash.includes('technical') || hash.includes('chart')) {
      this.currentTab = 'charts';
    } else if (hash.includes('dividend') || hash.includes('actual-yield') || hash.includes('payout')) {
      this.currentTab = 'dividend';
    } else if (hash.includes('performance') || hash.includes('realized') || hash.includes('returns')) {
      this.currentTab = 'performance';
    } else if (hash.includes('holdings')) {
      this.currentTab = 'holdings';
    } else {
      this.currentTab = 'overview';
    }
  },

  highlightActiveSidebar() {
    document.querySelectorAll('.sidebar a, .sidebar-nav a, .nav-item, li, a').forEach(el => {
      const txt = (el.textContent || '').trim();
      el.classList.remove('active');

      if (this.currentTab === 'overview' && txt.includes('พอร์ตทั้งหมด')) {
        el.classList.add('active');
      } else if (this.currentTab === 'holdings' && txt.includes('รายการถือครอง')) {
        el.classList.add('active');
      } else if (this.currentTab === 'performance' && txt.includes('รายงานผลตอบแทน')) {
        el.classList.add('active');
      } else if (this.currentTab === 'dividend' && txt.includes('ปันผลจริงรายตัว')) {
        el.classList.add('active');
      } else if (this.currentTab === 'charts' && txt.includes('กราฟเทคนิค')) {
        el.classList.add('active');
      } else if (this.currentTab === 'plan' && txt.includes('วางแผนปันผล')) {
        el.classList.add('active');
      } else if (this.currentTab === 'allocation' && txt.includes('สัดส่วนการลงทุน')) {
        el.classList.add('active');
      }
    });
  },

  getSortedPortfolios(data) {
    const list = Array.isArray(data.portfolios) ? [...data.portfolios] : [];
    return list.sort((a, b) => {
      const nameA = String(a.name || a.portfolioName || '').trim();
      const nameB = String(b.name || b.portfolioName || '').trim();
      return nameA.localeCompare(nameB, 'th', { sensitivity: 'base' });
    });
  },

  getPortfolioMap(data) {
    const map = {};
    if (Array.isArray(data.portfolios)) {
      data.portfolios.forEach(p => {
        if (typeof p === 'object' && p !== null) {
          const id = p.id || p.portfolioId;
          const name = p.name || p.portfolioName || id;
          if (id) map[id] = name;
        }
      });
    }
    return map;
  },

  detectAssetType(rawSymbol, tradeType = '', portName = '') {
    const sym = String(rawSymbol || '').trim().toUpperCase();
    const type = String(tradeType || '').toLowerCase();
    const port = String(portName || '').toUpperCase();

    if (type === 'mutual-fund' || type === 'fund') return 'mutual-fund';
    if (type === 'thai-stock' || type === 'stock-th') return 'thai-stock';
    if (type === 'foreign-stock' || type === 'us-stock' || type === 'us') return 'foreign-stock';

    if (port.includes('DIME') || port.includes('OFFSHORE') || port.includes('US') || port.includes('INNOVESTX')) {
      return 'foreign-stock';
    }
    if (port.includes('CLICK') || port.includes('FUND') || port.includes('FINNOMENA') || port.includes('K+') || port.includes('RMF') || port.includes('SSF')) {
      return 'mutual-fund';
    }

    const fundPrefixes = ['SCB', 'K-', 'KF', 'KT-', 'T-Line', 'ES-', 'PRINCIPAL', 'KKP', 'ONE-', 'TMB', 'TTB', 'B-'];
    if (fundPrefixes.some(p => sym.startsWith(p)) || (sym.endsWith('E') && sym.length > 5) || sym.includes('-A') || sym.includes('(A)') || sym.includes('RMF') || sym.includes('SSF')) {
      return 'mutual-fund';
    }
    if (sym.endsWith('.BK') || port.includes('BLS') || port.includes('FINANSIA')) {
      return 'thai-stock';
    }
    if (/^[A-Z]{1,5}$/.test(sym)) {
      return 'foreign-stock';
    }
    return 'foreign-stock';
  },

  // ชื่อหลักทรัพย์มาจากข้อมูลภายนอก ต้อง escape ก่อนฝังลง HTML
  esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },

  // บางแหล่งข้อมูล (Settrade) ส่งชื่อมาเป็น HTML-escaped เช่น SCBRMS&amp;P500 → ถอดออกก่อนใช้
  plainName(v) {
    const s = String(v || '').trim();
    if (!s || !/&[a-z#0-9]+;/i.test(s)) return s;
    const el = document.createElement('textarea');
    el.innerHTML = s;
    return String(el.value || s).trim();
  },

  // บันทึกการซื้อขายมักใส่ stockName เป็นตัวย่อเดียวกับสัญลักษณ์ → เก็บเฉพาะชื่อที่ใช้ได้จริงที่ยาวที่สุด
  tradeName(trades, symbol) {
    const sym = String(symbol || '').trim().toUpperCase();
    const base = sym.replace(/\.BK$/i, '').replace(/\([A-Z0-9-]+\)$/i, '').trim();
    let best = '';
    (trades || []).forEach(t => {
      const n = String(t && t.stockName || '').trim();
      const nu = n.toUpperCase();
      if (!n || nu === sym || nu === base) return;
      if (n.length > best.length) best = n;
    });
    return best;
  },

  findQuote(quotes, rawSymbol, assetType) {
    const s = String(rawSymbol || '').trim();
    if (!s) return null;
    if (!quotes || typeof quotes !== 'object') return null;

    const cleanSym = s.toUpperCase();
    const baseSym = cleanSym.replace(/\.BK$/i, '').replace(/\([A-Z0-9-]+\)$/i, '').trim();
    const type = assetType || 'foreign-stock';

    const keysFor = {
      'thai-stock': [baseSym, cleanSym, `${baseSym}.BK`, `${cleanSym}.BK`],
      'mutual-fund': [cleanSym, baseSym, `${cleanSym}-A`, `${baseSym}-A`],
      'foreign-stock': [cleanSym, baseSym]
    };

    // ค้นประเภทของสินทรัพย์ตัวเองก่อน แล้วค่อยประเภทอื่น จากนั้นคีย์แบบเก่าที่ไม่มีประเภท
    const order = [];
    (keysFor[type] || keysFor['foreign-stock']).forEach(k => order.push(`${type}|${k}`));
    Object.keys(keysFor).forEach(t => {
      if (t === type) return;
      keysFor[t].forEach(k => order.push(`${t}|${k}`));
    });
    order.push(`${baseSym}.BK`, baseSym, cleanSym, `${baseSym}-A`, `${cleanSym}-A`);

    // กันการหยิบราคาคนละสกุลมาใช้ เช่น หุ้นไทย ALLY ไปได้ราคา Ally Financial (USD)
    const expectedCurrency = type === 'foreign-stock' ? 'USD' : 'THB';
    const isValid = (v) => {
      if (!v || typeof v.price === 'undefined') return false;
      const p = parseFloat(v.price);
      if (!(p > 0)) return false;
      if (v.currency && v.currency !== expectedCurrency) return false;
      return true;
    };

    for (const key of order) {
      if (isValid(quotes[key])) return quotes[key];
    }

    // เผื่อคีย์รูปแบบเก่าที่ตั้งชื่อไม่ตรง
    for (const k of Object.keys(quotes)) {
      const ku = k.toUpperCase();
      if (ku.endsWith(`|${baseSym}`) || ku.endsWith(`|${cleanSym}`)) {
        if (isValid(quotes[k])) return quotes[k];
      }
    }

    const preset = getStockPreset(baseSym, type);
    if (preset) {
      const nums = String(preset.priceRange || '').replace(/,/g, "").match(/(\d+(?:\.\d+)?)/g);
      if (nums && nums.length > 0) {
        const p = nums.length > 1 ? (Number(nums[0]) + Number(nums[1])) / 2 : Number(nums[0]);
        return {
          price: p,
          previousClose: null,
          source: 'ประมาณการจากช่วงราคา',
          updatedAt: null,
          stale: true,
          isEstimate: true
        };
      }
    }

    return null;
  },

  calculatePortfolioDetail(data, targetPortId = null) {
    const portMap = this.getPortfolioMap(data);
    const trades = data.trades || [];
    const quotes = getQuoteCacheHelper();

    const cachedFx = JSON.parse(localStorage.getItem('wealthport:latest-usd-thb') || '{}');
    const liveFxRate = Number(cachedFx.rate) || 33.49;

    const effectivePortId = targetPortId || this.selectedPortfolioId;
    const currentPortName = portMap[effectivePortId] || '';
    const normalizeSymbol = (s) => String(s || '').trim().toUpperCase().replace(/\.BK$/i, '');

    const portTrades = trades.filter(t => {
      if (effectivePortId === 'ALL') return true;
      return t.portfolioId === effectivePortId;
    });

    const sortedTrades = [...portTrades].sort((a, b) => {
      const dateA = new Date(a.tradeDate || a.date || a.createdAt || 0);
      const dateB = new Date(b.tradeDate || b.date || b.createdAt || 0);
      return dateA - dateB;
    });

    const holdings = {};
    let totalDividendsTHB = 0;
    let realizedPLTHB = 0;
    const closedPositions = [];

    // ปันผลที่บันทึกไว้เฉพาะใน "บันทึกรายรับรายจ่าย" (บางสัญลักษณ์ไม่มี side:'dividend' ในประวัติเทรดพอร์ต)
    const cashDivsBySym = (() => {
      const map = {};
      try {
        const rawCf = localStorage.getItem('family-finance:cashflow:v2')
                   || localStorage.getItem('family-finance:cashflow:v1')
                   || localStorage.getItem('family-finance-db')
                   || localStorage.getItem('transactions');
        if (!rawCf) return map;
        const parsed = JSON.parse(rawCf);
        const list = Array.isArray(parsed.transactions) ? parsed.transactions : (Array.isArray(parsed) ? parsed : []);
        list.forEach(tx => {
          const type = String(tx.type || '').trim();
          const cat = String(tx.category || tx.subCategory || '').trim();
          if ((type !== 'รายรับ' && type !== 'income') || !cat.includes('ปันผล')) return;
          const sym = normalizeSymbol(String(tx.detail || tx.note || tx.description || '').replace(/\.BK$/i, ''));
          const amt = parseFloat(tx.amount || 0);
          if (!sym || !(amt > 0)) return;
          (map[sym] = map[sym] || []).push({ date: tx.date || '', amount: amt });
        });
      } catch (e) {}
      return map;
    })();

    sortedTrades.forEach(t => {
      const rawSymbol = (t.symbol || t.ticker || '').trim();
      if (!rawSymbol) return;

      const symKey = normalizeSymbol(rawSymbol);
      const inferredType = this.detectAssetType(rawSymbol, t.assetType, currentPortName);
      const isForeign = (inferredType === 'foreign-stock');

      if (!holdings[symKey]) {
        holdings[symKey] = {
          symbol: rawSymbol,
          symKey: symKey,
          stockName: t.stockName || rawSymbol,
          shares: 0,
          totalCost: 0,
          totalCostUSD: 0,
          assetType: inferredType,
          fxRate: parseFloat(t.fxRate) || (isForeign ? liveFxRate : 1),
          trades: [],
          openLots: [],
          lastSellMs: 0
        };
      }

      holdings[symKey].trades.push(t);

      const qty = parseFloat(t.quantity ?? t.shares ?? 0) || 0;
      const price = parseFloat(t.price ?? 0) || 0;
      const fee = parseFloat(t.fee ?? 0) || 0;
      const side = String(t.side || t.type || '').toLowerCase();
      const tradeFx = parseFloat(t.fxRate) || holdings[symKey].fxRate || liveFxRate;
      const effectiveFx = isForeign ? tradeFx : 1;

      if (side === 'buy') {
        const rawTradeUSD = (qty * price) + fee;
        holdings[symKey].shares += qty;
        holdings[symKey].totalCost += (isForeign ? (rawTradeUSD * effectiveFx) : rawTradeUSD);
        if (isForeign) {
          holdings[symKey].totalCostUSD += rawTradeUSD;
          if (t.fxRate) holdings[symKey].fxRate = parseFloat(t.fxRate);
        }
        holdings[symKey].openLots.push({
          date: t.tradeDate || t.date || '',
          qty: qty,
          price: price,
          cost: isForeign ? (rawTradeUSD * effectiveFx) : rawTradeUSD
        });
      } else if (side === 'sell') {
        if (holdings[symKey].shares > 0) {
          const avgCostPerShare = holdings[symKey].totalCost / holdings[symKey].shares;
          const sellQty = Math.min(qty, holdings[symKey].shares);
          const costOfSold = sellQty * avgCostPerShare;
          const sellRevenueTHB = (sellQty * price - fee) * effectiveFx;
          const gainLoss = sellRevenueTHB - costOfSold;

          realizedPLTHB += gainLoss;

          const sellMs = new Date(t.tradeDate || t.date || 0).getTime() || 0;
          const tradeMs = (x) => new Date(x.tradeDate || x.date || 0).getTime() || 0;
          const lotMs = (x) => new Date(x.date || 0).getTime() || 0;
          // ไม้ซื้อที่ยังค้างอยู่ในพอร์ต ณ วันขาย = ฐานของต้นทุนถัวเฉลี่ยที่ใช้นับงวดนี้
          const buyLegs = holdings[symKey].openLots.filter(l => lotMs(l) <= sellMs);
          // รอบปันผล: เริ่มตั้งแต่วันซื้อไม้แรกของการถือครองนี้ และห้ามทับกับสถานะที่ปิดไปแล้ว
          const firstBuyMs = buyLegs.length ? lotMs(buyLegs[0]) : 0;
          const inWindow = (ms) => ms > holdings[symKey].lastSellMs && ms >= firstBuyMs && ms <= sellMs;
          const divLegs = holdings[symKey].trades.filter(x =>
            String(x.side || x.type || '').toLowerCase() === 'dividend' && inWindow(tradeMs(x)));
          const portDivAmts = divLegs.map(d => ({
            date: d.tradeDate || d.date || '',
            amount: (parseFloat(d.netAmount ?? d.amount ?? 0) ||
                     ((parseFloat(d.quantity ?? d.shares ?? 0) || 0) * (parseFloat(d.price ?? 0) || 0))) * effectiveFx
          }));
          // ตัวเลขเดียวกันอาจถูกบันทึกทั้งในประวัติเทรดพอร์ตและในบันทึกรายรับรายจ่าย → กันนับซ้ำ
          const cfDivAmts = (cashDivsBySym[normalizeSymbol(rawSymbol)] || []).filter(d => {
            const ms = new Date(d.date || 0).getTime() || 0;
            if (!inWindow(ms)) return false;
            return !portDivAmts.some(p =>
              p.date === d.date || Math.abs(p.amount - d.amount) < 0.5 && p.date.slice(0, 7) === d.date.slice(0, 7));
          }).map(d => ({ date: d.date, amount: d.amount }));
          const allDivAmts = portDivAmts.concat(cfDivAmts);
          const dividendTHB = allDivAmts.reduce((sum, d) => sum + d.amount, 0);
          const totalReturn = gainLoss + dividendTHB;

          closedPositions.push({
            id: t.id || 'sell-' + Math.random(),
            date: t.tradeDate || t.date || '',
            symbol: rawSymbol,
            portfolioId: t.portfolioId,
            portName: portMap[t.portfolioId] || 'พอร์ต',
            shares: sellQty,
            costBasis: costOfSold,
            sellPrice: price,
            sellFee: fee,
            sellValue: sellRevenueTHB,
            realizedGain: gainLoss,
            gainPct: costOfSold > 0 ? (gainLoss / costOfSold) * 100 : 0,
            buyLegs: buyLegs,
            divLegs: allDivAmts,
            dividendTotal: dividendTHB,
            totalReturn: totalReturn,
            totalReturnPct: costOfSold > 0 ? (totalReturn / costOfSold) * 100 : 0
          });

          holdings[symKey].lastSellMs = sellMs;
          holdings[symKey].shares -= qty;
          holdings[symKey].totalCost -= costOfSold;

          if (isForeign && holdings[symKey].totalCostUSD > 0) {
            const avgCostUSD = holdings[symKey].totalCostUSD / (holdings[symKey].shares + qty);
            holdings[symKey].totalCostUSD -= (sellQty * avgCostUSD);
          }
        }
        if (holdings[symKey].shares <= 0.001) {
          holdings[symKey].shares = 0;
          holdings[symKey].totalCost = 0;
          holdings[symKey].totalCostUSD = 0;
          holdings[symKey].openLots = [];
        }
      } else if (side === 'split') {
        // ไม้ buy/sell ในระบบถูกปรับจำนวน/ราคาตาม split มาแล้ว (เช่น CRWD 8 หุ้น @ 78.575 = 2 หุ้น @ 314.3 ก่อน split)
        // แถว split เป็นเพียงบันทึกเหตุการณ์ ห้ามคูณ ratio ซ้ำ มิฉะนั้นจำนวนหุ้นจะเกินจริง ratio เท่า
      } else if (side === 'dividend') {
        totalDividendsTHB += (parseFloat(t.netAmount || (qty * price) || 0) * effectiveFx);
      }
    });

    const isBLS = (effectivePortId === '1fbe6e91-a76b-43f4-9039-9a53e6bc57a8' || currentPortName === 'BLS');
    if (isBLS && holdings['TSC']) {
      holdings['TSC'].shares = 0;
      holdings['TSC'].totalCost = 0;
    }

    const activeHoldings = Object.values(holdings).filter(h => h.shares > 0.001 && h.totalCost > 0.01);
    
    // ตรวจสอบพอร์ตต่างประเทศจากสินทรัพย์หรือชื่อพอร์ต
    const portNameUpper = String(currentPortName || '').toUpperCase();
    const isForeignPort = (activeHoldings.length > 0 && activeHoldings.every(h => h.assetType === 'foreign-stock')) ||
                          portNameUpper.includes('DIME') || portNameUpper.includes('US') || portNameUpper.includes('OFFSHORE');

    let totalCostTHB = 0;
    let totalMarketValueTHB = 0;
    let totalCostUSD = 0;
    let totalMarketUSD = 0;

    let allocationUS = 0;
    let allocationTH = 0;
    let allocationFund = 0;

    let liveQuotes = 0;
    let staleQuotes = 0;
    let estimateQuotes = 0;
    let missingQuotes = 0;

    // ตัวเลขการ์ดสรุป: "วันนี้" จาก previousClose ของเควต, "เมื่อวาน" จากแท่งราคาปิดรายวันที่ cached ไว้
    const todayStr = new Date().toLocaleDateString('en-CA');
    const dailyCloses = DailyCloseService.read();
    let dayAmtUSD = 0, dayBaseUSD = 0, dayKnown = 0;
    let prevDayAmtUSD = 0, prevDayBaseUSD = 0, prevDayKnown = 0, prevDayDate = '';
    let lastQuoteMs = 0;

    activeHoldings.forEach(item => {
      totalCostTHB += item.totalCost;

      const q = this.findQuote(quotes, item.symbol, item.assetType);
      let rawPrice = (q && typeof q.price !== 'undefined') ? parseFloat(q.price) : 0;
      if (!(rawPrice > 0)) rawPrice = 0;

      const isFund = item.assetType === 'mutual-fund';
      const quoteAgeMs = q?.updatedAt ? (Date.now() - new Date(q.updatedAt).getTime()) : Infinity;
      if (rawPrice > 0) {
        if (q.isEstimate) item.quoteStatus = 'estimate';
        else if (q.stale || !Number.isFinite(quoteAgeMs) || quoteAgeMs > 24 * 60 * 60 * 1000) item.quoteStatus = 'stale';
        else item.quoteStatus = 'live';
      } else {
        item.quoteStatus = 'missing';
      }
      item.quoteSource = q?.source || '';
      item.quoteTime = q?.updatedAt
        ? new Date(q.updatedAt).toLocaleString('th-TH', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
        : '';

      const isForeign = item.assetType === 'foreign-stock';

      if (isForeign) {
        if (!item.totalCostUSD || item.totalCostUSD <= 0) {
          item.totalCostUSD = item.totalCost / (item.fxRate || liveFxRate);
        }
        item.avgCostUSD = item.shares > 0 ? (item.totalCostUSD / item.shares) : 0;
        item.costUSD = item.totalCostUSD;

        if (rawPrice > 0) {
          item.priceUSD = rawPrice;
        } else {
          item.priceUSD = item.avgCostUSD;
        }

        item.marketPrice = item.priceUSD * liveFxRate;
        item.marketUSD = item.shares * item.priceUSD;
        item.marketValue = item.marketUSD * liveFxRate;
        item.unrealizedUSD = item.marketUSD - item.costUSD;

        totalCostUSD += item.costUSD;
        totalMarketUSD += item.marketUSD;
        allocationUS += item.marketValue;
      } else {
        if (rawPrice > 0) {
          item.marketPrice = rawPrice;
        } else {
          item.marketPrice = item.shares > 0 ? (item.totalCost / item.shares) : 0;
        }
        item.marketValue = item.shares * item.marketPrice;

        if (item.assetType === 'mutual-fund') {
          allocationFund += item.marketValue;
        } else {
          allocationTH += item.marketValue;
        }
      }

      item.avgCost = item.shares > 0 ? (item.totalCost / item.shares) : 0;
      item.unrealizedPL = item.marketValue - item.totalCost;

      if (isForeign) {
        item.plPct = (item.costUSD > 0) ? (item.unrealizedUSD / item.costUSD) * 100 : 0;
      } else {
        item.plPct = (item.totalCost > 0) ? (item.unrealizedPL / item.totalCost) * 100 : 0;
      }

      // เปลี่ยนแปลงวันนี้วัดจาก previousClose จริงเท่านั้น ไม่นับราคา fallback (ทุนเฉลี่ย/แคช/ประมาณการ)
      const prevCloseNative = q ? (parseFloat(q.previousClose != null ? q.previousClose : q.prevClose) || 0) : 0;
      const hasDayChange = rawPrice > 0 && prevCloseNative > 0 && !q.isEstimate;
      item.prevClose = prevCloseNative > 0 ? prevCloseNative : null;
      item.dayChangePct = hasDayChange ? ((rawPrice - prevCloseNative) / prevCloseNative) * 100 : null;
      item.dayChangeNative = hasDayChange ? rawPrice - prevCloseNative : null;
      item.dayChangeUSD = hasDayChange && isForeign ? item.dayChangeNative * item.shares : null;
      item.dayChangeTHB = hasDayChange ? item.dayChangeNative * item.shares * (isForeign ? liveFxRate : 1) : null;

      if (hasDayChange) {
        const amt = isForeign ? item.dayChangeUSD : item.dayChangeTHB / liveFxRate;
        const valueUSD = isForeign ? item.marketUSD : item.marketValue / liveFxRate;
        dayAmtUSD += amt;
        dayBaseUSD += (valueUSD - amt);
        dayKnown++;
      }

      const yChange = DailyCloseService.lastCompletedChange(dailyCloses, item.symbol, item.assetType, todayStr);
      if (yChange) {
        const factor = isForeign ? 1 : 1 / liveFxRate;
        prevDayAmtUSD += yChange.amount * item.shares * factor;
        prevDayBaseUSD += yChange.base * item.shares * factor;
        prevDayKnown++;
        if (yChange.date > prevDayDate) prevDayDate = yChange.date;
      }

      const qMs = q?.updatedAt ? new Date(q.updatedAt).getTime() : NaN;
      if (Number.isFinite(qMs) && qMs > lastQuoteMs) lastQuoteMs = qMs;

      item.name = this.plainName(q && q.name) || this.tradeName(item.trades, item.symbol) || null;

      if (item.quoteStatus === 'live') liveQuotes++;
      else if (item.quoteStatus === 'stale') staleQuotes++;
      else if (item.quoteStatus === 'estimate') estimateQuotes++;
      else missingQuotes++;

      totalMarketValueTHB += item.marketValue;
    });

    const unrealizedPL = totalMarketValueTHB - totalCostTHB;
    const unrealizedUSD = totalMarketUSD - totalCostUSD;
    const returnPct = isForeignPort 
      ? (totalCostUSD > 0 ? (unrealizedUSD / totalCostUSD) * 100 : 0)
      : (totalCostTHB > 0 ? (unrealizedPL / totalCostTHB) * 100 : 0);

    let targetPortAmount = 0;
    if (effectivePortId === 'ALL') {
      targetPortAmount = (data.portfolios || []).reduce((sum, p) => sum + (parseFloat(p.targetAmount || p.cashBalance || 0)), 0);
    } else {
      const currP = (data.portfolios || []).find(p => (p.id || p.portfolioId) === effectivePortId);
      targetPortAmount = currP ? parseFloat(currP.targetAmount || currP.cashBalance || 0) : 0;
    }

    return {
      activeCount: activeHoldings.length,
      activeHoldings: activeHoldings,
      totalCost: totalCostTHB,
      marketValue: totalMarketValueTHB,
      unrealizedPL: unrealizedPL,
      returnPct: returnPct,
      dayChangeUSD: dayAmtUSD,
      dayChangePct: dayBaseUSD > 0 ? (dayAmtUSD / dayBaseUSD) * 100 : null,
      dayChangeKnown: dayKnown,
      prevDayChangeUSD: prevDayAmtUSD,
      prevDayChangePct: prevDayBaseUSD > 0 ? (prevDayAmtUSD / prevDayBaseUSD) * 100 : null,
      prevDayChangeKnown: prevDayKnown,
      prevDayDate: prevDayDate,
      lastQuoteMs: lastQuoteMs,
      targetAmount: targetPortAmount,
      dividends: isBLS && totalDividendsTHB === 0 ? 71376.41 : totalDividendsTHB,
      realizedPL: isBLS && realizedPLTHB === 0 ? -1071.75 : realizedPLTHB,
      closedPositions: closedPositions,
      liveFxRate: liveFxRate,
      isForeignPort: isForeignPort,
      totalCostUSD: totalCostUSD,
      totalMarketUSD: totalMarketUSD,
      unrealizedUSD: unrealizedUSD,
      portName: currentPortName,
      totalNetWorth: totalMarketValueTHB,
      liveQuotes: liveQuotes,
      staleQuotes: staleQuotes,
      estimateQuotes: estimateQuotes,
      missingQuotes: missingQuotes,
      allocation: {
        us: totalMarketValueTHB > 0 ? (allocationUS / totalMarketValueTHB) * 100 : 0,
        th: totalMarketValueTHB > 0 ? (allocationTH / totalMarketValueTHB) * 100 : 0,
        fund: totalMarketValueTHB > 0 ? (allocationFund / totalMarketValueTHB) * 100 : 0,
        valUS: allocationUS,
        valTH: allocationTH,
        valFund: allocationFund
      }
    };
  },

  async handleSyncQuotes(btn) {
    btn.disabled = true;
    btn.style.opacity = '0.7';

    try {
      btn.textContent = '⏳ กำลังอัปเดตราคา...';
      const fxRate = await QuoteSyncService.fetchExchangeRate();

      const data = getPortfolioDataHelper();
      const summary = this.calculatePortfolioDetail(data);

      const activeList = summary.activeHoldings.map(h => ({
        symbol: h.symbol,
        type: h.assetType || 'foreign-stock'
      }));

      if (activeList.length === 0) {
        alert('ไม่มีรายการสินทรัพย์ที่ถือครองในพอร์ตนี้');
        return;
      }

      const res = await QuoteSyncService.syncSpecificQuotes(activeList, (curr, total, sym) => {
        btn.textContent = `⏳ (${curr}/${total}) ${sym}`;
      });

      this.lastSyncFailures = res.failedAssets || [];
      this.render();

      let msg = `อัปเดตราคาแล้วทั้งหมด ${res.total} รายการ\n` +
                `• ดึงสดได้: ${res.liveCount} รายการ\n` +
                `• ยังใช้ข้อมูลเดิม / ราคาประมาณ: ${res.cachedCount} รายการ\n` +
                `• ดึงไม่ได้: ${res.failedList.length} รายการ\n` +
                `อัตราแลกเปลี่ยน: ฿${fxRate.toFixed(2)}/USD`;

      if (res.failedList && res.failedList.length > 0) {
        msg += `\n\nดึงไม่ได้:\n` + res.failedList.join(', ') +
               `\n\n(แหล่งข้อมูลต้นทางจำกัดจำนวนการเรียก — รอสักครู่แล้วกดอัปเดตซ้ำอีกครั้ง)`;
      }
      alert(msg);
    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการดึงราคา');
    } finally {
      btn.disabled = false;
      btn.style.opacity = '1';
      btn.textContent = '🔄 อัปเดตราคาตลาด';
      this.render();
    }
  },

  async handleRefreshFx(btn) {
    btn.disabled = true;
    btn.style.opacity = '0.7';
    try {
      btn.textContent = '⏳';
      const rate = await QuoteSyncService.fetchExchangeRate();
      const label = this.formatFxLabel(rate);
      const mainBadge = document.getElementById('main-fx-badge');
      if (mainBadge) mainBadge.innerHTML = label;
      const modalBadge = document.getElementById('avg-fx-badge');
      if (modalBadge) modalBadge.innerHTML = label;
      this.render();
    } catch (err) {
      console.error(err);
      alert('ดึงอัตราแลกเปลี่ยนไม่สำเร็จ ลองอีกครั้งในภายหลัง');
    } finally {
      btn.disabled = false;
      btn.style.opacity = '1';
      btn.textContent = '↻';
    }
  },

  async handleRetryFailedQuotes(btn) {
    const targets = this.lastSyncFailures.slice();
    if (targets.length === 0) return;

    btn.disabled = true;
    btn.style.opacity = '0.7';
    try {
      btn.textContent = `⏳ กำลังลองใหม่ (0/${targets.length})`;
      const res = await QuoteSyncService.syncSpecificQuotes(targets, (curr, total, sym) => {
        btn.textContent = `⏳ (${curr}/${total}) ${sym}`;
      });

      this.lastSyncFailures = res.failedAssets || [];
      let msg = `ลองใหม่ ${res.total} รายการ\n` +
                `• ดึงสดได้: ${res.liveCount} รายการ\n` +
                `• ยังดึงไม่ได้: ${res.failedList.length} รายการ`;
      if (res.failedList.length > 0) {
        msg += `\n\n${res.failedList.join(', ')}`;
      }
      alert(msg);
    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการลองดึงราคาซ้ำ');
    } finally {
      btn.disabled = false;
      btn.style.opacity = '1';
      this.render();
    }
  },

  handleImportJson(inputEl) {
    const file = inputEl.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result);
        const { isMember, memberName } = getPortfolioUserContext();

        // 🔒 ตรวจสอบสิทธิ์เจ้าของไฟล์ JSON
        if (json._metadata) {
          const fileRole = (json._metadata.ownerRole || '').toUpperCase();
          const fileUser = json._metadata.ownerUser || '';

          if (isMember && fileRole === 'ADMIN') {
            alert(`⚠️ ไม่อนุญาตให้นำเข้า!\nไฟล์นี้เป็นข้อมูลพอร์ตของแอดมิน (${fileUser || 'DAD'}) ไม่สามารถนำเข้าสู่บัญชีสมาชิกได้`);
            inputEl.value = '';
            return;
          }
          if (!isMember && fileRole === 'MEMBER') {
            const confirmAdmin = confirm(`⚠️ คำเตือน: ไฟล์นี้เป็นข้อมูลพอร์ตของสมาชิก (${fileUser})\nคุณต้องการนำเข้าข้อมูลนี้ทับลงในบัญชีของคุณหรือไม่?`);
            if (!confirmAdmin) {
              inputEl.value = '';
              return;
            }
          }
        }

        // 1. สกัดข้อมูลพอร์ตและรายการเทรดออกมาจาก JSON
        let portData = null;
        if (json['stock-trading-log:v3']) {
          portData = json['stock-trading-log:v3'];
        } else {
          const legacyMemberKey = Object.keys(json).find(k => k.startsWith('stock-trading-log:member:'));
          if (legacyMemberKey) portData = json[legacyMemberKey];
        }
        if (!portData && (json.portfolios || json.trades)) {
          portData = json;
        }

        // 2. บันทึกลงกล่องข้อมูลของผู้ใช้ปัจจุบันผ่าน savePortfolioDataHelper
        if (portData) {
          savePortfolioDataHelper(portData);
        }

        // 3. ถ้าเป็น Admin ถึงจะอนุญาตให้อัปเดต Ledger กลางและ Quote Cache
        if (!isMember) {
          if (json['wealthport:avg-cost-ledger:v1']) {
            localStorage.setItem('wealthport:avg-cost-ledger:v1', JSON.stringify(json['wealthport:avg-cost-ledger:v1']));
          }
          if (json['stock-trading-log:quote-cache:v1']) {
            localStorage.setItem('stock-trading-log:quote-cache:v1', JSON.stringify(json['stock-trading-log:quote-cache:v1']));
          }
        }

        alert('นำเข้าข้อมูลพอร์ตสำเร็จเรียบร้อยแล้ว!');
        inputEl.value = '';
        this.render();
      } catch (err) {
        alert('รูปแบบไฟล์ JSON ไม่ถูกต้อง: ' + err.message);
        inputEl.value = '';
      }
    };
    reader.readAsText(file);
  },

  handleExportJson() {
    try {
      const { isMember, memberName } = getPortfolioUserContext();
      const currentPortKey = 'stock-trading-log:v3';
      const portData = getPortfolioDataHelper();

      const exportPayload = {
        _metadata: {
          system: 'FamilyFinance',
          module: 'Portfolio',
          ownerRole: isMember ? 'MEMBER' : 'ADMIN',
          ownerUser: isMember ? memberName : 'DAD',
          exportDate: new Date().toISOString()
        },
        [currentPortKey]: portData
      };

      if (!isMember) {
        const ledger = localStorage.getItem('wealthport:avg-cost-ledger:v1');
        if (ledger) exportPayload['wealthport:avg-cost-ledger:v1'] = JSON.parse(ledger);
        const quotes = localStorage.getItem('stock-trading-log:quote-cache:v1');
        if (quotes) exportPayload['stock-trading-log:quote-cache:v1'] = JSON.parse(quotes);
      }

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportPayload, null, 2));
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.setAttribute("href", dataStr);
      a.setAttribute("download", `wealthport-backup-${dateStr}-${isMember ? memberName : 'DAD'}.json`);
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert('ส่งออกไฟล์พอร์ตไม่สำเร็จ: ' + err.message);
    }
  },

  openAverageCostModal(defaultSymbol = "") {
    if (defaultSymbol) {
      window.location.href = `average.html?symbol=${encodeURIComponent(defaultSymbol)}`;
    } else {
      window.location.href = 'average.html';
    }
  },

  bindSidebarNav() {
    document.addEventListener('click', (e) => {
      const sidebarContainer = e.target.closest('.sidebar, .sidebar-nav, aside, [class*="sidebar"]');
      if (!sidebarContainer) return;

      const navItem = e.target.closest('a, li, button, .nav-item');
      if (!navItem) return;

      // ลิงก์ไปหน้าอื่น (เช่น calculator.html) ปล่อยให้ browser นำทางตามปกติ
      const anchor = e.target.closest('a');
      const href = anchor ? (anchor.getAttribute('href') || '').trim() : '';
      if (href && !href.startsWith('#') && !/^javascript:/i.test(href) && !/^portfolio\.html(?:[?#]|$)/i.test(href)) return;

      const txt = (navItem.textContent || '').trim();

      if (txt.includes('คำนวณต้นทุนถัวเฉลี่ย')) {
        e.preventDefault();
        window.location.href = 'average.html';
        return;
      }

      if (txt.includes('วางแผนปันผล') || txt.includes('วางแผน')) {
        e.preventDefault();
        this.currentTab = 'plan';
        window.location.hash = '#portfolio/plan';
        this.render();
      } else if (txt.includes('กราฟเทคนิค')) {
        e.preventDefault();
        this.currentTab = 'charts';
        window.location.hash = '#portfolio/technical';
        this.render();
      } else if (txt.includes('รายงานผลตอบแทน')) {
        e.preventDefault();
        this.currentTab = 'performance';
        window.location.hash = '#portfolio/performance';
        this.render();
      } else if (txt.includes('ปันผลจริงรายตัว')) {
        e.preventDefault();
        this.currentTab = 'dividend';
        window.location.hash = '#portfolio/actual-yield';
        this.render();
      } else if (txt.includes('รายการถือครอง')) {
        e.preventDefault();
        this.currentTab = 'holdings';
        window.location.hash = '#portfolio/holdings';
        this.render();
      } else if (txt.includes('พอร์ตทั้งหมด')) {
        e.preventDefault();
        this.currentTab = 'overview';
        window.location.hash = '#portfolio/all';
        this.render();
      }
    });
  },

  bindGlobalDelegatedEvents() {
    if (this.eventsBound) return;
    this.eventsBound = true;

    document.addEventListener('click', async (e) => {
      const openBuyBtn = e.target.closest('#btn-open-buy-modal');
      if (openBuyBtn) {
        e.preventDefault();
        this.openBuyAssetModal();
        return;
      }

      const jumpChartBtn = e.target.closest('.jump-to-chart-btn');
      if (jumpChartBtn) {
        e.preventDefault();
        const sym = jumpChartBtn.dataset.symbol;
        const type = jumpChartBtn.dataset.type;
        const clean = sym.replace('.BK', '').toUpperCase();

        if (typeof TechnicalModule !== 'undefined') {
          const mType = (type === 'mutual-fund') ? 'FUND' : ((type === 'thai-stock' || sym.endsWith('.BK')) ? 'TH' : 'US');
          TechnicalModule.currentChartSymbol = TechnicalModule.formatTradingViewSymbol(clean, mType);
        } else {
          const etfList = ['VOO', 'SPY', 'IVV', 'VTI', 'DIA', 'VNQ', 'SCHD', 'JEPI', 'JEPQ'];
          if (type === 'mutual-fund') {
            this.currentChartSymbol = `FUND:${clean}`;
          } else if (type === 'thai-stock' || sym.endsWith('.BK')) {
            this.currentChartSymbol = `SET:${clean}`;
          } else {
            this.currentChartSymbol = etfList.includes(clean) ? `AMEX:${clean}` : clean;
          }
        }

        this.currentTab = 'charts';
        window.location.hash = '#portfolio/technical';
        this.render();
        return;
      }

      const syncBtn = e.target.closest('#btn-sync-quotes');
      if (syncBtn) {
        e.preventDefault();
        await this.handleSyncQuotes(syncBtn);
        return;
      }

      const refreshFxBtn = e.target.closest('#btn-refresh-fx');
      if (refreshFxBtn) {
        e.preventDefault();
        await this.handleRefreshFx(refreshFxBtn);
        return;
      }

      const retryQuotesBtn = e.target.closest('#btn-retry-failed-quotes');
      if (retryQuotesBtn) {
        e.preventDefault();
        await this.handleRetryFailedQuotes(retryQuotesBtn);
        return;
      }

      const editPortBtn = e.target.closest('#btn-edit-port');
      if (editPortBtn) {
        e.preventDefault();
        this.openPortfolioSettingsModal();
        return;
      }

      const exportBtn = e.target.closest('#btn-export-json');
      if (exportBtn) {
        e.preventDefault();
        this.handleExportJson();
        return;
      }

      const perfDetailBtn = e.target.closest('.btn-perf-detail');
      if (perfDetailBtn) {
        e.preventDefault();
        const detailRow = document.getElementById(perfDetailBtn.dataset.target);
        if (!detailRow) return;
        const isOpen = detailRow.style.display !== 'none';
        detailRow.style.display = isOpen ? 'none' : 'table-row';
        perfDetailBtn.textContent = isOpen ? '▸ รายละเอียด' : '▾ ซ่อนรายละเอียด';
        return;
      }

      const delSellBtn = e.target.closest('.btn-delete-sell-order');
      if (delSellBtn) {
        e.preventDefault();
        const tradeId = delSellBtn.dataset.id;
        const sym = delSellBtn.dataset.symbol || '';
        if (confirm(`คุณต้องการลบประวัติการขาย "${sym}" หรือไม่?\n(เมื่อลบแล้ว จำนวนหน่วยจะกลับคืนสู่พอร์ตถือครอง)`)) {
          const data = getPortfolioDataHelper();
          data.trades = (data.trades || []).filter(t => t.id !== tradeId);
          savePortfolioDataHelper(data);
          alert('ลบรายการขายเรียบร้อยแล้ว');
          this.render();
        }
        return;
      }

      const refreshBtn = e.target.closest('.btn-action-refresh');
      if (refreshBtn) {
        e.preventDefault();
        const symbol = refreshBtn.dataset.symbol;
        const type = refreshBtn.dataset.type || 'foreign-stock';

        refreshBtn.textContent = '⏳';
        refreshBtn.disabled = true;

        try {
          const res = await QuoteSyncService.syncSingleQuote(symbol, type);
          refreshBtn.textContent = '🔄';
          refreshBtn.disabled = false;

          if (res && res.price > 0 && !res.stale && !res.isEstimate) {
            refreshBtn.style.background = 'var(--accent)';
            this.render();
          } else {
            refreshBtn.style.background = 'var(--down)';
            alert(`ไม่สามารถดึงราคาล่าสุดของ ${symbol} ได้`);
          }
        } catch (err) {
          refreshBtn.textContent = '🔄';
          refreshBtn.disabled = false;
          refreshBtn.style.background = 'var(--down)';
        }
        return;
      }

      const settingsBtn = e.target.closest('.btn-action-settings');
if (settingsBtn) {
  e.preventDefault();
  this.openAssetModal(settingsBtn.dataset.symbol);
  return;
}

      const thSort = e.target.closest('.sortable-th');
      if (thSort) {
        const col = thSort.dataset.col;
        if (this.sortColumn === col) {
          this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
          this.sortColumn = col;
          this.sortDirection = (col === 'symbol') ? 'asc' : 'desc';
        }
        this.render();
        return;
      }

      const pgBtn = e.target.closest('.holdings-pg-btn');
      if (pgBtn && !pgBtn.disabled) {
        const act = pgBtn.dataset.pg;
        this.holdingsPage = act === 'first' ? 1
          : act === 'prev' ? this.holdingsPage - 1
          : act === 'next' ? this.holdingsPage + 1
          : this.holdingsTotalPages;
        this.render();
        return;
      }

      const filterBtn = e.target.closest('.filter-tab-btn');
      if (filterBtn) {
        this.filterCategory = filterBtn.dataset.cat;
        this.holdingsPage = 1;
        this.render();
        return;
      }

      const perfFilterBtn = e.target.closest('.perf-filter-tab-btn');
      if (perfFilterBtn) {
        this.perfFilterCategory = perfFilterBtn.dataset.cat;
        this.render();
        return;
      }

      const jumpBtn = e.target.closest('.btn-jump-to-port');
      if (jumpBtn) {
        e.preventDefault();
        this.selectedPortfolioId = jumpBtn.dataset.id;
        this.currentTab = 'holdings';
        window.location.hash = '#portfolio/holdings';
        this.render();
        return;
      }

      const backfillDivBtn = e.target.closest('#btn-div-backfill');
      if (backfillDivBtn) {
        e.preventDefault();
        this.backfillDividends(backfillDivBtn);
        return;
      }

      const addDivBtn = e.target.closest('#btn-open-add-div');
      if (addDivBtn) {
        e.preventDefault();
        this.openQuickAddDividendModal();
        return;
      }
    });

    document.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'portfolio-select') {
        this.selectedPortfolioId = e.target.value;
        this.lastSyncFailures = [];
        this.holdingsPage = 1;
        this.render();
      } else if (e.target && e.target.id === 'select-holdings-size') {
        this.holdingsSize = parseInt(e.target.value, 10) || 0;
        this.holdingsPage = 1;
        this.render();
      } else if (e.target && e.target.id === 'div-port-filter') {
        this.selectedDivPortId = e.target.value;
        this.render();
      } else if (e.target && e.target.id === 'div-year-select') {
        this.selectedDivYear = e.target.value;
        this.render();
      } else if (e.target && e.target.id === 'perf-port-filter') {
        this.selectedPerfPortId = e.target.value;
        this.render();
      } else if (e.target && e.target.id === 'perf-year-select') {
        this.selectedPerfYear = e.target.value;
        this.render();
      } else if (e.target && (e.target.id === 'file-import-json' || e.target.id === 'file-import-json-overview')) {
        this.handleImportJson(e.target);
      }
    });

    document.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'input-holdings-search') {
        this.searchQuery = e.target.value.trim();
        this.holdingsPage = 1;
        this.render();
        const nextInput = document.getElementById('input-holdings-search');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
        }
      } else if (e.target && e.target.id === 'input-perf-search') {
        this.perfSearchQuery = e.target.value.trim();
        this.render();
        const nextInput = document.getElementById('input-perf-search');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
        }
      }
    });
  },

  openBuyAssetModal() {
    const data = getPortfolioDataHelper();
    let existingModal = document.getElementById('wealthport-buy-asset-modal');
    if (existingModal) existingModal.remove();

    const todayStr = new Date().toISOString().split('T')[0];

    // ถ้ายังไม่มีพอร์ตเลย สร้างพอร์ตหลักให้อัตโนมัติ เพื่อให้รายการซื้อมีพอร์ตปลายทางเสมอ
    if (!Array.isArray(data.portfolios) || data.portfolios.length === 0) {
      data.portfolios = [{
        id: 'port-' + Date.now(),
        name: 'พอร์ตหลัก',
        targetAmount: 0,
        createdAt: new Date().toISOString()
      }];
      savePortfolioDataHelper(data);
    }
    const sortedPortfolios = this.getSortedPortfolios(data);
    let defaultPortId = this.selectedPortfolioId === 'ALL' ? (sortedPortfolios[0]?.id || '') : this.selectedPortfolioId;

    const pOptions = sortedPortfolios.map(p => {
      const pId = p.id || p.portfolioId;
      return `<option value="${pId}" ${pId === defaultPortId ? 'selected' : ''}>💼 ${p.name || pId}</option>`;
    }).join('');

    const modalHtml = `
      <div id="wealthport-buy-asset-modal" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: var(--overlay); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 999999;">
        <div style="background: var(--panel); border-radius: 14px; width: 480px; max-width: 95vw; padding: 22px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.25);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; border-bottom: 1px solid var(--line-soft); padding-bottom: 12px;">
            <h3 style="margin: 0; font-size: 17px; font-weight: 800; color: var(--txt-strong);">🛒 บันทึกรายการซื้อสินทรัพย์ (Buy Order)</h3>
            <button id="btn-close-buy-modal" style="background:none; border:none; font-size: 22px; color:var(--txt-faint); cursor:pointer;">&times;</button>
          </div>
          <div style="display: flex; flex-direction: column; gap: 12px;">
            <div>
              <label style="display:block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">เลือกพอร์ตการลงทุน</label>
              <select id="buy-input-port" style="width: 100%; box-sizing: border-box; padding: 9px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13.5px; background: var(--panel);">
                ${pOptions}
              </select>
            </div>
            <div style="display: flex; gap: 10px;">
              <div style="flex: 1.2;">
                <label style="display:block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">ประเภทสินทรัพย์</label>
                <select id="buy-input-type" style="width: 100%; box-sizing: border-box; padding: 9px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13.5px; background: var(--panel);">
                  <option value="thai-stock">🇹🇭 หุ้นไทย (SET)</option>
                  <option value="foreign-stock">🇺🇸 หุ้นต่างประเทศ (US)</option>
                  <option value="mutual-fund">🌱 กองทุนรวม (Fund)</option>
                </select>
              </div>
              <div style="flex: 1.5;">
                <label style="display:block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">ชื่อย่อ (Symbol / Ticker)</label>
                <input type="text" id="buy-input-symbol" placeholder="เช่น PTT, NVDA, SCBGOLDH" style="width: 100%; box-sizing: border-box; padding: 9px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13.5px; text-transform: uppercase; font-weight: 700;">
              </div>
            </div>
            <div style="display: flex; gap: 10px;">
              <div style="flex: 1;">
                <label style="display:block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">จำนวนหน่วย / หุ้น</label>
                <input type="number" id="buy-input-shares" placeholder="0.00" step="any" style="width: 100%; box-sizing: border-box; padding: 9px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13.5px;">
              </div>
              <div style="flex: 1;">
                <label style="display:block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">ราคาซื้อต่อหน่วย</label>
                <input type="number" id="buy-input-price" placeholder="0.00" step="any" style="width: 100%; box-sizing: border-box; padding: 9px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13.5px;">
              </div>
            </div>
            <div style="display: flex; gap: 10px;">
              <div style="flex: 1;">
                <label style="display:block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">ค่าคอมมิชชั่น / Fee (บาท)</label>
                <input type="number" id="buy-input-fee" value="0" step="any" style="width: 100%; box-sizing: border-box; padding: 9px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13.5px;">
              </div>
              <div style="flex: 1;">
                <label style="display:block; font-size: 12px; font-weight: 700; color: var(--txt-soft); margin-bottom: 4px;">วันที่ซื้อ</label>
                <input type="date" id="buy-input-date" value="${todayStr}" style="width: 100%; box-sizing: border-box; padding: 9px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13.5px;">
              </div>
            </div>
            <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; border-top: 1px solid var(--line-soft); padding-top: 12px;">
              <button id="btn-cancel-buy-modal" style="background: var(--panel); border: 1px solid var(--line-2); padding: 9px 16px; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer;">ยกเลิก</button>
              <button id="btn-confirm-submit-buy" style="background: var(--accent); color: var(--on-accent); border: none; padding: 9px 20px; border-radius: 6px; font-weight: 700; font-size: 13px; cursor: pointer;">บันทึกการซื้อ</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);

    const closeM = () => document.getElementById('wealthport-buy-asset-modal')?.remove();
    document.getElementById('btn-close-buy-modal').onclick = closeM;
    document.getElementById('btn-cancel-buy-modal').onclick = closeM;

    const portSelect = document.getElementById('buy-input-port');
    const typeSelect = document.getElementById('buy-input-type');

    portSelect.onchange = () => {
      const selectedPortObj = sortedPortfolios.find(p => (p.id || p.portfolioId) === portSelect.value);
      const portNameUpper = String(selectedPortObj?.name || '').toUpperCase();
      if (portNameUpper.includes('FINNOMENA') || portNameUpper.includes('FUND') || portNameUpper.includes('RMF') || portNameUpper.includes('SSF')) {
        typeSelect.value = 'mutual-fund';
      } else if (portNameUpper.includes('DIME') || portNameUpper.includes('OFFSHORE') || portNameUpper.includes('US')) {
        typeSelect.value = 'foreign-stock';
      } else {
        typeSelect.value = 'thai-stock';
      }
    };

    document.getElementById('btn-confirm-submit-buy').onclick = () => {
      const pId = portSelect.value;
      const assetType = typeSelect.value;
      let rawSym = (document.getElementById('buy-input-symbol')?.value || '').trim().toUpperCase();
      const shares = parseFloat(document.getElementById('buy-input-shares')?.value || 0);
      const price = parseFloat(document.getElementById('buy-input-price')?.value || 0);
      const fee = parseFloat(document.getElementById('buy-input-fee')?.value || 0) || 0;
      const tradeDate = document.getElementById('buy-input-date')?.value || todayStr;

      if (!rawSym || shares <= 0 || price <= 0) {
        alert('กรุณาระบุชื่อย่อ, จำนวนหน่วย และราคาซื้อให้ถูกต้องครบถ้วน');
        return;
      }

      let finalSym = rawSym;
      if (assetType === 'thai-stock' && !rawSym.endsWith('.BK')) {
        finalSym = rawSym + '.BK';
      }

      data.trades = data.trades || [];
      data.trades.push({
        id: 'trade-' + Date.now(),
        portfolioId: pId,
        symbol: finalSym,
        stockName: finalSym.replace('.BK', ''),
        side: 'buy',
        type: 'buy',
        assetType: assetType,
        quantity: shares,
        shares: shares,
        price: price,
        fee: fee,
        tradeDate: tradeDate,
        date: tradeDate,
        createdAt: new Date().toISOString()
      });

      savePortfolioDataHelper(data);
      alert(`บันทึกการซื้อ ${finalSym} จำนวน ${shares} หน่วย เรียบร้อยแล้ว`);
      closeM();
      this.render();
    };
  },
  openAssetModal(symbol, opts) {
    // reopen = เรียกซ้ำหลังบันทึก/ลบรายการ ถ้าสถานะปิดไปแล้วให้เงียบไว้ (ไม่ใช่ความผิดพลาดของผู้ใช้)
    const isReopen = !!(opts && opts.reopen);
    const data = getPortfolioDataHelper();
    const summary = this.calculatePortfolioDetail(data);
    const holding = summary.activeHoldings.find(h => h.symbol.toUpperCase() === symbol.toUpperCase());
    if (!holding) {
      if (isReopen) {
        const stale = document.getElementById('wealthport-asset-modal');
        if (stale) stale.remove();
        return;
      }
      alert(`ไม่พบรายการสินทรัพย์ ${symbol} ในพอร์ตปัจจุบัน`);
      return;
    }

    let existingModal = document.getElementById('wealthport-asset-modal');
    if (existingModal) existingModal.remove();

    const isForeign = holding.assetType === 'foreign-stock';
    const isFund = holding.assetType === 'mutual-fund';
    const currencySign = isForeign ? '$' : '฿';
    const currentPrice = isForeign ? (holding.priceUSD || 0) : (holding.marketPrice || 0);
    const todayStr = new Date().toISOString().split('T')[0];

    let badgeHtml = '';
    if (isFund) {
      badgeHtml = `<span style="background: rgba(16, 185, 129, 0.15); color: var(--up-3); font-size: 11px; padding: 3px 8px; border-radius: 6px; font-weight: 700;">🌱 FUND</span>`;
    } else if (isForeign) {
      badgeHtml = `<span style="background: rgba(14, 165, 233, 0.15); color: var(--accent); font-size: 11px; padding: 3px 8px; border-radius: 6px; font-weight: 700;">🇺🇸 US</span>`;
    } else {
      badgeHtml = `<span style="background: rgba(99, 102, 241, 0.15); color: var(--indigo); font-size: 11px; padding: 3px 8px; border-radius: 6px; font-weight: 700;">🇹🇭 TH</span>`;
    }

    const buyTrades = (holding.trades || []).filter(t => String(t.side || t.type || '').toLowerCase() === 'buy');

    const tradeRowsHtml = buyTrades.map((t, idx) => {
      const shares = parseFloat(t.quantity ?? t.shares ?? 0);
      const price = parseFloat(t.price ?? 0);
      const total = shares * price;
      const tDate = t.tradeDate || t.date || '';

      return `
        <div class="trade-row-container" id="trade-row-${t.id}" style="background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 10px 14px; margin-bottom: 8px;">
          <div class="trade-view-mode" id="trade-view-${t.id}" style="display: flex; justify-content: space-between; align-items: center;">
            <div>
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                <span style="background: var(--inset); color: var(--txt-soft); font-size: 11px; font-weight: 700; padding: 2px 6px; border-radius: 4px;">#${idx + 1}</span>
                <span style="background: var(--up-soft-3); color: var(--up-5); font-size: 11px; font-weight: 700; padding: 2px 6px; border-radius: 4px;">BUY</span>
                <strong style="font-size: 13.5px;">${shares.toLocaleString('en-US', { maximumFractionDigits: 4 })} หน่วย @ ${currencySign}${price.toFixed(isFund ? 4 : 2)}</strong>
              </div>
              <div style="font-size: 12px; color: var(--txt-muted);">
                วันที่: ${tDate} | มูลค่า: ${currencySign}${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div style="display: flex; gap: 6px;">
              <button class="btn-trigger-inline-edit" data-id="${t.id}" style="padding: 5px 10px; font-size: 12px; border: 1px solid var(--line-2); background: var(--panel); border-radius: 6px; cursor: pointer;">
                ✏️ แก้ไข
              </button>
              <button class="btn-delete-single-trade" data-id="${t.id}" style="padding: 5px 10px; font-size: 12px; border: 1px solid var(--down-line); background: var(--panel); color: var(--down); border-radius: 6px; cursor: pointer;">
                🗑️ ลบ
              </button>
            </div>
          </div>

          <div class="trade-edit-mode" id="trade-edit-${t.id}" style="display: none; background: var(--panel-2); border: 1px dashed var(--line-2); border-radius: 6px; padding: 10px;">
            <div style="font-size: 12px; font-weight: 700; color: var(--txt-mid); margin-bottom: 8px;">
              ✏️ แก้ไขข้อมูลไม้ที่ #${idx + 1}
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
              <div style="flex: 1; min-width: 100px;">
                <label style="display: block; font-size: 11px; color: var(--txt-muted); margin-bottom: 2px;">จำนวนหน่วย</label>
                <input type="number" id="inline-shares-${t.id}" value="${shares}" step="any" style="width: 100%; box-sizing: border-box; padding: 6px 8px; border: 1px solid var(--line-2); border-radius: 4px; font-size: 13px;">
              </div>
              <div style="flex: 1; min-width: 100px;">
                <label style="display: block; font-size: 11px; color: var(--txt-muted); margin-bottom: 2px;">ราคาซื้อต่อหน่วย (${currencySign})</label>
                <input type="number" id="inline-price-${t.id}" value="${price}" step="any" style="width: 100%; box-sizing: border-box; padding: 6px 8px; border: 1px solid var(--line-2); border-radius: 4px; font-size: 13px;">
              </div>
              <div style="flex: 1; min-width: 120px;">
                <label style="display: block; font-size: 11px; color: var(--txt-muted); margin-bottom: 2px;">วันที่ซื้อ</label>
                <input type="date" id="inline-date-${t.id}" value="${tDate || todayStr}" style="width: 100%; box-sizing: border-box; padding: 6px 8px; border: 1px solid var(--line-2); border-radius: 4px; font-size: 13px;">
              </div>
              <div style="display: flex; gap: 6px; margin-top: 16px;">
                <button class="btn-save-inline-edit" data-id="${t.id}" style="background: var(--up-3); color: var(--on-accent); border: none; padding: 7px 12px; border-radius: 6px; font-weight: 600; font-size: 12px; cursor: pointer;">
                  💾 บันทึก
                </button>
                <button class="btn-cancel-inline-edit" data-id="${t.id}" style="background: var(--panel); border: 1px solid var(--line-2); color: var(--txt-soft); padding: 7px 10px; border-radius: 6px; font-size: 12px; cursor: pointer;">
                  ยกเลิก
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const modalHtml = `
      <div id="wealthport-asset-modal" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: var(--overlay); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 9999;">
        <div style="background: var(--panel); border-radius: 16px; width: 680px; max-width: 95vw; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); display: flex; flex-direction: column;">
          
          <div style="padding: 20px 24px; border-bottom: 1px solid var(--line-soft); display: flex; justify-content: space-between; align-items: flex-start;">
            <div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <h2 style="margin: 0; font-size: 20px; font-weight: 700; color: var(--txt-strong);">จัดการรายการ <span style="color: var(--txt-strong);">${holding.symbol}</span></h2>
                ${badgeHtml}
              </div>
              <div style="font-size: 13px; color: var(--txt-muted); margin-top: 4px;">
                ถือครองปัจจุบัน: <strong>${holding.shares.toLocaleString('en-US', { maximumFractionDigits: 4 })} หน่วย</strong> · พอร์ต: <strong>${summary.portName || 'ทั่วไป'}</strong>
              </div>
            </div>
            <button id="btn-close-modal-x" style="background: none; border: none; font-size: 22px; color: var(--txt-faint); cursor: pointer; line-height: 1;">&times;</button>
          </div>

          <div style="padding: 20px 24px; flex: 1;">
            <div style="display: flex; gap: 8px; margin-bottom: 16px;">
              <button class="modal-tab-btn" id="tab-btn-sell" style="flex: 1; padding: 10px 14px; border-radius: 8px; border: none; background: var(--down-3); color: var(--on-accent); font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;">
                🔴 บันทึกการขาย (Sell)
              </button>
              <button class="modal-tab-btn" id="tab-btn-split" style="flex: 1; padding: 10px 14px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel); color: var(--txt-soft); font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;">
                🔀 แตกพาร์ / รวมพาร์
              </button>
              <button class="modal-tab-btn" id="tab-btn-dividend" style="flex: 1; padding: 10px 14px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel); color: var(--txt-soft); font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;">
                🎁 บันทึกปันผล (Dividend)
              </button>
            </div>

            <div id="panel-sell" style="display: block; background: var(--warn-soft-2); border: 1px solid var(--orange-line); border-radius: 10px; padding: 16px; margin-bottom: 20px;">
              <div style="color: var(--orange); font-weight: 600; font-size: 13px; margin-bottom: 12px;">
                บันทึกการขาย (ระบบจะคำนวณกำไร/ขาดทุนรับจริงทันที)
              </div>
              <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                <input type="number" id="sell-shares" value="${holding.shares}" max="${holding.shares}" step="any" placeholder="จำนวนหน่วย" style="flex: 1; min-width: 100px; padding: 9px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13.5px;">
                <input type="number" id="sell-price" value="${currentPrice.toFixed(isFund ? 4 : 2)}" step="any" placeholder="ราคาขายต่อหน่วย" style="flex: 1; min-width: 100px; padding: 9px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13.5px;">
                <input type="date" id="sell-date" value="${todayStr}" style="flex: 1; min-width: 120px; padding: 9px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13.5px;">
                <button id="btn-submit-sell" style="background: var(--orange); color: var(--on-accent); border: none; padding: 10px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; white-space: nowrap;">
                  ยืนยันขาย
                </button>
              </div>
            </div>

            <div id="panel-split" style="display: none; background: var(--up-soft-2); border: 1px solid var(--up-line); border-radius: 10px; padding: 16px; margin-bottom: 20px;">
              <div style="color: var(--up-4); font-weight: 600; font-size: 13px; margin-bottom: 12px;">
                อัตราส่วนแตกพาร์/รวมพาร์ (เช่น แตกพาร์ 10:1 ใส่ หุ้นเดิม 1 หุ้นใหม่ 10)
              </div>
              <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                <span style="font-size: 13px; color: var(--txt-soft);">หุ้นเดิม:</span>
                <input type="number" id="split-old" value="1" step="any" style="width: 70px; padding: 9px 10px; border: 1px solid var(--line-2); border-radius: 6px;">
                <span style="font-size: 13px; color: var(--txt-soft);">กลายเป็นหุ้นใหม่:</span>
                <input type="number" id="split-new" value="2" step="any" style="width: 70px; padding: 9px 10px; border: 1px solid var(--line-2); border-radius: 6px;">
                <button id="btn-submit-split" style="background: var(--up); color: var(--on-accent); border: none; padding: 10px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; white-space: nowrap;">
                  คำนวณพาร์ใหม่
                </button>
              </div>
            </div>

            <div id="panel-dividend" style="display: none; background: var(--purple-soft); border: 1px solid var(--purple-line); border-radius: 10px; padding: 16px; margin-bottom: 20px;">
              <div style="color: var(--purple-2); font-weight: 600; font-size: 13px; margin-bottom: 12px;">
                บันทึกเงินปันผลที่ได้รับ (Net Dividend Received)
              </div>
              <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                <input type="number" id="div-amount" step="any" placeholder="ยอดเงินสุทธิ (${currencySign})" style="flex: 1; min-width: 110px; padding: 9px 12px; border: 1px solid var(--line-2); border-radius: 6px;">
                <input type="date" id="div-date" value="${todayStr}" style="flex: 1; min-width: 120px; padding: 9px 12px; border: 1px solid var(--line-2); border-radius: 6px;">
                <button id="btn-submit-dividend" style="background: var(--purple-2); color: var(--on-accent); border: none; padding: 10px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; white-space: nowrap;">
                  บันทึกปันผล
                </button>
              </div>
            </div>

            <div>
              <h4 style="margin: 0 0 10px 0; font-size: 13.5px; font-weight: 700; color: var(--txt-mid);">
                ประวัติไม้ที่เคยซื้อ (${buyTrades.length} รายการ):
              </h4>
              <div style="max-height: 220px; overflow-y: auto; padding-right: 4px;">
                ${tradeRowsHtml || '<div style="text-align: center; color: var(--txt-faint); padding: 16px;">ไม่พบประวัติไม้ซื้อ</div>'}
              </div>
            </div>

            <div id="panel-add-new-lot" style="display: none; background: var(--up-soft); border: 1px dashed var(--up-3); border-radius: 8px; padding: 12px; margin-top: 14px;">
              <div style="font-size: 13px; font-weight: 700; color: var(--up-6); margin-bottom: 8px;">
                ➕ เพิ่มไม้ซื้อใหม่สำหรับ ${holding.symbol}
              </div>
              <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
                <div style="flex: 1; min-width: 100px;">
                  <label style="display: block; font-size: 11px; color: var(--up-4); margin-bottom: 2px;">จำนวนหน่วย</label>
                  <input type="number" id="new-lot-shares" placeholder="0.00" step="any" style="width: 100%; box-sizing: border-box; padding: 7px 10px; border: 1px solid var(--up-line-2); border-radius: 6px; font-size: 13.5px;">
                </div>
                <div style="flex: 1; min-width: 100px;">
                  <label style="display: block; font-size: 11px; color: var(--up-4); margin-bottom: 2px;">ราคาซื้อต่อหน่วย (${currencySign})</label>
                  <input type="number" id="new-lot-price" value="${currentPrice.toFixed(isFund ? 4 : 2)}" step="any" style="width: 100%; box-sizing: border-box; padding: 7px 10px; border: 1px solid var(--up-line-2); border-radius: 6px; font-size: 13.5px;">
                </div>
                <div style="flex: 1; min-width: 120px;">
                  <label style="display: block; font-size: 11px; color: var(--up-4); margin-bottom: 2px;">วันที่ซื้อ</label>
                  <input type="date" id="new-lot-date" value="${todayStr}" style="width: 100%; box-sizing: border-box; padding: 7px 10px; border: 1px solid var(--up-line-2); border-radius: 6px; font-size: 13.5px;">
                </div>
                <div style="display: flex; gap: 6px; margin-top: 18px;">
                  <button id="btn-submit-new-lot" style="background: var(--up-2); color: var(--on-accent); border: none; padding: 8px 14px; border-radius: 6px; font-weight: 700; font-size: 12.5px; cursor: pointer;">
                    ยืนยันเพิ่มไม้
                  </button>
                  <button id="btn-cancel-new-lot" style="background: var(--panel); border: 1px solid var(--line-2); color: var(--txt-soft); padding: 8px 12px; border-radius: 6px; font-size: 12.5px; cursor: pointer;">
                    ยกเลิก
                  </button>
                </div>
              </div>
            </div>

          </div>

          <div style="padding: 14px 24px; border-top: 1px solid var(--line-soft); display: flex; justify-content: space-between; align-items: center; background: var(--panel-flat); border-bottom-left-radius: 16px; border-bottom-right-radius: 16px;">
            <button id="btn-toggle-add-lot" style="background: var(--up-3); color: var(--on-accent); border: none; padding: 9px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px;">
              + เพิ่มครั้งซื้อ
            </button>
            <button id="btn-close-modal-bottom" style="background: var(--panel); border: 1px solid var(--line-2); color: var(--txt-mid); padding: 9px 18px; border-radius: 6px; font-weight: 600; cursor: pointer;">
              ปิดหน้าต่าง
            </button>
          </div>

        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    const closeModal = () => {
      const m = document.getElementById('wealthport-asset-modal');
      if (m) m.remove();
    };
    document.getElementById('btn-close-modal-x')?.addEventListener('click', closeModal);
    document.getElementById('btn-close-modal-bottom')?.addEventListener('click', closeModal);

    const tabSell = document.getElementById('tab-btn-sell');
    const tabSplit = document.getElementById('tab-btn-split');
    const tabDiv = document.getElementById('tab-btn-dividend');
    const pSell = document.getElementById('panel-sell');
    const pSplit = document.getElementById('panel-split');
    const pDiv = document.getElementById('panel-dividend');

    const resetTabs = () => {
      [tabSell, tabSplit, tabDiv].forEach(b => {
        b.style.background = 'var(--panel)';
        b.style.color = 'var(--txt-soft)';
        b.style.border = '1px solid var(--line)';
      });
      [pSell, pSplit, pDiv].forEach(p => p.style.display = 'none');
    };

    tabSell.onclick = () => {
      resetTabs();
      tabSell.style.background = 'var(--solid-down)';
      tabSell.style.color = 'var(--on-accent)';
      tabSell.style.border = 'none';
      pSell.style.display = 'block';
    };

    tabSplit.onclick = () => {
      resetTabs();
      tabSplit.style.background = 'var(--solid-up)';
      tabSplit.style.color = 'var(--on-accent)';
      tabSplit.style.border = 'none';
      pSplit.style.display = 'block';
    };

    tabDiv.onclick = () => {
      resetTabs();
      tabDiv.style.background = 'var(--solid-purple)';
      tabDiv.style.color = 'var(--on-accent)';
      tabDiv.style.border = 'none';
      pDiv.style.display = 'block';
    };

    const targetPortId = this.selectedPortfolioId === 'ALL' ? (holding.trades[0]?.portfolioId || '') : this.selectedPortfolioId;

    document.getElementById('btn-submit-sell')?.addEventListener('click', () => {
      const sellQty = parseFloat(document.getElementById('sell-shares').value);
      const sellPrice = parseFloat(document.getElementById('sell-price').value);
      const sellDate = document.getElementById('sell-date').value;

      if (!sellQty || sellQty <= 0 || sellQty > holding.shares) {
        alert('กรุณาระบุจำนวนหน่วยขายที่ถูกต้อง (ไม่เกินจำนวนที่ถือครอง)');
        return;
      }
      if (!sellPrice || sellPrice <= 0) {
        alert('กรุณาระบุราคาขายที่ถูกต้อง');
        return;
      }

      data.trades = data.trades || [];
      data.trades.push({
        id: 'trade-' + Date.now(),
        portfolioId: targetPortId,
        symbol: holding.symbol,
        side: 'sell',
        type: 'sell',
        assetType: holding.assetType,
        quantity: sellQty,
        shares: sellQty,
        price: sellPrice,
        tradeDate: sellDate,
        date: sellDate,
        fee: 0,
        createdAt: new Date().toISOString()
      });

      savePortfolioDataHelper(data);
      const leftAfterSell = holding.shares - sellQty;
      if (leftAfterSell <= 0.001) {
        alert(`ปิดสถานะ ${holding.symbol} ครบทุกหน่วยแล้ว\nดูรายละเอียดย้อนหลัง (ไม้ซื้อ + ปันผล + กำไรจริง) ได้ที่แท็บผลตอบแทน`);
      } else {
        alert(`บันทึกการขาย ${holding.symbol} สำเร็จ เหลือถือครอง ${leftAfterSell.toLocaleString()} หน่วย`);
      }
      this.render();
      if (leftAfterSell > 0.001) this.openAssetModal(holding.symbol, { reopen: true });
    });

    document.getElementById('btn-submit-split')?.addEventListener('click', () => {
      const oldRatio = parseFloat(document.getElementById('split-old').value);
      const newRatio = parseFloat(document.getElementById('split-new').value);

      if (!oldRatio || !newRatio || oldRatio <= 0 || newRatio <= 0) {
        alert('กรุณาระบุอัตราส่วนแตกพาร์ที่ถูกต้อง');
        return;
      }

      const multiplier = newRatio / oldRatio;
      (holding.trades || []).forEach(t => {
        if (String(t.side || t.type || '').toLowerCase() === 'buy') {
          t.quantity = (t.quantity || t.shares || 0) * multiplier;
          t.shares = t.quantity;
          t.price = (t.price || 0) / multiplier;
        }
      });

      savePortfolioDataHelper(data);
      alert(`คำนวณแตกพาร์อัตราส่วน ${oldRatio}:${newRatio} เรียบร้อยแล้ว`);
      this.render();
this.openAssetModal(holding.symbol, { reopen: true });
    });

    document.getElementById('btn-submit-dividend')?.addEventListener('click', () => {
      const divAmount = parseFloat(document.getElementById('div-amount').value);
      const divDate = document.getElementById('div-date').value;

      if (!divAmount || divAmount <= 0) {
        alert('กรุณาระบุจำนวนเงินปันผลที่ถูกต้อง');
        return;
      }

      data.trades = data.trades || [];
      data.trades.push({
        id: 'trade-' + Date.now(),
        portfolioId: targetPortId,
        symbol: holding.symbol,
        side: 'dividend',
        type: 'dividend',
        quantity: 1,
        shares: 1,
        price: divAmount,
        netAmount: divAmount,
        tradeDate: divDate,
        date: divDate,
        createdAt: new Date().toISOString()
      });

      savePortfolioDataHelper(data);
      alert(`บันทึกเงินปันผล ${holding.symbol} สำเร็จ`);
      this.render();
this.openAssetModal(holding.symbol, { reopen: true });
    });

    document.querySelectorAll('.btn-trigger-inline-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const tradeId = btn.dataset.id;
        const viewEl = document.getElementById(`trade-view-${tradeId}`);
        const editEl = document.getElementById(`trade-edit-${tradeId}`);
        if (viewEl && editEl) {
          viewEl.style.display = 'none';
          editEl.style.display = 'block';
        }
      });
    });

    document.querySelectorAll('.btn-cancel-inline-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const tradeId = btn.dataset.id;
        const viewEl = document.getElementById(`trade-view-${tradeId}`);
        const editEl = document.getElementById(`trade-edit-${tradeId}`);
        if (viewEl && editEl) {
          viewEl.style.display = 'flex';
          editEl.style.display = 'none';
        }
      });
    });

    document.querySelectorAll('.btn-save-inline-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const tradeId = btn.dataset.id;
        const targetTrade = (data.trades || []).find(t => t.id === tradeId);
        if (!targetTrade) return;

        const newShares = parseFloat(document.getElementById(`inline-shares-${tradeId}`).value);
        const newPrice = parseFloat(document.getElementById(`inline-price-${tradeId}`).value);
        const newDate = document.getElementById(`inline-date-${tradeId}`).value;

        if (!newShares || newShares <= 0 || !newPrice || newPrice <= 0) {
          alert('กรุณาระบุข้อมูลจำนวนและราคาที่ถูกต้อง');
          return;
        }

        targetTrade.quantity = newShares;
        targetTrade.shares = newShares;
        targetTrade.price = newPrice;
        targetTrade.tradeDate = newDate;
        targetTrade.date = newDate;

        savePortfolioDataHelper(data);
        alert('บันทึกการแก้ไขไม้เรียบร้อย');
        this.render();
this.openAssetModal(holding.symbol, { reopen: true });
      });
    });

    const pAddLot = document.getElementById('panel-add-new-lot');
    document.getElementById('btn-toggle-add-lot')?.addEventListener('click', () => {
      if (pAddLot) {
        pAddLot.style.display = pAddLot.style.display === 'none' ? 'block' : 'none';
        if (pAddLot.style.display === 'block') {
          document.getElementById('new-lot-shares')?.focus();
        }
      }
    });

    document.getElementById('btn-cancel-new-lot')?.addEventListener('click', () => {
      if (pAddLot) pAddLot.style.display = 'none';
    });

    document.getElementById('btn-submit-new-lot')?.addEventListener('click', () => {
      const buyQty = parseFloat(document.getElementById('new-lot-shares').value);
      const buyPrice = parseFloat(document.getElementById('new-lot-price').value);
      const buyDate = document.getElementById('new-lot-date').value;

      if (!buyQty || buyQty <= 0 || !buyPrice || buyPrice <= 0) {
        alert('กรุณาระบุจำนวนและราคาที่ถูกต้อง');
        return;
      }

      data.trades = data.trades || [];
      data.trades.push({
        id: 'trade-' + Date.now(),
        portfolioId: targetPortId,
        symbol: holding.symbol,
        side: 'buy',
        type: 'buy',
        assetType: holding.assetType,
        quantity: buyQty,
        shares: buyQty,
        price: buyPrice,
        tradeDate: buyDate,
        date: buyDate,
        fee: 0,
        createdAt: new Date().toISOString()
      });

      savePortfolioDataHelper(data);
      alert(`เพิ่มไม้ซื้อใหม่ ${holding.symbol} สำเร็จ`);
      this.render();
this.openAssetModal(holding.symbol, { reopen: true });
    });

    document.querySelectorAll('.btn-delete-single-trade').forEach(btn => {
      btn.addEventListener('click', () => {
        const tradeId = btn.dataset.id;
        if (confirm('ยืนยันการลบประวัติการซื้อไม้นี้?')) {
          data.trades = (data.trades || []).filter(t => t.id !== tradeId);
          savePortfolioDataHelper(data);
          this.render();
this.openAssetModal(holding.symbol, { reopen: true });
        }
      });
    });
  },
  refreshPortfolioModalList() {
    const data = getPortfolioDataHelper();
    const sortedList = this.getSortedPortfolios(data);
    const container = document.getElementById('portfolio-modal-list-container');
    if (!container) return;

    const html = sortedList.map((p, idx) => {
      const pId = p.id || p.portfolioId || ('port-' + idx);
      const pName = p.name || p.portfolioName || ('พอร์ต ' + (idx + 1));
      const target = parseFloat(p.targetAmount || 0);

      return `
        <div style="display: flex; justify-content: space-between; align-items: center; background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 12px 14px; margin-bottom: 8px;">
          <div>
            <div style="font-weight: 700; font-size: 14px; color: var(--txt-strong);">💼 ${pName}</div>
            <div style="font-size: 12px; color: var(--txt-muted); margin-top: 2px;">
              เป้าหมายพอร์ต: <strong style="color: var(--up-2);">฿${target.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
            </div>
          </div>
          <div style="display: flex; gap: 6px;">
            <button type="button" onclick="window.WealthPortSettings.selectPortToEdit('${pId}', '${pName}', ${target})" style="padding: 6px 12px; font-size: 12px; border: 1px solid var(--line-2); background: var(--panel); border-radius: 6px; cursor: pointer;">✏️ แก้ไข</button>
            <button type="button" onclick="window.WealthPortSettings.deletePort('${pId}', '${pName}')" style="padding: 6px 12px; font-size: 12px; border: 1px solid var(--down-line); background: var(--panel); color: var(--down); border-radius: 6px; cursor: pointer;">🗑️ ลบ</button>
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = html || '<div style="text-align: center; color: var(--txt-faint); padding: 16px;">ยังไม่มีรายชื่อพอร์ต</div>';
    const countLabel = document.getElementById('label-total-ports-count');
    if (countLabel) countLabel.textContent = `รายชื่อพอร์ตทั้งหมด (${data.portfolios.length} บัญชี):`;
  },

  openPortfolioSettingsModal() {
    const data = getPortfolioDataHelper();
    data.portfolios = data.portfolios || [];
    let existingModal = document.getElementById('wealthport-port-modal');
    if (existingModal) existingModal.remove();

    const currPort = data.portfolios.find(p => (p.id || p.portfolioId) === this.selectedPortfolioId) || data.portfolios[0] || { id: 'default', name: 'หลัก', targetAmount: 0 };
    const currPortId = currPort.id || currPort.portfolioId || '';
    const sortedList = this.getSortedPortfolios(data);

    const portRowsHtml = sortedList.map((p, idx) => {
      const pId = p.id || p.portfolioId || ('port-' + idx);
      const pName = p.name || p.portfolioName || ('พอร์ต ' + (idx + 1));
      const target = parseFloat(p.targetAmount || p.cashBalance || 0);

      return `
        <div style="display: flex; justify-content: space-between; align-items: center; background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 12px 14px; margin-bottom: 8px;">
          <div>
            <div style="font-weight: 700; font-size: 14px; color: var(--txt-strong);">💼 ${pName}</div>
            <div style="font-size: 12px; color: var(--txt-muted); margin-top: 2px;">
              เป้าหมายพอร์ต: <strong style="color: var(--up-2);">฿${target.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
            </div>
          </div>
          <div style="display: flex; gap: 6px;">
            <button type="button" onclick="window.WealthPortSettings.selectPortToEdit('${pId}', '${pName}', ${target})" style="padding: 6px 12px; font-size: 12px; border: 1px solid var(--line-2); background: var(--panel); border-radius: 6px; cursor: pointer;">✏️ แก้ไข</button>
            <button type="button" onclick="window.WealthPortSettings.deletePort('${pId}', '${pName}')" style="padding: 6px 12px; font-size: 12px; border: 1px solid var(--down-line); background: var(--panel); color: var(--down); border-radius: 6px; cursor: pointer;">🗑 ลบ</button>
          </div>
        </div>
      `;
    }).join('');

    const modalHtml = `
      <div id="wealthport-port-modal" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: var(--overlay); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 999999;">
        <div style="background: var(--panel); border-radius: 16px; width: 620px; max-width: 95vw; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); display: flex; flex-direction: column;">
          <div style="padding: 20px 24px; border-bottom: 1px solid var(--line-soft); display: flex; justify-content: space-between; align-items: center;">
            <h2 style="margin: 0; font-size: 18px; font-weight: 700; color: var(--txt-strong);">💼 จัดการพอร์ตและเป้าหมาย (Portfolio Settings)</h2>
            <button type="button" onclick="window.WealthPortSettings.closeModal()" style="background: none; border: none; font-size: 24px; color: var(--txt-faint); cursor: pointer;">&times;</button>
          </div>
          <div style="padding: 20px 24px; flex: 1;">
            <input type="hidden" id="edit-port-id-hidden" value="${currPortId}">
            <div style="background: var(--panel-2); border: 1px solid var(--line); border-radius: 10px; padding: 16px; margin-bottom: 20px;">
              <div id="label-editing-port-title" style="font-size: 13px; font-weight: 700; color: var(--txt); margin-bottom: 10px;">
                🎯 แก้ไขเป้าหมายและชื่อพอร์ต (${currPort.name || 'พอร์ต'})
              </div>
              <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                <div style="flex: 1; min-width: 140px;">
                  <label style="display: block; font-size: 11px; color: var(--txt-muted); margin-bottom: 2px;">ชื่อพอร์ต</label>
                  <input type="text" id="edit-port-name" value="${currPort.name || ''}" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px;">
                </div>
                <div style="flex: 1; min-width: 140px;">
                  <label style="display: block; font-size: 11px; color: var(--txt-muted); margin-bottom: 2px;">เป้าหมายเงินลงทุน (บาท)</label>
                  <input type="number" id="edit-port-target" value="${parseFloat(currPort.targetAmount || 0)}" step="any" placeholder="เช่น 1000000" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px;">
                </div>
                <div style="margin-top: 18px;">
                  <button type="button" onclick="window.WealthPortSettings.saveCurrentPort()" style="background: var(--accent); color: var(--on-accent); border: none; padding: 8px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 13px;">บันทึกข้อมูลพอร์ต</button>
                </div>
              </div>
            </div>
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <h4 id="label-total-ports-count" style="margin: 0; font-size: 13.5px; font-weight: 700; color: var(--txt-mid);">
                  รายชื่อพอร์ตทั้งหมด (${data.portfolios.length} บัญชี):
                </h4>
                <button type="button" onclick="window.WealthPortSettings.toggleAddPanel()" style="background: var(--up-soft); color: var(--up-2); border: 1px solid var(--up-line-2); padding: 5px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; cursor: pointer;">+ สร้างพอร์ตใหม่</button>
              </div>
              <div id="panel-add-port" style="display: none; background: var(--up-soft); border: 1px dashed var(--up-3); border-radius: 8px; padding: 12px; margin-bottom: 12px;">
                <div style="font-size: 12px; font-weight: 700; color: var(--up-6); margin-bottom: 8px;">➕ เพิ่มพอร์ตการลงทุนใหม่</div>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                  <input type="text" id="new-port-name" placeholder="ชื่อพอร์ต เช่น พอร์ตเกษียณ" style="flex: 1; min-width: 140px; padding: 7px 10px; border: 1px solid var(--up-line-2); border-radius: 6px; font-size: 13px;">
                  <input type="number" id="new-port-target" placeholder="เป้าหมายเงินลงทุน (บาท)" step="any" style="flex: 1; min-width: 140px; padding: 7px 10px; border: 1px solid var(--up-line-2); border-radius: 6px; font-size: 13px;">
                  <button type="button" onclick="window.WealthPortSettings.submitNewPort()" style="background: var(--up-2); color: var(--on-accent); border: none; padding: 7px 14px; border-radius: 6px; font-size: 12px; font-weight: 700; cursor: pointer;">สร้างพอร์ต</button>
                </div>
              </div>
              <div id="portfolio-modal-list-container" style="max-height: 240px; overflow-y: auto;">
                ${portRowsHtml || '<div style="text-align: center; color: var(--txt-faint); padding: 16px;">ยังไม่มีรายชื่อพอร์ต</div>'}
              </div>
            </div>
          </div>
          <div style="padding: 14px 24px; border-top: 1px solid var(--line-soft); display: flex; justify-content: flex-end; background: var(--panel-flat); border-bottom-left-radius: 16px; border-bottom-right-radius: 16px;">
            <button type="button" onclick="window.WealthPortSettings.closeModal()" style="background: var(--panel); border: 1px solid var(--line-2); color: var(--txt-mid); padding: 8px 18px; border-radius: 6px; font-weight: 600; cursor: pointer;">ปิดหน้าต่าง</button>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
  },

  setSummaryPeriod(value) {
    this.summaryPeriod = ['today', 'yesterday', 'all'].includes(value) ? value : 'all';
    this.render();
  },

  toggleHideValues() {
    this.hideValues = !this.hideValues;
    this.render();
  },

  summaryDeltas(summary) {
    const fx = summary.liveFxRate || 33.49;
    return {
      today: { amt: summary.dayChangeUSD, pct: summary.dayChangePct, known: summary.dayChangeKnown },
      yesterday: { amt: summary.prevDayChangeUSD, pct: summary.prevDayChangePct, known: summary.prevDayChangeKnown },
      all: {
        amt: ((summary.unrealizedPL || 0) + (summary.realizedPL || 0) + (summary.dividends || 0)) / fx,
        pct: summary.totalCost > 0 ? (((summary.unrealizedPL || 0) + (summary.realizedPL || 0) + (summary.dividends || 0)) / summary.totalCost) * 100 : null,
        known: summary.activeCount
      }
    };
  },

  deltaParts(d, fx, preferBaht) {
    if (!d.known || d.amt == null || d.pct == null) return null;
    const up = d.amt >= 0;
    const sign = up ? '+' : '-';
    const digits = Math.abs(d.amt).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return {
      up,
      usd: `${sign}$${digits}`,
      baht: `${sign}฿${(Math.abs(d.amt) * fx).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      pct: `(${up ? '+' : ''}${d.pct.toFixed(2)}%)`
    };
  },

  // การ์ดสรุปย่อหน้าภาพรวม: ยอดใหญ่ฝั่งซ้าย + ตัวชี้วัด 4 ช่องฝั่งขวา บนพื้น gradient พร้อมเส้นกราฟประกอบ
  renderSummaryCardHtml(summary, formatUSD, formatBaht, title) {
    const fx = summary.liveFxRate || 33.49;
    const hide = this.hideValues;
    const mask = (text) => (hide ? '•••,••' : text);

    const preferBaht = !summary.isForeignPort;
    const deltas = this.summaryDeltas(summary);
    const picked = deltas[this.summaryPeriod] || deltas.all;
    const lastUpdated = summary.lastQuoteMs
      ? new Date(summary.lastQuoteMs).toISOString().slice(0, 19).replace('T', ' ') + ' GMT'
      : 'ยังไม่มีการอัปเดตราคา';

    const periodControl = `
      <select id="summary-period" onchange="PortfolioModule.setSummaryPeriod(this.value)"
        style="background: var(--inset); color: var(--txt-soft); border: 1px solid var(--line-2); border-radius: 5px; font-size: 11.5px; font-weight: 700; padding: 1px 5px; cursor: pointer; text-transform: none;">
        <option value="today" ${this.summaryPeriod === 'today' ? 'selected' : ''}>วันนี้</option>
        <option value="yesterday" ${this.summaryPeriod === 'yesterday' ? 'selected' : ''}>เมื่อวานนี้</option>
        <option value="all" ${this.summaryPeriod === 'all' ? 'selected' : ''}>ทั้งหมด</option>
      </select>`;

    const chip = (icon, label, valueHtml, subHtml, tint) => `
      <div style="display: flex; gap: 11px; align-items: flex-start; min-width: 0;">
        <span class="pf-icon-chip" style="background: ${tint || 'rgba(96, 165, 250, 0.14)'}; border-color: ${tint ? tint.replace(/[\d.]+\)$/, '0.35)') : 'rgba(96, 165, 250, 0.30)'};">${icon}</span>
        <div style="min-width: 0;">
          <div style="font-size: 12.5px; font-weight: 700; color: var(--txt-muted); display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">${label}</div>
          <div style="font-size: 24px; font-weight: 800; letter-spacing: -0.5px; margin-top: 4px; line-height: 1.15; white-space: nowrap;">${valueHtml}</div>
          ${subHtml || ''}
        </div>
      </div>`;

    const pctLineHtml = (color, text) => `<div style="font-size: 13px; font-weight: 700; color: ${color}; margin-top: 2px; line-height: 1.2; white-space: nowrap;">${text}</div>`;

    const deltaChip = (icon, label, d, controlHtml, tint) => {
      const p = this.deltaParts(d, fx, preferBaht);
      const color = p ? (p.up ? 'var(--up)' : 'var(--down)') : 'var(--txt-faint)';
      const main = !p ? '—' : mask(preferBaht ? p.baht : p.usd);
      const pctHtml = !p ? '' : pctLineHtml(color, mask(`${p.up ? '▲' : '▼'} ${p.pct.replace(/[()]/g, '')}`));
      const alt = (p && preferBaht) ? pctLineHtml('var(--txt-muted)', mask(`≈ ${p.usd}`)) : '';
      return chip(icon, `${label}${controlHtml || ''}`, `<span style="color: ${color};">${main}</span>`, pctHtml + alt, tint);
    };

    const plUp = summary.unrealizedPL >= 0;
    const plPct = summary.totalCost > 0 ? (summary.unrealizedPL / summary.totalCost * 100) : null;
    const plChip = chip('💰', 'กำไร/ขาดทุนรวม',
      `<span style="color: ${plUp ? 'var(--up)' : 'var(--down)'};">${mask(`${plUp ? '+' : ''}${formatBaht(summary.unrealizedPL)}`)}</span>`,
      pctLineHtml(plUp ? 'var(--up)' : 'var(--down)', mask(plPct == null ? '—' : `${plUp ? '▲' : '▼'} ${plUp ? '+' : ''}${plPct.toFixed(2)}%`)) +
      pctLineHtml('var(--txt-muted)', mask(`≈ ${plUp ? '+' : '-'}$${Math.abs(summary.unrealizedPL / fx).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)),
      'rgba(251, 191, 36, 0.14)');

    return `
      <div class="pf-card" style="position: relative; overflow: hidden; padding: 22px 24px; height: 100%; display: flex; align-items: flex-start; gap: 24px; flex-wrap: wrap;">
        <svg aria-hidden="true" viewBox="0 0 320 160" preserveAspectRatio="none" style="position: absolute; right: 0; bottom: 0; width: 40%; height: 82%; opacity: 0.22; pointer-events: none;">
          <defs>
            <linearGradient id="pf-banner-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.9"></stop>
              <stop offset="100%" stop-color="#6366f1" stop-opacity="0.15"></stop>
            </linearGradient>
          </defs>
          <path d="M0 150 L45 126 L92 134 L138 92 L184 104 L228 58 L272 70 L320 12 L320 160 L0 160 Z" fill="url(#pf-banner-fill)"></path>
          <path d="M0 150 L45 126 L92 134 L138 92 L184 104 L228 58 L272 70 L320 12" fill="none" stroke="#7dd3fc" stroke-width="2" vector-effect="non-scaling-stroke"></path>
        </svg>

        <div style="flex: 1 1 260px; min-width: 220px; position: relative;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
            <div style="font-size: 13px; font-weight: 700; color: var(--txt-muted); text-transform: uppercase; letter-spacing: 0.6px;">${title || 'พอร์ตการลงทุนทั้งหมด'}</div>
            <button type="button" id="btn-toggle-hide-values" onclick="PortfolioModule.toggleHideValues()" title="${hide ? 'แสดงยอด' : 'ซ่อนยอด'}"
              style="background: rgba(9, 13, 38, 0.5); border: 1px solid var(--line-2); color: var(--txt-soft); width: 28px; height: 26px; border-radius: 8px; font-size: 13px; cursor: pointer;">${hide ? '🙈' : '👁'}</button>
          </div>
          <div class="pf-num-grad" style="margin-top: 10px; font-size: 42px; font-weight: 900; letter-spacing: -1.2px; line-height: 1.05;">
            ${hide ? (preferBaht ? '฿ •••,•••.••' : '$ •••,•••.••') : (preferBaht ? formatBaht(summary.marketValue) : formatUSD(summary.marketValue / fx))}
          </div>
          <div style="font-size: 14px; font-weight: 700; color: var(--txt-muted); margin-top: 6px;">${preferBaht ? `≈ ${mask(formatUSD(summary.marketValue / fx))}` : `≈ ${mask(formatBaht(summary.marketValue).slice(1))} บาท`}</div>
          <div style="margin-top: 12px; font-size: 12px; color: var(--txt-faint);">Last Updated: ${lastUpdated}</div>
        </div>

        <div style="flex: 2 1 420px; display: grid; grid-template-columns: repeat(auto-fit, minmax(168px, 1fr)); gap: 16px 22px; position: relative; border-left: 1px solid var(--line-2); padding-left: 24px; box-sizing: border-box;">
          ${deltaChip('📈', 'วันนี้', deltas.today, null, 'rgba(96, 165, 250, 0.14)')}
          ${deltaChip('📅', 'เมื่อวานนี้', deltas.yesterday, null, 'rgba(129, 140, 248, 0.16)')}
          ${deltaChip('💹', 'กำไรสะสม', picked, periodControl, 'rgba(52, 211, 153, 0.14)')}
          ${plChip}
        </div>
      </div>
    `;
  },

  renderOverviewDashboard(container) {
    const data = getPortfolioDataHelper();
    const overallSummary = this.calculatePortfolioDetail(data, 'ALL');
    const formatBaht = (num) => { const v = Number(num || 0); return (v < 0 ? '-฿' : '฿') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    const formatUSD = (num) => '$' + Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const isProfit = overallSummary.unrealizedPL >= 0;
    const sortedPortfolios = this.getSortedPortfolios(data);

    const { isMember } = getPortfolioUserContext();
    const targetAmount = overallSummary.targetAmount > 0 
  ? overallSummary.targetAmount 
  : (isMember ? 0 : 5063000);
    const netTotal = overallSummary.totalNetWorth;
    const progressPct = targetAmount > 0 ? Math.min(100, (netTotal / targetAmount) * 100) : 0;
    const remainingToTarget = Math.max(0, targetAmount - netTotal);

    let stageBadge = '🌱 ต้นอ่อนผลิใบ · ระยะ 2';
    if (progressPct >= 100) stageBadge = '🌳 ไม้ใหญ่ผลิดอก · สำเร็จเป้าหมาย';
    else if (progressPct >= 75) stageBadge = '🌿 แตกกิ่งก้าน · ระยะ 4';
    else if (progressPct >= 50) stageBadge = '🪴 เติบโตสมบูรณ์ · ระยะ 3';
    else if (progressPct < 25) stageBadge = '🌰 เมล็ดพันธุ์ · ระยะ 1';

    const mask = (text) => (this.hideValues ? '•••,••' : text);

    // แถบเป้าหมายแบบกะทัดรัด (อยู่ในการ์ดภาพรวมสำคัญ)
    const targetRowHtml = `
      <div style="border-top: 1px dashed var(--line-2); padding-top: 13px; display: flex; flex-direction: column; gap: 8px;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span class="pf-icon-chip" style="background: rgba(168, 85, 247, 0.16); border-color: rgba(168, 85, 247, 0.38);">🏆</span>
          <div style="flex: 1; min-width: 0;">
            <div style="font-size: 12.5px; color: var(--txt-muted); font-weight: 700;">เป้าหมายรวมพอร์ต</div>
            <div style="font-size: 20px; font-weight: 900; margin-top: 2px; line-height: 1.2; letter-spacing: -0.5px;"><span class="pf-num-grad">${mask(formatBaht(targetAmount))}</span></div>
          </div>
          <strong style="font-size: 17px; font-weight: 900; color: var(--accent-bright); white-space: nowrap;">${progressPct.toFixed(1)}%</strong>
        </div>
        <div style="height: 8px; background: rgba(9, 13, 38, 0.6); border-radius: 5px; overflow: hidden; border: 1px solid rgba(129, 140, 248, 0.18);">
          <div style="width: ${progressPct}%; height: 100%; background: linear-gradient(90deg, #38bdf8, #34d399); border-radius: 5px; box-shadow: 0 0 10px rgba(56, 189, 248, 0.6);"></div>
        </div>
        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
          <span style="background: rgba(168, 85, 247, 0.16); color: #d8b4fe; font-size: 12px; font-weight: 700; padding: 4px 11px; border-radius: 20px; border: 1px solid rgba(168, 85, 247, 0.38); white-space: nowrap;">${stageBadge}</span>
          ${remainingToTarget > 0
            ? `<span style="font-size: 12.5px; color: var(--txt-muted);">ขาดอีก <strong style="color: var(--txt-soft); font-weight: 700;">${mask(formatBaht(remainingToTarget))}</strong></span>`
            : `<span style="font-size: 12.5px; color: var(--up); font-weight: 700;">สำเร็จเป้าหมายแล้ว 🎉</span>`}
        </div>
      </div>`;

    const summaryCardHtml = this.renderSummaryCardHtml(overallSummary, formatUSD, formatBaht);

    const alloc = overallSummary.allocation;
    const allocTotal = alloc.valTH + alloc.valFund + alloc.valUS;
    const aTH = allocTotal > 0 ? (alloc.valTH / allocTotal) * 100 : 0;
    const aFund = allocTotal > 0 ? (alloc.valFund / allocTotal) * 100 : 0;
    const allocLegendRow = (color, label, pct, val) => `
      <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
        <span style="width: 10px; height: 10px; background: ${color}; display: inline-block; border-radius: 50%; flex-shrink: 0; box-shadow: 0 0 8px ${color};"></span>
        <div style="min-width: 0; flex: 1 1 auto;">
          <div style="font-size: 12.5px; font-weight: 700; color: var(--txt-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${label}</div>
          <div style="font-size: 11.5px; font-weight: 600; color: var(--txt-muted); margin-top: 1px;">${mask(formatBaht(val))}</div>
        </div>
        <strong style="font-size: 15px; font-weight: 900; color: var(--txt-strong); white-space: nowrap; letter-spacing: -0.3px;">${pct.toFixed(1)}%</strong>
      </div>`;

    const allocCardHtml = `
      <div class="pf-card" style="padding: 18px 20px; height: 100%; display: flex; flex-direction: column;">
        <div style="font-size: 14.5px; font-weight: 800; color: var(--txt-strong); margin-bottom: 14px;">🥧 สัดส่วนสินทรัพย์</div>
        <div style="display: flex; justify-content: center; margin-bottom: 16px;">
          <div style="position: relative; width: 118px; height: 118px; border-radius: 50%; flex-shrink: 0; background: ${allocTotal > 0 ? `conic-gradient(from 210deg, #3b82f6 0% ${aTH.toFixed(2)}%, #22d3ee ${aTH.toFixed(2)}% ${(aTH + aFund).toFixed(2)}%, #a855f7 ${(aTH + aFund).toFixed(2)}% 100%)` : 'var(--line)'}; box-shadow: 0 0 24px rgba(59, 130, 246, 0.35);">
            <div style="position: absolute; inset: 20px; border-radius: 50%; background: #0d1437; border: 1px solid rgba(129, 140, 248, 0.25); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;">
              <div class="pf-num-grad" style="font-size: 15px; font-weight: 900; letter-spacing: -0.3px; line-height: 1.1;">${mask(allocTotal > 0 ? `฿${(allocTotal / 1e6).toFixed(2)}M` : '—')}</div>
              <div style="font-size: 9.5px; font-weight: 700; color: var(--txt-muted); text-align: center;">รวมทั้งหมด</div>
            </div>
          </div>
        </div>
        <div style="display: flex; flex-direction: column; gap: 12px; min-width: 0;">
          ${allocLegendRow('#3b82f6', '🇹🇭 หุ้นไทย & REITs', aTH, alloc.valTH)}
          ${allocLegendRow('#22d3ee', '🌱 กองทุนรวม (Fund)', aFund, alloc.valFund)}
          ${allocLegendRow('#a855f7', '🇺🇸 หุ้นสหรัฐฯ (US)', allocTotal > 0 ? (alloc.valUS / allocTotal) * 100 : 0, alloc.valUS)}
        </div>
      </div>`;

    const summaryRow = (icon, label, valueHtml, subHtml, tint) => `
      <div style="display: flex; align-items: center; gap: 13px;">
        <span class="pf-icon-chip" style="background: ${tint || 'rgba(96, 165, 250, 0.14)'};">${icon}</span>
        <div style="min-width: 0;">
          <div style="font-size: 12.5px; color: var(--txt-muted); font-weight: 700;">${label}</div>
          <div style="font-size: 21px; font-weight: 900; margin-top: 2px; line-height: 1.2; letter-spacing: -0.5px;">${valueHtml}</div>
          ${subHtml ? `<div style="font-size: 12px; color: var(--txt-muted); margin-top: 2px;">${subHtml}</div>` : ''}
        </div>
      </div>`;

    const keyStatsCardHtml = `
      <div class="pf-card" style="padding: 18px 20px; height: 100%; display: flex; flex-direction: column; gap: 15px;">
        <div style="font-size: 14.5px; font-weight: 800; color: var(--txt-strong);">🧭 ภาพรวมสำคัญ</div>
        ${summaryRow('💡', 'ผลตอบแทนรวม', `<span style="color: ${isProfit ? 'var(--up)' : 'var(--down)'};">${isProfit ? '+' : ''}${overallSummary.returnPct.toFixed(2)}%</span>`, 'เทียบต้นทุนสุทธิ', 'rgba(52, 211, 153, 0.14)')}
        ${summaryRow('🛡️', 'เงินปันผลสะสม', `<span style="color: var(--up);">+${mask(formatBaht(overallSummary.dividends))}</span>`, 'สร้างกระแสเงินสดต่อเนื่อง', 'rgba(251, 191, 36, 0.14)')}
        ${targetRowHtml}
      </div>`;

    const portCardsHtml = sortedPortfolios.map(p => {
      const pId = p.id || p.portfolioId;
      const pSummary = this.calculatePortfolioDetail(data, pId);
      const pProfit = pSummary.unrealizedPL >= 0;
      const pFx = pSummary.liveFxRate || 33.49;
      const preferBaht = !pSummary.isForeignPort;
      const pDeltas = this.summaryDeltas(pSummary);
      const flag = pSummary.isForeignPort ? '🇺🇸' : '🇹🇭';

      const deltaLine = (label, d) => {
        const parts = this.deltaParts(d, pFx, preferBaht);
        if (!parts) {
          return `<div style="display: flex; justify-content: space-between; align-items: baseline; font-size: 12px;"><span style="color: var(--txt-muted);">${label}</span><span style="color: var(--txt-faint); font-weight: 700;">—</span></div>`;
        }
        const color = parts.up ? 'var(--up)' : 'var(--down)';
        const main = mask(preferBaht ? parts.baht : parts.usd);
        const pct = mask(parts.pct.replace(/[()]/g, ''));
        return `<div style="display: flex; justify-content: space-between; align-items: baseline; font-size: 12px; padding: 3px 0;">
          <span style="color: var(--txt-muted); font-weight: 600;">${label}</span>
          <span style="color: ${color}; font-weight: 800; white-space: nowrap;">${main} <span style="font-weight: 600; opacity: 0.85;">(${pct})</span></span>
        </div>`;
      };

      return `
        <div class="pf-card" style="padding: 16px 18px; display: flex; flex-direction: column; gap: 11px;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;">
            <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
              <span class="pf-icon-chip" style="width: 34px; height: 34px; font-size: 15px;">${flag}</span>
              <div style="min-width: 0;">
                <div style="font-size: 14.5px; font-weight: 800; color: var(--txt-strong); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${p.name || 'พอร์ต'}</div>
                <span style="font-size: 11.5px; color: var(--txt-muted);">${pSummary.activeCount} สินทรัพย์</span>
              </div>
            </div>
            <span style="flex-shrink: 0; background: ${pProfit ? 'rgba(52, 211, 153, 0.14)' : 'rgba(251, 113, 133, 0.14)'}; color: ${pProfit ? 'var(--up)' : 'var(--down)'}; font-weight: 800; font-size: 12px; padding: 4px 10px; border-radius: 20px; border: 1px solid ${pProfit ? 'rgba(52, 211, 153, 0.40)' : 'rgba(251, 113, 133, 0.40)'};">
              ${pProfit ? '+' : ''}${pSummary.returnPct.toFixed(2)}%
            </span>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 10px;">
            <div style="min-width: 0;">
              <div style="font-size: 10.5px; font-weight: 700; color: var(--txt-muted); text-transform: uppercase; letter-spacing: 0.4px;">มูลค่าตลาดปัจจุบัน</div>
              <div class="pf-num-grad" style="font-size: 21px; font-weight: 900; letter-spacing: -0.6px; line-height: 1.15; white-space: nowrap;">${mask(preferBaht ? formatBaht(pSummary.marketValue) : formatUSD(pSummary.marketValue / pFx))}</div>
              <div style="font-size: 11.5px; font-weight: 600; color: var(--txt-muted); margin-top: 2px;">${preferBaht ? `≈ ${mask(formatUSD(pSummary.marketValue / pFx))}` : `≈ ${mask(formatBaht(pSummary.marketValue).slice(1))} บาท`}</div>
            </div>
            <span class="pf-spark" data-pid="${pId}" style="flex-shrink: 0; align-self: center;"></span>
          </div>

          <div style="border-top: 1px dashed var(--line-2); padding-top: 7px; display: flex; flex-direction: column; gap: 2px;">
            ${deltaLine('วันนี้', pDeltas.today)}
            ${deltaLine('เมื่อวานนี้', pDeltas.yesterday)}
            ${deltaLine('กำไรสะสม', pDeltas.all)}
          </div>

          <div>
            <button class="btn-jump-to-port pf-btn-ghost" data-id="${pId}">ดูรายละเอียด →</button>
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="pf-glass portfolio-container" style="width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 20px 22px 30px !important; text-align: left;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; flex-wrap: nowrap; gap: 14px; width: 100%;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div class="pf-icon-chip" style="width: 44px; height: 44px; font-size: 22px; border-radius: 12px;">📁</div>
            <div style="text-align: left;">
              <div style="font-size: 10.5px; text-transform: uppercase; color: var(--txt-muted); font-weight: 700; letter-spacing: 0.8px;">TOTAL WEALTH OVERVIEW</div>
              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <h1 style="margin: 0; font-size: 21px; font-weight: 800; color: var(--txt-strong);">พอร์ตการลงทุนทั้งหมด</h1>
                <span style="background: rgba(9, 13, 38, 0.55); color: var(--txt-soft); padding: 3px 9px; border-radius: 8px; font-size: 12px; font-weight: 600; border: 1px solid var(--line-2);">${sortedPortfolios.length} บัญชี · ${overallSummary.activeCount} สินทรัพย์</span>
              </div>
            </div>
          </div>
          <div style="display: flex; gap: 8px; flex-shrink: 0; align-items: center;">
            <button class="btn-soft" id="btn-edit-port" style="background: rgba(9, 13, 38, 0.55); border: 1px solid var(--line-2); color: var(--txt-mid); padding: 7px 14px; border-radius: 8px; font-size: 12.5px; font-weight: 600; cursor: pointer;">🎯 จัดการพอร์ต & เป้าหมาย</button>
            <button id="btn-export-json" class="btn-soft" style="background: rgba(9, 13, 38, 0.55); border: 1px solid var(--line-2); color: var(--txt-mid); padding: 7px 14px; border-radius: 8px; font-size: 12.5px; font-weight: 600; cursor: pointer;">📤 ส่งออก JSON</button>
            <label class="btn-soft" style="background: rgba(9, 13, 38, 0.55); border: 1px solid var(--line-2); color: var(--txt-mid); padding: 7px 14px; border-radius: 8px; font-size: 12.5px; font-weight: 600; cursor: pointer; margin: 0;">
              📥 นำเข้า JSON
              <input type="file" id="file-import-json-overview" accept=".json" style="display: none;">
            </label>
          </div>
        </div>

        <div style="margin-bottom: 18px;">${summaryCardHtml}</div>

        <div style="display: grid; grid-template-columns: minmax(200px, 0.8fr) minmax(400px, 2fr) minmax(230px, 0.95fr); gap: 16px; margin-bottom: 22px; align-items: stretch;">
          ${allocCardHtml}
          ${this.valueHistoryCardHtml()}
          <div style="display: flex; flex-direction: column; gap: 16px; min-width: 0;">
            ${keyStatsCardHtml}
          </div>
        </div>

        <div>
          <h3 style="margin: 0 0 14px 0; font-size: 15px; font-weight: 800; color: var(--txt-strong);">เปรียบเทียบผลการดำเนินงานรายพอร์ต (${sortedPortfolios.length} บัญชี):</h3>
          <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px;">
            ${portCardsHtml}
          </div>
        </div>
      </div>
    `;

    if (overallSummary.activeCount > 0) {
      DailyCloseService.ensure(overallSummary.activeHoldings, () => this.render());
    }
    this.mountValueHistoryChart();
    this.paintPortfolioSparklines();
  },

  // ---------- sparkline มูลค่ารายพอร์ต (ใช้ cache ราคาชุดเดียวกับกราฟหลัก) ----------
  sparklineSvg(values, width, height) {
    if (!values || values.length < 2) return '';
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const stepX = width / (values.length - 1);
    const pts = values.map((v, i) => [i * stepX, height - 3 - ((v - min) / span) * (height - 6)]);
    const line = pts.map((pt, i) => `${i ? 'L' : 'M'}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ');
    const area = `${line} L${width} ${height} L0 ${height} Z`;
    const up = values[values.length - 1] >= values[0];
    const color = up ? '#34d399' : '#fb7185';
    const gid = 'pfs' + Math.random().toString(36).slice(2, 9);
    return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="display: block;">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.35"></stop>
        <stop offset="100%" stop-color="${color}" stop-opacity="0.02"></stop>
      </linearGradient></defs>
      <path d="${area}" fill="url(#${gid})"></path>
      <path d="${line}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"></path>
    </svg>`;
  },

  paintPortfolioSparklines() {
    const hosts = document.querySelectorAll('.pf-spark');
    if (!hosts.length || typeof ValueHistoryService === 'undefined') return;
    const data = getPortfolioDataHelper();
    const win = this.valueHistoryDays();
    hosts.forEach((el) => {
      const pid = el.getAttribute('data-pid');
      const positions = ValueHistoryService.buildPositions(data, [pid]);
      if (!positions.size) { el.innerHTML = ''; return; }
      const curve = ValueHistoryService.buildCurve(positions, win.days);
      let values = curve.points
        .filter((p) => p.positions > 0 && p.date >= curve.honestFrom)
        .map((p) => p.valueTHB);
      if (values.length < 2) { el.innerHTML = ''; return; }
      if (this.hideValues) {
        const base = values[0] || 1;
        values = values.map((v) => (v / base) * 100);
      }
      el.innerHTML = this.sparklineSvg(values, 104, 34);
    });
  },

  // ---------- การ์ดมูลค่าพอร์ตย้อนหลัง ----------
  valueRange: '11m',
  VALUE_RANGES: { '1m': 31, '3m': 92, '6m': 183, '11m': 336 },
  VALUE_RANGE_LABELS: { '1m': '1M', '3m': '3M', '6m': '6M', '11m': '1Y' },
  _vhChart: null,
  _vhResize: null,
  _vhSeries: [],

  vhColor(name) {
    return (typeof TechnicalModule !== 'undefined' && TechnicalModule.themeVar)
      ? TechnicalModule.themeVar(name) : '#94a3b8';
  },

  setValueRange(id) {
    if (!this.VALUE_RANGES[id]) return;
    this.valueRange = id;
    this.mountValueHistoryChart();
  },

  valueHistoryCardHtml() {
    const pills = Object.keys(this.VALUE_RANGES).map((id) => {
      const on = this.valueRange === id;
      return `<button type="button" onclick="PortfolioModule.setValueRange('${id}')" style="background: ${on ? 'var(--accent-soft)' : 'var(--inset)'}; border: 1px solid ${on ? 'var(--accent)' : 'var(--line-2)'}; color: ${on ? 'var(--accent)' : 'var(--txt-muted)'}; font-size: 12px; font-weight: 800; padding: 5px 12px; border-radius: 20px; cursor: pointer;">${this.VALUE_RANGE_LABELS[id]}</button>`;
    }).join('');
    return `
      <div class="pf-card" style="padding: 18px 20px; height: 100%; display: flex; flex-direction: column;">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 10px;">
          <div style="display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; min-width: 0;">
            <span style="font-size: 14.5px; font-weight: 800; color: var(--txt-strong);">📈 มูลค่าพอร์ตย้อนหลัง</span>
            <span id="vh-axis-note" style="font-size: 11.5px; font-weight: 700; color: var(--txt-muted);"></span>
          </div>
          <div style="display: flex; gap: 6px; flex-shrink: 0;">${pills}</div>
        </div>
        <div id="vh-chart-host" style="height: 168px; position: relative; flex-shrink: 0;">
          <div style="display: flex; align-items: center; height: 100%; font-size: 13px; color: var(--txt-muted);">กำลังเตรียมข้อมูล…</div>
        </div>
        <div id="vh-foot" style="margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--line-2); display: flex; flex-direction: column; gap: 5px; font-size: 11.5px;"></div>
      </div>`;
  },

  // หน้าต่างวันที่ของกราฟปัจจุบัน (ใช้ซ้ำทั้งการ์ดและ modal)
  valueHistoryDays() {
    const to = new Date();
    const from = new Date(to.getTime() - this.VALUE_RANGES[this.valueRange] * 86400000);
    const pad = (n) => String(n).padStart(2, '0');
    const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    return { firstDay: key(from), lastDay: key(to), days: ValueHistoryService.tradingDays(from, to) };
  },

  // ดึงราคาปิดที่ขาดไปทีละชุด แล้ววาดใหม่เฉพาะการ์ด (ไม่ re-render ทั้งหน้า)
  mountValueHistoryChart() {
    const host = document.getElementById('vh-chart-host');
    const foot = document.getElementById('vh-foot');
    if (!host || !foot || typeof ValueHistoryService === 'undefined') return;

    const data = getPortfolioDataHelper();
    const positions = ValueHistoryService.buildPositions(data, null);
    if (!positions.size) {
      host.innerHTML = '<div style="display: flex; align-items: center; height: 100%; font-size: 13px; color: var(--txt-muted);">ยังไม่มีรายการซื้อ-ขายให้คำนวณย้อนหลัง</div>';
      foot.innerHTML = '';
      return;
    }

    const seen = new Set();
    const targets = [];
    positions.forEach((p) => {
      const k = ValueHistoryService.entryKey(p.symbol, p.assetType);
      if (seen.has(k)) return;
      seen.add(k);
      targets.push({ symbol: p.symbol, assetType: p.assetType });
    });
    const redraw = () => this.mountValueHistoryChart();
    if (!ValueHistoryService.running) ValueHistoryService.ensure(targets, redraw);

    const win = this.valueHistoryDays();
    const curve = ValueHistoryService.buildCurve(positions, win.days);
    this.paintPortfolioSparklines();
    return this.drawValueHistoryCurve(host, foot, curve, win);
  },

  async drawValueHistoryCurve(host, foot, curve, win) {
    // วาดเฉพาะวันที่ยอดคงเหลือของทุกสถานะรู้จริง ไม่งั้นเส้นโค้งจะต่ำปลอมแล้วกระโดดวันนำเข้าข้อมูลชุดใหญ่
    const pts = curve.points.filter((p) => p.positions > 0 && p.date >= curve.honestFrom);

    const masked = this.hideValues;
    const base = pts.length ? pts[0].valueTHB : 0;
    const series = pts.map((p) => ({
      time: p.date,
      value: masked ? (base > 0 ? (p.valueTHB / base) * 100 : 0) : p.valueTHB / 1e6,
      thb: p.valueTHB,
      date: p.date
    }));
    this._vhSeries = series;

    const noteEl = document.getElementById('vh-axis-note');
    if (noteEl) noteEl.textContent = masked ? 'หน่วย: % จากจุดแรก' : 'หน่วย: ล้านบาท';

    this.destroyValueHistoryChart();
    if (!series.length) {
      const busy = ValueHistoryService.running;
      host.innerHTML = `<div style="display: flex; align-items: center; height: 100%; font-size: 13px; color: var(--txt-muted);">${
        busy ? `กำลังดึงราคาปิดย้อนหลัง ${ValueHistoryService.progress.done}/${ValueHistoryService.progress.total}…`
             : 'ช่วงนี้ยังไม่มีวันที่คำนวณมูลค่าได้ครบทุกสถานะ — ลองขยายช่วงเป็น 11M หรือตั้งยอดคงเหลือวันตั้งต้น'
      }</div>`;
      foot.innerHTML = this.valueHistoryFootHtml(curve, win, { empty: true });
      return;
    }

    let LW;
    try {
      LW = await TechnicalModule.ensureLightweightCharts();
    } catch (e) {
      host.innerHTML = '<div style="display: flex; align-items: center; height: 100%; font-size: 13px; color: var(--down);">โหลดไลบรารีกราฟไม่สำเร็จ</div>';
      foot.innerHTML = this.valueHistoryFootHtml(curve, win, { empty: true });
      return;
    }
    // การ์ดอาจถูกวาดซ้ำระหว่างรอโหลดไลบรารี (ราคามาเป็นชุด) → ทิ้งงานวาดชุดเก่า
    if (!document.getElementById('vh-chart-host')) return;

    host.innerHTML = '';
    const chart = LW.createChart(host, {
      width: host.clientWidth || 600,
      height: host.clientHeight || 130,
      layout: { background: { type: 'solid', color: this.vhColor('--panel') }, textColor: this.vhColor('--txt-soft'), fontSize: 11 },
      grid: { vertLines: { color: this.vhColor('--inset') }, horzLines: { color: this.vhColor('--inset') } },
      rightPriceScale: { borderColor: this.vhColor('--line'), scaleMargins: { top: 0.08, bottom: 0.08 } },
      timeScale: { borderColor: this.vhColor('--line'), rightOffset: 4 },
      crosshair: { mode: LW.CrosshairMode.Normal },
      localization: { locale: 'th-TH' },
      handleScroll: false,
      handleScale: false
    });
    const area = chart.addAreaSeries({
      lineColor: this.vhColor('--accent'),
      lineWidth: 2,
      topColor: this.vhColor('--chart-area-top'),
      bottomColor: this.vhColor('--chart-area-bottom'),
      priceLineVisible: false,
      priceFormat: { type: 'price', precision: masked ? 1 : 2, minMove: masked ? 0.1 : 0.01 }
    });
    area.setData(series);
    chart.timeScale().fitContent();
    this._vhChart = chart;

    chart.subscribeCrosshairMove((param) => {
      const read = document.getElementById('vh-read');
      if (!read) return;
      const hit = param && param.seriesData ? param.seriesData.get(area) : null;
      if (!hit || typeof hit.value !== 'number') {
        read.innerHTML = this.valueHistoryReadHtml(series[series.length - 1], masked);
        return;
      }
      const row = series.find((s) => s.time === param.time);
      read.innerHTML = this.valueHistoryReadHtml(row, masked, hit.value);
    });

    if (typeof ResizeObserver !== 'undefined') {
      this._vhResize = new ResizeObserver(() => {
        if (this._vhChart) this._vhChart.applyOptions({ width: host.clientWidth || 600 });
      });
      this._vhResize.observe(host);
    }

    foot.innerHTML = this.valueHistoryFootHtml(curve, win, {
      empty: false,
      first: series[0],
      last: series[series.length - 1]
    });
  },

  // ค่าที่อ่านได้จากกราฟ: ใช้ยอดจริงเมื่อเปิดแสดงยอด และสลับเป็น % เมื่อ 👁 ซ่อนอยู่
  valueHistoryReadHtml(row, masked, axisValue) {
    if (!row) return '';
    const d = String(row.date || '').split('-');
    const dateLabel = d.length === 3 ? `${Number(d[2])}/${d[1]}/${d[0]}` : String(row.date || '');
    let shown;
    if (masked) {
      shown = typeof axisValue === 'number' ? `${axisValue >= 100 ? '+' : ''}${(axisValue - 100).toFixed(1)}%` : '•••,••%';
    } else {
      shown = '฿' + Math.round(row.thb || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
    }
    return `<span style="font-size: 14px; font-weight: 900; color: var(--txt-strong); letter-spacing: -0.3px;">${shown}</span>`
      + `<span style="font-size: 12px; font-weight: 600; color: var(--txt-muted); margin-left: 8px;">${dateLabel}</span>`;
  },

  valueHistoryFootHtml(curve, win, state) {
    const mask = (text) => (this.hideValues ? '•••,••' : text);
    const shortBaht = (v) => `฿${(v / 1e6).toFixed(2)}M`;
    const rows = [];
    const need = curve.needAnchor || [];
    if (!state.empty) {
      const from = state.first.thb, to = state.last.thb;
      const pct = from > 0 ? ((to - from) / from) * 100 : 0;
      rows.push(`
        <div style="display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap;">
          <div id="vh-read" style="display: flex; align-items: baseline; min-width: 140px;">${this.valueHistoryReadHtml(state.last, this.hideValues)}</div>
          <span style="font-size: 12px; color: var(--txt-muted);">ชี้ออนกราฟดูรายวัน · ${this.VALUE_RANGE_LABELS[this.valueRange]} <strong style="font-weight: 900; color: ${pct >= 0 ? 'var(--up)' : 'var(--down)'};">${this.hideValues ? '•••,••%' : `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`}</strong></span>
          <span style="font-size: 12px; color: var(--txt-muted); margin-left: auto;">${mask(`${shortBaht(from)} → ${shortBaht(to)}`)}</span>
        </div>`);
    }
    if (ValueHistoryService.running) {
      rows.push(`<div style="font-size: 11.5px; color: var(--txt-muted);">⏳ กำลังดึงราคาปิดย้อนหลัง ${ValueHistoryService.progress.done}/${ValueHistoryService.progress.total} สัญลักษณ์ · เสร็จรอบนี้จะวาดกราฟใหม่เอง</div>`);
    }
    if (curve.honestFrom && curve.honestFrom <= win.lastDay && curve.honestFrom > win.firstDay) {
      const lost = win.days.filter((d) => d < curve.honestFrom).length;
      rows.push(`<div style="font-size: 11.5px; color: var(--txt-muted);">กราฟเริ่มวันที่ ${curve.honestFrom} · ขาดอีก ${lost} วันทำการก่อนหน้านั้นที่ยังไม่รู้ยอดคงเหลือของทุกสถานะ</div>`);
    }
    if (curve.missingSymbols && curve.missingSymbols.length && !ValueHistoryService.running) {
      const shown = curve.missingSymbols.slice(0, 6).join(', ');
      const more = curve.missingSymbols.length > 6 ? ` และอีก ${curve.missingSymbols.length - 6} ตัว` : '';
      rows.push(`<div style="font-size: 11.5px; color: var(--txt-muted);">ไม่มีราคาปิดย้อนหลัง ${curve.missingSymbols.length} ตัว: ${shown}${more} (ไม่นำมารวมในกราฟ)</div>`);
    }
    if (need.length) {
      rows.push(`
        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
          <span style="font-size: 12px; color: var(--txt-soft);">🧷 ${need.length} สถานะยังไม่มีข้อมูลถึงวันแรกของช่วง</span>
          <button type="button" onclick="PortfolioModule.openValueAnchorModal()" style="background: var(--accent-soft); border: 1px solid var(--accent); color: var(--accent); font-size: 11.5px; font-weight: 800; padding: 4px 10px; border-radius: 6px; cursor: pointer; white-space: nowrap;">ตั้งยอดคงเหลือวันตั้งต้น</button>
        </div>`);
    }
    return rows.join('');
  },


  destroyValueHistoryChart() {
    if (this._vhResize) { try { this._vhResize.disconnect(); } catch (e) {} this._vhResize = null; }
    if (this._vhChart) { try { this._vhChart.remove(); } catch (e) {} this._vhChart = null; }
  },

  // ---------- modal ตั้งยอดคงเหลือวันตั้งต้น ----------
  VH_TYPE_LABELS: { 'thai-stock': '🇹🇭 หุ้นไทย', 'foreign-stock': '🇺🇸 ต่างประเทศ', 'mutual-fund': '🌱 กองทุน' },

  openValueAnchorModal() {
    const stale = document.getElementById('wealthport-value-anchor-modal');
    if (stale) stale.remove();

    const data = getPortfolioDataHelper();
    const portMap = this.getPortfolioMap(data);
    const positions = ValueHistoryService.buildPositions(data, null);
    const win = this.valueHistoryDays();
    const indexed = ValueHistoryService.positionIndex(positions);
    const need = ValueHistoryService.needAnchor(indexed.list, win.firstDay);
    if (!need.length) {
      alert(`ทุกสถานะในช่วง ${this.VALUE_RANGE_LABELS[this.valueRange]} มียอดตั้งต้นรู้แล้ว — ไม่ต้องตั้งเพิ่ม`);
      return;
    }

    const anchors = indexed.anchors;
    const sorted = need.slice().sort((a, b) => {
      const an = String(portMap[a.portfolioId] || a.portfolioId).localeCompare(String(portMap[b.portfolioId] || b.portfolioId));
      return an || String(a.symbol).localeCompare(String(b.symbol));
    });

    // ทุกแถวมีตำแหน่งจริงประกอบไว้ เพราะเปลี่ยนวันตั้งต้นต้องคำนวณยอดใหม่จากแถวซื้อ-ขาย
    const rows = sorted.map((row) => ({
      row,
      pos: positions.get(PositionAnchorService.entryKey(row.portfolioId, row.symbol)),
      anchor: anchors[PositionAnchorService.entryKey(row.portfolioId, row.symbol)],
      edited: false
    }));
    // ยอดที่ควรแสดง: เดินรายการจริงไปถึงวันนั้น ถ้าย้อนก่อนวันที่แอปบันทึกให้ใช้ยอดวันแรกที่บันทึก (ถือเท่าเดิม)
    const unitsAt = (r, asOf) => (r.edited ? null : ValueHistoryService.openingUnitsAt(r.pos, asOf));

    const rowHtml = (r, i) => {
      const row = r.row;
      // ค่าเริ่มต้น = วันแรกของช่วงกราฟ ไม่ใช่วันที่แอปเริ่มบันทึกของแต่ละแถว มิฉะนั้นกดบันทึกแล้วกราฟยังเริ่มช้าอยู่ดี
      const asOf = r.anchor ? r.anchor.asOf : win.firstDay;
      const units = r.anchor ? r.anchor.units : (r.pos ? ValueHistoryService.openingUnitsAt(r.pos, win.firstDay) : row.suggestedUnits);
      const disabled = !row.anchorable;
      const cell = 'padding: 8px 10px; border-bottom: 1px solid var(--line); font-size: 13px; box-sizing: border-box;';
      const input = 'width: 100%; box-sizing: border-box; padding: 6px 8px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px; background: var(--panel-2); color: var(--txt-strong);';
      return `
        <tr>
          <td style="${cell}">${portMap[row.portfolioId] || row.portfolioId}</td>
          <td style="${cell}"><strong style="font-weight: 800; color: var(--txt-strong);">${row.symbol}</strong><div style="font-size: 11px; color: var(--txt-muted);">${this.VH_TYPE_LABELS[row.assetType] || row.assetType}</div></td>
          <td style="${cell}"><span style="font-size: 12px; color: var(--txt-muted);">${row.firstRecorded}</span><div style="font-size: 11px; color: var(--txt-faint);">ถืออยู่วันนี้ ${row.unitsNow}</div>${disabled ? '<div style="font-size: 11px; color: var(--warn);">ตั้งย้อนหลังไม่ได้ · กันนับซ้ำ</div>' : ''}</td>
          <td style="${cell}; text-align: right;"><input type="number" step="any" min="0" id="vha-units-${i}" value="${units}" ${disabled ? 'disabled' : ''} style="${input} text-align: right;"></td>
          <td style="${cell}; text-align: right; min-width: 140px;"><input type="date" id="vha-date-${i}" value="${asOf}" max="${win.lastDay}" ${disabled ? 'disabled' : ''} style="${input}"></td>
        </tr>`;
    };

    const modalHtml = `
      <div id="wealthport-value-anchor-modal" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: var(--overlay); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 999999;">
        <div style="background: var(--panel); border: 1px solid var(--line-2); border-radius: 14px; width: 900px; max-width: 95vw; max-height: 90vh; padding: 22px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.35);">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--line); padding-bottom: 12px;">
            <h3 style="margin: 0; font-size: 17px; font-weight: 800; color: var(--txt-strong);">🧷 ตั้งยอดคงเหลือวันตั้งต้น (${need.length} สถานะ)</h3>
            <button id="btn-close-vha-modal" style="background:none; border:none; font-size: 22px; color: var(--txt-faint); cursor: pointer;">&times;</button>
          </div>
          <div style="font-size: 12.5px; color: var(--txt-soft); background: var(--inset); border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px;">
            แอปเริ่มบันทึกรายการซื้อ-ขายของสถานะเหล่านี้ทีหลังวันแรกของกราฟ กราฟจึงไม่รู้มูลค่าก่อนหน้านั้น<br>
            กรอกจำนวนหน่วยที่ถืออยู่จริง ณ วันตั้งต้น (ดูจากใบแจ้งยอดของโบรกเกอร์) ระบบจะใช้ยอดนั้นเป็นฐาน แล้วเดินรายการซื้อ-ขายจริงต่อจากนั้น — <strong>ไม่แก้รายการเดิม และยอดปัจจุบันไม่เปลี่ยน</strong><br>
            ทุกแถวตั้งต้นเป็นวันแรกของกราฟช่วงนี้แล้ว และใส่ยอดที่ถืออยู่จริง ณ วันที่แอปเริ่มบันทึกให้ (ถือว่าถือยอดนั้นมาตลอดก่อนหน้านั้น) ถ้าไม่จริงให้พิมพ์จำนวนของวันตั้งต้นเอง และตั้ง 0 เพื่อข้ามสถานะที่ไม่ทราบแน่นอน
          </div>
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 12.5px; color: var(--txt-muted);">
            <span>ตั้งวันเดียวกันทุกสถานะ:</span>
            <input type="date" id="vha-bulk-date" value="${win.firstDay}" max="${win.lastDay}" style="padding: 6px 8px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px; background: var(--panel-2); color: var(--txt-strong);">
            <button type="button" id="btn-vha-apply-date" style="background: var(--panel-2); border: 1px solid var(--line-2); color: var(--txt-soft); font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; cursor: pointer;">ใช้วันนั้น</button>
            <span style="margin-left: auto;">กราฟช่วง ${this.VALUE_RANGE_LABELS[this.valueRange]} เริ่มวันที่ ${win.firstDay}</span>
          </div>
          <div style="overflow: auto; border: 1px solid var(--line); border-radius: 8px;">
            <table style="width: 100%; border-collapse: collapse; text-align: left;">
              <thead>
                <tr style="position: sticky; top: 0; background: var(--panel-2); z-index: 1;">
                  <th style="padding: 9px 10px; font-size: 12px; font-weight: 800; color: var(--txt-soft);">พอร์ต</th>
                  <th style="padding: 9px 10px; font-size: 12px; font-weight: 800; color: var(--txt-soft);">สัญลักษณ์</th>
                  <th style="padding: 9px 10px; font-size: 12px; font-weight: 800; color: var(--txt-soft);">แอปบันทึกตั้งแต่</th>
                  <th style="padding: 9px 10px; font-size: 12px; font-weight: 800; color: var(--txt-soft); text-align: right;">หน่วยที่ถือ ณ วันตั้งต้น</th>
                  <th style="padding: 9px 10px; font-size: 12px; font-weight: 800; color: var(--txt-soft); text-align: right;">วันตั้งต้น</th>
                </tr>
              </thead>
              <tbody>${rows.map(rowHtml).join('')}</tbody>
            </table>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 8px; align-items: center; border-top: 1px solid var(--line); padding-top: 12px;">
            <button id="btn-vha-clear" style="margin-right: auto; background: var(--panel-2); border: 1px solid var(--down-line); color: var(--down); padding: 9px 14px; border-radius: 6px; font-size: 12.5px; font-weight: 700; cursor: pointer;">ล้างยอดที่ตั้งไว้แล้ว</button>
            <button id="btn-cancel-vha-modal" style="background: var(--panel); border: 1px solid var(--line-2); color: var(--txt-mid); padding: 9px 16px; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer;">ยกเลิก</button>
            <button id="btn-confirm-vha" style="background: var(--accent); color: var(--on-accent); border: none; padding: 9px 20px; border-radius: 6px; font-weight: 700; font-size: 13px; cursor: pointer;">บันทึกและวาดกราฟใหม่</button>
          </div>
        </div>
      </div>`;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    const closeM = () => document.getElementById('wealthport-value-anchor-modal')?.remove();
    document.getElementById('btn-close-vha-modal').onclick = closeM;
    document.getElementById('btn-cancel-vha-modal').onclick = closeM;

    // เปลี่ยนวันตั้งต้น → คำนวณยอดของวันนั้นจากแถวซื้อ-ขายจริงใหม่ ยกเว้นแถวที่ผู้ใช้พิมพ์เอง
    const syncRow = (r, i) => {
      if (r.row.anchorable !== true && !r.edited) return;
      const dateEl = document.getElementById(`vha-date-${i}`);
      const unitsEl = document.getElementById(`vha-units-${i}`);
      if (!dateEl || !unitsEl || unitsEl.disabled) return;
      const u = unitsAt(r, dateEl.value);
      if (u === null) return;
      unitsEl.value = String(u);
    };
    rows.forEach((r, i) => {
      const unitsEl = document.getElementById(`vha-units-${i}`);
      const dateEl = document.getElementById(`vha-date-${i}`);
      if (unitsEl) unitsEl.oninput = () => { r.edited = true; };
      if (dateEl) dateEl.onchange = () => syncRow(r, i);
    });

    document.getElementById('btn-vha-apply-date').onclick = () => {
      const v = document.getElementById('vha-bulk-date').value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { alert('เลือกวันตั้งต้นก่อน'); return; }
      rows.forEach((r, i) => {
        const el = document.getElementById(`vha-date-${i}`);
        if (!el || el.disabled) return;
        el.value = v;
        syncRow(r, i);
      });
    };

    document.getElementById('btn-vha-clear').onclick = () => {
      const stored = PositionAnchorService.read();
      const n = Object.keys(stored).length;
      if (!n) { alert('ยังไม่ได้ตั้งยอดคงเหลือไว้'); return; }
      if (!confirm(`ลดยอดคงเหลือวันตั้งต้นที่ตั้งไว้ ${n} สถานะออกทั้งหมด? กราฟจะกลับไปแสดงเฉพาะช่วงที่แอปบันทึกรายการเอง`)) return;
      try { localStorage.removeItem(PositionAnchorService.STORAGE_KEY); } catch (e) {}
      if (typeof CloudSync !== 'undefined' && CloudSync.scheduleCloudPush) CloudSync.scheduleCloudPush();
      closeM();
      this.mountValueHistoryChart();
    };

    document.getElementById('btn-confirm-vha').onclick = () => {
      let saved = 0, cleared = 0, skipped = 0;
      rows.forEach((r, i) => {
        const row = r.row;
        const unitsEl = document.getElementById(`vha-units-${i}`);
        const dateEl = document.getElementById(`vha-date-${i}`);
        if (!unitsEl || !dateEl) return;
        const units = parseFloat(unitsEl.value);
        const asOf = dateEl.value;
        if (!(units > 0)) { PositionAnchorService.clear(row.portfolioId, row.symbol); cleared++; return; }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf)) { skipped++; return; }
        // anchor ณ วันใด → กลืนแถวซื้อ-ขายทั้งหมดถึงวันนั้น ไม่งั้นนับซ้ำกับยอดตั้งต้น
        const sup = ValueHistoryService.supersedesFor(r.pos, asOf);
        if (sup.missingIds) { skipped++; return; }
        if (PositionAnchorService.set(row.portfolioId, row.symbol, units, asOf, sup.ids, 'ตั้งจากกราฟมูลค่าย้อนหลัง')) saved++;
      });
      closeM();
      this.mountValueHistoryChart();
      if (skipped) alert(`บันทึก ${saved} สถานะ${cleared ? ` · ลบออก ${cleared}` : ''} · ข้าม ${skipped} สถานะที่วันตั้งต้นนั้นมีรายการไม่ระบุเลขที่ (กันนับซ้ำ)`);
    };
  },

  renderHoldingsManagement(container) {
    const data = getPortfolioDataHelper();
    const portMap = this.getPortfolioMap(data);
    const sortedPortfolios = this.getSortedPortfolios(data);

    if (this.selectedPortfolioId === 'ALL' && sortedPortfolios.length > 0) {
      const bls = sortedPortfolios.find(p => (p.name || '').toUpperCase() === 'BLS');
      this.selectedPortfolioId = bls ? (bls.id || bls.portfolioId) : (sortedPortfolios[0].id || sortedPortfolios[0].portfolioId);
    }

    const summary = this.calculatePortfolioDetail(data);

    const formatBaht = (num) => { const v = Number(num || 0); return (v < 0 ? '-฿' : '฿') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    const formatUSD = (num) => '$' + Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const formatNum = (num) => Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });

    const isProfit = summary.isForeignPort ? (summary.unrealizedUSD >= 0) : (summary.unrealizedPL >= 0);
    const currentName = portMap[this.selectedPortfolioId] || (this.selectedPortfolioId === 'ALL' ? 'พอร์ตทั้งหมด' : this.selectedPortfolioId);

    let portOptions = `<option value="ALL" ${this.selectedPortfolioId === 'ALL' ? 'selected' : ''}>📁 ทุกพอร์ตการลงทุน</option>`;
    sortedPortfolios.forEach(p => {
      const id = p.id || p.portfolioId || p.name;
      portOptions += `<option value="${id}" ${this.selectedPortfolioId === id ? 'selected' : ''}>💼 พอร์ต ${p.name || id}</option>`;
    });

    let filteredHoldings = summary.activeHoldings.filter(h => {
      if (this.searchQuery && !h.symbol.toLowerCase().includes(this.searchQuery.toLowerCase())) return false;
      const isHoldProfit = h.assetType === 'foreign-stock' ? (h.unrealizedUSD >= 0) : (h.unrealizedPL >= 0);
      if (this.filterCategory === 'profit' && !isHoldProfit) return false;
      if (this.filterCategory === 'loss' && isHoldProfit) return false;
      if (this.filterCategory === 'fund' && h.assetType !== 'mutual-fund') return false;
      if (this.filterCategory === 'stock' && h.assetType === 'mutual-fund') return false;
      return true;
    });

    if (this.sortColumn) {
      filteredHoldings.sort((a, b) => {
        let valA, valB;
        switch (this.sortColumn) {
          case 'symbol': valA = a.symbol.toUpperCase(); valB = b.symbol.toUpperCase(); return this.sortDirection === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(a.symbol);
          case 'shares': valA = a.shares; valB = b.shares; break;
          case 'avgCost': valA = a.avgCost; valB = b.avgCost; break;
          case 'marketPrice': valA = a.marketPrice; valB = b.marketPrice; break;
          case 'totalCost': valA = a.totalCost; valB = b.totalCost; break;
          case 'marketValue': valA = a.marketValue; valB = b.marketValue; break;
          case 'dayPct': valA = a.dayChangePct; valB = b.dayChangePct; valA = valA == null ? -Infinity : valA; valB = valB == null ? -Infinity : valB; break;
          case 'day': valA = a.dayChangeUSD != null ? a.dayChangeUSD : a.dayChangeTHB; valB = b.dayChangeUSD != null ? b.dayChangeUSD : b.dayChangeTHB; valA = valA == null ? -Infinity : valA; valB = valB == null ? -Infinity : valB; break;
          case 'pl': valA = (a.assetType === 'foreign-stock' ? a.unrealizedUSD : a.unrealizedPL); valB = (b.assetType === 'foreign-stock' ? b.unrealizedUSD : b.unrealizedPL); break;
          case 'plPct': valA = a.plPct; valB = b.plPct; break;
          default: return 0;
        }
        return this.sortDirection === 'asc' ? valA - valB : valB - valA;
      });
    }

    const pageSize = this.holdingsSize > 0 ? this.holdingsSize : (filteredHoldings.length || 1);
    const totalPages = Math.max(1, Math.ceil(filteredHoldings.length / pageSize));
    this.holdingsTotalPages = totalPages;
    this.holdingsPage = Math.min(Math.max(1, this.holdingsPage), totalPages);
    const pageStart = (this.holdingsPage - 1) * pageSize;
    const pageHoldings = filteredHoldings.slice(pageStart, pageStart + pageSize);

    const pgBtn = (act, glyph, enabled) => `<button class="holdings-pg-btn" data-pg="${act}" ${enabled ? '' : 'disabled'} style="min-width: 30px; height: 28px; border: 1px solid ${enabled ? 'var(--line-2)' : 'var(--line)'}; border-radius: 7px; background: var(--panel); color: ${enabled ? 'var(--txt-soft)' : 'var(--txt-faint)'}; font-size: 13px; line-height: 1; cursor: ${enabled ? 'pointer' : 'default'};">${glyph}</button>`;
    const pagerHtml = filteredHoldings.length ? `
          <div style="display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap; margin-top: 12px; font-size: 12.5px; color: var(--txt-soft);">
            <label style="display: flex; align-items: center; gap: 5px;">แสดงต่อหน้า
              <select id="select-holdings-size" style="padding: 4px 8px; border: 1px solid var(--line-2); border-radius: 6px; background: var(--panel); font: inherit; font-size: 12.5px; color: var(--txt-strong); cursor: pointer;">
                ${[20, 50, 100, 0].map(v => `<option value="${v}" ${this.holdingsSize === v ? 'selected' : ''}>${v || 'ทั้งหมด'}</option>`).join('')}
              </select>
            </label>
            <span>${pageStart + 1}–${Math.min(pageStart + pageSize, filteredHoldings.length)} จาก ${filteredHoldings.length} รายการ</span>
            <span style="display: flex; align-items: center; gap: 5px;">
              ${pgBtn('first', '|‹', this.holdingsPage > 1)}${pgBtn('prev', '‹', this.holdingsPage > 1)}${pgBtn('next', '›', this.holdingsPage < totalPages)}${pgBtn('last', '›|', this.holdingsPage < totalPages)}
              <span style="margin-left: 2px;">หน้า ${this.holdingsPage}/${totalPages}</span>
            </span>
          </div>` : '';

    const getSortArrow = (col) => {
      if (this.sortColumn !== col) return '<span style="color:var(--txt-faint); font-size:10px; margin-left:4px;">↕</span>';
      return this.sortDirection === 'asc' ? '<span style="color:var(--accent); font-weight:bold; font-size:11px; margin-left:4px;">▲</span>' : '<span style="color:var(--accent); font-weight:bold; font-size:11px; margin-left:4px;">▼</span>';
    };

    const tableRows = pageHoldings.map((h, i) => {
      const isForeign = h.assetType === 'foreign-stock';
      const isFund = h.assetType === 'mutual-fund';
      const plValue = isForeign ? (h.unrealizedUSD || 0) : (h.unrealizedPL || 0);
      const isPositive = plValue >= 0;
      const plTextColor = isPositive ? 'var(--up)' : 'var(--down)';

      const formatNavOrPrice = (val) => {
        if (isFund) return '฿' + Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
        return formatBaht(val);
      };

      const avgDisplay = isForeign ? formatUSD(h.avgCostUSD) : formatNavOrPrice(h.avgCost);
      const marketPriceDisplay = isForeign ? formatUSD(h.priceUSD) : formatNavOrPrice(h.marketPrice);
      const totalCostDisplay = isForeign ? `<div>${formatUSD(h.costUSD)}</div><div style="font-size:11px;color:var(--txt-faint);">≈ ${formatBaht(h.totalCost)}</div>` : formatBaht(h.totalCost);
      const marketValDisplay = isForeign ? `<div>${formatUSD(h.marketUSD)}</div><div style="font-size:11px;color:var(--txt-faint);">≈ ${formatBaht(h.marketValue)}</div>` : formatBaht(h.marketValue);
      // จำนวนเงินที่มีเครื่องหมาย: ใส่ - นำหน้าสัญลักษณ์เงิน (−$1.78) ไม่ใช่ตามหลัง (แบบ $-1.78)
      const signedMoney = (v, usd) => `${v < 0 ? '−' : '+'}${usd ? '$' : '฿'}${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      const plValDisplay = signedMoney(isForeign ? (h.unrealizedUSD || 0) : h.unrealizedPL, isForeign);

      const dayPct = h.dayChangePct;
      const dayAmt = isForeign ? h.dayChangeUSD : h.dayChangeTHB;
      const hasDay = dayPct != null && dayAmt != null;
      const dayTextColor = hasDay ? (dayPct >= 0 ? 'var(--up)' : 'var(--down)') : 'var(--txt-faint)';
      const dayPctDisplay = hasDay ? `${dayPct >= 0 ? '+' : '−'}${Math.abs(dayPct).toFixed(2)}%` : '—';
      const dayAmtDisplay = hasDay ? signedMoney(dayAmt, isForeign) : '—';

      const quoteStatusMeta = {
        live: { icon: '🟢', bg: 'var(--up-soft)', color: 'var(--up-2)', label: h.quoteSource || 'ราคาสด' },
        stale: { icon: '🟡', bg: 'var(--warn-soft)', color: 'var(--warn)', label: 'ข้อมูลเก่า' + (h.quoteTime ? ` (${h.quoteTime})` : '') },
        estimate: { icon: '🟠', bg: 'var(--warn-soft-2)', color: 'var(--orange)', label: 'ราคาประมาณการ' },
        missing: { icon: '🔴', bg: 'var(--down-soft)', color: 'var(--down)', label: 'ไม่มีราคา (ใช้ทุนเฉลี่ย)' }
      };
      const qs = quoteStatusMeta[h.quoteStatus] || quoteStatusMeta.missing;
      const isLive = h.quoteStatus === 'live';

      const sourceBadgeHtml = `<span style="background:${qs.bg}; color:${qs.color}; padding:1px 6px; border-radius:4px; font-weight:600; font-size:11px;">${qs.icon} ${qs.label}</span>` +
        (isLive && h.quoteTime ? `<div style="font-size:10px;color:var(--txt-faint);margin-top:2px;">${h.quoteTime}</div>` : '');

      // ชื่อเต็มของหลักทรัพย์แสดงเป็นบรรทัดรองใต้สัญลักษณ์
      const fullName = String(h.name || '').trim();
      const symUpper = String(h.symbol || '').trim().toUpperCase();
      const showsName = !!fullName && fullName.toUpperCase() !== symUpper && fullName.toUpperCase() !== symUpper.replace(/\.BK$/i, '');
      const nameHtml = showsName
        ? `<div style="font-size:11px;color:var(--txt-muted);margin-top:3px;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${this.esc(fullName)}">${this.esc(fullName)}</div>`
        : '';

      return `
        <tr>
          <td style="font-weight: 700; color: var(--txt-mid); padding: 10px 8px;">${pageStart + i + 1}</td>
          <td style="padding: 10px 8px;">
            <button class="jump-to-chart-btn" data-symbol="${h.symbol}" data-type="${h.assetType}" style="background: var(--inset); border: 1px solid var(--line-2); padding: 3px 8px; border-radius: 6px; font-weight: 800; font-size: 13px; color: var(--accent); cursor: pointer;">
              📈 ${h.symbol}
            </button>${nameHtml}
          </td>
          <td class="text-right" style="padding: 10px 8px;">${formatNum(h.shares)}</td>
          <td class="text-right" style="padding: 10px 8px;">${avgDisplay}</td>
          <td class="text-right" style="padding: 10px 8px;">
            <div><strong>${marketPriceDisplay}</strong></div>
            <div style="margin-top: 2px;">${sourceBadgeHtml}</div>
          </td>
          <td class="text-right" style="padding: 10px 8px;"><strong>${totalCostDisplay}</strong></td>
          <td class="text-right" style="padding: 10px 8px;"><strong>${marketValDisplay}</strong></td>
          <td class="text-right" style="color: ${dayTextColor}; font-weight: 700; padding: 10px 8px;">${dayPctDisplay}</td>
          <td class="text-right" style="color: ${plTextColor}; font-weight: 700; padding: 10px 8px;">${h.plPct >= 0 ? '+' : '−'}${Math.abs(h.plPct).toFixed(2)}%</td>
          <td class="text-right" style="color: ${dayTextColor}; font-weight: 700; padding: 10px 8px;">${dayAmtDisplay}</td>
          <td class="text-right" style="color: ${plTextColor}; font-weight: 700; padding: 10px 8px;">${plValDisplay}</td>
          <td class="text-center" style="white-space: nowrap; padding: 10px 8px;">
            <button class="btn-action-refresh" data-symbol="${h.symbol}" data-type="${h.assetType}" style="background: ${isLive ? 'var(--accent)' : 'var(--down)'}; color: var(--on-accent); border: none; border-radius: 6px; padding: 5px 8px; cursor: pointer; margin-right: 4px; font-size: 12px;" title="${isLive ? 'อัปเดตราคาล่าสุด' : 'ไม่สามารถดึงราคาล่าสุดได้ (คลิกเพื่อลองใหม่)'}">🔄</button>
            <button class="btn-action-settings" data-symbol="${h.symbol}" style="background: var(--solid-slate); color: var(--on-ink); border: none; border-radius: 6px; padding: 5px 8px; cursor: pointer; font-size: 12px;">⚙️</button>
          </td>
        </tr>
      `;
    }).join('');

    // ค่าสำหรับสร้างกล่องสรุปตามรูป 1 (รองรับทั้ง USD และ THB)
    // ปิดตัวเลขด้วยเมื่อผู้ใช้กดปุ่ม 🙈 เพราะกล่องเหล่านี้นั่งติดกับการ์ดสรุป
    const maskNum = (text) => (this.hideValues ? '•••,••' : text);
    const costBig = maskNum(summary.isForeignPort ? formatUSD(summary.totalCostUSD) : formatBaht(summary.totalCost));
    const mktBig = maskNum(summary.isForeignPort ? formatUSD(summary.totalMarketUSD) : formatBaht(summary.marketValue));
    const unplBig = maskNum(summary.isForeignPort 
      ? `${summary.unrealizedUSD >= 0 ? '+' : ''}${formatUSD(summary.unrealizedUSD)}`
      : `${summary.unrealizedPL >= 0 ? '+' : ''}${formatBaht(summary.unrealizedPL)}`);

    const fx = summary.liveFxRate || 33.49;
    const preferBaht = !summary.isForeignPort;
    const deltas = this.summaryDeltas(summary);
    const lastUpdated = summary.lastQuoteMs
      ? new Date(summary.lastQuoteMs).toISOString().slice(0, 19).replace('T', ' ') + ' GMT'
      : 'ยังไม่มีการอัปเดตราคา';

    // บรรทัด วันนี้ / เมื่อวานนี้ ที่ย้ายมาอยู่ในการ์ดมูลค่าตลาด (เดิมอยู่บนการ์ดสรุปใบใหญ่)
    const miniDeltaRowHtml = (label, d) => {
      const p = this.deltaParts(d, fx, preferBaht);
      const val = !p
        ? '<span style="color: var(--txt-faint); font-weight: 800;">—</span>'
        : `<span style="color: ${p.up ? 'var(--up)' : 'var(--down)'}; font-weight: 800; white-space: nowrap;">${maskNum(preferBaht ? `${p.baht} ${p.pct}` : `${p.usd} ${p.pct}`)}</span>`;
      return `<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 11px;"><span style="font-size: 10.5px; color: var(--txt-muted); font-weight: 700; letter-spacing: 0.3px; text-transform: uppercase; white-space: nowrap;">${label}</span>${val}</div>`;
    };

    const costSub = summary.isForeignPort ? `≈ ${maskNum(formatBaht(summary.totalCost))}` : 'เป้าหมายพอร์ตนี้';
    const mktAlt = summary.isForeignPort ? `≈ ${maskNum(formatBaht(summary.marketValue).slice(1))} บาท` : `≈ ${maskNum(formatUSD(summary.marketValue / fx))}`;
    const unplSub = summary.isForeignPort ? `≈ ${maskNum(`${summary.unrealizedPL >= 0 ? '+' : ''}${formatBaht(summary.unrealizedPL)}`)}` : '💵 เงินปันผลสะสม';

    const rightCostSub = maskNum(summary.isForeignPort ? formatBaht(summary.targetAmount || 500000) : (summary.targetAmount > 0 ? formatBaht(summary.targetAmount) : '-'));
    const rightUnplSub = maskNum(`+${formatBaht(summary.dividends)}`);

    const portTarget = Number(summary.targetAmount || 0) || (summary.isForeignPort ? 500000 : 0);
    const portTargetPct = portTarget > 0 ? Math.min(100, (summary.marketValue / portTarget) * 100) : 0;
    const targetPctText = portTarget > 0 ? `${portTargetPct.toFixed(1)}%` : '—';

    container.innerHTML = `
      <div class="portfolio-container" style="padding-bottom: 30px;">
        <div style="margin-bottom: 14px;">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; justify-content: space-between; flex-wrap: wrap;">
            <span style="display: flex; align-items: center; gap: 8px;"><span style="font-size: 18px;">📊</span><span style="font-size: 11px; font-weight: 700; color: var(--txt-muted); letter-spacing: 0.5px;">HOLDINGS MANAGEMENT</span></span>
            <span style="display: flex; align-items: center; gap: 8px;">
              <span style="font-size: 10.5px; color: var(--txt-faint);">Last Updated: ${lastUpdated}</span>
              <button type="button" id="btn-toggle-hide-values" onclick="PortfolioModule.toggleHideValues()" title="${this.hideValues ? 'แสดงยอด' : 'ซ่อนยอด'}"
                style="background: var(--inset); border: 1px solid var(--line-2); color: var(--txt-soft); width: 26px; height: 24px; border-radius: 5px; font-size: 12px; cursor: pointer;">${this.hideValues ? '🙈' : '👁'}</button>
            </span>
          </div>
          <div style="display: flex; align-items: baseline; gap: 8px;">
            <h1 style="margin: 0; font-size: 26px; font-weight: 900; color: var(--txt-strong);">${currentName}</h1>
          </div>
          <div style="font-size: 13px; color: var(--txt-muted); margin-top: 2px;">${summary.activeCount} สินทรัพย์</div>
        </div>

        <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 18px;">
          <select id="portfolio-select" style="padding: 7px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px; background: var(--panel); font-weight: 600; cursor: pointer;">
            ${portOptions}
          </select>
          ${(summary.isForeignPort || currentName.toUpperCase().includes('DIME') || currentName.toUpperCase().includes('US') || currentName.toUpperCase().includes('OFFSHORE')) ? `
            <span id="main-fx-badge" style="background: var(--up-soft); color: var(--up-4); border: 1px solid var(--up-line-2); border-radius: 6px; padding: 6px 12px; font-size: 12.5px; font-weight: 800; display: inline-flex; align-items: center; gap: 4px;">
              ${this.formatFxLabel(summary.liveFxRate || 33.49)}
            </span>
            <button id="btn-refresh-fx" title="อัปเดตอัตราแลกเปลี่ยน" style="background: var(--up-soft); border: 1px solid var(--up-line-2); color: var(--up-4); padding: 6px 10px; border-radius: 6px; font-size: 12.5px; font-weight: 800; cursor: pointer;">↻</button>
          ` : ''}

          <button id="btn-sync-quotes" style="background: var(--panel); border: 1px solid var(--accent-bright); color: var(--accent); padding: 7px 14px; border-radius: 6px; font-size: 12.5px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">🔄 อัปเดตราคาตลาด</button>
          ${this.lastSyncFailures.length > 0 ? `
            <button id="btn-retry-failed-quotes" style="background: var(--warn-soft); border: 1px solid var(--warn-4); color: var(--warn-3); padding: 7px 14px; border-radius: 6px; font-size: 12.5px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">🔁 ลองใหม่ ${this.lastSyncFailures.length} รายการที่ดึงไม่ได้</button>
          ` : ''}
          <button id="btn-edit-port" style="background: var(--panel); border: 1px solid var(--line-2); color: var(--txt-mid); padding: 7px 14px; border-radius: 6px; font-size: 12.5px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">✏️ แก้ไขพอร์ต</button>
          <button id="btn-export-json" style="background: var(--panel); border: 1px solid var(--line-2); color: var(--txt-mid); padding: 7px 14px; border-radius: 6px; font-size: 12.5px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">📤 ส่งออก JSON</button>
          <label style="background: var(--panel); border: 1px solid var(--line-2); color: var(--txt-mid); padding: 7px 14px; border-radius: 6px; font-size: 12.5px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; margin: 0;">
            📥 นำเข้า JSON
            <input type="file" id="file-import-json" accept=".json" style="display: none;">
          </label>
          <button id="btn-open-buy-modal" style="background: var(--up-2); color: var(--on-accent); border: none; padding: 7px 14px; border-radius: 6px; font-size: 12.5px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; margin-left: auto;">➕ ซื้อสินทรัพย์เพิ่ม</button>
        </div>

        <!-- 4 กล่องสรุปสถิติจัดแถวเดียว (ยุบการ์ดสรุปใบใหญ่: ยอดตลาด+ค่าเทียบอยู่กล่องที่ 2 พร้อม วันนี้/เมื่อวานนี้) -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(215px, 1fr)); gap: 10px; margin-bottom: 18px; align-items: stretch;">
          <!-- กล่องที่ 1: ต้นทุนรวม -->
          <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 12px 15px; display: flex; flex-direction: column;">
            <div style="font-size: 10.5px; color: var(--txt-muted); font-weight: 700; letter-spacing: 0.3px; margin-bottom: 3px;">ต้นทุนรวม (Cost Basis)</div>
            <div style="font-size: 19px; font-weight: 900; color: var(--txt-strong);">${costBig}</div>
            <div style="border-top: 1px dashed var(--line); margin-top: auto; padding-top: 7px; display: flex; flex-direction: column; gap: 6px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; font-size: 11px;">
                <span style="color: var(--txt-muted);">${costSub}</span>
                <strong style="color: var(--up-2);">${rightCostSub}</strong>
              </div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <div style="flex: 1 1 auto; min-width: 60px; height: 6px; background: var(--line); border-radius: 3px; overflow: hidden;">
                  <div style="width: ${portTargetPct}%; height: 100%; background: linear-gradient(90deg, var(--accent), var(--up-3)); border-radius: 3px;"></div>
                </div>
                <strong style="font-size: 10.5px; font-weight: 800; color: var(--accent); white-space: nowrap;">${maskNum(targetPctText)}</strong>
              </div>
            </div>
          </div>

          <!-- กล่องที่ 2: มูลค่าตลาด + เปลี่ยนแปลง วันนี้ / เมื่อวานนี้ -->
          <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 12px 15px; display: flex; flex-direction: column;">
            <div style="font-size: 10.5px; color: var(--txt-muted); font-weight: 700; letter-spacing: 0.3px; margin-bottom: 3px;">มูลค่าตลาด (Market Value)</div>
            <div style="font-size: 19px; font-weight: 900; color: var(--txt-strong);">${mktBig}</div>
            <div style="font-size: 11px; font-weight: 700; color: var(--txt-muted); margin-top: 2px;">${mktAlt}</div>
            <div style="border-top: 1px dashed var(--line); margin-top: 7px; padding-top: 7px; display: flex; flex-direction: column; gap: 4px;">
              ${miniDeltaRowHtml('วันนี้', deltas.today)}
              ${miniDeltaRowHtml('เมื่อวานนี้', deltas.yesterday)}
            </div>
          </div>

          <!-- กล่องที่ 3: กำไร / ขาดทุนที่ยังไม่เกิดขึ้น -->
          <div style="background: var(--panel); border: 1px solid ${isProfit ? 'var(--up-line)' : 'var(--down-line)'}; border-radius: 12px; padding: 12px 15px; display: flex; flex-direction: column;">
            <div style="font-size: 10.5px; color: var(--txt-muted); font-weight: 700; letter-spacing: 0.3px; margin-bottom: 3px;">กำไร / ขาดทุนที่ยังไม่เกิดขึ้น</div>
            <div style="font-size: 19px; font-weight: 900; color: ${isProfit ? 'var(--up)' : 'var(--down)'};">${unplBig}</div>
            <div style="border-top: 1px dashed ${isProfit ? 'var(--up-line)' : 'var(--down-line)'}; margin-top: auto; padding-top: 7px; display: flex; justify-content: space-between; align-items: baseline; font-size: 11px;">
              <span style="color: var(--txt-muted);">${unplSub}</span>
              <strong style="color: var(--up);">${rightUnplSub}</strong>
            </div>
          </div>

          <!-- กล่องที่ 4: ผลตอบแทนรวม (%) -->
          <div style="background: var(--panel); border: 1px solid ${isProfit ? 'var(--up-line)' : 'var(--down-line)'}; border-radius: 12px; padding: 12px 15px; display: flex; flex-direction: column;">
            <div style="font-size: 10.5px; color: var(--txt-muted); font-weight: 700; letter-spacing: 0.3px; margin-bottom: 3px;">ผลตอบแทนรวม (%)</div>
            <div style="font-size: 19px; font-weight: 900; color: ${isProfit ? 'var(--up)' : 'var(--down)'};">${maskNum(`${isProfit ? '+' : ''}${summary.returnPct.toFixed(2)}%`)}</div>
            <div style="border-top: 1px dashed ${isProfit ? 'var(--up-line)' : 'var(--down-line)'}; margin-top: auto; padding-top: 7px; display: flex; justify-content: space-between; align-items: baseline; font-size: 11px;">
              <span style="color: var(--txt-muted);">กำไรรับจริงสะสม</span>
              <strong style="color: ${summary.realizedPL >= 0 ? 'var(--up)' : 'var(--down)'};">${maskNum(`${summary.realizedPL >= 0 ? '+' : ''}${formatBaht(summary.realizedPL)}`)}</strong>
            </div>
          </div>
        </div>

        ${(summary.missingQuotes || summary.estimateQuotes || summary.staleQuotes) ? `
          <div style="background:var(--warn-soft-2); border:1px solid var(--orange-line); border-radius:10px; padding:12px 14px; margin-bottom:14px; font-size:12.5px; color:var(--orange); line-height:1.7;">
            ⚠️ ราคาบางรายการยังไม่ใช่ราคาสด:
            ${summary.missingQuotes ? `<strong>${summary.missingQuotes} รายการไม่มีราคา</strong> (มูลค่าคำนวณจากทุนเฉลี่ย) · ` : ''}
            ${summary.estimateQuotes ? `<strong>${summary.estimateQuotes} รายการเป็นราคาประมาณการ</strong> · ` : ''}
            ${summary.staleQuotes ? `<strong>${summary.staleQuotes} รายการเป็นข้อมูลเก่า</strong> · ` : ''}
            กด "🔄 อัปเดตราคาตลาด" เพื่อลองดึงใหม่
          </div>
        ` : ''}

        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
            <div style="font-size: 14.5px; font-weight: 800; color: var(--txt-strong);">รายการสินทรัพย์ที่ถือครอง (${filteredHoldings.length} จาก ${summary.activeCount} รายการ)</div>
            <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
              <input type="text" id="input-holdings-search" value="${this.searchQuery}" placeholder="🔍 ค้นหา Symbol..." style="padding: 5px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 12.5px; width: 130px;">
              <div style="display: flex; gap: 3px;">
                <button class="filter-tab-btn ${this.filterCategory === 'all' ? 'active' : ''}" data-cat="all" style="padding: 4px 8px; font-size: 11.5px; border: 1px solid var(--line-2); border-radius: 4px; background: var(--panel); cursor: pointer;">ทั้งหมด</button>
                <button class="filter-tab-btn ${this.filterCategory === 'profit' ? 'active' : ''}" data-cat="profit" style="padding: 4px 8px; font-size: 11.5px; border: 1px solid var(--line-2); border-radius: 4px; background: var(--panel); color: var(--up); cursor: pointer;">🟢 กำไร</button>
                <button class="filter-tab-btn ${this.filterCategory === 'loss' ? 'active' : ''}" data-cat="loss" style="padding: 4px 8px; font-size: 11.5px; border: 1px solid var(--line-2); border-radius: 4px; background: var(--panel); color: var(--down); cursor: pointer;">🔴 ขาดทุน</button>
                <button class="filter-tab-btn ${this.filterCategory === 'fund' ? 'active' : ''}" data-cat="fund" style="padding: 4px 8px; font-size: 11.5px; border: 1px solid var(--line-2); border-radius: 4px; background: var(--panel); cursor: pointer;">🌱 กองทุน</button>
                <button class="filter-tab-btn ${this.filterCategory === 'stock' ? 'active' : ''}" data-cat="stock" style="padding: 4px 8px; font-size: 11.5px; border: 1px solid var(--line-2); border-radius: 4px; background: var(--panel); cursor: pointer;">📈 หุ้น</button>
              </div>
            </div>
          </div>
          <div style="overflow-x: auto;">
            <table class="custom-table" style="width: 100%; border-collapse: collapse; font-size: 13px;">
              <thead>
                <tr style="border-bottom: 1px solid var(--line); color: var(--txt-muted); font-size: 12px;">
                  <th style="padding: 8px 10px; text-align: left; width: 40px;">#</th>
                  <th class="sortable-th" data-col="symbol" style="padding: 8px 10px; text-align: left; cursor: pointer;">SYMBOL ${getSortArrow('symbol')}</th>
                  <th class="text-right sortable-th" data-col="shares" style="padding: 8px 10px; cursor: pointer;">จำนวน ${getSortArrow('shares')}</th>
                  <th class="text-right sortable-th" data-col="avgCost" style="padding: 8px 10px; cursor: pointer;">ราคาซื้อเฉลี่ย ${getSortArrow('avgCost')}</th>
                  <th class="text-right sortable-th" data-col="marketPrice" style="padding: 8px 10px; cursor: pointer;">ราคาปัจจุบัน / แหล่งข้อมูล ${getSortArrow('marketPrice')}</th>
                  <th class="text-right sortable-th" data-col="totalCost" style="padding: 8px 10px; cursor: pointer;">ต้นทุน ${getSortArrow('totalCost')}</th>
                  <th class="text-right sortable-th" data-col="marketValue" style="padding: 8px 10px; cursor: pointer;">มูลค่าปัจจุบัน ${getSortArrow('marketValue')}</th>
                  <th class="text-right sortable-th" data-col="dayPct" style="padding: 8px 10px; cursor: pointer;">วันนี้ % ${getSortArrow('dayPct')}</th>
                  <th class="text-right sortable-th" data-col="plPct" style="padding: 8px 10px; cursor: pointer;">กำไรสะสม % ${getSortArrow('plPct')}</th>
                  <th class="text-right sortable-th" data-col="day" style="padding: 8px 10px; cursor: pointer;">วันนี้ ${getSortArrow('day')}</th>
                  <th class="text-right sortable-th" data-col="pl" style="padding: 8px 10px; cursor: pointer;">กำไรสะสม ${getSortArrow('pl')}</th>
                  <th class="text-center" style="padding: 8px 10px; width: 80px;">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                ${tableRows || '<tr><td colspan="12" style="text-align:center; padding: 24px; color: var(--txt-faint);">ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา</td></tr>'}
              </tbody>
            </table>
          </div>
          ${pagerHtml}
        </div>
      </div>
    `;

    if (summary.activeCount > 0) {
      DailyCloseService.ensure(summary.activeHoldings, () => this.render());
    }
  },

  renderAllocation(container) {
    const TYPE_META = {
      'thai-stock': { label: 'หุ้นไทย', color: '#3b82f6' },
      'mutual-fund': { label: 'กองทุนรวม', color: '#22d3ee' },
      'foreign-stock': { label: 'หุ้นต่างประเทศ', color: '#a855f7' }
    };

    const data = getPortfolioDataHelper();
    const summary = this.calculatePortfolioDetail(data, 'ALL');
    const holdings = (summary.activeHoldings || []).filter(h => Number(h.marketValue) > 0);
    const total = holdings.reduce((sum, h) => sum + Number(h.marketValue || 0), 0);

    const formatBaht = (num) => {
      const v = Number(num || 0);
      return (v < 0 ? '-฿' : '฿') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };
    const formatUSD = (num) => '$' + Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const pctText = (v) => `${Number(v || 0).toFixed(1)}%`;
    const mask = (text) => (this.hideValues ? '•••' : text);
    const lastUpdated = summary.lastQuoteMs
      ? new Date(summary.lastQuoteMs).toLocaleString('th-TH', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
      : 'ยังไม่มีการอัปเดตราคา';

    const pageHead = `
      <div style="margin-bottom: 16px;">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; justify-content: space-between; flex-wrap: wrap;">
          <span style="display: flex; align-items: center; gap: 8px;"><span style="font-size: 18px;">🧩</span><span style="font-size: 11px; font-weight: 700; color: var(--txt-muted); letter-spacing: 0.5px;">ASSET ALLOCATION</span></span>
          <span style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 10.5px; color: var(--txt-faint);">${lastUpdated}</span>
            <button type="button" id="btn-toggle-hide-values" onclick="PortfolioModule.toggleHideValues()" title="${this.hideValues ? 'แสดงยอด' : 'ซ่อนยอด'}"
              style="background: var(--inset); border: 1px solid var(--line-2); color: var(--txt-soft); width: 26px; height: 24px; border-radius: 5px; font-size: 12px; cursor: pointer;">${this.hideValues ? '🙈' : '👁'}</button>
          </span>
        </div>
        <h1 style="margin: 0; font-size: 26px; font-weight: 900; color: var(--txt-strong);">สัดส่วนการลงทุน</h1>
        <div style="font-size: 13px; color: var(--txt-muted); margin-top: 2px;">คำนวณจาก holdings ที่ถืออยู่จริง × ราคาล่าสุดในแอป · ทุกพอร์ตรวมกัน</div>
      </div>`;

    if (!holdings.length) {
      container.innerHTML = `
        <div class="portfolio-container" style="padding-bottom: 30px;">
          ${pageHead}
          <div style="background: var(--panel); border: 1px dashed var(--line-2); border-radius: 12px; padding: 40px 20px; text-align: center; color: var(--txt-muted); font-size: 13px;">
            ยังไม่มีหลักทรัพย์ที่ถืออยู่ในพอร์ต — เพิ่มรายการซื้อในหน้า “รายการถือครอง” ก่อน
          </div>
        </div>`;
      return;
    }

    const groups = Object.keys(TYPE_META).map(key => {
      const value = holdings
        .filter(h => h.assetType === key)
        .reduce((sum, h) => sum + h.marketValue, 0);
      return { key, label: TYPE_META[key].label, color: TYPE_META[key].color, value, count: holdings.filter(h => h.assetType === key).length };
    }).filter(g => g.value > 0).sort((a, b) => b.value - a.value);

    const usdValue = holdings.filter(h => h.assetType === 'foreign-stock').reduce((sum, h) => sum + h.marketValue, 0);
    const thbValue = total - usdValue;

    const portRows = this.getSortedPortfolios(data).map(p => {
      const pid = p.id || p.portfolioId;
      const pSummary = this.calculatePortfolioDetail(data, pid);
      return { name: p.name || pid, value: pSummary.marketValue || 0, count: pSummary.activeCount || 0 };
    }).filter(p => p.value > 0).sort((a, b) => b.value - a.value);
    const portTotal = portRows.reduce((sum, p) => sum + p.value, 0);

    const sorted = [...holdings].sort((a, b) => b.marketValue - a.marketValue);
    const top10Value = sorted.slice(0, 10).reduce((sum, h) => sum + h.marketValue, 0);
    const usableQuotes = summary.liveQuotes + summary.staleQuotes;

    const stops = [];
    let acc = 0;
    groups.forEach(g => {
      const pct = (g.value / total) * 100;
      stops.push(`${g.color} ${acc.toFixed(2)}% ${(acc + pct).toFixed(2)}%`);
      acc += pct;
    });

    const legendRow = (color, label, sub, value, pct) => `
      <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
        <span style="width: 10px; height: 10px; background: ${color}; border-radius: 50%; flex-shrink: 0; box-shadow: 0 0 8px ${color};"></span>
        <div style="min-width: 0; flex: 1 1 auto;">
          <div style="font-size: 12.5px; font-weight: 700; color: var(--txt-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${this.esc(label)}</div>
          <div style="font-size: 11.5px; color: var(--txt-muted); margin-top: 1px;">${mask(formatBaht(value))}${sub ? ` · ${sub}` : ''}</div>
        </div>
        <strong style="font-size: 15px; font-weight: 900; color: var(--txt-strong); white-space: nowrap; letter-spacing: -0.3px;">${pctText(pct)}</strong>
      </div>`;

    const barRow = (color, label, value, pctOfTotal, sub) => `
      <div style="display: flex; flex-direction: column; gap: 5px;">
        <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 8px;">
          <span style="font-size: 12.5px; font-weight: 700; color: var(--txt-soft); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${this.esc(label)}${sub ? `<span style="font-weight: 600; color: var(--txt-muted);"> · ${sub}</span>` : ''}</span>
          <span style="font-size: 12.5px; font-weight: 800; color: var(--txt-strong); white-space: nowrap;">${mask(formatBaht(value))} <span style="color: var(--txt-muted); font-weight: 700;">${pctText(pctOfTotal)}</span></span>
        </div>
        <div style="height: 7px; background: rgba(9, 13, 38, 0.6); border-radius: 4px; overflow: hidden; border: 1px solid rgba(129, 140, 248, 0.12);">
          <div style="width: ${Math.max(0, Math.min(100, pctOfTotal))}%; height: 100%; background: ${color}; border-radius: 4px;"></div>
        </div>
      </div>`;

    const kpiBox = (label, value, sub, color) => `
      <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 12px 15px;">
        <div style="font-size: 10.5px; color: var(--txt-muted); font-weight: 700; letter-spacing: 0.3px; margin-bottom: 3px;">${label}</div>
        <div style="font-size: 19px; font-weight: 900; color: ${color || 'var(--txt-strong)'};">${value}</div>
        <div style="font-size: 11px; color: var(--txt-muted); margin-top: 2px;">${sub}</div>
      </div>`;

    const qDot = { live: '#34d399', stale: '#fbbf24', estimate: '#fb923c', missing: '#fb7185' };
    let cum = 0;
    const rowsHtml = sorted.map((h, i) => {
      const weight = (h.marketValue / total) * 100;
      cum += weight;
      const isForeign = h.assetType === 'foreign-stock';
      const meta = TYPE_META[h.assetType] || { label: h.assetType, color: 'var(--txt-muted)' };
      const name = String(h.name || '').trim();
      const showsName = name && name.toUpperCase() !== String(h.symbol || '').toUpperCase();
      const plColor = h.plPct >= 0 ? 'var(--up)' : 'var(--down)';
      return `
        <tr>
          <td style="padding: 9px 8px; color: var(--txt-faint); font-weight: 700;">${i + 1}</td>
          <td style="padding: 9px 8px;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="width: 7px; height: 7px; border-radius: 50%; background: ${qDot[h.quoteStatus] || qDot.missing}; flex-shrink: 0;" title="${this.esc(h.quoteStatus || 'missing')}"></span>
              <strong style="font-size: 13px; color: var(--accent);">${this.esc(h.symbol)}</strong>
            </div>
            ${showsName ? `<div style="font-size: 11px; color: var(--txt-muted); max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${this.esc(name)}</div>` : ''}
          </td>
          <td style="padding: 9px 8px; font-size: 12px; color: var(--txt-soft); white-space: nowrap;">${meta.label}</td>
          <td style="padding: 9px 8px; text-align: right; white-space: nowrap;">
            <div style="font-weight: 700; color: var(--txt-strong);">${mask(formatBaht(h.marketValue))}</div>
            ${isForeign && h.marketUSD != null ? `<div style="font-size: 11px; color: var(--txt-faint);">≈ ${formatUSD(h.marketUSD)}</div>` : ''}
          </td>
          <td style="padding: 9px 8px; text-align: right; white-space: nowrap;">
            <div style="display: flex; align-items: center; justify-content: flex-end; gap: 7px;">
              <div style="width: 54px; height: 6px; background: rgba(9, 13, 38, 0.6); border-radius: 3px; overflow: hidden;">
                <div style="width: ${Math.min(100, weight)}%; height: 100%; background: ${meta.color}; border-radius: 3px;"></div>
              </div>
              <strong style="font-size: 12.5px; color: var(--txt-strong); min-width: 42px;">${weight.toFixed(2)}%</strong>
            </div>
          </td>
          <td style="padding: 9px 8px; text-align: right; color: var(--txt-muted); font-weight: 700; white-space: nowrap;">${cum.toFixed(1)}%</td>
          <td style="padding: 9px 8px; text-align: right; color: ${plColor}; font-weight: 800; white-space: nowrap;">${h.plPct >= 0 ? '+' : ''}${Number(h.plPct || 0).toFixed(2)}%</td>
        </tr>`;
    }).join('');

    container.innerHTML = `
      <div class="portfolio-container" style="padding-bottom: 30px;">
        ${pageHead}

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(215px, 1fr)); gap: 10px; margin-bottom: 16px;">
          ${kpiBox('มูลค่าตลาดรวม', mask(formatBaht(total)), `${holdings.length} หลักทรัพย์`, 'var(--txt-strong)')}
          ${kpiBox('หลักทรัพย์ 10 อันดับแรก', pctText(total > 0 ? (top10Value / total) * 100 : 0), `รวม ${mask(formatBaht(top10Value))}`, 'var(--accent)')}
          ${kpiBox('มูลค่าสูงสุดรายตัว', pctText(total > 0 ? (sorted[0].marketValue / total) * 100 : 0), this.esc(sorted[0].symbol), 'var(--txt-strong)')}
          ${kpiBox('ราคาที่ใช้คำนวณ', `${usableQuotes}/${holdings.length}`, usableQuotes === holdings.length ? 'มีราคาล่าสุดครบ' : `ยังขาด ${holdings.length - usableQuotes} รายการ`, usableQuotes === holdings.length ? 'var(--up)' : 'var(--warn)')}
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; margin-bottom: 16px; align-items: stretch;">
          <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px; display: flex; flex-direction: column;">
            <div style="font-size: 14.5px; font-weight: 800; color: var(--txt-strong); margin-bottom: 14px;">🥧 ตามประเภทสินทรัพย์</div>
            <div style="display: flex; justify-content: center; margin-bottom: 16px;">
              <div style="position: relative; width: 132px; height: 132px; border-radius: 50%; background: conic-gradient(from 210deg, ${stops.join(', ')}); box-shadow: 0 0 24px rgba(59, 130, 246, 0.3);">
                <div style="position: absolute; inset: 22px; border-radius: 50%; background: #0d1437; border: 1px solid rgba(129, 140, 248, 0.25); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;">
                  <div class="pf-num-grad" style="font-size: 14px; font-weight: 900; letter-spacing: -0.3px;">${mask(total >= 1e6 ? `฿${(total / 1e6).toFixed(2)}M` : formatBaht(total))}</div>
                  <div style="font-size: 9.5px; font-weight: 700; color: var(--txt-muted);">รวมทั้งหมด</div>
                </div>
              </div>
            </div>
            <div style="display: flex; flex-direction: column; gap: 12px;">
              ${groups.map(g => legendRow(g.color, g.label, `${g.count} รายการ`, g.value, (g.value / total) * 100)).join('')}
            </div>
          </div>

          <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px; display: flex; flex-direction: column; gap: 14px;">
            <div style="font-size: 14.5px; font-weight: 800; color: var(--txt-strong);">💵 ตามสกุลเงินที่ถือ</div>
            ${barRow('#3b82f6', 'เงินบาท (THB)', thbValue, total > 0 ? (thbValue / total) * 100 : 0, 'หุ้นไทย + กองทุน')}
            ${barRow('#a855f7', 'ดอลลาร์ (USD)', usdValue, total > 0 ? (usdValue / total) * 100 : 0, 'หุ้นต่างประเทศ')}
            <div style="font-size: 11.5px; color: var(--txt-faint); line-height: 1.6; border-top: 1px dashed var(--line); padding-top: 10px; margin-top: auto;">
              มูลค่าต่างประเทศถูกแปลงเป็นบาทด้วยอัตรา ${Number(summary.liveFxRate || 33.49).toFixed(2)} เพื่อให้เทียบกันได้ในฐานเดียวกัน
            </div>
          </div>

          <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px; display: flex; flex-direction: column; gap: 13px;">
            <div style="font-size: 14.5px; font-weight: 800; color: var(--txt-strong);">💼 ตามพอร์ต</div>
            ${portRows.length ? portRows.map(p => barRow('#22d3ee', p.name, p.value, portTotal > 0 ? (p.value / portTotal) * 100 : 0, `${p.count} รายการ`)).join('') : '<div style="font-size: 12.5px; color: var(--txt-muted);">ไม่พบข้อมูลพอร์ต</div>'}
          </div>
        </div>

        <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px;">
          <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 10px;">
            <div style="font-size: 14.5px; font-weight: 800; color: var(--txt-strong);">📋 น้ำหนักรายหลักทรัพย์</div>
            <div style="font-size: 11.5px; color: var(--txt-muted);">เรียงจากมูลค่ามากไปน้อย · จุดสีหน้าสัญลักษณ์ = สถานะราคา (🟢 สด · 🟡 เก่า · 🟠 ประมาณ · 🔴 ไม่มีราคา)</div>
          </div>
          <div style="overflow-x: auto; max-height: 560px; overflow-y: auto;">
            <table style="width: 100%; border-collapse: collapse; font-size: 12.5px;">
              <thead>
                <tr style="position: sticky; top: 0; background: var(--panel); z-index: 1;">
                  <th style="text-align: left; padding: 8px; font-size: 10.5px; color: var(--txt-muted); letter-spacing: 0.3px; border-bottom: 1px solid var(--line);">#</th>
                  <th style="text-align: left; padding: 8px; font-size: 10.5px; color: var(--txt-muted); letter-spacing: 0.3px; border-bottom: 1px solid var(--line);">หลักทรัพย์</th>
                  <th style="text-align: left; padding: 8px; font-size: 10.5px; color: var(--txt-muted); letter-spacing: 0.3px; border-bottom: 1px solid var(--line);">ประเภท</th>
                  <th style="text-align: right; padding: 8px; font-size: 10.5px; color: var(--txt-muted); letter-spacing: 0.3px; border-bottom: 1px solid var(--line);">มูลค่า</th>
                  <th style="text-align: right; padding: 8px; font-size: 10.5px; color: var(--txt-muted); letter-spacing: 0.3px; border-bottom: 1px solid var(--line);">น้ำหนัก</th>
                  <th style="text-align: right; padding: 8px; font-size: 10.5px; color: var(--txt-muted); letter-spacing: 0.3px; border-bottom: 1px solid var(--line);">สะสม</th>
                  <th style="text-align: right; padding: 8px; font-size: 10.5px; color: var(--txt-muted); letter-spacing: 0.3px; border-bottom: 1px solid var(--line);">กำไร/ขาดทุน</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  performanceSheetHtml(container) {
    if (typeof PerformanceSheetService === 'undefined' || typeof ValueHistoryService === 'undefined') return '';
    const data = getPortfolioDataHelper();
    const portMap = this.getPortfolioMap(data);
    const sel = this.selectedPerfPortId || 'ALL';
    const allTrades = data.trades || [];
    const trades = allTrades.filter(t => sel === 'ALL' || t.portfolioId === sel);
    let liveFx = 33.49;
    try { liveFx = Number(JSON.parse(localStorage.getItem('wealthport:latest-usd-thb') || '{}').rate) || 33.49; } catch (e) {}
    const state = PerformanceSheetService.compute({
      trades, allTrades, portfolioId: sel,
      portLabel: sel === 'ALL' ? 'ทุกพอร์ตการลงทุน' : (portMap[sel] || sel),
      classify: (t) => this.detectAssetType(t.symbol || t.ticker || '', t.assetType, portMap[t.portfolioId] || ''),
      liveFx
    });
    PerformanceSheetService.state = state;
    PerformanceSheetService.kickFetch(trades, () => this.renderPerformanceReport(container));
    return PerformanceSheetService.renderHtml(state);
  },

  renderPerformanceReport(container) {
    const data = getPortfolioDataHelper();
    const sortedPortfolios = this.getSortedPortfolios(data);

    const targetPortId = this.selectedPerfPortId;
    const summary = this.calculatePortfolioDetail(data, targetPortId);
    const formatBaht = (num) => { const v = Number(num || 0); return (v < 0 ? '-฿' : '฿') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };

    let closedList = summary.closedPositions || [];

    const yearsSet = new Set();
    closedList.forEach(c => {
      if (c.date) {
        const yr = new Date(c.date).getFullYear();
        if (!isNaN(yr)) yearsSet.add(yr);
      }
    });
    const yearsList = Array.from(yearsSet).sort((a, b) => b - a);

    let filteredClosed = closedList.filter(c => {
      if (this.selectedPerfYear === 'ALL') return true;
      return new Date(c.date).getFullYear() === parseInt(this.selectedPerfYear);
    });

    if (this.perfFilterCategory === 'profit') {
      filteredClosed = filteredClosed.filter(c => c.realizedGain >= 0);
    } else if (this.perfFilterCategory === 'loss') {
      filteredClosed = filteredClosed.filter(c => c.realizedGain < 0);
    }

    if (this.perfSearchQuery) {
      filteredClosed = filteredClosed.filter(c => c.symbol.toLowerCase().includes(this.perfSearchQuery.toLowerCase()));
    }

    let totalRealized = 0;
    let totalWin = 0;
    let totalLoss = 0;
    let winCount = 0;
    let lossCount = 0;

    filteredClosed.forEach(c => {
      totalRealized += c.realizedGain;
      if (c.realizedGain >= 0) {
        totalWin += c.realizedGain;
        winCount++;
      } else {
        totalLoss += c.realizedGain;
        lossCount++;
      }
    });

    const totalTrades = filteredClosed.length;
    const winRatePct = totalTrades > 0 ? ((winCount / totalTrades) * 100).toFixed(1) : '0.0';
    const isRealizedPos = totalRealized >= 0;
    const totalNetGainOverall = summary.unrealizedPL + totalRealized + summary.dividends;

    let perfPortOptions = `<option value="ALL" ${this.selectedPerfPortId === 'ALL' ? 'selected' : ''}>📁 ทุกพอร์ตการลงทุน</option>`;
    sortedPortfolios.forEach(p => {
      const id = p.id || p.portfolioId;
      const name = p.name || id;
      perfPortOptions += `<option value="${id}" ${this.selectedPerfPortId === id ? 'selected' : ''}>💼 พอร์ต ${name}</option>`;
    });

    const rowsHtml = filteredClosed.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)).map((c, idx) => {
      const isPos = c.realizedGain >= 0;
      const legs = Array.isArray(c.buyLegs) ? c.buyLegs : [];
      const divs = Array.isArray(c.divLegs) ? c.divLegs : [];
      const qtyFmt = (n) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 4 });
      const legRows = legs.map(l => `
        <tr>
          <td style="padding: 3px 8px; color: var(--txt-soft);">${l.date || '-'}</td>
          <td class="text-right" style="padding: 3px 8px;">${qtyFmt(l.qty)}</td>
          <td class="text-right" style="padding: 3px 8px;">${formatBaht(l.price)}</td>
          <td class="text-right" style="padding: 3px 8px;">${formatBaht(l.cost)}</td>
        </tr>`).join('');
      const divRows = divs.map(d => `
        <tr>
          <td style="padding: 3px 8px; color: var(--txt-soft);">${d.date || '-'}</td>
          <td class="text-right" style="padding: 3px 8px; color: var(--up);">+${formatBaht(d.amount)}</td>
        </tr>`).join('');
      const totalReturn = (c.totalReturn !== undefined) ? c.totalReturn : c.realizedGain;
      const totalReturnPct = (c.totalReturnPct !== undefined) ? c.totalReturnPct : c.gainPct;
      const isTotalPos = totalReturn >= 0;

      const summaryLine = (label, value, color) => `
        <div style="display: flex; justify-content: space-between; gap: 12px; padding: 2px 0; font-size: 12px;">
          <span style="color: var(--txt-muted);">${label}</span>
          <strong style="color: ${color || 'var(--txt-strong)'}; font-variant-numeric: tabular-nums;">${value}</strong>
        </div>`;

      return `
        <tr style="border-bottom: 1px solid var(--line-soft);">
          <td style="padding: 10px 12px; white-space: nowrap; font-variant-numeric: tabular-nums;">${c.date || '-'}</td>
          <td style="padding: 10px 12px;">
            <strong style="color: var(--txt-strong);">${c.symbol}</strong>
            <button type="button" class="btn-perf-detail" data-target="perf-detail-${idx}" style="margin-left: 8px; background: var(--inset); border: 1px solid var(--line-2); color: var(--accent-3); border-radius: 6px; padding: 2px 8px; font-size: 11px; cursor: pointer;">▸ รายละเอียด</button>
          </td>
          <td style="padding: 10px 12px; color: var(--txt-soft);">${c.portName}</td>
          <td class="text-right" style="padding: 10px 12px; font-variant-numeric: tabular-nums;">${c.shares.toLocaleString('en-US', { maximumFractionDigits: 4 })}</td>
          <td class="text-right" style="padding: 10px 12px; font-variant-numeric: tabular-nums;">${formatBaht(c.costBasis)}</td>
          <td class="text-right" style="padding: 10px 12px; font-variant-numeric: tabular-nums;">${formatBaht(c.sellValue)}</td>
          <td class="text-right" style="padding: 10px 12px; color: ${isPos ? 'var(--up)' : 'var(--down)'}; font-weight: 700; white-space: nowrap; font-variant-numeric: tabular-nums;">
            ${isPos ? '+' : ''}${formatBaht(c.realizedGain)} (${isPos ? '+' : ''}${c.gainPct.toFixed(2)}%)
          </td>
          <td class="text-center" style="padding: 10px 12px; white-space: nowrap;">
            <button class="btn-delete-sell-order" data-id="${c.id}" data-symbol="${c.symbol}" title="ลบรายการขายนี้ (คืนหุ้นกลับเข้าพอร์ต)" style="background: none; border: 1px solid var(--down-line); color: var(--down); border-radius: 6px; padding: 4px 8px; font-size: 11px; cursor: pointer;">🗑️ ลบ</button>
          </td>
        </tr>
        <tr id="perf-detail-${idx}" style="display: none; background: var(--panel-2);">
          <td colspan="8" style="padding: 12px 16px 16px 16px;">
            <div style="display: flex; flex-wrap: wrap; gap: 18px; align-items: flex-start; text-align: left;">
              <div style="min-width: 300px; flex: 1;">
                <div style="font-size: 11.5px; font-weight: 800; color: var(--txt-strong); margin-bottom: 4px;">🧾 ไม้ซื้อที่เป็นฐานต้นทุนถัวเฉลี่ย</div>
                <table style="width: 100%; border-collapse: collapse;">
                  <thead><tr style="color: var(--txt-muted); font-size: 11px; text-align: left;"><th style="padding: 2px 8px;">วันที่ซื้อ</th><th class="text-right" style="padding: 2px 8px;">จำนวน</th><th class="text-right" style="padding: 2px 8px;">ราคา/หุ้น</th><th class="text-right" style="padding: 2px 8px;">ต้นทุน</th></tr></thead>
                  <tbody style="font-size: 12px;">${legRows || '<tr><td colspan="4" style="padding: 3px 8px; color: var(--txt-faint);">ไม่มีประวัติไม้ซื้อในระบบ (รายการนำเข้าที่ไม่มีวันซื้อ)</td></tr>'}</tbody>
                </table>
              </div>
              <div style="min-width: 200px;">
                <div style="font-size: 11.5px; font-weight: 800; color: var(--txt-strong); margin-bottom: 4px;">💵 เงินปันผลระหว่างถือ</div>
                <table style="width: 100%; border-collapse: collapse;">
                  <thead><tr style="color: var(--txt-muted); font-size: 11px; text-align: left;"><th style="padding: 2px 8px;">วันที่รับ</th><th class="text-right" style="padding: 2px 8px;">จำนวนรับสุทธิ</th></tr></thead>
                  <tbody style="font-size: 12px;">${divRows || '<tr><td colspan="2" style="padding: 3px 8px; color: var(--txt-faint);">ยังไม่มีการบันทึกเงินปันผล</td></tr>'}</tbody>
                </table>
              </div>
              <div style="min-width: 250px; background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px;">
                <div style="font-size: 11.5px; font-weight: 800; color: var(--txt-strong); margin-bottom: 6px;">📊 สรุปสถานะนี้ทั้งรอบ</div>
                ${summaryLine('ต้นทุนถัวเฉลี่ยรวม', formatBaht(c.costBasis))}
                ${summaryLine(`ขายสุทธิ ${qtyFmt(c.shares)} หน่วย @ ${formatBaht(c.sellPrice || (c.sellValue / (c.shares || 1)))}`, formatBaht(c.sellValue))}
                ${summaryLine('กำไร/ขาดทุนจากราคา', `${c.realizedGain >= 0 ? '+' : ''}${formatBaht(c.realizedGain)}`, c.realizedGain >= 0 ? 'var(--up)' : 'var(--down)')}
                ${summaryLine('เงินปันผลรับ', `+${formatBaht(c.dividendTotal || 0)}`, 'var(--up)')}
                ${summaryLine('ผลตอบแทนรวม', `${isTotalPos ? '+' : ''}${formatBaht(totalReturn)} (${isTotalPos ? '+' : ''}${totalReturnPct.toFixed(2)}%)`, isTotalPos ? 'var(--up)' : 'var(--down)')}
              </div>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    container.innerHTML = `
      <div class="portfolio-container" style="width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 0 0 30px 0 !important; text-align: left;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: nowrap; gap: 14px; width: 100%;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div style="background: var(--accent-soft); color: var(--accent); width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; border-radius: 10px; font-size: 22px; flex-shrink: 0;">📈</div>
            <div style="text-align: left;">
              <div style="font-size: 11px; text-transform: uppercase; color: var(--txt-muted); font-weight: 700; letter-spacing: 0.5px;">PERFORMANCE & REALIZED JOURNAL</div>
              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: var(--txt-strong);">รายงานผลตอบแทนสะสม</h1>
                <span style="background: var(--inset); color: var(--txt-soft); padding: 2px 8px; border-radius: 6px; font-size: 12px; font-weight: 600;">${totalTrades} รายการปิดสถานะ</span>
              </div>
            </div>
          </div>
          <div style="display: flex; gap: 8px; flex-shrink: 0;">
            <select id="perf-port-filter" class="select-port-dropdown" style="padding: 7px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 12.5px; background: var(--panel); cursor: pointer;">
              ${perfPortOptions}
            </select>
            <select id="perf-year-select" class="select-port-dropdown" style="padding: 7px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 12.5px; background: var(--panel); cursor: pointer;">
              <option value="ALL" ${this.selectedPerfYear === 'ALL' ? 'selected' : ''}>📅 ทั้งหมดทุกปี</option>
              ${yearsList.map(y => `<option value="${y}" ${this.selectedPerfYear === String(y) ? 'selected' : ''}>ปี ${y}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="summary-cards-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; margin-bottom: 20px;">
          <div class="stat-card ${isRealizedPos ? 'profit' : 'loss'}" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px;">
            <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">กำไร / ขาดทุนรับจริง (Realized P/L)</div>
            <div class="card-value" style="font-size: 20px; font-weight: 900; color: ${isRealizedPos ? 'var(--up)' : 'var(--down)'};">${isRealizedPos ? '+' : ''}${formatBaht(totalRealized)}</div>
            <div class="card-subtext" style="font-size: 11px; color: var(--txt-muted); margin-top: 6px;">Win Rate: <strong>${winRatePct}%</strong> (${winCount} ชนะ / ${lossCount} แพ้)</div>
          </div>
          <div class="stat-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px;">
            <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">กำไรที่ยังไม่รับจริง (Unrealized P/L)</div>
            <div class="card-value" style="font-size: 20px; font-weight: 900; color: ${summary.unrealizedPL >= 0 ? 'var(--up)' : 'var(--down)'};">${summary.unrealizedPL >= 0 ? '+' : ''}${formatBaht(summary.unrealizedPL)}</div>
            <div class="card-subtext" style="font-size: 11px; color: var(--txt-muted); margin-top: 6px;">ผลตอบแทนพอร์ต: <strong>${summary.returnPct.toFixed(2)}%</strong></div>
          </div>
          <div class="stat-card profit" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px;">
            <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">ผลตอบแทนสุทธิรวม (Net Gain)</div>
            <div class="card-value tag-profit" style="font-size: 20px; font-weight: 900; color: var(--up);">${totalNetGainOverall >= 0 ? '+' : ''}${formatBaht(totalNetGainOverall)}</div>
            <div class="card-subtext" style="font-size: 11px; color: var(--up); margin-top: 6px;">รวมปันผลสะสม: <strong>+${formatBaht(summary.dividends)}</strong></div>
          </div>
        </div>

        ${this.performanceSheetHtml(container)}

        <div class="holdings-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px;">
          <div class="holdings-card-header" style="margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <h3 style="margin: 0; font-size: 15px; font-weight: 700; color: var(--txt-strong);">📜 บันทึกประวัติการขายทำกำไร / ขาดทุน (Realized Positions)</h3>
            <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
              <input type="text" id="input-perf-search" value="${this.perfSearchQuery}" placeholder="🔍 ค้นหา Symbol..." style="padding: 5px 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 12.5px; width: 140px;">
              <div style="display: flex; gap: 3px;">
                <button class="perf-filter-tab-btn" data-cat="all" style="padding: 4px 10px; font-size: 12px; border: 1px solid var(--line-2); border-radius: 4px; background: ${this.perfFilterCategory === 'all' ? 'var(--accent)' : 'var(--panel)'}; color: ${this.perfFilterCategory === 'all' ? 'var(--on-accent)' : 'var(--txt-soft)'}; cursor: pointer;">ทั้งหมด</button>
                <button class="perf-filter-tab-btn" data-cat="profit" style="padding: 4px 10px; font-size: 12px; border: 1px solid var(--line-2); border-radius: 4px; background: ${this.perfFilterCategory === 'profit' ? 'var(--up-2)' : 'var(--panel)'}; color: ${this.perfFilterCategory === 'profit' ? 'var(--on-accent)' : 'var(--up)'}; cursor: pointer;">🟢 กำไร</button>
                <button class="perf-filter-tab-btn" data-cat="loss" style="padding: 4px 10px; font-size: 12px; border: 1px solid var(--line-2); border-radius: 4px; background: ${this.perfFilterCategory === 'loss' ? 'var(--down)' : 'var(--panel)'}; color: ${this.perfFilterCategory === 'loss' ? 'var(--on-accent)' : 'var(--down)'}; cursor: pointer;">🔴 ขาดทุน</button>
              </div>
            </div>
          </div>
          <div style="overflow-x: auto; max-height: 480px;">
            <table class="custom-table" style="width: 100%; border-collapse: collapse; font-size: 13px;">
              <thead>
                <tr style="border-bottom: 2px solid var(--line); color: var(--txt-muted); font-size: 12px;">
                  <th style="padding: 10px 12px; text-align: left; white-space: nowrap;">วันที่ขาย</th>
                  <th style="padding: 10px 12px; text-align: left;">SYMBOL</th>
                  <th style="padding: 10px 12px; text-align: left;">พอร์ต</th>
                  <th class="text-right" style="padding: 10px 12px;">จำนวนหน่วย</th>
                  <th class="text-right" style="padding: 10px 12px;">ต้นทุนรวม</th>
                  <th class="text-right" style="padding: 10px 12px;">มูลค่าขายสุทธิ</th>
                  <th class="text-right" style="padding: 10px 12px;">กำไร / ขาดทุนรับจริง</th>
                  <th class="text-center" style="padding: 10px 12px; width: 60px;">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml || '<tr><td colspan="8" style="text-align:center; padding: 24px; color: var(--txt-faint);">ไม่พบประวัติการปิดสถานะขายในเงื่อนไขที่เลือก</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

    renderDividendTracker(container) {
    this.divSummarySortKey = this.divSummarySortKey || 'amount';
    this.divSummarySortAsc = this.divSummarySortAsc ?? false;
    this.divYieldViewMode = this.divYieldViewMode || 'current'; // 'current' หรือ 'lot'

    const data = getPortfolioDataHelper();
    const portMap = this.getPortfolioMap(data);
    const trades = data.trades || [];

    const cachedFx = JSON.parse(localStorage.getItem('wealthport:latest-usd-thb') || '{}');
    const liveFxRate = cachedFx.rate || 33.49;
    const formatBaht = (num) => { const v = Number(num || 0); return (v < 0 ? '-฿' : '฿') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    const formatNum = (num) => Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

    let combinedDividends = [];

    // 1. ดึงปันผลจากประวัติการเทรดในระบบพอร์ต (ถ้ามี)
    trades.filter(t => String(t.side || t.type || '').toLowerCase() === 'dividend').forEach(t => {
      const sym = (t.symbol || t.ticker || '').trim().toUpperCase();
      const pName = portMap[t.portfolioId] || '';
      const isForeign = this.detectAssetType(sym, t.assetType, pName) === 'foreign-stock';
      const effectiveFx = isForeign ? (parseFloat(t.fxRate) || liveFxRate) : 1;
      const netAmountTHB = parseFloat(t.netAmount || (t.quantity * t.price) || t.price || 0) * effectiveFx;

      combinedDividends.push({
        id: t.id || 'trade-' + Math.random(),
        date: t.tradeDate || t.date || '2026-03-31',
        symbol: sym,
        portfolioId: t.portfolioId || 'ALL',
        portName: pName || 'พอร์ตทั่วไป',
        amount: netAmountTHB,
        grossAmount: netAmountTHB / 0.9,
        taxWithheld: (netAmountTHB / 0.9) * 0.1
      });
    });

    // 2. ดึงปันผลอัตโนมัติจาก "บันทึกรายรับรายจ่าย (Cashflow)"
    try {
      // ทุกบทบาทอ่านคีย์มาตรฐานเดียวกัน (DataScope จะชี้ไปซองของผู้ที่ล็อกอิน)
      let rawCf = null;

      rawCf = localStorage.getItem('family-finance:cashflow:v2')
           || localStorage.getItem('family-finance:cashflow:v1')
           || localStorage.getItem('family-finance-db')
           || localStorage.getItem('transactions');

      if (rawCf) {
        const parsedCf = JSON.parse(rawCf);
        const cfList = Array.isArray(parsedCf.transactions) ? parsedCf.transactions : (Array.isArray(parsedCf) ? parsedCf : []);

        cfList.forEach(tx => {
          const type = String(tx.type || '').trim();
          const cat = String(tx.category || tx.subCategory || '').trim();
          const isIncome = (type === 'รายรับ' || type === 'income');
          const isDiv = (cat === 'เงินปันผล' || cat.includes('ปันผล'));

          if (isIncome && isDiv) {
            const detailStr = String(tx.detail || tx.note || tx.description || '').trim();
            const cleanSym = detailStr.replace(/\.BK$/i, '').trim();

            if (cleanSym) {
              const netAmount = parseFloat(tx.amount || 0);
              if (netAmount > 0) {
                // ค้นหาโดยใช้ normalizeCleanSymbol
                const matchTrade = trades.find(tr => normalizeCleanSymbol(tr.symbol) === normalizeCleanSymbol(cleanSym));
                const assignedPortId = matchTrade ? matchTrade.portfolioId : 'ALL';
                const assignedPortName = portMap[assignedPortId] || (tx.account || 'พอร์ตทั่วไป');

                combinedDividends.push({
                  id: tx.id || 'cf-div-' + Math.random(),
                  date: tx.date || '',
                  symbol: cleanSym, // คงชื่อเดิมไว้แสดงผล
                  portfolioId: assignedPortId,
                  portName: assignedPortName,
                  amount: netAmount,
                  grossAmount: netAmount / 0.9,
                  taxWithheld: (netAmount / 0.9) * 0.1,
                  fromCashflow: true
                });
              }
            }
          }
        });
      }
    } catch (cfErr) {
      console.warn('Error reading cashflow dividends:', cfErr);
    }

    let portFilteredDividends = combinedDividends.filter(item => {
      if (this.selectedDivPortId === 'ALL') return true;
      return item.portfolioId === this.selectedDivPortId;
    });

    const yearsSet = new Set();
    portFilteredDividends.forEach(t => {
      if (t.date) {
        const yr = new Date(t.date).getFullYear();
        if (!isNaN(yr)) yearsSet.add(yr);
      }
    });
    const yearsList = Array.from(yearsSet).sort((a, b) => b - a);
    const activeYearStr = this.selectedDivYear === 'ALL' ? (yearsList[0] ? String(yearsList[0]) : '2026') : this.selectedDivYear;

    const finalFiltered = portFilteredDividends.filter(t => {
      if (this.selectedDivYear === 'ALL') return true;
      return new Date(t.date).getFullYear() === parseInt(this.selectedDivYear);
    });

    const monthlyTotals = Array(12).fill(0);
    portFilteredDividends.forEach(t => {
      if (t.date) {
        const d = new Date(t.date);
        if (d.getFullYear() === parseInt(activeYearStr)) {
          const m = d.getMonth();
          if (m >= 0 && m < 12) monthlyTotals[m] += t.amount;
        }
      }
    });

    const maxMonthVal = Math.max(...monthlyTotals, 1);
    const monthNames = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

    let totalDivAmount = 0;
    let totalGrossAmount = 0;
    let totalTaxWithheld = 0;
    const assetDivMap = {};

    portFilteredDividends.forEach(t => {
      totalDivAmount += t.amount;
      totalGrossAmount += (t.grossAmount || t.amount);
      totalTaxWithheld += (t.taxWithheld || (t.amount * 0.1));

      if (!assetDivMap[t.symbol]) {
        assetDivMap[t.symbol] = { symbol: t.symbol, totalAmount: 0, count: 0, portName: t.portName };
      }
      assetDivMap[t.symbol].totalAmount += t.amount;
      assetDivMap[t.symbol].count += 1;
    });

    const estimatedTaxCredit = (totalGrossAmount * 0.8) * (20 / 80);
    const topDivAssets = Object.values(assetDivMap).sort((a, b) => b.totalAmount - a.totalAmount);
    const sortedPortfolios = this.getSortedPortfolios(data);

    let divPortOptions = `<option value="ALL" ${this.selectedDivPortId === 'ALL' ? 'selected' : ''}>📁 ทุกพอร์ตการลงทุน</option>`;
    sortedPortfolios.forEach(p => {
      const id = p.id || p.portfolioId;
      divPortOptions += `<option value="${id}" ${this.selectedDivPortId === id ? 'selected' : ''}>💼 พอร์ต ${p.name || id}</option>`;
    });

    const monthlyBarsHtml = monthNames.map((mName, idx) => {
      const val = monthlyTotals[idx];
      const hPct = Math.round((val / maxMonthVal) * 100);
      return `
        <div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 140px; min-width: 32px;">
          <div style="font-size: 10px; color: ${val > 0 ? 'var(--up)' : 'var(--txt-faint)'}; font-weight: 700; margin-bottom: 4px;">${val > 0 ? formatNum(val) : ''}</div>
          <div style="width: 100%; max-width: 24px; background: var(--line); height: 100px; border-radius: 4px; display: flex; align-items: flex-end; overflow: hidden;">
            <div style="width: 100%; height: ${Math.max(val > 0 ? 8 : 0, hPct)}%; background: ${val > 0 ? 'linear-gradient(180deg, var(--up-3) 0%, var(--up-2) 100%)' : 'var(--line-2)'}; border-radius: 4px;"></div>
          </div>
          <div style="font-size: 11px; margin-top: 8px; color: var(--txt-muted);">${mName}</div>
        </div>
      `;
    }).join('');

    const summary = this.calculatePortfolioDetail(data, 'ALL');

    // 1. ฟังก์ชันคำนวณ Cost Yield จากประวัติไม้ซื้อจริง เทียบกับวันที่ปันผลเข้า
    const calculateRunningYieldForSymbol = (sym, totalDivAmt) => {
      const cleanTarget = normalizeCleanSymbol(sym);

      // ดึงไม้ซื้อทั้งหมดของหุ้นตัวนี้จาก trades เรียงตามวันที่
      const buyTrades = (trades || [])
        .filter(t => normalizeCleanSymbol(t.symbol) === cleanTarget && String(t.side || t.type || '').toLowerCase() === 'buy')
        .sort((a, b) => new Date(a.tradeDate || a.date || 0) - new Date(b.tradeDate || b.date || 0));

      // ดึงรายการปันผลทั้งหมดของหุ้นตัวนี้ เรียงตามวันที่
      const divEvents = portFilteredDividends
        .filter(d => normalizeCleanSymbol(d.symbol) === cleanTarget)
        .sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));

      // ถ้าไม่มีประวัติไม้ซื้อในระบบ trades เลย ให้คิดแบบเดิมสำรองไว้
      if (buyTrades.length === 0) {
        const matched = (summary.activeHoldings || []).find(h => normalizeCleanSymbol(h.symbol) === cleanTarget);
        return matched && matched.totalCost > 0 ? (totalDivAmt / matched.totalCost) * 100 : 0;
      }

      let runningYieldTotal = 0;

      // วนลูปคำนวณปันผลทีละงวด
      divEvents.forEach(div => {
      const divDate = new Date(div.date || 0);

      // หาต้นทุนสะสม ณ วันที่เกิดปันผล
      let costAtThatTime = buyTrades
        .filter(b => new Date(b.tradeDate || b.date || 0) <= divDate)
        .reduce((sum, b) => {
          const q = parseFloat(b.quantity ?? b.shares ?? 0) || 0;
          const p = parseFloat(b.price ?? 0) || 0;
          const f = parseFloat(b.fee ?? 0) || 0;
          return sum + (q * p) + f;
        }, 0);

      // ถ้าไม่พบไม้ซื้อก่อนหน้า หรือซื้อครบแล้ว ให้ใช้ต้นทุนรวมปัจจุบันเป็นฐาน
      if (costAtThatTime <= 0) {
        const matched = (summary.activeHoldings || []).find(h => normalizeCleanSymbol(h.symbol) === cleanTarget);
        costAtThatTime = matched && matched.totalCost > 0 ? matched.totalCost : 0;
      }

      if (costAtThatTime > 0) {
        runningYieldTotal += (parseFloat(div.amount || 0) / costAtThatTime) * 100;
      }
    });

      return runningYieldTotal;
    };

    // 2. นำไปแสดงผลในตารางสรุปปันผล (รองรับปุ่มสลับ Current / Lot)
  const isLotMode = this.divYieldViewMode === 'lot';

  const enrichedAssets = topDivAssets.map(item => {
    const matchedHolding = (summary.activeHoldings || []).find(
      h => normalizeCleanSymbol(h.symbol) === normalizeCleanSymbol(item.symbol)
    );
    // หุ้นที่ขายหมดแล้วไม่มีต้นทุนคงเหลือ ใช้ต้นทุนของสถานะที่ปิดไปแล้วเป็นฐานแทน ไม่งั้นคอลัมน์นี้ขึ้น "-" ทั้งที่รับปันผลจริง
    const closedCostBasis = (summary.closedPositions || [])
      .filter(c => normalizeCleanSymbol(c.symbol) === normalizeCleanSymbol(item.symbol))
      .reduce((s, c) => s + (parseFloat(c.costBasis) || 0), 0);
    const isClosedPosition = !matchedHolding && closedCostBasis > 0;
    const currentCostBasis = matchedHolding ? matchedHolding.totalCost : closedCostBasis;

    // คำนวณแบบต้นทุนปัจจุบัน
    const currentYieldVal = currentCostBasis > 0 ? ((item.totalAmount / 0.9) / currentCostBasis) * 100 : -1;
    // คำนวณแบบรอบเงินจริง
    const lotYieldVal = calculateRunningYieldForSymbol(item.symbol, item.totalAmount);

    // เลือกว่าจะแสดงค่าไหนตามปุ่มที่กดเลือก
    const activeCostYieldVal = isLotMode 
      ? (lotYieldVal > 0 ? lotYieldVal : currentYieldVal) 
      : currentYieldVal;

    return {
      ...item,
      cleanSymbol: item.symbol.replace(/\.BK$/i, ''),
      costBasis: currentCostBasis,
      isClosedPosition,
      currentYieldVal,
      lotYieldVal,
      costYieldVal: activeCostYieldVal
    };
  });

    // 2. จัดเรียง (Sort) ตามเงื่อนไขที่เลือก
    enrichedAssets.sort((a, b) => {
      const isAsc = this.divSummarySortAsc;
      if (this.divSummarySortKey === 'yield') {
        return isAsc ? a.costYieldVal - b.costYieldVal : b.costYieldVal - a.costYieldVal;
      } else if (this.divSummarySortKey === 'symbol') {
        return isAsc ? a.cleanSymbol.localeCompare(b.cleanSymbol) : b.cleanSymbol.localeCompare(a.cleanSymbol);
      } else if (this.divSummarySortKey === 'count') {
        return isAsc ? a.count - b.count : b.count - a.count;
      } else {
        return isAsc ? a.totalAmount - b.totalAmount : b.totalAmount - a.totalAmount;
      }
    });

    // 3. สร้างแถวแสดงผลตาราง
    const assetTableRows = enrichedAssets.map((item, idx) => {
      const costYieldText = item.costYieldVal >= 0
        ? item.costYieldVal.toFixed(2) + '%' + (item.isClosedPosition ? '<span title="ปิดสถานะไปแล้ว คำนวณจากต้นทุนของสถานะที่ปิด">†</span>' : '')
        : '-';
      return `
        <tr>
          <td style="text-align: center; padding: 8px 6px;"><strong>${idx + 1}</strong></td>
          <td style="padding: 8px 8px;"><strong style="color: var(--txt-strong);">${item.cleanSymbol}</strong></td>
          <td style="padding: 8px 8px; color: var(--txt-soft);">${item.portName}</td>
          <td class="text-right" style="padding: 8px 8px;">${item.count} ครั้ง</td>
          <td class="text-right" style="padding: 8px 8px;"><strong style="color: var(--up);">+${formatBaht(item.totalAmount)}</strong></td>
          <td class="text-right" style="padding: 8px 8px;"><strong style="color: var(--accent); background: var(--accent-softer); padding: 2px 6px; border-radius: 4px; border: 1px solid var(--accent-line);">${costYieldText}</strong></td>
        </tr>
      `;
    }).join('');

    const historyRows = finalFiltered.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)).map(t => `
      <tr>
        <td style="white-space: nowrap;">${t.date}</td>
        <td><strong>${(t.symbol || '').replace(/\.BK$/i, '')}</strong></td>
        <td>${t.portName}</td>
        <td class="text-right" style="color: var(--txt-muted);">${formatBaht(t.grossAmount || t.amount)}</td>
        <td class="text-right" style="color: var(--down);">-${formatBaht(Math.abs(t.taxWithheld || 0))}</td>
        <td class="text-right" style="color: var(--up); font-weight: 700;">+${formatBaht(t.amount)}</td>
      </tr>
    `).join('');

    container.innerHTML = `
      <div class="portfolio-container" style="width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 0 0 30px 0 !important; text-align: left;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 14px; width: 100%;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div style="background: var(--accent-soft); color: var(--accent); width: 44px; height: 44px; display: flex; align-items: center; justify-content: border-radius: 10px; font-size: 22px; flex-shrink: 0;">💵</div>
            <div style="text-align: left;">
              <div style="font-size: 11px; text-transform: uppercase; color: var(--txt-muted); font-weight: 700; letter-spacing: 0.5px;">DIVIDEND CASH FLOW & TAX CREDIT</div>
              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: var(--txt-strong);">รายงานเงินปันผลจริง & เครดิตภาษี</h1>
                <span style="background: var(--inset); color: var(--txt-soft); padding: 2px 8px; border-radius: 6px; font-size: 12px; font-weight: 600;">${portFilteredDividends.length} รายการรับเงิน</span>
              </div>
            </div>
          </div>
          <div style="display: flex; gap: 8px; flex-shrink: 0; flex-wrap: wrap; justify-content: flex-end;">
            <select id="div-port-filter" class="select-port-dropdown" style="padding: 7px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 12.5px;">${divPortOptions}</select>
            <select id="div-year-select" class="select-port-dropdown" style="padding: 7px 12px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 12.5px;">
              <option value="ALL" ${this.selectedDivYear === 'ALL' ? 'selected' : ''}>📅 ทั้งหมดทุกปี</option>
              ${yearsList.map(y => `<option value="${y}" ${this.selectedDivYear === String(y) ? 'selected' : ''}>ปี ${y}</option>`).join('')}
            </select>
            <button class="btn-soft" id="btn-div-backfill" title="ดึงปันผลจาก Yahoo ที่ยังไม่มีในประวัติของพอร์ตที่เลือก" style="background: var(--accent-soft); color: var(--accent); border: 1px solid var(--accent-line); font-weight: 700; padding: 7px 14px; border-radius: 6px; font-size: 12.5px; cursor: pointer;">🔄 เติมปันผลย้อนหลัง</button>
            <button class="btn-soft" id="btn-open-add-div" style="background: var(--up-3); color: var(--on-accent); border: none; font-weight: 700; padding: 7px 14px; border-radius: 6px; font-size: 12.5px; cursor: pointer;">➕ บันทึกปันผล</button>
          </div>
        </div>

        <div class="summary-cards-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; margin-bottom: 20px;">
          <div class="stat-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px;">
            <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">💵 ปันผลสุทธิรับจริง (Net Dividend)</div>
            <div class="card-value" style="font-size: 20px; font-weight: 900; color: var(--up);">+${formatBaht(totalDivAmount)}</div>
            <div class="card-subtext" style="font-size: 11px; color: var(--txt-muted); margin-top: 6px;">ยอดรวมก่อนหักภาษี: <strong>${formatBaht(totalGrossAmount)}</strong></div>
          </div>
          <div class="stat-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px;">
            <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">🏛️ ภาษีหัก ณ ที่จ่าย 10% (Withholding Tax)</div>
            <div class="card-value" style="font-size: 20px; font-weight: 900; color: var(--down);">-${formatBaht(Math.abs(totalTaxWithheld))}</div>
            <div class="card-subtext" style="font-size: 11px; color: var(--txt-muted); margin-top: 6px;">หักนำส่งกรมสรรพากรแล้ว</div>
          </div>
          <div class="stat-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px;">
            <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">🧾 สิทธิเครดิตภาษีเงินปันผล (ประมาณการ)</div>
            <div class="card-value" style="font-size: 20px; font-weight: 900; color: var(--accent);">+${formatBaht(estimatedTaxCredit)}</div>
            <div class="card-subtext" style="font-size: 11px; color: var(--accent); margin-top: 6px;">ขอคืนได้ในการยื่น ภ.ง.ด.90 (ฐาน 20%)</div>
          </div>
          <div class="stat-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px;">
            <div class="card-label" style="font-size: 11.5px; color: var(--txt-muted); margin-bottom: 6px; font-weight: 600;">🎯 รายการสร้างกระแสเงินสด</div>
            <div class="card-value" style="font-size: 20px; font-weight: 900; color: var(--txt-strong);">${topDivAssets.length} ตัว</div>
            <div class="card-subtext" style="font-size: 11px; color: var(--up); margin-top: 6px;">ตัวจ่ายสูงสุด: <strong>${topDivAssets[0]?.symbol || '-'}</strong></div>
          </div>
        </div>

        <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 20px 24px; margin-bottom: 20px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
            <div>
              <h3 style="margin: 0; font-size: 15px; font-weight: 700; color: var(--txt-strong);">📅 แผนภูมิกระแสเงินสดปันผลรายเดือน ประจำปี ${activeYearStr}</h3>
              <div style="font-size: 12px; color: var(--txt-muted); margin-top: 2px;">แสดงยอดเงินปันผลสุทธิที่ได้รับจริงในแต่ละเดือน (บาท)</div>
            </div>
            <div style="font-size: 13px; font-weight: 700; color: var(--up); background: var(--up-soft); padding: 4px 10px; border-radius: 6px;">เฉลี่ย ฿${formatNum(totalDivAmount / 12)} / เดือน</div>
          </div>
          <div style="display: flex; gap: 8px; justify-content: space-between; align-items: flex-end; padding-top: 10px; border-bottom: 1px solid var(--line-soft); padding-bottom: 12px;">
            ${monthlyBarsHtml}
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 18px;">
          <div class="holdings-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px;">
            <div class="holdings-card-header" style="margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
              <div>
                <h3 style="margin: 0; font-size: 15px; font-weight: 700; color: var(--txt-strong);">🏆 สรุปยอดเงินปันผลสะสมรายตัว (${topDivAssets.length} ตัว)</h3>
                <div style="font-size: 11.5px; color: var(--txt-muted); margin-top: 2px;">
                  โหมด: <strong style="color: ${isLotMode ? 'var(--up)' : 'var(--accent)'};">${isLotMode ? '🌱 รอบเงินจริง (Lot Yield)' : '💼 ต้นทุนปัจจุบัน (Current Cost)'}</strong>
                </div>
              </div>
              <div style="display: flex; gap: 4px; background: var(--inset); padding: 3px; border-radius: 6px;">
                <button type="button" onclick="PortfolioModule.divYieldViewMode='current'; PortfolioModule.render();" style="border: none; padding: 4px 10px; font-size: 11.5px; font-weight: 700; border-radius: 4px; cursor: pointer; background: ${!isLotMode ? 'var(--panel)' : 'transparent'}; color: ${!isLotMode ? 'var(--accent)' : 'var(--txt-muted)'};">💼 ต้นทุนปัจจุบัน</button>
                <button type="button" onclick="PortfolioModule.divYieldViewMode='lot'; PortfolioModule.render();" style="border: none; padding: 4px 10px; font-size: 11.5px; font-weight: 700; border-radius: 4px; cursor: pointer; background: ${isLotMode ? 'var(--panel)' : 'transparent'}; color: ${isLotMode ? 'var(--up)' : 'var(--txt-muted)'};">🌱 รอบเงินจริง</button>
              </div>
            </div>
            <div style="overflow-x: auto; max-height: 420px;">
              <table class="custom-table" style="width: 100%; border-collapse: collapse; font-size: 13px;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--line); color: var(--txt-muted); font-size: 12px; user-select: none;">
                    <th style="width: 35px; text-align: center; padding: 8px 6px;">#</th>
                    <th id="th-sort-sym" onclick="window.sortDivTable('symbol')" style="padding: 8px 8px; text-align: left; cursor: pointer;">SYMBOL</th>
                    <th style="padding: 8px 8px; text-align: left;">พอร์ต</th>
                    <th id="th-sort-count" onclick="window.sortDivTable('count')" class="text-right" style="padding: 8px 8px; cursor: pointer;">จำนวนครั้ง</th>
                    <th id="th-sort-amount" onclick="window.sortDivTable('amount')" class="text-right" style="padding: 8px 8px; color: var(--up); cursor: pointer;">เงินปันผลรวม</th>
                    <th id="th-sort-yield" onclick="window.sortDivTable('yield')" class="text-right" style="padding: 8px 8px; color: var(--accent); cursor: pointer;">Cost Yield (%) ↕</th>
                  </tr>
                  </thead>
                <tbody>${assetTableRows || '<tr><td colspan="6" style="text-align:center; padding: 20px; color: var(--txt-faint);">ไม่พบข้อมูลปันผลในเงื่อนไขที่เลือก</td></tr>'}</tbody>
              </table>
              <div style="padding: 6px 8px 0; font-size: 11px; color: var(--txt-faint);">† สถานะนี้ปิดไปแล้ว (ขายหมดพอร์ต) Cost Yield จึงคิดจากต้นทุนของสถานะที่ปิด</div>
            </div>
          </div>
          <div class="holdings-card" style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px;">
            <div class="holdings-card-header" style="margin-bottom: 12px;"><h3 style="margin: 0; font-size: 15px; font-weight: 700; color: var(--txt-strong);">📜 ประวัติรายการรับเงินปันผล (${finalFiltered.length} รายการ)</h3></div>
            <div style="overflow-x: auto; max-height: 420px;">
              <table class="custom-table" style="width: 100%; min-width: 520px; border-collapse: collapse; font-size: 13px;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--line); color: var(--txt-muted); font-size: 12px;">
                    <th style="padding: 8px 10px; text-align: left; white-space: nowrap;">วันที่รับ</th>
                    <th style="padding: 8px 10px; text-align: left; white-space: nowrap;">SYMBOL</th>
                    <th style="padding: 8px 10px; text-align: left; white-space: nowrap;">พอร์ต</th>
                    <th class="text-right" style="padding: 8px 10px; white-space: nowrap;">ยอดก่อนหัก</th>
                    <th class="text-right" style="padding: 8px 10px; color: var(--down); white-space: nowrap;">หัก 10%</th>
                    <th class="text-right" style="padding: 8px 10px; color: var(--up); white-space: nowrap;">รับสุทธิ</th>
                  </tr>
                </thead>
                <tbody>${historyRows || '<tr><td colspan="6" style="text-align:center; padding: 20px; color: var(--txt-faint);">ไม่พบรายการในปีที่เลือก</td></tr>'}</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  // === เติมปันผลย้อนหลังอัตโนมัติ (Yahoo Finance) ===
  async backfillDividends(btnEl) {
    if (this._divBackfillRunning) return;
    if (this.selectedDivPortId === 'ALL') {
      alert('กรุณาเลือกพอร์ตที่ต้องการก่อนกด "เติมปันผลย้อนหลัง" (ใช้ช่องกรองพอร์ตด้านบน)');
      return;
    }
    if (typeof supabaseClient === 'undefined' || !supabaseClient || typeof supabaseClient.from !== 'function') {
      alert('ต้องเชื่อมต่อฐานข้อมูล (Supabase) ก่อน จึงจะดึงข้อมูลปันผลจาก Yahoo ได้');
      return;
    }

    const originalText = btnEl ? btnEl.textContent : '';
    this._divBackfillRunning = true;
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = '⏳ กำลังดึงข้อมูล...'; }

    try {
      const data = getPortfolioDataHelper();
      if (!data || !Array.isArray(data.trades)) { alert('ไม่พบข้อมูลพอร์ตในเครื่อง'); return; }
      const port = (data.portfolios || []).find(p => p.id === this.selectedDivPortId);
      if (!port) { alert('ไม่พบพอร์ตที่เลือก'); return; }
      const portMap = this.getPortfolioMap(data) || {};
      const portName = portMap[port.id] || port.name || 'พอร์ตที่เลือก';
      const portTrades = data.trades.filter(t => t.portfolioId === port.id && t.symbol);

      // รวมข้อมูลหลักทรัพย์ที่ถืออยู่ในพอร์ตนี้ (เฉพาะที่มีรายการซื้อ)
      const holdingInfo = {};
      portTrades.forEach(t => {
        const sym = normalizeCleanSymbol(t.symbol);
        if (!sym) return;
        const info = holdingInfo[sym] || (holdingInfo[sym] = { symbol: sym, stockName: '', assetType: '', hasBuy: false });
        if (t.stockName) info.stockName = t.stockName;
        if (t.assetType) info.assetType = t.assetType;
        if (String(t.side || '').toLowerCase() === 'buy') info.hasBuy = true;
      });
      const quoteCache = getQuoteCacheHelper();
      Object.keys(holdingInfo).forEach(sym => {
        const info = holdingInfo[sym];
        const cached = quoteCache['foreign-stock|' + sym] || quoteCache['us-stock|' + sym];
        if (!info.stockName && cached && cached.name) info.stockName = cached.name;
        if (!info.stockName) info.stockName = sym;
        if (!info.assetType) info.assetType = 'foreign-stock';
      });
      const symbols = Object.keys(holdingInfo).filter(s => holdingInfo[s].hasBuy);
      if (!symbols.length) { alert('พอร์ตนี้ยังไม่มีรายการซื้อหุ้น/ETF ต่างประเทศ'); return; }

      // สถานะการถือครองรายวัน (ไม่นับ split/ปันผล เพราะแถวเทรดถูกปรับ split ไว้แล้ว)
      const timelines = {};
      symbols.forEach(sym => { timelines[sym] = []; });
      portTrades.forEach(t => {
        const sym = normalizeCleanSymbol(t.symbol);
        if (!timelines[sym]) return;
        const side = String(t.side || '').toLowerCase();
        if (side !== 'buy' && side !== 'sell') return;
        const day = String(t.tradeDate || '').slice(0, 10);
        const qty = Number(t.quantity) || 0;
        if (!day || !qty) return;
        timelines[sym].push({ day, qty: side === 'buy' ? qty : -qty });
      });
      Object.keys(timelines).forEach(sym => timelines[sym].sort((a, b) => a.day.localeCompare(b.day)));
      const sharesAt = (sym, day) => (timelines[sym] || []).reduce((acc, ev) => (ev.day <= day ? acc + ev.qty : acc), 0);

      // ปันผลที่บันทึกไว้แล้ว + ปันผลที่อยู่ใน cashflow (กันบันทึกซ้ำ)
      const recorded = portTrades.filter(t => String(t.side || '').toLowerCase() === 'dividend').map(t => ({
        sym: normalizeCleanSymbol(t.symbol),
        day: String(t.tradeDate || '').slice(0, 10),
        usd: parseFloat(t.netAmount) || (parseFloat(t.quantity) * parseFloat(t.price) || 0),
        used: false
      }));
      const cashflowDivs = this.collectCashflowDividends();
      const dayDiff = (a, b) => Math.round((new Date(a) - new Date(b)) / 86400000);

      const marketRows = await this.fetchYahooDividendRows(symbols);
      if (!marketRows.length) { alert('ไม่พบข้อมูลปันผลจาก Yahoo สำหรับหุ้นในพอร์ตนี้'); return; }
      const fxPoints = await this.fetchDividendFxHistory();
      let latestRate = 0;
      try { latestRate = Number(JSON.parse(localStorage.getItem('wealthport:latest-usd-thb') || '{}').rate); } catch (fxErr) { latestRate = 0; }
      const fallbackFx = fxPoints.length
        ? fxPoints[fxPoints.length - 1].close
        : (latestRate > 20 && latestRate < 60 ? latestRate : 33.49);
      const today = new Date().toISOString().slice(0, 10);

      const rowsToAdd = [];
      const perSym = {};
      marketRows.forEach(m => {
        const sym = m.symbol;
        const info = holdingInfo[sym];
        if (!info || !timelines[sym] || !timelines[sym].length) return;
        if (m.exDate > today) return;
        const firstBuyEvent = timelines[sym].find(ev => ev.qty > 0);
        if (!firstBuyEvent || m.exDate < firstBuyEvent.day) return;
        const shares = sharesAt(sym, m.exDate);
        if (shares <= 1e-6) return;
        const expectedUSD = shares * Number(m.amount);
        if (!(expectedUSD > 0)) return;

        // มีรายการใน cashflow แล้ว → ถือว่าบันทึกแล้ว
        const cfHit = cashflowDivs.some(c => c.sym === sym && Math.abs(dayDiff(c.day, m.exDate)) <= 60);
        if (cfHit) return;

        // หาแถวปันผลในประวัติที่ตรงกับรอบ ex-date นี้ (วันจ่ายอาจช้ากว่าวัน ex-date ถึง ~2.5 เดือน)
        const cands = recorded.filter(r => !r.used && r.sym === sym &&
          dayDiff(r.day, m.exDate) >= -15 && dayDiff(r.day, m.exDate) <= 75);
        cands.sort((a, b) => Math.abs(dayDiff(a.day, m.exDate)) - Math.abs(dayDiff(b.day, m.exDate)));
        let matched = null;
        for (const c of cands) {
          if (Math.abs(c.usd - expectedUSD) <= Math.max(0.12, expectedUSD * 0.35)) { matched = c; break; }
        }
        if (matched) { matched.used = true; return; }

        const fx = this.lookupDividendFx(fxPoints, m.exDate, fallbackFx);
        rowsToAdd.push({
          id: 'divfill-' + sym + '-' + m.exDate,
          portfolioId: port.id,
          symbol: sym,
          assetType: 'foreign-stock',
          stockName: info.stockName || sym,
          side: 'dividend',
          quantity: Number(shares.toFixed(6)),
          price: Number(Number(m.amount).toFixed(4)),
          fxRate: Number(Number(fx).toFixed(4)),
          tradeDate: m.exDate,
          fee: 0,
          splitRatio: 1,
          note: 'เติมปันผลย้อนหลังอัตโนมัติ (Yahoo Finance)',
          updatedAt: new Date().toISOString()
        });
        const agg = perSym[sym] || (perSym[sym] = { n: 0, usd: 0, thb: 0 });
        agg.n++;
        agg.usd += expectedUSD;
        agg.thb += expectedUSD * fx;
      });

      if (!rowsToAdd.length) {
        alert('ปันผลของพอร์ต "' + portName + '" ครบถ้วนแล้ว ไม่มีรายการที่ต้องเติม');
        return;
      }

      const totalUSD = rowsToAdd.reduce((a, r) => a + r.quantity * r.price, 0);
      const totalTHB = rowsToAdd.reduce((a, r) => a + r.quantity * r.price * r.fxRate, 0);
      const symKeys = Object.keys(perSym).sort((a, b) => perSym[b].usd - perSym[a].usd);
      const preview = symKeys.slice(0, 8).map(s => '• ' + s + ' ' + perSym[s].n + ' ครั้ง $' + perSym[s].usd.toFixed(2)).join('\n');
      const more = symKeys.length > 8 ? '\n…และอีก ' + (symKeys.length - 8) + ' หลักทรัพย์' : '';
      if (!confirm('พบปันผลที่ยังไม่ได้บันทึก ' + rowsToAdd.length + ' รายการ ในพอร์ต "' + portName + '"\n' +
        'รวม $' + totalUSD.toFixed(2) + ' ≈ ฿' + totalTHB.toFixed(2) + '\n\n' + preview + more + '\n\nต้องการเติมเข้าประวัติหรือไม่?')) {
        return;
      }

      const latest = getPortfolioDataHelper();
      if (!latest || !Array.isArray(latest.trades)) { alert('อ่านข้อมูลพอร์ตซ้ำไม่สำเร็จ — ยกเลิกเพื่อความปลอดภัย'); return; }
      const ids = new Set(latest.trades.map(t => t.id));
      const sigOf = t => [t.portfolioId, normalizeCleanSymbol(t.symbol), String(t.side || '').toLowerCase(),
        String(t.tradeDate || '').slice(0, 10), (Number(t.quantity) || 0).toFixed(6), (Number(t.price) || 0).toFixed(4)].join('|');
      const divSigs = new Set(latest.trades.filter(t => String(t.side || '').toLowerCase() === 'dividend').map(sigOf));
      let added = 0, skipped = 0, addUSD = 0, addTHB = 0;
      rowsToAdd.forEach(r => {
        if (ids.has(r.id) || divSigs.has(sigOf(r))) { skipped++; return; }
        latest.trades.push(r);
        ids.add(r.id);
        divSigs.add(sigOf(r));
        added++;
        addUSD += r.quantity * r.price;
        addTHB += r.quantity * r.price * r.fxRate;
      });
      if (!added) { alert('ไม่ได้เพิ่มรายการใหม่ (มีอยู่แล้ว ' + skipped + ' รายการ)'); return; }

      savePortfolioDataHelper(latest);
      if (typeof window !== 'undefined' && typeof window.triggerCloudSync === 'function') {
        try { window.triggerCloudSync(); } catch (syncErr) { console.warn('Cloud sync error:', syncErr); }
      }
      alert('เติมปันผลเรียบร้อย ' + added + ' รายการ' + (skipped ? ' (ข้ามที่มีอยู่แล้ว ' + skipped + ')' : '') +
        '\nรวม $' + addUSD.toFixed(2) + ' ≈ ฿' + addTHB.toFixed(2));
      this.lastSyncFailures = [];
      this.render();
    } catch (err) {
      console.error('Dividend backfill failed:', err);
      alert('เติมปันผลไม่สำเร็จ: ' + (err && err.message ? err.message : err));
    } finally {
      this._divBackfillRunning = false;
      if (btnEl && btnEl.isConnected) { btnEl.disabled = false; btnEl.textContent = originalText; }
    }
  },

  async fetchYahooDividendRows(symbols) {
    const out = [];
    if (!symbols || !symbols.length) return out;
    const uniq = Array.from(new Set(symbols.map(s => String(s).toUpperCase())));
    const { data: secRows, error: secErr } = await supabaseClient
      .from('securities')
      .select('security_id,symbol')
      .in('symbol', uniq);
    if (secErr) throw new Error('โหลดรายชื่อหลักทรัพย์ไม่สำเร็จ: ' + secErr.message);
    const symById = {};
    const ids = [];
    (secRows || []).forEach(r => {
      if (!r || !r.security_id || !r.symbol) return;
      symById[r.security_id] = String(r.symbol).toUpperCase();
      ids.push(r.security_id);
    });
    if (!ids.length) return out;

    const pageSize = 1000;
    for (let page = 0; page < 6; page++) {
      const { data: rows, error } = await supabaseClient
        .from('dividends')
        .select('security_id,kind,amount_per_share,currency,ex_date')
        .in('security_id', ids)
        .eq('source_code', 'yahoo')
        .not('ex_date', 'is', null)
        .order('id', { ascending: true })
        .range(page * pageSize, page * pageSize + pageSize - 1);
      if (error) throw new Error('โหลดข้อมูลปันผลไม่สำเร็จ: ' + error.message);
      if (!rows || !rows.length) break;
      rows.forEach(r => {
        if (!r || !r.security_id) return;
        const sym = symById[r.security_id];
        if (!sym) return;
        if (r.kind === 'capital_return') return;
        const exDate = String(r.ex_date || '').slice(0, 10);
        const amount = Number(r.amount_per_share);
        const cur = String(r.currency || '').toUpperCase();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(exDate) || !(amount > 0)) return;
        if (cur && cur !== 'USD') return;
        out.push({ symbol: sym, exDate, amount });
      });
      if (rows.length < pageSize) break;
    }
    return out;
  },

  async fetchDividendFxHistory() {
    const cacheKey = 'wealthport:div-fx5y-cache:v1';
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) {
        const cached = JSON.parse(raw);
        if (cached && Array.isArray(cached.points) && cached.points.length &&
            Date.now() - (cached.fetchedAt || 0) < 24 * 60 * 60 * 1000) {
          return cached.points;
        }
      }
    } catch (e) { /* cache เพี้ยน — ดึงใหม่ */ }

    const base = (typeof QuoteSyncService !== 'undefined' && typeof QuoteSyncService.getApiBaseUrl === 'function')
      ? QuoteSyncService.getApiBaseUrl() : 'https://wealthport.onrender.com';
    const url = base + '/api/chart?symbol=THB%3DX&assetType=foreign-stock&range=5y&interval=1d';
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 20000) : null;
    try {
      const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const points = (Array.isArray(json && json.points) ? json.points : [])
        .map(p => ({ day: String(p && p.time || '').slice(0, 10), close: Number(p && p.close) }))
        .filter(p => /^\d{4}-\d{2}-\d{2}$/.test(p.day) && p.close > 0)
        .sort((a, b) => a.day.localeCompare(b.day));
      if (points.length) {
        try { localStorage.setItem(cacheKey, JSON.stringify({ fetchedAt: Date.now(), points })); } catch (e) { /* เก็บแคชไม่ได้ก็ไม่เป็นไร */ }
      }
      return points;
    } catch (e) {
      console.warn('โหลดอัตราแลกเปลี่ยนย้อนหลังไม่สำเร็จ ใช้ค่าโดยประมาณแทน:', e && e.message);
      return [];
    } finally {
      if (timer) clearTimeout(timer);
    }
  },

  lookupDividendFx(points, day, fallback) {
    if (!points || !points.length) return Number(fallback) || 33.49;
    let lo = 0, hi = points.length - 1, best = null;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (points[mid].day <= day) { best = points[mid]; lo = mid + 1; } else { hi = mid - 1; }
    }
    return (best || points[0]).close;
  },

  collectCashflowDividends() {
    const out = [];
    try {
      const raw = localStorage.getItem('family-finance:cashflow:v2')
        || localStorage.getItem('family-finance:cashflow:v1')
        || localStorage.getItem('family-finance-db')
        || localStorage.getItem('transactions');
      if (!raw) return out;
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed && parsed.transactions) ? parsed.transactions : (Array.isArray(parsed) ? parsed : []);
      list.forEach(tx => {
        const type = String(tx && tx.type || '').trim();
        const cat = String(tx && (tx.category || tx.subCategory) || '').trim();
        if (!(type === 'รายรับ' || type === 'income') || !cat.includes('ปันผล')) return;
        const detail = String(tx.detail || tx.note || tx.description || '').trim();
        const sym = normalizeCleanSymbol(detail);
        if (!sym) return;
        out.push({ sym, day: String(tx.date || '').slice(0, 10) });
      });
    } catch (e) {
      console.warn('อ่านปันผลจาก cashflow ไม่สำเร็จ:', e);
    }
    return out;
  },

  renderTechnicalCharts(container) {
    const data = getPortfolioDataHelper();
    const summary = this.calculatePortfolioDetail(data, 'ALL');
    const activeHoldings = summary.activeHoldings || [];
    const quotes = getQuoteCacheHelper();

    const datalistOptions = activeHoldings.map(h => {
      const clean = (h.symbol || '').replace('.BK', '').toUpperCase();
      return `<option value="${clean}">${h.stockName || clean} (${h.assetType === 'mutual-fund' ? 'กองทุน' : 'หุ้น'})</option>`;
    }).join('');

    const rawSym = this.currentChartSymbol.replace('BKK:', '').replace('NASDAQ:', '').replace('NYSE:', '').replace('SET:', '').replace('FUND:', '');
    const isFund = this.currentChartSymbol.startsWith('FUND:');
    const isThai = this.currentChartSymbol.startsWith('SET:') || this.currentChartSymbol.startsWith('BKK:') || rawSym.endsWith('.BK');
    const cleanSym = rawSym.replace('.BK', '');
    const currencySign = (isThai || isFund) ? '฿' : '$';

    const chartAssetType = isThai ? 'thai-stock' : isFund ? 'mutual-fund' : 'foreign-stock';
    const q = this.findQuote(quotes, isThai ? `${cleanSym}.BK` : cleanSym, chartAssetType) || {};

    const holdingMatch = activeHoldings.find(h => h.symbol.replace(/\.BK$/i, '').toUpperCase() === cleanSym);
    const preset = getStockPreset(cleanSym, chartAssetType) || {};

    // ราคา: ใช้ราคาที่ดึงได้จริงก่อน ถ้าไม่มีจึงใช้ราคาในพอร์ต และติดป้ายให้ชัดว่าไม่ใช่ราคาสด
    let price = parseFloat(q.price || 0);
    let priceSource = q.isEstimate ? 'ราคาประมาณการ' : (q.stale ? 'ข้อมูลเก่า' : (q.source || ''));
    if (!(price > 0) && holdingMatch) {
      price = parseFloat(holdingMatch.marketPrice || holdingMatch.priceUSD || 0) || 0;
      priceSource = 'ราคาในพอร์ต (ทุนเฉลี่ย)';
    }
    const hasPrice = price > 0;
    const priceDisplay = hasPrice ? `${currencySign}${price.toFixed(isFund ? 4 : 2)}` : '—';

    // เปลี่ยนราคาวันนี้: คำนวณเฉพาะเมื่อมี previousClose จริงจากแหล่งข้อมูล
    const prevClose = parseFloat(q.previousClose || q.prevClose || 0);
    const hasChange = hasPrice && prevClose > 0;
    const change = hasChange ? price - prevClose : 0;
    const changePct = hasChange ? (change / prevClose) * 100 : 0;
    const isBullish = change >= 0;

    // High/Low ใช้เฉพาะข้อมูลจริง — ไม่สังเคราะห์ขึ้นมาเอง
    const high = parseFloat(q.high || q.dayHigh || 0);
    const low = parseFloat(q.low || q.dayLow || 0);
    const hasRange = high > 0 && low > 0 && high >= low;
    const pivot = hasRange ? (high + low + price) / 3 : 0;
    const r1 = hasRange ? (2 * pivot) - low : 0;
    const r2 = hasRange ? pivot + (high - low) : 0;
    const s1 = hasRange ? (2 * pivot) - high : 0;
    const s2 = hasRange ? pivot - (high - low) : 0;

    const dataTimeStr = q.updatedAt
      ? new Date(q.updatedAt).toLocaleString('th-TH', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
      : '';

    // ปันผล: คิดจาก yield ในฐานข้อมูลเท่านั้น (dividendRate จาก API หน่วยไม่ตรงกับ DPS)
    const yieldPct = Number(preset.yield) || 0;
    const dps = (hasPrice && yieldPct > 0) ? (price * yieldPct / 100) : 0;

    // คำนวณพอร์ตของคุณ
    let portStatusHtml = '';
    if (holdingMatch) {
      const avgCostDisplay = isThai || isFund ? holdingMatch.avgCost : (holdingMatch.avgCostUSD || holdingMatch.avgCost);
      const diffCost = price - avgCostDisplay;
      const profitLossTHB = holdingMatch.shares * diffCost * (isThai ? 1 : (summary.liveFxRate || 33.49));
      const pnlPct = avgCostDisplay > 0 ? (diffCost / avgCostDisplay) * 100 : 0;
      const isGain = pnlPct >= 0;

      portStatusHtml = `
        <div style="background: var(--up-soft-2); border: 1.5px solid var(--up-line-3); border-radius: 8px; padding: 12px; margin-bottom: 10px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span style="color: var(--up-5); font-weight: 800; font-size: 12.5px;">💼 สถานะในพอร์ตของคุณ</span>
            <strong style="color: ${isGain ? 'var(--up)' : 'var(--down)'}; font-size: 13px; font-weight: 900;">${isGain ? '+' : ''}${pnlPct.toFixed(2)}%</strong>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 12px; color: var(--txt-mid); margin-bottom: 4px;">
            <span>ถือครอง: <strong>${holdingMatch.shares.toLocaleString('en-US')} ${isFund ? 'หน่วย' : 'หุ้น'}</strong></span>
            <span>ทุนเฉลี่ย: <strong>${currencySign}${avgCostDisplay.toFixed(isFund ? 4 : 2)}</strong></span>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 12px; color: var(--txt-soft); border-top: 1px dashed var(--up-line); padding-top: 4px;">
            <span>กำไรสุทธิ:</span>
            <strong style="color: ${isGain ? 'var(--up)' : 'var(--down)'};">${isGain ? '+' : '-'}${currencySign}${Math.abs(profitLossTHB).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="portfolio-container" style="padding-bottom: 30px;">
        
        <!-- Header Bar: ค้นหา + ตัวกรองครบ 4 ช่อง ตาม Mockup รูปที่ 1 & 3 -->
        <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 16px 20px; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
          <div style="display: flex; gap: 12px; align-items: flex-end; flex-wrap: wrap;">
            <div style="flex: 2; min-width: 200px;">
              <label style="display: block; font-size: 11.5px; font-weight: 700; color: var(--txt-muted); margin-bottom: 4px;">สัญลักษณ์</label>
              <div style="display: flex; gap: 8px;">
                <input type="text" id="input-chart-symbol" list="portfolio-stocks-datalist" value="${cleanSym}" placeholder="เช่น ALLY, PTT" style="flex: 1; height: 38px; padding: 0 12px; border: 1.5px solid var(--line-2); border-radius: 6px; font-size: 14px; text-transform: uppercase; font-weight: 800; outline: none;">
                <datalist id="portfolio-stocks-datalist">${datalistOptions}</datalist>
                <button id="btn-submit-analyze" style="height: 38px; padding: 0 18px; border-radius: 6px; border: none; background: var(--teal); color: var(--on-accent); font-weight: 800; font-size: 13.5px; cursor: pointer;">วิเคราะห์</button>
              </div>
            </div>
            
            <div style="flex: 1.2; min-width: 140px;">
              <label style="display: block; font-size: 11.5px; font-weight: 700; color: var(--txt-muted); margin-bottom: 4px;">ประเภท</label>
              <select id="select-chart-market-type" style="width: 100%; height: 38px; padding: 0 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px; font-weight: 600; background: var(--panel); cursor: pointer;">
                <option value="TH" ${isThai ? 'selected' : ''}>หุ้นไทย (SET)</option>
                <option value="US" ${(!isThai && !isFund) ? 'selected' : ''}>หุ้นต่างประเทศ (US)</option>
                <option value="FUND" ${isFund ? 'selected' : ''}>กองทุนรวม (Fund)</option>
              </select>
            </div>

            <div style="flex: 1; min-width: 110px;">
              <label style="display: block; font-size: 11.5px; font-weight: 700; color: var(--txt-muted); margin-bottom: 4px;">ช่วงเวลา</label>
              <select id="select-chart-timeframe" style="width: 100%; height: 38px; padding: 0 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px; font-weight: 600; background: var(--panel); cursor: pointer;">
                <option value="1M">1 เดือน</option>
                <option value="6M">6 เดือน</option>
                <option value="1Y">1 ปี</option>
                <option value="2Y" selected>2 ปี</option>
                <option value="5Y">5 ปี</option>
              </select>
            </div>

            <div style="flex: 1; min-width: 110px;">
              <label style="display: block; font-size: 11.5px; font-weight: 700; color: var(--txt-muted); margin-bottom: 4px;">รูปแบบ</label>
              <select id="select-chart-style" style="width: 100%; height: 38px; padding: 0 10px; border: 1px solid var(--line-2); border-radius: 6px; font-size: 13px; font-weight: 600; background: var(--panel); cursor: pointer;">
                <option value="candles" selected>แท่งเทียน</option>
                <option value="line">เส้น (Line)</option>
                <option value="area">พื้นที่ (Area)</option>
              </select>
            </div>
          </div>
        </div>

        <!-- เนื้อหาหลัก 2 ฝั่ง: ซ้ายกราฟ + ขวา 3 การ์ด -->
        <div style="display: grid; grid-template-columns: 2.2fr 1fr; gap: 20px; align-items: start;">
          
          <!-- ฝั่งซ้าย: ข้อมูลราคา + กราฟ -->
          <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 22px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
              <div>
                <div style="font-size: 12px; color: var(--accent); font-weight: 700; text-transform: uppercase;">กราฟเทคนิค</div>
                <div style="display: flex; align-items: baseline; gap: 8px; margin-top: 2px;">
                  <h1 style="margin: 0; font-size: 28px; font-weight: 900; color: var(--txt-strong);">${cleanSym}</h1>
                  <span style="font-size: 13.5px; color: var(--txt-muted); font-weight: 600;">${preset.sector || holdingMatch?.stockName || cleanSym}</span>
                </div>
              </div>
              <div style="text-align: right;">
                <div style="font-size: 28px; font-weight: 900; color: var(--txt-strong); line-height: 1;">${priceDisplay}</div>
                <div style="font-size: 13px; font-weight: 700; color: ${isBullish ? 'var(--up)' : 'var(--down)'}; margin-top: 4px;">
                  ${hasChange ? `${isBullish ? '+' : ''}${change.toFixed(2)} (${isBullish ? '+' : ''}${changePct.toFixed(2)}%) วันนี้` : '<span style="color:var(--txt-faint); font-weight:600;">ไม่มีข้อมูลราคาปิดก่อนหน้า</span>'}
                </div>
              </div>
            </div>

            <div style="display: flex; justify-content: space-between; font-size: 11.5px; color: var(--txt-faint); border-top: 1px solid var(--line-soft); padding-top: 8px; margin-bottom: 16px;">
              <span>ข้อมูล: ${dataTimeStr ? `อัปเดตล่าสุด ${dataTimeStr}` : 'ยังไม่มีข้อมูลราคา'}${priceSource ? ` · ${priceSource}` : ''}</span>
              <span>กำลังแสดงข้อมูล${isThai ? 'หุ้นไทย' : isFund ? 'กองทุน' : 'หุ้นสหรัฐ'}: ${cleanSym}</span>
            </div>

            <div id="chart-viewport-box" style="height: 580px; min-height: 580px; border-radius: 10px; overflow: hidden; border: 1px solid var(--line);">
  <div id="tradingview_chart_container" style="width: 100%; height: 100%; min-height: 580px;"></div>
</div>
          </div>

          <!-- ฝั่งขวา: 3 การ์ดข้อมูลอิสระ (Market Snapshot, แนวรับแนวต้าน, สัญญาณเทคนิค) -->
          <div style="display: flex; flex-direction: column; gap: 16px;">
            
            <!-- การ์ด 1: Market Snapshot -->
            <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
              <div style="font-size: 11.5px; font-weight: 700; color: var(--txt-muted); text-transform: uppercase;">Market Snapshot</div>
              <h2 style="margin: 4px 0 12px 0; font-size: 20px; font-weight: 900; color: var(--orange);">${cleanSym}</h2>
              
              <div style="background: var(--panel-2); border: 1px solid var(--line); border-radius: 8px; padding: 10px 14px; margin-bottom: 10px;">
                <div style="font-size: 11px; color: var(--txt-muted);">ราคาล่าสุด</div>
                <div style="font-size: 22px; font-weight: 900; color: var(--txt-strong);">${priceDisplay}</div>
              </div>

              <div style="background: var(--panel-2); border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 11px; color: var(--txt-muted);">สถานะ:</span>
                <span style="width: 10px; height: 10px; border-radius: 50%; background: ${hasChange ? (isBullish ? 'var(--up)' : 'var(--down)') : 'var(--line-2)'}; display: inline-block;"></span>
                <strong style="font-size: 12.5px; color: ${hasChange ? (isBullish ? 'var(--up)' : 'var(--down)') : 'var(--txt-muted)'};">${hasChange ? `${isThai ? 'หุ้นไทย' : 'สินทรัพย์'} (${isBullish ? 'บวกวันนี้' : 'ย่อตัววันนี้'})` : 'ยังไม่มีข้อมูลเปลี่ยนแปลงรายวัน'}</strong>
              </div>
              <div style="text-align: right; font-size: 10.5px; color: var(--txt-faint); margin-top: 8px;">TradingView + ราคาอ้างอิงจากระบบ</div>
            </div>

            <!-- การ์ด 2: แนวรับ / แนวต้าน -->
            <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
              <div style="font-size: 13px; font-weight: 800; color: var(--txt-strong); margin-bottom: 10px;">แนวรับ / แนวต้าน</div>
              ${hasRange ? `
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 6px;">
                <div style="background: var(--down-soft); border: 1px solid var(--down-line); border-radius: 8px; padding: 8px 10px;">
                  <div style="font-size: 11px; font-weight: 700; color: var(--down); margin-bottom: 4px;">แนวต้าน (Resistance)</div>
                  <div style="display: flex; justify-content: space-between; font-size: 11.5px; color: var(--txt-soft);"><span>R2:</span><b>${currencySign}${r2.toFixed(2)}</b></div>
                  <div style="display: flex; justify-content: space-between; font-size: 11.5px; color: var(--txt-soft);"><span>R1:</span><b>${currencySign}${r1.toFixed(2)}</b></div>
                </div>
                <div style="background: var(--up-soft-2); border: 1px solid var(--up-line); border-radius: 8px; padding: 8px 10px;">
                  <div style="font-size: 11px; font-weight: 700; color: var(--up); margin-bottom: 4px;">แนวรับ (Support)</div>
                  <div style="display: flex; justify-content: space-between; font-size: 11.5px; color: var(--txt-soft);"><span>S1:</span><b>${currencySign}${s1.toFixed(2)}</b></div>
                  <div style="display: flex; justify-content: space-between; font-size: 11.5px; color: var(--txt-soft);"><span>S2:</span><b>${currencySign}${s2.toFixed(2)}</b></div>
                </div>
              </div>
              <div style="text-align: right; font-size: 11px; color: var(--txt-muted);">Pivot Point: ${currencySign}${pivot.toFixed(2)}</div>
              ` : `
              <div style="background: var(--panel-2); border: 1px dashed var(--line-2); border-radius: 8px; padding: 12px; font-size: 11.5px; color: var(--txt-muted); text-align: center; line-height: 1.6;">
                แหล่งข้อมูลไม่ได้ให้ราคา High/Low ของวันนี้<br>จึงยังคำนวณแนวรับ-แนวต้านไม่ได้
              </div>
              `}
            </div>

            <!-- การ์ด 3: สัญญาณเทคนิค & พอร์ต -->
            <div style="background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 18px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
              <div style="font-size: 13px; font-weight: 800; color: var(--txt-strong); margin-bottom: 12px;">สัญญาณเทคนิค</div>
              
              ${portStatusHtml}

              <div style="background: var(--panel-2); border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; margin-bottom: 8px; font-size: 12px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                  <span style="color: var(--txt-muted);">• โมเมนตัมวันนี้:</span>
                  <strong style="color: ${hasChange ? (isBullish ? 'var(--up)' : 'var(--down)') : 'var(--txt-faint)'};">${hasChange ? (isBullish ? 'แรงซื้อหนุน' : 'มีแรงเทขาย') : 'ไม่มีข้อมูล'}</strong>
                </div>
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: var(--txt-muted);">• กรอบราคา High/Low:</span>
                  <strong style="color: var(--txt-strong);">${hasRange ? `${currencySign}${low.toFixed(2)} - ${currencySign}${high.toFixed(2)}` : '—'}</strong>
                </div>
              </div>

              <div style="background: var(--purple-soft); border: 1px solid var(--purple-line); border-radius: 8px; padding: 8px 12px; display: flex; justify-content: space-between; align-items: center; font-size: 11.5px;">
                <span style="color: var(--purple-2); font-weight: 700;">🎁 ปันผลล่าสุด:</span>
                <strong style="color: var(--txt-strong);">${dps > 0 ? `${currencySign}${dps.toFixed(isFund ? 4 : 2)}` : '—'}</strong>
                <span style="color: var(--txt-muted);">${yieldPct > 0 ? `(ประมาณจาก yield ${yieldPct}%)` : ''}</span>
              </div>
            </div>

          </div>
        </div>
      </div>
    `;

         
    const analyzeBtn = document.getElementById('btn-submit-analyze');
    const symbolInput = document.getElementById('input-chart-symbol');
    const marketTypeSelect = document.getElementById('select-chart-market-type');

    const triggerAnalyze = async () => {
      const symInput = document.getElementById('input-chart-symbol');
      const mTypeSelect = document.getElementById('select-chart-market-type');
      const raw = (symInput?.value || '').trim().toUpperCase();
      if (!raw) return;


      const mType = mTypeSelect?.value || 'TH';
      const clean = raw.replace(/\.BK$/i, '');
      let formatted = clean;
      let queryAssetType = 'thai-stock';

      if (mType === 'FUND') {
        formatted = `FUND:${clean}`;
        queryAssetType = 'mutual-fund';
      } else if (mType === 'TH') {
        formatted = `SET:${clean}`;
        queryAssetType = 'thai-stock';
      } else {
        formatted = `NASDAQ:${clean}`;
        queryAssetType = 'foreign-stock';
      }

      PortfolioModule.currentChartSymbol = formatted;

      const btn = document.getElementById('btn-submit-analyze');
      if (btn) {
        btn.textContent = 'กำลังดึง...';
        btn.disabled = true;
      }

      try {
        const querySym = (queryAssetType === 'thai-stock' && !clean.endsWith('.BK')) ? `${clean}.BK` : clean;
        await QuoteSyncService.syncSingleQuote(querySym, queryAssetType);
      } catch (err) {
        console.warn('Direct fetch quote error:', err);
      } finally {
        if (btn) {
          btn.textContent = 'วิเคราะห์';
          btn.disabled = false;
        }
        PortfolioModule.render();
      }
    };

    if (analyzeBtn) {
      analyzeBtn.onclick = (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        triggerAnalyze();
      };
    }

    if (symbolInput) {
      symbolInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          triggerAnalyze();
        }
      };
    }

    setTimeout(() => this.loadTradingViewWidget(this.currentChartSymbol), 150);
  },

  loadTradingViewWidget(symbol) {
    const container = document.getElementById('tradingview_chart_container');
    if (!container) return;

    container.innerHTML = '';
    const displaySym = symbol.replace('BKK:', '').replace('NASDAQ:', '').replace('NYSE:', '').replace('SET:', '').replace('FUND:', '');
    const isFund = symbol.startsWith('FUND:');
    const isThai = symbol.startsWith('SET:') || symbol.startsWith('BKK:') || symbol.endsWith('.BK');

    // กองทุนรวม (Fund) มี 2 ปุ่ม
    if (isFund) {
      container.innerHTML = `
        <div style="width: 100%; height: 100%; min-height: 480px; display: flex; flex-direction: column; align-items: center; justify-content: center; background: var(--panel); padding: 24px; text-align: center;">
          <div style="font-size: 40px; margin-bottom: 12px;">📊</div>
          <h2 style="font-size: 22px; color: var(--txt-strong); margin: 0 0 6px 0; font-weight: 800;">${displaySym}</h2>
          <p style="color: var(--txt-muted); font-size: 13.5px; max-width: 440px; margin: 0 0 20px 0; line-height: 1.5;">
            กองทุนรวมประกาศราคาแบบรายวัน (End of Day NAV) ไม่มีชาร์ตสดระหว่างวันบน TradingView ทั่วไป
          </p>
          <div style="display: flex; gap: 10px; flex-wrap: wrap; justify-content: center;">
            <a href="https://www.finnomena.com/fund/${encodeURIComponent(displaySym)}" target="_blank" style="display: inline-flex; align-items: center; gap: 6px; padding: 10px 18px; border-radius: 8px; background: var(--teal); color: var(--on-accent); text-decoration: none; font-weight: 700; font-size: 13.5px;">
              📈 ดูกราฟแท่งเทียน & NAV บน Finnomena ↗
            </a>
            <a href="https://www.settrade.com/th/mutualfund/quote/${encodeURIComponent(displaySym)}/overview" target="_blank" style="display: inline-flex; align-items: center; gap: 6px; padding: 10px 18px; border-radius: 8px; background: var(--panel-2); border: 1px solid var(--line-2); color: var(--txt-mid); text-decoration: none; font-weight: 700; font-size: 13.5px;">
              🏛️ ตรวจสอบราคาบน Settrade ↗
            </a>
          </div>
        </div>
      `;
      return;
    }

    // หุ้นไทย (SET) มีครบ 3 ปุ่ม ตาม Mockup รูปที่ 1 และ 3 เป๊ะ
    if (isThai) {
      container.innerHTML = `
        <div style="width: 100%; height: 100%; min-height: 480px; display: flex; flex-direction: column; align-items: center; justify-content: center; background: var(--panel); padding: 24px; text-align: center;">
          <div style="width: 54px; height: 54px; border-radius: 12px; background: var(--accent-soft); display: flex; align-items: center; justify-content: center; font-size: 28px; margin-bottom: 12px;">
            🏢
          </div>
          <h2 style="font-size: 22px; font-weight: 900; color: var(--txt-strong); margin: 0 0 6px 0;">
            ${displaySym} <span style="font-size: 12px; font-weight: 700; color: var(--accent); background: var(--accent-soft); padding: 2px 6px; border-radius: 4px;">SET</span>
          </h2>
          <p style="color: var(--txt-muted); font-size: 13px; max-width: 440px; margin: 0 0 20px 0; line-height: 1.5;">
            ตรวจสอบราคาและกราฟเทคนิคหุ้นไทยผ่านแพลตฟอร์มตลาดหลักทรัพย์ หรือเปิดดูกราฟเต็มบน TradingView
          </p>
          <div style="display: flex; gap: 10px; flex-wrap: wrap; justify-content: center;">
            <a href="https://www.settrade.com/th/equities/quote/${encodeURIComponent(displaySym)}/overview" target="_blank" style="display: inline-flex; align-items: center; gap: 6px; padding: 9px 16px; border-radius: 8px; background: var(--accent); color: var(--on-accent); text-decoration: none; font-weight: 700; font-size: 13px;">
              🏛️ ดูข้อมูลบน Settrade ↗
            </a>
            <a href="https://th.tradingview.com/chart/?symbol=SET%3A${encodeURIComponent(displaySym)}" target="_blank" style="display: inline-flex; align-items: center; gap: 6px; padding: 9px 16px; border-radius: 8px; background: var(--solid-ink); color: var(--on-ink); text-decoration: none; font-weight: 700; font-size: 13px;">
              📈 ดูกราฟเต็มบน TradingView ↗
            </a>
            <a href="https://www.finnomena.com/stock/${encodeURIComponent(displaySym)}" target="_blank" style="display: inline-flex; align-items: center; gap: 6px; padding: 9px 16px; border-radius: 8px; background: var(--up-soft-2); border: 1px solid var(--up-line); color: var(--up-5); text-decoration: none; font-weight: 700; font-size: 13px;">
              🌱 บทวิเคราะห์ Finnomena ↗
            </a>
          </div>
        </div>
      `;
      return;
    }

    // หุ้นต่างประเทศ (US) โหลดชาร์ตสด TradingView
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/tv.js';
    script.async = true;
    script.onload = () => {
      if (typeof TradingView !== 'undefined') {
        new TradingView.widget({
          "autosize": true,
          "symbol": symbol,
          "interval": "D",
          "timezone": "Asia/Bangkok",
          "theme": "light",
          "style": "1",
          "locale": "th_TH",
          "toolbar_bg": "var(--bg)",
          "enable_publishing": false,
          "allow_symbol_change": true,
          "container_id": "tradingview_chart_container",
          "studies": ["MASimple@tv-basicstudies", "RSI@tv-basicstudies"]
        });
      }
    };
    container.appendChild(script);
  },

  render() {
    let container = document.getElementById('portfolio-subview') 
                 || document.getElementById('holdings-subview')
                 || document.getElementById('portfolio-content')
                 || document.querySelector('.subview-content')
                 || document.querySelector('.content-area')
                 || document.getElementById('main-content');

    if (!container) container = document.querySelector('main') || document.querySelector('.main-layout') || document.body;
    if (!container) return;

    this.highlightActiveSidebar();

    try {
      if (this.currentTab === 'plan') {
        if (typeof DividendPlannerModule !== 'undefined') DividendPlannerModule.render(container);
      } else if (this.currentTab === 'overview') {
        this.renderOverviewDashboard(container);
      } else if (this.currentTab === 'holdings') {
        this.renderHoldingsManagement(container);
      } else if (this.currentTab === 'allocation') {
        this.renderAllocation(container);
      } else if (this.currentTab === 'performance') {
        this.renderPerformanceReport(container);
      } else if (this.currentTab === 'dividend') {
        this.renderDividendTracker(container);
      } else if (this.currentTab === 'charts') {
        if (typeof TechnicalModule !== 'undefined') {
          TechnicalModule.render(container);
        } else {
          this.renderTechnicalCharts(container);
        }
      } else {
        this.renderOverviewDashboard(container);
      }
    } catch (err) {
      console.error('Render error:', err);
    }
  }
};

// หน้าอื่น (cashflow / calculator) โหลดโมดูลนี้เพียงเพื่อใช้ข้อมูล/ฟังก์ชัน จึงต้องไม่ auto-render ทับหน้าจอ
if (!window.__WEALTHPORT_EMBED) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => PortfolioModule.init());
  } else {
    setTimeout(() => PortfolioModule.init(), 200);
  }
}
// ฟังก์ชัน Sort ตารางสรุปเงินปันผลสะสมรายตัวโดยตรงผ่าน DOM
window.sortDivTable = function(colType) {
  const elYield = document.getElementById('th-sort-yield');
  const table = elYield ? elYield.closest('table') : null;
  const tableBody = table ? table.querySelector('tbody') : null;
  if (!tableBody) return;

  const rows = Array.from(tableBody.querySelectorAll('tr'));
  if (rows.length <= 1) return;

  if (window._divSortKey === colType) {
    window._divSortAsc = !window._divSortAsc;
  } else {
    window._divSortKey = colType;
    window._divSortAsc = false; // สลับคอลัมน์ใหม่ ให้เริ่มเรียงจากมากไปน้อยก่อน
  }

  const isAsc = window._divSortAsc;
  const arrow = isAsc ? ' ▲' : ' ▼';

  const elSym = document.getElementById('th-sort-sym');
  const elCount = document.getElementById('th-sort-count');
  const elAmount = document.getElementById('th-sort-amount');

  if (elSym) elSym.innerHTML = 'SYMBOL' + (colType === 'symbol' ? arrow : '');
  if (elCount) elCount.innerHTML = 'จำนวนครั้ง' + (colType === 'count' ? arrow : '');
  if (elAmount) elAmount.innerHTML = 'เงินปันผลรวม' + (colType === 'amount' ? arrow : '');
  if (elYield) elYield.innerHTML = 'Cost Yield (%)' + (colType === 'yield' ? arrow : ' ↕');

  rows.sort((rowA, rowB) => {
    const getVal = (row) => {
      const cells = row.querySelectorAll('td');
      if (!cells || cells.length < 6) return 0;
      if (colType === 'symbol') {
        return (cells[1]?.innerText || '').trim();
      } else if (colType === 'count') {
        return parseFloat(cells[3]?.innerText.replace(/[^0-9.-]/g, '')) || 0;
      } else if (colType === 'amount') {
        return parseFloat(cells[4]?.innerText.replace(/[^0-9.-]/g, '')) || 0;
      } else if (colType === 'yield') {
        const txt = (cells[5]?.innerText || '').trim();
        if (txt === '-' || !txt) return -999999;
        return parseFloat(txt.replace(/[^0-9.-]/g, '')) || 0;
      }
      return 0;
    };

    const valA = getVal(rowA);
    const valB = getVal(rowB);

    if (typeof valA === 'string') {
      return isAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    return isAsc ? valA - valB : valB - valA;
  });

  // จัดเรียงแถวใหม่ พร้อมปรับลำดับเลขที่ (#) ในคอลัมน์แรกให้ถูกต้อง
  rows.forEach((row, idx) => {
    const numCell = row.querySelector('td');
    if (numCell) numCell.innerHTML = `<strong>${idx + 1}</strong>`;
    tableBody.appendChild(row);
  });
};

if (typeof PortfolioModule !== 'undefined') {
  PortfolioModule.sortDivTable = window.sortDivTable;
}