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
const S = {session: THU ? null : phien.doc(), user: null, voted: {}, cfg: null, bao: null, chon: new Set(), bo: new Set()};
const LOI = {
  net: 'Mạng yếu, chưa gửi được. Bấm lại nhé.', busy: 'Đang đông người gửi. Chờ vài giây rồi bấm lại.', server: 'Máy chủ chưa phản hồi. Chờ vài giây rồi bấm lại.',
  login: 'Hãy đăng nhập lại.', popup: 'Trình duyệt đang chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên rồi bấm lại.', domain: 'Email này không được phép vote. Hãy chọn tài khoản khác.', closed: 'Cổng vote đã đóng. Cảm ơn bạn đã tham gia!', quota: 'Số tờ chọn vượt quá số lượt vote còn lại.', paper: 'Không tìm thấy tờ báo. Hãy quét lại mã.',
  pin: 'Mã quản trị chưa đúng.', locked: 'Nhập sai quá nhiều lần. Thử lại sau 10 phút.', name: 'Chưa nhập tên.', count: 'Số lượng phải từ 1 đến 200.', image: 'Ảnh này không dùng được. Hãy chọn ảnh JPG hoặc PNG.'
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
const huongDan = () => moCua(`<h3>Cách vote</h3><ol><li>Quét mã, bấm <b>Đăng Nhập Để Vote</b> và chọn tài khoản Google trên máy. Chỉ cần một lần.</li><li>Bấm vào ảnh tờ báo để xem nội dung trước khi vote.</li><li>Bấm <b>Vote</b> ở những tờ bạn thích. Bấm lại để bỏ chọn.</li><li>Bấm <b>Gửi vote</b> để hoàn tất.</li></ol>
  <p>Mỗi Gmail có <b>${S.cfg.quota} lượt vote</b>${S.cfg.quota > 1 ? ', mỗi tờ một lượt' : ''}. Không bắt buộc dùng hết, chưa dùng hết thì gửi thêm sau vẫn được.</p><p>Đã gửi vẫn đổi được sang bài khác: bấm vào nút <b>Đã vote</b> để bỏ, chọn bài mới rồi gửi lại. Khi ban tổ chức đóng cổng vote thì không vote hay đổi được nữa.</p><p>Đã đăng nhập thì không đổi tài khoản khác.</p>${tieuChi()}${S.cfg.guide ? `<h3>Thể lệ</h3><p class="nd">${esc(S.cfg.guide)}</p>` : ''}<p class="nho">Ban tổ chức lưu tên, Gmail và lượt vote của bạn để tránh vote trùng. <a href="chinh-sach.html">Chính sách quyền riêng tư</a></p>`);

/* ---------- Ảnh ---------- */
const laLink = u => /^(https?|blob|data):|\.(webp|png|jpe?g)$/i.test(u);
const idDrive = u => (u.match(/drive\.google\.com.*?(?:\/d\/|[?&]id=)([\w-]{20,})/) || [])[1] || (laLink(u) ? '' : u);
const anhURL = (u, w) => { const id = idDrive(u); return id ? `https://lh3.googleusercontent.com/d/${id}=w${w}` : u };
const img = (u, w, them = '') => `<img src="${esc(anhURL(u, w))}" data-id="${esc(idDrive(u))}" data-w="${w}" alt="" loading="lazy" referrerpolicy="no-referrer" ${them}>`;
addEventListener('error', e => { // ảnh Drive lỗi thì thử đường dẫn thứ hai
  const i = e.target; if (i.tagName !== 'IMG' || !i.dataset.id || i.dataset.lai) return;
  i.dataset.lai = 1; i.src = `https://drive.google.com/thumbnail?id=${i.dataset.id}&sz=w${i.dataset.w}`;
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
const moNgoai = () => `<h3>Mở bằng ${ANDROID ? 'Chrome' : 'Safari'} để vote</h3>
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
      const b = $('#gsi .btn'); if (b) { b.disabled = true; b.textContent = 'Đang đăng nhập…' }
      const k = await api('login', du); dangVao = false;
      if (!k.ok) return ve(k.error);
      ghiPhien(k.session); S.user = k.user; nhanVote(k); docChon(); ve();
    };
    // Bấm nút: mở bảng chọn các tài khoản Google đang có trên máy
    mayDN = google.accounts.oauth2.initTokenClient({client_id: S.cfg.clientId, scope: 'openid email profile', prompt: 'select_account',
      callback: r => r.access_token ? vao({accessToken: r.access_token}) : ve('login'),
      error_callback: e => { if (e.type === 'popup_failed_to_open') ve('popup') }});
    // Tự hiện sẵn tài khoản khi mở trang, nếu trình duyệt cho phép
    google.accounts.id.initialize({client_id: S.cfg.clientId, context: 'signin', auto_select: true, itp_support: true, cancel_on_tap_outside: false, callback: r => vao({idToken: r.credential})});
    google.accounts.id.prompt();
  } catch { mayDN = null }
}
async function dangNhapGoogle() {
  if (!mayDN) { await chuanBiDN(); if (!mayDN) return nhac('Mạng yếu, bấm lại nhé'); }
  mayDN.requestAccessToken();
}

/* ---------- Người vote ---------- */
const DAU = '<svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6"/></svg>';
const nhanVote = k => S.voted = k.voted || {};
const conLai = () => Math.max(0, S.cfg.quota - Object.keys(S.voted).length + S.bo.size - S.chon.size); // đã trừ các tờ đang chọn, cộng lại các tờ định bỏ
// Các tờ đang chọn hoặc định bỏ được nhớ trên máy, quét mã tờ khác hay tải lại trang vẫn còn
const khoChon = () => kho('dmx-chon-' + (S.user?.email || ''), () => THU ? sessionStorage : localStorage);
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
  if ($('#oluot')) $('#oluot').innerHTML = oLuot();
  const g = $('#gbar'), n = S.chon.size, b = S.bo.size, co = S.user && (n || b) && S.cfg.open && location.hash !== '#quan-tri'; g.hidden = !co; document.body.classList.toggle('cogbar', !!co);
  if (co) g.innerHTML = `<div><b>${b ? `Bỏ ${b}, vote thêm ${n}` : `Đã chọn ${n} tờ`}</b><span>${conLai() ? `Còn ${conLai()} lượt vote` : 'Đã đủ lượt vote'}</span></div>${b ? '<button class="link" data-thoi>Thôi</button>' : ''}<button class="btn" data-gui>${b ? 'Gửi thay đổi' : 'Gửi vote'}</button>`;
}
// Ô trên cùng: đăng nhập, hoặc số lượt vote còn lại
function oTren(e) {
  if (!S.cfg.open) return `<div class="luot"><img src="hoa-mai.webp" alt=""><div><b>Cổng vote đã đóng</b><span>Cảm ơn bạn đã tham gia!</span></div>${nutHD}</div>`;
  if (!S.user) return `<div class="dn" id="dn">${dangNhap(e)}</div>`;
  return `<div class="luot" id="oluot">${oLuot()}</div>${e ? loi(e) : ''}`;
}
const oLuot = () => { const q = S.cfg.quota, c = conLai(), n = Object.keys(S.voted).length;
  return `<img src="hoa-mai.webp" alt=""><div><b>${n >= q && !S.bo.size ? 'Bạn đã vote xong' : `Còn ${c}/${q} lượt vote`}</b><i class="vach"><i style="width:${(q - c) / q * 100}%"></i></i><span>${esc(S.user.email)}</span></div>${nutHD}` };
function dangNhap(e) {
  if (TRONG_APP) return `<div class="giua">${moNgoai()}</div>`;
  return `${e ? loi(e) : ''}<div id="gsi"><button type="button" class="btn" data-dn>Đăng Nhập Để Vote</button></div>`;
}
function ganDN() {
  if ($('#gsi') && !THU) chuanBiDN();
  $('#chep')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href); $('#daChep').textContent = 'Đã sao chép. Dán vào Chrome hoặc Safari.' } catch { $('#daChep').textContent = location.href } });
}

// Hàng nằm ngoài khung báo, sát góc phải: đăng nhập, hoặc số lượt vote còn lại
const hangNgoai = e => `<div class="ngoai ${S.user || !S.cfg.open ? 'da' : TRONG_APP ? 'app' : ''}"><div class="nd1">${oTren(e)}</div>${S.user || !S.cfg.open ? '' : nutHD}</div>`;

function ve(e) {
  main.className = '';
  if (location.hash === '#quan-tri') { capNhat(); return veQT() }
  const ma = maBao(); S.bao = S.cfg.papers.find(p => p.id.toUpperCase() === ma) || null; baoDangXem = S.bao;
  if (ma && S.bao) main.innerHTML = ghiThu() + hangNgoai(e) + `<section class="to">${tongQuan(S.bao)}<div class="giua">${khungVote(S.bao)}<p><button class="link" data-mo="">Xem tất cả ${S.cfg.papers.length} tờ báo</button></p></div></section>`;
  else { main.className = 'vua'; main.innerHTML = ghiThu() + hangNgoai(e) + `<section class="to" aria-label="Danh sách báo tường">
    <ul class="luoi">${S.cfg.papers.map(p => `<li data-li="${esc(p.id)}"><button data-xem="${esc(p.id)}"><span class="t">${p.photos[0] ? img(p.photos[0], 400) : '<img class="tr" src="hoa-mai.webp" alt="">'}</span><b>${esc(p.name)}${p.unit ? `<small>${esc(p.unit)}</small>` : ''}</b></button>${khungVote(p)}</li>`).join('')}</ul></section>` }
  ganDN(); capNhat();
}
let dangGui = false;
function chonVote(id) {
  if (!S.user) { if (hoi.open) hoi.close(); nhac('Đăng nhập để vote'); $('#dn')?.scrollIntoView({block: 'center', behavior: 'smooth'}); return }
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
  dangGui = true; moCua('<div class="tai"><img src="hoa-mai.webp" alt="">Đang gửi…</div>');
  const k = await api('vote', {papers: ds, remove: bo}); dangGui = false;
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
  clearInterval(hen); main.className = 'rong';
  if (!QT && pin && !e) { const k = await api('admin', {pin}); if (k.ok) QT = k; else { e = k.error; if (e === 'pin') { pin = ''; maQT.ghi(null) } } }
  if (location.hash !== '#quan-tri') return;
  if (!QT) {
    main.innerHTML = ghiThu() + `<form class="to" id="fpin"><h2>Quản trị</h2><label class="nhan" for="pin">Mã quản trị</label><input class="o" id="pin" autocomplete="off" required ${THU ? 'placeholder="Xem thử: gõ gì cũng được"' : ''}>${e ? loi(e) : ''}
     <div class="gui"><button class="link" type="button" data-mo="">Quay lại</button><button class="btn">Mở</button></div></form>`;
    $('#fpin').onsubmit = ev => { ev.preventDefault(); pin = $('#pin').value.trim(); $('#fpin .btn').disabled = true; if (!THU) maQT.ghi(pin); veQT() };
    return;
  }
  const MUC = {kq: 'Kết quả', bao: 'Tờ báo', hm: 'Tiêu chí', qr: 'Mã QR', cd: 'Cài đặt'};
  const mo = QT.settings.open;
  main.innerHTML = ghiThu() + `<section class="to"><div class="khongin"><div class="dong"><h2>Quản trị</h2><button class="link" data-mo="">Về trang vote</button></div>
    <div class="cong ${mo ? 'mo' : ''}"><span><b>Cổng vote ${mo ? 'đang mở' : 'đã đóng'}</b>${mo ? 'Mọi người đang vote và đổi vote được.' : 'Không ai vote hay đổi vote được nữa.'}</span><button class="btn ${mo ? '' : 'xanh'}" data-cong2>${mo ? 'Đóng cổng vote' : 'Mở cổng vote'}</button></div>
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
  kq = k; const max = Math.max(1, ...kq.rows.map(r => r.votes));
  khung(`<div class="dong"><div class="so"><div><b>${so(kq.votes)}</b>lượt vote</div><div><b>${so(kq.voters)}</b>người vote</div></div>${nutI('tin', 'Cách xếp hạng', 'data-xh')}</div>
    <ol class="bxh">${kq.rows.map(r => `<li class="${r.rank && r.rank <= 3 ? 'top' : ''}"><span class="h">${r.rank || '–'}</span><div><b>${esc(r.name)}</b>${r.unit ? `<small class="hm"> · ${esc(r.unit)}</small>` : ''}<div class="thanhd"><i style="width:${r.votes / max * 100}%"></i></div></div><div class="d">${so(r.votes)}<small>vote</small></div></li>`).join('')}</ol>`);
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
function mucQR() {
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
   <div id="loi"></div><div class="daylen"><button class="btn" id="luu">Lưu cài đặt</button></div></form>`);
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
const boSua = () => { banSua = false; sua = dsHM = cd = null };
const roiDi = async () => !banSua || await xacNhan('Bỏ thay đổi chưa lưu?', '', 'Bỏ thay đổi', 'Ở lại');
addEventListener('beforeunload', e => { if (banSua) e.preventDefault() });

/* ---------- Mã QR ---------- */
const link = id => location.origin + location.pathname + (id ? '?bao=' + encodeURIComponent(id) : '');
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
  else if ('dn' in d && !THU) dangNhapGoogle();
  else if ('dn' in d) moCua(`<h3>Chọn tài khoản</h3><p class="nho">Mô phỏng cho bản xem thử. Bản chính thức hiện các tài khoản Google đang có trên máy của người vote.</p>${['Nguyễn Văn Mẫu', 'Trần Thị Mẫu'].map((n, i) => `<button type="button" class="tk" data-vaothu="mau${i + 1}@gmail.com"><i>${n[0]}</i><span><b>${n}</b>mau${i + 1}@gmail.com</span></button>`).join('')}`);
  else if ('vaothu' in d) { hoi.close(); S.session = d.vaothu; const k = await api('boot'); S.user = k.user; nhanVote(k); docChon(); ve() }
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
}
addEventListener('resize', vuaDong); addEventListener('load', vuaDong); document.fonts?.ready.then(vuaDong);
function apDung() { $('#ten').textContent = document.title = S.cfg.title; vuaDong(); banner(S.cfg.banner || CH.BANNER || '') }
(async () => {
  const k = await api('boot');
  if (!k.ok) { apDung.call; main.innerHTML = `<section class="to giua">${loi(k.error)}<button class="btn" id="lai">Thử lại</button></section>`; $('#lai').onclick = () => location.reload(); return banner('') }
  S.cfg = k.config; S.user = k.user || null; nhanVote(k);
  if (!k.user && S.session) ghiPhien(null);
  docChon(); apDung(); ve();
})();
}
