// Đêm hội trại chuyển động: trời sao trôi chậm, mây mỏng, lửa trại cháy có tàn lửa bay.
// Sân khấu đứng yên; đèn viền, dây đèn, đèn chiếu nhấp nháy đổi màu chậm; lồng đèn có ngọn lửa bên trong.
// Ca sĩ và hai vũ công cử động bằng khớp vai, khuỷu, cổ tay, đầu, thân và tà áo.
// Vẽ bằng WebGL trên một canvas; tự dừng khi cuộn khỏi banner hoặc khi máy bật "giảm chuyển động".
const PB = new URL(document.currentScript.src).search; // số phiên bản, để ảnh và mã luôn cùng một bản
window.canhXuan = canh => {
  const cv = document.createElement('canvas'); cv.className = 'gio'; canh.querySelector('picture').after(cv);
  // Hai bố cục: máy tính và điện thoại. Tọa độ tính theo tỷ lệ của ảnh; r = cao / rộng
  // day: dây đèn, vom: bóng viền vòm, chan: bóng chân sân khấu, ld: lồng đèn dưới cỏ, dau: đèn dầu trong lều, ng: ba người [tỷ lệ, chân y, x của từng người]
  const CANH = {
    rong: {anh: 'canh-rong', r: .47, lua: [.182, .918, .050, .30], lt: [.1825, .915, .166], trang: [.715, .088, .034], pha: [[.390, .424, -.30], [.607, .4255, .30]], roi: [[.4125, .447, 2.62], [.5815, .442, 3.66]], tam: [.5, .60, .17],
      ng: [.235 / 1600, 589 / 752, [660 / 1600, 800 / 1600, 945 / 1600]], ld: [[1402 / 1600, 668 / 752, .0235], [1217 / 1600, 708 / 752, .0195], [1465 / 1600, 708 / 752, .021]], dau: [[.0488, .725], [.2006, .725], [.8075, .727], [.953, .726]],
      day: [[0.0069,0.5093],[0.0275,0.496],[0.0481,0.4787],[0.0769,0.4867],[0.0944,0.508],[0.1138,0.5279],[0.1388,0.5439],[0.1631,0.5505],[0.1806,0.5492],[0.1975,0.5399],[0.2213,0.5439],[0.2369,0.5585],[0.2494,0.5678],[0.26,0.5705],[0.2712,0.5718],[0.2869,0.5665],[0.2956,0.5652],[0.3044,0.5545],[0.3156,0.5426],[0.3262,0.5293],[0.3381,0.512],[0.34,0.5745],[0.35,0.4894],[0.6519,0.5093],[0.6531,0.5745],[0.6637,0.5293],[0.6763,0.5452],[0.6906,0.5585],[0.7013,0.5678],[0.7156,0.5745],[0.7306,0.5771],[0.7462,0.5745],[0.7581,0.5691],[0.7725,0.5585],[0.7863,0.5439],[0.8094,0.5412],[0.8263,0.5519],[0.8431,0.5545],[0.8712,0.5452],[0.8956,0.5279],[0.9113,0.512],[0.9269,0.4934],[0.9544,0.488],[0.9769,0.5053],[0.9925,0.5133]], vom: [[0.3331,0.6862],[0.3331,0.7114],[0.3331,0.7367],[0.3337,0.6383],[0.3337,0.6622],[0.3344,0.6197],[0.3369,0.5984],[0.6562,0.5984],[0.6581,0.6197],[0.6587,0.6383],[0.6594,0.6622],[0.6594,0.6862],[0.6594,0.7114],[0.6594,0.7367]], chan: [[0.285,0.8218],[0.3063,0.8271],[0.3312,0.8298],[0.3594,0.8311],[0.3881,0.8311],[0.61,0.8311],[0.6388,0.8311],[0.6675,0.8298],[0.6906,0.8285],[0.7056,0.8231]]},
    dt: {anh: 'canh-dt', r: 1049 / 1262, lua: [.168, .902, .070, .215], lt: [.1685, .897, .208], trang: [.655, .055, .046], pha: [[.361, .491, -.32], [.634, .489, .32]], roi: [[.3906, .5005, 2.62], [.602, .5005, 3.66]], tam: [.498, .625, .22],
      ng: [.246 / 1262, 791 / 1049, [506 / 1262, 626 / 1262, 780 / 1262]], ld: [[1124 / 1262, 896 / 1049, .0295], [938 / 1262, 930 / 1049, .0255], [1186 / 1262, 933 / 1049, .027]], dau: [[.0959, .7005], [.896, .7005]],
      day: [[0.0,0.571],[0.0293,0.5663],[0.0547,0.5539],[0.08,0.5386],[0.1149,0.5386],[0.1331,0.5529],[0.1537,0.5653],[0.1727,0.5739],[0.191,0.5796],[0.2068,0.5815],[0.2219,0.5825],[0.2401,0.5796],[0.2599,0.5729],[0.2726,0.5663],[0.2853,0.5596],[0.2987,0.55],[0.3122,0.5367],[0.6823,0.5367],[0.6918,0.5491],[0.706,0.5605],[0.7195,0.5682],[0.7338,0.5758],[0.7536,0.5815],[0.7726,0.5825],[0.7932,0.5796],[0.8114,0.5739],[0.836,0.5634],[0.8574,0.551],[0.8772,0.5377],[0.9113,0.5357],[0.9358,0.55],[0.9572,0.5596],[0.9826,0.5672]], vom: [[0.2861,0.7159],[0.2868,0.6597],[0.2868,0.6778],[0.2868,0.6969],[0.2876,0.6425],[0.29,0.6282],[0.2924,0.6139],[0.2971,0.5968],[0.6957,0.5968],[0.7005,0.6139],[0.7036,0.6282],[0.7052,0.6425],[0.706,0.6597],[0.706,0.6778],[0.7068,0.6969],[0.7068,0.7169]], chan: [[0.2338,0.7836],[0.2567,0.7874],[0.2853,0.7903],[0.3193,0.7912],[0.3558,0.7912],[0.6418,0.7922],[0.6791,0.7922],[0.7147,0.7912],[0.7425,0.7884],[0.7599,0.7846]]}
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
  precision highp float; in vec2 uv,q; out vec4 o; uniform sampler2D T,N; uniform float K,t,A; uniform vec2 R; uniform vec4 L,C;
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
      vec4 c=texture(T,p); float B=bap(),dd=length(vec2(uv.x-L.x,(uv.y-L.y+.06)*r));
      float am=smoothstep(.05,.45,c.r-c.b*.6); c.rgb*=1.+(B-.5)*(.38*exp(-dd*9.))*(.35+.65*am); // ánh lửa hắt lên cỏ, lều
      vec2 th=vec2((uv.x-L.x)/L.z,(uv.y-L.y+.012)/.055); float hg=exp(-dot(th,th)*.9)*smoothstep(.30,.75,c.r-c.b); // than hồng thở chậm theo từng vùng
      c.rgb*=1.+hg*(.85*nz(vec2(uv.x*150.,uv.y*110.)+t*vec2(.25,.55))-.22+.30*(B-.5));
      o=vec4(min(c.rgb,1.)*1.,c.a);
    }else if(K>6.5){                                       // tiêu đề bằng kính lỏng: bẻ cong cảnh phía sau. T: pháp tuyến, độ dày, nét chữ; N: ảnh cảnh vừa vẽ
      vec4 m=texture(T,uv); if(m.a<.004) discard; vec2 n=(m.xy*255.-128.)/127.; float d=m.z,e=1.-d; vec2 p=vec2(uv.x,1.-uv.y),k=vec2(C.y/C.x,1.)*n*vec2(1.,-1.);
      vec3 r=vec3(textureLod(N,p-k*.34,.8).r,textureLod(N,p-k*.40,.8).g,textureLod(N,p-k*.46,.8).b);        // cảnh phía sau bị bẻ cong, ba màu lệch nhau như lăng kính
      vec3 g=textureLod(N,vec2(p.x+n.x*.06,.06+.14*abs(n.y)),2.).rgb;                                    // ánh đèn sân khấu phản chiếu lên mép kính
      float y=clamp((uv.y-C.z)/C.w,0.,1.),l=length(n),L1=C.x/C.y,q=uv.x*L1+uv.y*.55; bool lg=K>7.5; if(lg) y=y<.57?y/.53:(y-.605)/.395;
      vec3 v=mix(vec3(1.,.72,.16),vec3(1.,.56,.07),smoothstep(.10,.55,y)); v=mix(v,vec3(1.,.80,.30),smoothstep(.55,1.,y)); // kính hổ phách
      if(lg){ v=mix(vec3(1.,.90,.02),vec3(1.,.83,.0),smoothstep(.10,.60,y)); v=mix(v,vec3(1.,.95,.12),smoothstep(.55,1.,y)); } // logo giữ vàng thương hiệu
      vec3 c=r*vec3(1.5,1.35,1.15)*(.95-.25*y)+v*mix(.72,.98,y)*(.72+.28*d);                              // thân kính trong, phần dưới gom sáng
      c+=vec3(1.,.80,.42)*exp(-pow((y-.90)*4.2,2.))*.30*d;
      float a=dot(n,normalize(vec2(-.50,-.87))),b=dot(n,normalize(vec2(.50,.87))),vm=lg?smoothstep(.34,.80,l):smoothstep(.62,.97,l);
      if(lg) c+=v*.16; c*=1.-.22*smoothstep(.12,.55,l)*(1.-vm);                                                            // rãnh tối ngay trong mép cho thấy độ dày
      c=mix(c,vec3(1.,.97,.86),vm*(.40+.58*smoothstep(.15,.85,a)+.42*smoothstep(.55,1.,b)));               // viền kính sáng mảnh
      c+=g*vm*.55;
      float w=smoothstep(.47,.40,y+.05*sin(uv.x*17.))*smoothstep(.03,.12,y)*smoothstep(.72,.97,d); c+=vec3(1.,.98,.92)*w*(.42-.45*y); // bóng cửa sổ trên mặt kính
      float x=mod(t*.8,L1+8.)-1.5; c+=vec3(1.,.96,.84)*(.42*exp(-pow((q-x)*2.4,2.))+.28*exp(-pow((q-x-.62)*6.,2.)))*(.55+.45*l); // vệt sáng lướt chậm
      vec3 h=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+uv.x*2.6+n.x*.4+n.y*.25+t*.03)); c=mix(c,c*(.74+.56*h),vm*.42); // ngũ sắc nhẹ ở viền
      if(lg){ if(uv.y<.57){ vec2 z=(vec2((uv.x-.5)*L1/C.w,(uv.y-C.z)/C.w-.265))/.262; float R1=length(z);  // hình tròn: vòm kính, bóng loáng phía trên và ánh hắt phía dưới
        c+=vec3(1.,1.,.90)*(.50*smoothstep(.90,.80,length(z*vec2(1.,1.25)+vec2(0.,.22)))*smoothstep(-.02,-.75,z.y)+.30*smoothstep(.70,.88,R1)*smoothstep(.97,.90,R1)*smoothstep(.35,.95,z.y)); }
        c.b*=mix(.80,1.,vm); }
      o=vec4(min(c,1.),1.)*m.a*A;
    }else if(K>5.5){                                       // lửa trại: 96 khung nhiệt độ tính sẵn từ mô phỏng khí nóng, nối vòng liền mạch
      float x=C.y>0.?uv.x:1.-uv.x,k=mod(t*30.+C.x,96.),i0=floor(k),fr=k-i0,h=clamp((.905-uv.y)/.86,0.,1.1),dy=(3.6+7.4*pow(h,.8))/422.;
      vec2 n=vec2(12.,8.),a0=vec2(mod(i0,12.),floor(i0/12.)); float i1=mod(i0+1.,96.); vec2 a1=vec2(mod(i1,12.),floor(i1/12.));
      float t0=textureLod(T,(a0+clamp(vec2(x,uv.y+dy*fr),.004,.996))/n,0.).r,t1=textureLod(T,(a1+clamp(vec2(x,uv.y-dy*(1.-fr)),.004,.996))/n,0.).r; // bù chuyển động giữa hai khung cho mượt
      float v=pow(mix(t0,t1,fr),1.25)*1.18*C.z; v*=smoothstep(.945,.80,uv.y)*.55+.45*smoothstep(.93,.885,uv.y);
      float w=smoothstep(.10,.95,v); // đỏ sẫm ở mép, cam, vàng rồi trắng ở lõi
      vec3 c=mix(vec3(.62,.07,.0),vec3(1.,.36,.03),smoothstep(.0,.30,w)); c=mix(c,vec3(1.,.72,.20),smoothstep(.26,.58,w)); c=mix(c,vec3(1.,.96,.78),smoothstep(.55,.92,w));
      float a=smoothstep(.07,.42,v); o=vec4(c*a,a*(.42+.34*w))*A;
    }else if(K>4.5){                                       // ngọn lửa trong lồng đèn, C.w: pha riêng của từng lồng đèn
      vec2 f=(uv-.5)*2.; float a=C.w,T=t+a*7.,b=.62+.24*sin(T*1.7)+.14*sin(T*4.3+1.)*sin(T*2.6),d=length(f);
      vec3 c=vec3(1.,.30,.07)*smoothstep(1.02,.15,d)*(.30+.55*b);                     // vải lồng đèn hồng lên
      c+=vec3(1.,.58,.18)*exp(-dot(f*vec2(1.7,1.25),f*vec2(1.7,1.25))*2.4)*(.25+.55*b); // quầng ấm quanh ngọn lửa
      float y=(.42-f.y)*.95,sw=(.07*sin(T*2.1)+.05*sin(T*3.7+2.))*max(y,0.)*1.6,h=.62+.30*b;    // ngọn nến lay nhẹ, y hướng lên
      float w=.17*pow(max(1.-y/h,0.),.75)*smoothstep(-.06,.20,y); float fl=w>0.?smoothstep(w,w*.25,abs(f.x-sw))*step(0.,y):0.;
      c+=mix(vec3(1.,.62,.16),vec3(1.,.96,.76),fl)*fl*(.75+.35*b);
      c*=.90+.10*cos(f.x*asin(1.)*9.); o=vec4(c*A*smoothstep(1.04,.90,d),0.);
    }else{                                                 // chùm đèn sân khấu
      vec2 v=(uv-vec2(.5,1.))*vec2(1.,1.); float h=-v.y, s=abs(v.x)/(.035+.30*h);
      float i=exp(-s*s*2.6)*smoothstep(0.,.05,h)*pow(1.-h,1.7)*A*(.92+.16*fb(vec2(v.x*7.,h*5.+t*.12)));
      o=vec4(C.rgb*i,i*.15);
    }
  }`;
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const u = Object.fromEntries('P U W G R T K t A L C N'.split(' ').map(n => [n, gl.getUniformLocation(pr, n)]));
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
    return {x, r: src.height / src.width, kt: [src.width, src.height]} };
  const quang = (...m) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const s = g.createRadialGradient(32, 32, 0, 32, 32, 32); m.forEach(([a, b]) => s.addColorStop(a, b)); g.fillStyle = s; g.fillRect(0, 0, 64, 64); return c };
  const canhHoa = (a, b) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const m = g.createRadialGradient(32, 50, 2, 32, 30, 32); m.addColorStop(0, b); m.addColorStop(1, a); g.fillStyle = m; g.beginPath(); g.moveTo(32, 60); g.bezierCurveTo(4, 44, 8, 8, 30, 8); g.lineTo(32, 13); g.lineTo(34, 8); g.bezierCurveTo(56, 8, 60, 44, 32, 60); g.fill(); return c };

  /* ---------- Ca sĩ và vũ công: lưới tam giác uốn theo khớp ---------- */
  const VN = `#version 300 es
  in vec2 a; in vec4 b,c; uniform vec2 R,O,X; uniform float k,t,ph; uniform vec4 bx,J[5]; uniform vec3 g1,g2,th; out vec2 uv; out float cao;
  vec2 q(vec2 p,vec2 o,float r){vec2 v=p-o;float s=sin(r),m=cos(r);return o+vec2(v.x*m-v.y*s,v.x*s+v.y*m);}
  void main(){ vec2 p=a; float T=t+ph;
    p=q(p,J[1].xy,g1.z*b.z); p=q(p,J[0].zw,g1.y*b.y); p=q(p,J[0].xy,g1.x*b.x);   // bàn tay + quạt, cẳng tay, cánh tay
    p=q(p,J[3].xy,g2.z*c.z); p=q(p,J[2].zw,g2.y*c.y); p=q(p,J[2].xy,g2.x*c.x);
    p=q(p,J[4].xy,th.x*b.w);                                                      // đầu
    float v=clamp((J[4].w-a.y)/(J[4].w-J[4].y),0.,1.25), x=a.x-J[4].z, w=c.w;     // v: 0 ở chân, 1 ở cổ
    p.x+=th.y*v*v*sqrt(max(v,.01))+th.z*sin(3.14159*min(v,1.))*.9; p.y+=2.2*sin(T*2.1)*smoothstep(.45,.9,v)+abs(th.z)*.10*v; // đung đưa, nhún
    float s=sign(x),h=smoothstep(0.,1.,w);                                        // tà áo: sóng chạy từ hông ra gấu
    p.x+=h*(s*7.*sin(T*1.5+.6)+11.*sin(T*2.0-a.y*.013+x*.010)+5.*sin(T*3.1-a.y*.021+x*.02)-th.z*.55); p.y+=h*(7.*sin(T*1.7+x*.017)+3.5*sin(T*2.9+x*.035)-3.);
    cao=v; vec2 z=X+vec2(p.x-J[4].z,p.y-J[4].w)*k; gl_Position=vec4(z.x/R.x*2.-1.,1.-z.y/R.y*2.,0,1); uv=(a-bx.xy+O)/vec2(textureSize_);
  }`;
  const FN = `#version 300 es
  precision highp float; in vec2 uv; in float cao; out vec4 o; uniform sampler2D T; uniform vec3 mau; uniform float A;
  void main(){ vec4 c=texture(T,uv,-.35); vec3 m=mix(vec3(.80,.66,.58),vec3(1.05,.96,.88),smoothstep(0.,.9,cao)); c.rgb*=m*(1.+.16*(mau-.6)); o=vec4(min(c.rgb,vec3(c.a)),c.a)*A; }`;
  // hop: khung ảnh gốc của từng người, o: vị trí trong nguoi.webp; tay = [vai, khuỷu, cổ tay, tâm quạt, bán kính quạt]
  const NGUOI = [
    {hop: [20, 90, 550, 820], o: [12, 2], tay: [[[225, 345], [150, 305], [92, 215], [118, 184], 98], [[325, 370], [375, 452], [450, 514], [500, 522], 84]], dau: [300, 268, 58], co: [287, 326], truc: [[0, 262, 60], [480, 256, 62], [745, 262, 236], [900, 255, 112]], chan: [255, 900], pha: 0},
    {hop: [580, 165, 365, 747], o: [574, 2], tay: [null, [[782, 325], [806, 412], [866, 448], [905, 450], 46]], dau: [712, 232, 62], co: [712, 292], truc: [[0, 708, 62], [480, 708, 62], [860, 712, 116], [912, 712, 124]], chan: [712, 905], pha: 1.3},
    {hop: [925, 95, 520, 817], o: [951, 2], tay: [[[1232, 345], [1322, 318], [1380, 225], [1356, 192], 98], [[1132, 372], [1086, 455], [1030, 545], [990, 560], 86]], dau: [1160, 272, 58], co: [1172, 330], truc: [[0, 1200, 60], [480, 1212, 62], [745, 1208, 232], [900, 1196, 112]], chan: [1195, 898], pha: .5}
  ];
  const prN = gl.createProgram(); let uN;
  function dungNguoi() {
    const [tw, thh] = anh.ng.kt; gl.attachShader(prN, sh(gl.VERTEX_SHADER, VN.replace('textureSize_', `${tw.toFixed(1)},${thh.toFixed(1)}`))); gl.attachShader(prN, sh(gl.FRAGMENT_SHADER, FN)); gl.linkProgram(prN);
    uN = Object.fromEntries('R O X k t ph bx J g1 g2 th T mau A'.split(' ').map(n => [n, gl.getUniformLocation(prN, n)]));
    const mem = (a, b, x) => { const v = Math.max(0, Math.min(1, (x - a) / (b - a))); return v * v * (3 - 2 * v) };
    const doan = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], u = ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy), c = Math.max(0, Math.min(1, u)); return [Math.hypot(p[0] - a[0] - vx * c, p[1] - a[1] - vy * c), u] };
    for (const n of NGUOI) {
      const [x0, y0, w, h] = n.hop, nx = Math.round(w / 12), ny = Math.round(h / 12), d = [];
      const than = y => { const k = n.truc; let i = 1; while (i < k.length - 1 && y > k[i][0]) i++; const u = Math.max(0, Math.min(1, (y - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return [k[i - 1][1] + (k[i][1] - k[i - 1][1]) * u, k[i - 1][2] + (k[i][2] - k[i - 1][2]) * u] };
      const dinh = (x, y) => {
        const p = [x, y], [tx, r] = than(y), dT = Math.abs(x - tx) - r, q = [];
        for (const m of n.tay) {
          if (!m) { q.push(0, 0, 0); continue }
          const [S, E, HH, F, rf] = m, [d1, u1] = doan(p, S, E), [d2, u2] = doan(p, E, HH), dF = Math.hypot(x - F[0], y - F[1]) - rf, gan = mem(-14, 24, dT - Math.min(d1, d2, dF));
          q.push(gan * mem(-.05, .5, u1), gan * Math.max(mem(-.18, .22, u2), mem(20, -10, dF)), gan * mem(16, -14, dF));
        }
        const hd = mem(1.35, .75, Math.hypot(x - n.dau[0], y - n.dau[1]) / n.dau[2]) * (1 - Math.max(q[0], q[3]));
        const ta = mem(470, 800, y) * (.22 + Math.min(1, Math.abs(x - tx) / 170) * .95) * (1 - Math.max(q[0], q[3]));
        return [x, y, q[0], q[1], q[2], hd, q[3], q[4], q[5], ta];
      };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const g = (a, b) => dinh(x0 + w * (i + a) / nx, y0 + h * (j + b) / ny), A = g(0, 0), B = g(1, 0), C = g(0, 1), E = g(1, 1); d.push(...A, ...B, ...C, ...C, ...B, ...E) }
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
      for (const [t, k, o] of [['a', 2, 0], ['b', 4, 2], ['c', 4, 6]]) { const l = gl.getAttribLocation(prN, t); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 40, o * 4) } }
      n.vao = vao; n.n = d.length / 10;
      const z = [0, 0]; n.J = new Float32Array([...(n.tay[0] ? [...n.tay[0][0], ...n.tay[0][1], ...n.tay[0][2], ...z] : Array(8).fill(0)), ...n.tay[1][0], ...n.tay[1][1], ...n.tay[1][2], ...z, ...n.co, ...n.chan]);
    }
  }
  function veNguoi(t, c, X, Y, mau) {
    gl.useProgram(prN); gl.uniform2f(uN.R, W, H); gl.uniform1f(uN.t, t); gl.uniform1f(uN.k, c.ng[0] * W); gl.uniform3fv(uN.mau, mau); gl.uniform1f(uN.A, 1); gl.bindTexture(gl.TEXTURE_2D, anh.ng.x);
    const S = Math.sin;
    for (const [i, n] of NGUOI.entries()) {
      const T = t + n.pha, d = i === 2 ? -1 : 1, mo = .75 + .25 * S(T * .23); let g1 = [0, 0, 0], g2, th;
      if (i === 1) { // ca sĩ: đưa tay theo câu hát, nghiêng đầu, đung đưa nhẹ
        g2 = [-.16 + .20 * S(T * .8), -.10 + .22 * S(T * .8 - .7), .16 * S(T * .8 - 1.3)]; th = [.055 * S(T * 1.05 + .4), 9 * S(T * 1.05), 8 * S(T * 1.05 - .5)];
      } else { // vũ công: hai tay lượn so le, cổ tay xoay quạt, hông đưa
        g1 = [d * (.05 + .17 * S(T * 1.05) * mo), d * .20 * S(T * 1.05 - .7), d * (.30 * S(T * 1.05 - 1.4) + .07 * S(T * 3.4))];
        g2 = [d * (-.05 - .19 * S(T * 1.05 - .5) * mo), d * -.20 * S(T * 1.05 - 1.2), d * (-.32 * S(T * 1.05 - 1.9) + .07 * S(T * 3.1))]; th = [d * .06 * S(T * 1.05 - .3), d * 15 * S(T * .525 + .3), d * 13 * S(T * 1.05 - .4)];
      }
      gl.uniform1f(uN.ph, n.pha); gl.uniform4fv(uN.bx, n.hop); gl.uniform2fv(uN.O, n.o); gl.uniform4fv(uN.J, n.J.slice(0, 20)); gl.uniform3fv(uN.g1, g1); gl.uniform3fv(uN.g2, g2); gl.uniform3fv(uN.th, th); gl.uniform2f(uN.X, X(c.ng[2][i]), Y(c.ng[1]));
      gl.bindVertexArray(n.vao); gl.drawArrays(gl.TRIANGLES, 0, n.n);
    }
    gl.useProgram(pr);
  }
  /* ---------- Màu đèn: đổi màu êm, mỗi bóng lệch nhau ---------- */
  const MAU = [[1, .80, .46], [1, .60, .10], [1, .20, .16], [1, .26, .62], [.66, .36, 1], [.22, .66, 1], [.24, 1, .62], [1, .86, .20]];
  const mauDen = v => { v = ((v % 8) + 8) % 8; const i = Math.floor(v), f = v - i, u = Math.min(1, Math.max(0, (f - .45) / .55)), k = u * u * (3 - 2 * u), a = MAU[i], b = MAU[(i + 1) % 8]; return [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * k) };

  /* ---------- Tiêu đề kính lỏng ---------- */
  const ten = canh.querySelector('h1'); let chuK = null, dangChu = false, choChu = false;
  const nhoe = (a, w, h, r) => { // làm mềm mảng số, hai lượt hộp
    const b = new Float32Array(a.length); for (let l = 0; l < 2; l++) {
      for (let y = 0; y < h; y++) { let t = 0; const i = y * w; for (let x = -r; x < w; x++) { if (x + r < w) t += a[i + x + r]; if (x - r - 1 >= 0) t -= a[i + x - r - 1]; if (x >= 0) b[i + x] = t / (2 * r + 1) } }
      for (let x = 0; x < w; x++) { let t = 0; for (let y = -r; y < h; y++) { if (y + r < h) t += b[(y + r) * w + x]; if (y - r - 1 >= 0) t -= b[(y - r - 1) * w + x]; if (y >= 0) a[y * w + x] = t / (2 * r + 1) } }
    } return a };
  const cachMep = (m, w, h) => { // khoảng cách từ mỗi điểm trong nét chữ ra mép
    const XA = 1e9, d = new Float32Array(w * h), n = Math.max(w, h), f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
    for (let i = 0; i < d.length; i++) d[i] = m[i] > .5 ? XA : 0;
    const mot = (o, b, l) => { let k = 0; v[0] = 0; z[0] = -XA; z[1] = XA; for (let q = 0; q < l; q++) f[q] = d[o + q * b];
      for (let q = 1; q < l; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r) } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = XA }
      k = 0; for (let q = 0; q < l; q++) { while (z[k + 1] < q) k++; const u = q - v[k]; d[o + q * b] = u * u + f[v[k]] } };
    for (let x = 0; x < w; x++) mot(x, w, h); for (let y = 0; y < h; y++) mot(y * w, 1, w); for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i]); return d };
  const lgo = canh.querySelector('.logo'); let logK = null;
  const boKinh = k => { if (k) for (const x of [k.a, k.b, k.c]) gl.deleteTexture(x) };
  function dungKinh(c, D, day, mem, bong) { // c: nét trắng trên nền trong suốt -> mặt kính bo cong, bóng đổ và chỗ chứa ảnh cảnh phía sau
    const w = c.width, h = c.height, p = c.getContext('2d').getImageData(0, 0, w, h).data, m = new Float32Array(w * h); for (let i = 0; i < m.length; i++) m[i] = p[i * 4 + 3] / 255;
    const d = cachMep(m, w, h), cao = new Float32Array(w * h); for (let i = 0; i < d.length; i++) { const u = 1 - Math.min(1, d[i] / day); cao[i] = Math.sqrt(Math.max(0, 1 - u * u)) }
    nhoe(cao, w, h, mem);
    const e = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, x1 = Math.max(0, x - 1), x2 = Math.min(w - 1, x + 1), y1 = Math.max(0, y - 1), y2 = Math.min(h - 1, y + 1);
      let nx = -(cao[y * w + x2] - cao[y * w + x1]) * day * .62, ny = -(cao[y2 * w + x] - cao[y1 * w + x]) * day * .62; const l = Math.hypot(nx, ny); if (l > 1) { nx /= l; ny /= l } e[i * 4] = 128 + nx * 127; e[i * 4 + 1] = 128 + ny * 127; e[i * 4 + 2] = cao[i] * 255; e[i * 4 + 3] = p[i * 4 + 3] }
    const b = document.createElement('canvas'); b.width = w; b.height = h; const s = b.getContext('2d'); s.shadowColor = '#000'; // bóng đổ mềm và viền tối mảnh để nét nổi trên nền trời
    for (const [bl, dy, mo] of bong) { s.globalAlpha = mo; s.shadowBlur = bl * D; s.shadowOffsetY = dy * D; s.drawImage(c, 0, 0) }
    s.globalAlpha = 1; s.shadowColor = 'transparent'; s.globalCompositeOperation = 'source-in'; s.fillStyle = '#000'; s.fillRect(0, 0, w, h);
    const kh = (n = gl.LINEAR) => { for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, n], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v) };
    const A = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, A); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, e); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); kh();
    const BB = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, BB); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); kh();
    const CC = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, CC); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); kh(gl.LINEAR_MIPMAP_LINEAR);
    return {a: A, b: BB, c: CC, w, h, D};
  }
  async function dungChu() {
    if (!W || dangChu) return; dangChu = true;
    try {
      const cs = getComputedStyle(ten), co = parseFloat(cs.fontSize), chu = ten.textContent.toLocaleUpperCase('vi'), phong = `${cs.fontWeight} ${co}px ${cs.fontFamily}`;
      await document.fonts?.load(phong, chu); const coLogo = await lgo.decode().then(() => true, () => false);
      const r = document.createRange(); r.selectNodeContents(ten); const o = r.getBoundingClientRect(), k = canh.getBoundingClientRect(), hp = ten.getBoundingClientRect(), D = cv.width / W;
      const le = co * .42, w = Math.ceil((o.width + le * 2) * D), h = Math.ceil(co * 2.15 * D), c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', {willReadFrequently: true}); g.scale(D, D); g.font = phong; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const q = g.measureText(chu), as = q.fontBoundingBoxAscent, ds = q.fontBoundingBoxDescent, tren = hp.top + parseFloat(cs.paddingTop), lh = hp.height - 2 * parseFloat(cs.paddingTop), nen = tren + (lh - as - ds) / 2 + as; // đường chân chữ trùng với chữ gốc
      const X0 = o.left - k.left - le, Y0 = nen - k.top - co * 1.45; g.fillStyle = '#fff'; g.fillText(chu, le + o.width / 2, co * 1.45, o.width + 1);
      boKinh(chuK); chuK = {...dungKinh(c, D, Math.max(2.5, co * .066 * D), Math.max(1, Math.round(co * .014 * D)), [[co * .16, co * .07, .75], [co * .05, co * .03, .8]]), x: Math.round(X0 * D), y: Math.round(Y0 * D), kieu: 7, y0: (1.45 - .74) / 2.15, cao: .74 / 2.15};
      boKinh(logK); logK = null; const v = lgo.getBoundingClientRect();
      if (coLogo && v.width) {
        const z = v.height, vien = Math.ceil(z * .16 * D), lw = Math.round(v.width * D), lh = Math.round(z * D), n = document.createElement('canvas'); n.width = lw + vien * 2; n.height = lh + vien * 2;
        const l = n.getContext('2d', {willReadFrequently: true}); l.imageSmoothingQuality = 'high'; l.drawImage(lgo, vien, vien, lw, lh);
        logK = {...dungKinh(n, D, Math.max(2.2, z * .036 * D), 1, [[z * .10, z * .035, .7], [z * .03, z * .015, .7]]), x: Math.round((v.left - k.left) * D) - vien, y: Math.round((v.top - k.top) * D) - vien, kieu: 8, y0: vien / n.height, cao: lh / n.height};
      }
      choChu = false; canh.classList.add('chukinh'); canh.classList.toggle('logokinh', !!logK);
      if (it.matches && W) khung(performance.now());
    } catch (e) { chuK = logK = null; canh.classList.remove('chukinh', 'logokinh') } dangChu = false;
  }
  function veChu() {
    if (choChu) return;
    for (const k of [logK, chuK]) { if (!k) continue; const D = k.D, x = k.x / D, y = k.y / D, w = k.w / D, h = k.h / D;
      thuong(); ve({x: k.b}, x, y, w, h, {mo: .9});
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, k.c); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, Math.max(0, -k.x), 0, Math.max(0, k.x), cv.height - k.y - k.h, Math.min(k.w, cv.width - Math.max(0, k.x)), k.h); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
      ve({x: k.a}, x, y, w, h, {k: k.kieu, mau: [k.w, k.h, k.y0, k.cao]}) }
  }

  let henChu, W, H, dpr, B, chay = false, thay = true, id, t0 = performance.now(), cham = 0, dem = 0, muc = 0, truoc = 0;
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
  const DEM = [.76, .70, .86, 1], AM = [.66, .50, .46, 1];

  function khung(gio) {
    const t = (gio - t0) / 1000 + 30, hep = mq.matches, c = CANH[hep ? 'dt' : 'rong'], ih = W * c.r, oy = H - ih; // luôn hiện trọn chiều ngang
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); thuong();
    gl.uniform2f(u.R, W, H); gl.uniform1f(u.t, t); gl.uniform4fv(u.L, c.lua);
    ve(anh.troi, 0, 0, W, H, {k: 1});
    const X = x => x * W, Y = y => oy + y * ih;
    { const [x, y, w] = c.trang, z = w * W, a = .5 + .5 * Math.sin(t * .35); cong(); ve(anh.sang, X(x) - z * 2.6, Y(y) - z * 2.6, z * 5.2, z * 5.2, {mo: .20 + .07 * a}); thuong(); ve(anh.trang, X(x) - z / 2, Y(y) - z / 2, z, z) }
    for (const [n, w, y, x, v] of MAY) { const cw = W * w * (hep ? 1.5 : 1), full = W + cw; ve(anh[n], ((x * full + t * v * W / 1100) % full) - cw, W * y * (hep ? 1.5 : 1), cw, cw * anh[n].r * .55, {mo: .17, mau: [.34, .43, .72, 1]}) }
    ve(anh[hep ? 'dt' : 'rong'], 0, oy, W, ih, {k: 2});
    cong();
    const nen = mauDen(t * .14); // màu chủ đạo của sân khấu, đổi khoảng 7 giây một lần
    { const z = W * c.tam[2] * 2.3; ve(anh.quang, X(c.tam[0]) - z / 2, Y(c.tam[1]) - z / 2, z, z, {mo: .20 + .07 * Math.sin(t * .9), mau: [...nen, 1]}) }
    thuong(); for (const x of c.ng[2]) { const z = W * c.ng[0] * 330; ve(anh.bong, X(x) - z / 2, Y(c.ng[1]) - z * .10, z, z * .17, {mo: .62}) }
    veNguoi(t, c, X, Y, nen); cong();
    for (const [i, [x, y, g]] of c.pha.entries()) { const h = W * (hep ? .40 : .24), w = h; ve(null, X(x) - w / 2, Y(y) - h, w, h, {k: 3, piv: [.5, 1], rot: g + .20 * Math.sin(t * .28 + i * 2.6), mo: .62 + .14 * Math.sin(t * .8 + i * 2), mau: [...mauDen(t * .16 + i * 2.5), 1]}) }
    for (const [i, [x, y, g]] of c.roi.entries()) { const h = W * (hep ? .30 : .235), w = h * .9; ve(null, X(x) - w / 2, Y(y) - h, w, h, {k: 3, piv: [.5, 1], rot: g + .16 * Math.sin(t * .42 + i * 3.1), mo: .30 + .08 * Math.sin(t * 1.1 + i * 2.4), mau: [...mauDen(t * .16 + 4 + i * 2.5), 1]}) }
    // từng bóng: thân bóng luôn hiện, tim đèn và quầng sáng tỏ mờ theo nhịp chậm 3 đến 5 giây, đổi màu dần
    const bong = (x, y, z, m, a) => { const px = X(x), py = Y(y), f = z * (.55 + .12 * a); ve(anh.quang, px - z * 3.1, py - z * 3.1, z * 6.2, z * 6.2, {mo: .05 + .62 * a * a, mau: [...m, 1]}); ve(anh.quang, px - z * 1.25, py - z * 1.25, z * 2.5, z * 2.5, {mo: .22 + .78 * a, mau: [...m, 1]}); ve(anh.tim, px - f, py - f, f * 2, f * 2, {mo: .16 + .84 * a, mau: [.42 + .58 * m[0], .42 + .58 * m[1], .42 + .58 * m[2], 1]}) };
    const nhip = v => { const s = .5 + .5 * Math.sin(v); return s * s * (3 - 2 * s) };
    const zd = W * (hep ? .0092 : .0062), zv = W * (hep ? .0090 : .0070);
    for (const [i, [x, y]] of c.day.entries()) bong(x, y, zd * (.92 + .16 * ng(i, 4)), mauDen(i * 1.62 + t * .20 + ng(i, 3) * .5), .10 + .90 * nhip(t * (1.35 + ng(i, 7) * .75) + ng(i, 8) * 6.3));
    for (const [x, y] of c.vom) { const b = Math.round((.76 - y) * 40); bong(x, y, zv, mauDen(t * .24 + b * .22), .16 + .84 * nhip(t * 1.9 - b * .85)) } // sáng đuổi nhau từ chân lên đỉnh vòm
    for (const [i, [x, y]] of c.chan.entries()) bong(x, y, zv * .82, mauDen(t * .24 + 3 + Math.abs(x - .5) * 9), .16 + .84 * nhip(t * 1.7 + (i % 2) * 3.14));
    for (const [i, [x, y, r]] of c.ld.entries()) { const z = r * W, T = t + i * 2.3, b = .62 + .24 * Math.sin(T * 1.7) + .14 * Math.sin(T * 4.3 + 1) * Math.sin(T * 2.6); ve(null, X(x) - z, Y(y) - z * .95, z * 2, z * 1.9, {k: 5, mo: .72, mau: [1, 1, 1, i * 2.3 / 7]}); ve(anh.lua1, X(x) - z * 3.2, Y(y) - z * 2.6, z * 6.4, z * 6.4, {mo: .16 + .24 * b}) }
    for (const [i, [x, y]] of c.dau.entries()) { const b = nhip(t * 2.3 + i * 1.9) * .6 + nhip(t * 5.1 + i) * .4, z = W * (hep ? .10 : .066); ve(anh.lua1, X(x) - z / 2, Y(y) - z / 2, z, z, {mo: .16 + .34 * b}) }
    { const [x, y, w, h] = c.lua, b = .5 + .25 * Math.sin(t * 2.3) + .15 * Math.sin(t * 3.7 + 1) + .1 * Math.sin(t * 6.1 + 2), z = W * w * 7; ve(anh.lua1, X(x) - z / 2, Y(y - h * .42) - z / 2, z, z, {mo: .20 + .16 * b});
      { const fw = W * c.lt[2], fh = fw * 232 / 176, fx = X(c.lt[0]), fy = Y(c.lt[1]); thuong(); // hai lớp lửa lệch nhịp cho dày và không thấy lặp
        ve(anh.lua, fx - fw * .47, fy - fh * .905 * .86, fw * .94, fh * .86, {k: 6, mo: .60, mau: [41, -1, .90, 0]}); ve(anh.lua, fx - fw / 2, fy - fh * .905, fw, fh, {k: 6, mo: 1, mau: [0, 1, 1, 0]}); cong() }
      for (const e of TAN) { // tàn lửa bốc lên, chao theo gió rồi tắt dần
        const k = (e.p + t * e.v) % 1, cao = k * e.c * ih * (hep ? .52 : .66), lech = W * w * (e.x * .55 * (1 - k * .5) + .9 * k * Math.sin(t * .55 + e.l) + .35 * k * gust(t * .8 + e.l)), z = W * (hep ? .0105 : .0062) * e.s * (1 - k * .45);
        ve(anh.tan, X(x) + lech - z / 2, Y(y - h * .45) - cao - z / 2, z, z, {mo: Math.min(1, k * 9) * (1 - k) ** 1.1 * (.62 + .38 * Math.sin(t * 5 + e.l * 3))});
      } }
    thuong();
    const bw = hep ? W * .335 : W * .215, bien = bw * .03, den = (b, uvx, uvy, ph) => { // lồng đèn treo vào đúng điểm trên cành nên nhún theo cành
      const d = b ? 1 - uvx : uvx, k = d ** 1.6, a = b ? anh.mai : anh.dao, x = (b ? W - bw : 0) + uvx * bw + bien * .4 * k * Math.sin(t * .9 - d * 3), y = uvy * bw * a.r + bien * k * (gust(t) * .55 + Math.sin(t * 1.2 - d * 4) * .4), w = bw * .25, h = w * anh.den.r;
      const T = t + ph * 7, bb = .62 + .24 * Math.sin(T * 1.7) + .14 * Math.sin(T * 4.3 + 1) * Math.sin(T * 2.6), rt = .045 * gust(t - .5 + ph) + .015 * Math.sin(t * 1.7 + ph);
      cong(); ve(anh.lua1, x - w * 2.1, y - w * .9, w * 4.2, w * 4.2, {mo: .20 + .30 * bb}); thuong();
      ve(anh.den, x - w / 2, y, w, h, {piv: [.5, 0], rot: rt, mau: AM});
      { const lw = w * .97, lh = w * .84, ly = w * .80; cong(); ve(null, x - lw / 2, y + ly, lw, lh, {k: 5, piv: [.5, -ly / lh], rot: rt, mo: 1, mau: [1, 1, 1, ph]}); thuong() }
    };
    den(0, .125, .20, 0);
    ve(anh.dao, 0, hep ? -4 : -8, bw, bw * anh.dao.r, {gio: bien, t, rung: bw * .0018, luoi: O40, mau: DEM});
    ve(anh.mai, W - bw, hep ? -4 : -8, bw, bw * anh.mai.r, {gio: bien, t: t + .6, ben: 1, rung: bw * .0018, luoi: O40, mau: DEM});
    den(1, .895, .20, 1.4);
    for (const h of HOA) { const p = (h.p + t * h.v) % 1, z = (hep ? 5.5 : 8) * h.s, x = W * (p * 1.15 - .05) + Math.sin(t * .6 + h.y * 20) * 22, y = H * (.10 + h.y * .35 + p * .62) + Math.sin(t * .9 + h.p * 30) * 10, xoay = Math.abs(Math.cos(t * 1.1 + h.p * 40)) * .8 + .2; ve(anh[h.k], x, y, z * xoay, z, {rot: t * .6 + h.p * 30, mo: Math.min(1, p * 8, (1 - p) * 6) * .9, mau: [.78, .70, .74, 1]}) }
    veChu();
  }
  function co() { const r = canh.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, (W < 640 ? [2.5, 2, 1.5] : [2, 1.4, 1])[muc]); cv.width = W * dpr; cv.height = H * dpr; if (chuK) { choChu = true; canh.classList.remove('chukinh', 'logokinh') } clearTimeout(henChu); henChu = setTimeout(dungChu, chuK ? 120 : 0) }
  const it = matchMedia('(prefers-reduced-motion:reduce)');
  function lap(g) {
    id = 0; if (!chay) return;
    if (truoc) { dem++; if (g - truoc > 36) cham++; if (dem === 90) { if (cham > 45 && muc < 2) { muc++; co() } dem = cham = 0 } } // máy yếu: giảm dần độ nét, trên điện thoại vẫn giữ đủ rõ
    truoc = g; if (anh[mq.matches ? 'dt' : 'rong']) khung(g); if (!it.matches) id = requestAnimationFrame(lap);
  }
  const bat = () => { const nen = !document.hidden && thay && W; if (nen && !chay) { chay = true; truoc = 0; id ||= requestAnimationFrame(lap) } else if (!nen) chay = false };
  const tai = n => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = n + '.webp' + PB });
  const TEN = {troi: 'troi-dem', dao: 'canh-dao', mai: 'canh-mai', den: 'long-den', m1: 'may-1', m3: 'may-3', trang: 'trang', ng: 'nguoi', lua: 'lua'};
  const napCanh = async () => { const k = mq.matches ? 'dt' : 'rong'; if (!anh[k]) anh[k] = nap(await tai(CANH[k].anh)) }; // chỉ tải bố cục đang cần
  Promise.all([napCanh(), ...Object.entries(TEN).map(async ([k, n]) => { const i = await tai(n); anh[k] = nap(i, k === 'troi' ? gl.MIRRORED_REPEAT : undefined) })]).then(() => {
    anh.sang = nap(quang([0, '#DCE6FFB0'], [.25, '#AFC4FF50'], [1, '#8FA8FF00']));
    anh.quang = nap(quang([0, '#FFFFFFFF'], [.18, '#FFFFFF9C'], [.45, '#FFFFFF33'], [.75, '#FFFFFF0C'], [1, '#FFFFFF00']));
    anh.tim = nap(quang([0, '#FFFFFFFF'], [.42, '#FFFDF2F2'], [.7, '#FFF4D080'], [1, '#FFE8B000']));
    anh.bong = nap(quang([0, '#240A02E0'], [.55, '#240A0280'], [1, '#240A0200']));
    dungNguoi(); gl.useProgram(pr); gl.uniform1i(u.T, 0); gl.uniform1i(u.N, 1);
    new MutationObserver(() => { clearTimeout(henChu); henChu = setTimeout(dungChu, 60) }).observe(ten, {childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['style']});
    anh.lua1 = nap(quang([0, '#FF9A3CB0'], [.35, '#FF741C55'], [1, '#FF5A0000']));
    anh.tan = nap(quang([0, '#FFF0B8FF'], [.3, '#FFB24AF0'], [.6, '#FF6A1860'], [1, '#FF4A0000']));
    anh.ph = nap(canhHoa('#FBC4D3', '#E77A9B')); anh.pv = nap(canhHoa('#FFE45C', '#F0B400'));
    co(); new ResizeObserver(() => { co(); if (it.matches && W && anh[mq.matches ? 'dt' : 'rong']) khung(performance.now()) }).observe(canh);
    mq.addEventListener('change', () => napCanh().catch(() => {}));
    new IntersectionObserver(e => { thay = e[0].isIntersecting; bat() }).observe(canh);
    document.addEventListener('visibilitychange', bat); it.addEventListener('change', () => { chay = false; bat() }); bat();
  }).catch(() => cv.remove());
};
