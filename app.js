{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], main = $('#main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const so = n => Number(n).toLocaleString('vi-VN', {maximumFractionDigits: 2});
const CH = window.CAU_HINH || {}, THU = !CH.API;
const kho = (k, ls) => ({ // bộ nhớ trình duyệt có thể bị chặn, web vẫn phải chạy
  doc: () => { try { return ls().getItem(k) } catch { return null } },
  ghi: v => { try { v == null ? ls().removeItem(k) : ls().setItem(k, v) } catch {} }
});
const phien = kho('dmx-phien', () => localStorage), maQT = kho('dmx-qt', () => sessionStorage);
const IC = {hoi: '<circle cx="12" cy="12" r="10"/><path d="M9.2 9.2a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1-1.4 2M12 17.2v.1"/>', tin: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7.3v.1"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'};
const nutI = (k, nhan, d) => `<button type="button" class="i ${k === 'x' ? 'x' : ''}" aria-label="${esc(nhan)}" ${d}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg></button>`;

/* ---------- Gọi máy chủ, tự thử lại khi mạng yếu hoặc đông người ---------- */
async function api(action, data = {}) {
  data = {session: S.session, ...data};
  if (THU) return MAU(action, data);
  let cuoi;
  for (let i = 0; i < 4; i++) {
    if (i) await new Promise(r => setTimeout(r, 700 * 2 ** i * (.6 + Math.random() * .8)));
    const ngat = new AbortController(), hen = setTimeout(() => ngat.abort(), action === 'upload' ? 90000 : 30000);
    try {
      const r = await fetch(CH.API, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({action, ...data}), signal: ngat.signal});
      const j = await r.json();
      if (j.ok || !['busy', 'server'].includes(j.error)) { j.lan = i; return j }
      cuoi = j;
    } catch { cuoi = {ok: false, error: 'net'} } finally { clearTimeout(hen) }
    if (['savePaper', 'upload', 'setCount'].includes(action) && cuoi.error === 'net') break; // tránh thêm trùng khi không rõ lần trước đã lưu chưa
  }
  return cuoi;
}

/* ---------- Trạng thái ---------- */
const S = {session: THU ? null : phien.doc(), user: null, voted: {}, cfg: null, bao: null, diem: {}, nx: ''};
const LOI = {
  net: 'Mạng yếu, chưa gửi được. Bấm lại nhé.', busy: 'Đang đông người gửi. Chờ vài giây rồi bấm lại.', server: 'Máy chủ chưa phản hồi. Chờ vài giây rồi bấm lại.',
  login: 'Hãy đăng nhập lại.', domain: 'Email này không được phép chấm. Hãy chọn tài khoản khác.', closed: 'Đã khóa chấm điểm.', paper: 'Không tìm thấy tờ báo. Hãy quét lại mã.',
  scores: 'Hạng mục vừa thay đổi. Tải lại trang để chấm.', pin: 'Mã quản trị chưa đúng.', locked: 'Nhập sai quá nhiều lần. Thử lại sau 10 phút.', name: 'Chưa nhập tên.', count: 'Số lượng phải từ 1 đến 200.', image: 'Ảnh này không dùng được. Hãy chọn ảnh JPG hoặc PNG.'
};
const loi = e => `<p class="loi" role="alert">${LOI[e] || LOI.server}</p>`;
const gio = t => { const d = new Date(t), h = n => String(n).padStart(2, '0'); return `${h(d.getHours())}:${h(d.getMinutes())} ngày ${h(d.getDate())}/${h(d.getMonth() + 1)}` };
const maBao = () => (new URLSearchParams(location.search).get('bao') || (/^#(quan-tri|)$/.test(location.hash) ? '' : location.hash.slice(1))).trim().toUpperCase();
const nhap = () => kho('dmx-nhap-' + S.bao?.id, () => sessionStorage);
const ghiPhien = s => { S.session = s; if (!THU) phien.ghi(s) };
const veDau = () => scrollTo({top: main.offsetTop - 12, behavior: 'smooth'});

/* ---------- Cửa sổ nhỏ ---------- */
const hoi = $('#hoi'), xem = $('#xem');
function moCua(h) { hoi.innerHTML = nutI('x', 'Đóng', 'data-dong') + h; if (!hoi.open) hoi.showModal(); hoi.scrollTop = 0 }
for (const d of [hoi, xem]) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-dong]')) d.close() });
const xacNhan = (tieuDe, chu, nut, huy = 'Xem lại') => new Promise(ok => {
  moCua(`<h3>${tieuDe}</h3>${chu ? `<p>${chu}</p>` : ''}<div class="hang"><button class="btn phu" data-dong>${huy}</button><button class="btn" id="dongy">${nut}</button></div>`);
  let kq = false; $('#dongy').onclick = () => { kq = true; hoi.close() }; hoi.addEventListener('close', () => ok(kq), {once: true});
});
let henNhac; const nhac = t => { const n = $('#nhac'); n.textContent = t; n.hidden = false; clearTimeout(henNhac); henNhac = setTimeout(() => n.hidden = true, 2500) };
const huongDan = () => moCua(`<h3>Cách chấm</h3><ol><li>Mở Camera, quét mã QR trên tờ báo.</li><li>Đăng nhập Google.</li><li>Xem ảnh và nội dung, cho điểm từng hạng mục.</li><li>Bấm Gửi điểm. Gửi rồi không sửa được.</li></ol>
  <p>Mỗi Gmail chấm mỗi tờ báo một lần.</p>${S.cfg.guide ? `<h3>Thể lệ</h3><p class="nd">${esc(S.cfg.guide)}</p>` : ''}<p class="nho">Ban tổ chức lưu tên, Gmail và điểm của bạn để tránh chấm trùng.</p>`);

/* ---------- Ảnh ---------- */
const laLink = u => /^(https?|blob|data):|\.(webp|png|jpe?g)$/i.test(u);
const idDrive = u => (u.match(/drive\.google\.com.*?(?:\/d\/|[?&]id=)([\w-]{20,})/) || [])[1] || (laLink(u) ? '' : u);
const anhURL = (u, w) => { const id = idDrive(u); return id ? `https://lh3.googleusercontent.com/d/${id}=w${w}` : u };
const img = (u, w, them = '') => `<img src="${esc(anhURL(u, w))}" data-id="${esc(idDrive(u))}" data-w="${w}" alt="" loading="lazy" referrerpolicy="no-referrer" ${them}>`;
addEventListener('error', e => { // ảnh Drive lỗi thì thử đường dẫn thứ hai
  const i = e.target; if (i.tagName !== 'IMG' || !i.dataset.id || i.dataset.lai) return;
  i.dataset.lai = 1; i.src = `https://drive.google.com/thumbnail?id=${i.dataset.id}&sz=w${i.dataset.w}`;
}, true);
function phongTo(ds, i) {
  xem.innerHTML = `<div class="ds">${ds.map(u => `<div>${img(u, 1600)}</div>`).join('')}</div>` + nutI('x', 'Đóng', 'data-dong'); xem.showModal();
  const d = xem.firstChild; d.scrollLeft = i * d.clientWidth;
  d.onclick = e => { if (e.target.tagName === 'IMG') e.target.classList.toggle('to2'); else xem.close() };
}
const tongQuan = (b, dau) => {
  const n = b.photos?.length || 0, dai = (b.content || '').length > 150 || (b.content || '').split('\n').length > 3;
  return (n ? `<div class="anh ${n > 1 ? 'nhieu' : ''}">${b.photos.map((u, i) => `<button type="button" data-anh="${i}" aria-label="Phóng to ảnh ${i + 1}">${img(u, 1000)}${n > 1 ? `<i>${i + 1}/${n}</i>` : ''}</button>`).join('')}</div>` : '') +
    `<div class="dong"><h2>${esc(b.name)}</h2>${dau || ''}</div>${b.unit ? `<p class="nho">${esc(b.unit)}</p>` : ''}${b.topic ? `<p class="chude">${esc(b.topic)}</p>` : ''}` +
    (b.content ? `<p class="nd ${dai ? 'gon' : ''}">${esc(b.content)}</p>${dai ? '<button type="button" class="link" data-them>Xem thêm</button>' : ''}` : '');
};
let baoDangXem; // tờ báo mà các nút ảnh trên màn hình đang thuộc về
const cuaBao = b => { baoDangXem = b; moCua(`<div style="padding-top:34px">${tongQuan(b)}</div>`) };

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
const moNgoai = () => `<h3>Mở bằng ${ANDROID ? 'Chrome' : 'Safari'} để chấm</h3>
  ${ANDROID ? `<a class="btn" style="text-decoration:none" href="intent://${esc(location.href.replace(/^https?:\/\//, ''))}#Intent;scheme=https;package=com.android.chrome;end">Mở bằng Chrome</a>` : ''}
  <p><button class="btn phu" id="chep">Sao chép liên kết</button></p><p class="nho" id="daChep">Hoặc mở Camera và quét lại mã QR.</p>`;

/* ---------- Đăng nhập Google ---------- */
let gsi;
const taiGsi = () => gsi ||= new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client?hl=vi'; s.onload = ok; s.onerror = () => { gsi = null; ko() }; document.head.append(s) });
async function nutGoogle() {
  const o = $('#gsi');
  if (!S.cfg.clientId) return o.innerHTML = '<p class="loi">Chưa có Google Client ID ở tab Cấu hình.</p>';
  try {
    await taiGsi();
    google.accounts.id.initialize({client_id: S.cfg.clientId, callback: async r => {
      o.textContent = 'Đang đăng nhập…';
      const k = await api('login', {idToken: r.credential});
      if (!k.ok) return ve(k.error);
      ghiPhien(k.session); S.user = k.user; S.voted = k.voted; ve();
    }});
    google.accounts.id.renderButton(o, {theme: 'filled_blue', size: 'large', text: 'signin_with', shape: 'pill', width: Math.min(300, o.clientWidth), locale: 'vi'});
  } catch { o.innerHTML = '<p class="loi">Chưa tải được nút đăng nhập. Hãy tải lại trang.</p>' }
}
function doiTaiKhoan() { ghiPhien(null); S.user = null; S.voted = {}; try { google.accounts.id.disableAutoSelect() } catch {} ve() }

/* ---------- Người chấm ---------- */
const nguoi = () => S.user ? `<div class="nguoi"><span>${esc(S.user.email)}</span><button type="button" class="link" data-doi>Đổi</button></div>` : '';
const daXong = () => `${S.cfg.papers.filter(p => S.voted[p.id]).length}/${S.cfg.papers.length} tờ đã chấm`;
const ghiThu = () => THU ? '<p class="thu">Bản xem thử, dữ liệu không được lưu</p>' : '';
const nutHD = nutI('hoi', 'Cách chấm', 'data-hd');

function ve(e) {
  main.className = '';
  if (location.hash === '#quan-tri') return veQT();
  const ma = maBao(); S.bao = S.cfg.papers.find(p => p.id.toUpperCase() === ma) || null; baoDangXem = S.bao;
  if (!ma) return veTrangChu();
  if (S.bao && S.user && S.voted[S.bao.id]) return veDaCham();
  if (S.bao && S.user && S.cfg.open) return vePhieu(e);
  main.innerHTML = ghiThu() + `<section class="to">${!S.bao ? `<h2>Không tìm thấy tờ báo</h2><p>Hãy quét lại mã QR.</p>` : tongQuan(S.bao, nutHD) + (!S.cfg.open ? loi('closed') : dangNhap(e))}</section>`;
  if ($('#gsi')) nutGoogle();
  $('#dnthu')?.addEventListener('submit', async ev => { ev.preventDefault(); S.session = $('#emailthu').value.trim().toLowerCase(); const k = await api('boot'); S.user = k.user; S.voted = k.voted; ve() });
  $('#chep')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href); $('#daChep').textContent = 'Đã sao chép. Dán vào Chrome hoặc Safari.' } catch { $('#daChep').textContent = location.href } });
}
function dangNhap(e) {
  if (TRONG_APP) return `<div class="giua" style="margin-top:22px">${moNgoai()}</div>`;
  return (e ? loi(e) : '') + (THU ? `<form id="dnthu"><label class="nhan" for="emailthu">Gmail</label><input class="o" id="emailthu" type="email" required placeholder="ten@gmail.com"><div class="giua"><button class="btn">Vào chấm</button></div></form>` : '<div id="gsi"></div>');
}
function veTrangChu() {
  main.innerHTML = ghiThu() + `<section class="to"><div class="dong"><h2>Quét QR trên tờ báo để chấm</h2>${nutHD}</div>${S.user ? `<p class="nho"><b>${daXong()}</b></p>` : ''}
   <ul class="luoi">${S.cfg.papers.map(p => `<li><button data-xem="${esc(p.id)}"><span class="t">${p.photos[0] ? img(p.photos[0], 400) : '<img class="tr" src="hoa-mai.webp" alt="">'}${S.voted[p.id] ? '<span class="ok"><svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6"/></svg></span>' : ''}</span><b>${esc(p.name)}${p.unit ? `<small>${esc(p.unit)}</small>` : ''}</b></button></li>`).join('')}</ul>${nguoi()}</section>`;
}
function vePhieu(e) {
  S.diem = {}; S.nx = '';
  try { const n = JSON.parse(nhap().doc()); if (n) [S.diem, S.nx] = n } catch {}
  const o = c => {
    if (c.max > 10) return `<input type="range" name="${esc(c.id)}" min="1" max="${c.max}" value="${S.diem[c.id] ||= Math.ceil(c.max / 2)}" aria-label="${esc(c.name)}">`;
    return `<div class="diem ${c.max > 5 ? 'd10' : ''}">${Array.from({length: c.max}, (_, i) => `<label><input type="radio" name="${esc(c.id)}" value="${i + 1}" ${S.diem[c.id] === i + 1 ? 'checked' : ''}><span>${i + 1}</span></label>`).join('')}</div>`;
  };
  main.innerHTML = ghiThu() + `<form class="to" id="phieu">${tongQuan(S.bao, nutHD)}${nguoi()}
   ${S.cfg.criteria.map(c => `<fieldset><legend><span class="dong"><span>${esc(c.name)}</span>${c.desc ? nutI('tin', 'Diễn giải ' + c.name, `data-hm="${esc(c.id)}"`) : ''}<output data-ra="${esc(c.id)}"></output></span></legend>${o(c)}</fieldset>`).join('')}
   <details ${S.nx ? 'open' : ''}><summary>+ Lời nhắn</summary><textarea class="o" id="nx" rows="2" maxlength="500" aria-label="Lời nhắn cho nhóm làm báo">${esc(S.nx)}</textarea></details>
   <div id="loi">${e ? loi(e) : ''}</div>
   <div class="gui"><div class="tong" id="tong" aria-live="polite"></div><button class="btn" id="nutgui">Gửi điểm</button></div></form>`;
  const f = $('#phieu');
  const tinh = () => {
    let t = 0, m = 0;
    S.cfg.criteria.forEach(c => { const v = S.diem[c.id], w = c.weight || 1; m += c.max * w; if (v) t += v * w; f.querySelector(`[data-ra="${CSS.escape(c.id)}"]`).textContent = v ? `${v}/${c.max}` : '' });
    $('#tong').innerHTML = `${so(t)}<small>/${so(m)}</small>`; return [t, m];
  };
  tinh();
  f.addEventListener('input', ev => { const x = ev.target; if (x.id === 'nx') S.nx = x.value; else S.diem[x.name] = Number(x.value); nhap().ghi(JSON.stringify([S.diem, S.nx])); tinh(); $('#loi').innerHTML = '' });
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    const thieu = S.cfg.criteria.filter(c => !S.diem[c.id]);
    if (thieu.length) { $('#loi').innerHTML = `<p class="loi" role="alert">Còn thiếu: ${thieu.map(c => esc(c.name)).join(', ')}</p>`; f.elements[thieu[0].id]?.[0]?.closest('fieldset').scrollIntoView({block: 'center', behavior: 'smooth'}); return }
    const [t, m] = tinh();
    if (await xacNhan(`Gửi ${so(t)}/${so(m)} điểm?`, 'Gửi rồi không sửa được.', 'Gửi điểm')) gui();
  });
}
async function gui() {
  const b = $('#nutgui'), id = S.bao.id; b.disabled = true; b.textContent = 'Đang gửi…';
  const k = await api('vote', {paper: id, scores: Object.fromEntries(S.cfg.criteria.map(c => [c.id, S.diem[c.id]])), comment: S.nx});
  if (k.voted) S.voted = k.voted;
  if (k.ok || (k.error === 'voted' && k.lan > 0)) { nhap().ghi(null); return veDaCham(true) } // lần gửi trước đã tới nơi, chỉ mất phản hồi
  if (k.error === 'voted') return veDaCham();
  if (k.error === 'login') { ghiPhien(null); S.user = null; return ve('login') }
  b.disabled = false; b.textContent = 'Gửi điểm'; $('#loi').innerHTML = loi(k.error);
}
function veDaCham(moi) {
  const v = S.voted[S.bao.id];
  main.innerHTML = ghiThu() + `<section class="to giua"><img class="dau ${moi ? 'no' : ''}" src="hoa-mai.webp" alt=""><h2>${moi ? 'Đã ghi nhận' : 'Bạn đã chấm tờ này'}</h2>
   <p class="chude">${esc(S.bao.name)}</p><div class="tong" style="margin-top:6px">${so(v.total)}<small>/${so(v.max)}</small></div>
   <p class="nho">${v.time ? gio(v.time) + ' · ' : ''}${daXong()}</p><button class="btn" data-mo="">Xem các tờ báo</button></section>`;
  veDau();
}

