/**
 * CHẤM ĐIỂM BÁO TƯỜNG – HỘI TRẠI XUÂN DMX
 * Dán toàn bộ mã này vào Tiện ích mở rộng > Apps Script của một Google Sheet trống,
 * chạy hàm caiDat một lần, rồi Triển khai > Ứng dụng web (Thực thi: Tôi, Truy cập: Bất kỳ ai).
 */

const TAB = { cfg: 'Cấu hình', bao: 'Báo tường', hm: 'Hạng mục', phieu: 'Phiếu chấm', kq: 'Kết quả' };
const COT_PHIEU = ['Khóa', 'Thời gian', 'Mã báo', 'Tên báo', 'Gmail', 'Họ tên', 'Tổng điểm', 'Điểm tối đa', 'Nhận xét'];
const COT_BAO = ['Mã', 'Tên tờ báo', 'Đơn vị thực hiện', 'Hiển thị', 'Chủ đề', 'Nội dung', 'Ảnh'];
const COT_HM = ['Mã', 'Tên hạng mục', 'Mô tả', 'Điểm tối đa', 'Hệ số', 'Hiển thị'];
const GIO_PHIEN = 12; // số giờ giữ đăng nhập, để chấm nhiều tờ không phải đăng nhập lại

/* ---------- Cài đặt & menu ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Hội Trại Xuân')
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

  const cfgMoi = taoTab_(ss, TAB.cfg, ['Mục', 'Giá trị', 'Ghi chú'], [
    ['Tên hội trại', 'Hội Trại Xuân', 'Dòng chữ lớn trên banner'],
    ['Ảnh banner', '', 'Tải lên ở trang quản trị, hoặc dán link ảnh ngang. Để trống = dùng cảnh xuân có sẵn'],
    ['Google Client ID', '', 'Lấy ở Google Cloud, dạng ....apps.googleusercontent.com'],
    ['Mở chấm điểm', true, 'Bỏ dấu tích để khóa, không nhận thêm phiếu'],
    ['Đuôi email cho phép', '', 'Để trống = mọi tài khoản Google. Chỉ nhận Gmail thì ghi: gmail.com'],
    ['Mã quản trị', 'DMX-' + Utilities.getUuid().slice(0, 6), 'Dùng để vào trang quản trị trên web. Ai có mã này đều sửa được nội dung'],
    ['Thể lệ', '', 'Hiện khi người chấm bấm dấu ? trên web'],
  ]);
  const shCfg = ss.getSheetByName(TAB.cfg);
  if (cfgMoi) shCfg.getRange('B5').insertCheckboxes().setValue(true);
  else if (!shCfg.getRange(1, 1, shCfg.getLastRow(), 1).getValues().some(d => d[0] === 'Thể lệ')) shCfg.getRange(shCfg.getLastRow() + 1, 1, 1, 3).setValues([['Thể lệ', '', 'Hiện khi người chấm bấm dấu ? trên web']]);
  thuMucAnh_();

  const bao = [];
  for (let i = 1; i <= 22; i++) {
    const so = ('0' + i).slice(-2);
    bao.push(['BT' + so, 'Báo tường số ' + so, '', true, '', '', '']);
  }
  if (taoTab_(ss, TAB.bao, COT_BAO, bao)) {
    ss.getSheetByName(TAB.bao).getRange(2, 4, bao.length, 1).insertCheckboxes().setValue(true);
  } else { // bản cài cũ: bổ sung các cột nội dung
    ss.getSheetByName(TAB.bao).getRange(1, 1, 1, COT_BAO.length).setValues([COT_BAO])
      .setFontWeight('bold').setBackground('#B5121B').setFontColor('#FFFFFF');
  }

  if (taoTab_(ss, TAB.hm, COT_HM, [
    ['HM1', 'Nội dung', 'Mẫu – sửa lại theo tiêu chí của BTC', 10, 1, true],
    ['HM2', 'Trình bày', 'Mẫu – sửa lại theo tiêu chí của BTC', 10, 1, true],
    ['HM3', 'Sáng tạo', 'Mẫu – sửa lại theo tiêu chí của BTC', 10, 1, true],
  ])) {
    ss.getSheetByName(TAB.hm).getRange(2, 6, 3, 1).insertCheckboxes().setValue(true);
  }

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
  const tl = ui.alert('Xóa toàn bộ phiếu chấm?', 'Chỉ dùng sau khi chấm thử, trước giờ khai mạc.', ui.ButtonSet.YES_NO);
  if (tl !== ui.Button.YES) return;
  const sh = tab_(TAB.phieu);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent();
  capNhatKetQua();
}

/* ---------- API cho trang web ---------- */

