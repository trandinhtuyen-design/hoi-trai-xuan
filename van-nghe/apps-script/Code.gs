/**
 * CHẤM ĐIỂM VĂN NGHỆ – HỘI TRẠI XUÂN DMX
 * Dán toàn bộ mã này vào Tiện ích mở rộng > Apps Script của một Google Sheet trống,
 * chạy hàm caiDat một lần, rồi Triển khai > Ứng dụng web (Thực thi: Tôi, Truy cập: Bất kỳ ai).
 */

const TAB = { cfg: 'Cấu hình', tm: 'Tiết mục', phieu: 'Phiếu chấm', kq: 'Kết quả', nv: 'Nhân viên' };
const COT_PHIEU = ['Khóa', 'Ngày giờ chấm', 'Mã', 'Tiết mục', 'Mã nhân viên', 'Họ tên', 'Điểm'];
const COT_NV = ['Mã NV', 'Họ tên'];
const COT_TM = ['Mã', 'Tên tiết mục', 'Đội biểu diễn', 'Hiển thị', 'Giới thiệu', 'Ảnh'];
const DIEM = [5, 6, 7, 8, 9, 10];
// Chấm chính thức từ 14:00 ngày 4/1/2027. Trước mốc này là chấm thử: điểm tự xóa lúc 00:00 mỗi ngày và lần cuối đúng 14:00 ngày 4/1. Từ mốc này điểm được giữ, không tự xóa nữa.
const HET_THU = '2027-01-04T14:00:00+07:00';
const GIO_PHIEN = 72; // số giờ giữ đăng nhập

/* ---------- Cài đặt & menu ---------- */

function onOpen() {
  try { donDiemThu_(); } catch (e) { console.error(e); }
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
    ['Mở chấm điểm', true, 'Bỏ dấu tích để khóa, không nhận thêm điểm'],
    ['Mã quản trị', 'VN-' + Utilities.getUuid().slice(0, 6), 'Dùng để vào trang quản trị trên web. Ai có mã này đều sửa được nội dung'],
    ['Thể lệ', '', 'Hiện khi người xem bấm dấu ? trên web'],
  ])) ss.getSheetByName(TAB.cfg).getRange('B4').insertCheckboxes().setValue(true);
  thuMucAnh_();

  const tm = [1, 2, 3, 4, 5].map(i => ['TM0' + i, 'Tiết mục số ' + i, '', true, '', '']);
  if (taoTab_(ss, TAB.tm, COT_TM, tm)) ss.getSheetByName(TAB.tm).getRange(2, 4, tm.length, 1).insertCheckboxes().setValue(true);
  if (taoTab_(ss, TAB.phieu, COT_PHIEU, [])) ss.getSheetByName(TAB.phieu).hideColumns(1);
  tabNV_();
  taoTab_(ss, TAB.kq, ['Hạng'], []);
  nt_().remove('cfg');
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
  quenPhieu_();
  capNhatKetQua();
}

/* ---------- API cho trang web ---------- */

function doGet() {
  return json_({ ok: true, message: 'Máy chủ chấm điểm văn nghệ đang chạy.' });
}

function doPost(e) {
  try {
    const q = JSON.parse(e.postData.contents);
    docTruoc_();
    const ham = { boot: boot_, login: login_, score: cham_, results: results_, votes: xemPhieu_,
      admin: admin_, saveItem: luuTM_, deleteItem: xoaTM_, staff: xemNV_, saveStaff: luuNV_, deleteStaff: xoaNV_, editStaff: suaNV_, setPin: doiMaQT_, saveSettings: luuCaiDat_, setOpen: dongMoCong_, upload: taiAnh_ }[q.action];
    return json_(ham ? ham(q) : { ok: false, error: 'bad_request' });
  } catch (err) {
    console.error(err && err.stack || err);
    return json_({ ok: false, error: 'server' });
  }
}

function boot_(q) {
  try { donDiemThu_(); } catch (e) { console.error(e); }
  const kq = { ok: true, config: congKhai_(cauHinh_()) };
  const u = conDung_(docPhien_(q.session));
  if (u) { kq.user = { code: u.c, name: u.n }; Object.assign(kq, daCham_(u.s)); }
  return kq;
}

