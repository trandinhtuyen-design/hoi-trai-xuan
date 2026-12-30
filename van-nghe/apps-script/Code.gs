/**
 * CHẤM ĐIỂM VĂN NGHỆ – HỘI TRẠI XUÂN DMX
 * Dán toàn bộ mã này vào Tiện ích mở rộng > Apps Script của một Google Sheet trống,
 * chạy hàm caiDat một lần, rồi Triển khai > Ứng dụng web (Thực thi: Tôi, Truy cập: Bất kỳ ai).
 */

const TAB = { cfg: 'Cấu hình', tm: 'Tiết mục', phieu: 'Phiếu chấm', kq: 'Kết quả' };
const COT_PHIEU = ['Khóa', 'Thời gian', 'Mã', 'Tiết mục', 'Gmail', 'Họ tên', 'Điểm'];
const COT_TM = ['Mã', 'Tên tiết mục', 'Đội biểu diễn', 'Hiển thị', 'Giới thiệu', 'Ảnh'];
const DIEM = [5, 6, 7, 8, 9, 10];
const GIO_PHIEN = 72; // số giờ giữ đăng nhập
// Dùng chung Google Client ID với web vote báo tường vì hai trang cùng một địa chỉ github.io
const CLIENT_ID = '50111439570-d7pkjo1ks2u0tm3l95ma9ol7vbih37i4.apps.googleusercontent.com';

/* ---------- Cài đặt & menu ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Văn Nghệ')
    .addItem('Cập nhật tab Kết quả', 'capNhatKetQua')
    .addItem('Xóa hết phiếu chấm thử', 'xoaPhieuThu')
    .addToUi();
}

function caiDat() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const props = PropertiesService.getScriptProperties();
  props.setProperty('SHEET_ID', ss.getId());
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  ss.setSpreadsheetTimeZone('Asia/Ho_Chi_Minh');

  if (taoTab_(ss, TAB.cfg, ['Mục', 'Giá trị', 'Ghi chú'], [
    ['Tiêu đề', 'Văn Nghệ Hội Trại Xuân 2027', 'Dòng chữ lớn trên banner'],
    ['Ảnh banner', '', 'Tải lên ở trang quản trị. Để trống = dùng cảnh sân khấu có sẵn'],
    ['Google Client ID', CLIENT_ID, 'Lấy ở Google Cloud, dạng ....apps.googleusercontent.com'],
    ['Mở chấm điểm', true, 'Bỏ dấu tích để khóa, không nhận thêm điểm'],
    ['Đuôi email cho phép', '', 'Để trống = mọi tài khoản Google. Chỉ nhận Gmail thì ghi: gmail.com'],
    ['Mã quản trị', 'VN-' + Utilities.getUuid().slice(0, 6), 'Dùng để vào trang quản trị trên web. Ai có mã này đều sửa được nội dung'],
    ['Thể lệ', '', 'Hiện khi người xem bấm dấu ? trên web'],
  ])) ss.getSheetByName(TAB.cfg).getRange('B5').insertCheckboxes().setValue(true);
  thuMucAnh_();

  const tm = [1, 2, 3, 4, 5].map(i => ['TM0' + i, 'Tiết mục số ' + i, '', true, '', '']);
  if (taoTab_(ss, TAB.tm, COT_TM, tm)) ss.getSheetByName(TAB.tm).getRange(2, 4, tm.length, 1).insertCheckboxes().setValue(true);
  if (taoTab_(ss, TAB.phieu, COT_PHIEU, [])) ss.getSheetByName(TAB.phieu).hideColumns(1);
  taoTab_(ss, TAB.kq, ['Hạng'], []);
  CacheService.getScriptCache().remove('cfg');
  capNhatKetQua();
}

/** Tạo tab nếu chưa có. Trả về true khi vừa tạo mới; tab đã có thì giữ nguyên dữ liệu. */
function taoTab_(ss, ten, tieuDe, dong) {
  if (ss.getSheetByName(ten)) return false;
  const sh = ss.insertSheet(ten);
  sh.getRange(1, 1, 1, tieuDe.length).setValues([tieuDe])
    .setFontWeight('bold').setBackground('#B5121B').setFontColor('#FFFFFF');
  if (dong.length) sh.getRange(2, 1, dong.length, dong[0].length).setValues(dong);
  sh.setFrozenRows(1);
  return true;
}

