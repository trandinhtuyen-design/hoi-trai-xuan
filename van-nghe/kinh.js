// Mặt kính lỏng: bẻ cong cảnh phía sau ở mép từng ô như thấu kính thật (Chrome, Edge, Android).
// Safari và Firefox chưa hỗ trợ khúc xạ nên dùng kính mờ trong kinh.css. Máy yếu thì tự tắt khúc xạ.
{
const CHON = '.to, .luot, .luoi li, dialog, #nhac';
// Vệt sáng trên mặt kính chạy theo con trỏ
addEventListener('pointermove', e => { const k = e.target.closest?.(CHON); if (!k) return; const r = k.getBoundingClientRect(); k.style.setProperty('--mx', e.clientX - r.left + 'px'); k.style.setProperty('--my', e.clientY - r.top + 'px') }, {passive: true});
const duoc = navigator.userAgentData && CSS.supports('backdrop-filter', 'url(#a)') && !matchMedia('(prefers-reduced-transparency:reduce)').matches;
if (duoc) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('aria-hidden', 'true'); svg.style.cssText = 'position:absolute;width:0;height:0'; document.body.append(svg);
  let so = 0, tat = false; const nho = new Map();
  const the = (t, a) => { const x = document.createElementNS(NS, t); for (const k in a) x.setAttribute(k, a[k]); return x };
  function banDo(w, h, r) { // màu đỏ, lục của từng điểm = bẻ cong bao nhiêu theo chiều ngang, dọc
    const s = .5, W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)), R = r * s, B = Math.min(26, w / 4, h / 3) * s, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), d = g.createImageData(W, H), p = d.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, qx = Math.abs(x + .5 - W / 2) - (W / 2 - R), qy = Math.abs(y + .5 - H / 2) - (H / 2 - R), ax = Math.max(qx, 0), ay = Math.max(qy, 0), l = Math.hypot(ax, ay), sd = R - l - Math.min(Math.max(qx, qy), 0);
      let nx = 0, ny = 0; if (l > 0) { nx = ax / l; ny = ay / l } else if (qx > qy) nx = 1; else ny = 1;
      const k = Math.max(0, 1 - Math.max(0, sd) / B), m = k * k * (3 - 2 * k) * 127;
      p[i] = 128 - nx * Math.sign(x + .5 - W / 2) * m; p[i + 1] = 128 - ny * Math.sign(y + .5 - H / 2) * m; p[i + 2] = 128; p[i + 3] = 255;
    }
    g.putImageData(d, 0, 0); return c.toDataURL();
  }
  function lam(el) {
    if (tat) return; const w = el.offsetWidth, h = el.offsetHeight, cu = nho.get(el); if (!w || !h || cu && cu.w === w && cu.h === h) return;
    const id = 'kinh' + ++so, f = the('filter', {id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB'});
    f.append(the('feGaussianBlur', {in: 'SourceGraphic', stdDeviation: 5, result: 'b'}), the('feImage', {href: banDo(w, h, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'm'}), the('feDisplacementMap', {in: 'b', in2: 'm', scale: 64, xChannelSelector: 'R', yChannelSelector: 'G', result: 'c'}), the('feColorMatrix', {in: 'c', type: 'saturate', values: 1.7}));
    svg.append(f); el.style.backdropFilter = `url(#${id})`; cu?.f.remove(); nho.set(el, {w, h, f});
  }
  const ro = new ResizeObserver(ds => { for (const d of ds) lam(d.target) });
  const quet = () => { for (const [el, v] of nho) if (!el.isConnected) { ro.unobserve(el); v.f.remove(); nho.delete(el) } for (const el of document.querySelectorAll(CHON)) if (!el.dataset.kinh) { el.dataset.kinh = 1; ro.observe(el) } };
  new MutationObserver(quet).observe(document.body, {childList: true, subtree: true}); quet();
  // Đo độ mượt khi cuộn; giật nhiều thì bỏ khúc xạ, giữ kính mờ thường
  let t0 = 0, n = 0, cham = 0, dang = false;
  const do_ = t => { if (t0) { n++; if (t - t0 > 34) cham++ } t0 = t; if (n >= 80) { if (cham > 32) { tat = true; for (const [el, v] of nho) { el.style.backdropFilter = ''; v.f.remove() } nho.clear(); ro.disconnect() } n = cham = 0 } if (dang && !tat) requestAnimationFrame(do_); else t0 = 0 };
  let hen; addEventListener('scroll', () => { if (tat) return; if (!dang) { dang = true; requestAnimationFrame(do_) } clearTimeout(hen); hen = setTimeout(() => dang = false, 180) }, {passive: true});
}
}
