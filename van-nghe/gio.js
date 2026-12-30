// Đêm hội trại chuyển động: trời sao trôi chậm, mây mỏng, lửa trại cháy có tàn lửa bay,
// dây đèn lấp lánh nhịp chậm, đèn sân khấu quét nhẹ, cành hoa và lồng đèn đung đưa.
// Vẽ bằng WebGL trên một canvas; tự dừng khi cuộn khỏi banner hoặc khi máy bật "giảm chuyển động".
const PB = new URL(document.currentScript.src).search; // số phiên bản, để ảnh và mã luôn cùng một bản
window.canhXuan = canh => {
  const cv = document.createElement('canvas'); cv.className = 'gio'; canh.querySelector('picture').after(cv);
  // Hai bố cục: máy tính và điện thoại. Tọa độ tính theo tỷ lệ của ảnh; r = cao / rộng
  const CANH = {
    rong: {anh: 'canh-rong', r: .47, lua: [.187, .925, .052, .30], trang: [.715, .088, .034], pha: [[.390, .424, -.30], [.607, .4255, .30]], mua: [[.424, .785, .055, .26], [.500, .785, .032, .23], [.583, .785, .055, .26]], den: [[0.333,0.781],[0.659,0.781],[0.284,0.821],[0.328,0.528],[0.077,0.485],[0.977,0.505],[0.895,0.527],[0.332,0.573],[0.659,0.637],[0.954,0.488],[0.094,0.508],[0.992,0.512],[0.663,0.528],[0.139,0.544],[0.871,0.544],[0.163,0.55],[0.337,0.599],[0.656,0.599],[0.335,0.62],[0.334,0.662],[0.659,0.661],[0.333,0.686],[0.659,0.686],[0.659,0.711],[0.659,0.737],[0.028,0.496],[0.007,0.509],[0.114,0.527],[0.315,0.542],[0.676,0.545],[0.181,0.549],[0.843,0.554],[0.237,0.558],[0.69,0.558],[0.272,0.571],[0.653,0.575],[0.716,0.574],[0.333,0.711],[0.333,0.736],[0.317,0.81],[0.677,0.812],[0.048,0.479],[0.927,0.493],[0.651,0.509],[0.911,0.511],[0.221,0.543],[0.809,0.541],[0.826,0.552],[0.305,0.554],[0.287,0.566],[0.702,0.568],[0.758,0.569],[0.26,0.57],[0.747,0.573],[0.731,0.576],[0.339,0.512],[0.198,0.539],[0.786,0.543],[0.772,0.558],[0.25,0.567],[0.306,0.828],[0.668,0.83],[0.331,0.829],[0.359,0.831],[0.388,0.831],[0.639,0.831],[0.61,0.831],[0.35,0.49],[0.666,0.62],[0.691,0.828],[0.644,0.49],[0.21,0.568],[0.327,0.638],[0.346,0.535]]},
    dt: {anh: 'canh-dt', r: 1049 / 1262, lua: [.163, .915, .078, .215], trang: [.655, .055, .046], pha: [[.361, .491, -.32], [.634, .489, .32]], mua: [[.395, .752, .07, .19], [.500, .752, .04, .18], [.612, .752, .07, .19]], den: [[0.706,0.752],[0.601,0.808],[0.7,0.614],[0.115,0.538],[0.293,0.614],[0.29,0.629],[0.703,0.629],[0.288,0.642],[0.705,0.642],[0.706,0.66],[0.287,0.678],[0.706,0.678],[0.707,0.697],[0.706,0.716],[0.911,0.535],[0.133,0.552],[0.958,0.559],[0.286,0.559],[0.002,0.571],[0.297,0.597],[0.696,0.597],[0.287,0.66],[0.08,0.538],[0.878,0.538],[0.055,0.554],[0.706,0.56],[0.029,0.566],[0.154,0.565],[0.812,0.575],[0.692,0.549],[0.935,0.55],[0.857,0.551],[0.836,0.564],[0.982,0.567],[0.72,0.569],[0.173,0.574],[0.191,0.579],[0.793,0.58],[0.753,0.582],[0.773,0.583],[0.272,0.566],[0.26,0.573],[0.734,0.576],[0.207,0.582],[0.222,0.583],[0.641,0.779],[0.319,0.791],[0.355,0.791],[0.641,0.792],[0.679,0.792],[0.312,0.537],[0.299,0.55],[0.24,0.58],[0.715,0.659],[0.716,0.678],[0.715,0.642],[0.693,0.643],[0.682,0.537],[0.713,0.627],[0.716,0.697],[0.696,0.716],[0.283,0.613],[0.279,0.642],[0.278,0.677],[0.695,0.696]]}
  };
  const mq = matchMedia('(max-width:640px)');
  const gl = cv.getContext('webgl2', {premultipliedAlpha: true, antialias: true, powerPreference: 'low-power'});
  if (!gl) return cv.remove(); // máy không hỗ trợ WebGL: giữ ảnh tĩnh

  const VS = `#version 300 es
  in vec2 a; uniform vec4 P,U,W; uniform vec3 G; uniform vec2 R; out vec2 uv,q;
  float gust(float t){return sin(t*.6)+.5*sin(t*1.1+1.3)+.3*sin(t*1.9);}
  void main(){
    vec2 p=P.xy+a*P.zw; float t=W.y;
    if(W.x>0.){float d=W.z>.5?1.-a.x:a.x,k=pow(d,1.6); // cành hoa: gốc đứng yên, ngọn đung đưa
      p.y+=W.x*k*(gust(t)*.55+sin(t*1.2-d*4.)*.4); p.x+=W.x*.4*k*sin(t*.9-d*3.);
      p+=W.w*d*vec2(sin(t*3.1+a.x*23.+a.y*17.),cos(t*2.7+a.x*19.-a.y*21.));}
    vec2 c=P.xy+G.xy*P.zw,v=p-c; float s=sin(G.z),o=cos(G.z); p=c+vec2(v.x*o-v.y*s,v.x*s+v.y*o);
    q=p; uv=U.xy+a*U.zw; gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0,1);
  }`;
  const FS = `#version 300 es
  precision highp float; in vec2 uv,q; out vec4 o; uniform sampler2D T; uniform float K,t,A; uniform vec2 R; uniform vec4 L,C; uniform vec4 M[3];
  float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return .55*nz(p)+.28*nz(p*2.03+7.1)+.17*nz(p*4.1+3.7);}
  float bap(){return .5+.5*(.5*sin(t*2.3)+.3*sin(t*3.7+1.)+.2*sin(t*6.1+2.));} // lửa sáng tối bập bùng
  void main(){
    if(K<.5){ vec4 c=texture(T,uv)*A; c.rgb*=mix(vec3(1.),C.rgb,C.a); o=c;  // ảnh rời, nhuộm màu đêm
    }else if(K<1.5){                                       // trời sao: quay thật chậm quanh một điểm dưới chân trời
      float g=.16*sin(t*.016); vec2 z=q/R.x-vec2(.5,.95),v=vec2(z.x*cos(g)-z.y*sin(g),z.x*sin(g)+z.y*cos(g));
      vec2 w=(v+vec2(.5,.95)+vec2(.30+.05*sin(t*.011),.26))/vec2(1.62,1.08);
      vec3 b=textureLod(T,w,4.5).rgb,h=max(texture(T,w,-.4).rgb-b*.9,0.);
      float l=.45+1.0*nz(w*vec2(150.,100.)+t*.32);          // từng vì sao tỏ mờ lệch nhịp nhau
      vec3 c=b*vec3(.52,.68,.92)+h*l*1.4; float y=q.y/R.x; c+=vec3(.012,.035,.10)*smoothstep(.0,.30,y);
      o=vec4(c,1.);
    }else if(K<2.5){                                       // cảnh trại, trời để trong suốt
      vec2 p=uv; float r=R.y/R.x; 
      for(int i=0;i<3;i++){ vec4 m=M[i]; float d=(m.y-p.y)/m.w,e=smoothstep(1.,.55,abs(p.x-m.x)/m.z)*smoothstep(0.,.12,d)*smoothstep(1.12,.95,d); // ca sĩ, vũ công nhún nhẹ
        p.x-=e*.0030*d*sin(t*1.25+float(i)*2.1); p.x-=e*.0011*sin(t*1.9+d*7.+float(i))*(1.-d); p.y+=e*.0016*d*sin(t*2.5+float(i)*1.4); }
      vec2 f=vec2((p.x-L.x)/L.z,(L.y-p.y)/L.w); float mk=smoothstep(.95,.35,abs(f.x)/max(.82-.62*f.y,.05))*smoothstep(.16,.42,f.y)*smoothstep(1.0,.72,f.y); // ôm sát ngọn lửa, không làm méo lều phía sau
     
      vec2 dl=mk<=0.?vec2(0.):vec2(fb(vec2(f.x*2.4,f.y*2.2-t*1.25))-.5,fb(vec2(f.x*2.1+9.,f.y*1.7-t*1.05))-.5);
      p+=mk*vec2(dl.x*L.z*.55*(.4+f.y),dl.y*L.w*.24); // ngọn lửa cuộn lên
      vec4 c=texture(T,p); float B=bap(),dd=length(vec2(uv.x-L.x,(uv.y-L.y+.06)*r));
      float am=smoothstep(.05,.45,c.r-c.b*.6); c.rgb*=1.+(B-.5)*(.34*exp(-dd*9.)+.10*exp(-dd*3.))*(.35+.65*am); // ánh lửa hắt lên cỏ, lều
      if(abs(f.x)<1.2&&f.y>.05&&f.y<1.15){ // chỉ tính ở vùng đống lửa cho nhẹ máy
      float hot=mk*smoothstep(.45,.85,c.r)*smoothstep(.2,.5,c.g); c.rgb*=1.+hot*(.55*fb(vec2(f.x*3.,f.y*2.6-t*1.6))-.22);
      float lx=f.x+.16*f.y*sin(t*1.1)+.22*f.y*(fb(vec2(f.y*1.6-t*1.0,3.))-.5),n=fb(vec2(lx*2.6,f.y*1.7-t*1.35)),w=1.-abs(lx)*(1.25+1.7*f.y); // lớp lửa sống chồng lên
      float F=smoothstep(.34,1.,n*1.35+w*.50-f.y*.86)*smoothstep(.10,.34,f.y)*step(0.,w)*smoothstep(0.,.45,w)*smoothstep(1.12,.55,f.y);
      vec3 fl=mix(vec3(.95,.20,.02),vec3(1.,.62,.12),smoothstep(.1,.6,F)); fl=mix(fl,vec3(1.,.93,.62),smoothstep(.55,1.,F));
      c.rgb=1.-(1.-min(c.rgb,1.))*(1.-fl*F*.85); c.a=max(c.a,F*.9); }
      c.rgb*=1.+.045*sin(t*.8+uv.x*9.)*am; o=vec4(min(c.rgb,1.)*1.,c.a);
    }else{                                                 // chùm đèn sân khấu
      vec2 v=(uv-vec2(.5,1.))*vec2(1.,1.); float h=-v.y, s=abs(v.x)/(.035+.30*h);
      float i=exp(-s*s*2.6)*smoothstep(0.,.05,h)*pow(1.-h,1.7)*A*(.92+.16*fb(vec2(v.x*7.,h*5.+t*.12)));
      o=vec4(C.rgb*i,i*.15);
    }
  }`;
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const u = Object.fromEntries('P U W G R T K t A L C M'.split(' ').map(n => [n, gl.getUniformLocation(pr, n)]));
  const luoi = (n, m) => { // lưới tam giác, cành hoa cần nhiều ô để uốn mềm
    const p = []; for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) for (const [i, j] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]) p.push((x + i) / n, (y + j) / m);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); return {vao, n: p.length / 2};
  };
  const O1 = luoi(1, 1), O40 = luoi(40, 30);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const anh = {};
  const nap = (src, cuon = gl.CLAMP_TO_EDGE) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, cuon], [gl.TEXTURE_WRAP_T, cuon]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return {x, r: src.height / src.width} };
  const quang = (...m) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const s = g.createRadialGradient(32, 32, 0, 32, 32, 32); m.forEach(([a, b]) => s.addColorStop(a, b)); g.fillStyle = s; g.fillRect(0, 0, 64, 64); return c };
  const canhHoa = (a, b) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const m = g.createRadialGradient(32, 50, 2, 32, 30, 32); m.addColorStop(0, b); m.addColorStop(1, a); g.fillStyle = m; g.beginPath(); g.moveTo(32, 60); g.bezierCurveTo(4, 44, 8, 8, 30, 8); g.lineTo(32, 13); g.lineTo(34, 8); g.bezierCurveTo(56, 8, 60, 44, 32, 60); g.fill(); return c };

  let W, H, dpr, B, chay = false, thay = true, id, t0 = performance.now(), cham = 0, dem = 0, muc = 0, truoc = 0;
  const gust = t => Math.sin(t * .6) + .5 * Math.sin(t * 1.1 + 1.3) + .3 * Math.sin(t * 1.9);
  const ve = (tx, x, y, w, h, {uv = [0, 0, 1, 1], piv = [.5, .5], rot = 0, gio = 0, ben = 0, rung = 0, t = 0, mo = 1, luoi: o = O1, k = 0, mau = [1, 1, 1, 0]} = {}) => {
    gl.uniform4f(u.P, x, y, w, h); gl.uniform4fv(u.U, uv); gl.uniform4f(u.W, gio, t, ben, rung); gl.uniform3f(u.G, piv[0], piv[1], rot); gl.uniform1f(u.A, mo); gl.uniform1f(u.K, k); gl.uniform4fv(u.C, mau);
    if (tx) gl.bindTexture(gl.TEXTURE_2D, tx.x); gl.bindVertexArray(o.vao); gl.drawArrays(gl.TRIANGLES, 0, o.n);
  };
  const cong = () => gl.blendFunc(gl.ONE, gl.ONE), thuong = () => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const ng = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) };
  const MAY = [['m1', .62, .10, .10, 5], ['m3', .50, .19, .62, 3.4], ['m1', .74, .02, .75, 2.6]]; // mây đêm mỏng, trôi rất chậm
  const TAN = Array.from({length: 46}, (_, i) => ({p: ng(i, 1), x: ng(i, 2) * 2 - 1, v: .085 + ng(i, 3) * .10, s: .5 + ng(i, 4) * .9, l: ng(i, 5) * 6.3, c: .55 + ng(i, 6) * .75})); // tàn lửa
  const HOA = Array.from({length: 9}, (_, i) => ({p: (i * .377) % 1, y: (i * .618) % 1, s: .7 + (i % 4) * .18, v: .022 + (i % 5) * .005, k: i % 2 ? 'pv' : 'ph'}));
  const DEM = [.76, .70, .86, 1], AM = [1, .88, .78, 1];

  function khung(gio) {
    const t = (gio - t0) / 1000 + 30, hep = mq.matches, c = CANH[hep ? 'dt' : 'rong'], ih = W * c.r, oy = H - ih; // luôn hiện trọn chiều ngang
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); thuong();
    gl.uniform2f(u.R, W, H); gl.uniform1f(u.t, t); gl.uniform4fv(u.L, c.lua); gl.uniform4fv(u.M, c.mua.flat());
    ve(anh.troi, 0, 0, W, H, {k: 1});
    const X = x => x * W, Y = y => oy + y * ih;
    { const [x, y, w] = c.trang, z = w * W, a = .5 + .5 * Math.sin(t * .35); cong(); ve(anh.sang, X(x) - z * 2.6, Y(y) - z * 2.6, z * 5.2, z * 5.2, {mo: .20 + .07 * a}); thuong(); ve(anh.trang, X(x) - z / 2, Y(y) - z / 2, z, z) }
    for (const [n, w, y, x, v] of MAY) { const cw = W * w * (hep ? 1.5 : 1), full = W + cw; ve(anh[n], ((x * full + t * v * W / 1100) % full) - cw, W * y * (hep ? 1.5 : 1), cw, cw * anh[n].r * .55, {mo: .17, mau: [.34, .43, .72, 1]}) }
    ve(anh[hep ? 'dt' : 'rong'], 0, oy, W, ih, {k: 2});
    cong();
    for (const [i, [x, y, g]] of c.pha.entries()) { const h = W * (hep ? .40 : .24), w = h; ve(null, X(x) - w / 2, Y(y) - h, w, h, {k: 3, piv: [.5, 1], rot: g + .20 * Math.sin(t * .28 + i * 2.6), mo: .60 + .08 * Math.sin(t * .5 + i * 2), mau: [1, .64, .25, 1]}) }
    for (let i = 0; i < c.den.length; i++) { // mỗi bóng một nhịp riêng, chu kỳ 5 đến 9 giây
      const [x, y] = c.den[i], a = .5 + .5 * Math.sin(t * (.7 + ng(i, 7) * .55) + ng(i, 8) * 6.3), z = W * (hep ? .036 : .023) * (.85 + .3 * a); ve(anh.den1, X(x) - z / 2, Y(y) - z / 2, z, z, {mo: .10 + .62 * a * a});
    }
    { const [x, y, w, h] = c.lua, b = .5 + .25 * Math.sin(t * 2.3) + .15 * Math.sin(t * 3.7 + 1) + .1 * Math.sin(t * 6.1 + 2), z = W * w * 7; ve(anh.lua1, X(x) - z / 2, Y(y - h * .42) - z / 2, z, z, {mo: .20 + .16 * b});
      for (const e of TAN) { // tàn lửa bốc lên, chao theo gió rồi tắt dần
        const k = (e.p + t * e.v) % 1, cao = k * e.c * ih * (hep ? .52 : .66), lech = W * w * (e.x * .55 * (1 - k * .5) + .9 * k * Math.sin(t * .55 + e.l) + .35 * k * gust(t * .8 + e.l)), z = W * (hep ? .0105 : .0062) * e.s * (1 - k * .45);
        ve(anh.tan, X(x) + lech - z / 2, Y(y - h * .45) - cao - z / 2, z, z, {mo: Math.min(1, k * 9) * (1 - k) ** 1.1 * (.62 + .38 * Math.sin(t * 5 + e.l * 3))});
      } }
    thuong();
    const bw = hep ? W * .335 : W * .215, bien = bw * .03, den = (b, uvx, uvy, ph) => { // lồng đèn treo vào đúng điểm trên cành nên nhún theo cành
      const d = b ? 1 - uvx : uvx, k = d ** 1.6, a = b ? anh.mai : anh.dao, x = (b ? W - bw : 0) + uvx * bw + bien * .4 * k * Math.sin(t * .9 - d * 3), y = uvy * bw * a.r + bien * k * (gust(t) * .55 + Math.sin(t * 1.2 - d * 4) * .4), w = bw * .25, h = w * anh.den.r, s = .5 + .5 * Math.sin(t * .8 + ph);
      cong(); ve(anh.lua1, x - w * 1.7, y - w * .8, w * 3.4, w * 3.4, {mo: .22 + .16 * s}); thuong();
      ve(anh.den, x - w / 2, y, w, h, {piv: [.5, 0], rot: .045 * gust(t - .5 + ph) + .015 * Math.sin(t * 1.7 + ph), mau: AM});
    };
    den(0, .125, .20, 0);
    ve(anh.dao, 0, hep ? -4 : -8, bw, bw * anh.dao.r, {gio: bien, t, rung: bw * .0018, luoi: O40, mau: DEM});
    ve(anh.mai, W - bw, hep ? -4 : -8, bw, bw * anh.mai.r, {gio: bien, t: t + .6, ben: 1, rung: bw * .0018, luoi: O40, mau: DEM});
    den(1, .895, .20, 1.4);
    for (const h of HOA) { const p = (h.p + t * h.v) % 1, z = (hep ? 5.5 : 8) * h.s, x = W * (p * 1.15 - .05) + Math.sin(t * .6 + h.y * 20) * 22, y = H * (.10 + h.y * .35 + p * .62) + Math.sin(t * .9 + h.p * 30) * 10, xoay = Math.abs(Math.cos(t * 1.1 + h.p * 40)) * .8 + .2; ve(anh[h.k], x, y, z * xoay, z, {rot: t * .6 + h.p * 30, mo: Math.min(1, p * 8, (1 - p) * 6) * .9, mau: [.78, .70, .74, 1]}) }
  }
  function co() { const r = canh.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, (W < 640 ? [2.5, 2, 1.5] : [2, 1.4, 1])[muc]); cv.width = W * dpr; cv.height = H * dpr }
  const it = matchMedia('(prefers-reduced-motion:reduce)');
  function lap(g) {
    id = 0; if (!chay) return;
    if (truoc) { dem++; if (g - truoc > 36) cham++; if (dem === 90) { if (cham > 45 && muc < 2) { muc++; co() } dem = cham = 0 } } // máy yếu: giảm dần độ nét, trên điện thoại vẫn giữ đủ rõ
    truoc = g; if (anh[mq.matches ? 'dt' : 'rong']) khung(g); if (!it.matches) id = requestAnimationFrame(lap);
  }
  const bat = () => { const nen = !document.hidden && thay && W; if (nen && !chay) { chay = true; truoc = 0; id ||= requestAnimationFrame(lap) } else if (!nen) chay = false };
  const tai = n => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = n + '.webp' + PB });
  const TEN = {troi: 'troi-dem', dao: 'canh-dao', mai: 'canh-mai', den: 'long-den', m1: 'may-1', m3: 'may-3', trang: 'trang'};
  const napCanh = async () => { const k = mq.matches ? 'dt' : 'rong'; if (!anh[k]) anh[k] = nap(await tai(CANH[k].anh)) }; // chỉ tải bố cục đang cần
  Promise.all([napCanh(), ...Object.entries(TEN).map(async ([k, n]) => { const i = await tai(n); anh[k] = nap(i, k === 'troi' ? gl.MIRRORED_REPEAT : undefined) })]).then(() => {
    anh.sang = nap(quang([0, '#DCE6FFB0'], [.25, '#AFC4FF50'], [1, '#8FA8FF00']));
    anh.den1 = nap(quang([0, '#FFF3C8FF'], [.16, '#FFD886B0'], [.45, '#FFA63C38'], [1, '#FF8A2000']));
    anh.lua1 = nap(quang([0, '#FF9A3CB0'], [.35, '#FF741C55'], [1, '#FF5A0000']));
    anh.tan = nap(quang([0, '#FFF0B8FF'], [.3, '#FFB24AF0'], [.6, '#FF6A1860'], [1, '#FF4A0000']));
    anh.ph = nap(canhHoa('#FBC4D3', '#E77A9B')); anh.pv = nap(canhHoa('#FFE45C', '#F0B400'));
    co(); new ResizeObserver(() => { co(); if (it.matches && W && anh[mq.matches ? 'dt' : 'rong']) khung(performance.now()) }).observe(canh);
    mq.addEventListener('change', () => napCanh().catch(() => {}));
    new IntersectionObserver(e => { thay = e[0].isIntersecting; bat() }).observe(canh);
    document.addEventListener('visibilitychange', bat); it.addEventListener('change', () => { chay = false; bat() }); bat();
  }).catch(() => cv.remove());
};