function xoaPhieuThu() {
  const ui = SpreadsheetApp.getUi();
  const tl = ui.alert('Xóa toàn bộ phiếu chấm?', 'Chỉ dùng sau khi chấm thử, trước giờ biểu diễn.', ui.ButtonSet.YES_NO);
  if (tl !== ui.Button.YES) return;
  const sh = tab_(TAB.phieu);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent();
  capNhatKetQua();
}

/* ---------- API cho trang web ---------- */

function doGet() {
  return json_({ ok: true, message: 'Máy chủ chấm điểm văn nghệ đang chạy.' });
}

function doPost(e) {
  try {
    const q = JSON.parse(e.postData.contents);
    const ham = { boot: boot_, login: login_, score: cham_, results: results_,
      admin: admin_, saveItem: luuTM_, deleteItem: xoaTM_, saveSettings: luuCaiDat_, setOpen: dongMoCong_, upload: taiAnh_ }[q.action];
    return json_(ham ? ham(q) : { ok: false, error: 'bad_request' });
  } catch (err) {
    console.error(err && err.stack || err);
    return json_({ ok: false, error: 'server' });
  }
}

function boot_(q) {
  const kq = { ok: true, config: congKhai_(cauHinh_()) };
  const u = docPhien_(q.session);
  if (u) { kq.user = { email: u.e, name: u.n }; Object.assign(kq, daCham_(u.s)); }
  return kq;
}

function login_(q) {
  const cfg = cauHinh_();
  const t = q.accessToken ? kiemTraTruyCap_(q.accessToken, cfg.clientId) : kiemTraGoogle_(q.idToken, cfg.clientId);
  if (!t) return { ok: false, error: 'login' };
  const email = String(t.email).toLowerCase();
  if (cfg.duoi.length && cfg.duoi.indexOf(email.split('@')[1]) < 0) return { ok: false, error: 'domain', allowed: cfg.duoi };
  const u = { s: String(t.sub), e: email, n: String(t.name || email), x: Date.now() + GIO_PHIEN * 3600e3 };
  return Object.assign({ ok: true, session: taoPhien_(u), user: { email: u.e, name: u.n } }, daCham_(u.s));
}

/**
 * Ghi một điểm. Cả khán giả thường chấm cùng lúc khi tiết mục vừa xong, nên không khóa chung cả bảng:
 * appendRow ghi nối an toàn khi nhiều người gửi một lúc. Nếu một người gửi từ hai máy đúng cùng thời điểm
 * mà lọt hai dòng thì chỉ dòng đầu tiên được tính (xem phieu_), nên điểm đã chấm không bao giờ đổi được.
 */
function cham_(q) {
  const u = docPhien_(q.session);
  if (!u) return { ok: false, error: 'login' };
  const cfg = cauHinh_(), d = Number(q.score), p = cfg.items.filter(x => x.id === String(q.item))[0];
  if (!congMo_()) return { ok: false, error: 'closed' };
  if (!p || DIEM.indexOf(d) < 0) return { ok: false, error: 'item' };
  const cu = daCham_(u.s);
  if (cu.scores[p.id]) return Object.assign(cu.scores[p.id] === d ? { ok: true } : { ok: false, error: 'done' }, cu); // gửi lại vì mạng yếu thì báo đã ghi
  tab_(TAB.phieu).appendRow([p.id + '|' + u.s, new Date(), p.id, chu_(p.name), chu_(u.e), chu_(u.n), d]);
  SpreadsheetApp.flush();

  const cache = CacheService.getScriptCache();
  if (!cache.get('kq')) {
    cache.put('kq', '1', 60);
    try { capNhatKetQua(); } catch (err) { console.error(err); } // điểm đã lưu, lỗi bảng tổng hợp không ảnh hưởng
  }
  return Object.assign({ ok: true }, daCham_(u.s));
}

