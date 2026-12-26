/* ========== Lumos 商品販售 ========== */

/* ▼▼▼ 只需要改這裡 ▼▼▼ */
const PRICES = {            // 各款價格（數字，例如 390）；null 代表尚未定價
  'heart': 850,
  'big-heart': 850,
  'star': 850,
  'circle': 850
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
  // 台灣縣市、鄉鎮市區與郵遞區號
  const AREAS = Object.fromEntries('台北市:中正區100,大同區103,中山區104,松山區105,大安區106,萬華區108,信義區110,士林區111,北投區112,內湖區114,南港區115,文山區116|基隆市:仁愛區200,信義區201,中正區202,中山區203,安樂區204,暖暖區205,七堵區206|新北市:萬里區207,金山區208,板橋區220,汐止區221,深坑區222,石碇區223,瑞芳區224,平溪區226,雙溪區227,貢寮區228,新店區231,坪林區232,烏來區233,永和區234,中和區235,土城區236,三峽區237,樹林區238,鶯歌區239,三重區241,新莊區242,泰山區243,林口區244,蘆洲區247,五股區248,八里區249,淡水區251,三芝區252,石門區253|宜蘭縣:宜蘭市260,頭城鎮261,礁溪鄉262,壯圍鄉263,員山鄉264,羅東鎮265,三星鄉266,大同鄉267,五結鄉268,冬山鄉269,蘇澳鎮270,南澳鄉272|新竹市:東區300,北區300,香山區300|新竹縣:竹北市302,湖口鄉303,新豐鄉304,新埔鎮305,關西鎮306,芎林鄉307,寶山鄉308,竹東鎮310,五峰鄉311,橫山鄉312,尖石鄉313,北埔鄉314,峨眉鄉315|桃園市:中壢區320,平鎮區324,龍潭區325,楊梅區326,新屋區327,觀音區328,桃園區330,龜山區333,八德區334,大溪區335,復興區336,大園區337,蘆竹區338|苗栗縣:竹南鎮350,頭份市351,三灣鄉352,南庄鄉353,獅潭鄉354,後龍鎮356,通霄鎮357,苑裡鎮358,苗栗市360,造橋鄉361,頭屋鄉362,公館鄉363,大湖鄉364,泰安鄉365,銅鑼鄉366,三義鄉367,西湖鄉368,卓蘭鎮369|台中市:中區400,東區401,南區402,西區403,北區404,北屯區406,西屯區407,南屯區408,太平區411,大里區412,霧峰區413,烏日區414,豐原區420,后里區421,石岡區422,東勢區423,和平區424,新社區426,潭子區427,大雅區428,神岡區429,大肚區432,沙鹿區433,龍井區434,梧棲區435,清水區436,大甲區437,外埔區438,大安區439|彰化縣:彰化市500,芬園鄉502,花壇鄉503,秀水鄉504,鹿港鎮505,福興鄉506,線西鄉507,和美鎮508,伸港鄉509,員林市510,社頭鄉511,永靖鄉512,埔心鄉513,溪湖鎮514,大村鄉515,埔鹽鄉516,田中鎮520,北斗鎮521,田尾鄉522,埤頭鄉523,溪州鄉524,竹塘鄉525,二林鎮526,大城鄉527,芳苑鄉528,二水鄉530|南投縣:南投市540,中寮鄉541,草屯鎮542,國姓鄉544,埔里鎮545,仁愛鄉546,名間鄉551,集集鎮552,水里鄉553,魚池鄉555,信義鄉556,竹山鎮557,鹿谷鄉558|嘉義市:東區600,西區600|嘉義縣:番路鄉602,梅山鄉603,竹崎鄉604,阿里山鄉605,中埔鄉606,大埔鄉607,水上鄉608,鹿草鄉611,太保市612,朴子市613,東石鄉614,六腳鄉615,新港鄉616,民雄鄉621,大林鎮622,溪口鄉623,義竹鄉624,布袋鎮625|雲林縣:斗南鎮630,大埤鄉631,虎尾鎮632,土庫鎮633,褒忠鄉634,東勢鄉635,台西鄉636,崙背鄉637,麥寮鄉638,斗六市640,林內鄉643,古坑鄉646,莿桐鄉647,西螺鎮648,二崙鄉649,北港鎮651,水林鄉652,口湖鄉653,四湖鄉654,元長鄉655|台南市:中西區700,東區701,南區702,北區704,安平區708,安南區709,永康區710,歸仁區711,新化區712,左鎮區713,玉井區714,楠西區715,南化區716,仁德區717,關廟區718,龍崎區719,官田區720,麻豆區721,佳里區722,西港區723,七股區724,將軍區725,學甲區726,北門區727,新營區730,後壁區731,白河區732,東山區733,六甲區734,下營區735,柳營區736,鹽水區737,善化區741,大內區742,山上區743,新市區744,安定區745|高雄市:新興區800,前金區801,苓雅區802,鹽埕區803,鼓山區804,旗津區805,前鎮區806,三民區807,楠梓區811,小港區812,左營區813,仁武區814,大社區815,岡山區820,路竹區821,阿蓮區822,田寮區823,燕巢區824,橋頭區825,梓官區826,彌陀區827,永安區828,湖內區829,鳳山區830,大寮區831,林園區832,鳥松區833,大樹區840,旗山區842,美濃區843,六龜區844,內門區845,杉林區846,甲仙區847,桃源區848,那瑪夏區849,茂林區851,茄萣區852|澎湖縣:馬公市880,西嶼鄉881,望安鄉882,七美鄉883,白沙鄉884,湖西鄉885|屏東縣:屏東市900,三地門鄉901,霧台鄉902,瑪家鄉903,九如鄉904,里港鄉905,高樹鄉906,鹽埔鄉907,長治鄉908,麟洛鄉909,竹田鄉911,內埔鄉912,萬丹鄉913,潮州鎮920,泰武鄉921,來義鄉922,萬巒鄉923,崁頂鄉924,新埤鄉925,南州鄉926,林邊鄉927,東港鎮928,琉球鄉929,佳冬鄉931,新園鄉932,枋寮鄉940,枋山鄉941,春日鄉942,獅子鄉943,車城鄉944,牡丹鄉945,恆春鎮946,滿州鄉947|台東縣:台東市950,綠島鄉951,蘭嶼鄉952,延平鄉953,卑南鄉954,鹿野鄉955,關山鎮956,海端鄉957,池上鄉958,東河鄉959,成功鎮961,長濱鄉962,太麻里鄉963,金峰鄉964,大武鄉965,達仁鄉966|花蓮縣:花蓮市970,新城鄉971,秀林鄉972,吉安鄉973,壽豐鄉974,鳳林鎮975,光復鄉976,豐濱鄉977,瑞穗鄉978,萬榮鄉979,玉里鎮981,卓溪鄉982,富里鄉983|金門縣:金沙鎮890,金湖鎮891,金寧鄉892,金城鎮893,烈嶼鄉894,烏坵鄉896|連江縣:南竿鄉209,北竿鄉210,莒光鄉211,東引鄉212'.split('|').map(part => {
    const [city, towns] = part.split(':');
    return [city, Object.fromEntries(towns.split(',').map(t => [t.slice(0, -3), t.slice(-3)]))];
  }));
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
    .drawer input:not([type=radio]):not([type=checkbox]), .drawer textarea { width:100%; padding:10px; font:inherit; color:var(--ink); border:1px solid var(--blue); border-radius:10px; }
    .req { color:#C0392B; }
    .drawer select { width:100%; padding:10px; font:inherit; color:var(--ink); background:var(--white); border:1px solid var(--blue); border-radius:10px; }
    .drawer input[type=checkbox] { width:auto; }
    .drawer input:user-invalid, .drawer select:user-invalid { border-color:#C0392B; }
    .drawer fieldset { border:0; min-width:0; }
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
        <p style="font-size:13px; margin-top:12px;"><span class="req">*</span> 為必填欄位</p>
        <label>收件人姓名 <span class="req">*</span><input name="name" data-label="收件人姓名" autocomplete="name" pattern=".*\\S.*" required></label>
        <label>手機號碼 <span class="req">*</span><input name="phone" data-label="手機號碼（09 開頭共 10 碼）" type="tel" pattern="09[0-9]{8}" placeholder="09xxxxxxxx" required></label>
        <label>Email <span class="req">*</span><input name="email" data-label="Email" type="email" required></label>
        <label>運送方式 <span class="req">*</span>
          <select name="method" required>
            <option value="home">黑貓宅配（運費 130 元）</option>
            <option value="cod">7-11 超商取貨付款（運費 65 元）</option>
            <option value="pickup">7-11 超商純取貨（運費 60 元）</option>
          </select>
        </label>
        <p style="font-size:13px; opacity:.75;">※ 滿 1000 元免運<br>※ 15件以上（含）請選擇宅配</p>

        <fieldset id="home-box">
          <label>縣市 <span class="req">*</span><select id="h-city" data-label="縣市" required></select></label>
          <label>鄉鎮市區 <span class="req">*</span><select id="h-town" data-label="鄉鎮市區" required></select></label>
          <label>郵遞區號<input id="h-zip" readonly placeholder="選好鄉鎮市區後自動帶入"></label>
          <label>詳細地址 <span class="req">*</span><input id="h-addr" data-label="詳細地址" autocomplete="street-address" placeholder="路（街）、巷、弄、號、樓" pattern=".*\\S.*" required></label>
        </fieldset>

        <fieldset id="cvs-box" hidden disabled>
          <p style="font-size:13px; color:#C0392B;">超商取貨請填寫與身分證件相符的姓名，避免無法取貨</p>
          <div id="pick">
            <label>縣市 <span class="req">*</span><select id="s-city" data-label="門市縣市" required></select></label>
            <label>鄉鎮市區 <span class="req">*</span><select id="s-town" data-label="門市鄉鎮市區" required></select></label>
            <label>搜尋門市<input id="s-key" type="search" placeholder="輸入店名或路名"></label>
            <button type="button" class="btn" id="near" style="margin-top:12px; padding:6px 18px;">📍 離我最近的排前面</button>
            <label>7-11 門市 <span class="req">*</span><select id="s-store" data-label="7-11 門市" required></select></label>
            <p id="s-msg" role="status" style="font-size:13px"></p>
          </div>
          <label><input type="checkbox" id="manual"> 找不到門市？改為手動輸入</label>
          <label id="manual-box" hidden>門市名稱或店號 <span class="req">*</span><input id="s-manual" data-label="門市名稱或店號" pattern=".*\\S.*" required disabled></label>
        </fieldset>

        <label>付款方式 <span class="req">*</span></label>
        <label><input type="radio" name="payment" value="匯款" checked> 匯款（下單後以 Email 提供帳號）</label>
        <label><input type="radio" name="payment" value="貨到付款"> 貨到付款</label>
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
    // 只顯示（也只檢查）目前運送方式需要的欄位
    const isHome = method === 'home';
    $('#home-box').hidden = $('#home-box').disabled = !isHome;
    $('#cvs-box').hidden = $('#cvs-box').disabled = isHome;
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
    save('lumos-cart', cart);
  }

  // ---------- 地址與門市選單 ----------
  const options = (list, first) => `<option value="">${first}</option>` + list.join('');
  const cityOptions = options(Object.keys(AREAS).map(c => `<option>${c}</option>`), '請選擇縣市');
  function fillTowns(prefix) {
    const towns = Object.keys(AREAS[$(`#${prefix}-city`).value] || {});
    $(`#${prefix}-town`).innerHTML = options(towns.map(t => `<option>${t}</option>`), '請選擇鄉鎮市區');
  }

  let stores = [], here = null, request = 0;
  const distance = s => here ? Math.hypot((s.y - here.lat) * 111, (s.x - here.lng) * 111 * Math.cos(here.lat * Math.PI / 180)) : 0;
  function renderStores() {
    const key = $('#s-key').value.trim(), chosen = $('#s-store').value;
    let list = stores.filter(s => (s.name + s.addr + s.id).includes(key));
    if (here) list = [...list].sort((a, b) => distance(a) - distance(b));
    $('#s-store').innerHTML = options(list.map(s => `<option value="${safe(s.id)}">${here ? `約 ${distance(s).toFixed(1)} 公里｜` : ''}${safe(s.name)}門市｜${safe(s.addr)}</option>`),
      list.length ? `請選擇門市（${list.length} 間）` : '沒有可選的門市');
    if (list.some(s => s.id === chosen)) $('#s-store').value = chosen;
    showStore();
  }
  function showStore() {
    const s = stores.find(s => s.id === $('#s-store').value);
    if (s) $('#s-msg').textContent = `已選擇 ${s.name}門市（店號 ${s.id}）${s.addr}`;
    else if (stores.length) $('#s-msg').textContent = '';
  }
  async function loadStores() {
    const city = $('#s-city').value, town = $('#s-town').value, mine = ++request;
    stores = []; renderStores(); $('#s-msg').textContent = '';
    if (!town) return;
    $('#s-msg').textContent = '門市載入中…';
    try {
      const data = await (await fetch(`${ORDER_URL}?stores=1&city=${encodeURIComponent(city)}&town=${encodeURIComponent(town)}`)).json();
      if (mine !== request) return;
      if (!data.ok || !data.list.length) throw new Error();
      stores = data.list; $('#s-msg').textContent = ''; renderStores();
    } catch {
      if (mine === request) $('#s-msg').textContent = '查不到門市資料，請重選一次，或勾選下方「手動輸入」。';
    }
  }
  function resetAddress() {
    for (const p of ['h', 's']) { $(`#${p}-city`).innerHTML = cityOptions; fillTowns(p); }
    $('#h-zip').value = ''; stores = []; renderStores(); $('#s-msg').textContent = ''; setManual();
  }
  function setManual() {
    const on = $('#manual').checked;
    $('#pick').hidden = on;
    $('#pick').querySelectorAll('select').forEach(el => el.disabled = on);
    $('#manual-box').hidden = !on;
    $('#s-manual').disabled = !on;
  }
  // 依運送方式組出要寄給你們的地址或門市
  function fullAddress(method) {
    if (method === 'home') return `${$('#h-zip').value} ${$('#h-city').value}${$('#h-town').value}${$('#h-addr').value.trim()}`;
    if ($('#manual').checked) return `（手動輸入）${$('#s-manual').value.trim()}`;
    const s = stores.find(s => s.id === $('#s-store').value);
    return s ? `${s.name}門市（店號 ${s.id}）${s.addr}` : '';
  }
  $('#h-city').addEventListener('change', () => { fillTowns('h'); $('#h-zip').value = ''; });
  $('#h-town').addEventListener('change', () => { $('#h-zip').value = AREAS[$('#h-city').value]?.[$('#h-town').value] || ''; });
  $('#s-city').addEventListener('change', () => { fillTowns('s'); loadStores(); });
  $('#s-town').addEventListener('change', loadStores);
  $('#s-store').addEventListener('change', showStore);
  $('#s-key').addEventListener('input', renderStores);
  $('#s-key').addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  $('#manual').addEventListener('change', setManual);
  $('#near').addEventListener('click', () => {
    if (!navigator.geolocation) { $('#s-msg').textContent = '這個瀏覽器不支援定位'; return; }
    $('#s-msg').textContent = '定位中…';
    navigator.geolocation.getCurrentPosition(pos => {
      here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      $('#s-msg').textContent = stores.length ? '' : '已定位，請選擇縣市和鄉鎮市區';
      renderStores();
    }, () => { $('#s-msg').textContent = '沒有取得定位，仍可直接從選單挑選'; }, { timeout: 10000 });
  });

  // 必填沒填時，列出漏掉的欄位
  let missing = [];
  form.addEventListener('invalid', e => {
    if (!missing.length) setTimeout(() => { $('#msg').textContent = `尚未填寫完整：${missing.join('、')}`; missing = []; });
    missing.push(e.target.dataset.label || e.target.name);
  }, true);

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
  form.addEventListener('input', () => { $('#msg').textContent = ''; });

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
    const address = fullAddress(data.method);
    if (!address) { msg.textContent = '請選擇 7-11 門市'; return; }
    const order = {
      ...data, address, method: METHOD[data.method], code: c.off ? coupon.code : '', total: c.total,
      items: Object.entries(cart).map(([id, q]) => ({ name: find(id).name, qty: q }))
    };
    button.disabled = true; msg.textContent = '送出中…';
    try {
      const res = await fetch(ORDER_URL, { method: 'POST', body: JSON.stringify(order) });
      const result = await res.json();
      if (!result.ok) throw new Error(result.msg || '');
      cart = {}; coupon = null; form.reset(); resetAddress(); renderCart(); msg.textContent = '';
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
  toggle(); resetAddress(); renderGoods(); renderCart();
})();