/* ---------- Quản trị ---------- */
let QT = null, kq = null, muc = 'kq', pin = maQT.doc() || '', hen, sua = null, dsHM = null, cd = null, banSua = false;
const chepSau = o => JSON.parse(JSON.stringify(o));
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
  const MUC = {kq: 'Kết quả', bao: 'Tờ báo', hm: 'Hạng mục', qr: 'Mã QR', cd: 'Cài đặt'};
  main.innerHTML = ghiThu() + `<section class="to"><div class="khongin"><div class="dong"><h2>Quản trị</h2><button class="link" data-mo="">Về trang chấm</button></div>
    <div class="chon">${Object.entries(MUC).map(([k, t]) => `<button class="btn phu" data-muc="${k}" aria-pressed="${muc === k}">${t}</button>`).join('')}</div></div><div id="khung"></div></section>`;
  ({kq: mucKQ, bao: mucBao, hm: mucHM, qr: mucQR, cd: mucCD})[muc]();
}
const khung = h => $('#khung').innerHTML = h;
async function luu(action, data, xong) {
  const b = $('#luu'), t = b.textContent; b.disabled = true; b.textContent = 'Đang lưu…'; $('#loi').innerHTML = '';
  const k = await api(action, {pin, ...data});
  if (!k.ok) { b.disabled = false; b.textContent = t; $('#loi').innerHTML = loi(k.error); return }
  QT = k; S.cfg = k.config; banSua = false; nhac(k.note || 'Đã lưu'); xong();
}

