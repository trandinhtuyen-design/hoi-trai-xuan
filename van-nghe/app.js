{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], main = $('#main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const so = n => Number(n).toLocaleString('vi-VN', {maximumFractionDigits: 2});
const CH = window.CAU_HINH || {}, THU = !CH.API;
const kho = (k, ls) => ({ // bộ nhớ trình duyệt có thể bị chặn, web vẫn phải chạy
  doc: () => { try { return ls().getItem(k) } catch { return null } },
  ghi: v => { try { v == null ? ls().removeItem(k) : ls().setItem(k, v) } catch {} }
});
const phien = kho('vn-phien', () => localStorage), maQT = kho('vn-qt', () => sessionStorage);
const IC = {hoi: '<circle cx="12" cy="12" r="10"/><path d="M9.2 9.2a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1-1.4 2M12 17.2v.1"/>', tin: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7.3v.1"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'};
const nutI = (k, nhan, d) => `<button type="button" class="i ${k === 'x' ? 'x' : ''}" aria-label="${esc(nhan)}" ${d}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg></button>`;

/* ---------- Gọi máy chủ, tự thử lại khi mạng yếu hoặc đông người ---------- */
async function api(action, data = {}) {
  data = {session: S.session, ...data};
  if (THU) return MAU(action, data);
  let cuoi;
  for (let i = 0; i < (action === 'score' ? 6 : 4); i++) {
    if (i) await new Promise(r => setTimeout(r, 700 * 2 ** i * (.6 + Math.random() * .8)));
    const ngat = new AbortController(), hen = setTimeout(() => ngat.abort(), action === 'upload' ? 90000 : 30000);
    try {
      const r = await fetch(CH.API, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({action, ...data}), signal: ngat.signal});
      const j = await r.json();
      if (j.ok || !['busy', 'server'].includes(j.error)) { j.lan = i; return j }
      cuoi = j;
    } catch { cuoi = {ok: false, error: 'net'} } finally { clearTimeout(hen) }
    if (['saveItem', 'upload'].includes(action) && cuoi.error === 'net') break; // tránh thêm trùng khi không rõ lần trước đã lưu chưa
  }
  return cuoi;
}

/* ---------- Trạng thái ---------- */
const S = {session: THU ? null : phien.doc(), user: null, diem: {}, cfg: null};
const DIEM = [5, 6, 7, 8, 9, 10];
const LOI = {
  net: 'Mạng yếu, chưa ghi nhận được. Bấm Xác Nhận lại nhé.', busy: 'Đang đông người chấm. Chờ vài giây rồi bấm lại.', server: 'Máy chủ chưa phản hồi. Chờ vài giây rồi thử lại.',
  login: 'Hãy đăng nhập lại.', popup: 'Trình duyệt đang chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên rồi bấm lại.', domain: 'Email này không được phép chấm điểm. Hãy chọn tài khoản khác.', closed: 'Cổng chấm điểm đã đóng. Cảm ơn bạn đã tham gia!', item: 'Không tìm thấy tiết mục này. Hãy tải lại trang.',
  pin: 'Mã quản trị chưa đúng.', locked: 'Nhập sai quá nhiều lần. Thử lại sau 10 phút.', name: 'Chưa nhập tên tiết mục.', image: 'Ảnh này không dùng được. Hãy chọn ảnh JPG hoặc PNG.'
};
const loi = e => `<p class="loi" role="alert">${LOI[e] || LOI.server}</p>`;
const ghiPhien = s => { S.session = s; if (!THU) phien.ghi(s) };
const veDau = () => scrollTo({top: main.offsetTop - 12, behavior: 'smooth'});

/* ---------- Cửa sổ nhỏ ---------- */
const hoi = $('#hoi'), xem = $('#xem');
function moCua(h, lop = '') { hoi.className = lop; hoi.innerHTML = nutI('x', 'Đóng', 'data-dong') + h; if (!hoi.open) hoi.showModal(); hoi.scrollTop = 0 }
for (const d of [hoi, xem]) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-dong]')) d.close() });
const xacNhan = (tieuDe, chu, nut, huy = 'Xem lại') => new Promise(ok => {
  moCua(`<h3>${tieuDe}</h3>${chu ? `<p>${chu}</p>` : ''}<div class="hang"><button class="btn phu" data-dong>${huy}</button><button class="btn" id="dongy">${nut}</button></div>`);
  let kq = false; $('#dongy').onclick = () => { kq = true; hoi.close() }; hoi.addEventListener('close', () => ok(kq), {once: true});
});
let henNhac; const nhac = t => { const n = $('#nhac'); n.textContent = t; n.hidden = false; clearTimeout(henNhac); henNhac = setTimeout(() => n.hidden = true, 2500) };
const huongDan = () => moCua(`<h3>Cách chấm điểm</h3><ol><li>Bấm <b>Đăng Nhập Để Chấm Điểm</b> và chọn tài khoản Google trên máy. Chỉ cần một lần.</li><li>Chọn tiết mục, chọn số điểm từ <b>5 đến 10</b>, rồi bấm <b>Xác Nhận</b>.</li></ol>
  <p><b>Bấm Xác Nhận rồi thì không chấm lại và không sửa được.</b></p><p>Mỗi Gmail chấm được cả ${S.cfg.items.length} tiết mục, mỗi tiết mục một lần.</p>${S.cfg.guide ? `<h3>Thể lệ</h3><p class="nd">${esc(S.cfg.guide)}</p>` : ''}<p class="nho">Ban tổ chức lưu tên, Gmail và điểm bạn chấm để tránh chấm trùng. <a href="chinh-sach.html">Chính sách quyền riêng tư</a></p>`);

