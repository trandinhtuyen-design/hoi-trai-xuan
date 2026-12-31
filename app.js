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
async function api(action, data = {}, bao) {
  data = {session: S.session, ...data};
  if (THU) return MAU(action, data);
  let cuoi;
  const lanToi = ['boot', 'login', 'vote'].includes(action) ? 7 : 4; // gửi lại vote không bị tính hai lần, nên cứ kiên nhẫn gửi giúp người vote
  for (let i = 0; i < lanToi; i++) {
    if (i) { bao?.(i); await new Promise(r => setTimeout(r, Math.min(8000, 600 * 2 ** i) * (.5 + Math.random()))) } // giãn cách ngẫu nhiên để mọi người không gửi lại cùng một lúc
    const ngat = new AbortController(), hen = setTimeout(() => ngat.abort(), action === 'upload' ? 90000 : action === 'vote' ? 50000 : 25000);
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
const S = {session: THU ? null : phien.doc(), user: null, voted: {}, cfg: null, bao: null, chon: new Set(), bo: new Set()};
const LOI = {
  net: 'Mạng yếu, chưa gửi được. Bấm lại nhé.', busy: 'Đang đông người gửi. Chờ vài giây rồi bấm lại.', server: 'Máy chủ chưa phản hồi. Chờ vài giây rồi bấm lại.',
  login: 'Hãy nhập lại mã nhân viên.', nv: 'Mã nhân viên chưa đúng hoặc không có trong danh sách. Bạn kiểm tra lại nhé.', nolist: 'Ban tổ chức chưa cập nhật danh sách nhân viên. Bạn quay lại sau nhé.', staff: 'Danh sách trống hoặc quá 20.000 người.', closed: 'Cổng vote đã đóng. Cảm ơn bạn đã tham gia!', quota: 'Số tờ chọn vượt quá số lượt vote còn lại.', paper: 'Không tìm thấy tờ báo. Hãy quét lại mã.',
  pin: 'Mã quản trị chưa đúng.', pinngan: 'Mã mới cần từ 6 đến 60 ký tự.', nvthieu: 'Hãy nhập đủ mã nhân viên và họ tên.', nvmat: 'Người này không còn trong danh sách. Hãy tải lại trang.', nvtrung: 'Mã này đang là của người khác trong danh sách.', nvphieu: 'Mã mới đã có vote từ trước nên không gộp được. Hãy kiểm tra lại mã.', locked: 'Nhập sai quá nhiều lần. Thử lại sau 10 phút.', name: 'Chưa nhập tên.', count: 'Số lượng phải từ 1 đến 200.', image: 'Ảnh này không dùng được. Hãy chọn ảnh JPG hoặc PNG.'
};
const loi = e => `<p class="loi" role="alert">${LOI[e] || LOI.server}</p>`;
const maBao = () => (new URLSearchParams(location.search).get('bao') || (/^#(quan-tri|)$/.test(location.hash) ? '' : location.hash.slice(1))).trim().toUpperCase();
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
const tieuChi = () => S.cfg.criteria.length ? `<h3>Tiêu chí</h3><ul>${S.cfg.criteria.map(c => `<li><b>${esc(c.name)}</b>${c.desc ? `: ${esc(c.desc)}` : ''}</li>`).join('')}</ul>` : '';
const huongDan = () => moCua(`<h3>Cách vote</h3><ol><li>Quét mã, nhập <b>mã nhân viên</b> rồi bấm <b>Đăng Nhập</b>. Chỉ cần một lần.</li><li>Bấm vào ảnh tờ báo để xem nội dung trước khi vote.</li><li>Bấm <b>Vote</b> ở những tờ bạn thích. Bấm lại để bỏ chọn.</li><li>Bấm <b>Gửi vote</b> để hoàn tất.</li></ol>
  <p>Mỗi mã nhân viên có <b>${S.cfg.quota} lượt vote</b>${S.cfg.quota > 1 ? ', mỗi tờ một lượt' : ''}. Không bắt buộc dùng hết, chưa dùng hết thì gửi thêm sau vẫn được.</p><p>Đã gửi vẫn đổi được sang bài khác: bấm vào nút <b>Đã vote</b> để bỏ, chọn bài mới rồi gửi lại. Khi ban tổ chức đóng cổng vote thì không vote hay đổi được nữa.</p>${tieuChi()}${S.cfg.guide ? `<h3>Thể lệ</h3><p class="nd">${esc(S.cfg.guide)}</p>` : ''}<p class="nho">Ban tổ chức lưu mã nhân viên, họ tên và lượt vote của bạn để tránh vote trùng. <a href="chinh-sach.html">Chính sách quyền riêng tư</a></p>`);

/* ---------- Ảnh ---------- */
const laLink = u => /^(https?|blob|data):|\.(webp|png|jpe?g)$/i.test(u);
const idDrive = u => (u.match(/drive\.google\.com.*?(?:\/d\/|[?&]id=)([\w-]{20,})/) || [])[1] || (laLink(u) ? '' : u);
const anhURL = (u, w) => { const id = idDrive(u); return id ? `https://lh3.googleusercontent.com/d/${id}=w${w}` : u };
const img = (u, w, them = '') => `<img src="${esc(anhURL(u, w))}" data-id="${esc(idDrive(u))}" data-w="${w}" alt="" loading="lazy" referrerpolicy="no-referrer" ${them}>`;
addEventListener('error', e => { // ảnh Drive lỗi hoặc rớt mạng khi đông người: thử lại tối đa 5 lần, xen kẽ hai đường dẫn, giãn cách ngẫu nhiên
  const i = e.target, n = Number(i.dataset?.lai || 0); if (i.tagName !== 'IMG' || !i.dataset.id || n >= 5) return;
  i.dataset.lai = n + 1; const id = i.dataset.id, w = i.dataset.w;
  setTimeout(() => { if (i.isConnected && i.dataset.id === id) i.src = n % 2 ? anhURL(id, w) + '?' + n : `https://drive.google.com/thumbnail?id=${id}&sz=w${w}` }, n ? n * 1200 * (.6 + Math.random()) : 0);
}, true);
document.addEventListener('load', e => { // khung A4 dọc: ảnh chụp ngang thì hiện trọn, không cắt hai bên
  const i = e.target; if (i.tagName === 'IMG' && i.closest('.luoi .t') && !i.classList.contains('tr')) i.classList.toggle('ngang', i.naturalWidth > i.naturalHeight * .9);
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
const cuaBao = (b, thu) => { baoDangXem = b; moCua(`<div style="padding-top:38px">${tongQuan(b)}${b.photos?.length || b.content || b.topic ? '' : '<p class="nho">Tờ báo này chưa có ảnh và nội dung.</p>'}</div>${thu ? '' : `<div class="chan"><button type="button" class="btn phu" data-dong>Đóng</button>${khungVote(b)}</div>`}`, 'bao') };

/* ---------- Banner ---------- */
let daGio = false;
const khoBia = kho('dmx-bia', () => localStorage), moCanh = () => { if (!daGio) { daGio = true; canhXuan($('#canh')) } }; if (!khoBia.doc()) { const c = $('.cho'); if (c.complete) moCanh(); else { c.addEventListener('load', moCanh); setTimeout(moCanh, 2500) } } // ảnh chờ tải trước, rồi dựng cảnh ngay không đợi máy chủ; lần trước dùng ảnh bìa riêng thì khoan
function banner(u) {
  const im = $('#anhbanner'), hien = co => { im.hidden = !co; $('#thanh').hidden = !co; $('#canh').hidden = co; khoBia.ghi(co ? '1' : null); if (!co) moCanh() };
  if (!u) return hien(false);
  const id = idDrive(u), ds = id ? [anhURL(u, 1600), `https://drive.google.com/thumbnail?id=${id}&sz=w1600`] : [u];
  im.referrerPolicy = 'no-referrer'; im.onload = () => hien(true); im.onerror = () => ds.length ? im.src = ds.shift() : hien(false); // ảnh hỏng thì quay về cảnh xuân
  im.src = ds.shift();
}

/* ---------- Đăng nhập bằng mã nhân viên ---------- */
const oDangNhap = e => `<form class="to dnma" id="fdn"><div class="dong"><label for="manv">Mã Nhân Viên Của Bạn</label>${nutHD}</div>
  <input class="o" id="manv" maxlength="40" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" ${THU ? 'placeholder="Xem thử: nhập 1001"' : ''}>
  <div id="loidn">${e ? loi(e) : ''}</div><button class="btn" id="nutdn" disabled>Đăng Nhập</button></form>`;
function ganDN() {
  const f = $('#fdn'), o = $('#manv'), n = $('#nutdn'); if (!f) return;
  o.oninput = () => { n.disabled = !o.value.trim(); $('#loidn').innerHTML = '' };
  f.onsubmit = async ev => {
    ev.preventDefault(); if (!o.value.trim() || n.disabled) return;
    n.disabled = o.readOnly = true; n.textContent = 'Đang kiểm tra…';
    let k = await api('login', {ma: o.value}, () => n.textContent = 'Đang đông người, chờ chút…');
    if (k.ok) { if (k.config) S.cfg = k.config; else if (S.cfg.tam) await xongBoot; if (S.cfg.tam) k = {ok: false, error: 'server'} }
    if (!k.ok) { n.disabled = o.readOnly = false; n.textContent = 'Đăng Nhập'; $('#loidn').innerHTML = loi(k.error); o.select(); return }
    o.blur(); ghiPhien(k.session); S.user = k.user; nhanVote(k); docChon(); ve(); scrollTo(0, 0); nhac('Chào ' + k.user.name);
  };
}

/* ---------- Người vote ---------- */
const DAU = '<svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6"/></svg>';
const nhanVote = k => { S.voted = k.voted || {}; nhoMay() };
// Nhớ nội dung trang và bài đã vote trên máy: lần sau mở là hiện ngay, máy chủ trả lời thì cập nhật lại
const khoTrang = kho('dmx-trang', () => localStorage);
const nhoMay = () => { if (!THU && S.cfg && !S.cfg.tam) khoTrang.ghi(JSON.stringify({cfg: S.cfg, phien: S.user ? S.session : null, user: S.user, voted: S.voted})) };
const conLai = () => Math.max(0, S.cfg.quota - Object.keys(S.voted).length + S.bo.size - S.chon.size); // đã trừ các tờ đang chọn, cộng lại các tờ định bỏ
// Các tờ đang chọn hoặc định bỏ được nhớ trên máy, quét mã tờ khác hay tải lại trang vẫn còn
const khoChon = () => kho('dmx-chon-' + (S.user?.ma || ''), () => THU ? sessionStorage : localStorage);
const ghiChon = () => khoChon().ghi(JSON.stringify({c: [...S.chon], b: [...S.bo]}));
function docChon() {
  S.chon = new Set(); S.bo = new Set(); if (!S.user) return;
  try {
    const k = JSON.parse(khoChon().doc()) || {};
    for (const id of k.b || []) if (S.voted[id]) S.bo.add(id);
    for (const id of k.c || []) if (!S.voted[id] && conLai() && S.cfg.papers.some(p => p.id === id)) S.chon.add(id);
  } catch {}
}
const ghiThu = () => THU ? '<p class="thu">Bản xem thử, dữ liệu không được lưu</p>' : '';
const nutHD = nutI('hoi', 'Cách vote', 'data-hd');
function nutVote(b) {
  if (S.voted[b.id]) {
    const bo = S.bo.has(b.id);
    if (!S.cfg.open) return `<span class="davote">${DAU}Đã vote</span>`;
    return `<button type="button" class="btn vote ${bo ? 'bo1' : 'voted1'}" data-bo="${esc(b.id)}" aria-pressed="${!bo}" title="${bo ? 'Bấm để giữ lại vote' : 'Bấm để bỏ, đổi sang bài khác'}">${bo ? 'Sẽ bỏ' : DAU + 'Đã vote'}</button>`;
  }
  if (!S.cfg.open) return '';
  const c = S.chon.has(b.id);
  return `<button type="button" class="btn vote ${c ? 'chon1' : ''}" data-vote="${esc(b.id)}" aria-pressed="${c}" ${!c && S.user && !conLai() ? 'disabled' : ''}>${c ? DAU + 'Đã chọn' : 'Vote'}</button>`;
}
const khungVote = b => `<span class="nv" data-nv="${esc(b.id)}">${nutVote(b)}</span>`;
function capNhat() { // chỉ vẽ lại nút, ô lượt vote và thanh gửi để trang không giật
  for (const n of $$('.nv')) { const b = S.cfg.papers.find(p => p.id === n.dataset.nv), f = n.contains(document.activeElement); if (b) n.innerHTML = nutVote(b); if (f) n.querySelector('button')?.focus() }
  for (const l of $$('[data-li]')) l.className = S.bo.has(l.dataset.li) ? 'dangbo' : S.voted[l.dataset.li] ? 'roi' : S.chon.has(l.dataset.li) ? 'dangchon' : '';
  if ($('#oluot')) { $('#oluot').innerHTML = oLuot(); vuaTen() }
  const g = $('#gbar'), n = S.chon.size, b = S.bo.size, co = S.user && (n || b) && S.cfg.open && location.hash !== '#quan-tri'; g.hidden = !co; document.body.classList.toggle('cogbar', !!co);
  if (co) g.innerHTML = `<div><b>${b ? `Bỏ ${b}, vote thêm ${n}` : `Đã chọn ${n} tờ`}</b><span>${conLai() ? `Còn ${conLai()} lượt vote` : 'Đã đủ lượt vote'}</span></div>${b ? '<button class="link" data-thoi>Thôi</button>' : ''}<button class="btn" data-gui>${b ? 'Gửi thay đổi' : 'Gửi vote'}</button>`;
}
// Ô trên cùng: đăng nhập, hoặc số lượt vote còn lại
function oTren(e) {
  if (!S.cfg.open) return `<div class="luot"><img src="hoa-mai.webp" alt=""><div><b>Cổng vote đã đóng</b><span>Cảm ơn bạn đã tham gia!</span></div>${nutHD}</div>`;
  return `<div class="luot" id="oluot">${oLuot()}</div>${e ? loi(e) : ''}`;
}
// Mã - họ tên luôn nằm trên một dòng: tên dài thì tự thu nhỏ chữ cho vừa ô
function vuaTen() {
  const e = $('#oluot .maten'); if (!e) return; e.style.fontSize = '';
  let c = parseFloat(getComputedStyle(e).fontSize); const r = e.clientWidth; if (!r) return;
  if (e.scrollWidth > r) { c = Math.floor(c * r / e.scrollWidth * 10) / 10; e.style.fontSize = c + 'px' }
  while (e.scrollWidth > r && c > 5) e.style.fontSize = (c -= .2) + 'px';
}
const oLuot = () => { const q = S.cfg.quota, c = conLai(), n = Object.keys(S.voted).length;
  return `<img src="hoa-mai.webp" alt=""><div><b>${n >= q && !S.bo.size ? 'Bạn đã vote xong' : `Còn ${c}/${q} lượt vote`}</b><i class="vach"><i style="width:${(q - c) / q * 100}%"></i></i></div>${nutHD}<div class="hangten"><span class="maten">${esc(S.user.ma)}${S.user.name === S.user.ma ? '' : ' - ' + esc(S.user.name)}</span>${n ? '' : '<button type="button" class="link" data-ra>Thoát ra</button>'}</div>` };
// Hàng nằm ngoài khung báo: số lượt vote còn lại
const hangNgoai = e => `<div class="ngoai da"><div class="nd1">${oTren(e)}</div></div>`;

function ve(e) {
  main.className = '';
  if (location.hash === '#quan-tri') { capNhat(); return veQT() }
  const ma = maBao(); S.bao = S.cfg.papers.find(p => p.id.toUpperCase() === ma) || null; baoDangXem = S.bao;
  if (!S.user && S.cfg.open) main.innerHTML = ghiThu() + oDangNhap(e); // chưa đăng nhập thì chỉ thấy ô nhập mã
  else if (ma && S.bao) main.innerHTML = ghiThu() + hangNgoai(e) + `<section class="to">${tongQuan(S.bao)}<div class="giua">${khungVote(S.bao)}<p><button class="link" data-mo="">Xem tất cả ${S.cfg.papers.length} tờ báo</button></p></div></section>`;
  else { main.className = 'vua'; main.innerHTML = ghiThu() + hangNgoai(e) + `<section class="to" aria-label="Danh sách báo tường">
    <ul class="luoi">${S.cfg.papers.map(p => `<li data-li="${esc(p.id)}"><button data-xem="${esc(p.id)}"><span class="t">${p.photos[0] ? img(p.photos[0], 400) : '<img class="tr" src="hoa-mai.webp" alt="">'}</span><b>${esc(p.name)}${p.unit ? `<small>${esc(p.unit)}</small>` : ''}</b></button>${khungVote(p)}</li>`).join('')}</ul></section>` }
  ganDN(); capNhat();
}
let dangGui = false, soGui = 0;
function chonVote(id) {
  if (S.chon.has(id)) S.chon.delete(id); else if (conLai()) S.chon.add(id); else return;
  ghiChon(); capNhat();
}
function boVote(id) { // bỏ một vote đã gửi để đổi sang bài khác; chỉ có hiệu lực sau khi gửi
  if (S.bo.has(id)) { if (!conLai()) return nhac('Bỏ chọn một bài khác trước'); S.bo.delete(id) } else S.bo.add(id);
  ghiChon(); capNhat();
}
async function guiVote() {
  if (dangGui || !(S.chon.size + S.bo.size)) return;
  const ds = [...S.chon], bo = [...S.bo], ten = a => a.map(id => S.cfg.papers.find(p => p.id === id)?.name).filter(Boolean).map(esc).join(', ');
  const con = conLai() ? ` Bạn vẫn còn ${conLai()} lượt chưa dùng, dùng hay không tùy bạn.` : '';
  if (!await xacNhan(bo.length ? 'Gửi thay đổi?' : `Gửi vote cho ${ds.length} tờ?`, `${bo.length ? `<b>Bỏ:</b> ${ten(bo)}</p><p>${ds.length ? `<b>Vote thêm:</b> ${ten(ds)}` : 'Bạn chưa chọn bài thay thế.'}` : ten(ds) + '.'}</p><p>Bạn vẫn đổi được cho đến khi cổng vote đóng.${con}`, bo.length ? 'Gửi thay đổi' : 'Gửi vote')) return;
  dangGui = true; soGui++; moCua('<div class="tai"><img src="hoa-mai.webp" alt=""><span>Đang gửi…</span></div>');
  const k = await api('vote', {papers: ds, remove: bo}, () => { const t = $('#hoi .tai span'); if (t) t.textContent = 'Đang đông người, đang tự gửi lại. Bạn giữ nguyên trang nhé…' }); dangGui = false;
  if (k.error === 'login') { ghiPhien(null); S.user = null; S.voted = {}; hoi.close(); ve('login'); return veDau() }
  if (k.error === 'closed') { S.cfg.open = false; S.chon.clear(); S.bo.clear(); ghiChon(); ve(); return moCua(`<h3>Cổng vote đã đóng</h3><p>Lần gửi này không được ghi nhận. Các vote đã gửi trước đó vẫn được tính.</p>`) }
  if (k.voted) { nhanVote(k); for (const id of ds) if (S.voted[id]) S.chon.delete(id); for (const id of bo) if (!S.voted[id]) S.bo.delete(id) }
  ghiChon(); capNhat();
  if (k.ok) moCua(`<div class="giua"><img class="dau no" src="hoa-mai.webp" alt=""><h3>${bo.length ? 'Đã đổi vote' : `Đã ghi nhận ${ds.length} vote`}</h3><p class="nho">${conLai() ? `Bạn còn ${conLai()} lượt, dùng tiếp hay không tùy bạn.` : 'Bạn đã dùng hết lượt vote. Cảm ơn bạn!'}</p><button class="btn" data-dong>Đóng</button></div>`);
  else moCua(`<h3>Chưa gửi được</h3>${loi(k.error)}<p>Các tờ bạn chọn vẫn còn nguyên.</p>`);
}

/* ---------- Quản trị ---------- */
let QT = null, kq = null, muc = 'kq', pin = maQT.doc() || '', hen, sua = null, dsHM = null, cd = null, banSua = false;
const chepSau = o => JSON.parse(JSON.stringify(o));
async function veQT(e) {
  clearInterval(hen); main.className = 'rong'; taiQR().catch(() => 0);
  if (!QT && pin && !e) { const k = await api('admin', {pin}); if (k.ok) QT = k; else { e = k.error; if (e === 'pin') { pin = ''; maQT.ghi(null) } } }
  if (location.hash !== '#quan-tri') return;
  if (!QT) {
    main.innerHTML = ghiThu() + `<form class="to" id="fpin"><h2>Quản trị</h2><label class="nhan" for="pin">Mã quản trị</label><input class="o" type="password" id="pin" autocomplete="off" autocapitalize="off" spellcheck="false" required ${THU ? 'placeholder="Xem thử: gõ gì cũng được"' : ''}>${e ? loi(e) : ''}
     <div class="gui"><button class="link" type="button" data-mo="">Quay lại</button><button class="btn">Mở</button></div></form>`;
    $('#fpin').onsubmit = ev => { ev.preventDefault(); pin = $('#pin').value.trim(); $('#fpin .btn').disabled = true; if (!THU) maQT.ghi(pin); veQT() };
    return;
  }
  const MUC = {kq: 'Kết quả', nv: 'Nhân viên', bao: 'Tờ báo', hm: 'Tiêu chí', qr: 'Mã QR', cd: 'Cài đặt'};
  const mo = QT.settings.open;
  main.innerHTML = ghiThu() + `<section class="to"><div class="khongin"><div class="dong"><h2>Quản trị</h2><button class="link" data-mo="">Về trang vote</button></div>
    <div class="cong ${mo ? 'mo' : ''}"><span><b>Cổng vote ${mo ? 'đang mở' : 'đã đóng'}</b>${mo ? 'Mọi người đang vote và đổi vote được.' : 'Không ai vote hay đổi vote được nữa.'}</span><button class="btn ${mo ? '' : 'xanh'}" data-cong2>${mo ? 'Đóng cổng vote' : 'Mở cổng vote'}</button></div>${QT.staff ? '' : '<p class="loi">Chưa có danh sách nhân viên nên chưa ai đăng nhập được. Vào mục Nhân viên để thêm.</p>'}
    <div class="chon">${Object.entries(MUC).map(([k, t]) => `<button class="btn phu" data-muc="${k}" aria-pressed="${muc === k}">${t}</button>`).join('')}</div></div><div id="khung"></div></section>`;
  ({kq: mucKQ, nv: mucNV, bao: mucBao, hm: mucHM, qr: mucQR, cd: mucCD})[muc]();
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
  kq = k; const max = Math.max(1, ...kq.rows.map(r => r.votes));
  khung(`<div class="dong"><div class="so"><div><b>${so(kq.votes)}</b>lượt vote</div><div><b>${so(kq.voters)}</b>người vote</div></div>${nutI('tin', 'Cách xếp hạng', 'data-xh')}</div>${Date.now() < CHINH_THUC ? '<p class="nho">Đang chạy thử: vote tự xóa lúc 00:00 mỗi ngày. Lần xóa cuối là 14:00 ngày 4/1/2027, sau đó tính chính thức.</p>' : ''}
    <ol class="bxh">${kq.rows.map(r => `<li class="${r.rank && r.rank <= 3 ? 'top' : ''}"><span class="h">${r.rank || '–'}</span><div><b>${esc(r.name)}</b>${r.unit ? `<small class="hm"> · ${esc(r.unit)}</small>` : ''}<div class="thanhd"><i style="width:${r.votes / max * 100}%"></i></div></div><div class="d">${so(r.votes)}<small>vote</small></div></li>`).join('')}</ol>`);
  clearInterval(hen); hen = setInterval(() => document.hidden || mucKQ(true), 30000);
}

// Nhân viên: chỉ mã có trong danh sách này mới đăng nhập vote được
let nvDS = null, nvTim = '';
async function mucNV() {
  if (!nvDS) {
    khung('<p>Đang mở danh sách…</p>'); const k = await api('staff', {pin});
    if (location.hash !== '#quan-tri' || muc !== 'nv' || !$('#khung')) return;
    if (!k.ok) return khung(loi(k.error)); nvDS = k.list;
  }
  khung(`<div class="dong"><div class="so"><div><b>${so(nvDS.length)}</b>người trong danh sách</div></div>${nutI('tin', 'Giải thích danh sách', 'data-nvtin')}</div>
   <div class="nvthem"><div><h3>Tải file lên</h3><p class="nho">Excel hoặc CSV, có cột <b>Mã NV</b> (hoặc User) và cột <b>Họ tên</b> (hoặc Name).</p>
     <label class="btn chonfile">Chọn file<input type="file" id="nv-file" accept=".xlsx,.xls,.csv,.xlsm"></label><button type="button" class="link" data-nvmau>Tải file mẫu</button></div>
    <form id="fnv"><h3>Nhập thủ công</h3><label>Mã nhân viên<input class="o" id="nv-ma" maxlength="40" autocomplete="off" required></label><label>Họ và tên<input class="o" id="nv-ten" maxlength="120" autocomplete="off" required></label><button class="btn" id="luu">Thêm</button></form></div>
   <div id="loi"></div>${nvDS.length ? `<input class="o" id="nv-tim" type="search" placeholder="Tìm mã hoặc họ tên" aria-label="Tìm mã hoặc họ tên" value="${esc(nvTim)}">` : ''}<div id="nv-ds"></div>`);
  veDSNV(); if ($('#nv-tim')) $('#nv-tim').oninput = e => { nvTim = e.target.value; veDSNV() };
  $('#fnv').onsubmit = e => { e.preventDefault(); guiNV([[$('#nv-ma').value, $('#nv-ten').value]], 'them', () => $('#nv-ma')?.focus()) };
  $('#nv-file').onchange = async e => {
    const f = e.target.files[0], l = e.target.closest('label'); e.target.value = ''; if (!f) return;
    l.classList.add('cho'); $('#loi').innerHTML = '';
    try { hoiNV(f.name, await docDS(f)) } catch (x) { $('#loi').innerHTML = `<p class="loi" role="alert">${esc(x.nhan || 'Không đọc được file này. Hãy lưu lại thành Excel (.xlsx) rồi thử lại.')}</p>` }
    l.classList.remove('cho');
  };
}
const boDau = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
function veDSNV() {
  const t = boDau(nvTim).trim(), ds = t ? nvDS.filter(r => boDau(r[0] + ' ' + r[1]).includes(t)) : nvDS, N = 200;
  $('#nv-ds').innerHTML = nvDS.length ? `<ul class="dsnv">${ds.slice(0, N).map(r => `<li><b>${esc(r[0])}</b><span>${esc(r[1]) || '<i>Chưa có tên</i>'}</span><button type="button" class="link" data-suanv="${esc(r[0])}">Sửa</button><button type="button" class="link" data-xoanv="${esc(r[0])}">Xóa</button></li>`).join('')}</ul>${ds.length > N ? `<p class="nho">Đang hiện ${N} trên ${so(ds.length)} người. Gõ vào ô tìm để xem người khác.</p>` : ds.length ? '' : '<p class="nho">Không tìm thấy.</p>'}<button type="button" class="link" data-xoahet style="color:var(--son)">Xóa cả danh sách</button>` : '';
}
function suaNV(r) {
  moCua(`<form id="fsuanv" class="sua"><h3>Sửa nhân viên</h3><label>Mã nhân viên<input class="o" id="s-ma" maxlength="40" autocomplete="off" value="${esc(r[0])}" required></label><label>Họ và tên<input class="o" id="s-ten" maxlength="120" autocomplete="off" value="${esc(r[1])}" required></label><p class="nho">Vote đã gửi được giữ nguyên và chuyển theo mã mới.</p><div id="s-loi"></div><div style="display:flex;gap:12px;flex-wrap:wrap"><button class="btn">Lưu</button><button type="button" class="btn phu" data-dong>Hủy</button></div></form>`);
  $('#fsuanv').onsubmit = async e => {
    e.preventDefault(); const b = $('#fsuanv .btn'); b.disabled = true; b.textContent = 'Đang lưu…'; $('#s-loi').innerHTML = '';
    const k = await api('editStaff', {pin, code: r[0], ma: $('#s-ma').value, name: $('#s-ten').value});
    if (!k.ok) { if (!$('#s-loi')) return nhac('Chưa sửa được, hãy thử lại'); b.disabled = false; b.textContent = 'Lưu'; $('#s-loi').innerHTML = loi(k.error); return }
    QT = k; nvDS = null; if ($('#fsuanv')) hoi.close(); nhac(k.note); veQT();
  };
}
async function guiNV(rows, mode, xong) {
  const b = $('#luu'); b.disabled = true; $('#loi').innerHTML = '';
  const k = await api('saveStaff', {pin, rows, mode});
  if (!k.ok) { b.disabled = false; $('#loi').innerHTML = loi(k.error); return }
  QT = k; nvDS = null; nhac(k.note); await veQT(); xong?.();
}
async function xoaNV(codes) { const k = await api('deleteStaff', {pin, codes}); if (!k.ok) return $('#loi').innerHTML = loi(k.error); QT = k; nvDS = null; nhac(k.note); veQT() }
let excel; // thư viện đọc Excel chỉ tải khi quản trị cần, người vote không phải tải
const taiExcel = () => excel ||= new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'doc-excel.js' + PB; s.onload = () => ok(XLSX); s.onerror = () => { excel = null; ko({nhan: LOI.net}) }; document.head.append(s) });
const nhanCot = v => boDau(v).replace(/[^a-z0-9]/g, '');
const LA_MA = /^(manv|manhanvien|msnv|manhansu|maso(nv|nhanvien)|user|employee(id|code|no)|staff(id|code))/, LA_TEN = /^(hoten|hovaten|tennv|tennhanvien|name|fullname|employeename|staffname)/;
/** Đọc file, tự tìm dòng tiêu đề và hai cột cần dùng ở bất kỳ sheet nào. */
async function docDS(f) {
  const X = await taiExcel(), buf = await f.arrayBuffer(); let wb;
  if (/\.(csv|txt)$/i.test(f.name)) { let t; try { t = new TextDecoder('utf-8', {fatal: true}).decode(buf) } catch { t = new TextDecoder('windows-1258').decode(buf) } wb = X.read(t.replace(/^\ufeff/, ''), {type: 'string', raw: true}) }
  else wb = X.read(buf, {type: 'array'});
  let coMa = false;
  for (const n of wb.SheetNames) {
    const o = {header: 1, defval: '', blankrows: false}, tho = X.utils.sheet_to_json(wb.Sheets[n], {...o, raw: true}), dep = X.utils.sheet_to_json(wb.Sheets[n], {...o, raw: false});
    for (let i = 0; i < Math.min(30, tho.length); i++) {
      const cot = tho[i].map(nhanCot), m = cot.findIndex(c => LA_MA.test(c)); if (m < 0) continue; coMa = true;
      const t = cot.findIndex((c, j) => j !== m && LA_TEN.test(c)), ho = cot.findIndex(c => /^ho(dem|lot|vatendem|vachulot)?$/.test(c)), te = cot.indexOf('ten');
      if (t < 0 && te < 0) continue;
      // Ô số: giữ số 0 ở đầu nếu Excel đang hiện 00123, bỏ dấu phân cách hàng nghìn
      const ma = (r, d) => typeof r === 'number' ? (/^\d+$/.test(d) ? d : String(r)) : String(r ?? ''), rows = [], co = new Set(); let thieu = 0, trung = 0;
      for (let k = i + 1; k < tho.length; k++) {
        const a = ma(tho[k][m], String(dep[k]?.[m] ?? '').trim()).replace(/[\s|]+/g, '').toUpperCase(), b = (t >= 0 ? String(tho[k][t] ?? '') : `${ho >= 0 ? tho[k][ho] : ''} ${tho[k][te]}`).replace(/\s+/g, ' ').trim();
        if (!a) { if (b) thieu++; continue } if (co.has(a)) { trung++; continue } co.add(a); rows.push([a, b]);
      }
      if (!rows.length) throw {nhan: 'File có tiêu đề nhưng chưa có dòng nhân viên nào.'};
      return {rows, thieu, trung, trong: rows.filter(r => !r[1]).length};
    }
  }
  throw {nhan: coMa ? 'File thiếu cột họ và tên. Đặt tiêu đề cột là “Họ tên” hoặc “Name” rồi tải lại.' : 'Không thấy cột mã nhân viên. Đặt tiêu đề cột là “Mã NV” hoặc “User” rồi tải lại.'};
}
function hoiNV(ten, {rows, thieu, trung, trong}) {
  const cu = new Set(nvDS.map(r => r[0])), moi = rows.filter(r => !cu.has(r[0])).length, ghi = [trung && `${trung} dòng trùng mã, chỉ lấy dòng đầu`, thieu && `${thieu} dòng thiếu mã, bỏ qua`, trong && `${trong} người chưa có họ tên`].filter(Boolean);
  moCua(`<h3>Đọc được ${so(rows.length)} người</h3><p class="nho">${esc(ten)}</p><ul class="dsnv">${rows.slice(0, 4).map(r => `<li><b>${esc(r[0])}</b><span>${esc(r[1])}</span></li>`).join('')}</ul>${rows.length > 4 ? `<p class="nho">và ${so(rows.length - 4)} người nữa</p>` : ''}${ghi.length ? `<p class="loi">${ghi.join('. ')}.</p>` : ''}
   ${nvDS.length ? `<p>Danh sách đang có ${so(nvDS.length)} người. File này có ${so(moi)} mã mới.</p>` : ''}<div class="hang">${nvDS.length ? '<button class="btn phu" data-nap="thay">Thay danh sách cũ</button>' : ''}<button class="btn" data-nap="them">Thêm vào danh sách</button></div>`);
  for (const b of $$('#hoi [data-nap]')) b.onclick = () => { hoi.close(); guiNV(rows, b.dataset.nap) };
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
   <label>Nội dung cho người xem<textarea class="o" id="b-content" rows="8" maxlength="3000" placeholder="Ý tưởng, thông điệp, các bài viết chính, chất liệu…">${esc(p.content)}</textarea></label>
   <label class="bat"><input type="checkbox" id="b-show" ${p.show ? 'checked' : ''}>Hiển thị cho người xem</label><div id="loi"></div>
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

// Tiêu chí: chỉ để người xem tham khảo khi vote
function mucHM() {
  dsHM ||= chepSau(QT.criteria);
  khung(`<div class="dong"><b>Gợi ý cho người vote</b>${nutI('tin', 'Tiêu chí hiện ở đâu', 'data-heso')}</div>
   <form id="fhm" style="margin-top:14px">${dsHM.map((c, i) => `<div class="hmuc"><input class="o" id="h-${i}-name" value="${esc(c.name)}" maxlength="80" placeholder="Tên tiêu chí" aria-label="Tên tiêu chí" required><textarea class="o" id="h-${i}-desc" rows="2" maxlength="1000" placeholder="Diễn giải" aria-label="Diễn giải">${esc(c.desc)}</textarea>
     <div class="ba"><label class="bat"><input type="checkbox" id="h-${i}-show" ${c.show ? 'checked' : ''}>Dùng</label>${i ? `<button type="button" class="link" data-len="${i}">Đưa lên</button>` : ''}<button type="button" class="link" data-boh="${i}" style="color:var(--son)">Xóa</button></div></div>`).join('')}
   <button type="button" class="btn phu" data-themhm>+ Thêm tiêu chí</button><div id="loi"></div><div class="daylen"><button class="btn" id="luu">Lưu tiêu chí</button></div></form>`);
  $('#fhm').oninput = e => { const [, i, k] = e.target.id.split('-'); dsHM[i][k] = k === 'show' ? e.target.checked : e.target.value; banSua = true };
  $('#fhm').onsubmit = e => { e.preventDefault(); luu('saveCriteria', {criteria: dsHM}, () => { dsHM = null; veQT() }) };
}

// Mã QR
async function mucQR() {
  try { await taiQR() } catch { return khung(loi('net')) }
  if (muc !== 'qr' || !$('#khung')) return;
  const the = (ten, dv, ma, tai, chan) => `<div class="the"><div class="t"><img src="logo-dmx.png" alt="DMX"></div><h3>${esc(ten)}</h3><div class="dv">${esc(dv)}</div>${maQR(ma)}${THU ? '' : `<button class="link khongin" data-png="${esc(tai)}">Tải ảnh mã QR</button>`}<div class="c">${chan}</div></div>`;
  khung(`<div class="khongin"><div class="dong"><p><b>Quét một mã là vote được tất cả.</b></p>${nutI('tin', 'Hai loại mã QR', 'data-loaiqr')}</div>${THU ? '<p><b>Mã xem thử, chưa dùng để in.</b></p>' : `<p class="chon"><button class="btn" data-in="chung">In mã chung</button><button class="btn phu" data-in="rieng">In mã từng tờ</button></p>`}</div>
   <div class="qr" id="qrchung">${the(S.cfg.title, 'Vote báo tường', link(''), '', 'Mở Camera quét để vote')}</div><h3 class="khongin" style="margin:26px 0 12px">Mã từng tờ</h3>
   <div class="qr" id="qrrieng">${QT.config.papers.map(p => the(p.name, p.unit, link(p.id), p.id, 'Quét để xem và vote')).join('')}</div>`);
}

// Cài đặt
function mucCD() {
  cd ||= chepSau(QT.settings);
  khung(`<form class="sua" id="fcd"><label>Tên hội trại<input class="o" id="c-title" maxlength="80" value="${esc(cd.title)}" required></label>
   <div class="o-nhan">Banner ngang (khoảng 1600 × 600)<div class="kho" id="khob"></div></div>
   <label>Thể lệ, hiện khi bấm dấu ?<textarea class="o" id="c-guide" rows="5" maxlength="3000">${esc(cd.guide)}</textarea></label>
   <div class="o-nhan">Lượt vote mỗi người<div class="tyle"><input class="o" type="number" id="c-percent" min="0.1" max="100" step="any" value="${cd.percent}" aria-label="Tỷ lệ phần trăm" required><span>% của ${QT.config.papers.length} tờ báo = <b id="tinhluot"></b></span></div></div>
   <div id="loi"></div><div class="daylen"><button class="btn" id="luu">Lưu cài đặt</button></div></form>
   <form class="sua" id="fpinmoi" style="margin-top:34px"><h3>Đổi mã quản trị</h3><label>Mã hiện tại<input class="o" type="password" id="p-cu" autocomplete="off" required></label><label>Mã mới, ít nhất 6 ký tự<input class="o" type="password" id="p-moi" minlength="6" maxlength="60" autocomplete="new-password" required></label><label>Nhập lại mã mới<input class="o" type="password" id="p-lai" maxlength="60" autocomplete="new-password" required></label>
   <p class="nho">Người đang dùng mã cũ sẽ phải nhập mã mới. Quên mã thì xem trong Google Sheet, tab Cấu hình, dòng Mã quản trị.</p><div id="p-loi"></div><div><button class="btn">Đổi mã</button></div></form>`);
  $('#fpinmoi').onsubmit = async e => {
    e.preventDefault(); const moi = $('#p-moi').value.trim(), b = $('#fpinmoi .btn'), bao = t => $('#p-loi').innerHTML = `<p class="loi" role="alert">${t}</p>`; $('#p-loi').innerHTML = '';
    if (moi.length < 6) return bao('Mã mới cần từ 6 đến 60 ký tự.'); if (moi !== $('#p-lai').value.trim()) return bao('Hai lần nhập mã mới chưa giống nhau.');
    b.disabled = true; const k = await api('setPin', {pin: $('#p-cu').value.trim(), moi});
    if (k.ok) { pin = moi; if (!THU) maQT.ghi(pin); QT = k; nhac(k.note || 'Đã đổi mã quản trị') }
    if (!$('#fpinmoi')) return; b.disabled = false; if (!k.ok) return bao(k.error === 'pin' ? 'Mã hiện tại chưa đúng.' : LOI[k.error] || 'Chưa đổi được, hãy thử lại.'); $('#fpinmoi').reset();
  };
  const veB = dang => {
    $('#khob').innerHTML = cd.banner ? `<div>${img(cd.banner, 600)}<span class="nut"><span></span><button type="button" id="bob">Dùng cảnh xuân</button></span></div>` : `<label class="them">${dang ? 'Đang tải…' : '+ Chọn banner'}<input type="file" id="c-anh" accept="image/*"></label>`;
    if ($('#bob')) $('#bob').onclick = () => { cd.banner = ''; banSua = true; veB() };
    if ($('#c-anh')) $('#c-anh').onchange = async e => { const f = e.target.files[0]; if (!f) return; veB(true); const id = await taiAnh(f, 'banner', 2000); if (id) { cd.banner = id; banSua = true } if ($('#khob')) veB() };
  };
  veB();
  const luot = () => { const q = Math.max(1, Math.round(QT.config.papers.length * (Number(cd.percent) || 0) / 100)); $('#tinhluot').textContent = q + ' lượt'; }; luot();
  $('#fcd').oninput = e => { const k = e.target.id.slice(2); if (k in cd) { cd[k] = k === 'percent' ? Number(e.target.value) : e.target.value; banSua = true; luot() } };
  $('#fcd').onsubmit = e => { e.preventDefault(); luu('saveSettings', {settings: cd}, () => { cd = null; apDung(); veQT() }) };
}
const CHINH_THUC = Date.parse('2027-01-04T14:00:00+07:00'); // khớp với CHINH_THUC trong Code.gs
const boSua = () => { banSua = false; sua = dsHM = cd = nvDS = null; nvTim = '' };
const roiDi = async () => !banSua || await xacNhan('Bỏ thay đổi chưa lưu?', '', 'Bỏ thay đổi', 'Ở lại');
addEventListener('beforeunload', e => { if (banSua) e.preventDefault() });

/* ---------- Mã QR ---------- */
const link = id => location.origin + location.pathname + (id ? '?bao=' + encodeURIComponent(id) : '');
let maQRs; // bộ tạo mã QR chỉ quản trị mới cần nên tải riêng
const taiQR = () => maQRs ||= new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'qrcode.js' + PB; s.onload = ok; s.onerror = () => { maQRs = null; ko() }; document.head.append(s) });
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
  const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = `QR_${id || 'chung'}.png`; a.click();
}

/* ---------- Kính lỏng: mép khung bẻ cong cảnh phía sau như thấu kính, có tách màu nhẹ. Chỉ nhân Chrome làm được, máy khác dùng kính mờ ---------- */
if (navigator.userAgentData?.brands?.some(b => b.brand === 'Chromium') && !matchMedia('(prefers-reduced-transparency: reduce)').matches) {
  const DOI = '.luot,.dnma,#gbar,#hoi'; let stt = 0;
  const banDo = (w, h, r, v) => { // mỗi điểm ảnh ghi hướng và độ lệch của tia sáng; giữa khung bằng 0
    const k = .5, c = document.createElement('canvas'), W = c.width = Math.ceil(w * k), H = c.height = Math.ceil(h * k), g = c.getContext('2d'), m = g.createImageData(W, H); r = Math.min(r, w / 2, h / 2);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      const px = x / k - w / 2, py = y / k - h / 2, ax = Math.abs(px) - (w / 2 - r), ay = Math.abs(py) - (h / 2 - r), l = Math.hypot(Math.max(ax, 0), Math.max(ay, 0)), sau = r - l - Math.min(Math.max(ax, ay), 0);
      let nx = 0, ny = 0; if (ax > 0 && ay > 0) { nx = ax / l; ny = ay / l } else if (ax > ay) nx = 1; else ny = 1;
      const t = Math.max(0, 1 - Math.max(sau, 0) / v), d = t * t * 127; m.data[i] = 128 - Math.sign(px) * nx * d; m.data[i + 1] = 128 - Math.sign(py) * ny * d; m.data[i + 2] = 128; m.data[i + 3] = 255;
    }
    g.putImageData(m, 0, 0); return c.toDataURL();
  };
  const phu = el => {
    const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || el.kl === w + 'x' + h) return; el.kl = w + 'x' + h; const id = el.klId ||= 'kl' + ++stt, L = $('#loc'), mo = el.id === 'hoi' ? 9 : el.id === 'gbar' ? 5 : 2;
    document.getElementById(id)?.remove();
    const kenh = (s, n, hang) => `<feDisplacementMap in="SourceGraphic" in2="m" scale="${s}" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix values="${hang}" result="${n}"/>`;
    L.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${banDo(w, h, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 28, el.id === 'hoi' ? 40 : 28)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/>${kenh(88, 'd', '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0')}${kenh(78, 'x', '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0')}${kenh(68, 'l', '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0')}<feBlend in="d" in2="x" mode="screen" result="a"/><feBlend in="a" in2="l" mode="screen"/></filter>`);
    el.style.backdropFilter = `blur(${mo}px) url(#${id}) saturate(1.25)`;
  };
  const xemCo = new ResizeObserver(ds => ds.forEach(d => phu(d.target)));
  const tim = () => { document.querySelectorAll(DOI).forEach(el => { if (!el.klTheo) { el.klTheo = 1; xemCo.observe(el) } }); for (const f of $('#loc').children) if (![...document.querySelectorAll(DOI)].some(e => e.klId === f.id)) f.remove() };
  new MutationObserver(tim).observe(document.body, {childList: true, subtree: true}); tim();
}

/* ---------- Điều hướng ---------- */
document.addEventListener('click', async ev => {
  const t = ev.target.closest('button'); if (!t) return; const d = t.dataset;
  if (t.id === 'nutbtc') { if (location.hash === '#quan-tri') veDau(); else location.hash = 'quan-tri' }
  else if ('hd' in d) huongDan();
  else if ('xh' in d) moCua('<h3>Cách xếp hạng</h3><p>Xếp theo tổng số vote. Bằng vote thì đồng hạng.</p><p class="nho">Bảng tự làm mới mỗi 30 giây.</p>');
  else if ('heso' in d) moCua('<h3>Tiêu chí</h3><p>Hiện khi người xem bấm dấu ? để tham khảo trước khi vote. Không tính điểm.</p><p>Tắt “Dùng” để tạm ẩn một tiêu chí.</p>');
  else if ('anh' in d) phongTo(baoDangXem.photos, Number(d.anh));
  else if ('them' in d) { const p = t.previousElementSibling; t.textContent = p.classList.toggle('gon') ? 'Xem thêm' : 'Thu gọn' }
  else if ('xem' in d) cuaBao(S.cfg.papers.find(p => p.id === d.xem));
  else if ('vote' in d) chonVote(d.vote);
  else if ('bo' in d) boVote(d.bo);
  else if ('thoi' in d) { S.bo.clear(); S.chon.clear(); ghiChon(); capNhat() }
  else if ('gui' in d) guiVote();
  else if ('ra' in d) { ghiChon(); ghiPhien(null); S.user = null; S.voted = {}; S.chon.clear(); S.bo.clear(); ve(); $('#manv')?.focus() }
  else if ('nvtin' in d) moCua('<h3>Danh sách nhân viên</h3><p>Chỉ mã có trong danh sách mới đăng nhập vote được. Gõ chữ hoa hay thường đều nhận.</p><p>Muốn sửa mã hoặc họ tên: tìm người đó rồi bấm Sửa. Vote đã gửi chuyển theo mã mới.</p><p>Xóa một người thì mã đó không vote được nữa. Vote đã gửi vẫn được tính.</p>');
  else if ('nvmau' in d) { try { const X = await taiExcel(), w = X.utils.book_new(), s = X.utils.aoa_to_sheet([['Mã NV', 'Họ tên'], ['00123', 'Nguyễn Văn A'], ['00124', 'Trần Thị B']]); s['!cols'] = [{wch: 14}, {wch: 30}]; X.utils.book_append_sheet(w, s, 'Nhân viên'); X.writeFile(w, 'Mau-danh-sach-nhan-vien.xlsx') } catch { nhac('Mạng yếu, bấm lại nhé') } }
  else if ('suanv' in d) suaNV(nvDS.find(x => x[0] === d.suanv));
  else if ('xoanv' in d) { const r = nvDS.find(x => x[0] === d.xoanv); if (await xacNhan(`Xóa ${esc(r[1] || r[0])}?`, `Mã ${esc(r[0])} sẽ không đăng nhập vote được nữa. Vote đã gửi vẫn được tính.`, 'Xóa', 'Giữ lại')) xoaNV([r[0]]) }
  else if ('xoahet' in d) { if (await xacNhan(`Xóa cả ${so(nvDS.length)} người?`, 'Không ai đăng nhập vote được cho đến khi có danh sách mới. Vote đã gửi vẫn được tính.', 'Xóa hết', 'Giữ lại')) xoaNV(nvDS.map(r => r[0])) }
  else if ('muc' in d) { if (d.muc !== muc || sua) { if (!await roiDi()) return; boSua(); muc = d.muc; veQT() } }
  else if ('sua' in d) { sua = d.sua ? chepSau(QT.papers.find(p => p.id === d.sua)) : {id: '', name: '', unit: '', topic: '', content: '', photos: [], show: true}; suaBao(); veDau() }
  else if ('huy' in d) { if (await roiDi()) { boSua(); mucBao(); veDau() } }
  else if ('soto' in d) moCua('<h3>Số tờ báo</h3><p>Tăng: thêm tờ mới ở cuối danh sách, có mã QR riêng. Tờ đang ẩn sẽ hiện lại trước.</p><p>Giảm: bỏ từ cuối danh sách. Tờ đã có nội dung hoặc lượt vote chỉ bị ẩn, không mất dữ liệu.</p>');
  else if ('xoabao' in d) { if (await xacNhan(`Xóa ${esc(sua.name)}?`, 'Ảnh và nội dung của tờ này sẽ mất. Tờ đã có lượt vote thì chỉ bị ẩn.', 'Xóa', 'Giữ lại')) luu('deletePaper', {id: sua.id}, () => { sua = null; veQT(); veDau() }) }
  else if ('thu' in d) cuaBao(sua, true);
  else if ('bia' in d) { sua.photos.unshift(...sua.photos.splice(d.bia, 1)); banSua = true; veKho() }
  else if ('xoa' in d) { sua.photos.splice(d.xoa, 1); banSua = true; veKho() }
  else if ('cong2' in d) {
    const mo = !QT.settings.open;
    if (!await xacNhan(mo ? 'Mở cổng vote?' : 'Đóng cổng vote?', mo ? 'Mọi người sẽ vote và đổi vote được.' : 'Từ lúc này không ai vote hay đổi vote được nữa. Kết quả được giữ nguyên.', mo ? 'Mở cổng' : 'Đóng cổng', 'Hủy')) return;
    t.disabled = true; const k = await api('setOpen', {pin, open: mo});
    if (!k.ok) { t.disabled = false; return moCua(`<h3>Chưa thực hiện được</h3>${loi(k.error)}`) }
    QT.settings.open = S.cfg.open = mo; if (cd) cd.open = mo; nhac(mo ? 'Đã mở cổng vote' : 'Đã đóng cổng vote');
    const c = $('.cong'); c.classList.toggle('mo', mo); c.querySelector('span').innerHTML = `<b>Cổng vote ${mo ? 'đang mở' : 'đã đóng'}</b>${mo ? 'Mọi người đang vote và đổi vote được.' : 'Không ai vote hay đổi vote được nữa.'}`; t.disabled = false; t.classList.toggle('xanh', !mo); t.textContent = mo ? 'Đóng cổng vote' : 'Mở cổng vote';
    if (muc === 'kq') mucKQ(true);
  }
  else if ('themhm' in d) { dsHM.push({id: '', name: '', desc: '', show: true}); banSua = true; mucHM(); $(`#h-${dsHM.length - 1}-name`).focus() }
  else if ('len' in d) { dsHM.splice(d.len - 1, 0, ...dsHM.splice(d.len, 1)); banSua = true; mucHM() }
  else if ('boh' in d) { if (await xacNhan('Xóa tiêu chí này?', '', 'Xóa', 'Giữ lại')) { dsHM.splice(d.boh, 1); banSua = true; mucHM() } }
  else if ('png' in d) taiPNG(d.png);
  else if ('in' in d) { document.body.dataset.in = d.in; print() }
  else if ('loaiqr' in d) moCua('<h3>Hai loại mã</h3><p><b>Mã chung:</b> mở danh sách tất cả tờ báo. Dán ở cổng, bàn đón khách, màn hình.</p><p><b>Mã từng tờ:</b> mở thẳng tờ báo đó. Dán cạnh tờ báo.</p><p>Cả hai dùng chung một lần đăng nhập và chung số lượt vote.</p>');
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
  $('#canh').chuDoi?.(); // dựng lại khối chữ kính theo cỡ chữ mới
}
for (const f of [vuaDong, vuaTen]) { addEventListener('resize', f); addEventListener('load', f); document.fonts?.ready.then(f) }
function apDung() { $('#ten').textContent = document.title = S.cfg.title; vuaDong(); banner(S.cfg.banner || CH.BANNER || '') }
let lanXem = Date.now(); // mở lại trang sau khi đã vote ở máy khác: cập nhật ngay các bài đã vote
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || THU || !S.user || dangGui || Date.now() - lanXem < 60000) return;
  lanXem = Date.now(); const phien = S.session, k = await api('boot');
  if (!k.ok || !k.user || dangGui || S.session !== phien) return;
  capNhatVote(k);
});
// Đủ khung kính, nền, phông chữ rồi mới hiện phần dưới banner, để không thấy trang đổi dáng nhiều lần. Mạng quá chậm thì chờ tối đa 3,5 giây
const hienTrang = async () => {
  const anh = ['kinh-vien', 'kinh-nut', 'kinh-giot', innerWidth > innerHeight ? 'nen-kinh' : 'nen-kinh-dt'].map(n => { const i = new Image(); i.src = n + '.webp'; return i.decode().catch(() => 0) });
  await Promise.race([Promise.all([...anh, document.fonts?.ready, window.CHO_SANG]), new Promise(k => setTimeout(k, 3500))]);
  document.documentElement.classList.add('xong'); capNhat(); window.SANG?.ve?.();
};
function capNhatVote(k) { // máy chủ trả về các bài đã vote mới nhất: giữ lại lựa chọn đang dở nếu còn hợp lệ
  nhanVote(k); for (const id of [...S.chon]) if (S.voted[id]) S.chon.delete(id); for (const id of [...S.bo]) if (!S.voted[id]) S.bo.delete(id);
  while (S.chon.size && Object.keys(S.voted).length - S.bo.size + S.chon.size > S.cfg.quota) S.chon.delete([...S.chon].pop());
  ghiChon(); capNhat();
}
let xongBoot;
(async () => {
  let nho = null; if (!THU) try { nho = JSON.parse(khoTrang.doc()) } catch {}
  const qt = location.hash === '#quan-tri', cung = nho && nho.phien && nho.phien === S.session;
  // Hiện trang ngay, không đợi máy chủ: người mới thấy ô nhập mã, người cũ thấy lại trang vote của mình
  if (!qt && !THU && (cung || !S.session)) {
    S.cfg = nho?.cfg || {tam: true, title: $('#ten').textContent, guide: '', banner: '', open: true, quota: 12, papers: [], criteria: []};
    if (cung) { S.user = nho.user; S.voted = nho.voted || {} }
    docChon(); apDung(); ve(); hienTrang();
  }
  const cu = S.cfg, phienCu = S.session, guiCu = soGui, cho = api('boot'); let k; xongBoot = cho.then(r => { if (r.ok && S.cfg?.tam) S.cfg = r.config }); k = await cho; await xongBoot;
  if (!cu) {
    if (!k.ok) { main.innerHTML = `<section class="to giua">${loi(k.error)}<button class="btn" id="lai">Thử lại</button></section>`; $('#lai').onclick = () => location.reload(); hienTrang(); return banner('') }
    S.cfg = k.config; S.user = k.user || null; nhanVote(k);
    if (!k.user && S.session) ghiPhien(null);
    docChon(); apDung(); ve(); return hienTrang();
  }
  if (!k.ok || dangGui || soGui !== guiCu || location.hash === '#quan-tri') return;
  const doi = JSON.stringify(cu) !== JSON.stringify(k.config); S.cfg = k.config;
  if (doi && (cu.title !== k.config.title || cu.banner !== k.config.banner)) apDung();
  if (S.session !== phienCu) { nhoMay(); return } // vừa đăng nhập hoặc thoát ra trong lúc chờ
  if (S.user && !k.user) { ghiPhien(null); S.user = null; S.voted = {}; S.chon.clear(); S.bo.clear(); nhoMay(); return ve('login') }
  if (S.user) { S.user = k.user; if (doi) ve(); return capNhatVote(k) }
  nhoMay(); if (doi && cu.open !== k.config.open) ve();
})();
}
