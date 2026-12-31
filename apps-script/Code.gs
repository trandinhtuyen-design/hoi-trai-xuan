/**
 * VOTE BÁO TƯỜNG – HỘI TRẠI XUÂN DMX
 * Dán toàn bộ mã này vào Tiện ích mở rộng > Apps Script của một Google Sheet trống,
 * chạy hàm caiDat một lần, rồi Triển khai > Ứng dụng web (Thực thi: Tôi, Truy cập: Bất kỳ ai).
 */

const TAB = { cfg: 'Cấu hình', bao: 'Báo tường', hm: 'Tiêu chí', phieu: 'Lượt vote', kq: 'Kết quả', nv: 'Nhân viên' };
const COT_PHIEU = ['Khóa', 'Thời gian', 'Mã báo', 'Tên báo', 'Mã NV', 'Họ tên'];
const GIO_DAY_DU = 'dd/MM/yyyy HH:mm:ss'; // thời gian vote hiện đủ ngày, giờ, phút, giây
const COT_NV = ['Mã NV', 'Họ tên']; // danh sách được phép đăng nhập
const DA_DOI = 'Đã đổi'; // dấu của bản cũ ở cột G; nay vote bị hủy thì xóa hẳn dòng
const COT_BAO = ['Mã', 'Tên tờ báo', 'Đơn vị thực hiện', 'Hiển thị', 'Chủ đề', 'Nội dung', 'Ảnh'];
const COT_HM = ['Mã', 'Tiêu chí', 'Diễn giải', 'Hiển thị'];
const GIO_PHIEN = 72; // số giờ giữ đăng nhập: chỉ cần đăng nhập một lần cho cả hội trại
const CHINH_THUC = '2027-01-04T14:00:00+07:00'; // vote trước giờ này là chạy thử: tự xóa lúc 00:00 mỗi ngày và lần cuối đúng giờ này
const TY_LE = 55; // mặc định: mỗi người được vote 55% tổng số tờ báo

/* ---------- Cài đặt & menu ---------- */

function onOpen() {
  try { SS_ = SpreadsheetApp.getActiveSpreadsheet(); donKetQuaThu(); capNhatKetQua(); } catch (err) { console.error(err); }
  SpreadsheetApp.getUi().createMenu('Hội Trại Xuân')
    .addItem('Cập nhật tab Kết quả', 'capNhatKetQua')
    .addItem('Dọn các vote đã hủy của bản cũ', 'donPhieuDaHuy')
    .addItem('Xóa hết lượt vote thử', 'xoaPhieuThu')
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
    ['Mở vote', true, 'Bỏ dấu tích để khóa, không nhận thêm vote'],
    ['Mã quản trị', 'DMX-' + Utilities.getUuid().slice(0, 6), 'Dùng để vào trang quản trị trên web. Ai có mã này đều sửa được nội dung'],
    ['Thể lệ', '', 'Hiện khi người xem bấm dấu ? trên web'],
    ['Tỷ lệ vote (%)', TY_LE, 'Số lượt vote mỗi người = tỷ lệ này × số tờ báo đang hiển thị, làm tròn, ít nhất 1'],
  ]);
  const shCfg = ss.getSheetByName(TAB.cfg);
  if (cfgMoi) shCfg.getRange('B4').insertCheckboxes().setValue(true);
  else { // bản cài cũ: bổ sung các mục còn thiếu, giữ nguyên mục đã có
    const co = shCfg.getRange(1, 1, shCfg.getLastRow(), 1).getValues().map(d => d[0]);
    [['Mở vote', true, 'Đổi TRUE thành FALSE để khóa'], ['Thể lệ', '', 'Hiện khi người xem bấm dấu ? trên web'], ['Tỷ lệ vote (%)', TY_LE, 'Số lượt vote mỗi người = tỷ lệ này × số tờ báo đang hiển thị, làm tròn, ít nhất 1']]
      .filter(d => co.indexOf(d[0]) < 0).forEach(d => shCfg.getRange(shCfg.getLastRow() + 1, 1, 1, 3).setValues([d]));
  }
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
    ['TC1', 'Nội dung', 'Mẫu – sửa lại theo tiêu chí của BTC', true],
    ['TC2', 'Trình bày', 'Mẫu – sửa lại theo tiêu chí của BTC', true],
    ['TC3', 'Sáng tạo', 'Mẫu – sửa lại theo tiêu chí của BTC', true],
  ])) {
    ss.getSheetByName(TAB.hm).getRange(2, 4, 3, 1).insertCheckboxes().setValue(true);
  }

  if (taoTab_(ss, TAB.phieu, COT_PHIEU, [])) ss.getSheetByName(TAB.phieu).hideColumns(1);
  taoTab_(ss, TAB.kq, ['Hạng'], []);
  tabNV_();
  quen_('cfg2');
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
  const tl = ui.alert('Xóa toàn bộ lượt vote?', 'Chỉ dùng sau khi vote thử, trước giờ khai mạc.', ui.ButtonSet.YES_NO);
  if (tl !== ui.Button.YES) return;
  const sh = tab_(TAB.phieu);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent();
  quenVote_();
  capNhatKetQua();
}