/* ---------- Ảnh ---------- */
const laLink = u => /^(https?|blob|data):|\.(webp|png|jpe?g)$/i.test(u);
const idDrive = u => (u.match(/drive\.google\.com.*?(?:\/d\/|[?&]id=)([\w-]{20,})/) || [])[1] || (laLink(u) ? '' : u);
const anhURL = (u, w) => { const id = idDrive(u); return id ? `https://lh3.googleusercontent.com/d/${id}=w${w}` : u };
const img = (u, w, them = '') => `<img src="${esc(anhURL(u, w))}" data-id="${esc(idDrive(u))}" data-w="${w}" alt="" loading="lazy" referrerpolicy="no-referrer" ${them}>`;
addEventListener('error', e => { // ảnh Drive lỗi thì thử đường dẫn thứ hai
  const i = e.target; if (i.tagName !== 'IMG' || !i.dataset.id || i.dataset.lai) return;
  i.dataset.lai = 1; i.src = `https://drive.google.com/thumbnail?id=${i.dataset.id}&sz=w${i.dataset.w}`;
}, true);
document.addEventListener('load', e => { // ảnh dọc hoặc quá dài thì hiện trọn trên nền mờ của chính nó, không cắt mất người
  const i = e.target; if (i.tagName !== 'IMG' || i.classList.contains('mo') || !i.closest('.luoi .t')) return;
  const r = i.naturalWidth / i.naturalHeight; if (r > 1.2 && r < 1.85 || i.classList.contains('tron')) return;
  const n = i.cloneNode(); n.className = 'mo'; i.classList.add('tron'); i.before(n);
}, true);
function phongTo(ds, i) {
  xem.innerHTML = `<div class="ds">${ds.map(u => `<div>${img(u, 1600)}</div>`).join('')}</div>` + nutI('x', 'Đóng', 'data-dong'); xem.showModal();
  const d = xem.firstChild; d.scrollLeft = i * d.clientWidth;
  d.onclick = e => { if (e.target.tagName === 'IMG') e.target.classList.toggle('to2'); else xem.close() };
}
const thongTin = b => {
  const n = b.photos.length, dai = b.content.length > 150 || b.content.split('\n').length > 3;
  return `<div class="anh ${n > 1 ? 'nhieu' : ''}">${n ? b.photos.map((u, i) => `<button type="button" data-anh="${i}" aria-label="Phóng to ảnh ${i + 1}">${img(u, 1000)}${n > 1 ? `<i>${i + 1}/${n}</i>` : ''}</button>`).join('') : '<button type="button" tabindex="-1" style="cursor:default"><img src="bia-mau.webp" alt=""></button>'}</div>` +
    `<div class="giua"><h2>${esc(b.name)}</h2>${b.unit ? `<p class="nho">${esc(b.unit)}</p>` : ''}</div>` +
    (b.content ? `<p class="nd ${dai ? 'gon' : ''}">${esc(b.content)}</p>${dai ? '<button type="button" class="link" data-them>Xem thêm</button>' : ''}` : '');
};

/* ---------- Banner ---------- */
let daGio = false;
function banner(u) {
  const im = $('#anhbanner'), hien = co => { im.hidden = !co; $('#thanh').hidden = !co; $('#canh').hidden = co; if (!co && !daGio) { daGio = true; canhXuan($('#canh')) } };
  if (!u) return hien(false);
  const id = idDrive(u), ds = id ? [anhURL(u, 1600), `https://drive.google.com/thumbnail?id=${id}&sz=w1600`] : [u];
  im.referrerPolicy = 'no-referrer'; im.onload = () => hien(true); im.onerror = () => ds.length ? im.src = ds.shift() : hien(false); // ảnh hỏng thì quay về cảnh xuân
  im.src = ds.shift();
}

