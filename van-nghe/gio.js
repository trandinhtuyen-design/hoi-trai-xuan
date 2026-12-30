// Cảnh xuân chuyển động: mây trôi, cành hoa và lồng đèn đung đưa theo gió, chim én bay, nắng chiếu.
// Vải lều, rèm và dây cờ lay động theo ban-do-gio.png (vùng nào sáng thì vùng đó bay).
// Sân khấu ở giữa có bóng đèn nhấp nháy; trên điện thoại sân khấu được vẽ to hơn.
// Vẽ bằng WebGL trên một canvas; tự dừng khi cuộn khỏi banner hoặc khi máy bật "giảm chuyển động".
const PB = new URL(document.currentScript.src).search; // số phiên bản, để ảnh và mã luôn cùng một bản
window.canhXuan = canh => {
  const cv = document.createElement('canvas'); cv.className = 'gio'; canh.querySelector('picture').after(cv);
  const TEN = {dao: 'canh-dao', mai: 'canh-mai', den: 'long-den', en: 'chim-en', m1: 'may-1', m2: 'may-2', m3: 'may-3', nen: 'nen-canh', nui: 'nui', bd: 'bui-dao', bm: 'bui-mai', san: 'san-khau'};
  const tinh = () => { // máy không hỗ trợ WebGL: dùng ảnh tĩnh
    cv.remove();
    for (const [n, c] of [['may-1', 'left:26%;top:30%;width:18%'], ['may-2', 'right:26%;top:16%;width:12%'], ['long-den', 'left:2%;top:18%;width:clamp(38px,6vw,90px)'], ['long-den', 'right:2%;top:16%;width:clamp(38px,6vw,90px)'], ['canh-dao', 'left:0;top:0;width:min(44%,480px)'], ['canh-mai', 'right:0;top:0;width:min(44%,480px)']]) {
      const i = new Image(); i.src = n + '.webp' + PB; i.alt = ''; i.style.cssText = 'position:absolute;' + c; canh.querySelector('picture').after(i);
    }
  };
  const gl = cv.getContext('webgl2', {premultipliedAlpha: true, antialias: true, powerPreference: 'low-power'});
  if (!gl) return tinh();

  const VS = `#version 300 es
  in vec2 a; uniform vec4 P,U,W; uniform vec3 G; uniform vec2 R; out vec2 uv,q;
  float gust(float t){return sin(t*.9)+.5*sin(t*1.7+1.3)+.3*sin(t*2.9);}
  void main(){
    vec2 p=P.xy+a*P.zw; float t=W.y;
    if(W.z>1.5){float d=1.-a.y,x=W.z>2.5?1.-a.x:a.x,k=pow(d,1.4)*(.3+.7*smoothstep(0.,.3,x)); // bụi hoa: gốc đứng yên, ngọn đung đưa
      p.x+=W.x*k*(gust(t-.4)*.6+sin(t*1.5-d*2.+x*2.)*.5); p.y+=W.x*.35*k*sin(t*1.8+x*5.);
      p+=W.w*d*vec2(sin(t*4.1+a.x*21.+a.y*15.),cos(t*3.5+a.x*17.-a.y*19.));}
    else if(W.x>0.){float d=W.z>.5?1.-a.x:a.x,k=pow(d,1.6);
      p.y+=W.x*k*(gust(t)*.55+sin(t*1.6-d*4.)*.5); p.x+=W.x*.4*k*sin(t*1.1-d*3.);
      p+=W.w*d*vec2(sin(t*4.3+a.x*23.+a.y*17.),cos(t*3.7+a.x*19.-a.y*21.));}
    vec2 c=P.xy+G.xy*P.zw,v=p-c; float s=sin(G.z),o=cos(G.z); p=c+vec2(v.x*o-v.y*s,v.x*s+v.y*o);
    q=p; uv=U.xy+a*U.zw; gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0,1);
  }`;
  const FS = `#version 300 es
  precision highp float; in vec2 uv,q; out vec4 o; uniform sampler2D T,M; uniform float K,t,A; uniform vec2 S,R;
  float gust(float t){return sin(t*.9)+.5*sin(t*1.7+1.3)+.3*sin(t*2.9);}
  float hs(float n){return fract(sin(n*91.17+3.1)*43758.5);}
  float nz(float x,float N){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hs(mod(i,N)),hs(mod(i+1.,N)),f);} // nhiễu khép vòng quanh mặt trời
  float tieude(){return 1.-smoothstep(0.,1.,length((q-vec2(R.x*.5,R.y*(R.x<R.y*2.?.53:.23)))/vec2(min(450.,R.x*.65),R.y*(R.x<R.y*2.?.24:.31))));}
  void main(){
    float L=max(R.x*.62,R.y*1.25); vec2 v=q-S; float d=length(v)/L;
    if(K<.5){ vec4 c=texture(T,uv)*A;                      // ảnh, được nắng chiếu theo từng đợt
      float n=smoothstep(.1,1.,sin(dot(q,vec2(.82,.57))/L*9.-t*.7));
      c.rgb*=1.+.15*n*exp(-d*.7); c.rgb+=c.a*vec3(1.,.8,.42)*(.06*exp(-d*3.)+.05*n*exp(-d));
      o=vec4(min(c.rgb,vec3(c.a)),c.a);
    }else if(K<1.5){                                       // mặt trời và quầng sáng
      float b=1.+.13*sin(t*.9)+.05*sin(t*2.3),i=1.5*exp(-pow(d/.017,2.))+.80*exp(-d*30./b)+.30*exp(-d*9./b);
      i=min(i,1.); o=vec4(mix(vec3(1.,.84,.45),vec3(1.,.98,.86),smoothstep(.35,1.,i))*i,i*.9);
    }else if(K>4.5){                                       // dãy núi: nắng lướt qua sườn núi, dịu bớt sau tiêu đề
      vec4 c=texture(T,uv); float n=smoothstep(.0,1.,sin(dot(q,vec2(.9,.35))/L*6.5-t*.55));
      vec3 m=c.rgb/max(c.a,.001); m*=.96+.17*n; m+=vec3(1.,.82,.5)*(.05*n+.16*exp(-d*3.2)); m=mix(m,vec3(.05,.24,.47),.42*tieude());
      o=vec4(min(m,1.)*c.a,c.a);
    }else if(K>3.5){                                       // trời
      float y=clamp(uv.y/.36,-1.2,1.); vec3 c=mix(vec3(.035,.29,.66),vec3(.16,.50,.85),clamp(y*1.15+.35,0.,1.)); c=mix(c,vec3(.66,.86,.97),smoothstep(.2,1.,y));
      c=mix(c,vec3(.043,.31,.66),.55*tieude()); o=vec4(c+vec3(1.,.9,.6)*.10*exp(-d*2.5),1.);
    }else if(K>2.5){                                       // lều, giá báo, bãi cỏ (nền trong suốt): cờ, mái lều, rèm cửa bay theo gió
      vec2 z=vec2(1584.,672.),p=uv*z,k0=clamp(uv,0.,1.),m=vec2(k0.x,k0.y*.5); // phía trên ảnh là trời kéo dài
      vec3 w=texture(M,m).rgb; float y=texture(M,m+vec2(0.,.5)).r,G=gust(t-p.x*.0012);
      vec2 e=vec2(0.); float h=p.x*.055;
      e+=w.r*vec2(5.*sin(t*3.3-h)+3.5*G,2.5*sin(t*4.2-h*1.6)-1.5*G); e+=y*vec2(1.5*sin(t*1.2),4.5*(G*.5+.7*sin(t*1.6-p.x*.018)));
      float f=sin(dot(p,vec2(.045,.030))-t*2.3)+.6*sin(dot(p,vec2(.021,-.052))-t*1.7),r=sin(t*1.9-p.x*.03+p.y*.02)+.5*G;
      e+=w.g*vec2(1.6,2.2)*f; e.x+=w.b*5.5*r; e.y+=w.b*1.5*sin(t*2.4+p.x*.05);
      vec4 a=texture(T,(p-e)/z); vec3 c=a.rgb; if(uv.y<0.)a=vec4(c=vec3(0.),0.); c*=1.+w.g*(.04*f+.02*G)+w.b*.09*sin(p.x*.13-t*2.6+p.y*.03)+w.r*.10*sin(t*3.3-h+1.);
      c*=.98+.09*smoothstep(.0,1.,sin(dot(q,vec2(.9,.35))/L*6.5-t*.55)); o=vec4(min(c,vec3(a.a)),a.a);
    }else{                                                 // tia nắng
      float g=atan(v.y,v.x)/6.28318+.5,b=nz(g*12.+t*.16,12.); // ba lớp tia quay ngược chiều nhau, sáng tối đan xen
      float r=smoothstep(.24,.95,.55*nz(g*28.+t*.42,28.)+.45*nz(g*46.-t*.60,46.))*(.30+.95*b);
      r*=.78+.22*sin(t*1.25+b*9.); r*=.86+.14*sin(d*15.-t*2.4+g*50.); // từng tia thở và ánh sáng chạy dọc theo tia
      float i=r*smoothstep(.02,.15,d)*exp(-d*1.02)*.88;
      o=vec4(vec3(1.,.93,.70)*i,i*.42);
    }
  }`;
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const u = Object.fromEntries('P U W G R T M K t A S'.split(' ').map(n => [n, gl.getUniformLocation(pr, n)]));
  const luoi = (n, m) => { // lưới tam giác, cành hoa cần nhiều ô để uốn mềm
    const p = []; for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) for (const [i, j] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]) p.push((x + i) / n, (y + j) / m);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); return {vao, n: p.length / 2};
  };
  const O1 = luoi(1, 1), O40 = luoi(40, 30);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const anh = {};
  const nap = src => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return {x, r: src.height / src.width} };
  const canhHoa = (a, b) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const m = g.createRadialGradient(32, 50, 2, 32, 30, 32); m.addColorStop(0, b); m.addColorStop(1, a); g.fillStyle = m; g.beginPath(); g.moveTo(32, 60); g.bezierCurveTo(4, 44, 8, 8, 30, 8); g.lineTo(32, 13); g.lineTo(34, 8); g.bezierCurveTo(56, 8, 60, 44, 32, 60); g.fill(); return c };

  let W, H, dpr, chay = false, thay = true, id, t0 = performance.now(), cham = 0, dem = 0, muc = 0, truoc = 0;
  const gust = t => Math.sin(t * .9) + .5 * Math.sin(t * 1.7 + 1.3) + .3 * Math.sin(t * 2.9);
  const ve = (tx, x, y, w, h, {uv = [0, 0, 1, 1], piv = [.5, .5], rot = 0, gio = 0, ben = 0, rung = 0, t = 0, mo = 1, luoi: o = O1, k = 0} = {}) => {
    gl.uniform4f(u.P, x, y, w, h); gl.uniform4fv(u.U, uv); gl.uniform4f(u.W, gio, t, ben, rung); gl.uniform3f(u.G, piv[0], piv[1], rot); gl.uniform1f(u.A, mo); gl.uniform1f(u.K, k);
    if (tx) gl.bindTexture(gl.TEXTURE_2D, tx.x); gl.bindVertexArray(o.vao); gl.drawArrays(gl.TRIANGLES, 0, o.n);
  };
  const MAY = [['m1', .17, .06, .30, 7], ['m2', .12, .02, .70, 11], ['m3', .10, .10, .52, 9], ['m2', .08, .11, .08, 6], ['m3', .13, .01, .02, 13]]; // mây sau núi
  const SUONG = [['m1', .52, .46, .0, 9], ['m3', .46, .54, .45, 6], ['m1', .40, .38, .75, 12]]; // sương mỏng trôi ngang sườn núi
  const BUI = Array.from({length: 18}, (_, i) => ({a: .25 + (i * .618 % 1) * 2.3, r: .16 + (i * .377 % 1) * .8, p: i * 2.4, s: .6 + (i % 4) * .28})); // bụi nắng lấp lánh
  // Hai đàn én bay cao và xa, nối nhau lướt ngang trời, vừa bay vừa chao lượn; mỗi con lệch nhịp một chút
  const EN = Array.from({length: 13}, (_, i) => { const xa = i > 7, k = xa ? i - 8 : i;
    return {d: xa ? .52 : 0, xa, x: [0, -.035, .03, -.07, .012, -.02, -.105, -.055][k], y: [0, .05, .07, .02, -.045, .11, .06, -.03][k], p: i * 1.9, s: (xa ? .66 : 1) * [1, .86, .92, .78, .74, .84, .7, .72][k]} });
  const duongEn = (e, t) => { const hep = W < 640, k = (t / 34 + e.d + .28) % 1;
    return [W * (-.16 + 1.36 * k + e.x * (hep ? 1.7 : 1) + .012 * Math.sin(t * .8 + e.p)), H * ((hep ? .27 : .13) + (e.xa ? -.03 : 0) + (hep ? .04 : .055) * Math.sin(k * 15 + e.x * 9 + (e.xa ? 2 : 0)) + e.y * (hep ? .6 : .85) + .014 * Math.sin(t * 1.1 + e.p * 1.7))] };
  const CANH = Array.from({length: 14}, (_, i) => ({p: (i * .377) % 1, y: (i * .618) % 1, s: .7 + (i % 4) * .18, v: .035 + (i % 5) * .008, k: i % 2 ? 'pv' : 'ph'}));

  function khung(gio) {
    const t = (gio - t0) / 1000 + 4, hep = W < 640;
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const bw = hep ? W * .40 : Math.min(W * .31, H * .92), S = [W * (hep ? .345 : .352), H * (hep ? .10 : .085)];
    gl.uniform2f(u.R, W, H); gl.uniform2f(u.S, ...S); gl.uniform1f(u.t, t);
    const s = W / 1584, oy = H - 672 * s; // luôn hiện trọn chiều ngang, thiếu chiều cao thì kéo dài trời
    const uvn = [0, -oy / (672 * s), 1, H / (672 * s)]; gl.disable(gl.BLEND); ve(null, 0, 0, W, H, {k: 4, uv: uvn}); gl.enable(gl.BLEND);
    ve(null, 0, 0, W, H, {k: 1});
    for (const [n, w, y, x, v] of MAY) { const a = anh[n], cw = W * w * (hep ? 1.45 : 1.05), full = W + cw * 2; ve(a, ((x * W + t * v * W / 1100 + cw) % full) - cw, H * y * (hep ? 2.6 : 1) + Math.sin(t * .25 + x * 9) * 3, cw, cw * a.r, {mo: .93}) }
    ve(anh.nui, 0, oy, W, 672 * s, {k: 5});
    for (const [n, w, y, x, v] of SUONG) { const cw = W * w, full = W + cw * 2; ve(anh[n], ((x * W + t * v * W / 1100 + cw) % full) - cw, oy + 672 * s * y, cw, cw * .13, {mo: .17 + .06 * Math.sin(t * .4 + x * 9)}) }
    ve(anh.nen, 0, 0, W, H, {k: 3, uv: uvn});
    { const w = (hep ? 780 : 504) * s, h = w * anh.san.r, x = (W - w) / 2 + 2 * s, y = H - h - (hep ? 14 : 22) * s, a = [];
      ve(anh.bong, x - w * .04, H - (hep ? 62 : 58) * s, w * 1.08, (hep ? 62 : 50) * s, {mo: .75});
      ve(anh.san, x, y, w, h);
      for (let i = 0; i < 8; i++) a.push([.129 - i * .0015, .44 + i * .037, i], [.862 + i * .0015, .44 + i * .037, i]);
      for (const [i, k] of [.015, .055, .112, .182, .254, .748, .82, .89, .948, .984].entries()) a.push([k, .906, i * 1.3]);
      for (const [px, py, i] of a) { const z = w * .062; ve(anh.bui, x + px * w - z / 2, y + py * h - z / 2, z, z, {mo: .18 + .72 * Math.max(0, Math.sin(t * 3.2 - i * .8)) ** 2}) } }
    for (const e of EN) {
      const [x, y] = duongEn(e, t), [x2, y2] = duongEn(e, t + .1), vx = (x2 - x) * 10, vy = (y2 - y) * 10, sx = 1;
      const z = (hep ? 21 : Math.max(34, Math.min(52, W * .034))) * e.s, nhip = (t + e.p) % 4.5, f = nhip < 2.8 ? [0, 1, 3, 1][Math.floor(t * 10 + e.p * 5) % 4] : 2; // vỗ cánh rồi lướt
      const doc = Math.max(-.5, Math.min(.5, Math.atan2(vy, Math.abs(vx) + W * .012))), lat = sx < 0;
      ve(anh.en, x - z * Math.abs(sx) / 2, y - z / 2, z * Math.abs(sx), z, {uv: lat ? [(f + 1) / 4, 0, -.25, 1] : [f / 4, 0, .25, 1], rot: lat ? -doc : doc, mo: .7 + .22 * e.s});
    }
    const bien = bw * .035, den = (b, uvx, uvy, ph) => { // lồng đèn treo vào đúng điểm trên cành nên nhún theo cành
      const d = b ? 1 - uvx : uvx, k = d ** 1.6, a = b ? anh.mai : anh.dao, x = (b ? W - bw : 0) + uvx * bw + bien * .4 * k * Math.sin(t * 1.1 - d * 3), y = uvy * bw * a.r + bien * k * (gust(t) * .55 + Math.sin(t * 1.6 - d * 4) * .5), w = bw * (hep ? .25 : .215), h = w * anh.den.r;
      ve(anh.den, x - w / 2, y, w, h, {piv: [.5, 0], rot: .055 * gust(t - .5 + ph) + .02 * Math.sin(t * 2.3 + ph)});
    };
    den(0, .125, .20, 0);
    ve(anh.dao, 0, hep ? -4 : -8, bw, bw * anh.dao.r, {gio: bien, t, rung: bw * .0022, luoi: O40});
    ve(anh.mai, W - bw, hep ? -4 : -8, bw, bw * anh.mai.r, {gio: bien, t: t + .6, ben: 1, rung: bw * .0022, luoi: O40});
    den(1, .895, .20, 1.4);
    const bs = hep ? s * 1.25 : s, bg = (hep ? 13 : 9) * bs; // màn hẹp: bụi hoa lớn hơn một chút
    ve(anh.bd, 0, H - 222 * bs, 318 * bs, 222 * bs, {gio: bg, t, ben: 2, rung: .9 * bs, luoi: O40});
    ve(anh.bm, W - 270 * bs, H - 221 * bs, 270 * bs, 221 * bs, {gio: bg, t: t + .8, ben: 3, rung: .9 * bs, luoi: O40});
    for (const c of CANH) { const p = (c.p + t * c.v) % 1, z = (hep ? 6 : 8.5) * c.s, x = W * (p * 1.15 - .05) + Math.sin(t * .9 + c.y * 20) * 22, y = H * (.12 + c.y * .35 + p * .62) + Math.sin(t * 1.4 + c.p * 30) * 12, xoay = Math.abs(Math.cos(t * 1.6 + c.p * 40)) * .8 + .2; ve(anh[c.k], x, y, z * xoay, z, {rot: t * .9 + c.p * 30, mo: Math.min(1, p * 8, (1 - p) * 6)}) }
    ve(null, 0, 0, W, H, {k: 2});
    const dai = Math.max(W * .62, H * 1.25);
    for (const b of BUI) { const k = (b.r + t * .012 * b.s) % 1, g = b.a + .06 * Math.sin(t * .3 + b.p), z = (hep ? 5 : 8) * b.s; ve(anh.bui, S[0] + Math.cos(g) * dai * k * 1.1 - z / 2, S[1] + Math.sin(g) * dai * k * .75 - z / 2, z, z, {mo: Math.max(0, .15 + .75 * Math.sin(t * 1.3 * b.s + b.p)) * Math.min(1, k * 6, (1 - k) * 4)}) }
  }
  function co() { const r = canh.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, (W < 640 ? [3, 2.2, 1.8] : [2, 1.4, 1])[muc]); cv.width = W * dpr; cv.height = H * dpr }
  const it = matchMedia('(prefers-reduced-motion:reduce)');
  function lap(g) {
    id = 0; if (!chay) return;
    if (truoc) { dem++; if (g - truoc > 36) cham++; if (dem === 90) { if (cham > 45 && muc < 2) { muc++; co() } dem = cham = 0 } } // máy yếu: giảm dần độ nét, trên điện thoại vẫn giữ đủ rõ
    truoc = g; khung(g); if (!it.matches) id = requestAnimationFrame(lap);
  }
  const bat = () => { const nen = !document.hidden && thay && W; if (nen && !chay) { chay = true; truoc = 0; id ||= requestAnimationFrame(lap) } else if (!nen) chay = false };
  Promise.all(Object.entries(TEN).map(([k, n]) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok([k, i]); i.onerror = ko; i.src = n + '.webp' + PB }))).then(async ds => {
    for (const [k, i] of ds) anh[k] = nap(i);
    const bd = new Image(); bd.src = 'ban-do-gio.png' + PB; await bd.decode(); gl.activeTexture(gl.TEXTURE1); nap(bd); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.M, 1);
    { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 32; const m = g.createRadialGradient(16, 16, 0, 16, 16, 16); m.addColorStop(0, '#FFFBE6'); m.addColorStop(.25, '#FFEFAECC'); m.addColorStop(1, '#FFE08A00'); g.fillStyle = m; g.fillRect(0, 0, 32, 32); anh.bui = nap(c) }
    { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const m = g.createRadialGradient(32, 32, 4, 32, 32, 32); m.addColorStop(0, '#0B2206E6'); m.addColorStop(.6, '#0B220699'); m.addColorStop(1, '#0B220600'); g.fillStyle = m; g.fillRect(0, 0, 64, 64); anh.bong = nap(c) }
    anh.ph = nap(canhHoa('#FBC4D3', '#E77A9B')); anh.pv = nap(canhHoa('#FFE45C', '#F0B400'));
    co(); new ResizeObserver(() => { co(); if (it.matches && W) khung(performance.now()) }).observe(canh);
    new IntersectionObserver(e => { thay = e[0].isIntersecting; bat() }).observe(canh);
    document.addEventListener('visibilitychange', bat); it.addEventListener('change', () => { chay = false; bat() }); bat();
  }).catch(tinh);
};
