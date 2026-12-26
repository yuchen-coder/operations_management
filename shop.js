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

  // 瀏覽器儲存（無痕模式等情況讀不到時，就只在本次有效）
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let favs = load('lumos-favs', []).filter(find);
  let cart = load('lumos-cart', {});
  Object.keys(cart).forEach(id => { if (!find(id)) delete cart[id]; });
  let filter = 'all';

  const money = n => n === null ? '價格未定' : `NT$ ${n}`;
  const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const subtotal = () => {
    let sum = 0;
    for (const [id, q] of Object.entries(cart)) {
      const p = PRICES[find(id).shape];
      if (p === null) return null;
      sum += p * q;
    }
    return sum;
  };
  const shipping = (method, sub) => {
    if (method === 'home') return 130;
    if (method === 'cod') return 65;
    if (sub === null || sub > 5000) return null;
    if (sub <= 1000) return 60;
    return 60 + Math.ceil((sub - 1000) / 1000) * 10;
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
  root.innerHTML = `<div class="chips"></div><div class="goods"></div>`;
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
        <div style="font-size:13px; opacity:.75;">※ 15件以上（含）請選擇宅配</div>
        <label><input type="radio" name="method" value="home" checked> 宅配黑貓（運費 130 元）</label>
        <label><input type="radio" name="method" value="cod"> 7-11 貨到付款（運費 65 元）</label>
        <label><input type="radio" name="method" value="pickup"> 7-11 純取貨（運費 60 元起，依金額）</label>
        <label><span id="where">收件地址</span><input name="address" required></label>
        <label>備註<textarea name="note" rows="2"></textarea></label>
        <div class="total" id="sum"></div>
        <p style="font-size:12px">您填寫的資料僅用於處理本次訂單。</p>
        <button class="btn" style="width:100%; padding:12px">送出訂單</button>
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
    const sub = subtotal(), fee = shipping(method, sub);
    $('#sum').innerHTML = `商品小計：${sub === null ? '價格未定' : 'NT$ ' + sub}<br>
      運費：${fee === null ? (sub === null ? '待價格確定' : '另行確認') : 'NT$ ' + fee}<br>
      <strong>總金額：${sub === null || fee === null ? '待確認' : 'NT$ ' + (sub + fee)}</strong>`;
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

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#msg'), button = form.querySelector('.btn');
    const sub = subtotal();
    if (!ORDER_URL || sub === null) { msg.textContent = '訂單系統尚未啟用，目前還不能下單。'; return; }
    const data = Object.fromEntries(new FormData(form));
    const fee = shipping(data.method, sub);
    const order = {
      ...data, method: METHOD[data.method], subtotal: sub, shipping: fee,
      total: fee === null ? '待確認' : sub + fee,
      items: Object.entries(cart).map(([id, q]) => ({ name: find(id).name, qty: q, price: PRICES[find(id).shape] }))
    };
    button.disabled = true; msg.textContent = '送出中…';
    try {
      const res = await fetch(ORDER_URL, { method: 'POST', body: JSON.stringify(order) });
      if (!(await res.json()).ok) throw new Error('order rejected');
      cart = {}; form.reset(); renderCart();
      $('#lines').innerHTML = '<p style="margin:24px 0">訂單已送出，我們會以 Email 與您聯絡。</p>';
    } catch {
      msg.textContent = '送出失敗，請稍後再試，或直接來信與我們聯絡。';
    }
    button.disabled = false;
  });

  // 只有在「商品販售」頁顯示購物車按鈕
  const toggle = () => {
    const on = location.hash.startsWith('#shop');
    $('.cart-fab').hidden = !on;
    if (!on) $('#cart').hidden = true;
  };
  window.addEventListener('hashchange', toggle);
  toggle(); renderGoods(); renderCart();
})();