/** Đọc thẳng ô đóng/mở trong Sheet, không qua bộ nhớ tạm, để đóng cổng là có hiệu lực ngay. */
function congMo_() {
  const r = bang_(TAB.cfg, 2).filter(d => String(d[0]).trim() === 'Mở chấm điểm')[0];
  return !!r && (r[1] === true || String(r[1]).toUpperCase() === 'TRUE');
}

function results_(q) {
  const cfg = cauHinh_(), sai = saiMa_(q, cfg);
  return sai || Object.assign({ ok: true }, tongHop_(cfg));
}

/* ---------- Quản trị nội dung (đều cần mã quản trị) ---------- */

/** Trả về lỗi nếu mã quản trị sai, null nếu đúng. Sai 20 lần thì khóa 10 phút để chống dò mã. */
function saiMa_(q, cfg) {
  const cache = CacheService.getScriptCache();
  const sai = Number(cache.get('sai') || 0);
  if (sai >= 20) return { ok: false, error: 'locked' };
  if (cfg.pin && String(q.pin || '').trim() === cfg.pin) return null;
  cache.put('sai', String(sai + 1), 600);
  return { ok: false, error: 'pin' };
}

function admin_(q) {
  return saiMa_(q, cauHinh_()) || duLieuQT_();
}

function duLieuQT_() {
  CacheService.getScriptCache().remove('cfg');
  const cfg = cauHinh_();
  return { ok: true, config: congKhai_(cfg), items: cfg.allItems, settings: { title: cfg.title, banner: cfg.banner, guide: cfg.guide, open: cfg.open } };
}

function coKhoa_(viec) {
  const lock = LockService.getScriptLock();
  let note;
  if (!lock.tryLock(20000)) return { ok: false, error: 'busy' };
  try { note = viec(); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  return Object.assign(duLieuQT_(), note ? { note: note } : {});
}

function luuTM_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const p = q.item || {};
  if (!String(p.name || '').trim()) return { ok: false, error: 'name' };
  return coKhoa_(() => {
    const sh = tab_(TAB.tm), ma = bang_(TAB.tm, 1).map(r => String(r[0]).trim());
    let i = ma.indexOf(String(p.id || '').trim()), id = p.id;
    if (!p.id || i < 0) {
      id = 'TM' + ('0' + (ma.reduce((m, x) => Math.max(m, Number((x.match(/^TM(\d+)$/) || [])[1]) || 0), 0) + 1)).slice(-2); i = ma.length;
    }
    sh.getRange(i + 2, 4).insertCheckboxes();
    sh.getRange(i + 2, 1, 1, COT_TM.length).setValues([[id, chu_(cat_(p.name, 120)), chu_(cat_(p.unit, 160)), p.show !== false,
      chu_(cat_(p.content, 2000)), (p.photos || []).slice(0, 5).map(String).join('\n')]]);
  });
}

function xoaTM_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  return coKhoa_(() => {
    const id = String(q.id || '').trim(), i = bang_(TAB.tm, 1).findIndex(r => String(r[0]).trim() === id);
    if (i < 0) return;
    const sh = tab_(TAB.tm);
    if (phieu_().some(x => x.p === id)) { sh.getRange(i + 2, 4).setValue(false); return 'Tiết mục đã có người chấm nên chỉ được ẩn'; }
    sh.deleteRow(i + 2);
  });
}

function ghiCauHinh_(moi) {
  const sh = tab_(TAB.cfg), ten = bang_(TAB.cfg, 1).map(r => String(r[0]).trim());
  Object.keys(moi).forEach(k => {
    let i = ten.indexOf(k);
    if (i < 0) { i = ten.length; ten.push(k); sh.getRange(i + 2, 1).setValue(k); }
    sh.getRange(i + 2, 2).setValue(moi[k]);
  });
}

function luuCaiDat_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const s = q.settings || {};
  return coKhoa_(() => ghiCauHinh_({ 'Tiêu đề': chu_(cat_(s.title, 80)), 'Ảnh banner': cat_(s.banner, 500), 'Thể lệ': chu_(cat_(s.guide, 3000)) }));
}

function dongMoCong_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  return coKhoa_(() => { ghiCauHinh_({ 'Mở chấm điểm': q.open === true }); CacheService.getScriptCache().remove('cfg'); SpreadsheetApp.flush(); capNhatKetQua(); });
}