// Kết quả
async function mucKQ(ngam) {
  if (!ngam) khung('<p>Đang tổng hợp…</p>');
  const k = await api('results', {pin});
  if (location.hash !== '#quan-tri' || muc !== 'kq' || !$('#khung')) return;
  if (!k.ok) { if (!ngam) khung(loi(k.error)); return }
  kq = k; const cr = S.cfg.criteria, max = cr.reduce((a, c) => a + c.max * (c.weight || 1), 0);
  khung(`<div class="dong"><div class="so"><div><b>${so(kq.votes)}</b>phiếu</div><div><b>${so(kq.voters)}</b>người chấm</div></div>${nutI('tin', 'Cách xếp hạng', 'data-xh')}</div>
    <ol class="bxh">${kq.rows.map((r, i) => `<li class="${r.votes && i < 3 ? 'top' : ''}"><span class="h">${r.votes ? i + 1 : '–'}</span><div><b>${esc(r.name)}</b><div class="thanhd"><i style="width:${r.votes ? Math.min(100, r.avg / max * 100) : 0}%"></i></div>
     <small class="hm">${cr.filter(c => r.by[c.id] != null).map(c => `${esc(c.name)} ${so(r.by[c.id])}`).join(' · ')}</small></div><div class="d">${r.votes ? so(r.avg) : '–'}<small>${r.votes} phiếu</small></div></li>`).join('')}</ol>`);
  clearInterval(hen); hen = setInterval(() => document.hidden || mucKQ(true), 30000);
}