function doGet() {
  return json_({ ok: true, message: 'Máy chủ chấm điểm báo tường đang chạy.' });
}

function doPost(e) {
  try {
    const q = JSON.parse(e.postData.contents);
    const ham = { boot: boot_, login: login_, vote: vote_, results: results_,
      admin: admin_, savePaper: luuBao_, saveCriteria: luuHangMuc_, setCount: datSoTo_, deletePaper: xoaBao_, saveSettings: luuCaiDat_, upload: taiAnh_ }[q.action];
    return json_(ham ? ham(q) : { ok: false, error: 'bad_request' });
  } catch (err) {
    console.error(err && err.stack || err);
    return json_({ ok: false, error: 'server' });
  }
}

function boot_(q) {
  const kq = { ok: true, config: congKhai_(cauHinh_()) };
  const u = docPhien_(q.session);
  if (u) { kq.user = { email: u.e, name: u.n }; kq.voted = daCham_(u.s); }
  return kq;
}

function login_(q) {
  const cfg = cauHinh_();
  const t = kiemTraGoogle_(q.idToken, cfg.clientId);
  if (!t) return { ok: false, error: 'login' };
  const email = String(t.email).toLowerCase();
  if (cfg.duoi.length && cfg.duoi.indexOf(email.split('@')[1]) < 0) return { ok: false, error: 'domain', allowed: cfg.duoi };
  const u = { s: String(t.sub), e: email, n: String(t.name || email), x: Date.now() + GIO_PHIEN * 3600e3 };
  return { ok: true, session: taoPhien_(u), user: { email: u.e, name: u.n }, voted: daCham_(u.s) };
}