/** Đăng nhập bằng mã nhân viên: mã phải có trong tab Nhân viên. */
function login_(q) {
  const k = khoaNV_(q.code);
  if (!k) return { ok: false, error: 'code' };
  const cfg = cauHinh_();
  if (!congMo_(cfg)) return { ok: false, error: 'closed' };
  const x = timNV_(k);
  if (!x) return { ok: false, error: Number(nt_().get('nvn' + (nt_().get('nvban') || '0'))) > 0 || tabNV_().getLastRow() > 1 ? 'nostaff' : 'nolist' };
  const u = { k: 'nv', s: 'NV:' + k, c: x.code, n: x.name, x: Date.now() + GIO_PHIEN * 3600e3 };
  return Object.assign({ ok: true, session: taoPhien_(u), user: { code: u.c, name: u.n }, config: congKhai_(cfg) }, daCham_(u.s));
}

/* ---------- Danh sách nhân viên ---------- */

/** Bỏ khoảng trắng, không phân biệt hoa thường; mã toàn số thì 01285 và 1285 là một, vì Excel hay làm mất số 0 đầu. */
function khoaNV_(v) {
  const k = String(v === undefined || v === null ? '' : v).replace(/\s+/g, '').toUpperCase();
  return /^\d+$/.test(k) ? k.replace(/^0+(?=\d)/, '') : k;
}

/** Tab Nhân viên; bản cài cũ chưa có thì tự tạo và sửa tiêu đề cột của Phiếu chấm. */
function tabNV_() {
  try { return tab_(TAB.nv); } catch (e) { /* chưa có tab */ }
  taoTab_(SS_, TAB.nv, COT_NV, []);
  const ph = tab_(TAB.phieu);
  ph.getRange(1, 1, 1, COT_PHIEU.length).setValues([COT_PHIEU]);
  ph.getRange(2, 2, ph.getMaxRows() - 1, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
  return tab_(TAB.nv);
}

function docNV_() {
  tabNV_();
  return bang_(TAB.nv, 2).map(r => ({ code: String(r[0]).trim(), name: String(r[1]).trim() })).filter(x => x.code);
}

/**
 * Tìm một mã. Cả danh sách được nhớ tạm, chia thành 64 ngăn, nên đăng nhập không phải mở Sheet.
 * Sửa thẳng trong Sheet thì khoảng 2 phút sau có hiệu lực (thêm người mới: 15 giây); sửa trên web thì có hiệu lực ngay.
 */
function timNV_(k) {
  const c = nt_(), v = c.get('nvban') || '0', i = ngan_(k, 64), khoa = 'nvs' + v + ':' + i;
  const lay = () => { const s = c.get(khoa); return s ? JSON.parse(s) : null; }, ra = n => n[k] ? { code: n[k][0], name: n[k][1] } : null;
  const o = lay();
  if (!o) return trongKhoa_(10000, () => ra(lay() || napNV_(v)[i]), () => ra(napNV_(v)[i]));
  const cu = (o[k] ? 'nvm' : 'nvd') + v; // nvm: còn mới với mã đã có; nvd: vừa đọc lại nên mã không thấy là không có thật
  if (c.get(cu)) return ra(o);
  c.put(cu, '1', o[k] ? 120 : 15);
  try { return ra(napNV_(v)[i]); } catch (e) { console.error(e); return ra(o); }
}
function napNV_(v) {
  const c = nt_(), ds = docNV_(), o = Array.from({ length: 64 }, () => ({})), ghi = {};
  ds.forEach(x => { const k = khoaNV_(x.code), n = o[ngan_(k, 64)]; if (!n[k]) n[k] = [x.code, x.name]; });
  o.forEach((n, i) => ghi['nvs' + v + ':' + i] = JSON.stringify(n));
  try { c.putAll(ghi, 21600); c.putAll({ ['nvm' + v]: '1' }, 120); c.putAll({ ['nvd' + v]: '1' }, 15); c.put('nvn' + v, String(ds.length), 21600); } catch (e) { console.error(e); }
  return o;
}

function xemNV_(q) { return saiMa_(q, cauHinh_()) || { ok: true, staff: docNV_() }; }

function ghiNV_(ds) {
  const sh = tabNV_(), cu = sh.getLastRow() - 1;
  if (ds.length + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), ds.length + 1 - sh.getMaxRows());
  if (ds.length) sh.getRange(2, 1, ds.length, 2).setValues(ds.map(x => [chu_(x.code), chu_(x.name)]));
  if (cu > ds.length) sh.getRange(ds.length + 2, 1, cu - ds.length, sh.getLastColumn()).clearContent();
  nt_().put('nvban', Utilities.getUuid(), 21600); // danh sách đổi thì bỏ các mã đang nhớ tạm
}