/* ---------- Trình duyệt trong Zalo, Facebook: Google chặn đăng nhập ở đây ---------- */
const UA = navigator.userAgent, ANDROID = /Android/.test(UA);
const TRONG_APP = !THU && (/Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\/|TikTok|musical_ly|; wv\)/i.test(UA) || (/iPhone|iPad/.test(UA) && !/Safari\//.test(UA)));
const moNgoai = () => `<h3>Mở bằng ${ANDROID ? 'Chrome' : 'Safari'} để chấm điểm</h3>
  ${ANDROID ? `<a class="btn" style="text-decoration:none" href="intent://${esc(location.href.replace(/^https?:\/\//, ''))}#Intent;scheme=https;package=com.android.chrome;end">Mở bằng Chrome</a>` : ''}
  <p><button class="btn phu" id="chep">Sao chép liên kết</button></p><p class="nho" id="daChep">Hoặc mở Camera và quét lại mã QR.</p>`;

/* ---------- Đăng nhập Google ---------- */
let gsi;
const taiGsi = () => gsi ||= new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client?hl=vi'; s.onload = ok; s.onerror = () => { gsi = null; ko() }; document.head.append(s) });
let mayDN = null, dangVao = false;
async function chuanBiDN() {
  const o = $('#gsi');
  if (!S.cfg.clientId) return o.innerHTML = '<p class="loi">Chưa có Google Client ID ở tab Cấu hình.</p>';
  try {
    await taiGsi();
    const vao = async du => {
      if (dangVao || S.user) return; dangVao = true;
      for (const b of $$('[data-dn]')) { b.disabled = true; b.textContent = 'Đang đăng nhập…' }
      const k = await api('login', du); dangVao = false;
      if (!k.ok) return loiDN(k.error);
      ghiPhien(k.session); S.user = k.user; nhanDiem(k); ve(); moLai();
    };
    // Bấm nút: mở bảng chọn các tài khoản Google đang có trên máy
    mayDN = google.accounts.oauth2.initTokenClient({client_id: S.cfg.clientId, scope: 'openid email profile', prompt: 'select_account',
      callback: r => r.access_token ? vao({accessToken: r.access_token}) : loiDN('login'),
      error_callback: e => { if (e.type === 'popup_failed_to_open') loiDN('popup') }});
    // Tự hiện sẵn tài khoản khi mở trang, nếu trình duyệt cho phép
    google.accounts.id.initialize({client_id: S.cfg.clientId, context: 'signin', auto_select: true, itp_support: true, cancel_on_tap_outside: false, callback: r => vao({idToken: r.credential})});
    google.accounts.id.prompt();
  } catch { mayDN = null }
}
async function dangNhapGoogle() {
  if (!mayDN) { await chuanBiDN(); if (!mayDN) return nhac('Mạng yếu, bấm lại nhé'); }
  mayDN.requestAccessToken();
}

const loiDN = e => { if (hoi.open) hoi.close(); ve(e); veDau() };
let cho = null; // tiết mục đang xem dở lúc bấm đăng nhập, đăng nhập xong mở lại ngay
function moLai() { const b = cho && S.cfg.items.find(p => p.id === cho); cho = null; if (b) cuaTM(b) }

/* ---------- Người chấm ---------- */
const DAU = '<svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6"/></svg>';
const nhanDiem = k => S.diem = k.scores || {};
const daCham = () => S.cfg.items.filter(p => S.diem[p.id]).length;
const ghiThu = () => THU ? '<p class="thu">Bản xem thử, dữ liệu không được lưu</p>' : '';
const nutHD = nutI('hoi', 'Cách chấm điểm', 'data-hd');
const nhanO = b => S.diem[b.id] ? `<span class="nutc xong">${DAU}${S.diem[b.id]} điểm</span>` : S.cfg.open ? '<span class="nutc">Chấm điểm</span>' : '<span class="nutc dong1">Chưa chấm</span>';
function capNhat() { // chỉ vẽ lại nhãn và ô tiến độ để ảnh không nháy
  for (const l of $$('[data-li]')) { const b = S.cfg.items.find(p => p.id === l.dataset.li); if (!b) continue; l.className = S.diem[b.id] ? 'roi' : ''; l.querySelector('.kq').innerHTML = nhanO(b) }
  if ($('#oluot')) $('#oluot').innerHTML = oTienDo();
}
const oTienDo = () => { const n = daCham(), q = S.cfg.items.length;
  return `<img src="hoa-mai.webp" alt=""><div><b>${n >= q ? 'Bạn đã chấm xong, cảm ơn bạn!' : `Đã chấm ${n}/${q} tiết mục`}</b><i class="vach"><i style="width:${q ? n / q * 100 : 0}%"></i></i><span>${esc(S.user.email)}</span></div>${nutHD}` };
const nutDN = () => TRONG_APP ? `<div class="giua">${moNgoai()}</div>` : '<button type="button" class="btn" data-dn>Đăng Nhập Để Chấm Điểm</button>';
function oTren(e) {
  if (!S.cfg.open) return `<div class="luot"><img src="hoa-mai.webp" alt=""><div><b>Cổng chấm điểm đã đóng</b><span>Cảm ơn bạn đã tham gia!</span></div>${nutHD}</div>`;
  if (!S.user) return `<div class="dn" id="dn">${e ? loi(e) : ''}${TRONG_APP ? nutDN() : `<div id="gsi">${nutDN()}</div>`}</div>`;
  return `<div class="luot" id="oluot">${oTienDo()}</div>${e ? loi(e) : ''}`;
}
const hangNgoai = e => `<div class="ngoai ${S.user || !S.cfg.open ? 'da' : TRONG_APP ? 'app' : ''}"><div class="nd1">${oTren(e)}</div>${S.user || !S.cfg.open ? '' : nutHD}</div>`;
function ve(e) {
  main.className = 'vua';
  if (location.hash === '#quan-tri') return veQT();
  main.innerHTML = ghiThu() + hangNgoai(e) + `<section class="to" aria-label="Danh sách tiết mục"><ul class="luoi">${S.cfg.items.map((p, i) => `<li data-li="${esc(p.id)}"><button data-xem="${esc(p.id)}"><span class="t">${p.photos[0] ? img(p.photos[0], 800) : '<img src="bia-mau.webp" alt="">'}<i class="so1" style="font-style:normal">${i + 1}</i></span><span class="nd2"><b>${esc(p.name)}${p.unit ? `<small>${esc(p.unit)}</small>` : ''}</b><span class="kq"></span></span></button></li>`).join('')}</ul></section>`;
  if ($('#gsi') && !THU) chuanBiDN();
  capNhat();
}
document.addEventListener('click', async e => { if (e.target.id !== 'chep') return; const o = e.target.closest('div').querySelector('#daChep'); try { await navigator.clipboard.writeText(location.href); o.textContent = 'Đã sao chép. Dán vào Chrome hoặc Safari.' } catch { o.textContent = location.href } });

/* ---------- Chấm điểm: chọn số, đổi thoải mái, bấm Xác Nhận mới ghi ---------- */
let dangGui = false, dangXem = null, chon = 0;
const nhanChon = () => chon ? `Bạn chọn <b>${chon} điểm</b>. Xác nhận rồi thì không sửa được.` : 'Chọn số điểm rồi bấm Xác Nhận.';
function chonDiem(d) { // mới chọn, chưa gửi đi
  if (dangGui) return; chon = d;
  for (const n of $$('.diem button')) n.setAttribute('aria-pressed', Number(n.dataset.diem) === d);
  $('[data-xn]').disabled = false; $('#nhanl').innerHTML = nhanChon(); $('#cham .loi')?.remove();
}
const huy = (d, no) => `<div class="huy ${no ? 'no' : ''}">${d}</div>`;
function oCham(b, e) {
  const d = S.diem[b.id];
  if (d) return `${huy(d)}<h3>Bạn đã chấm ${d} điểm</h3><p class="nhanl">Điểm đã ghi nhận, không sửa được.</p>`;
  if (!S.cfg.open) return '<h3>Cổng chấm điểm đã đóng</h3>';
  if (!S.user) return TRONG_APP ? moNgoai() : `<p class="nhanl" style="margin-bottom:14px">Đăng nhập một lần, chấm được cả ${S.cfg.items.length} tiết mục.</p>${nutDN()}`;
  return `<h3>Bạn chấm mấy điểm?</h3><div class="diem">${DIEM.map(n => `<button type="button" data-diem="${n}" aria-label="${n} điểm" aria-pressed="${n === chon}">${n}</button>`).join('')}</div><button type="button" class="btn xn" data-xn ${chon ? '' : 'disabled'}>Xác Nhận</button><p class="nhanl" id="nhanl">${nhanChon()}</p>${e ? loi(e) : ''}`;
}
function cuaTM(b, thu) {
  if (!dangGui) chon = 0; dangXem = b;
  moCua(`<div style="padding-top:38px">${thongTin(b)}</div>${thu ? '' : `<div class="cham" id="cham" aria-live="polite">${oCham(b)}</div>`}`, 'bao');
}
async function xacNhanDiem() {
  const b = dangXem, d = chon;
  if (dangGui || !b || !d || S.diem[b.id]) return;
  dangGui = true;
  for (const n of $$('.diem button, [data-xn]')) n.disabled = true;
  $('[data-xn]').textContent = 'Đang ghi nhận…'; $('#cham .loi')?.remove();
  const k = await api('score', {item: b.id, score: d}); dangGui = false;
  const dangMo = hoi.open && dangXem === b && $('#cham');
  if (k.error === 'login') { ghiPhien(null); S.user = null; S.diem = {}; cho = b.id; if (hoi.open) hoi.close(); ve('login'); return veDau() }
  if (k.error === 'closed') { S.cfg.open = false; ve(); if (dangMo) $('#cham').innerHTML = '<h3>Cổng chấm điểm đã đóng</h3><p class="nhanl">Điểm vừa chọn không được ghi nhận.</p>'; else nhac('Cổng chấm điểm đã đóng'); return }
  if (k.scores) nhanDiem(k);
  capNhat(); const c = S.diem[b.id];
  if (!c) { if (dangMo) $('#cham').innerHTML = oCham(b, k.error || 'server'); else nhac('Chưa ghi nhận được, hãy chấm lại'); return }
  if (!dangMo) return nhac(`Đã ghi nhận ${c} điểm`);
  const con = S.cfg.items.length - daCham();
  $('#cham').innerHTML = `${huy(c, true)}<h3>${k.ok ? `Đã ghi nhận ${c} điểm` : `Bạn đã chấm ${c} điểm trước đó`}</h3><p class="nhanl">${con ? `Còn ${con} tiết mục chưa chấm.` : 'Bạn đã chấm đủ các tiết mục. Cảm ơn bạn!'}</p><button class="btn" style="margin-top:14px" data-dong>Đóng</button>`;
  $('#cham').scrollIntoView({block: 'nearest', behavior: 'smooth'});
}

/* ---------- Quản trị ---------- */
let QT = null, muc = 'kq', pin = maQT.doc() || '', hen, sua = null, cd = null, banSua = false;
const chepSau = o => JSON.parse(JSON.stringify(o));
const chuCong = mo => `<b>Cổng chấm điểm ${mo ? 'đang mở' : 'đã đóng'}</b>${mo ? 'Mọi người đang chấm điểm được.' : 'Không ai chấm điểm được nữa.'}`;
async function veQT(e) {
  clearInterval(hen); main.className = 'rong';
  if (!QT && pin && !e) { const k = await api('admin', {pin}); if (k.ok) QT = k; else { e = k.error; if (e === 'pin') { pin = ''; maQT.ghi(null) } } }
  if (location.hash !== '#quan-tri') return;
  if (!QT) {
    main.innerHTML = ghiThu() + `<form class="to" id="fpin"><h2>Quản trị</h2><label class="nhan" for="pin">Mã quản trị</label><input class="o" id="pin" autocomplete="off" required ${THU ? 'placeholder="Xem thử: gõ gì cũng được"' : ''}>${e ? loi(e) : ''}
     <div class="gui"><button class="link" type="button" data-mo="">Quay lại</button><button class="btn">Mở</button></div></form>`;
    $('#fpin').onsubmit = ev => { ev.preventDefault(); pin = $('#pin').value.trim(); $('#fpin .btn').disabled = true; if (!THU) maQT.ghi(pin); veQT() };
    return;
  }
  const MUC = {kq: 'Kết quả', tm: 'Tiết mục', qr: 'Mã QR', cd: 'Cài đặt'}, mo = QT.settings.open;
  main.innerHTML = ghiThu() + `<section class="to"><div class="khongin"><div class="dong"><h2>Quản trị</h2><button class="link" data-mo="">Về trang chấm</button></div>
    <div class="cong ${mo ? 'mo' : ''}"><span>${chuCong(mo)}</span><button class="btn ${mo ? '' : 'xanh'}" data-cong2>${mo ? 'Đóng cổng' : 'Mở cổng'}</button></div>
    <div class="chon">${Object.entries(MUC).map(([k, t]) => `<button class="btn phu" data-muc="${k}" aria-pressed="${muc === k}">${t}</button>`).join('')}</div></div><div id="khung"></div></section>`;
  ({kq: mucKQ, tm: mucTM, qr: mucQR, cd: mucCD})[muc]();
}
const khung = h => $('#khung').innerHTML = h;
async function luu(action, data, xong) {
  const b = $('#luu'), t = b.textContent; b.disabled = true; b.textContent = 'Đang lưu…'; $('#loi').innerHTML = '';
  const k = await api(action, {pin, ...data});
  if (!k.ok) { b.disabled = false; b.textContent = t; $('#loi').innerHTML = k.error === 'net' ? '<p class="loi" role="alert">Mạng yếu, chưa rõ đã lưu chưa. Tải lại trang để xem.</p>' : loi(k.error); return }
  QT = k; S.cfg = k.config; banSua = false; nhac(k.note || 'Đã lưu'); xong();
}

// Kết quả: xếp theo điểm trung bình
async function mucKQ(ngam) {
  if (!ngam) khung('<p>Đang tổng hợp…</p>');
  const k = await api('results', {pin});
  if (location.hash !== '#quan-tri' || muc !== 'kq' || !$('#khung')) return;
  if (!k.ok) { if (!ngam) khung(loi(k.error)); return }
  khung(`<div class="dong"><div class="so"><div><b>${so(k.voters)}</b>người chấm</div><div><b>${so(k.count)}</b>lượt chấm</div></div>${nutI('tin', 'Cách xếp hạng', 'data-xh')}</div>
    <ol class="bxh">${k.rows.map(r => `<li class="${r.rank && r.rank <= 3 ? 'top' : ''}"><span class="h">${r.rank || '–'}</span><div><b>${esc(r.name)}</b>${r.unit ? `<small class="hm"> · ${esc(r.unit)}</small>` : ''}<div class="thanhd"><i style="width:${r.avg * 10}%"></i></div><div class="phanbo">${DIEM.map((d, i) => `<span><b>${so(r.dist[i])}</b>${d}đ</span>`).join('')}</div></div><div class="d">${r.n ? r.avg.toLocaleString('vi-VN', {minimumFractionDigits: 2, maximumFractionDigits: 2}) : '–'}<small>${so(r.n)} lượt</small><small>tổng ${so(r.total)}</small></div></li>`).join('')}</ol>`);
  clearInterval(hen); hen = setInterval(() => document.hidden || mucKQ(true), 20000);
}

// Tiết mục
function mucTM() {
  if (sua) return suaTM();
  khung(`<div class="dong"><b>${QT.items.filter(p => p.show).length} tiết mục đang hiển thị</b><button class="btn phu" data-sua="">+ Thêm</button></div><div id="loi"></div>
   <ul class="hangbao" style="margin-top:14px">${QT.items.map(p => `<li class="${p.show ? '' : 'an'}">${p.photos[0] ? img(p.photos[0], 200, 'class="h"') : '<img class="h" src="bia-mau.webp" alt="">'}<div><b>${esc(p.name)}</b><small>${[p.unit && esc(p.unit), p.photos.length ? p.photos.length + ' ảnh' : 'Chưa có ảnh', p.show ? '' : 'Đang ẩn'].filter(Boolean).join(' · ')}</small></div><button class="btn phu" data-sua="${esc(p.id)}">Sửa</button></li>`).join('')}</ul>`);
}
function suaTM() {
  const p = sua;
  khung(`<form class="sua" id="fbao"><h3>${p.id ? 'Sửa tiết mục' : 'Thêm tiết mục'}</h3>
   <div class="hai"><label>Tên tiết mục<input class="o" id="b-name" maxlength="120" value="${esc(p.name)}" required></label><label>Đội biểu diễn<input class="o" id="b-unit" maxlength="160" value="${esc(p.unit)}"></label></div>
   <div class="o-nhan">Ảnh nhóm (tối đa 5, ảnh đầu làm bìa)<div class="kho" id="kho"></div></div>
   <label>Giới thiệu, không bắt buộc<textarea class="o" id="b-content" rows="4" maxlength="2000">${esc(p.content)}</textarea></label>
   <label class="bat"><input type="checkbox" id="b-show" ${p.show ? 'checked' : ''}>Hiển thị cho người chấm</label><div id="loi"></div>
   <div class="daylen">${p.id ? '<button type="button" class="link" data-xoabao style="color:var(--son);margin-right:auto">Xóa</button>' : ''}<button type="button" class="btn phu" data-huy>Hủy</button><button type="button" class="btn phu" data-thu>Xem thử</button><button class="btn" id="luu">Lưu</button></div></form>`);
  veKho();
  $('#fbao').oninput = e => { const k = e.target.id.slice(2); if (e.target.id !== 'b-anh' && e.target.id.startsWith('b-')) { p[k] = k === 'show' ? e.target.checked : e.target.value; banSua = true } };
  $('#fbao').onsubmit = e => { e.preventDefault(); if (dangTai) return nhac('Chờ ảnh tải xong'); luu('saveItem', {item: p}, () => { sua = null; veQT(); veDau() }) };
}
let dangTai = 0;
function veKho() {
  const p = sua; if (!p || !$('#kho')) return;
  $('#kho').innerHTML = p.photos.map((u, i) => `<div>${img(u, 400)}<span class="nut">${i ? `<button type="button" data-bia="${i}">Làm bìa</button>` : '<span></span>'}<button type="button" data-xoa="${i}">Xóa</button></span></div>`).join('') +
    (dangTai ? '<div class="them">Đang tải…</div>' : '') + (p.photos.length < 5 ? '<label class="them">+ Thêm ảnh<input type="file" id="b-anh" accept="image/*" multiple></label>' : '');
  if ($('#b-anh')) $('#b-anh').onchange = async e => {
    dangTai++; const ds = [...e.target.files].slice(0, 5 - p.photos.length); veKho();
    for (const f of ds) { const id = await taiAnh(f, p.id || 'moi', 1600); if (id) { p.photos.push(id); banSua = true } veKho() }
    dangTai--; veKho();
  };
}
async function taiAnh(f, ten, canh) { // thu nhỏ trên máy trước khi gửi để tải nhanh
  try {
    const b = await createImageBitmap(f, {imageOrientation: 'from-image'}), k = Math.min(1, canh / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
    const r = await api('upload', {pin, name: ten, data: c.toDataURL('image/jpeg', .85)});
    if (r.ok) return r.id; $('#loi').innerHTML = loi(r.error);
  } catch { $('#loi').innerHTML = loi('image') }
}

// Mã QR
function mucQR() {
  khung(`<div class="khongin"><p><b>Quét một mã là chấm được cả ${QT.config.items.length} tiết mục.</b></p>${THU ? '<p><b>Mã xem thử, chưa dùng để in.</b></p>' : '<p><button class="btn" data-in>In mã QR</button></p>'}</div>
   <div class="qr" id="qrchung"><div class="the"><div class="t"><img src="logo-dmx.png" alt="DMX"></div><h3>${esc(S.cfg.title)}</h3><div class="dv">Chấm điểm tiết mục văn nghệ</div>${maQR(link())}${THU ? '' : '<button class="link khongin" data-png>Tải ảnh mã QR</button>'}<div class="c">Mở Camera quét để chấm điểm</div></div></div>`);
}

// Cài đặt
function mucCD() {
  cd ||= chepSau(QT.settings);
  khung(`<form class="sua" id="fcd"><label>Tiêu đề<input class="o" id="c-title" maxlength="80" value="${esc(cd.title)}" required></label>
   <div class="o-nhan">Banner ngang, hiện trọn không cắt (khoảng 1600 × 900)<div class="kho" id="khob"></div></div>
   <label>Thể lệ, hiện khi bấm dấu ?<textarea class="o" id="c-guide" rows="5" maxlength="3000">${esc(cd.guide)}</textarea></label>
   <div id="loi"></div><div class="daylen"><button class="btn" id="luu">Lưu cài đặt</button></div></form>`);
  const veB = dang => {
    $('#khob').innerHTML = cd.banner ? `<div>${img(cd.banner, 600)}<span class="nut"><span></span><button type="button" id="bob">Dùng cảnh sân khấu</button></span></div>` : `<label class="them">${dang ? 'Đang tải…' : '+ Chọn banner'}<input type="file" id="c-anh" accept="image/*"></label>`;
    if ($('#bob')) $('#bob').onclick = () => { cd.banner = ''; banSua = true; veB() };
    if ($('#c-anh')) $('#c-anh').onchange = async e => { const f = e.target.files[0]; if (!f) return; veB(true); const id = await taiAnh(f, 'banner', 2000); if (id) { cd.banner = id; banSua = true } if ($('#khob')) veB() };
  };
  veB();
  $('#fcd').oninput = e => { const k = e.target.id.slice(2); if (k in cd) { cd[k] = e.target.value; banSua = true } };
  $('#fcd').onsubmit = e => { e.preventDefault(); luu('saveSettings', {settings: cd}, () => { cd = null; apDung(); veQT() }) };
}
const boSua = () => { banSua = false; sua = cd = null };
const roiDi = async () => !banSua || await xacNhan('Bỏ thay đổi chưa lưu?', '', 'Bỏ thay đổi', 'Ở lại');
addEventListener('beforeunload', e => { if (banSua) e.preventDefault() });

/* ---------- Mã QR ---------- */
const link = () => location.origin + location.pathname + '';
const qr = t => { const q = qrcode(0, 'Q'); q.addData(t); q.make(); return q };
function maQR(t) {
  const q = qr(t), n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="Mã QR"><path d="${d}" fill="#2B1010"/></svg>`;
}
function taiPNG() {
  const q = qr(link()), n = q.getModuleCount(), k = 20, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = (n + 8) * k; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#2B1010';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 4) * k, (y + 4) * k, k, k);
  const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'QR_Van-Nghe.png'; a.click();
}

/* ---------- Điều hướng ---------- */
document.addEventListener('click', async ev => {
  const t = ev.target.closest('button'); if (!t) return; const d = t.dataset;
  if (t.id === 'nutbtc') { if (location.hash === '#quan-tri') veDau(); else location.hash = 'quan-tri' }
  else if ('hd' in d) huongDan();
  else if ('xh' in d) moCua('<h3>Cách xếp hạng</h3><p>Xếp theo điểm trung bình, vì số người chấm mỗi tiết mục có thể khác nhau. Bằng điểm trung bình thì đồng hạng.</p><p class="nho">Bảng tự làm mới mỗi 20 giây.</p>');
  else if ('anh' in d) phongTo(dangXem.photos, Number(d.anh));
  else if ('them' in d) { const p = t.previousElementSibling; t.textContent = p.classList.toggle('gon') ? 'Xem thêm' : 'Thu gọn' }
  else if ('xem' in d) { const b = S.cfg.items.find(p => p.id === d.xem); if (b) cuaTM(b) }
  else if ('diem' in d) chonDiem(Number(d.diem));
  else if ('xn' in d) xacNhanDiem();
  else if ('dn' in d) {
    cho = hoi.contains(t) && dangXem ? dangXem.id : null;
    if (!THU) return dangNhapGoogle();
    moCua(`<h3>Chọn tài khoản</h3><p class="nho">Mô phỏng cho bản xem thử. Bản chính thức hiện các tài khoản Google đang có trên máy.</p>${['Nguyễn Văn Mẫu', 'Trần Thị Mẫu'].map((n, i) => `<button type="button" class="tk" data-vaothu="mau${i + 1}@gmail.com"><i>${n[0]}</i><span><b>${n}</b>mau${i + 1}@gmail.com</span></button>`).join('')}`);
  }
  else if ('vaothu' in d) { hoi.close(); S.session = d.vaothu; const k = await api('boot'); S.user = k.user; nhanDiem(k); ve(); moLai() }
  else if ('muc' in d) { if (d.muc !== muc || sua) { if (!await roiDi()) return; boSua(); muc = d.muc; veQT() } }
  else if ('sua' in d) { sua = d.sua ? chepSau(QT.items.find(p => p.id === d.sua)) : {id: '', name: '', unit: '', content: '', photos: [], show: true}; suaTM(); veDau() }
  else if ('huy' in d) { if (await roiDi()) { boSua(); mucTM(); veDau() } }
  else if ('xoabao' in d) { if (await xacNhan(`Xóa ${esc(sua.name)}?`, 'Ảnh và nội dung của tiết mục này sẽ mất. Tiết mục đã có người chấm thì chỉ bị ẩn.', 'Xóa', 'Giữ lại')) luu('deleteItem', {id: sua.id}, () => { sua = null; veQT(); veDau() }) }
  else if ('thu' in d) cuaTM(sua, true);
  else if ('bia' in d) { sua.photos.unshift(...sua.photos.splice(d.bia, 1)); banSua = true; veKho() }
  else if ('xoa' in d) { sua.photos.splice(d.xoa, 1); banSua = true; veKho() }
  else if ('cong2' in d) {
    const mo = !QT.settings.open;
    if (!await xacNhan(mo ? 'Mở cổng chấm điểm?' : 'Đóng cổng chấm điểm?', mo ? 'Mọi người sẽ chấm điểm được.' : 'Từ lúc này không ai chấm điểm được nữa. Kết quả được giữ nguyên.', mo ? 'Mở cổng' : 'Đóng cổng', 'Hủy')) return;
    t.disabled = true; const k = await api('setOpen', {pin, open: mo}); t.disabled = false;
    if (!k.ok) return moCua(`<h3>Chưa thực hiện được</h3>${loi(k.error)}`);
    QT.settings.open = S.cfg.open = mo; if (cd) cd.open = mo; nhac(mo ? 'Đã mở cổng' : 'Đã đóng cổng');
    const c = $('.cong'); c.classList.toggle('mo', mo); c.querySelector('span').innerHTML = chuCong(mo); t.classList.toggle('xanh', !mo); t.textContent = mo ? 'Đóng cổng' : 'Mở cổng';
    if (muc === 'kq') mucKQ(true);
  }
  else if ('png' in d) taiPNG();
  else if ('in' in d) print();
  else if ('mo' in d) { if (!await roiDi()) return; boSua(); clearInterval(hen); if (THU) location.hash = ''; else { history.replaceState(null, '', location.pathname); ve() } veDau() }
});
addEventListener('hashchange', () => { if (S.cfg) { clearInterval(hen); if (hoi.open) hoi.close(); ve(); veDau() } });

/** Tiêu đề luôn nằm trên một dòng: tên dài thì tự thu nhỏ chữ cho vừa bề ngang. */
function vuaDong() {
  const t = $('#ten'), v = document.createRange(); t.style.fontSize = ''; v.selectNodeContents(t);
  for (let i = 0, co = parseFloat(getComputedStyle(t).fontSize); i < 5; i++) { // đo lại sau mỗi lần thu, vì máy bật chữ lớn tự phóng cỡ chữ
    const r = v.getBoundingClientRect().width / t.clientWidth; if (r <= 1) break;
    co = co / r * .985; t.style.fontSize = co + 'px';
  }
}
addEventListener('resize', vuaDong); addEventListener('load', vuaDong); document.fonts?.ready.then(vuaDong);
function apDung() { $('#ten').textContent = document.title = S.cfg.title; vuaDong(); banner(S.cfg.banner || '') }
(async () => {
  const k = await api('boot');
  if (!k.ok) { main.innerHTML = `<section class="to giua">${loi('server')}<button class="btn" id="lai">Thử lại</button></section>`; $('#lai').onclick = () => location.reload(); return banner('') }
  S.cfg = k.config; S.user = k.user || null; nhanDiem(k);
  if (!k.user && S.session) ghiPhien(null);
  apDung(); ve();
})();
}