function vote_(q) {
  const u = docPhien_(q.session);
  if (!u) return { ok: false, error: 'login' };
  const cfg = cauHinh_();
  if (!cfg.open) return { ok: false, error: 'closed' };
  const bao = cfg.papers.filter(p => p.id === q.paper)[0];
  if (!bao) return { ok: false, error: 'paper' };

  // Máy chủ tự kiểm tra lại từng điểm, không tin số tổng do trình duyệt gửi lên
  let tong = 0, toiDa = 0;
  for (const c of cfg.criteria) {
    const d = (q.scores || {})[c.id];
    if (typeof d !== 'number' || d % 1 !== 0 || d < 1 || d > c.max) return { ok: false, error: 'scores' };
    tong += d * c.weight; toiDa += c.max * c.weight;
  }
  tong = Math.round(tong * 100) / 100;

  const khoa = bao.id + '|' + u.s;
  const luc = new Date();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'busy' };
  try {
    const sh = tab_(TAB.phieu);
    const cuoi = sh.getLastRow();
    if (cuoi > 1) {
      const cu = sh.getRange(2, 1, cuoi - 1, 1).getValues();
      if (cu.some(r => r[0] === khoa)) return { ok: false, error: 'voted', voted: daCham_(u.s) };
    }
    // Mỗi hạng mục một cột; hạng mục mới thì tự thêm cột bên phải
    let dau = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    const viTri = {};
    cfg.criteria.forEach(c => {
      let i = dau.findIndex(h => h.indexOf('[' + c.id + ']') === 0);
      if (i < 0) {
        i = dau.length;
        dau.push('[' + c.id + '] ' + c.name);
        sh.getRange(1, i + 1).setValue(dau[i]).setFontWeight('bold').setBackground('#B5121B').setFontColor('#FFFFFF');
      }
      viTri[c.id] = i;
    });
    const dong = dau.map(() => '');
    [khoa, luc, bao.id, chu_(bao.name), chu_(u.e), chu_(u.n), tong, toiDa, chu_(String(q.comment || '').slice(0, 500))]
      .forEach((v, i) => dong[i] = v);
    cfg.criteria.forEach(c => dong[viTri[c.id]] = q.scores[c.id]);
    sh.getRange(cuoi + 1, 1, 1, dong.length).setValues([dong]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  const cache = CacheService.getScriptCache();
  if (!cache.get('kq')) {
    cache.put('kq', '1', 60);
    try { capNhatKetQua(); } catch (err) { console.error(err); } // phiếu đã lưu, lỗi bảng tổng hợp không ảnh hưởng
  }
  return { ok: true, voted: daCham_(u.s) };
}

function results_(q) {
  const cfg = cauHinh_(), sai = saiMa_(q, cfg);
  return sai || Object.assign({ ok: true, config: congKhai_(cfg) }, tongHop_(cfg));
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
  const cfg = cauHinh_();
  return saiMa_(q, cfg) || duLieuQT_();
}

function duLieuQT_() {
  CacheService.getScriptCache().remove('cfg');
  const cfg = cauHinh_();
  return { ok: true, config: congKhai_(cfg), papers: cfg.allPapers, criteria: cfg.allCriteria,
           settings: { title: cfg.title, banner: cfg.banner, guide: cfg.guide, open: cfg.open },
           votes: Math.max(0, tab_(TAB.phieu).getLastRow() - 1) };
}

function coKhoa_(viec) {
  const lock = LockService.getScriptLock();
  let note;
  if (!lock.tryLock(20000)) return { ok: false, error: 'busy' };
  try { note = viec(); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  return Object.assign(duLieuQT_(), note ? { note: note } : {});
}

/** Số thứ tự lớn nhất đang có trong các mã BT01, BT02… */
function soLonNhat_(ma) { return ma.reduce((m, x) => Math.max(m, Number((String(x).match(/^BT(\d+)$/) || [])[1]) || 0), 0); }
function maBao_(so) { return 'BT' + ('0' + so).slice(-Math.max(2, String(so).length)); }
function coPhieu_() { const o = {}; bang_(TAB.phieu, 3).forEach(r => { if (r[0]) o[String(r[2]).trim()] = true; }); return o; }

/**
 * Tăng: hiện lại các tờ đang ẩn trước, thiếu thì thêm tờ mới. Giảm: bỏ dần từ cuối danh sách;
 * tờ trống thì xóa, tờ đã có nội dung hoặc phiếu chấm thì chỉ ẩn để không mất dữ liệu.
 */
function datSoTo_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const n = Math.floor(Number(q.count));
  if (!(n >= 1 && n <= 200)) return { ok: false, error: 'count' };
  return coKhoa_(() => {
    CacheService.getScriptCache().remove('cfg');
    const sh = tab_(TAB.bao), dong = bang_(TAB.bao, COT_BAO.length), phieu = coPhieu_(), cu = cauHinh_().allPapers;
    const hang = id => dong.findIndex(r => String(r[0]).trim() === id) + 2;
    let hien = cu.filter(p => p.show).length;
    if (n > hien) {
      cu.filter(p => !p.show).slice(0, n - hien).forEach(p => { sh.getRange(hang(p.id), 4).setValue(true); hien++; });
      let so = soLonNhat_(cu.map(p => p.id));
      const moi = [];
      for (; hien < n; hien++) { so++; moi.push([maBao_(so), 'Báo tường số ' + ('0' + so).slice(-Math.max(2, String(so).length)), '', true, '', '', '']); }
      if (moi.length) {
        const dau = sh.getLastRow() + 1;
        sh.getRange(dau, 4, moi.length, 1).insertCheckboxes();
        sh.getRange(dau, 1, moi.length, COT_BAO.length).setValues(moi);
      }
      return;
    }
    let an = 0;
    const xoa = [];
    cu.filter(p => p.show).slice(n).forEach(p => {
      if (phieu[p.id] || p.content || p.topic || p.unit || p.photos.length) { sh.getRange(hang(p.id), 4).setValue(false); an++; } else xoa.push(hang(p.id));
    });
    xoa.sort((a, b) => b - a).forEach(i => sh.deleteRow(i));
    return an ? 'Đã ẩn ' + an + ' tờ vì đã có nội dung hoặc phiếu chấm' : '';
  });
}

function xoaBao_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  return coKhoa_(() => {
    const id = String(q.id || '').trim(), i = bang_(TAB.bao, 1).findIndex(r => String(r[0]).trim() === id);
    if (i < 0) return;
    const sh = tab_(TAB.bao);
    if (coPhieu_()[id]) { sh.getRange(i + 2, 4).setValue(false); return 'Tờ này đã có phiếu chấm nên chỉ được ẩn'; }
    sh.deleteRow(i + 2);
  });
}