/** Bản cũ giữ lại vote đã hủy và ghi "Đã đổi". Hàm này xóa các dòng đó và bỏ hai cột không còn dùng. */
function donPhieuDaHuy() {
  coKhoa_(() => {
    const sh = tab_(TAB.phieu), bo = [];
    bang_(TAB.phieu, 7).forEach((r, i) => { if (r[6] === DA_DOI) bo.push(i + 2); });
    bo.reverse().forEach(i => sh.deleteRow(i));
    if (sh.getRange(1, 7).getValues()[0][0] === 'Trạng thái') sh.deleteColumns(7, 2);
    SpreadsheetApp.flush();
    capNhatKetQua();
  });
}

/* ---------- Giai đoạn thử nghiệm: kết quả tự xóa lúc 00:00 mỗi ngày ---------- */

/** Ngày đang chạy thử, hoặc CHINH_THUC khi đã tới giờ chính thức. */
function ngayThu_() {
  const nay = new Date();
  return nay.getTime() >= new Date(CHINH_THUC).getTime() ? CHINH_THUC : Utilities.formatDate(nay, 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
}

/**
 * Xóa các lượt vote thử của những ngày trước. Lần xóa cuối là đúng giờ CHINH_THUC; vote từ lúc đó trở đi là thật, không bao giờ bị xóa.
 * Chạy trước mọi yêu cầu từ web và khi mở Sheet, nên từ 00:00 không ai còn thấy vote thử của hôm trước.
 */
function donKetQuaThu() {
  const ngay = ngayThu_(), that = ngay === CHINH_THUC, cache = CacheService.getScriptCache();
  if (cache.get('don|' + ngay)) return;
  const props = PropertiesService.getScriptProperties(), xong = () => { cache.put('don|' + ngay, '1', 21600); };
  if (props.getProperty('DA_DON') === ngay) return xong();
  const lock = LockService.getScriptLock(), han = Date.now() + 20000;
  while (!lock.tryLock(500)) if (props.getProperty('DA_DON') === ngay || Date.now() > han) return; // người khác vừa dọn xong
  try {
    if (props.getProperty('DA_DON') === ngay) return;
    const moc = new Date(that ? CHINH_THUC : ngay + 'T00:00:00+07:00').getTime(), sh = tab_(TAB.phieu), ds = bang_(TAB.phieu, 2);
    if (ds.length && sh.getMaxRows() <= ds.length + 1) sh.insertRowsAfter(sh.getMaxRows(), 100); // Sheet không cho xóa hết dòng dưới tiêu đề
    for (let i = ds.length - 1; i >= 0; i--) {
      const cu = k => k >= 0 && !(new Date(ds[k][1]).getTime() >= moc);
      if (!cu(i)) continue;
      let dau = i; while (cu(dau - 1)) dau--;
      sh.deleteRows(dau + 2, i - dau + 1); i = dau;
    }
    SpreadsheetApp.flush();
    capNhatKetQua();
    props.setProperty('DA_DON', ngay);
    xong();
  } finally { lock.releaseLock(); }
}

/* ---------- API cho trang web ---------- */

function doGet() {
  return json_({ ok: true, message: 'Máy chủ vote báo tường đang chạy.' });
}

function doPost(e) {
  try {
    const q = JSON.parse(e.postData.contents);
    try { donKetQuaThu(); } catch (err) { console.error(err && err.stack || err); }
    const ham = { boot: boot_, login: login_, vote: vote_, results: results_,
      admin: admin_, savePaper: luuBao_, saveCriteria: luuHangMuc_, setCount: datSoTo_, deletePaper: xoaBao_, staff: dsNhanVien_, saveStaff: luuNhanVien_, deleteStaff: xoaNhanVien_, editStaff: suaNhanVien_, setPin: doiMaQT_, saveSettings: luuCaiDat_, setOpen: dongMoCong_, upload: taiAnh_ }[q.action];
    return json_(ham ? ham(q) : { ok: false, error: 'bad_request' });
  } catch (err) {
    console.error(err && err.stack || err);
    return json_({ ok: false, error: 'server' });
  }
}

function boot_(q) {
  const kq = { ok: true, config: congKhai_(cauHinh_()) };
  const u = docPhien_(q.session);
  if (u) { kq.user = { ma: u.e, name: u.n }; Object.assign(kq, daVote_(u.s)); }
  return kq;
}

/** Đăng nhập bằng mã nhân viên: chỉ mã có trong tab Nhân viên mới vào được. */
function login_(q) {
  const ds = nhanVien_();
  if (!ds.length) return { ok: false, error: 'nolist' };
  const nv = timNV_(q.ma, ds);
  if (!nv) return { ok: false, error: 'nv' };
  const u = { k: 'nv', s: 'NV:' + goc_(nv[0]), e: nv[0], n: nv[1] || nv[0], x: Date.now() + GIO_PHIEN * 3600e3 };
  return Object.assign({ ok: true, session: taoPhien_(u), user: { ma: u.e, name: u.n }, config: congKhai_(cauHinh_()) }, daVote_(u.s));
}

function vote_(q) {
  const u = docPhien_(q.session);
  if (!u) return { ok: false, error: 'login' };
  const cfg = cauHinh_();
  if (!cfg.open) return { ok: false, error: 'closed' };
  const mot = a => (a || []).map(String).filter((id, i, t) => t.indexOf(id) === i);
  const chon = mot(q.papers), bo = mot(q.remove).filter(id => chon.indexOf(id) < 0);
  const bao = chon.map(id => cfg.papers.filter(p => p.id === id)[0]);
  if (!(bao.length + bo.length) || bao.some(p => !p)) return { ok: false, error: 'paper' };

  return guiVote_({ id: Utilities.getUuid(), t: Date.now(), s: u.s, e: u.e, n: u.n, chon: chon, bo: bo });
}

/**
 * Gộp ghi: hàng trăm người gửi cùng lúc thì ai lấy được khóa sẽ ghi luôn một lần cho tất cả phiếu đang chờ,
 * những người còn lại chỉ việc nhận kết quả. Phiếu chờ nằm trong Script Properties (khóa "Q|…"), kết quả trong bộ nhớ tạm.
 */
function guiVote_(phieu) {
  const props = PropertiesService.getScriptProperties(), cache = CacheService.getScriptCache(), lock = LockService.getScriptLock();
  const ten = 'Q|' + phieu.id, cuaToi = () => JSON.parse(cache.get('R|' + phieu.id) || 'null'), han = Date.now() + 40000;
  try { props.setProperty(ten, JSON.stringify(phieu)); } catch (err) { console.error(err); } // không xếp hàng được thì tự ghi khi tới lượt
  let kq = null, doi = false;
  while (!kq && Date.now() < han) {
    if (!lock.tryLock(500)) { kq = cuaToi(); continue; }
    try {
      kq = cuaToi();
      if (kq) break;
      const tat = props.getProperties(), cho = [], xong = [];
      Object.keys(tat).forEach(k => {
        if (k.slice(0, 2) !== 'Q|' || k === ten) return;
        xong.push(k);
        try { const p = JSON.parse(tat[k]); if (Date.now() - p.t < 60000) cho.push(p); } catch (err) { console.error(err); } // phiếu quá 60 giây: máy người gửi đã tự gửi lại
      });
      cho.push(phieu);
      cho.sort((a, b) => a.t - b.t);
      const ra = ghiVote_(cho), goi = {};
      cho.forEach(p => { goi['R|' + p.id] = JSON.stringify(ra[p.id]); if (ra[p.id].doi) doi = true; });
      kq = ra[phieu.id];
      if (cho.length > 1) cache.putAll(goi, 120);
      xong.forEach(k => props.deleteProperty(k));
    } finally { lock.releaseLock(); }
  }
  try { props.deleteProperty(ten); } catch (err) { console.error(err); }
  if (!kq) return { ok: false, error: 'busy' };
  if (kq.ok && !cache.get(doi ? 'kqd' : 'kq')) { // có vote bị hủy thì cập nhật tab Kết quả sớm hơn
    cache.put('kq', '1', 60); cache.put('kqd', '1', 5);
    try { capNhatKetQua(); } catch (err) { console.error(err); } // vote đã lưu, lỗi bảng tổng hợp không ảnh hưởng
  }
  delete kq.doi;
  return kq;
}

/** Ghi một loạt phiếu, chỉ gọi khi đang giữ khóa. Trả về {mã phiếu: kết quả}. Gửi lại phiếu cũ không bị tính hai lần. */
function ghiVote_(cho) {
  const cfg = cauHinh_(), ra = {}, luc = new Date();
  // Đọc lại trạng thái cổng ngay trước khi ghi: quản trị vừa đóng thì phiếu đang chờ cũng không lọt
  if (!cfg.open) { cho.forEach(p => ra[p.id] = { ok: false, error: 'closed' }); return ra; }
  const sh = tab_(TAB.phieu), cua = {}, trung = {}, xoa = [], tatCa = {};
  let them = [];
  cho.forEach(p => { cua[p.s] = {}; trung[p.s] = []; });
  bang_(TAB.phieu, 7).forEach((r, i) => {
    const k = String(r[0]).split('|'), c = cua[k[1]];
    if (!c && k[1] && r[6] !== DA_DOI) tatCa[k[1]] = (tatCa[k[1]] ? tatCa[k[1]] + ',' : '') + k[0];
    if (!c || r[6] === DA_DOI) return;
    if (c[k[0]]) trung[k[1]].push(i + 2); else c[k[0]] = { dong: i + 2, t: r[1] ? new Date(r[1]).getTime() : 1 };
  });
  cho.forEach(p => {
    const c = cua[p.s], bao = p.chon.map(id => cfg.papers.filter(b => b.id === id)[0]).filter(Boolean);
    const daVote = () => { const o = {}; Object.keys(c).forEach(id => o[id] = c[id].t); return o; };
    // Tờ đã vote (hoặc đã bỏ) rồi thì bỏ qua, nên gửi lại vì mạng yếu không bị tính hai lần
    const moi = bao.filter(b => !c[b.id]), rut = p.bo.filter(id => c[id]);
    if (moi.length && Object.keys(c).length - rut.length + moi.length > cfg.quota) { ra[p.id] = { ok: false, error: 'quota', voted: daVote() }; return; }
    rut.forEach(id => {
      if (c[id].dong) xoa.push(c[id].dong); else them = them.filter(r => r[0] !== id + '|' + p.s);
      delete c[id];
    });
    xoa.push.apply(xoa, trung[p.s].splice(0));
    moi.forEach(b => { them.push([b.id + '|' + p.s, luc, b.id, chu_(b.name), chu_(p.e), chu_(p.n)]); c[b.id] = { t: luc.getTime() }; });
    ra[p.id] = { ok: true, voted: daVote(), doi: rut.length > 0 };
  });
  if (them.length) { // ghi vote mới trước, xóa dòng cũ sau: lỡ đứt giữa chừng cũng không mất vote
    const cuoi = sh.getLastRow(), thieu = cuoi + them.length - sh.getMaxRows();
    if (thieu > 0) sh.insertRowsAfter(sh.getMaxRows(), thieu + 500); // Sheet hết dòng trống thì nối thêm
    sh.getRange(cuoi + 1, 2, them.length, 1).setNumberFormat(GIO_DAY_DU);
    sh.getRange(cuoi + 1, 1, them.length, COT_PHIEU.length).setValues(them);
  }
  xoaDong_(sh, xoa);
  SpreadsheetApp.flush();
  try { // nhớ luôn kết quả mới để mọi người mở trang không phải đọc Sheet
    const cache = CacheService.getScriptCache(), ky = kyVote_(), rieng = {};
    Object.keys(cua).forEach(s => { const ds = Object.keys(cua[s]).join(','); if (ds) tatCa[s] = ds; rieng['v|' + ky + '|' + s] = '=' + ds; });
    cache.putAll(rieng, 180);
    cache.put('pv|' + ky, JSON.stringify({ t: Date.now(), d: tatCa }), 21600);
  } catch (err) { console.error(err); }
  return ra;
}

/** Xóa hẳn các dòng, từ dưới lên để số dòng phía trên không bị lệch, các dòng liền nhau xóa một lần. */
function xoaDong_(sh, ds) {
  ds = ds.sort((a, b) => b - a);
  for (let i = 0; i < ds.length;) {
    let n = 1; while (i + n < ds.length && ds[i + n] === ds[i] - n) n++;
    if (sh.getMaxRows() - n < 2) sh.insertRowsAfter(sh.getMaxRows(), 100); // Sheet không cho xóa hết dòng dưới tiêu đề
    sh.deleteRows(ds[i] - n + 1, n); i += n;
  }
}

function results_(q) {
  const cfg = cauHinh_(), sai = saiMa_(q, cfg);
  if (sai) return sai;
  const cache = CacheService.getScriptCache();
  if (!cache.get('kqx')) { cache.put('kqx', '1', 60); try { capNhatKetQua(); } catch (err) { console.error(err); } } // quản trị đang xem thì tab Kết quả trong Sheet cũng được làm mới
  return Object.assign({ ok: true, config: congKhai_(cfg) }, tongHop_(cfg));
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
  quen_('cfg2');
  const cfg = cauHinh_();
  return { ok: true, config: congKhai_(cfg), papers: cfg.allPapers, criteria: cfg.allCriteria,
           settings: { title: cfg.title, banner: cfg.banner, guide: cfg.guide, open: cfg.open, percent: cfg.percent },
           votes: Math.max(0, tab_(TAB.phieu).getLastRow() - 1), staff: nhanVien_().length };
}

function coKhoa_(viec) {
  const lock = LockService.getScriptLock();
  let note;
  if (!lock.tryLock(20000)) return { ok: false, error: 'busy' };
  try { note = viec(); SpreadsheetApp.flush(); quenVote_(); } finally { lock.releaseLock(); }
  return Object.assign(duLieuQT_(), note ? { note: note } : {});
}

/** Số thứ tự lớn nhất đang có trong các mã BT01, BT02… */
function soLonNhat_(ma) { return ma.reduce((m, x) => Math.max(m, Number((String(x).match(/^BT(\d+)$/) || [])[1]) || 0), 0); }
function maBao_(so) { return 'BT' + ('0' + so).slice(-Math.max(2, String(so).length)); }
function coPhieu_() { const o = {}; bang_(TAB.phieu, 3).forEach(r => { if (r[0]) o[String(r[2]).trim()] = true; }); return o; }

/**
 * Tăng: hiện lại các tờ đang ẩn trước, thiếu thì thêm tờ mới. Giảm: bỏ dần từ cuối danh sách;
 * tờ trống thì xóa, tờ đã có nội dung hoặc lượt vote thì chỉ ẩn để không mất dữ liệu.
 */
function datSoTo_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const n = Math.floor(Number(q.count));
  if (!(n >= 1 && n <= 200)) return { ok: false, error: 'count' };
  return coKhoa_(() => {
    quen_('cfg2');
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
    return an ? 'Đã ẩn ' + an + ' tờ vì đã có nội dung hoặc lượt vote' : '';
  });
}