/** mode 'thay': thay toàn bộ. mode 'them': thêm người mới, mã đã có thì cập nhật họ tên. */
function luuNV_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const moi = (q.rows || []).map(r => ({ code: cat_(r[0], 40), name: cat_(r[1], 120) }));
  if (!moi.length || moi.length > 100000) return { ok: false, error: 'rows' };
  if (moi.some(x => !khoaNV_(x.code))) return { ok: false, error: 'code' };
  if (moi.some(x => !x.name)) return { ok: false, error: 'staffname' };
  return khoaGhi_(() => {
    const co = {}, ds = [];
    (q.mode === 'thay' ? [] : docNV_()).concat(moi).forEach(x => { const k = khoaNV_(x.code); if (co[k]) co[k].name = x.name; else { co[k] = x; ds.push(x); } });
    ghiNV_(ds);
  });
}

function xoaNV_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const k = khoaNV_(q.code);
  return khoaGhi_(() => ghiNV_(docNV_().filter(x => khoaNV_(x.code) !== k)));
}

/** Sửa mã và họ tên của một người. Phiếu đã chấm bằng mã cũ chuyển theo mã mới, nên sửa mã không thành thêm lượt chấm. */
function suaNV_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const code = cat_(q.moi, 40), name = cat_(q.name, 120), cu = khoaNV_(q.code), moi = khoaNV_(code);
  if (!moi) return { ok: false, error: 'code' };
  if (!name) return { ok: false, error: 'staffname' };
  return khoaGhi_(() => {
    const k = bang_(TAB.nv, 2).map(r => khoaNV_(r[0])), i = k.indexOf(cu), j = k.indexOf(moi);
    if (i < 0) return j >= 0 && docNV_().some(x => khoaNV_(x.code) === moi && x.name === name) ? { phieu: 0 } : { ok: false, error: 'matnv' }; // gửi lại vì mạng yếu thì lần trước đã sửa rồi
    if (j >= 0 && j !== i) return { ok: false, error: 'trungma' };
    tab_(TAB.nv).getRange(i + 2, 1, 1, 2).setValues([[chu_(code), chu_(name)]]);
    SpreadsheetApp.flush();
    nt_().put('nvban', Utilities.getUuid(), 21600);

    const sh = tab_(TAB.phieu), duoi = '|NV:' + cu, co = {}, thua = [], moc = mocThu_(); let n = 0;
    bang_(TAB.phieu, COT_PHIEU.length).forEach((r, d) => {
      if (!(new Date(r[1]).getTime() >= moc)) return; // phiếu thử của ngày cũ, chờ xóa
      let khoa = String(r[0]);
      if (khoa.slice(khoa.indexOf('|')) === duoi) {
        khoa = khoa.slice(0, khoa.indexOf('|')) + '|NV:' + moi; n++;
        sh.getRange(d + 2, 1, 1, 1).setValues([[khoa]]); sh.getRange(d + 2, 5, 1, 2).setValues([[chu_(code), chu_(name)]]);
      }
      if (co[khoa]) thua.push(d + 2); else co[khoa] = true;
    });
    thua.reverse().forEach(d => sh.deleteRow(d)); // mã mới từng có phiếu cho cùng tiết mục thì chỉ giữ phiếu chấm trước
    if (thua.length) { SpreadsheetApp.flush(); capNhatKetQua(); }
    quenPhieu_();
    return { phieu: n };
  });
}

/** Phiên đăng nhập chỉ còn dùng được khi mã và họ tên vẫn đúng như trong danh sách; đã sửa hoặc xóa thì phải đăng nhập lại. */
function conDung_(u) {
  if (!u) return null;
  const x = timNV_(u.s.slice(3)), g = v => String(v).normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
  return x && g(x.name) === g(u.n) ? u : null;
}

