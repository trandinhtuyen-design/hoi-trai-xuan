{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], main = $('#main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const so = n => Number(n).toLocaleString('vi-VN', {maximumFractionDigits: 2});
const CH = window.CAU_HINH || {}, THU = !CH.API;
const kho = (k, ls) => ({ // bộ nhớ trình duyệt có thể bị chặn, web vẫn phải chạy
  doc: () => { try { return ls().getItem(k) } catch { return null } },
  ghi: v => { try { v == null ? ls().removeItem(k) : ls().setItem(k, v) } catch {} }
});
const PB = new URL(document.currentScript.src).search, themJS = f => new Promise((ok, ko) => { const x = document.createElement('script'); x.src = f + PB; x.onload = ok; x.onerror = ko; document.head.append(x) });
const phien = kho('vn-phien', () => localStorage), luuCH = kho('vn-ch', () => localStorage), luuToi = kho('vn-toi', () => localStorage), hangCho = kho('vn-cho', () => localStorage), maQT = kho('vn-qt', () => sessionStorage);
const IC = {hoi: '<circle cx="12" cy="12" r="10"/><path d="M9.2 9.2a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1-1.4 2M12 17.2v.1"/>', tin: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7.3v.1"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'};
const nutI = (k, nhan, d) => `<button type="button" class="i ${k === 'x' ? 'x' : ''}" aria-label="${esc(nhan)}" ${d}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg></button>`;

/* ---------- Gọi máy chủ, tự thử lại khi mạng yếu hoặc đông người ---------- */
// Google chỉ xử lý 30 lượt cùng lúc nên giờ cao điểm có lượt bị từ chối: giãn cách rồi gửi lại, mỗi máy lệch nhau một chút
const CHO = [0, .7, 1.5, 3, 5, 8, 12];
async function api(action, data = {}, {lan = ['score', 'login'].includes(action) ? 7 : 5, bao} = {}) {
  data = {session: S.session, ...data};
  if (THU) return MAU(action, data);
  let cuoi;
  for (let i = 0; i < lan; i++) {
    if (i) { bao?.(i); await new Promise(r => setTimeout(r, CHO[i] * 1000 * (.6 + Math.random() * .8))) }
    const ngat = new AbortController(), hen = setTimeout(() => ngat.abort(), action === 'upload' ? 90000 : 25000);
    try {
      const r = await fetch(CH.API, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({action, ...data}), signal: ngat.signal}), chu = await r.text();
      let j; try { j = JSON.parse(chu) } catch { j = {ok: false, error: 'busy'} } // Google trả về trang báo quá tải thay vì dữ liệu
      if (j.ok || !['busy', 'server'].includes(j.error)) { j.lan = i; if (j.error === 'pin') hetMa(data.pin); return j }
      cuoi = j;
    } catch { cuoi = {ok: false, error: 'net'} } finally { clearTimeout(hen) }
    if (['saveItem', 'upload'].includes(action) && cuoi.error === 'net') break; // tránh thêm trùng khi không rõ lần trước đã lưu chưa
  }
  return cuoi;
}

/* ---------- Trạng thái ---------- */
const S = {session: THU ? null : phien.doc(), user: null, diem: {}, chon: {}, gui: {}, loi: {}, cfg: null};
const DIEM = [5, 6, 7, 8, 9, 10];
const LOI = {
  cho: 'Đang đông người nên chưa gửi được. Điểm của bạn đã được giữ, web đang tự gửi lại, bạn không cần bấm lại.', net: 'Mạng yếu, chưa ghi nhận được. Bấm lại nhé.', busy: 'Đang đông người chấm. Chờ vài giây rồi bấm lại.', server: 'Máy chủ chưa phản hồi. Chờ vài giây rồi thử lại.',
  login: 'Hãy đăng nhập lại.', nostaff: 'Mã nhân viên này không có trong danh sách. Kiểm tra lại mã hoặc hỏi ban tổ chức.', nolist: 'Ban tổ chức chưa cập nhật danh sách nhân viên.', code: 'Chưa nhập mã nhân viên.', staffname: 'Chưa nhập họ tên.', rows: 'File không có dòng nào dùng được.', trungma: 'Mã này đang là của người khác trong danh sách. Kiểm tra lại mã.', matnv: 'Không còn thấy người này trong danh sách. Tải lại trang rồi thử lại.', closed: 'Cổng chấm điểm đã đóng. Cảm ơn bạn đã tham gia!', item: 'Không tìm thấy tiết mục này. Hãy tải lại trang.',
  pin: 'Mã quản trị chưa đúng.', pindoi: 'Mã quản trị đã được đổi. Hãy nhập mã mới.', pinngan: 'Mã mới cần từ 6 đến 60 ký tự.', locked: 'Nhập sai quá nhiều lần. Thử lại sau 10 phút.', name: 'Chưa nhập tên tiết mục.', image: 'Ảnh này không dùng được. Hãy chọn ảnh JPG hoặc PNG.'
};
const loi = e => `<p class="loi" role="alert">${LOI[e] || LOI.server}</p>`;
const ghiPhien = s => { S.session = s; if (!THU) phien.ghi(s); if (!s) { luuToi.ghi(null); hangCho.ghi(null) } };
// Mốc điểm thử: 00:00 mỗi ngày, lần cuối 14:00 ngày 4/1/2027. Dữ liệu nhớ trên máy của mốc trước thì bỏ
const HET_THU = Date.parse('2027-01-04T14:00:00+07:00'), moc = (tre = 0) => { const t = Date.now() - tre; return t >= HET_THU ? HET_THU : Math.floor((t + 252e5) / 864e5) };
const docJ = k => { try { return JSON.parse(k.doc()) } catch { return null } };
const nhoMay = () => { if (THU) return; if (S.cfg?.items) luuCH.ghi(JSON.stringify(S.cfg)); if (S.user && S.session) luuToi.ghi(JSON.stringify({user: S.user, diem: S.diem, moc: moc()})) };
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
const huongDan = () => moCua(`<h3>Cách chấm điểm</h3><ol><li>Nhập mã nhân viên của bạn rồi bấm <b>Đăng Nhập</b>.</li><li>Ở mỗi tiết mục, chọn số điểm từ <b>5 đến 10</b>.</li><li>Bấm <b>Xác Nhận</b> ngay tại tiết mục đó.</li></ol>
  <p><b>Bấm Xác Nhận rồi thì không chấm lại và không sửa được.</b></p><p>Mỗi mã nhân viên chấm được cả ${S.cfg.items?.length || 5} tiết mục, mỗi tiết mục một lần.</p>${S.cfg.guide ? `<h3>Thể lệ</h3><p class="nd">${esc(S.cfg.guide)}</p>` : ''}<p class="nho">Ban tổ chức lưu mã nhân viên, họ tên và điểm bạn chấm để tránh chấm trùng. <a href="chinh-sach.html">Chính sách quyền riêng tư</a></p>`);

/* ---------- Ảnh ---------- */
const laLink = u => /^(https?|blob|data):|\.(webp|png|jpe?g)$/i.test(u);
const idDrive = u => (u.match(/drive\.google\.com.*?(?:\/d\/|[?&]id=)([\w-]{20,})/) || [])[1] || (laLink(u) ? '' : u);
const anhURL = (u, w) => { const id = idDrive(u); return id ? `https://lh3.googleusercontent.com/d/${id}=w${w}` : u };
const img = (u, w, them = '') => `<img src="${esc(anhURL(u, w))}" data-id="${esc(idDrive(u))}" data-w="${w}" alt="" loading="lazy" referrerpolicy="no-referrer" ${them}>`;
addEventListener('error', e => { // ảnh Drive lỗi thì thử đường dẫn thứ hai
  const i = e.target; if (i.tagName !== 'IMG' || !i.dataset.id || i.dataset.lai) return;
  i.dataset.lai = 1; i.src = `https://drive.google.com/thumbnail?id=${i.dataset.id}&sz=w${i.dataset.w}`;
}, true);
document.addEventListener('load', e => { // khung co theo tỷ lệ ảnh; ảnh dọc hoặc quá dài thì hiện trọn trên nền mờ của chính nó, không cắt mất người
  const i = e.target, k = i.tagName === 'IMG' && !i.classList.contains('mo') && i.closest('.luoi .t'); if (!k || i.src.includes('bia-mau')) return;
  const r = i.naturalWidth / i.naturalHeight; k.style.aspectRatio = Math.min(1.9, Math.max(1.333, r));
  if (r > 1.3 && r < 1.95 || i.classList.contains('tron')) return;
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
// Cảnh động nặng nhất nên tải sau cùng, khi ô nhập mã và ảnh tĩnh đã hiện. Mạng quá chậm hoặc máy bật tiết kiệm dữ liệu thì giữ ảnh tĩnh
function chayCanh() {
  if (daGio) return; daGio = true;
  const m = navigator.connection || {}; if (m.saveData || /2g/.test(m.effectiveType || '') || m.downlink && m.downlink < .7) return;
  const lam = () => setTimeout(() => themJS('gio.js').then(() => canhXuan($('#canh'))).catch(() => daGio = false), 250);
  document.readyState === 'complete' ? lam() : addEventListener('load', lam, {once: true});
}
function banner(u) {
  const im = $('#anhbanner'), hien = co => { im.hidden = !co; $('#thanh').hidden = !co; $('#canh').hidden = co; if (!co) chayCanh() };
  if (!u) return hien(false);
  const id = idDrive(u), ds = id ? [anhURL(u, 1600), `https://drive.google.com/thumbnail?id=${id}&sz=w1600`] : [u];
  im.referrerPolicy = 'no-referrer'; im.onload = () => hien(true); im.onerror = () => ds.length ? im.src = ds.shift() : hien(false); // ảnh hỏng thì quay về cảnh xuân
  im.src = ds.shift();
}

/* ---------- Đăng nhập bằng mã nhân viên ---------- */
const nutHD = nutI('hoi', 'Cách chấm điểm', 'data-hd');
const ghiThu = () => THU ? '<p class="thu">Bản xem thử, dữ liệu không được lưu</p>' : '';
const oDangNhap = (e, ma = '') => `<form class="to dnhap" id="fdn"><div class="dong"><label for="ma">Mã Nhân Viên Của Bạn</label>${nutHD}</div><input class="o" id="ma" maxlength="40" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" required value="${esc(ma)}" ${THU ? 'placeholder="Xem thử: 1001 hoặc 1002"' : ''} ${e ? 'aria-invalid="true"' : ''}><div id="loidn">${e ? loi(e) : ''}</div><button class="btn">Đăng Nhập</button></form>`;
async function dangNhap(ma) {
  const b = $('#fdn .btn'); if (b.disabled) return; b.disabled = true; b.textContent = 'Đang kiểm tra…'; $('#loidn').innerHTML = '';
  const k = await api('login', {code: ma}, {bao: n => { if (n > 1 && $('#fdn')) $('#loidn').innerHTML = '<p class="nho" role="status">Đang đông người đăng nhập, web tự thử lại. Bạn chờ vài giây nhé.</p>' }});
  if (k.ok && !k.config && !S.cfg.items) { const b2 = await api('boot', {session: k.session}); if (b2.ok) k.config = b2.config; else { k.ok = false; k.error = b2.error } }
  if (!$('#fdn')) return;
  if (!k.ok) { b.disabled = false; b.textContent = 'Đăng Nhập'; $('#loidn').innerHTML = k.error === 'net' ? '<p class="loi" role="alert">Mạng yếu, chưa đăng nhập được. Bấm lại nhé.</p>' : loi(k.error); $('#ma').select(); return }
  if (k.config) { S.cfg = k.config; apDung() }
  ghiPhien(k.session); S.user = k.user; S.chon = {}; S.loi = {}; S.gui = {}; S.diem = {}; nhanDiem(k); ve(); veDau();
}

/* ---------- Người chấm: chọn điểm và xác nhận ngay trong ô của từng tiết mục ---------- */
const DAU = '<svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6"/></svg>';
const nhanDiem = k => { S.diem = k.scores || {}; nhoMay() };
const daCham = () => S.cfg.items.filter(p => S.diem[p.id]).length;
const coXem = b => b.content || b.photos.length;
function oDiem(b) {
  const d = S.diem[b.id], c = S.chon[b.id], g = S.gui[b.id];
  if (!d && !S.cfg.open) return '<p class="nhanl">Chưa chấm</p>';
  return `<div class="diem" role="group" aria-label="Điểm cho ${esc(b.name)}">${DIEM.map(n => `<button type="button" data-diem="${n}" aria-label="${n} điểm" aria-pressed="${n === (d || c)}" ${d || g ? 'disabled' : ''}>${n}</button>`).join('')}</div>` +
    (d ? `<p class="daghi">${DAU}Đã ghi nhận ${d} điểm</p>` : c ? `<button type="button" class="btn xn" data-xn ${g ? 'disabled' : ''}>${g ? 'Đang ghi nhận…' : 'Xác Nhận'}</button><p class="nhanl">Bạn đã chọn <b>${c} điểm</b>.<br>Xác nhận rồi thì không sửa được.</p>${S.loi[b.id] === 'cho' ? `<p class="nho cho" role="status">${LOI.cho}</p>` : S.loi[b.id] ? loi(S.loi[b.id]) : ''}` : '');
}
function capNhat(id) { // chỉ vẽ lại phần điểm của ô vừa đổi, ảnh không nháy
  for (const l of $$('[data-li]')) { const b = S.cfg.items.find(p => p.id === l.dataset.li); if (!b || id && b.id !== id) continue; l.classList.toggle('roi', !!S.diem[b.id]); l.querySelector('.od').innerHTML = oDiem(b) }
  if ($('#oluot')) { $('#oluot').innerHTML = oTienDo(); vuaTen() }
}
// Mã và họ tên luôn nằm trọn trên một dòng: tên dài thì tự thu nhỏ chữ; vẫn quá nhỏ thì cho dòng này dùng cả chiều ngang ô
function vuaTen() {
  const o = $('#oluot .ai'); if (!o) return; const h = o.parentNode;
  const vua = () => { h.style.fontSize = ''; let a = 5, b = parseFloat(getComputedStyle(h).fontSize); if (o.scrollWidth <= o.clientWidth) return b;
    for (let i = 0; i < 7; i++) { const c = (a + b) / 2; h.style.fontSize = c + 'px'; if (o.scrollWidth <= o.clientWidth) a = c; else b = c } h.style.fontSize = a + 'px'; return a };
  h.classList.remove('dai'); if (vua() < 12) { h.classList.add('dai'); vua() }
}
addEventListener('resize', vuaTen); document.fonts?.ready.then(vuaTen);
const oTienDo = () => { const n = daCham(), q = S.cfg.items.length;
  return `<img src="hoa-mai.webp" alt=""><div><b>${n >= q ? 'Đã chấm xong, cảm ơn bạn!' : `Đã chấm ${n}/${q}`}</b><i class="vach"><i style="width:${q ? n / q * 100 : 0}%"></i></i></div>${nutHD}<p class="ten1"><span class="ai">${esc(S.user.code)} - ${esc(S.user.name)}</span>${n || !S.cfg.open ? '' : '<button type="button" class="link" data-doima>Thoát ra</button>'}</p>` };
function ve(e) {
  main.className = 'hep';
  if (location.hash === '#quan-tri') return veQT();
  if (!S.user && S.cfg.open) { main.innerHTML = ghiThu() + oDangNhap(e); return }
  main.innerHTML = ghiThu() + (S.cfg.open ? '' : `<div class="luot"><img src="hoa-mai.webp" alt=""><div><b>Cổng chấm điểm đã đóng</b><span>Cảm ơn bạn đã tham gia!</span></div>${S.user ? '' : nutHD}</div>`) + (S.user ? `<div class="luot" id="oluot"></div>` : '') +
    `<ul class="luoi" aria-label="Danh sách tiết mục">${S.cfg.items.map((p, i) => { const h = p.photos[0] ? img(p.photos[0], innerWidth < 640 ? 800 : 1000) : '<img src="bia-mau.webp" alt="">';
      return `<li data-li="${esc(p.id)}"><div class="dau2"><i>${i + 1}</i><h2>${esc(p.name)}${p.unit ? `<small>${esc(p.unit)}</small>` : ''}</h2></div>${coXem(p) ? `<button type="button" class="t" data-xem="${esc(p.id)}" aria-label="Xem ảnh và giới thiệu ${esc(p.name)}">${h}</button>` : `<div class="t">${h}</div>`}<div class="od"></div></li>` }).join('')}</ul>`;
  capNhat();
}
let dangXem = null;
function cuaTM(b) { dangXem = b; moCua(`<div style="padding-top:38px">${thongTin(b)}</div>`, 'bao') }
// Điểm đã xác nhận nằm trong hàng chờ trên máy cho tới khi máy chủ báo đã ghi: nghẽn mạng, tắt trang rồi mở lại vẫn tự gửi tiếp
let dsCho = [], dangGui = false;
const ghiCho = () => { if (!THU) hangCho.ghi(dsCho.length ? JSON.stringify({ma: S.user?.code, moc: moc(), ds: dsCho}) : null) };
function xacNhanDiem(id) {
  const d = S.chon[id]; if (!d || S.gui[id] || S.diem[id]) return;
  S.gui[id] = true; delete S.loi[id]; dsCho.push([id, d]); ghiCho(); capNhat(id); guiCho();
}
async function guiCho() {
  if (dangGui) return; dangGui = true;
  try {
    while (dsCho.length) {
      const [id, d] = dsCho[0], ai = S.session, k = await api('score', {item: id, score: d}, {bao: n => { if (n > 1) { S.loi[id] = 'cho'; capNhat(id) } }});
      if (ai !== S.session || !dsCho.length) return;
      if (['net', 'busy', 'server'].includes(k.error)) { S.loi[id] = 'cho'; capNhat(id); await new Promise(r => setTimeout(r, 6000 + Math.random() * 9000)); continue }
      dsCho.shift(); delete S.gui[id]; delete S.loi[id]; ghiCho();
      if (k.error === 'login') { dsCho = []; ghiPhien(null); S.user = null; S.diem = {}; S.chon = {}; S.gui = {}; ve('login'); return veDau() }
      if (k.error === 'closed') { dsCho = []; S.gui = {}; ghiCho(); S.cfg.open = false; ve(); return moCua('<h3>Cổng chấm điểm đã đóng</h3><p>Điểm vừa chọn không được ghi nhận.</p>') }
      if (k.scores) nhanDiem({scores: {...S.diem, ...k.scores}});
      if (S.diem[id]) { delete S.chon[id]; if (!k.ok) nhac(`Tiết mục này đã chấm ${S.diem[id]} điểm trước đó`) } else S.loi[id] = k.error || 'server';
      capNhat(id);
    }
  } finally { dangGui = false }
}
function noiCho() { // mở lại trang mà còn điểm chưa gửi xong
  const h = docJ(hangCho); if (THU || !h?.ds?.length || !S.user) return;
  if (h.ma !== S.user.code || h.moc !== moc()) return hangCho.ghi(null);
  dsCho = h.ds.filter(([id]) => !S.diem[id] && S.cfg.items.some(p => p.id === id)); ghiCho();
  for (const [id, d] of dsCho) { S.chon[id] = d; S.gui[id] = true } if (dsCho.length) { capNhat(); guiCho() }
}
addEventListener('online', () => guiCho());

/* ---------- Quản trị ---------- */
let QT = null, muc = 'kq', pin = maQT.doc() || '', hen, sua = null, cd = null, banSua = false;
const chepSau = o => JSON.parse(JSON.stringify(o));
const chuCong = mo => `<b>Cổng chấm điểm ${mo ? 'đang mở' : 'đã đóng'}</b>${mo ? 'Mọi người đang chấm điểm được.' : 'Không ai chấm điểm được nữa.'}`;
async function veQT(e) {
  clearInterval(hen); main.className = 'rong';
  if (!QT && pin && !e) { const k = await api('admin', {pin}); if (k.ok) QT = k; else { e = k.error; if (e === 'pin') { pin = ''; maQT.ghi(null) } } }
  if (location.hash !== '#quan-tri') return;
  if (!QT) {
    main.innerHTML = ghiThu() + `<form class="to" id="fpin"><h2>Quản trị</h2><label class="nhan" for="pin">Mã quản trị</label><input class="o" type="password" id="pin" autocomplete="off" autocapitalize="off" spellcheck="false" required ${THU ? 'placeholder="Xem thử: gõ gì cũng được"' : ''}>${e ? loi(e) : ''}
     <div class="gui"><button class="link" type="button" data-mo="">Quay lại</button><button class="btn">Mở</button></div></form>`;
    $('#fpin').onsubmit = ev => { ev.preventDefault(); pin = $('#pin').value.trim(); $('#fpin .btn').disabled = true; if (!THU) maQT.ghi(pin); veQT() };
    return;
  }
  const MUC = {kq: 'Kết quả', ph: 'Phiếu chấm', tm: 'Tiết mục', nv: 'Nhân viên', qr: 'Mã QR', cd: 'Cài đặt'}, mo = QT.settings.open;
  main.innerHTML = ghiThu() + `<section class="to"><div class="khongin"><div class="dong"><h2>Quản trị</h2><button class="link" data-mo="">Về trang chấm</button></div>
    <div class="cong ${mo ? 'mo' : ''}"><span>${chuCong(mo)}</span><button class="btn ${mo ? '' : 'xanh'}" data-cong2>${mo ? 'Đóng cổng' : 'Mở cổng'}</button></div>
    <div class="chon">${Object.entries(MUC).map(([k, t]) => `<button class="btn phu" data-muc="${k}" aria-pressed="${muc === k}">${t}</button>`).join('')}</div></div><div id="khung"></div></section>`;
  ({kq: mucKQ, ph: mucPH, tm: mucTM, nv: mucNV, qr: mucQR, cd: mucCD})[muc]();
}
// Mã đã đổi ở máy khác: thoát ra ngay, không để trang tự tải lại bằng mã cũ rồi bị khóa vì nhập sai nhiều lần
const hetMa = cu => { if (QT && cu === pin && !banSua) setTimeout(() => { if (!QT || cu !== pin) return; QT = dsNV = null; pin = ''; maQT.ghi(null); clearInterval(hen); if (location.hash === '#quan-tri') veQT('pindoi') }) };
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
  khung(`<div class="dong"><div class="so"><div><b>${so(k.voters)}</b>người chấm</div><div><b>${so(k.count)}</b>lượt chấm</div></div>${nutI('tin', 'Cách xếp hạng', 'data-xh')}</div>${k.thu ? '<p class="baothu"><b>Đang chấm thử.</b> Điểm tự xóa lúc 00:00 mỗi ngày, lần cuối lúc 14:00 ngày 4/1/2027. Từ giờ đó là chấm chính thức, điểm được giữ lại.</p>' : ''}
    <ol class="bxh">${k.rows.map(r => `<li class="${r.rank && r.rank <= 3 ? 'top' : ''}"><span class="h">${r.rank || '–'}</span><div><b>${esc(r.name)}</b>${r.unit ? `<small class="hm"> · ${esc(r.unit)}</small>` : ''}<div class="thanhd"><i style="width:${r.avg * 10}%"></i></div><div class="phanbo">${DIEM.map((d, i) => `<span><b>${so(r.dist[i])}</b>${d}đ</span>`).join('')}</div></div><div class="d">${r.n ? r.avg.toLocaleString('vi-VN', {minimumFractionDigits: 2, maximumFractionDigits: 2}) : '–'}<small>${so(r.n)} lượt</small><small>tổng ${so(r.total)}</small></div></li>`).join('')}</ol>`);
  clearInterval(hen); hen = setInterval(() => document.hidden || mucKQ(true), 20000);
}

// Phiếu chấm: ai chấm, tiết mục nào, mấy điểm, lúc nào
let dsPH = [], timPH = '';
const gio = t => { if (!t) return ''; const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'}).formatToParts(t).map(x => [x.type, x.value])); return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}:${p.second}` };
const tenTM = id => QT.items.find(p => p.id === id)?.name || id;
async function mucPH() {
  khung('<p>Đang mở phiếu chấm…</p>'); const k = await api('votes', {pin});
  if (location.hash !== '#quan-tri' || muc !== 'ph' || !$('#khung')) return; if (!k.ok) return khung(loi(k.error));
  dsPH = k.votes.sort((a, b) => b.t - a.t);
  khung(`<div class="dong" style="flex-wrap:wrap"><div class="so"><div><b>${so(dsPH.length)}</b>phiếu chấm</div></div>${dsPH.length ? '<button class="btn" data-taiph>Tải file Excel</button>' : ''}</div><div id="loi"></div>
   ${dsPH.length ? `<input class="o" id="timph" style="margin-top:14px" placeholder="Tìm mã, họ tên hoặc tiết mục" aria-label="Tìm phiếu chấm" value="${esc(timPH)}"><ul class="hangbao dsnv" id="kqph"></ul>` : '<p>Chưa có ai chấm điểm.</p>'}`);
  if ($('#timph')) { veTimPH(); $('#timph').oninput = e => { timPH = e.target.value; veTimPH() } }
}
function veTimPH() {
  const q = gon(timPH), ds = q ? dsPH.filter(x => [x.code, x.name, tenTM(x.item)].some(v => gon(v).includes(q))) : dsPH;
  $('#kqph').innerHTML = ds.slice(0, 50).map(x => `<li><div><b>${esc(x.name)}</b><small>${esc(x.code)} · ${esc(tenTM(x.item))}</small><small>${gio(x.t)}</small></div><span class="dph">${x.d}</span></li>`).join('') + (ds.length > 50 ? `<li><small>Còn ${so(ds.length - 50)} phiếu nữa, gõ để tìm hoặc tải file Excel.</small></li>` : ds.length ? '' : '<li><small>Không tìm thấy.</small></li>');
}
async function taiPH(t) {
  t.disabled = true; try {
    await taiThuVien();
    const w = XLSX.utils.book_new(), sh = XLSX.utils.aoa_to_sheet([['STT', 'Ngày giờ chấm', 'Mã nhân viên', 'Họ tên', 'Tiết mục', 'Điểm'], ...[...dsPH].reverse().map((x, i) => [i + 1, gio(x.t), x.code, x.name, tenTM(x.item), x.d])]);
    sh['!cols'] = [6, 21, 16, 28, 34, 8].map(wch => ({wch})); XLSX.utils.book_append_sheet(w, sh, 'Phiếu chấm'); XLSX.writeFile(w, 'Phieu-cham-Van-Nghe.xlsx');
  } catch { $('#loi').innerHTML = '<p class="loi" role="alert">Chưa tải được file. Bấm lại nhé.</p>' } t.disabled = false;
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

// Nhân viên: danh sách mã được phép đăng nhập chấm điểm
let dsNV = null, docFile = null, timNV = '', suaMa = null;
const khoaNV = v => { const k = String(v ?? '').replace(/\s+/g, '').toUpperCase(); return /^\d+$/.test(k) ? k.replace(/^0+(?=\d)/, '') : k }; // 01285 và 1285 là một
const gon = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');
const COT_MA = ['manv', 'manhanvien', 'manhansu', 'user', 'username', 'userid', 'mauser', 'msnv'], COT_TEN = ['hoten', 'hovaten', 'name', 'fullname', 'hotennv', 'hotennhanvien', 'hovatennhanvien', 'tennv', 'tennhanvien'];
let thuVien; const taiThuVien = () => thuVien ||= new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'xlsx.core.min.js'; s.onload = ok; s.onerror = () => { thuVien = null; ko() }; document.head.append(s) });
async function docDanhSach(f) {
  await taiThuVien();
  const w = XLSX.read(/\.(csv|txt)$/i.test(f.name) ? await f.text() : await f.arrayBuffer(), {type: /\.(csv|txt)$/i.test(f.name) ? 'string' : 'array', raw: true});
  for (const t of w.SheetNames) {
    const d = XLSX.utils.sheet_to_json(w.Sheets[t], {header: 1, raw: true, defval: ''});
    for (let i = 0; i < Math.min(20, d.length); i++) { // tìm dòng tiêu đề trong 20 dòng đầu của từng trang tính
      const h = Array.from(d[i], gon), cot = ds => { for (const x of ds) { const c = h.indexOf(x); if (c >= 0) return c } return -1 }, m = cot(COT_MA), n = cot(COT_TEN);
      if (m < 0 || n < 0) continue;
      const co = new Map(); let bo = 0, trung = 0;
      for (const r of d.slice(i + 1)) { const code = String(r[m] ?? '').trim(), name = String(r[n] ?? '').trim(), k = khoaNV(code); if (!code && !name) continue; if (!k || !name) { bo++; continue } if (co.has(k)) trung++; co.set(k, {code, name}) }
      return {ten: f.name, cotMa: String(d[i][m]).trim(), cotTen: String(d[i][n]).trim(), rows: [...co.values()], bo, trung};
    }
  }
  return null;
}
async function mucNV(taiLai) {
  if (!dsNV || taiLai) { if (!dsNV) khung('<p>Đang mở danh sách…</p>'); const k = await api('staff', {pin}); if (location.hash !== '#quan-tri' || muc !== 'nv' || !$('#khung')) return; if (!k.ok) return khung(loi(k.error)); dsNV = k.staff }
  const f = docFile;
  khung(`<div class="so"><div><b>${so(dsNV.length)}</b>nhân viên được chấm điểm</div></div>
   <div class="onv"><h3>Tải danh sách từ file</h3><p class="nho">File Excel hoặc CSV, có cột <b>Mã NV</b> (hoặc <b>User</b>) và cột <b>Họ tên</b> (hoặc <b>Name</b>).</p>
    ${f ? `<div class="docf"><b>${esc(f.ten)}</b><p>Đọc được <b>${so(f.rows.length)}</b> nhân viên từ cột “${esc(f.cotMa)}” và “${esc(f.cotTen)}”.${f.trung ? ` ${so(f.trung)} mã trùng, giữ dòng cuối.` : ''}${f.bo ? ` Bỏ qua ${so(f.bo)} dòng thiếu mã hoặc họ tên.` : ''}</p><ul>${f.rows.slice(0, 3).map(r => `<li>${esc(r.code)} · ${esc(r.name)}</li>`).join('')}${f.rows.length > 3 ? '<li>…</li>' : ''}</ul>
      <div class="hang2">${dsNV.length ? '<button class="btn" data-ghinv="them">Thêm vào danh sách</button><button class="btn phu" data-ghinv="thay">Thay toàn bộ</button>' : '<button class="btn" data-ghinv="thay">Lưu danh sách</button>'}<button class="link" data-bofile>Hủy</button></div></div>` : '<label class="btn phu chonf">Chọn file<input type="file" id="fnv" accept=".xlsx,.xls,.csv"></label>'}<div id="loi"></div></div>
   <form class="onv" id="fthem"><h3>Nhập thủ công</h3><div class="hai2"><label>Mã nhân viên<input class="o" id="n-ma" maxlength="40" autocomplete="off" required></label><label>Họ và tên<input class="o" id="n-ten" maxlength="120" autocomplete="off" required></label><button class="btn">Thêm</button></div><div id="loi2"></div></form>
   ${dsNV.length ? `<div class="onv"><label class="nhan" for="timnv" style="margin-top:0">Tìm trong danh sách</label><input class="o" id="timnv" placeholder="Mã hoặc họ tên" value="${esc(timNV)}"><ul class="hangbao dsnv" id="kqnv"></ul></div>` : ''}`);
  if ($('#timnv')) { veTim(); $('#timnv').oninput = e => { timNV = e.target.value; suaMa = null; veTim() } }
  if ($('#fnv')) $('#fnv').onchange = async e => {
    const t = e.target.files[0]; if (!t) return; $('.chonf').firstChild.textContent = 'Đang đọc…';
    let k = null, hong = false; try { k = await docDanhSach(t) } catch { hong = true }
    if (muc !== 'nv' || !$('#khung')) return;
    if (k?.rows.length) { docFile = k; return mucNV() }
    mucNV().then(() => $('#loi').innerHTML = `<p class="loi" role="alert">${hong ? 'Không đọc được file này. Hãy lưu lại dạng .xlsx rồi thử lại.' : k ? LOI.rows : 'Không tìm thấy cột Mã NV (hoặc User) và cột Họ tên (hoặc Name). Kiểm tra lại dòng tiêu đề.'}</p>`);
  };
  $('#fthem').onsubmit = async e => {
    e.preventDefault(); const code = $('#n-ma').value.trim(), name = $('#n-ten').value.trim(), b = $('#fthem .btn'); if (b.disabled) return; b.disabled = true; b.textContent = 'Đang lưu…';
    const cu = dsNV.some(x => khoaNV(x.code) === khoaNV(code)), k = await api('saveStaff', {pin, mode: 'them', rows: [[code, name]]});
    if (!$('#fthem')) return; if (!k.ok) { b.disabled = false; b.textContent = 'Thêm'; $('#loi2').innerHTML = loi(k.error); return }
    dsNV = k.staff; nhac(cu ? 'Đã cập nhật họ tên' : 'Đã thêm nhân viên'); await mucNV(); $('#n-ma').focus();
  };
}
function veTim() {
  const q = gon(timNV), ds = q ? dsNV.filter(x => gon(x.code).includes(q) || gon(x.name).includes(q)) : dsNV;
  $('#kqnv').innerHTML = ds.slice(0, 30).map(x => x.code === suaMa ? `<li class="suanv"><form id="fsua"><div class="hai2"><label>Mã nhân viên<input class="o" id="s-ma" maxlength="40" autocomplete="off" required value="${esc(x.code)}"></label><label>Họ và tên<input class="o" id="s-ten" maxlength="120" autocomplete="off" required value="${esc(x.name)}"></label></div><p class="nho">Nếu người này đã chấm điểm, điểm được giữ và chuyển theo mã mới. Người này cần đăng nhập lại.</p><div id="loi3"></div><div class="hang2"><button class="btn">Lưu</button><button type="button" class="link" data-thoisua>Hủy</button></div></form></li>`
    : `<li><div><b>${esc(x.name)}</b><small>${esc(x.code)}</small></div><div class="nutnv"><button class="link" data-suanv="${esc(x.code)}" aria-label="Sửa ${esc(x.name)}">Sửa</button><button class="link" data-xoanv="${esc(x.code)}" aria-label="Xóa ${esc(x.name)}" style="color:var(--son)">Xóa</button></div></li>`).join('') + (ds.length > 30 ? `<li><small>Còn ${so(ds.length - 30)} người nữa, gõ để tìm.</small></li>` : ds.length ? '' : '<li><small>Không tìm thấy.</small></li>');
  if ($('#fsua')) { $('#fsua').onsubmit = luuSuaNV; $('#fsua').onkeydown = e => { if (e.key === 'Escape') thoiSua() } }
}
function thoiSua() { const m = suaMa; suaMa = null; veTim(); $$('[data-suanv]').find(b => b.dataset.suanv === m)?.focus() }
async function luuSuaNV(e) {
  e.preventDefault(); const cu = suaMa, code = $('#s-ma').value.trim(), name = $('#s-ten').value.trim(), b = $('#fsua .btn'); if (b.disabled) return;
  const x = dsNV.find(p => p.code === cu); if (x && x.code === code && x.name === name) return thoiSua();
  b.disabled = true; b.textContent = 'Đang lưu…'; $('#loi3').innerHTML = '';
  const k = await api('editStaff', {pin, code: cu, moi: code, name});
  if (k.ok) { dsNV = k.staff; nhac(k.phieu ? `Đã sửa, ${so(k.phieu)} phiếu chấm chuyển theo` : 'Đã sửa'); if (suaMa === cu) suaMa = null }
  if (muc !== 'nv' || !$('#kqnv')) return;
  if (!k.ok) { if ($('#fsua') && suaMa === cu) { b.disabled = false; b.textContent = 'Lưu'; $('#loi3').innerHTML = loi(k.error); $(k.error === 'staffname' ? '#s-ten' : '#s-ma').focus() } else nhac('Chưa sửa được, thử lại nhé'); return }
  const q = gon(timNV); if (q && !gon(code).includes(q) && !gon(name).includes(q)) $('#timnv').value = timNV = code; // ô tìm theo người vừa sửa để thấy ngay kết quả
  veTim();
}
async function ghiNV(t, mode) {
  if (mode === 'thay' && dsNV.length && !await xacNhan('Thay toàn bộ danh sách?', `Danh sách ${so(dsNV.length)} người hiện tại được thay bằng ${so(docFile.rows.length)} người trong file. Điểm đã chấm vẫn giữ nguyên.`, 'Thay', 'Hủy')) return;
  t.disabled = true; t.textContent = 'Đang lưu…';
  const k = await api('saveStaff', {pin, mode, rows: docFile.rows.map(r => [r.code, r.name])});
  if (muc !== 'nv' || !$('#khung')) return; if (!k.ok) { await mucNV(); $('#loi').innerHTML = loi(k.error); return }
  dsNV = k.staff; docFile = null; nhac('Đã lưu danh sách nhân viên'); mucNV();
}

// Mã QR
function mucQR() {
  khung(`<div class="khongin"><p><b>Quét một mã là chấm được cả ${QT.config.items.length} tiết mục.</b> Người chấm quét rồi nhập mã nhân viên.</p>${THU ? '<p><b>Mã xem thử, chưa dùng để in.</b></p>' : '<p><button class="btn" data-in>In mã QR</button></p>'}</div>
   <div class="qr" id="qrchung"><div class="the"><div class="t"><img src="logo-dmx.png" alt="DMX"></div><h3>${esc(S.cfg.title)}</h3><div class="dv">Chấm điểm tiết mục văn nghệ</div>${maQR(link())}${THU ? '' : '<button class="link khongin" data-png>Tải ảnh mã QR</button>'}<div class="c">Mở Camera quét để chấm điểm</div></div></div>`);
}

// Cài đặt
function mucCD() {
  cd ||= chepSau(QT.settings);
  khung(`<form class="sua" id="fcd"><label>Tiêu đề<input class="o" id="c-title" maxlength="80" value="${esc(cd.title)}" required></label>
   <div class="o-nhan">Banner ngang, hiện trọn không cắt (khoảng 1600 × 900)<div class="kho" id="khob"></div></div>
   <label>Thể lệ, hiện khi bấm dấu ?<textarea class="o" id="c-guide" rows="5" maxlength="3000">${esc(cd.guide)}</textarea></label>
   <div id="loi"></div><div class="daylen"><button class="btn" id="luu">Lưu cài đặt</button></div></form>
   <form class="onv sua" id="fpinmoi"><h3>Đổi mã quản trị</h3><label>Mã hiện tại<input class="o" type="password" id="p-cu" autocomplete="off" required></label>
    <div class="hai"><label>Mã mới, ít nhất 6 ký tự<input class="o" type="password" id="p-moi" maxlength="60" autocomplete="new-password" required></label><label>Nhập lại mã mới<input class="o" type="password" id="p-lai" maxlength="60" autocomplete="new-password" required></label></div>
    <p class="nho">Người đang dùng mã cũ sẽ phải nhập mã mới. Quên mã thì xem trong Google Sheet, tab Cấu hình, dòng Mã quản trị.</p><div id="p-loi"></div><div><button class="btn">Đổi mã</button></div></form>`);
  $('#fpinmoi').onsubmit = async e => {
    e.preventDefault(); const cu = $('#p-cu').value.trim(), moi = $('#p-moi').value.trim(), b = $('#fpinmoi .btn'); if (b.disabled) return;
    const bao = (t, o) => { $('#p-loi').innerHTML = `<p class="loi" role="alert">${t}</p>`; $(o)?.focus() }; $('#p-loi').innerHTML = '';
    if (moi.length < 6) return bao(LOI.pinngan, '#p-moi'); if (moi !== $('#p-lai').value.trim()) return bao('Hai lần nhập mã mới chưa giống nhau.', '#p-lai'); if (moi === cu) return bao('Mã mới đang giống mã hiện tại.', '#p-moi');
    b.disabled = true; b.textContent = 'Đang đổi…'; const k = await api('setPin', {pin: cu, moi});
    if (k.ok) { pin = moi; if (!THU) maQT.ghi(pin); QT = k; nhac(k.note || 'Đã đổi mã quản trị') }
    if (!$('#fpinmoi')) return; b.disabled = false; b.textContent = 'Đổi mã';
    if (k.ok) return $('#fpinmoi').reset(); bao(k.error === 'pin' ? 'Mã hiện tại chưa đúng.' : k.error === 'net' ? 'Mạng yếu, chưa rõ đã đổi chưa. Bấm Đổi mã lại nhé.' : LOI[k.error] || LOI.server, '#p-cu');
  };
  const veB = dang => {
    $('#khob').innerHTML = cd.banner ? `<div>${img(cd.banner, 600)}<span class="nut"><span></span><button type="button" id="bob">Dùng cảnh sân khấu</button></span></div>` : `<label class="them">${dang ? 'Đang tải…' : '+ Chọn banner'}<input type="file" id="c-anh" accept="image/*"></label>`;
    if ($('#bob')) $('#bob').onclick = () => { cd.banner = ''; banSua = true; veB() };
    if ($('#c-anh')) $('#c-anh').onchange = async e => { const f = e.target.files[0]; if (!f) return; veB(true); const id = await taiAnh(f, 'banner', 2000); if (id) { cd.banner = id; banSua = true } if ($('#khob')) veB() };
  };
  veB();
  $('#fcd').oninput = e => { const k = e.target.id.slice(2); if (k in cd) { cd[k] = e.target.value; banSua = true } };
  $('#fcd').onsubmit = e => { e.preventDefault(); luu('saveSettings', {settings: cd}, () => { cd = null; apDung(); veQT() }) };
}
const boSua = () => { banSua = false; sua = cd = docFile = null };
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
document.addEventListener('submit', e => { if (e.target.id === 'fdn') { e.preventDefault(); dangNhap($('#ma').value.trim()) } });
document.addEventListener('click', async ev => {
  const t = ev.target.closest('button'); if (!t) return; const d = t.dataset;
  if (t.id === 'nutbtc') { if (location.hash === '#quan-tri') veDau(); else location.hash = 'quan-tri' }
  else if ('hd' in d) huongDan();
  else if ('xh' in d) moCua('<h3>Cách xếp hạng</h3><p>Xếp theo điểm trung bình, vì số người chấm mỗi tiết mục có thể khác nhau. Bằng điểm trung bình thì đồng hạng.</p><p class="nho">Bảng tự làm mới mỗi 20 giây.</p>');
  else if ('anh' in d) phongTo(dangXem.photos, Number(d.anh));
  else if ('them' in d) { const p = t.previousElementSibling; t.textContent = p.classList.toggle('gon') ? 'Xem thêm' : 'Thu gọn' }
  else if ('xem' in d) { const b = S.cfg.items.find(p => p.id === d.xem); if (b) cuaTM(b) }
  else if ('diem' in d) { const id = t.closest('[data-li]').dataset.li; S.chon[id] = Number(d.diem); delete S.loi[id]; capNhat(id); $(`[data-li="${id}"] [data-diem="${d.diem}"]`).focus({preventScroll: true}); $(`[data-li="${id}"] .od`).scrollIntoView({block: 'nearest', behavior: 'smooth'}) }
  else if ('xn' in d) xacNhanDiem(t.closest('[data-li]').dataset.li);
  else if ('doima' in d) { if (dsCho.length) return nhac('Đang gửi điểm, chờ xong rồi thoát nhé'); ghiPhien(null); S.user = null; S.diem = {}; S.chon = {}; ve(); $('#ma').focus() }
  else if ('taiph' in d) taiPH(t);
  else if ('ghinv' in d) ghiNV(t, d.ghinv);
  else if ('bofile' in d) { docFile = null; mucNV() }
  else if ('suanv' in d) { suaMa = d.suanv; veTim(); $('#s-ma').focus(); $('#s-ma').select() }
  else if ('thoisua' in d) thoiSua();
  else if ('xoanv' in d) { const x = dsNV.find(p => p.code === d.xoanv); if (!x || !await xacNhan(`Xóa ${esc(x.name)}?`, `Mã ${esc(x.code)} sẽ không đăng nhập được nữa.`, 'Xóa', 'Giữ lại')) return; t.disabled = true; const k = await api('deleteStaff', {pin, code: x.code}); if (!k.ok) { t.disabled = false; return nhac('Chưa xóa được, thử lại nhé') } dsNV = k.staff; nhac('Đã xóa'); if (muc === 'nv') mucNV() }
  else if ('muc' in d) { if (d.muc !== muc || sua) { if (!await roiDi()) return; boSua(); muc = d.muc; veQT() } }
  else if ('sua' in d) { sua = d.sua ? chepSau(QT.items.find(p => p.id === d.sua)) : {id: '', name: '', unit: '', content: '', photos: [], show: true}; suaTM(); veDau() }
  else if ('huy' in d) { if (await roiDi()) { boSua(); mucTM(); veDau() } }
  else if ('xoabao' in d) { if (await xacNhan(`Xóa ${esc(sua.name)}?`, 'Ảnh và nội dung của tiết mục này sẽ mất. Tiết mục đã có người chấm thì chỉ bị ẩn.', 'Xóa', 'Giữ lại')) luu('deleteItem', {id: sua.id}, () => { sua = null; veQT(); veDau() }) }
  else if ('thu' in d) cuaTM(sua);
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
const luuTen = kho('vn-ten', () => localStorage), luuBanner = kho('vn-banner', () => localStorage); // nhớ để lần mở sau hiện đúng ngay từ đầu
function apDung() {
  const h = $('#ten'), t = S.cfg.title; document.title = t; if (h.textContent !== t) h.textContent = t;
  $('#canh').classList.toggle('anhten', t === h.dataset.goc); luuTen.ghi(t); luuBanner.ghi(S.cfg.banner ? '1' : null);
  vuaDong(); banner(S.cfg.banner || '');
}
if (!luuBanner.doc()) chayCanh(); // không chờ máy chủ trả lời
(async () => {
  // Hiện trang ngay bằng những gì máy đang nhớ, rồi mới hỏi máy chủ. Người mới chỉ cần ô nhập mã nên không phải chờ gì cả
  const ch = !THU && docJ(luuCH), toi = !THU && S.session && docJ(luuToi), qt = location.hash === '#quan-tri';
  const nhanBoot = k => { S.cfg = k.config; S.user = k.user || null; if (k.user) nhanDiem({scores: {...k.scores}}); else { S.diem = {}; if (S.session) ghiPhien(null); nhoMay() } };
  const loiMay = () => { main.innerHTML = `<section class="to giua">${loi('server')}<button class="btn" id="lai">Thử lại</button></section>`; $('#lai').onclick = () => location.reload(); banner('') };
  if (THU || qt || S.session && !(toi && toi.moc === moc() && ch?.items)) { // xem thử, quản trị, hoặc đã đăng nhập mà máy chưa nhớ đủ: chờ máy chủ
    const k = await api('boot'); if (!k.ok) return loiMay();
    nhanBoot(k); apDung(); ve(); noiCho();
  } else if (S.session) { // mở lại trang: thấy điểm của mình ngay
    S.cfg = ch; S.user = toi.user; S.diem = toi.diem || {}; apDung(); ve(); noiCho();
    setTimeout(async () => { const k = await api('boot'); if (!k.ok || dsCho.length || Object.keys(S.chon).length) return; const cu = JSON.stringify([S.cfg, S.user, S.diem]); nhanBoot(k); if (JSON.stringify([S.cfg, S.user, S.diem]) !== cu) { apDung(); ve() } }, Math.random() * 2500);
  } else {
    S.cfg = {title: document.title, guide: '', banner: '', ...ch, open: true, items: ch?.items || null}; apDung(); ve();
    setTimeout(async () => { // hỏi nhẹ một lần, lệch giờ giữa các máy: có đổi tiêu đề, banner hay đóng cổng thì cập nhật
      if (S.user || location.hash === '#quan-tri') return; const k = await api('boot', {}, {lan: 2}); if (!k.ok || S.user || location.hash === '#quan-tri') return;
      const ma = $('#ma')?.value; S.cfg = k.config; nhoMay(); apDung(); if (!S.cfg.open && !ma) ve();
    }, 1500 + Math.random() * 6000);
  }
  // Trang mở sẵn qua giờ xóa điểm thử thì tự tải lại để bỏ điểm thử cũ
  const luc = moc(45e3), xet = () => { if (!document.hidden && !banSua && moc(45e3) !== luc) location.reload() };
  addEventListener('visibilitychange', xet); setInterval(xet, 30000);
})();
}