function xoaBao_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  return coKhoa_(() => {
    const id = String(q.id || '').trim(), i = bang_(TAB.bao, 1).findIndex(r => String(r[0]).trim() === id);
    if (i < 0) return;
    const sh = tab_(TAB.bao);
    if (coPhieu_()[id]) { sh.getRange(i + 2, 4).setValue(false); return 'Tờ này đã có lượt vote nên chỉ được ẩn'; }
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
  return coKhoa_(() => {
    const sh = tab_(TAB.hm), cu = bang_(TAB.hm, 1).map(r => String(r[0]));
    let so = cu.reduce((m, x) => Math.max(m, Number((x.match(/^TC(\d+)$/) || [])[1]) || 0), 0);
    const dong = ds.map(c => [cu.indexOf(String(c.id)) >= 0 ? c.id : 'TC' + (++so), chu_(cat_(c.name, 80)), chu_(cat_(c.desc, 1000)), c.show !== false]);
    if (cu.length) sh.getRange(2, 1, cu.length, COT_HM.length).clearContent();
    if (!dong.length) return;
    sh.getRange(2, 4, dong.length, 1).insertCheckboxes();
    sh.getRange(2, 1, dong.length, COT_HM.length).setValues(dong);
  });
}

function luuCaiDat_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const s = q.settings || {}, moi = { 'Tên hội trại': chu_(cat_(s.title, 80)), 'Ảnh banner': cat_(s.banner, 500), 'Tỷ lệ vote (%)': Math.min(100, Math.max(0.1, Number(s.percent) || TY_LE)), 'Thể lệ': chu_(cat_(s.guide, 3000)) };
  return coKhoa_(() => {
    const sh = tab_(TAB.cfg), ten = bang_(TAB.cfg, 1).map(r => String(r[0]).trim());
    Object.keys(moi).forEach(k => {
      let i = ten.indexOf(k);
      if (i < 0) { i = ten.length; ten.push(k); sh.getRange(i + 2, 1).setValue(k); }
      sh.getRange(i + 2, 2).setValue(moi[k]);
    });
  });
}