/** Nhận ảnh đã thu nhỏ từ trình duyệt, lưu vào Drive, cho phép người có link xem. */
function taiAnh_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const m = String(q.data || '').match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!m || m[2].length > 8e6) return { ok: false, error: 'image' };
  const ten = String(q.name || 'anh').replace(/[^\wÀ-ỹ .-]/g, '').slice(0, 60);
  const f = thuMucAnh_().createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], ten + '.' + m[1].split('/')[1]));
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, id: f.getId() };
}

function thuMucAnh_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('FOLDER_ID');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* thư mục bị xóa thì tạo lại */ } }
  const f = DriveApp.createFolder('Ảnh văn nghệ - Hội Trại Xuân');
  props.setProperty('FOLDER_ID', f.getId());
  return f;
}
function cat_(s, n) { return String(s === undefined || s === null ? '' : s).trim().slice(0, n); }

/* ---------- Đọc cấu hình ---------- */

function cauHinh_() {
  const cache = CacheService.getScriptCache(), san = cache.get('cfg');
  if (san) return JSON.parse(san);
  const m = {};
  bang_(TAB.cfg).forEach(r => m[String(r[0]).trim()] = r[1]);
  const hien = v => v === true || v === '' || String(v).toUpperCase() === 'TRUE';
  const cfg = {
    title: String(m['Tiêu đề'] || 'Văn Nghệ Hội Trại Xuân 2027'),
    guide: String(m['Thể lệ'] || ''),
    banner: String(m['Ảnh banner'] || '').trim(),
    clientId: String(m['Google Client ID'] || '').trim(),
    open: m['Mở chấm điểm'] === true || String(m['Mở chấm điểm']).toUpperCase() === 'TRUE',
    duoi: String(m['Đuôi email cho phép'] || '').toLowerCase().split(/[\s,;]+/).map(s => s.replace(/^@/, '')).filter(String),
    pin: String(m['Mã quản trị'] || '').trim(),
    allItems: bang_(TAB.tm, COT_TM.length).filter(r => r[0] !== '').map(r => ({
      id: String(r[0]).trim(), name: String(r[1]), unit: String(r[2]), show: hien(r[3]), content: String(r[4]),
      photos: String(r[5]).split(/\s+/).filter(String) })),
  };
  cfg.items = cfg.allItems.filter(p => p.show);
  try { cache.put('cfg', JSON.stringify(cfg), 20); } catch (e) { /* nội dung quá dài để lưu tạm thì đọc thẳng từ Sheet */ }
  return cfg;
}

function congKhai_(c) {
  return { title: c.title, guide: c.guide, banner: c.banner, clientId: c.clientId, open: c.open, items: c.items };
}

/* ---------- Phiếu chấm & kết quả ---------- */

/** Mọi phiếu hợp lệ. Mỗi người mỗi tiết mục chỉ tính phiếu đầu tiên. */
function phieu_() {
  const co = {}, ds = [];
  bang_(TAB.phieu, COT_PHIEU.length).forEach(r => {
    const k = String(r[0]), d = Number(r[6]);
    if (!k || co[k] || DIEM.indexOf(d) < 0) return;
    co[k] = true; ds.push({ p: k.split('|')[0], s: k.split('|')[1], d: d });
  });
  return ds;
}

function daCham_(sub) {
  const o = {};
  phieu_().forEach(x => { if (x.s === sub) o[x.p] = x.d; });
  return { scores: o };
}

/** Xếp hạng theo điểm trung bình; bằng nhau thì đồng hạng. */
function tongHop_(cfg) {
  const ds = phieu_(), nguoi = {};
  ds.forEach(x => nguoi[x.s] = 1);
  const rows = cfg.items.map(p => {
    const x = ds.filter(y => y.p === p.id).map(y => y.d), total = x.reduce((a, b) => a + b, 0);
    return { id: p.id, name: p.name, unit: p.unit, n: x.length, total: total, avg: x.length ? total / x.length : 0, dist: DIEM.map(k => x.filter(y => y === k).length) };
  }).sort((a, b) => b.avg - a.avg);
  rows.forEach((r, i) => r.rank = !r.n ? null : i && rows[i - 1].avg === r.avg ? rows[i - 1].rank : i + 1);
  return { rows: rows, count: ds.length, voters: Object.keys(nguoi).length };
}

