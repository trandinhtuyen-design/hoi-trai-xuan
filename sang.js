// Giữ độ sáng khi trình duyệt tự làm tối trang (Samsung Internet ở chế độ tối, trình duyệt trong Zalo, Opera...).
// Trình duyệt đó đổi mọi màu nền CSS thành gần đen và giảm sáng mọi ảnh; web không tắt được, nhưng lớp canvas thì được để nguyên. Vì vậy:
//  1. Nền, khung kính, nút, ô nhập, thanh, viền, bóng: đọc kiểu dáng gốc của từng phần tử rồi vẽ lại y như vậy bằng canvas nằm dưới chữ.
//  2. Ảnh: đọc thử một ảnh mẫu xem bị giảm sáng bao nhiêu, rồi tăng sáng bù đúng mức đó (biến --bu; cảnh động dùng SANG.gl).
// Chỉ chạy trên các trình duyệt hay tự làm tối, hoặc khi mở trang với ?sang. Chrome và Safari giữ cách hiển thị thường.
window.SANG = {bu: 1, gl: 1};
SANG.xong = (async () => {
  const goc = document.documentElement, PB = new URL(document.currentScript.src).search;
  const MAU = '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', MAU_TB = 157.46; // ảnh mẫu và độ sáng trung bình đúng của nó
  const tb = p => { let s = 0; for (let i = 0; i < p.length; i += 4) s += p[i] + p[i + 1] + p[i + 2]; return s / (p.length / 4 * 3) };
  const tai = u => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u });

  /* ---------- Đo xem ảnh có bị giảm sáng không ---------- */
  async function do_() {
    const i = await tai('data:image/webp;base64,' + MAU), w = i.naturalWidth, h = i.naturalHeight; let a = 1, b = 1;
    try { const c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently: true}); c.width = w; c.height = h; g.drawImage(i, 0, 0); a = tb(g.getImageData(0, 0, w, h).data) / MAU_TB } catch {}
    try {
      const c = document.createElement('canvas'), gl = c.getContext('webgl'), p = new Uint8Array(w * h * 4); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer()); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p); const k = tb(p) / MAU_TB; if (k > .3) b = k; gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {}
    const tron = k => k < .94 && k > .4 ? Math.min(1.7, 1 / k) : 1; // lệch vài phần trăm là do cách giải mã ảnh
    SANG.d2 = tron(a); SANG.gl = tron(b); const m = Math.max(SANG.d2, SANG.gl), doi = m !== SANG.bu; SANG.bu = m;
    goc.style.setProperty('--bu', m.toFixed(3)); goc.classList.toggle('bu', m > 1); return doi;
  }

  const css = document.createElement('style'); css.textContent = `@media screen{
html.bu :is(img,.i svg,.btn svg,.davote svg){filter:brightness(var(--bu))}html.bu .luot>img{filter:brightness(var(--bu)) drop-shadow(0 3px 3px #5a060c55)}html.bu .dau{filter:brightness(var(--bu)) drop-shadow(0 12px 12px #5a060c59)}
html.bu .canh::before{filter:blur(16px) brightness(var(--bu))}html.bu .canh .logo{filter:brightness(var(--bu)) drop-shadow(0 2px 4px #02235499)}
html.sg body::before{display:none}
.nensg{position:fixed;left:0;top:0;width:100%;height:100lvh;object-fit:cover;z-index:-1;pointer-events:none}
.lopsg{position:absolute;pointer-events:none;z-index:-1;max-width:none}.lopsg.tren{z-index:1}.giusg{position:sticky;top:0;left:0;height:0;width:0;z-index:-1;pointer-events:none;display:block}
html.sg :is([data-ksg],[data-sg]){transition-property:transform,opacity!important}
html.sg [data-ksg]{isolation:isolate}html.sg [data-ksg=r]{position:relative}html.sg .luoi li{overflow:visible}html.sg dialog:not(#xem){border-width:0;padding:27px}html.sg dialog.bao:not(#xem){padding-bottom:9px}
html.sg:not(.docsg) :is([data-ksg],[data-sg]),html.sg:not(.docsg) [data-sgt]::before{background:none!important;border-image:none!important;box-shadow:none!important}
html.sg:not(.docsg) :is([data-ksg],[data-sg])::after{background:none!important;box-shadow:none!important}
html.sg:not(.docsg) [data-sgc]{color:transparent!important;text-shadow:none!important}html.sg:not(.docsg) [data-sgc] svg,html.sg:not(.docsg) svg[data-sgq]{opacity:0}
}`; document.head.append(css);

  await do_().catch(() => 0);
  const UA = navigator.userAgent, hay = /Android/.test(UA) && /SamsungBrowser|OPR|OPT\/|EdgA|MiuiBrowser|UCBrowser|UBrowser|HeyTap|VivoBrowser|HuaweiBrowser|coc_coc|YaBrowser|DuckDuckGo|Brave|Zalo|FBA[NV]|Instagram|; wv\)/i.test(UA);
  if (!(hay || SANG.bu > 1 || /[?&]sang/.test(location.search)) || !window.OffscreenCanvas || !window.ImageBitmapRenderingContext) return;

  /* ---------- Chất liệu ---------- */
  const anh = {}; // tên tệp → ảnh đã giải mã, không đi qua thẻ <img> nên không bị giảm sáng
  const nap = async n => { const r = await fetch(n + PB); if (!r.ok) throw Error(n); anh[n] = await createImageBitmap(await r.blob()) };
  const doc_ = matchMedia('(max-aspect-ratio:1/1)').matches;
  try { await Promise.all(['kinh-vien.webp', 'kinh-nut.webp', 'kinh-giot.webp', 'hoa-mai.webp', doc_ ? 'nen-kinh-dt.webp' : 'nen-kinh.webp'].map(nap)) } catch { return }

  if (!document.body || document.readyState === 'loading') await new Promise(ok => document.addEventListener('DOMContentLoaded', ok, {once: true}));
  const o = new OffscreenCanvas(1, 1), g = o.getContext('2d');
  const chep = cv => { const b = o.transferToImageBitmap(); if (cv.width !== b.width) cv.width = b.width; if (cv.height !== b.height) cv.height = b.height; (cv.sg ||= cv.getContext('bitmaprenderer')).transferFromImageBitmap(b) };
  const lop = c => { const v = document.createElement('canvas'); v.className = c; v.setAttribute('aria-hidden', 'true'); return v };

  /* ---------- Đọc kiểu dáng CSS ---------- */
  const tach = s => { const r = []; let d = 0, a = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '(') d++; else if (c === ')') d--; else if (c === ',' && !d) { r.push(s.slice(a, i).trim()); a = i + 1 } } r.push(s.slice(a).trim()); return r };
  const RONG = /rgba\([^)]*,\s*0\)|^transparent$/, so = (v, m) => v.endsWith('%') ? parseFloat(v) / 100 * m : parseFloat(v) || 0;
  const vitri = (v, m) => { const k = {left: 0, top: 0, center: .5, right: 1, bottom: 1}[v]; return k !== undefined ? k * m : so(v, m) };
  function diem(ds, dai) { // các mốc màu của dải màu
    const m = []; for (const s of ds) { const [, mau, vt] = s.match(/^((?:rgba?|hsla?|color)\([^)]*\)|#\w+|\w+)\s*(.*)$/); const v = vt.trim() ? vt.trim().split(/\s+/) : [null]; for (const x of v) m.push([x === null ? null : so(x, dai) / (x.endsWith('%') ? dai : dai), mau]) }
    if (m[0][0] === null) m[0][0] = 0; if (m[m.length - 1][0] === null) m[m.length - 1][0] = 1;
    for (let i = 1; i < m.length; i++) if (m[i][0] === null) { let j = i; while (m[j][0] === null) j++; const a = m[i - 1][0], b = m[j][0]; for (let k = i; k < j; k++) m[k][0] = a + (b - a) * (k - i + 1) / (j - i + 1) }
    for (let i = 1; i < m.length; i++) m[i][0] = Math.max(m[i][0], m[i - 1][0]); return m.map(([k, c]) => [Math.min(1, Math.max(0, k)), c]);
  }
  function daiMau(s, x, y, w, h) { // linear-gradient, radial-gradient → màu tô của canvas
    const [, loai, trong] = s.match(/^(linear|radial)-gradient\((.*)\)$/s) || []; if (!loai) return null; const p = tach(trong); let m;
    if (loai === 'linear') {
      let goc_ = 180; if (/deg$/.test(p[0])) goc_ = parseFloat(p.shift()); else if (/^to /.test(p[0])) goc_ = {'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270}[p.shift()] ?? 180;
      const a = goc_ * Math.PI / 180, S = Math.sin(a), C = -Math.cos(a), l = Math.abs(w * S) + Math.abs(h * C), X = x + w / 2, Y = y + h / 2; m = g.createLinearGradient(X - S * l / 2, Y - C * l / 2, X + S * l / 2, Y + C * l / 2); for (const [k, c] of diem(p, l)) m.addColorStop(k, c); return {m};
    }
    let cx = w / 2, cy = h / 2, rx, ry; const d = /^(rgb|#|hsl)/.test(p[0]) ? '' : p.shift(), [kich, tam] = d.split(/\s*at\s*/); if (tam) { const t = tam.split(' '); cx = vitri(t[0], w); cy = vitri(t[1] || 'center', h) }
    const kt = (kich || '').replace(/circle|ellipse|farthest-corner/g, '').trim().split(/\s+/).filter(Boolean); const fx = Math.max(cx, w - cx), fy = Math.max(cy, h - cy);
    if (kt.length) { rx = so(kt[0], w); ry = kt[1] ? so(kt[1], h) : rx } else if (/circle/.test(kich || '')) rx = ry = Math.hypot(fx, fy); else { rx = fx * Math.SQRT2; ry = fy * Math.SQRT2 }
    m = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [k, c] of diem(p, rx)) m.addColorStop(k, c); return {m, X: x + cx, Y: y + cy, rx: rx || 1, ry: ry || 1};
  }
  const bongDo = s => s === 'none' || !s ? [] : tach(s).map(t => { const mau = t.match(/(?:rgba?|color)\([^)]*\)|#\w+/)?.[0] || '#000', n = t.replace(mau, '').match(/-?[\d.]+px/g).map(parseFloat); return {mau, trong: /inset/.test(t), x: n[0], y: n[1], nhoe: n[2] || 0, lan: n[3] || 0} }).filter(b => !RONG.test(b.mau));
  const kieu = (e, gia) => { // những gì cần để vẽ một phần tử
    const s = getComputedStyle(e, gia); if (gia && (s.content === 'none' || s.content === 'normal' || s.display === 'none')) return null; if (s.display === 'none') return null;
    const k = {nen: s.backgroundImage === 'none' ? [] : tach(s.backgroundImage), mau: RONG.test(s.backgroundColor) ? null : s.backgroundColor, bong: bongDo(s.boxShadow), r: parseFloat(s.borderTopLeftRadius) || 0, rp: /%/.test(s.borderTopLeftRadius), rd: parseFloat(s.borderBottomLeftRadius) || 0};
    if (k.nen.length) { k.co = tach(s.backgroundSize); k.vt = tach(s.backgroundPosition) }
    const vien = s.borderImageSource.match(/([\w-]+\.webp)/)?.[1]; if (vien) k.vien = {n: vien, cat: s.borderImageSlice.split(' ').map(x => parseFloat(x) / 100), day: s.borderImageWidth.split(' ')};
    const b = parseFloat(s.borderTopWidth); if (!vien && b && s.borderTopStyle !== 'none' && !RONG.test(s.borderTopColor)) k.vach = {b, mau: s.borderTopColor, dut: s.borderTopStyle === 'dashed', ca: parseFloat(s.borderLeftWidth) > 0};
    if (!k.nen.length && !k.mau && !k.bong.length && !k.vien && !k.vach) return null;
    if (gia) { if (s.position !== 'absolute') return null; k.o = [parseFloat(s.left) || 0, parseFloat(s.top) || 0, parseFloat(s.width) || 0, parseFloat(s.height) || 0] }
    return k;
  };
  const sang = m => { const [r, gg, b] = (m.match(/[\d.]+/g) || [255, 255, 255]).map(Number); return (.299 * r + .587 * gg + .114 * b) / 255 };

  /* ---------- Vẽ ---------- */
  const hop = (c, x, y, w, h, r, rd = r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); rd = Math.max(0, Math.min(rd, w / 2, h / 2)); c.roundRect(x, y, w, h, [r, r, rd, rd]) };
  const duong = (x, y, w, h, r, rd) => { const p = new Path2D(); hop(p, x, y, w, h, r, rd); return p };
  function chin(a, v, x, y, w, h, t) { // viền ảnh chia 9 phần, góc giữ nguyên, cạnh kéo giãn
    const W = a.width, H = a.height, [ct, cn = ct] = v.cat, dt = v.day[0], dn = v.day[1] || dt; let sy = H * ct, sx = W * cn, by = so(dt, h), bx = so(dn, w); const k = Math.min(1, w / (2 * bx), h / (2 * by)); bx *= k; by *= k;
    const X = [0, sx, W - sx, W], Y = [0, sy, H - sy, H], tr = q => Math.round(q * t) / t, U = [x, x + bx, x + w - bx, x + w].map(tr), V = [y, y + by, y + h - by, y + h].map(tr);
    const giua = (a0, a1, dai, ti) => { const c = Math.min(a1 - a0, Math.max(1, dai / ti)); return [a0 + (a1 - a0 - c) / 2, c] }; // cạnh ngắn thì chỉ lấy đúng đoạn giữa, không ép cả cạnh lại thành vệt mờ
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const uw = U[i + 1] - U[i], vh = V[j + 1] - V[j]; if (i === 1 && j === 1 || uw < .05 || vh < .05 || X[i + 1] - X[i] < .5 || Y[j + 1] - Y[j] < .5) continue;
      const [ax, aw] = i === 1 ? giua(X[1], X[2], uw, by / sy) : [X[i], X[i + 1] - X[i]], [ay, ah] = j === 1 ? giua(Y[1], Y[2], vh, bx / sx) : [Y[j], Y[j + 1] - Y[j]]; g.drawImage(a, ax, ay, aw, ah, U[i], V[j], uw, vh) }
  }
  function to(k, x, y, w, h, t) {
    if (w < .5 || h < .5) return; const r = k.rp ? k.r / 100 * Math.min(w, h) : k.r, rd = k.rp ? r : k.rd, p = duong(x, y, w, h, r, rd);
    for (const b of k.bong.toReversed()) if (!b.trong) { // bóng ngoài chỉ nằm ngoài khung, vì mặt kính trong suốt
      g.save(); const ngoai = new Path2D(); ngoai.rect(x - 200, y - 200, w + 400, h + 400); ngoai.addPath(p); g.clip(ngoai, 'evenodd');
      const q = duong(x - b.lan, y - b.lan, w + 2 * b.lan, h + 2 * b.lan, r + b.lan, rd + b.lan); if (b.nhoe) { g.shadowColor = b.mau; g.shadowBlur = b.nhoe * t; g.shadowOffsetX = (b.x + 5000) * t; g.shadowOffsetY = b.y * t; g.translate(-5000, 0); g.fillStyle = '#000' } else { g.translate(b.x, b.y); g.fillStyle = b.mau } g.fill(q); g.restore() }
    g.save(); g.clip(p);
    if (k.mau) { g.fillStyle = k.mau; g.fillRect(x, y, w, h) }
    for (let i = k.nen.length - 1; i >= 0; i--) { const s = k.nen[i], ten = s.match(/([\w-]+\.webp)/)?.[1];
      if (ten) { const a = anh[ten]; if (!a) continue; const c = k.co[i % k.co.length].split(' '), v = k.vt[i % k.vt.length].split(' '); let aw, ah; if (c[0] === 'cover' || c[0] === 'contain') { const z = Math[c[0] === 'cover' ? 'max' : 'min'](w / a.width, h / a.height); aw = a.width * z; ah = a.height * z } else if (c[0] === 'auto') { aw = a.width; ah = a.height } else { aw = so(c[0], w); ah = c[1] && c[1] !== 'auto' ? so(c[1], h) : aw * a.height / a.width }
        g.drawImage(a, x + vitri(v[0], w - aw), y + vitri(v[1] || '50%', h - ah), aw, ah); continue }
      const d = daiMau(s, x, y, w, h); if (!d) continue; g.fillStyle = d.m; if (d.rx) { g.save(); g.translate(d.X, d.Y); g.scale(d.rx, d.ry); g.fillRect((x - d.X) / d.rx, (y - d.Y) / d.ry, w / d.rx, h / d.ry); g.restore() } else g.fillRect(x, y, w, h) }
    for (const b of k.bong.toReversed()) if (b.trong) { const f = new Path2D(); f.rect(x - 300, y - 300, w + 600, h + 600); f.addPath(duong(x + b.lan, y + b.lan, w - 2 * b.lan, h - 2 * b.lan, r - b.lan, rd - b.lan)); g.save(); if (b.nhoe) { g.shadowColor = b.mau; g.shadowBlur = b.nhoe * t; g.shadowOffsetX = (b.x + 5000) * t; g.shadowOffsetY = b.y * t; g.translate(-5000, 0); g.fillStyle = '#000' } else { g.translate(b.x, b.y); g.fillStyle = b.mau } g.fill(f, 'evenodd'); g.restore() }
    g.restore();
    if (k.vach) { g.strokeStyle = k.vach.mau; g.lineWidth = k.vach.b; if (k.vach.dut) g.setLineDash([6, 5]); g.beginPath(); if (k.vach.ca) hop(g, x + k.vach.b / 2, y + k.vach.b / 2, w - k.vach.b, h - k.vach.b, r - k.vach.b / 2, rd - k.vach.b / 2); else { g.moveTo(x, y + k.vach.b / 2); g.lineTo(x + w, y + k.vach.b / 2) } g.stroke(); g.setLineDash([]) }
    if (k.vien && anh[k.vien.n]) chin(anh[k.vien.n], k.vien, x, y, w, h, t);
  }

  /* ---------- Từng khung ---------- */
  // Khung: mỗi khung một canvas. Khung lớn .to chứa các khung nhỏ, nên những thứ nằm trong khung nhỏ do khung nhỏ vẽ
  const KHUNG = '.to,.luot,.luoi li,#gbar,#nhac,dialog:not(#xem),footer .link,.cong,.hmuc,.nvthem>*,.the,.loi,.btn,.i,.chan,.kho>div,.anh button';
  const LE = 34, khung = new Map(); // chừa lề cho bóng đổ
  const cha = e => { const l = []; for (let p = e; p; p = p.parentElement) if (p.matches?.(KHUNG)) l.push(p); return l }; // từ trong ra ngoài
  const chu = e => { // khung nào vẽ phần tử này: khung nhỏ gọn ngoài cùng, không tính khung lớn
    const l = cha(e).filter(p => !p.matches('.to,dialog,.nvthem>*,.the,.hmuc')); return l[l.length - 1] || cha(e)[0] || null };

  function docKhung(K) { // đọc kiểu dáng gốc của khung và mọi thứ bên trong nó
    const R = K.getBoundingClientRect(), ds = [], w = K.offsetWidth, h = K.offsetHeight; if (!w || !h) return null; const zx = R.width / w || 1, zy = R.height / h || 1;
    const cho = e => { if (e === K) return [0, 0, w, h]; const r = e.getBoundingClientRect(); return [(r.left - R.left) / zx, (r.top - R.top) / zy, r.width / zx, r.height / zy] };
    const di = (e, mo) => {
      if (e.classList?.contains('lopsg') || e.classList?.contains('giusg') || e.tagName === 'IMG') return; if (e !== K && chu(e) !== K) return;
      if (e.tagName === 'svg') { // mã QR: nền trắng, ô vuông đen
        if (e.matches('.the svg')) { const [x, y, a, b] = cho(e), v = e.viewBox.baseVal, k = kieu(e); if (k) ds.push({k, x, y, w: a, h: b, mo}); for (const d of e.querySelectorAll('path')) ds.push({o: d.getAttribute('d'), x, y, z: a / v.width, vx: v.x, vy: v.y, mau: d.getAttribute('fill') || '#000', mo}); e.dataset.sgq = '' } return }
      const s = getComputedStyle(e); if (e !== K) mo *= Number(s.opacity); const [x, y, a, b] = cho(e), k = kieu(e);
      if (k) { ds.push({k, x, y, w: a, h: b, mo}); if (e !== K) e.dataset.sg = '' } const tr = kieu(e, '::before'); if (tr) { e.dataset.sgt = ''; ds.push({k: tr, x: x + tr.o[0], y: y + tr.o[1], w: tr.o[2], h: tr.o[3], mo}) }
      if (e.matches('.btn,.the .c')) { // chữ sẫm trên nền sáng: trình duyệt sẽ đổi thành chữ nhạt, nên vẽ luôn vào canvas
        const nen = sang(s.color) < .5; if (nen) { e.dataset.sgc = ''; for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) { const q = document.createRange(); q.selectNodeContents(n); const c = q.getBoundingClientRect(); ds.push({chu: n.data.trim(), f: `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`, mau: s.color, x: (c.left - R.left) / zx, y: (c.top - R.top) / zy, w: c.width / zx, h: c.height / zy, mo, ls: s.letterSpacing}) }
          for (const v of e.querySelectorAll(':scope>svg')) { const [vx, vy, vw] = cho(v), c = getComputedStyle(v); for (const d of v.querySelectorAll('path')) ds.push({net: d.getAttribute('d'), x: vx, y: vy, z: vw / 24, day: parseFloat(c.strokeWidth) || 2, mau: s.color, mo}) } } else delete e.dataset.sgc }
      for (const c of e.children) di(c, mo);
      if (e.matches('.t,.anh button')) return; const sa = kieu(e, '::after'); if (sa) { if (e === K || k || !('sg' in e.dataset)) e.dataset.sg = ''; ds.push({k: sa, x: x + sa.o[0], y: y + sa.o[1], w: sa.o[2], h: sa.o[3], mo}) }
    };
    di(K, 1);
    const tren = []; for (const t of [...K.querySelectorAll('.t'), ...(K.matches('.anh button') ? [K] : [])]) { const s = kieu(t, '::after'); if (s) tren.push({t, k: s, w: t.offsetWidth, h: t.offsetHeight}) }
    const co = getComputedStyle(K).position === 'fixed'; return {w, h, ds, tren, lx: Math.max(0, Math.min(LE, Math.floor(R.left), Math.floor(document.documentElement.clientWidth - R.right))), ly: co ? 12 : LE};
  }
  function veKhung(K, d) {
    const hopThoai = K.tagName === 'DIALOG', lx = hopThoai ? 0 : d.lx, ly = hopThoai ? 0 : d.ly, cao = d.h + ly * 2, rong = d.w + lx * 2, TAM = 1200, n = Math.ceil(cao / TAM), T = Math.min(devicePixelRatio || 1, n > 6 ? 1 : n > 1 ? 2 : K.matches('li,.btn') ? 2.5 : 3); // khung quá cao thì chia thành nhiều tấm, để không vượt cỡ canvas
    let cv = khung.get(K)?.cv; if (!cv) return; const neo = hopThoai ? cv.parentElement : cv; if (K.firstChild !== neo) K.prepend(neo);
    const khoa = JSON.stringify([d.w, d.h, lx, ly, T, d.ds], (k, v) => typeof v === 'number' ? Math.round(v * 5) / 5 : v), cu = khung.get(K); if (cu.khoa === khoa && neo.isConnected) return veTren(d, T); cu.khoa = khoa;
    const viet = (v, y0, y1, t) => { // vẽ đoạn từ y0 tới y1 của khung
      const kn = khoa + y0, sn = n === 1 && !hopThoai && kho.get(kn); if (sn) { o.width = sn.width; o.height = sn.height; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sn, 0, 0); return chep(v) }
      o.width = Math.max(1, Math.round(rong * t)); o.height = Math.max(1, Math.round((y1 - y0) * t)); g.setTransform(o.width / rong, 0, 0, o.height / (y1 - y0), 0, 0); g.translate(lx, ly - y0); g.imageSmoothingQuality = 'high';
      for (const p of d.ds) { g.globalAlpha = p.mo; if (p.k) to(p.k, p.x, p.y, p.w, p.h, t); else if (p.chu) { g.font = p.f; g.letterSpacing = p.ls === 'normal' ? '0px' : p.ls; g.fillStyle = p.mau; g.textBaseline = 'alphabetic'; const m = g.measureText(p.chu), A = m.fontBoundingBoxAscent, D = m.fontBoundingBoxDescent; g.fillText(p.chu, p.x, p.y + (p.h - A - D) / 2 + A); g.letterSpacing = '0px' } else if (p.o) { g.save(); g.translate(p.x, p.y); g.scale(p.z, p.z); g.translate(-p.vx, -p.vy); g.fillStyle = p.mau; g.fill(new Path2D(p.o)); g.restore() } else { g.save(); g.translate(p.x, p.y); g.scale(p.z, p.z); g.strokeStyle = p.mau; g.lineWidth = p.day; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(p.net)); g.restore() } }
      g.globalAlpha = 1; if (n === 1 && !hopThoai) { const c = new OffscreenCanvas(o.width, o.height); c.getContext('2d').drawImage(o, 0, 0); kho.set(kn, c); if (kho.size > 14) kho.delete(kho.keys().next().value) } chep(v) };
    const s = getComputedStyle(K), bt = parseFloat(s.borderTopWidth) || 0, bl = parseFloat(s.borderLeftWidth) || 0, dat = (v, y0, y1) => { v.style.left = -lx - bl + 'px'; v.style.top = y0 - ly - bt + 'px'; v.style.width = rong + 'px'; v.style.height = y1 - y0 + 'px' };
    const ph = khung.get(K).phu; while (ph.length > n - 1) ph.pop().remove(); while (ph.length < n - 1) { const v = lop('lopsg'); neo.after(v); ph.push(v) }
    for (let i = 0; i < n; i++) { const v = i ? ph[i - 1] : cv, y0 = i * TAM, y1 = Math.min(cao, y0 + TAM); if (hopThoai) { neo.style.cssText = `margin:-${s.paddingTop} 0 ${s.paddingTop} -${s.paddingLeft};top:-${s.paddingTop};left:-${s.paddingLeft}`; v.style.left = v.style.top = '0'; v.style.width = rong + 'px'; v.style.height = y1 - y0 + 'px'; if (i) { v.style.top = y0 + 'px'; neo.append(v) } } else dat(v, y0, y1); viet(v, y0, y1, T) }
    veTren(d, T);
  }
  const kho = new Map();
  function veTren(d, T) { // lớp bóng kính nằm trên ảnh
    for (const p of d.tren) { let v = p.t.querySelector(':scope>canvas.tren'); if (!v) { v = lop('lopsg tren'); p.t.append(v) } p.t.dataset.sg = ''; const kt = JSON.stringify([p.k, p.w, p.h, T]); if (v.khoa === kt) continue; v.khoa = kt; const sn = kho.get(kt); if (sn) { v.style.cssText = 'inset:0;width:100%;height:100%'; o.width = sn.width; o.height = sn.height; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sn, 0, 0); chep(v); continue } v.style.cssText = 'inset:0;width:100%;height:100%'; const t = Math.min(T, 2); o.width = Math.max(1, Math.round(p.w * t)); o.height = Math.max(1, Math.round(p.h * t)); g.setTransform(t, 0, 0, t, 0, 0); to(p.k, 0, 0, p.w, p.h, t); const c = new OffscreenCanvas(o.width, o.height); c.getContext('2d').drawImage(o, 0, 0); kho.set(kt, c); chep(v) }
  }
  const cho = new Set(); let hen = 0;
  const lam = () => { hen = 0; const H = innerHeight, tat = [...cho].filter(K => K.isConnected && khung.has(K) && khung.get(K).gan).map(K => { const r = K.getBoundingClientRect(); return [K, r.bottom < 0 ? -r.bottom : Math.max(0, r.top - H)] }).sort((a, b) => a[1] - b[1]); cho.clear(); if (!tat.length) return;
    const thay = tat.filter(x => !x[1]).length, ds = tat.slice(0, Math.max(thay, 4)).map(x => x[0]); for (const x of tat.slice(ds.length)) cho.add(x[0]); if (cho.size) hen = requestAnimationFrame(lam); // khung đang thấy vẽ ngay, khung ngoài màn hình vẽ dần
    goc.classList.add('docsg'); const v = ds.map(K => { try { return docKhung(K) } catch (e) { console.error(e); return null } }); goc.classList.remove('docsg'); // đọc hết một lượt rồi mới vẽ
    ds.forEach((K, i) => { if (v[i]) try { K.dataset.ksg = getComputedStyle(K).position === 'static' ? 'r' : K.dataset.ksg || ''; veKhung(K, v[i]) } catch (e) { console.error(e); boKhung(K); hong.add(K) } }) };
  const hong = new WeakSet(), ve = K => { if (K && khung.has(K)) { cho.add(K); hen ||= requestAnimationFrame(lam) } };
  const boKhung = K => { const k = khung.get(K); if (!k) return; k.cv.remove(); k.phu.forEach(v => v.remove()); delete K.dataset.ksg; khung.delete(K); ro.unobserve(K); io.unobserve(K) };
  const ro = new ResizeObserver(ds => { for (const d of ds) ve(d.target) });
  const io = new IntersectionObserver(ds => { for (const d of ds) { const k = khung.get(d.target); if (k && d.isIntersecting !== k.gan) { k.gan = d.isIntersecting; if (k.gan) ve(d.target) } } }, {rootMargin: '420px'});
  const quet = () => { for (const K of khung.keys()) if (!K.isConnected) boKhung(K);
    for (const e of document.querySelectorAll(KHUNG)) { if (hong.has(e) || e.closest('#xem') && !e.matches('.i') || e.matches('.t') || khung.has(e) || (chu(e) !== e && !e.matches('.to,dialog'))) continue;
      const cv = lop('lopsg'); if (e.tagName === 'DIALOG') { const i = document.createElement('i'); i.className = 'giusg'; i.append(cv); e.prepend(i) } khung.set(e, {cv, phu: [], gan: true}); ro.observe(e); io.observe(e); ve(e) } };

  const n = lop('nensg'), ten = doc_ ? 'nen-kinh-dt.webp' : 'nen-kinh.webp', a = anh[ten]; o.width = a.width; o.height = a.height; g.drawImage(a, 0, 0); { const m = g.createLinearGradient(0, 0, 0, o.height); for (const [k, c] of doc_ ? [[0, '#4a040a59'], [1, '#4a040a80']] : [[0, '#4a040a73'], [1, '#4a040a99']]) m.addColorStop(k, c); g.fillStyle = m; g.fillRect(0, 0, o.width, o.height) } chep(n);
  document.body.prepend(n); goc.classList.add('sg'); quet(); SANG.ve = () => { quet(); for (const K of khung.keys()) ve(K) };
  const cuaToi = x => x.nodeType === 1 && (x.classList.contains('lopsg') || x.classList.contains('giusg') || x.classList.contains('nensg'));
  new MutationObserver(ds => { let moi = false; const s = new Set(); for (const d of ds) { if (cuaToi(d.target)) continue; if (d.type === 'childList') { if ([...d.addedNodes, ...d.removedNodes].every(cuaToi) && d.removedNodes.length === 0) continue; moi = true } if (d.target.nodeType === 1) { const K = chu(d.target); if (K) s.add(K); const c = cha(d.target)[0]; if (c) s.add(c); if (d.type === 'childList' && !d.target.classList.contains('nv')) for (const c of cha(d.target)) s.add(c) } } if (moi) quet(); for (const K of s) ve(K) })
    .observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'disabled', 'class', 'hidden', 'open', 'style']});
  const phan = e => { if (e.target.closest) ve(chu(e.target)) }; document.addEventListener('focusin', phan); document.addEventListener('focusout', phan); document.addEventListener('change', phan, true);
  document.addEventListener('visibilitychange', async () => { if (!document.hidden && await do_().catch(() => 0)) dispatchEvent(new Event('sangdoi')) }); // người dùng vừa bật hoặc tắt chế độ tối
  document.fonts?.ready.then(() => { for (const K of khung.keys()) ve(K) }); addEventListener('resize', () => { for (const K of khung.keys()) ve(K) });
})().catch(e => console.error(e));