/** Đóng cổng: không ai vote hay đổi vote được nữa. Chờ các phiếu đang ghi dở xong rồi mới đóng. */
function dongMoCong_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  return coKhoa_(() => {
    const ten = bang_(TAB.cfg, 1).map(r => String(r[0]).trim());
    let i = ten.indexOf('Mở vote');
    if (i < 0) { i = ten.length; tab_(TAB.cfg).getRange(i + 2, 1).setValue('Mở vote'); }
    tab_(TAB.cfg).getRange(i + 2, 2).setValue(q.open === true);
    quen_('cfg2');
    SpreadsheetApp.flush();
    capNhatKetQua();
  });
}

/* ---------- Danh sách nhân viên ---------- */

/** Tab Nhân viên; chưa có thì tự tạo, không cần chạy lại caiDat. */
function tabNV_() {
  try { return tab_(TAB.nv); } catch (e) { /* bản cài cũ chưa có tab này */ }
  taoTab_(SS_, TAB.nv, COT_NV, []);
  tab_(TAB.phieu).getRange(1, 1, 1, COT_PHIEU.length).setValues([COT_PHIEU]); // cột "Gmail" cũ đổi tên thành "Mã NV"
  tab_(TAB.phieu).getRange(2, 2, tab_(TAB.phieu).getMaxRows() - 1, 1).setNumberFormat(GIO_DAY_DU);
  return tab_(TAB.nv);
}
/** Viết hoa, bỏ khoảng trắng để gõ "dmx 01" hay "DMX01" đều như nhau. */
function chuanMa_(m) { return String(m === undefined || m === null ? '' : m).normalize('NFKC').replace(/[\s|\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u2064\uFEFF]+/g, '').toUpperCase().slice(0, 40); }
/** Một người chỉ có một danh tính để vote: 00123 và 123 là cùng một mã, vì Excel hay làm rơi số 0 ở đầu. */
function goc_(ma) { return /^\d+$/.test(ma) ? ma.replace(/^0+(?=\d)/, '') : ma; }
/** [[mã, họ tên], …] theo đúng thứ tự trong Sheet. Nhớ tạm 5 phút để nhiều người đăng nhập cùng lúc vẫn nhanh. */
function nhanVien_() { return nhoTam_('nv2', 300, docNhanVien_); }
function docNhanVien_() {
  const sh = tabNV_(), n = sh.getLastRow() - 1, co = {};
  return (n > 0 ? sh.getRange(2, 1, n, 2).getValues() : []).map(r => [chuanMa_(r[0]), String(r[1]).trim()])
    .filter(r => r[0] && !co[goc_(r[0])] && (co[goc_(r[0])] = true));
}
function timNV_(ma, ds) {
  const m = goc_(chuanMa_(ma));
  return m ? ds.filter(r => goc_(r[0]) === m)[0] || null : null;
}
function ghiNV_(ds) {
  const sh = tabNV_(), cu = sh.getLastRow() - 1, thieu = ds.length + 1 - sh.getMaxRows();
  if (thieu > 0) sh.insertRowsAfter(sh.getMaxRows(), thieu + 100);
  if (cu > 0) sh.getRange(2, 1, cu, 2).clearContent();
  if (ds.length) sh.getRange(2, 1, ds.length, 2).setValues(ds.map(r => [chu_(r[0]), chu_(r[1])]));
  quen_('nv2');
}
function dsNhanVien_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  quen_('nv2'); // sửa tay trong Sheet cũng thấy ngay
  return { ok: true, list: nhanVien_() };
}
/** Nhận danh sách từ file hoặc nhập tay. mode 'thay': bỏ danh sách cũ; còn lại: thêm người mới, mã đã có thì cập nhật họ tên. */
function luuNhanVien_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const vao = (q.rows || []).map(r => [chuanMa_(r[0]), cat_(r[1], 120)]).filter(r => r[0]);
  if (!vao.length || vao.length > 20000) return { ok: false, error: 'staff' };
  return coKhoa_(() => {
    quen_('nv2');
    const ds = q.mode === 'thay' ? [] : nhanVien_(), vt = {};
    ds.forEach((r, i) => vt[goc_(r[0])] = i);
    let them = 0, sua = 0;
    vao.forEach(r => {
      const g = goc_(r[0]), i = vt[g];
      if (i === undefined) { vt[g] = ds.length; ds.push(r); them++; }
      else if (r[1] && ds[i][1] !== r[1]) { ds[i][1] = r[1]; sua++; }
    });
    ghiNV_(ds);
    return q.mode === 'thay' ? 'Danh sách mới có ' + ds.length + ' người' : them ? 'Đã thêm ' + them + ' người' + (sua ? ', cập nhật ' + sua : '') : sua ? 'Đã cập nhật ' + sua + ' người' : 'Mã này đã có trong danh sách';
  });
}
function xoaNhanVien_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const bo = {}; (q.codes || []).forEach(m => bo[goc_(chuanMa_(m))] = true);
  return coKhoa_(() => {
    quen_('nv2');
    const cu = nhanVien_(), con = cu.filter(r => !bo[goc_(r[0])]);
    ghiNV_(con);
    return 'Đã xóa ' + (cu.length - con.length) + ' người';
  });
}