// Tờ báo
function mucBao() {
  if (sua) return suaBao();
  const n = QT.papers.filter(p => p.show).length;
  khung(`<div class="dong" style="flex-wrap:wrap"><form class="soto" id="fso"><b>Số tờ báo</b><button type="button" class="btn phu" data-bot aria-label="Bớt một tờ">−</button><input class="o" type="number" id="s-to" min="1" max="200" value="${n}" aria-label="Số tờ báo" required><button type="button" class="btn phu" data-cong aria-label="Thêm một tờ">+</button><button class="btn" id="luu" hidden>Áp dụng</button>${nutI('tin', 'Giải thích số lượng', 'data-soto')}</form><button class="btn" data-sua="">Thêm tờ báo</button></div><div id="loi"></div>
   <ul class="hangbao" style="margin-top:14px">${QT.papers.map(p => `<li class="${p.show ? '' : 'an'}">${p.photos[0] ? img(p.photos[0], 200, 'class="h"') : '<span class="h"></span>'}<div><b>${esc(p.name)}</b><small>${[p.unit && esc(p.unit), p.photos.length ? p.photos.length + ' ảnh' : 'Chưa có ảnh', p.content || p.topic ? '' : 'Chưa có nội dung', p.show ? '' : 'Đang ẩn'].filter(Boolean).join(' · ')}</small></div><button class="btn phu" data-sua="${esc(p.id)}">Sửa</button></li>`).join('')}</ul>`);
  const o = $('#s-to'), doi = () => { $('#luu').hidden = !o.value || Number(o.value) === n };
  $('[data-bot]').onclick = () => { o.value = Math.max(1, Number(o.value) - 1); doi() }; $('[data-cong]').onclick = () => { o.value = Math.min(200, Number(o.value) + 1); doi() }; o.oninput = doi;
  $('#fso').onsubmit = async e => {
    e.preventDefault(); const m = Number(o.value), bo = QT.papers.filter(p => p.show).slice(m); if (m === n) return;
    if (bo.length && !await xacNhan(`Giảm còn ${m} tờ báo?`, `Sẽ bỏ: ${bo.slice(0, 6).map(p => esc(p.name)).join(', ')}${bo.length > 6 ? ` và ${bo.length - 6} tờ nữa` : ''}.`, 'Giảm', 'Giữ nguyên')) return;
    luu('setCount', {count: m}, veQT);
  };
}
function suaBao() {
  const p = sua;
  khung(`<form class="sua" id="fbao"><h3>${p.id ? 'Sửa ' + esc(p.id) : 'Thêm tờ báo'}</h3>
   <div class="hai"><label>Tên tờ báo<input class="o" id="b-name" maxlength="120" value="${esc(p.name)}" required></label><label>Đơn vị thực hiện<input class="o" id="b-unit" maxlength="160" value="${esc(p.unit)}"></label></div>
   <div class="o-nhan">Ảnh (tối đa 8, ảnh đầu làm bìa)<div class="kho" id="kho"></div></div>
   <label>Chủ đề<input class="o" id="b-topic" maxlength="200" value="${esc(p.topic)}"></label>
   <label>Nội dung cho người chấm xem<textarea class="o" id="b-content" rows="8" maxlength="3000" placeholder="Ý tưởng, thông điệp, các bài viết chính, chất liệu…">${esc(p.content)}</textarea></label>
   <label class="bat"><input type="checkbox" id="b-show" ${p.show ? 'checked' : ''}>Hiển thị cho người chấm</label><div id="loi"></div>
   <div class="daylen">${p.id ? '<button type="button" class="link" data-xoabao style="color:var(--son);margin-right:auto">Xóa tờ báo</button>' : ''}<button type="button" class="btn phu" data-huy>Hủy</button><button type="button" class="btn phu" data-thu>Xem thử</button><button class="btn" id="luu">Lưu</button></div></form>`);
  veKho();
  $('#fbao').oninput = e => { const k = e.target.id.slice(2); if (e.target.id.startsWith('b-')) { p[k] = k === 'show' ? e.target.checked : e.target.value; banSua = true } };
  $('#fbao').onsubmit = e => { e.preventDefault(); if (dangTai) return nhac('Chờ ảnh tải xong'); luu('savePaper', {paper: p}, () => { sua = null; veQT(); veDau() }) };
}
let dangTai = 0;
function veKho() {
  const p = sua; if (!p || !$('#kho')) return;
  $('#kho').innerHTML = p.photos.map((u, i) => `<div>${img(u, 400)}<span class="nut">${i ? `<button type="button" data-bia="${i}">Làm bìa</button>` : '<span></span>'}<button type="button" data-xoa="${i}">Xóa</button></span></div>`).join('') +
    (dangTai ? '<div class="them">Đang tải…</div>' : '') + (p.photos.length < 8 ? '<label class="them">+ Thêm ảnh<input type="file" id="b-anh" accept="image/*" multiple></label>' : '');
  if ($('#b-anh')) $('#b-anh').onchange = async e => {
    dangTai++; const ds = [...e.target.files].slice(0, 8 - p.photos.length); veKho();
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

// Hạng mục
function mucHM() {
  dsHM ||= chepSau(QT.criteria);
  khung(`<div class="dong"><b>Tổng ${so(dsHM.filter(c => c.show).reduce((a, c) => a + c.max * c.weight, 0))} điểm</b>${nutI('tin', 'Giải thích hệ số', 'data-heso')}</div>${QT.votes ? `<p class="loi">Đã có ${so(QT.votes)} phiếu. Đổi hạng mục lúc này làm điểm các phiếu không còn so sánh được.</p>` : ''}
   <form id="fhm" style="margin-top:14px">${dsHM.map((c, i) => `<div class="hmuc"><input class="o" id="h-${i}-name" value="${esc(c.name)}" maxlength="80" placeholder="Tên hạng mục" aria-label="Tên hạng mục" required><textarea class="o" id="h-${i}-desc" rows="2" maxlength="1000" placeholder="Diễn giải, hiện khi người chấm bấm ⓘ" aria-label="Diễn giải">${esc(c.desc)}</textarea>
     <div class="ba"><label>Tối đa<input class="o" type="number" id="h-${i}-max" min="1" max="100" value="${c.max}" required></label><label>Hệ số<input class="o" type="number" id="h-${i}-weight" min="0.1" step="0.1" value="${c.weight}" required></label><label class="bat"><input type="checkbox" id="h-${i}-show" ${c.show ? 'checked' : ''}>Dùng</label>${i ? `<button type="button" class="link" data-len="${i}">Đưa lên</button>` : ''}<button type="button" class="link" data-boh="${i}" style="color:var(--son)">Xóa</button></div></div>`).join('')}
   <button type="button" class="btn phu" data-themhm>+ Thêm hạng mục</button><div id="loi"></div><div class="daylen"><button class="btn" id="luu">Lưu hạng mục</button></div></form>`);
  $('#fhm').oninput = e => { const [, i, k] = e.target.id.split('-'); dsHM[i][k] = k === 'show' ? e.target.checked : ['max', 'weight'].includes(k) ? Number(e.target.value) : e.target.value; banSua = true };
  $('#fhm').onsubmit = e => { e.preventDefault(); luu('saveCriteria', {criteria: dsHM}, () => { dsHM = null; veQT() }) };
}

// Mã QR
function mucQR() {
  khung(`<div class="khongin">${THU ? '<p><b>Mã xem thử, chưa dùng để in.</b></p>' : '<p><button class="btn" id="in">In tất cả</button></p>'}</div>
   <div class="qr">${QT.config.papers.map(p => `<div class="the"><div class="t"><img src="logo-dmx.png" alt="DMX"></div><h3>${esc(p.name)}</h3><div class="dv">${esc(p.unit)}</div>${maQR(link(p.id))}${THU ? '' : `<button class="link khongin" data-png="${esc(p.id)}">Tải ảnh mã QR</button>`}<div class="c">Mở Camera quét để chấm</div></div>`).join('')}</div>`);
  if ($('#in')) $('#in').onclick = () => print();
}

// Cài đặt
function mucCD() {
  cd ||= chepSau(QT.settings);
  khung(`<form class="sua" id="fcd"><label>Tên hội trại<input class="o" id="c-title" maxlength="80" value="${esc(cd.title)}" required></label>
   <div class="o-nhan">Banner ngang (khoảng 1600 × 600)<div class="kho" id="khob"></div></div>
   <label>Thể lệ, hiện khi bấm dấu ?<textarea class="o" id="c-guide" rows="5" maxlength="3000">${esc(cd.guide)}</textarea></label>
   <label class="bat"><input type="checkbox" id="c-open" ${cd.open ? 'checked' : ''}>Đang mở chấm điểm</label><div id="loi"></div><div class="daylen"><button class="btn" id="luu">Lưu cài đặt</button></div></form>`);
  const veB = dang => {
    $('#khob').innerHTML = cd.banner ? `<div>${img(cd.banner, 600)}<span class="nut"><span></span><button type="button" id="bob">Dùng cảnh xuân</button></span></div>` : `<label class="them">${dang ? 'Đang tải…' : '+ Chọn banner'}<input type="file" id="c-anh" accept="image/*"></label>`;
    if ($('#bob')) $('#bob').onclick = () => { cd.banner = ''; banSua = true; veB() };
    if ($('#c-anh')) $('#c-anh').onchange = async e => { const f = e.target.files[0]; if (!f) return; veB(true); const id = await taiAnh(f, 'banner', 2000); if (id) { cd.banner = id; banSua = true } if ($('#khob')) veB() };
  };
  veB();
  $('#fcd').oninput = e => { const k = e.target.id.slice(2); if (k in cd) { cd[k] = k === 'open' ? e.target.checked : e.target.value; banSua = true } };
  $('#fcd').onsubmit = e => { e.preventDefault(); luu('saveSettings', {settings: cd}, () => { cd = null; apDung(); veQT() }) };
}
const boSua = () => { banSua = false; sua = dsHM = cd = null };
const roiDi = async () => !banSua || await xacNhan('Bỏ thay đổi chưa lưu?', '', 'Bỏ thay đổi', 'Ở lại');
addEventListener('beforeunload', e => { if (banSua) e.preventDefault() });

/* ---------- Mã QR ---------- */
const link = id => location.origin + location.pathname + '?bao=' + encodeURIComponent(id);
const qr = t => { const q = qrcode(0, 'Q'); q.addData(t); q.make(); return q };
function maQR(t) {
  const q = qr(t), n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="Mã QR"><path d="${d}" fill="#2B1010"/></svg>`;
}
function taiPNG(id) {
  const q = qr(link(id)), n = q.getModuleCount(), k = 20, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = (n + 8) * k; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#2B1010';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 4) * k, (y + 4) * k, k, k);
  const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = `QR_${id}.png`; a.click();
}

/* ---------- Điều hướng ---------- */
document.addEventListener('click', async ev => {
  const t = ev.target.closest('button'); if (!t) return; const d = t.dataset;
  if (t.id === 'nutbtc') { if (location.hash === '#quan-tri') veDau(); else location.hash = 'quan-tri' }
  else if ('hd' in d) huongDan();
  else if ('hm' in d) { const c = S.cfg.criteria.find(x => x.id === d.hm); moCua(`<h3>${esc(c.name)}</h3><p class="nd">${esc(c.desc)}</p><p class="nho">Thang điểm 1 đến ${c.max}${c.weight !== 1 ? `, hệ số ${so(c.weight)}` : ''}</p>`) }
  else if ('xh' in d) moCua('<h3>Cách xếp hạng</h3><p>Xếp theo điểm trung bình của các phiếu. Bằng điểm thì tờ nhiều phiếu hơn đứng trước.</p><p class="nho">Bảng tự làm mới mỗi 30 giây.</p>');
  else if ('heso' in d) moCua('<h3>Điểm và hệ số</h3><p>Điểm tính = điểm chấm × hệ số. Ví dụ chấm 8, hệ số 2 thì được 16 điểm.</p><p>Tắt “Dùng” để tạm ẩn một hạng mục.</p>');
  else if ('anh' in d) phongTo(baoDangXem.photos, Number(d.anh));
  else if ('them' in d) { const p = t.previousElementSibling; t.textContent = p.classList.toggle('gon') ? 'Xem thêm' : 'Thu gọn' }
  else if ('xem' in d) { if (THU) location.hash = d.xem; else cuaBao(S.cfg.papers.find(p => p.id === d.xem)) }
  else if ('doi' in d) doiTaiKhoan();
  else if ('muc' in d) { if (d.muc !== muc || sua) { if (!await roiDi()) return; boSua(); muc = d.muc; veQT() } }
  else if ('sua' in d) { sua = d.sua ? chepSau(QT.papers.find(p => p.id === d.sua)) : {id: '', name: '', unit: '', topic: '', content: '', photos: [], show: true}; suaBao(); veDau() }
  else if ('huy' in d) { if (await roiDi()) { boSua(); mucBao(); veDau() } }
  else if ('soto' in d) moCua('<h3>Số tờ báo</h3><p>Tăng: thêm tờ mới ở cuối danh sách, có mã QR riêng. Tờ đang ẩn sẽ hiện lại trước.</p><p>Giảm: bỏ từ cuối danh sách. Tờ đã có nội dung hoặc phiếu chấm chỉ bị ẩn, không mất dữ liệu.</p>');
  else if ('xoabao' in d) { if (await xacNhan(`Xóa ${esc(sua.name)}?`, 'Ảnh và nội dung của tờ này sẽ mất. Tờ đã có phiếu chấm thì chỉ bị ẩn.', 'Xóa', 'Giữ lại')) luu('deletePaper', {id: sua.id}, () => { sua = null; veQT(); veDau() }) }
  else if ('thu' in d) cuaBao(sua);
  else if ('bia' in d) { sua.photos.unshift(...sua.photos.splice(d.bia, 1)); banSua = true; veKho() }
  else if ('xoa' in d) { sua.photos.splice(d.xoa, 1); banSua = true; veKho() }
  else if ('themhm' in d) { dsHM.push({id: '', name: '', desc: '', max: 10, weight: 1, show: true}); banSua = true; mucHM(); $(`#h-${dsHM.length - 1}-name`).focus() }
  else if ('len' in d) { dsHM.splice(d.len - 1, 0, ...dsHM.splice(d.len, 1)); banSua = true; mucHM() }
  else if ('boh' in d) { if (await xacNhan('Xóa hạng mục này?', '', 'Xóa', 'Giữ lại')) { dsHM.splice(d.boh, 1); banSua = true; mucHM() } }
  else if ('png' in d) taiPNG(d.png);
  else if ('mo' in d) { if (!await roiDi()) return; boSua(); clearInterval(hen); if (THU) location.hash = ''; else { history.replaceState(null, '', location.pathname); ve() } veDau() }
});
addEventListener('hashchange', () => { if (S.cfg) { clearInterval(hen); if (hoi.open) hoi.close(); ve(); veDau() } });

function apDung() { $('#ten').textContent = document.title = S.cfg.title; banner(S.cfg.banner || CH.BANNER || '') }
(async () => {
  const k = await api('boot');
  if (!k.ok) { apDung.call; main.innerHTML = `<section class="to giua">${loi(k.error)}<button class="btn" id="lai">Thử lại</button></section>`; $('#lai').onclick = () => location.reload(); return banner('') }
  S.cfg = k.config; S.user = k.user || null; S.voted = k.voted || {};
  if (!k.user && S.session) ghiPhien(null);
  apDung(); ve();
})();
}