function luuBao_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const p = q.paper || {};
  if (!String(p.name || '').trim()) return { ok: false, error: 'name' };
  return coKhoa_(() => {
    const sh = tab_(TAB.bao), ma = bang_(TAB.bao, 1).map(r => String(r[0]).trim());
    let i = ma.indexOf(String(p.id || '').trim()), id = p.id;
    if (!p.id || i < 0) {
      id = maBao_(soLonNhat_(ma) + 1); i = ma.length;
    }
    const o = sh.getRange(i + 2, 4); o.insertCheckboxes();
    sh.getRange(i + 2, 1, 1, COT_BAO.length).setValues([[id, chu_(cat_(p.name, 120)), chu_(cat_(p.unit, 160)), p.show !== false,
      chu_(cat_(p.topic, 200)), chu_(cat_(p.content, 3000)), (p.photos || []).slice(0, 8).map(String).join('\n')]]);
  });
}

function luuHangMuc_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const ds = (q.criteria || []).filter(c => String(c.name || '').trim());
  if (!ds.length) return { ok: false, error: 'name' };
  return coKhoa_(() => {
    const sh = tab_(TAB.hm), cu = bang_(TAB.hm, 1).map(r => String(r[0]));
    // Mã mới không trùng mã từng có phiếu chấm, kể cả hạng mục đã xóa
    const dau = tab_(TAB.phieu).getRange(1, 1, 1, tab_(TAB.phieu).getLastColumn()).getValues()[0].map(h => (String(h).match(/^\[(.+?)\]/) || [])[1] || '');
    let so = cu.concat(dau).reduce((m, x) => Math.max(m, Number((x.match(/^HM(\d+)$/) || [])[1]) || 0), 0);
    const dong = ds.map(c => [cu.indexOf(String(c.id)) >= 0 ? c.id : 'HM' + (++so), chu_(cat_(c.name, 80)), chu_(cat_(c.desc, 1000)),
      Math.min(100, Math.max(1, Math.floor(Number(c.max) || 10))), Number(c.weight) > 0 ? Number(c.weight) : 1, c.show !== false]);
    if (cu.length) sh.getRange(2, 1, cu.length, COT_HM.length).clearContent();
    sh.getRange(2, 6, dong.length, 1).insertCheckboxes();
    sh.getRange(2, 1, dong.length, COT_HM.length).setValues(dong);
  });
}

function luuCaiDat_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const s = q.settings || {}, moi = { 'Tên hội trại': chu_(cat_(s.title, 80)), 'Ảnh banner': cat_(s.banner, 500), 'Mở chấm điểm': !!s.open, 'Thể lệ': chu_(cat_(s.guide, 3000)) };
  return coKhoa_(() => {
    const sh = tab_(TAB.cfg), ten = bang_(TAB.cfg, 1).map(r => String(r[0]).trim());
    Object.keys(moi).forEach(k => {
      let i = ten.indexOf(k);
      if (i < 0) { i = ten.length; ten.push(k); sh.getRange(i + 2, 1).setValue(k); }
      sh.getRange(i + 2, 2).setValue(moi[k]);
    });
  });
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
  const f = DriveApp.createFolder('Ảnh báo tường - Hội Trại Xuân');
  props.setProperty('FOLDER_ID', f.getId());
  return f;
}
function cat_(s, n) { return String(s === undefined || s === null ? '' : s).trim().slice(0, n); }

/* ---------- Đọc cấu hình ---------- */