/* ---------- Nhớ tạm, để hàng trăm người vào cùng lúc không phải đọc Sheet ----------
 * Google chỉ cho 30 lượt chạy cùng lúc trên một tài khoản. Mỗi lượt càng ngắn thì càng nhiều người vào được,
 * nên vào web và đăng nhập chỉ đọc bộ nhớ tạm; chỉ lúc ghi điểm mới đụng tới Sheet. */
let BN_ = {}; // các mục hay dùng, đọc một lần đầu lượt chạy thay vì hỏi từng mục
function nt_() {
  const c = CacheService.getScriptCache();
  return {
    get: k => k in BN_ ? BN_[k] : c.get(k),
    moi: k => c.get(k),
    put: (k, v, s) => { BN_[k] = String(v); c.put(k, v, s); },
    putAll: (o, s) => { Object.keys(o).forEach(k => { if (k in BN_) BN_[k] = o[k]; }); c.putAll(o, s); },
    remove: k => { delete BN_[k]; c.remove(k); },
  };
}
function docTruoc_() {
  const ks = ['cfg', 'cfg~', 'mo', 'nvban', 'pv', 'sk', 'kq', 'dc~', 'don' + mocThu_()], c = CacheService.getScriptCache(), co = c.getAll(ks);
  BN_ = {}; ks.forEach(k => BN_[k] = co[k] === undefined ? null : co[k]);
}
let GIU_ = false;
/** Chạy một việc trong khóa chung. Lượt này đang giữ khóa rồi thì chạy luôn. Không lấy được khóa thì trả về `hut`. */
function trongKhoa_(cho, viec, hut) {
  if (GIU_) return viec();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(cho)) return hut();
  GIU_ = true;
  try { return viec(); } finally { GIU_ = false; lock.releaseLock(); }
}
/** Đọc qua bộ nhớ tạm. Quá `giay` thì chỉ một lượt đi đọc lại, các lượt khác dùng bản đang có; chưa có bản nào thì lần lượt chờ người đầu tiên đọc xong. */
function nho_(khoa, giay, doc) {
  const c = nt_(), lay = moi_ => { const s = moi_ ? c.moi(khoa) : c.get(khoa); return s ? JSON.parse(s) : null; };
  const moi = () => { const v = doc(); try { c.put(khoa, JSON.stringify({ t: Date.now(), v: v }), 21600); } catch (e) { /* quá dài để nhớ tạm */ } return v; };
  const o = lay();
  if (!o) return trongKhoa_(10000, () => { const x = lay(true); return x ? x.v : moi(); }, moi);
  if (Date.now() - o.t < giay * 1000 || c.get(khoa + '~')) return o.v;
  c.put(khoa + '~', '1', 15);
  try { return moi(); } catch (e) { console.error(e); return o.v; }
}
function ngan_(k, n) { let h = 0; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0; return h % n; }

function khoaGhi_(viec) {
  const kq = trongKhoa_(20000, () => { const x = viec(); SpreadsheetApp.flush(); return x; }, () => ({ ok: false, error: 'busy' }));
  return kq && kq.error ? kq : Object.assign({ ok: true, staff: docNV_() }, kq);
}

/**
 * Ghi một điểm. Cả khán giả thường chấm cùng lúc khi tiết mục vừa xong, nên không khóa chung cả bảng:
 * appendRow ghi nối an toàn khi nhiều người gửi một lúc. Nếu một người gửi từ hai máy đúng cùng thời điểm
 * mà lọt hai dòng thì chỉ dòng đầu tiên được tính (xem phieu_), dòng sau bị xóa và máy gửi sau được báo là đã chấm rồi.
 */