function capNhatKetQua() {
  const kq = tongHop_(cauHinh_());
  const dau = ['Hạng', 'Mã', 'Tên tiết mục', 'Đội biểu diễn', 'Điểm trung bình', 'Lượt chấm', 'Tổng điểm'].concat(DIEM.map(d => 'Số lượt ' + d + ' điểm'));
  const dong = kq.rows.map(r => [r.rank || '', r.id, chu_(r.name), chu_(r.unit), r.n ? Math.round(r.avg * 1000) / 1000 : '', r.n, r.total].concat(r.dist));
  const sh = tab_(TAB.kq);
  sh.clearContents();
  sh.getRange(1, 1, 1, dau.length).setValues([dau]).setFontWeight('bold').setBackground('#B5121B').setFontColor('#FFFFFF');
  if (dong.length) sh.getRange(2, 1, dong.length, dau.length).setValues(dong);
}

/* ---------- Đăng nhập ---------- */

/** Hỏi Google xem thẻ đăng nhập có thật không. Người chấm không thể tự gõ Gmail của người khác. */
function kiemTraGoogle_(idToken, clientId) {
  if (!idToken || !clientId) return null;
  const url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken);
  let r = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (r.getResponseCode() >= 500 || r.getResponseCode() === 429) { Utilities.sleep(700); r = UrlFetchApp.fetch(url, { muteHttpExceptions: true }); }
  if (r.getResponseCode() !== 200) return null;
  const t = JSON.parse(r.getContentText());
  const dung = t.aud === clientId && /^(https:\/\/)?accounts\.google\.com$/.test(t.iss) &&
    Number(t.exp) * 1000 > Date.now() && String(t.email_verified) === 'true' && t.sub && t.email;
  return dung ? t : null;
}

/** Khi đăng nhập bằng nút trên trang: thẻ phải do đúng web này xin, rồi mới hỏi Google tên người dùng. */
function kiemTraTruyCap_(token, clientId) {
  if (!token || !clientId) return null;
  const hoi = (url, opt) => {
    const o = Object.assign({ muteHttpExceptions: true }, opt || {});
    let r = UrlFetchApp.fetch(url, o);
    if (r.getResponseCode() >= 500 || r.getResponseCode() === 429) { Utilities.sleep(700); r = UrlFetchApp.fetch(url, o); }
    return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : null;
  };
  const t = hoi('https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(token));
  if (!t || t.aud !== clientId || !(Number(t.exp) * 1000 > Date.now())) return null;
  const u = hoi('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: 'Bearer ' + token } });
  if (!u || !u.sub || u.sub !== t.sub || !u.email || String(u.email_verified) !== 'true') return null;
  return { sub: u.sub, email: u.email, name: u.name };
}

function ky_(s) {
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (!secret) throw new Error('Chưa chạy caiDat');
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, secret));
}
function taoPhien_(u) {
  const p = Utilities.base64EncodeWebSafe(JSON.stringify(u), Utilities.Charset.UTF_8);
  return p + '.' + ky_(p);
}
function docPhien_(s) {
  const a = String(s || '').split('.');
  if (a.length !== 2 || ky_(a[0]) !== a[1]) return null;
  const u = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(a[0])).getDataAsString('UTF-8'));
  return u.x > Date.now() ? u : null;
}

/* ---------- Tiện ích ---------- */

let SS_ = null;
function tab_(ten) {
  if (!SS_) {
    const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
    SS_ = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  }
  const sh = SS_.getSheetByName(ten);
  if (!sh) throw new Error('Thiếu tab ' + ten);
  return sh;
}
function bang_(ten, soCot) {
  const sh = tab_(ten), n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, soCot || sh.getLastColumn()).getValues() : [];
}
/** Giữ nguyên dạng chữ: không để Sheet hiểu thành công thức, số hay ngày tháng. */
function chu_(s) { s = String(s); return /^[=+\-@']/.test(s) || /^[\d\s.,:\/%-]+$/.test(s) ? "'" + s : s; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