function cauHinh_() {
  const cache = CacheService.getScriptCache();
  const san = cache.get('cfg');
  if (san) return JSON.parse(san);
  const m = {};
  bang_(TAB.cfg).forEach(r => m[String(r[0]).trim()] = r[1]);
  const hien = v => v === true || v === '' || String(v).toUpperCase() === 'TRUE';
  const cfg = {
    title: String(m['Tên hội trại'] || 'Hội Trại Xuân'),
    guide: String(m['Thể lệ'] || ''),
    banner: String(m['Ảnh banner'] || '').trim(),
    clientId: String(m['Google Client ID'] || '').trim(),
    open: m['Mở chấm điểm'] === true || String(m['Mở chấm điểm']).toUpperCase() === 'TRUE',
    duoi: String(m['Đuôi email cho phép'] || '').toLowerCase().split(/[\s,;]+/).map(s => s.replace(/^@/, '')).filter(String),
    pin: String(m['Mã quản trị'] || '').trim(),
    allPapers: bang_(TAB.bao, COT_BAO.length).filter(r => r[0] !== '').map(r => ({
      id: String(r[0]).trim(), name: String(r[1]), unit: String(r[2]), show: hien(r[3]), topic: String(r[4]), content: String(r[5]),
      photos: String(r[6]).split(/\s+/).filter(String) })),
    allCriteria: bang_(TAB.hm, COT_HM.length).filter(r => r[0] !== '').map(r => ({
      id: String(r[0]).trim(), name: String(r[1]), desc: String(r[2]), max: Math.max(1, Math.floor(Number(r[3]) || 10)),
      weight: Number(r[4]) > 0 ? Number(r[4]) : 1, show: hien(r[5]) })),
  };
  cfg.papers = cfg.allPapers.filter(p => p.show);
  cfg.criteria = cfg.allCriteria.filter(c => c.show);
  try { cache.put('cfg', JSON.stringify(cfg), 20); } catch (e) { /* nội dung quá dài để lưu tạm thì đọc thẳng từ Sheet */ }
  return cfg;
}

function congKhai_(c) {
  return { title: c.title, guide: c.guide, banner: c.banner, clientId: c.clientId, open: c.open, papers: c.papers, criteria: c.criteria };
}

/* ---------- Phiếu chấm & kết quả ---------- */

function daCham_(sub) {
  const kq = {};
  bang_(TAB.phieu, COT_PHIEU.length).forEach(r => {
    const k = String(r[0]).split('|');
    if (k[1] === sub) kq[k[0]] = { total: r[6], max: r[7], time: r[1] ? new Date(r[1]).getTime() : null };
  });
  return kq;
}

function tongHop_(cfg) {
  const sh = tab_(TAB.phieu);
  const dau = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const cot = {};
  cfg.criteria.forEach(c => cot[c.id] = dau.findIndex(h => h.indexOf('[' + c.id + ']') === 0));
  const gop = {}, nguoi = {};
  let phieu = 0;
  bang_(TAB.phieu).forEach(r => {
    if (!r[0]) return;
    phieu++; nguoi[String(r[0]).split('|')[1]] = 1;
    const g = gop[r[2]] = gop[r[2]] || { n: 0, tong: 0, hm: {} };
    g.n++; g.tong += Number(r[6]) || 0;
    cfg.criteria.forEach(c => {
      const v = cot[c.id] < 0 ? '' : r[cot[c.id]];
      if (v === '') return;
      const h = g.hm[c.id] = g.hm[c.id] || { n: 0, s: 0 };
      h.n++; h.s += Number(v);
    });
  });
  const tron = x => Math.round(x * 100) / 100;
  const rows = cfg.papers.map(p => {
    const g = gop[p.id] || { n: 0, tong: 0, hm: {} };
    const by = {};
    cfg.criteria.forEach(c => by[c.id] = g.hm[c.id] ? tron(g.hm[c.id].s / g.hm[c.id].n) : null);
    return { id: p.id, name: p.name, unit: p.unit, votes: g.n, avg: g.n ? tron(g.tong / g.n) : null, by: by };
  }).sort((a, b) => (b.avg === null ? -1 : b.avg) - (a.avg === null ? -1 : a.avg) || b.votes - a.votes);
  return { rows: rows, votes: phieu, voters: Object.keys(nguoi).length };
}

function capNhatKetQua() {
  const cfg = cauHinh_();
  const kq = tongHop_(cfg);
  const dau = ['Hạng', 'Mã', 'Tên tờ báo', 'Đơn vị thực hiện', 'Số phiếu', 'Điểm trung bình'].concat(cfg.criteria.map(c => 'TB ' + c.name));
  const dong = kq.rows.map((r, i) => [r.votes ? i + 1 : '', r.id, chu_(r.name), chu_(r.unit), r.votes, r.avg === null ? '' : r.avg]
    .concat(cfg.criteria.map(c => r.by[c.id] === null ? '' : r.by[c.id])));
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