function cham_(q) {
  const u = docPhien_(q.session);
  if (!u) return { ok: false, error: 'login' };
  const cfg = cauHinh_(), d = Number(q.score), p = cfg.items.filter(x => x.id === String(q.item))[0];
  if (!congMo_(cfg)) return { ok: false, error: 'closed' };
  if (!conDung_(u)) return { ok: false, error: 'login' };
  if (!p || DIEM.indexOf(d) < 0) return { ok: false, error: 'item' };
  const cu = daCham_(u.s, true);
  if (cu.scores[p.id]) return Object.assign(cu.scores[p.id] === d ? { ok: true } : { ok: false, error: 'done' }, cu); // gửi lại vì mạng yếu thì báo đã ghi
  const cache = nt_(), khoa = p.id + '|' + u.s, dau = 'ch' + u.s, ma = Utilities.getUuid();
  let nghi = !!cache.get(dau); // có lượt khác của chính người này vừa gửi
  cache.put(dau, ma, 60);
  try { donDiemThu_(); } catch (e) { console.error(e); }
  if (ghiPhieu_([khoa, new Date(), p.id, chu_(p.name), chu_(u.c), chu_(u.n), d])) nghi = true;

  const rieng = 'dc' + (cache.get('pv') || '0') + mocThu_() + ':' + u.s;
  let diem;
  if (nghi || cache.moi(dau) !== ma) {
    try { xoaTrung_(khoa); } catch (err) { console.error(err); } // chưa xóa được thì phieu_ vẫn chỉ tính dòng đầu
    diem = {}; phieu_().forEach(x => { if (x.s === u.s) diem[x.p] = x.d; });
  } else diem = Object.assign({}, cu.scores, JSON.parse(cache.moi(rieng) || '{}'), { [p.id]: d });
  cache.put('dc' + (cache.get('pv') || '0') + mocThu_() + ':' + u.s, JSON.stringify(diem), 120);

  if (cache.moi(dau) === ma) cache.remove(dau);

  if (!cache.moi('kq')) {
    cache.put('kq', '1', 120);
    try { capNhatKetQua(); } catch (err) { console.error(err); } // điểm đã lưu, lỗi bảng tổng hợp không ảnh hưởng
  }
  return Object.assign(diem[p.id] === d ? { ok: true } : { ok: false, error: 'done' }, { scores: diem });
}

/** Ghi nối một dòng; Sheet đang bận thì chờ một nhịp rồi thử lại. Trả về true nếu đã phải thử lại. */
function ghiPhieu_(dong) {
  for (let i = 0; ; i++) {
    try { tab_(TAB.phieu).appendRow(dong); SpreadsheetApp.flush(); return i > 0; }
    catch (e) { if (i >= 3) throw e; console.error(e); SS_ = null; Utilities.sleep(300 + Math.random() * 700 * (i + 1)); }
  }
}

/** Mỗi mã nhân viên chỉ còn đúng một dòng cho mỗi tiết mục: giữ dòng ghi trước, xóa các dòng sau. */
function xoaTrung_(khoa) {
  // các dòng cần bỏ: giữ dòng đầu tiên còn hiệu lực, không giữ nhầm dòng thử của ngày cũ
  const tim = () => {
    const moc = mocThu_(), ds = bang_(TAB.phieu, 2).map((r, i) => ({ d: i + 2, k: String(r[0]), t: new Date(r[1]).getTime() })).filter(x => x.k === khoa);
    const giu = ds.filter(x => x.t >= moc)[0] || ds[0];
    return ds.filter(x => x !== giu).map(x => x.d);
  };
  if (!tim().length) return;
  trongKhoa_(5000, () => { tim().reverse().forEach(d => tab_(TAB.phieu).deleteRow(d)); SpreadsheetApp.flush(); quenPhieu_(); }, () => {});
}

/** Bấm đóng/mở trên web thì có hiệu lực ngay; đánh dấu thẳng trong Sheet thì khoảng 20 giây. */
function congMo_(cfg) {
  const v = nt_().get('mo');
  return v ? v === '1' : cfg.open;
}

function results_(q) {
  const cfg = cauHinh_(), sai = saiMa_(q, cfg);
  return sai || Object.assign({ ok: true, thu: Date.now() < new Date(HET_THU).getTime() }, tongHop_(cfg));
}

/** Từng phiếu: ai chấm, tiết mục nào, mấy điểm, lúc nào (đến giây). */
function xemPhieu_(q) {
  const cfg = cauHinh_();
  return saiMa_(q, cfg) || { ok: true, votes: phieu_().map(x => ({ t: x.t, code: x.m, name: x.n, item: x.p, d: x.d })) };
}

/* ---------- Quản trị nội dung (đều cần mã quản trị) ---------- */

