/* ========== Lumos 商品販售 ========== */

/* ▼▼▼ 只需要改這裡 ▼▼▼ */
const PRICES = {            // 各款價格（數字，例如 390）；null 代表尚未定價
  'heart': 690,
  'big-heart': 690,
  'star': 690,
  'circle': 690
};
const ORDER_URL = 'https://script.google.com/macros/s/AKfycbxpBC2RZsasQrUOR8ctLC43r7bXUOtU8RKq0eFAr9p7HeAUD7__mI8kaJvpiaukMcSG/exec';       // Google Apps Script 的網址，之後貼在引號裡
/* ▲▲▲ 只需要改這裡 ▲▲▲ */

(() => {
  const SHAPES = [
    { id: 'heart',     name: '愛心串珠款', colors: ['blue', 'pink', 'purple', 'yellow', 'white', 'black'] },
    { id: 'big-heart', name: '大愛心款',   colors: ['blue', 'pink', 'purple', 'yellow', 'white', 'black'] },
    { id: 'star',      name: '星星款',     colors: ['blue', 'pink', 'purple', 'yellow', 'white', 'black'] },
    { id: 'circle',    name: '簡約圓環款', colors: ['black', 'silver', 'gold', 'copper'] }
  ];
  const COLOR = { blue: '藍', pink: '粉', purple: '紫', black: '黑', yellow: '黃', white: '白', silver: '銀', gold: '金', copper: '玫瑰金' };
  const ITEMS = SHAPES.flatMap(s => s.colors.map(c => ({
    id: `${c}-${s.id}`, shape: s.id, name: `${s.name}・${COLOR[c]}`
  })));
  const find = id => ITEMS.find(i => i.id === id);

  // 節日買3送1：以下日期的前後各一天（台灣時間）
  const HOLIDAYS = ['02-14', '03-08', '03-14', '11-11', '12-25'];   // 情人節、婦女節、白色情人節、雙11、聖誕節
  const QIXI = ['2027-08-08','2028-08-26','2029-08-16','2030-08-05','2031-08-24','2032-08-12','2033-08-01','2034-08-20','2035-08-10','2036-08-28'];   // 七夕（農曆七月初七）對應的國曆日期
  const isHoliday = () => {
    const now = Date.now();
    return [-1, 0, 1].some(d => {
      const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now + d * 864e5);
      return HOLIDAYS.includes(day.slice(5)) || QIXI.includes(day);
    });
  };
  let coupon = null;   // 已套用的折扣碼 { code, min, off }

  // 瀏覽器儲存（無痕模式等情況讀不到時，就只在本次有效）
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let favs = load('lumos-favs', []).filter(find);
  let cart = load('lumos-cart', {});
  Object.keys(cart).forEach(id => { if (!find(id)) delete cart[id]; });
  let filter = 'all';

  const money = n => `NT$ ${n}`;
  const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
  // 金額順序：小計 → 買3送1 → 折扣碼 → 運費（折扣後滿1000免運）
  const calc = method => {
    const units = Object.entries(cart).flatMap(([id, q]) => Array(q).fill(PRICES[find(id).shape])).sort((a, b) => a - b);
    const sub = units.reduce((a, b) => a + b, 0);
    const freeCount = isHoliday() ? Math.floor(units.length / 4) : 0;
    const gift = units.slice(0, freeCount).reduce((a, b) => a + b, 0);
    const off = coupon && sub - gift >= coupon.min ? coupon.off : 0;
    const amount = sub - gift - off;
    const fee = amount >= 1000 ? 0 : { home: 130, cod: 65, pickup: 60 }[method];
    return { sub, freeCount, gift, off, fee, total: amount + fee };
  };
  const METHOD = { home: '宅配（黑貓）', cod: '7-11 貨到付款', pickup: '7-11 純取貨' };

  document.head.insertAdjacentHTML('beforeend', `<style>
    .chips { display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin-bottom:32px; }
    .chips button, .btn { font:inherit; color:var(--ink); border:0; border-radius:999px; cursor:pointer; letter-spacing:.08em; }
    .chips button { padding:6px 20px; background:var(--yellow); }
    .chips button.on, .btn { background:var(--blue); }
    .goods { display:grid; grid-template-columns:repeat(4,1fr); gap:20px; }
    .good { position:relative; display:flex; flex-direction:column; overflow:hidden; border-radius:20px; background:var(--white); box-shadow:0 10px 26px rgba(67,67,67,.10); }
    .good img { width:100%; aspect-ratio:4/5; object-fit:cover; object-position:center 80%; cursor:zoom-in; }
    .good h3 { font-size:15px; font-weight:500; padding:10px 8px 0; line-height:1.6; }
    .good .price { font-size:14px; }
    .good .btn { margin:6px 12px 14px; padding:8px; font-size:14px; }
    .heart { position:absolute; top:10px; right:10px; width:38px; height:38px; border:0; border-radius:50%; background:var(--yellow); color:var(--ink); font-size:20px; line-height:38px; cursor:pointer; }
    .heart.on { color:#E5677A; }
    .cart-fab { position:fixed; right:20px; bottom:20px; z-index:20; padding:14px 22px; box-shadow:0 10px 24px rgba(67,67,67,.22); }
    .shade { position:fixed; inset:0; z-index:30; background:rgba(67,67,67,.45); }
    .drawer { position:absolute; top:0; right:0; bottom:0; width:min(440px,100%); overflow-y:auto; padding:24px; background:var(--white); text-align:left; line-height:1.8; }
    .close { float:right; border:0; background:none; font-size:28px; color:var(--ink); cursor:pointer; }
    .row { display:flex; gap:12px; align-items:center; padding:12px 0; border-bottom:1px solid var(--blue); }
    .row img { width:60px; height:76px; object-fit:cover; object-position:center 80%; border-radius:10px; }
    .row div { flex:1; font-size:14px; }
    .qty { width:28px; height:28px; border:0; border-radius:50%; background:var(--yellow); color:var(--ink); cursor:pointer; }
    .drawer label { display:block; margin-top:12px; font-size:14px; }
    .drawer input:not([type=radio]), .drawer textarea { width:100%; padding:10px; font:inherit; color:var(--ink); border:1px solid var(--blue); border-radius:10px; }
    .total { margin:18px 0; padding:14px 18px; background:var(--yellow); border-radius:16px; }
    .zoom { display:block; margin:4vh auto; max-width:92vw; max-height:92vh; border-radius:20px; }
    [hidden] { display:none !important; }
    @media (max-width:760px) { .goods { grid-template-columns:repeat(2,1fr); gap:12px; } }
  </style>`);

  const root = document.getElementById('shop-root');
  root.innerHTML = `<p style="margin-bottom:24px; padding:10px 16px; background:var(--yellow); border-radius:16px; font-size:14px;">
    ${isHoliday() ? '🎉 節日限定：買 3 送 1（不限款式）<br>' : ''}全館滿 1000 元免運<a href="#news" style="color:inherit" id="coupon-link" hidden>｜折扣碼請看「最新公告」</a></p><div class="chips"></div><div class="goods"></div>`;
  document.body.insertAdjacentHTML('beforeend', `
    <button class="btn cart-fab" hidden></button>
    <div class="shade" id="cart" hidden><aside class="drawer">
      <button class="close" aria-label="關閉">×</button>
      <h2>購物車</h2>
      <div id="lines"></div>
      <form id="order">
        <label>收件人姓名<input name="name" required></label>
        <label>手機號碼<input name="phone" type="tel" pattern="09[0-9]{8}" placeholder="09xxxxxxxx" required></label>
        <label>Email<input name="email" type="email" required></label>
        <label>運送方式</label>
        <div style="font-size:13px; opacity:.75;">※ 滿 1000 元免運<br>※ 15件以上（含）請選擇宅配</div>
        <label><input type="radio" name="method" value="home" checked> 宅配黑貓（運費 130 元）</label>
        <label><input type="radio" name="method" value="cod"> 7-11 貨到付款（運費 65 元）</label>
        <label><input type="radio" name="method" value="pickup"> 7-11 純取貨（運費 60 元）</label>
        <label>付款方式</label>
        <label><input type="radio" name="payment" value="匯款" checked> 匯款（下單後以 Email 提供帳號）</label>
        <label><input type="radio" name="payment" value="貨到付款"> 貨到付款</label>
        <label><span id="where">收件地址</span><input name="address" required></label>
        <label>備註<textarea name="note" rows="2"></textarea></label>
        <label>折扣碼<span style="display:flex; gap:8px;"><input id="code" autocomplete="off" placeholder="請輸入折扣碼"><button type="button" class="btn" id="apply" style="white-space:nowrap; padding:0 18px;">套用</button></span></label>
        <p id="code-msg" role="status" style="font-size:13px"></p>
        <div class="total" id="sum"></div>
        <p style="font-size:12px">您填寫的資料僅用於處理本次訂單。</p>
        <button class="btn" id="send" style="width:100%; padding:12px">送出訂單</button>
        <p id="msg" role="status"></p>
      </form>
    </aside></div>
    <div class="shade" id="zoom" hidden><img class="zoom" alt=""></div>`);

  const $ = s => document.querySelector(s);
  const form = $('#order');

  function renderGoods() {
    const chips = [['all', '全部'], ...SHAPES.map(s => [s.id, s.name]), ['fav', `♥ 我的收藏（${favs.length}）`]];
    $('.chips').innerHTML = chips.map(([id, t]) =>
      `<button data-filter="${id}" class="${filter === id ? 'on' : ''}">${t}</button>`).join('');
    const list = ITEMS.filter(i => filter === 'all' || (filter === 'fav' ? favs.includes(i.id) : i.shape === filter));
    $('.goods').innerHTML = list.map(i => `
      <article class="good">
        <img src="${i.id}.jpg" alt="${i.name}" loading="lazy" data-zoom="${i.id}">
        <button class="heart ${favs.includes(i.id) ? 'on' : ''}" data-fav="${i.id}" aria-label="收藏">${favs.includes(i.id) ? '♥' : '♡'}</button>
        <h3>${i.name}</h3>
        <p class="price">${money(PRICES[i.shape])}</p>
        <button class="btn" data-add="${i.id}">加入購物車</button>
      </article>`).join('') || '<p style="grid-column:1/-1">還沒有收藏，點商品右上角的愛心加入。</p>';
  }

  function renderCart() {
    $('.cart-fab').textContent = `購物車（${count()}）`;
    $('#lines').innerHTML = Object.entries(cart).map(([id, q]) => `
      <div class="row">
        <img src="${id}.jpg" alt="">
        <div>${find(id).name}<br>${money(PRICES[find(id).shape])}</div>
        <button type="button" class="qty" data-qty="${id}" data-d="-1" aria-label="減少">−</button>${q}
        <button type="button" class="qty" data-qty="${id}" data-d="1" aria-label="增加">＋</button>
      </div>`).join('') || '<p style="margin:24px 0">購物車是空的。</p>';
    form.hidden = !count();
    const method = form.elements.method.value;
    // 7-11 貨到付款只能貨到付款；純取貨只能匯款；宅配兩種都可以
    const [bank, cash] = form.querySelectorAll('[name=payment]');
    bank.disabled = method === 'cod';
    cash.disabled = method === 'pickup';
    if (bank.disabled) cash.checked = true;
    if (cash.disabled) bank.checked = true;
    const c = calc(method);
    $('#sum').innerHTML = `商品小計：${money(c.sub)}<br>
      ${c.gift ? `節日買3送1（送 ${c.freeCount} 條）：−${money(c.gift)}<br>` : ''}
      ${c.off ? `折扣碼 ${coupon.code}：−${money(c.off)}<br>` : ''}
      運費：${c.fee ? money(c.fee) : '免運'}<br>
      <strong>總金額：${money(c.total)}</strong>`;
    $('#code-msg').textContent = !coupon ? '' : c.off ? `已套用 ${coupon.code}` : `滿 ${coupon.min} 元才能使用 ${coupon.code}`;
    $('#where').textContent = method === 'home' ? '收件地址' : '7-11 門市名稱或店號';
    save('lumos-cart', cart);
  }

  document.addEventListener('click', e => {
    const t = e.target, d = t.dataset;
    if (d.filter) { filter = d.filter; renderGoods(); }
    if (d.fav) {
      favs = favs.includes(d.fav) ? favs.filter(x => x !== d.fav) : [...favs, d.fav];
      save('lumos-favs', favs); renderGoods();
    }
    if (d.add) {
      cart[d.add] = Math.min((cart[d.add] || 0) + 1, 99); renderCart();
      $('#msg').textContent = '';
      t.textContent = '已加入 ✓'; setTimeout(() => t.textContent = '加入購物車', 900);
    }
    if (d.qty) {
      cart[d.qty] = Math.min(cart[d.qty] + Number(d.d), 99);
      if (cart[d.qty] < 1) delete cart[d.qty];
      renderCart();
    }
    if (d.zoom) { $('.zoom').src = `${d.zoom}.jpg`; $('#zoom').hidden = false; }
    if (t.closest('.cart-fab')) $('#cart').hidden = false;
    if (t.closest('.close') || t.id === 'cart') $('#cart').hidden = true;
    if (t.closest('#zoom')) $('#zoom').hidden = true;
  });
  form.addEventListener('change', renderCart);

  // 向 Apps Script 查詢折扣碼
  async function applyCode() {
    const code = $('#code').value.trim().toUpperCase(), msg = $('#code-msg');
    coupon = null; renderCart();
    if (!code) return;
    msg.textContent = '確認中…';
    try {
      const data = await (await fetch(`${ORDER_URL}?code=${encodeURIComponent(code)}`)).json();
      if (data.ok) { coupon = data; renderCart(); }
      else msg.textContent = '折扣碼不存在或已過期';
    } catch {
      msg.textContent = '目前無法確認折扣碼，請稍後再試';
    }
  }
  $('#apply').addEventListener('click', applyCode);
  $('#code').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); applyCode(); } });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#msg'), button = $('#send');
    if (!ORDER_URL) { msg.textContent = '訂單系統尚未啟用，目前還不能下單。'; return; }
    const data = Object.fromEntries(new FormData(form));
    const c = calc(data.method);
    const order = {
      ...data, method: METHOD[data.method], code: c.off ? coupon.code : '', total: c.total,
      items: Object.entries(cart).map(([id, q]) => ({ name: find(id).name, qty: q }))
    };
    button.disabled = true; msg.textContent = '送出中…';
    try {
      const res = await fetch(ORDER_URL, { method: 'POST', body: JSON.stringify(order) });
      const result = await res.json();
      if (!result.ok) throw new Error(result.msg || '');
      cart = {}; coupon = null; form.reset(); renderCart(); msg.textContent = '';
      $('#lines').innerHTML = `<p style="margin:24px 0">訂單已送出！${data.payment === '匯款' ? '匯款資訊會寄到您的 Email。' : '我們會以 Email 與您聯絡。'}</p>`;
    } catch (err) {
      msg.textContent = err.message === '折扣碼' ? '折扣碼已失效，請移除或更換後再送出。' : '送出失敗，請稍後再試，或直接來信與我們聯絡。';
    }
    button.disabled = false;
  });

  // 最新公告的折扣碼：讀試算表裡今天有效的代碼，沒有就不顯示
  const safe = v => String(v).replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
  async function showCoupons() {
    let list = [];
    try { list = (await (await fetch(`${ORDER_URL}?list`)).json()).list || []; } catch {}
    $('#coupon-link').hidden = !list.length;
    $('#coupon-news').innerHTML = list.map(c => `
      <div class="card" style="margin-bottom:20px;">
        <h3>本期折扣碼</h3>
        <p style="font-size:28px; letter-spacing:.2em; word-break:break-all;"><strong>${safe(c.code)}</strong></p>
        <p>滿 ${Number(c.min)} 元折 ${Number(c.off)} 元，不限款式<br>結帳時於「折扣碼」欄位輸入，可與節日買 3 送 1 併用${c.end ? `<br>使用期限至 ${safe(c.end)}` : ''}</p>
      </div>`).join('');
  }
  window.addEventListener('hashchange', () => { if (location.hash.startsWith('#news')) showCoupons(); });
  showCoupons();

  // 只有在「商品販售」頁顯示購物車按鈕
  const toggle = () => {
    const on = location.hash.startsWith('#shop');
    $('.cart-fab').hidden = !on;
    if (!on) $('#cart').hidden = true;
  };
  window.addEventListener('hashchange', toggle);
  toggle(); renderGoods(); renderCart();
})();
