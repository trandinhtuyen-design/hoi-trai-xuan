// Giữ độ sáng khi trình duyệt tự làm tối trang (Samsung Internet, Opera, trình duyệt trong Zalo...).
// Các trình duyệt đó đổi màu CSS sáng thành tối và phủ tối mọi ảnh, web không tắt được và cũng không dò được; riêng lớp canvas thì để nguyên.
// Nên nền trang, mặt kính, khung kính, ảnh tiết mục, ô điểm và nút được vẽ vào canvas; chữ và thao tác bấm vẫn là phần tử thường ở trên.
(async () => {
  const goc = document.documentElement, PB = document.currentScript?.src.match(/\?.*$/)?.[0] || '', kieu = getComputedStyle(goc);
  if (!('ImageBitmapRenderingContext' in window) || !window.OffscreenCanvas) return;
  const tai = u => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u });
  const bien = n => kieu.getPropertyValue(n).match(/url\(["']?([^"')]+)/)[1];
  let nen, khung, giot, vang, chon, do_;
  try { [nen, khung, giot, vang, chon, do_] = await Promise.all([tai('nen-kinh.webp' + PB), tai('khung-kinh.webp' + PB), tai('giot-kinh.webp' + PB), tai(bien('--avang')), tai(bien('--achon')), tai(bien('--ado'))]) } catch { return }

  const css = document.createElement('style'); css.textContent = `@media screen{
.gsang body::before,.gsang .luoi .t::before{display:none}
.gsang .nensang{position:fixed;inset:-60px 0;width:100%;height:calc(100% + 120px);object-fit:cover;object-position:50% 40%;z-index:-1;pointer-events:none}
.gsang .vesang{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;border-radius:inherit}
.gsang .cosang{background:none!important;box-shadow:var(--bong)!important;isolation:isolate}
.gsang .cosang::after,.gsang .cosang .t::after,.gsang .cosang .btn::before,.gsang .cosang .diem button::before,.gsang .cosang .dau2 i::before{visibility:hidden}
.gsang .cosang .t,.gsang .cosang .btn,.gsang .cosang .diem button,.gsang .cosang .dau2 i,.gsang .cosang .o,.gsang .cosang .vach,.gsang .cosang .vach i{background:none!important;box-shadow:none!important;transition:none!important}
.gsang .cosang .t img,.gsang .cosang>img,.gsang .cosang .i svg{opacity:0}
.gsang .cosang .diem button:disabled{opacity:1}.gsang .cosang .diem button:disabled:not([aria-pressed=true]){color:#ffffff6b}
}`; document.head.append(css);

  const o = new OffscreenCanvas(1, 1), g = o.getContext('2d');
  const hop = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() };
  const doc = (goc_, ds, x, y, w, h) => { const a = goc_ * Math.PI / 180, s = Math.sin(a), c = -Math.cos(a), l = (Math.abs(w * s) + Math.abs(h * c)) / 2, m = g.createLinearGradient(x + w / 2 - s * l, y + h / 2 - c * l, x + w / 2 + s * l, y + h / 2 + c * l); for (const [k, v] of ds) m.addColorStop(k, v); return m };
  const chin = (a, s, b, x, y, w, h, dac) => { // ảnh khung chia 9 phần, góc giữ nguyên, cạnh kéo giãn
    const W = a.naturalWidth, H = a.naturalHeight; b = Math.min(b, w / 2, h / 2); const X = [0, s, W - s, W], Y = [0, s, H - s, H], t = v => Math.round(v * T) / T, U = [x, x + b, x + w - b, x + w].map(t), V = [y, y + b, y + h - b, y + h].map(t);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((dac || i !== 1 || j !== 1) && U[i + 1] - U[i] > .1 && V[j + 1] - V[j] > .1) g.drawImage(a, X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j], U[i], V[j], U[i + 1] - U[i], V[j + 1] - V[j]) };
  const vua = (a, x, y, w, h, tron) => { const W = a.naturalWidth, H = a.naturalHeight; if (!W) return; const k = tron ? Math.min(w / W, h / H) : Math.max(w / W, h / H); g.drawImage(a, x + (w - W * k) / 2, y + (h - H * k) / 2, W * k, H * k) };
  const bo = e => parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, vien = e => parseFloat(getComputedStyle(e, '::after').borderTopWidth) || 27;
  const quang = (mau, nhoe, dy, f) => { g.save(); g.shadowColor = mau; g.shadowBlur = nhoe * T; g.shadowOffsetY = dy * T; f(); g.restore() };
  let T = 1;

  function ve(the) {
    const R = the.getBoundingClientRect(), w = the.offsetWidth, h = the.offsetHeight; if (!w || !h) return;
    let cv = the.querySelector(':scope>canvas.vesang'); if (!cv) { cv = document.createElement('canvas'); cv.className = 'vesang'; cv.setAttribute('aria-hidden', 'true'); the.prepend(cv) }
    T = Math.min(devicePixelRatio || 1, 2.5, 2600 / h); o.width = Math.round(w * T); o.height = Math.round(h * T); g.setTransform(T, 0, 0, T, 0, 0); g.imageSmoothingQuality = 'high';
    const cho = e => { const r = e.getBoundingClientRect(); return [r.left - R.left, r.top - R.top, r.width, r.height] }, roi = the.classList.contains('roi'), r0 = bo(the);
    // mặt kính của ô
    hop(0, 0, w, h, r0); g.save(); g.clip();
    g.fillStyle = roi ? '#2a0f1e73' : '#1b0a2e73'; g.fillRect(0, 0, w, h);
    g.fillStyle = doc(155, roi ? [[0, '#ffe08a5c'], [.45, '#ffc23b26'], [.6, '#ffb52e1f'], [1, '#ffe08a4d']] : [[0, '#ffffff30'], [.38, '#ffffff0f'], [.62, '#ffffff0a'], [1, '#ffffff24']], 0, 0, w, h); g.fillRect(0, 0, w, h);
    const m = g.createRadialGradient(w * .3, -40, 0, w * .3, -40, 260 * .7); m.addColorStop(0, roi ? '#fff3c43d' : '#ffffff2b'); m.addColorStop(1, '#ffffff00'); g.fillStyle = m; g.fillRect(0, 0, w, h);
    // ảnh tiết mục
    for (const t of the.querySelectorAll('.t')) {
      const [x, y, a, b] = cho(t), r = bo(t); g.save(); hop(x, y, a, b, r); g.fillStyle = '#1b0a2e'; quang('#000d', 16, 8, () => g.fill()); g.clip();
      for (const i of t.querySelectorAll('img')) if (i.complete && i.naturalWidth) { if (i.classList.contains('mo')) { g.filter = `blur(${14 * T}px) brightness(.62)`; vua(i, x - a * .12, y - b * .12, a * 1.24, b * 1.24); g.filter = 'none' } else vua(i, x, y, a, b, i.classList.contains('tron')) }
      g.globalAlpha = .95; chin(khung, 118, vien(t), x, y, a, b); g.restore();
    }
    for (const i of the.querySelectorAll(':scope>img')) if (i.complete && i.naturalWidth) { const [x, y, a, b] = cho(i); quang('#05021c88', 5, 3, () => vua(i, x, y, a, b, true)) }
    // số thứ tự
    for (const i of the.querySelectorAll('.dau2 i')) { const [x, y, a, b] = cho(i); g.save(); hop(x, y, a, b, bo(i)); g.fillStyle = '#f29a06'; quang('#ffb80099', 9, 3, () => g.fill()); g.save(); g.clip(); g.drawImage(chon, x, y, a, b); g.restore(); g.globalAlpha = .9; g.drawImage(giot, x, y, a, b); g.restore() }
    // thanh đã chấm
    for (const i of the.querySelectorAll('.vach')) { const [x, y, a, b] = cho(i), [p, q, c, d] = cho(i.firstElementChild); hop(x, y, a, b, b / 2); g.fillStyle = '#ffffff38'; g.fill(); if (c > 1) { g.save(); hop(p, q, c, d, d / 2); g.clip(); g.drawImage(vang, p, q, c, d); g.restore() } }
    // dãy điểm
    for (const i of the.querySelectorAll('.diem button')) {
      const [x, y, a, b] = cho(i), r = bo(i), c = i.getAttribute('aria-pressed') === 'true'; g.save();
      if (c) { hop(x - 1.5, y - 1.5, a + 3, b + 3, r + 1.5); g.fillStyle = '#fff6cf'; quang('#ffbf1fb3', 18, 6, () => g.fill()); hop(x, y, a, b, r); g.clip(); g.drawImage(chon, x, y, a, b) }
      else { g.globalAlpha = i.disabled ? .42 : 1; hop(x, y, a, b, r); g.fillStyle = doc(180, [[0, '#ffffff66'], [.45, '#ffffff24'], [1, '#ffffff14']], x, y, a, b); g.fill() }
      g.globalAlpha *= .9; g.drawImage(giot, x - 1, y - 1, a + 2, b + 2); g.restore();
    }
    // dấu hỏi
    for (const i of the.querySelectorAll('.i svg')) { const [x, y, a, b] = cho(i), v = i.viewBox.baseVal, k = a / (v.width || 24), s = getComputedStyle(i); g.save(); g.translate(x, y); g.scale(k, k); g.translate(-v.x, -v.y); g.lineWidth = parseFloat(s.strokeWidth) || 2; g.lineCap = s.strokeLinecap; g.lineJoin = s.strokeLinejoin; g.strokeStyle = '#FFE27A'; for (const e of i.children) if (e.tagName === 'path') g.stroke(new Path2D(e.getAttribute('d'))); else if (e.tagName === 'circle') { g.beginPath(); g.arc(e.cx.baseVal.value, e.cy.baseVal.value, e.r.baseVal.value, 0, 7); g.stroke() } g.restore() }
    // ô nhập
    for (const i of the.querySelectorAll('.o')) { const [x, y, a, b] = cho(i), r = bo(i), f = document.activeElement === i, s = i.getAttribute('aria-invalid') === 'true'; hop(x, y, a, b, r); g.fillStyle = doc(180, [[0, '#0a02203d'], [1, '#ffffff1f']], x, y, a, b); g.fill(); const k = f || s ? 2 : 1.5; hop(x + k / 2, y + k / 2, a - k, b - k, r - k / 2); g.lineWidth = k; g.strokeStyle = s ? '#FF9A92' : f ? '#FFE27A' : '#ffffff59'; g.stroke() }
    // nút
    for (const i of the.querySelectorAll('.btn')) { const [x, y, a, b] = cho(i), r = bo(i); g.save(); hop(x, y, a, b, r); if (!i.disabled && !i.classList.contains('phu')) { g.fillStyle = '#c21021'; quang('#ff243880', 14, 7, () => g.fill()); g.clip(); g.drawImage(do_, x, y, a, b) } else { g.fillStyle = doc(180, [[0, '#ffffff3d'], [1, '#ffffff17']], x, y, a, b); g.fill() } g.globalAlpha = .9; chin(giot, 140, 21, x, y, a, b, true); g.restore() }
    g.globalAlpha = the.matches('.luot') ? .85 : 1; chin(khung, 118, vien(the), 0, 0, w, h); g.globalAlpha = 1;
    if (roi) { hop(.5, .5, w - 1, h - 1, r0); g.lineWidth = 1; g.strokeStyle = '#ffd95a80'; g.stroke() }
    g.restore();
    const bm = o.transferToImageBitmap(); if (cv.width !== bm.width) cv.width = bm.width; if (cv.height !== bm.height) cv.height = bm.height; cv.getContext('bitmaprenderer').transferFromImageBitmap(bm);
  }

  const CHON = '.to.dnhap,.luot,.luoi li', cho = new Set(); let hen = 0;
  const veLai = t => { if (t) cho.add(t); hen ||= requestAnimationFrame(() => { hen = 0; for (const t of cho) if (t.isConnected) try { ve(t) } catch (e) { console.error(e); t.classList.remove('cosang'); t.querySelector(':scope>canvas.vesang')?.remove(); t.dataset.sangloi = 1 } cho.clear() }) };
  const ro = new ResizeObserver(ds => { for (const d of ds) veLai(d.target) });
  const nhan = t => { if (t.dataset.sangloi) return; if (!t.classList.contains('cosang')) t.classList.add('cosang'); if (!t.dataset.sang) { t.dataset.sang = 1; ro.observe(t) } veLai(t) };
  const quet = () => { for (const t of document.querySelectorAll(CHON)) nhan(t) };
  const n = document.createElement('canvas'); n.className = 'nensang'; n.setAttribute('aria-hidden', 'true'); n.width = nen.naturalWidth; n.height = nen.naturalHeight;
  o.width = n.width; o.height = n.height; g.drawImage(nen, 0, 0); n.getContext('bitmaprenderer').transferFromImageBitmap(o.transferToImageBitmap());
  document.body.prepend(n); goc.classList.add('gsang'); quet();
  new MutationObserver(ds => { const s = new Set(); let moi = false; for (const d of ds) { if (d.target.classList?.contains('vesang') || d.type === 'childList' && [...d.addedNodes, ...d.removedNodes].every(x => x.classList?.contains('vesang'))) continue; const t = (d.target.closest ? d.target : d.target.parentElement)?.closest(CHON); if (t) s.add(t); else moi = true } if (moi) quet(); for (const t of s) nhan(t) }).observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-invalid', 'disabled', 'class', 'style', 'src']});
  const phan = e => { const t = e.target.closest?.(CHON); if (t) veLai(t) };
  document.addEventListener('load', phan, true); document.addEventListener('focusin', phan); document.addEventListener('focusout', phan);
  document.fonts?.ready.then(quet);
})();