/** Sửa mã và họ tên của một người. Vote đã gửi chuyển theo sang mã mới, nên đổi mã không làm mất vote và cũng không có thêm lượt. */
function suaNhanVien_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const cu = goc_(chuanMa_(q.code)), ma = chuanMa_(q.ma), moi = goc_(ma), ten = cat_(q.name, 120);
  if (!ma || !ten) return { ok: false, error: 'nvthieu' };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'busy' };
  try {
    quen_('nv2');
    const ds = nhanVien_(), i = ds.findIndex(r => goc_(r[0]) === cu);
    if (i < 0) return { ok: false, error: 'nvmat' };
    if (ds.some((r, k) => k !== i && goc_(r[0]) === moi)) return { ok: false, error: 'nvtrung' };
    const sh = tab_(TAB.phieu), phieu = bang_(TAB.phieu, COT_PHIEU.length).map((r, k) => ({ d: k + 2, bao: String(r[0]).split('|')[0], s: String(r[0]).split('|')[1] }));
    const cua = phieu.filter(p => p.s === 'NV:' + cu);
    if (moi !== cu && cua.length && phieu.some(p => p.s === 'NV:' + moi)) return { ok: false, error: 'nvphieu' };
    ds[i] = [ma, ten]; ghiNV_(ds);
    cua.forEach(p => {
      sh.getRange(p.d, 1).setValue(p.bao + '|NV:' + moi);
      sh.getRange(p.d, 5, 1, 2).setValues([[chu_(ma), chu_(ten)]]);
    });
    SpreadsheetApp.flush();
    quenVote_();
  } finally { lock.releaseLock(); }
  return Object.assign(duLieuQT_(), { note: 'Đã sửa ' + ten });
}
/** Đổi mã quản trị ngay trên web. Quên mã thì xem hoặc sửa ở tab Cấu hình của Sheet. */
function doiMaQT_(q) {
  const sai = saiMa_(q, cauHinh_()); if (sai) return sai;
  const moi = String(q.moi || '').trim();
  if (moi.length < 6 || moi.length > 60) return { ok: false, error: 'pinngan' };
  return coKhoa_(() => {
    const ten = bang_(TAB.cfg, 1).map(r => String(r[0]).trim());
    let i = ten.indexOf('Mã quản trị');
    if (i < 0) { i = ten.length; tab_(TAB.cfg).getRange(i + 2, 1).setValue('Mã quản trị'); }
    tab_(TAB.cfg).getRange(i + 2, 2).setValue("'" + moi); // luôn lưu dạng chữ
    return 'Đã đổi mã quản trị';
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

function cauHinh_() { return nhoTam_('cfg2', 20, docCauHinh_); }
function docCauHinh_() {
  const m = {};
  bang_(TAB.cfg).forEach(r => m[String(r[0]).trim()] = r[1]);
  const hien = v => v === true || v === '' || String(v).toUpperCase() === 'TRUE';
  const cfg = {
    title: String(m['Tên hội trại'] || 'Hội Trại Xuân'),
    guide: String(m['Thể lệ'] || ''),
    banner: String(m['Ảnh banner'] || '').trim(),
    open: m['Mở vote'] === true || String(m['Mở vote']).toUpperCase() === 'TRUE',
    percent: soVN_(m['Tỷ lệ vote (%)']) > 0 ? soVN_(m['Tỷ lệ vote (%)']) : TY_LE,
    pin: String(m['Mã quản trị'] || '').trim(),
    allPapers: bang_(TAB.bao, COT_BAO.length).filter(r => r[0] !== '').map(r => ({
      id: String(r[0]).trim(), name: String(r[1]), unit: String(r[2]), show: hien(r[3]), topic: String(r[4]), content: String(r[5]),
      photos: String(r[6]).split(/\s+/).filter(String) })),
    allCriteria: bang_(TAB.hm, COT_HM.length).filter(r => r[0] !== '').map(r => ({
      id: String(r[0]).trim(), name: String(r[1]), desc: String(r[2]), show: hien(r[3]) })),
  };
  cfg.papers = cfg.allPapers.filter(p => p.show);
  cfg.criteria = cfg.allCriteria.filter(c => c.show);
  cfg.quota = Math.max(1, Math.round(cfg.papers.length * cfg.percent / 100));
  return cfg;
}

/** Đọc số viết kiểu 6,5 hoặc 6.5; ô trống trả về NaN. */
function soVN_(v) { return v === '' || v === undefined || v === null ? NaN : Number(String(v).replace(',', '.')); }

function congKhai_(c) {
  return { title: c.title, guide: c.guide, banner: c.banner, open: c.open, quota: c.quota, papers: c.papers, criteria: c.criteria };
}

/* ---------- Lượt vote & kết quả ---------- */

/* Nhớ tạm, để hàng trăm người vào cùng lúc không phải mở Sheet.
 * Google chỉ cho 30 lượt chạy cùng lúc. Mở trang và đăng nhập chỉ đọc bộ nhớ tạm nên rất ngắn; chỉ lúc ghi vote mới đụng tới Sheet. */

/** Đọc qua bộ nhớ tạm. Quá `giay` thì chỉ một lượt đi đọc lại, các lượt khác dùng bản đang có; chưa có bản nào thì chờ người đầu tiên đọc xong. */
function nhoTam_(khoa, giay, doc) {
  const c = CacheService.getScriptCache(), lay = () => JSON.parse(c.get(khoa) || 'null');
  let o = lay();
  if (o && Date.now() - o.t < giay * 1000) return o.d;
  if (c.get(khoa + '!')) {
    for (let i = 0; !o && i < 12; i++) { Utilities.sleep(250); o = lay(); }
    if (o) return o.d;
  }
  c.put(khoa + '!', '1', 15);
  let d;
  try { d = doc(); } catch (err) { if (!o) throw err; console.error(err); return o.d; } // Sheet đang bận thì dùng tạm bản cũ
  try { c.put(khoa, JSON.stringify({ t: Date.now(), d: d }), 21600); } catch (err) { c.remove(khoa + '!'); } // quá dài để nhớ tạm thì đọc thẳng từ Sheet
  return d;
}
function quen_(khoa) { CacheService.getScriptCache().removeAll([khoa, khoa + '!']); }

/** Đuôi khóa của các vote đang nhớ tạm: sang ngày thử mới, tới giờ chính thức hoặc quản trị sửa dữ liệu thì các bản nhớ cũ tự hết dùng. */
function kyVote_() { return ngayThu_() + '|' + (CacheService.getScriptCache().get('ky') || '0'); }
function quenVote_() { CacheService.getScriptCache().put('ky', Utilities.getUuid(), 21600); }
/** {người: 'BT01,BT05'} của tất cả mọi người. */
function docVote_() {
  const o = {};
  bang_(TAB.phieu, 7).forEach(r => {
    const k = String(r[0]).split('|');
    if (k[1] && r[6] !== DA_DOI) o[k[1]] = (o[k[1]] ? o[k[1]] + ',' : '') + k[0];
  });
  return o;
}
/** Các tờ đang được người này vote. Chỉ để hiển thị; lúc ghi vote luôn đếm lại từ Sheet. */
function daVote_(sub) {
  const ky = kyVote_(), rieng = CacheService.getScriptCache().get('v|' + ky + '|' + sub); // người vừa gửi vote thì có bản riêng mới nhất
  const kq = {}, ds = rieng === null || rieng === undefined ? nhoTam_('pv|' + ky, 60, docVote_)[sub] || '' : rieng.slice(1);
  ds.split(',').filter(String).forEach(id => kq[id] = 1);
  return { voted: kq };
}

/** Xếp hạng theo tổng số vote; bằng vote thì đồng hạng. */
function tongHop_(cfg) {
  const dem = {}, nguoi = {}, co = {};
  let tong = 0;
  bang_(TAB.phieu, 7).forEach(r => {
    if (!r[0] || r[6] === DA_DOI || co[r[0]]) return; // mỗi mã nhân viên chỉ tính một vote cho một tờ
    co[r[0]] = true;
    const id = String(r[2]).trim();
    tong++; dem[id] = (dem[id] || 0) + 1; nguoi[String(r[0]).split('|')[1]] = 1;
  });
  const rows = cfg.papers.map(p => ({ id: p.id, name: p.name, unit: p.unit, votes: dem[p.id] || 0 })).sort((a, b) => b.votes - a.votes);
  rows.forEach((r, i) => r.rank = !r.votes ? null : i && rows[i - 1].votes === r.votes ? rows[i - 1].rank : i + 1);
  return { rows: rows, votes: tong, voters: Object.keys(nguoi).length };
}

function capNhatKetQua() {
  const kq = tongHop_(cauHinh_());
  const dau = ['Hạng', 'Mã', 'Tên tờ báo', 'Đơn vị thực hiện', 'Số vote'];
  const dong = kq.rows.map(r => [r.rank || '', r.id, chu_(r.name), chu_(r.unit), r.votes]);
  const sh = tab_(TAB.kq);
  sh.clearContents();
  sh.getRange(1, 1, 1, dau.length).setValues([dau]).setFontWeight('bold').setBackground('#B5121B').setFontColor('#FFFFFF');
  if (dong.length) sh.getRange(2, 1, dong.length, dau.length).setValues(dong);
}

/* ---------- Phiên đăng nhập ---------- */

function ky_(s) {
  const cache = CacheService.getScriptCache();
  let secret = cache.get('sk');
  if (!secret) {
    secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret) throw new Error('Chưa chạy caiDat');
    cache.put('sk', secret, 21600);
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
  if (u.k !== 'nv' || !(u.x > Date.now())) return null; // phiên đăng nhập bằng Gmail của bản cũ không còn dùng
  const nv = timNV_(u.e, nhanVien_()); // đã bị xóa khỏi danh sách thì không vote được nữa
  if (!nv) return null;
  u.s = 'NV:' + goc_(nv[0]); u.e = nv[0]; u.n = nv[1] || nv[0]; // vote luôn gắn với mã, không gắn với máy hay lần đăng nhập
  return u;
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
function chu_(s) { s = String(s); return /^[=+\-@']/.test(s) || /^[\d\s.,:\/%-]+$/.test(s) || /^([\d.]+e[+-]?\d+|true|false)$/i.test(s) ? "'" + s : s; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