/** Trả về lỗi nếu mã quản trị sai, null nếu đúng. Sai 20 lần thì khóa 10 phút để chống dò mã. */
function maQT_(s) { return String(s === undefined || s === null ? '' : s).trim().normalize('NFC'); }
function saiMa_(q, cfg) {
  const cache = nt_();
  const sai = Number(cache.get('sai') || 0);
  if (sai >= 20) return { ok: false, error: 'locked' };
  if (cfg.pin && maQT_(q.pin) === cfg.pin) return null;
  cache.put('sai', String(sai + 1), 600);
  return { ok: false, error: 'pin' };
}

function admin_(q) {
  return saiMa_(q, cauHinh_()) || duLieuQT_();
}

function duLieuQT_() {
  nt_().remove('cfg');
  const cfg = cauHinh_();
  return { ok: true, config: congKhai_(cfg), items: cfg.allItems, settings: { title: cfg.title, banner: cfg.banner, guide: cfg.guide, open: cfg.open } };
}

function coKhoa_(viec) {
  let ban = false;
  const note = trongKhoa_(20000, () => { const x = viec(); SpreadsheetApp.flush(); return x; }, () => { ban = true; });
  if (ban) return { ok: false, error: 'busy' };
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

/** Đổi mã quản trị ngay trên web. Quên mã thì xem hoặc sửa ở tab Cấu hình của Sheet. */
function doiMaQT_(q) {
  const cfg = cauHinh_(), moi = maQT_(q.moi);
  // mạng rớt sau khi đã đổi xong, web gửi lại lần nữa: mã mới đang là mã hiện hành thì coi như đã đổi
  const sai = saiMa_(moi && moi === cfg.pin ? { pin: moi } : q, cfg); if (sai) return sai;
  if (moi.length < 6 || moi.length > 60) return { ok: false, error: 'pinngan' };
  return coKhoa_(() => { ghiCauHinh_({ 'Mã quản trị': "'" + moi }); return 'Đã đổi mã quản trị'; }); // dấu ' để Sheet luôn giữ nguyên dạng chữ
}
function dongMoCong_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  return coKhoa_(() => { ghiCauHinh_({ 'Mở chấm điểm': q.open === true }); nt_().put('mo', q.open === true ? '1' : '0', 60); nt_().remove('cfg'); SpreadsheetApp.flush(); capNhatKetQua(); });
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

function cauHinh_() { return nho_('cfg', 20, docCauHinh_); }
function docCauHinh_() {
  const m = {};
  bang_(TAB.cfg).forEach(r => m[String(r[0]).trim()] = r[1]);
  const hien = v => v === true || v === '' || String(v).toUpperCase() === 'TRUE';
  const cfg = {
    title: String(m['Tiêu đề'] || 'Văn Nghệ Hội Trại Xuân 2027'),
    guide: String(m['Thể lệ'] || ''),
    banner: String(m['Ảnh banner'] || '').trim(),
    open: m['Mở chấm điểm'] === true || String(m['Mở chấm điểm']).toUpperCase() === 'TRUE',
    pin: maQT_(m['Mã quản trị']),
    allItems: bang_(TAB.tm, COT_TM.length).filter(r => r[0] !== '').map(r => ({
      id: String(r[0]).trim(), name: String(r[1]), unit: String(r[2]), show: hien(r[3]), content: String(r[4]),
      photos: String(r[5]).split(/\s+/).filter(String) })),
  };
  cfg.items = cfg.allItems.filter(p => p.show);
  return cfg;
}

function congKhai_(c) {
  return { title: c.title, guide: c.guide, banner: c.banner, open: c.open, items: c.items };
}

/* ---------- Phiếu chấm & kết quả ---------- */

/** Phiếu chấm trước mốc này là phiếu thử cần xóa: còn chấm thử thì là đầu ngày hôm nay, đã chính thức thì luôn là giờ bắt đầu chính thức. */
function mocThu_() {
  const het = new Date(HET_THU).getTime();
  if (Date.now() >= het) return het;
  return new Date(Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd') + 'T00:00:00+07:00').getTime();
}

/**
 * Xóa hẳn phiếu thử của các ngày cũ khỏi Sheet. Chạy ở lượt truy cập đầu tiên sau 00:00 và khi mở Sheet;
 * trước lúc đó phieu_ cũng đã bỏ qua các phiếu này nên kết quả luôn đúng từ 00:00.
 */
function donDiemThu_() {
  const cache = nt_(), moc = mocThu_(), khoa = 'don' + moc;
  if (cache.get(khoa)) return;
  trongKhoa_(3000, () => {
    if (cache.moi(khoa)) return; // người khác vừa dọn xong trong lúc chờ
    const sh = tab_(TAB.phieu), ds = bang_(TAB.phieu, 2);
    let n = 0; // phiếu ghi nối theo thời gian nên phiếu cũ luôn nằm liền nhau ở trên cùng
    while (n < ds.length && (ds[n][1] === '' || new Date(ds[n][1]).getTime() < moc)) n++;
    if (n) {
      if (sh.getMaxRows() - 1 <= n) sh.insertRowsAfter(sh.getMaxRows(), 500);
      sh.deleteRows(2, n); SpreadsheetApp.flush(); capNhatKetQua();
    }
    cache.put(khoa, '1', 21600);
  }, () => {});
}

/** Mọi phiếu hợp lệ: chấm bằng mã nhân viên, mỗi người mỗi tiết mục chỉ tính phiếu đầu tiên. Phiếu chấm thử bằng Gmail của bản cũ không được tính. */
function phieu_() {
  const co = {}, ds = [], moc = mocThu_();
  bang_(TAB.phieu, COT_PHIEU.length).forEach(r => {
    const k = String(r[0]), d = Number(r[6]);
    if (k.indexOf('|NV:') < 0 || co[k] || DIEM.indexOf(d) < 0 || !(new Date(r[1]).getTime() >= moc)) return;
    co[k] = true; ds.push({ p: k.slice(0, k.indexOf('|')), s: k.slice(k.indexOf('|') + 1), d: d, t: r[1] ? new Date(r[1]).getTime() : 0, m: String(r[4]), n: String(r[5]) });
  });
  return ds;
}

function daCham_(sub, chac) {
  const c = nt_(), goc = (c.get('pv') || '0') + mocThu_(), rieng = c.get('dc' + goc + ':' + sub);
  if (rieng) return { scores: JSON.parse(rieng) };
  const khoa = 'dcs' + goc + ':' + ngan_(sub, 8), lay = () => { const s = c.get(khoa); return s ? JSON.parse(s) : null; }, doc = () => napPhieu_(goc)[ngan_(sub, 8)].v[sub] || {};
  const o = lay(), tuoi = o ? Date.now() - o.t : 1e9;
  if (tuoi < 25e3) return { scores: o.v[sub] || {} };
  // sắp ghi điểm (chac) thì không dùng bản quá 100 giây: người vừa chấm được nhớ riêng 120 giây nên không lọt khoảng trống
  if (!o || chac && tuoi > 100e3) return { scores: trongKhoa_(10000, () => { const x = lay(); return x && Date.now() - x.t < 25e3 ? x.v[sub] || {} : doc(); }, doc) };
  if (c.get('dc~')) return { scores: o.v[sub] || {} };
  c.put('dc~', '1', 15);
  try { return { scores: doc() }; } catch (e) { console.error(e); return { scores: o.v[sub] || {} }; }
}
function napPhieu_(goc) {
  const t = Date.now(), o = Array.from({ length: 8 }, () => ({ t: t, v: {} })), ghi = {};
  phieu_().forEach(x => { const v = o[ngan_(x.s, 8)].v; (v[x.s] = v[x.s] || {})[x.p] = x.d; });
  o.forEach((n, i) => ghi['dcs' + goc + ':' + i] = JSON.stringify(n));
  try { nt_().putAll(ghi, 21600); } catch (e) { console.error(e); }
  return o;
}
/** Phiếu vừa bị sửa hay xóa: bỏ các bản nhớ tạm về việc ai đã chấm gì. */
function quenPhieu_() { nt_().put('pv', Utilities.getUuid(), 21600); }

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

function ky_(s) {
  const c = nt_(); // chỉ mã này đọc được bộ nhớ tạm của chính nó
  let secret = c.get('sk');
  if (!secret) {
    secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret) throw new Error('Chưa chạy caiDat');
    c.put('sk', secret, 21600);
  }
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
  return u.k === 'nv' && u.x > Date.now() ? u : null; // phiên đăng nhập bằng Gmail của bản cũ không còn dùng được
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
