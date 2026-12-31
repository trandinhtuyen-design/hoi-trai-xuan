// Cảnh xuân chuyển động: mây trôi, cành hoa và lồng đèn đung đưa theo gió, chim én bay, nắng chiếu.
// Vải lều, rèm và dây cờ lay động theo ban-do-gio.png (vùng nào sáng thì vùng đó bay).
// Vẽ bằng WebGL trên một canvas; tự dừng khi cuộn khỏi banner hoặc khi máy bật "giảm chuyển động".
const PB = new URL(document.currentScript.src).search; // số phiên bản, để ảnh và mã luôn cùng một bản
window.canhXuan = canh => {
  const cv = document.createElement('canvas'); cv.className = 'gio'; canh.querySelector('picture').after(cv);
  const TEN = {dao: 'canh-dao', mai: 'canh-mai', den: 'long-den', en: 'chim-en', m1: 'may-1', m2: 'may-2', m3: 'may-3', nen: 'nen-canh', nui: 'nui', bd: 'bui-dao', bm: 'bui-mai'};
  const TEN_CHO = 'Hội Trại Xuân 2027'; // dòng chữ có trong ảnh chờ
  const tinh = () => { // máy không chạy được cảnh động: giữ nguyên ảnh chờ; tên hội trại đã đổi thì dùng ảnh tĩnh kèm chữ thường
    cv.remove(); canh.classList.remove('chukinh', 'logokinh', 'hien');
    (canh.chuDoi = () => {
      if (canh.classList.contains('tinh') || canh.querySelector('h1').textContent.trim().toLowerCase() === TEN_CHO.toLowerCase()) return;
      const nen = canh.querySelector('.nen'); nen.src = nen.dataset.src; canh.classList.add('tinh');
      for (const [n, c] of [['may-1', 'left:26%;top:30%;width:18%'], ['may-2', 'right:26%;top:16%;width:12%'], ['long-den', 'left:2%;top:18%;width:clamp(38px,6vw,90px)'], ['long-den', 'right:2%;top:16%;width:clamp(38px,6vw,90px)'], ['canh-dao', 'left:0;top:0;width:min(44%,480px)'], ['canh-mai', 'right:0;top:0;width:min(44%,480px)']]) {
        const i = new Image(); i.src = n + '.webp' + PB; i.alt = ''; i.style.cssText = 'position:absolute;' + c; canh.querySelector('picture').after(i);
      }
    })();
  };
  const gl = cv.getContext('webgl2', {premultipliedAlpha: true, antialias: true, powerPreference: 'low-power'});
  if (!gl) return tinh();
  cv.addEventListener('webglcontextlost', tinh);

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
  precision highp float; in vec2 uv,q; out vec4 o; uniform sampler2D T,M,N; uniform float K,t,A,B,Bm; uniform vec2 S,R; uniform vec4 P,C;
  float gust(float t){return sin(t*.9)+.5*sin(t*1.7+1.3)+.3*sin(t*2.9);}
  float hs(float n){return fract(sin(n*91.17+3.1)*43758.5);}
  float nz(float x,float N){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hs(mod(i,N)),hs(mod(i+1.,N)),f);} // nhiễu khép vòng quanh mặt trời
  float tieude(){return 1.-smoothstep(0.,1.,length((q-vec2(R.x*.5,R.y*(R.x<R.y*2.?.53:.23)))/vec2(min(450.,R.x*.65),R.y*(R.x<R.y*2.?.24:.31))));}
  void main(){
    float L=max(R.x*.62,R.y*1.25); vec2 v=q-S; float d=length(v)/L;
    if(K<.5){ vec4 c=texture(T,uv)*A; c.rgb=min(c.rgb*B,vec3(c.a)); // B: bù khi trình duyệt tự giảm sáng ảnh
                                                             // ảnh, được nắng chiếu theo từng đợt
      float n=smoothstep(.1,1.,sin(dot(q,vec2(.82,.57))/L*9.-t*.7));
      c.rgb*=1.+.15*n*exp(-d*.7); c.rgb+=c.a*vec3(1.,.8,.42)*(.06*exp(-d*3.)+.05*n*exp(-d));
      o=vec4(min(c.rgb,vec3(c.a)),c.a);
    }else if(K<1.5){                                       // mặt trời và quầng sáng
      float b=1.+.13*sin(t*.9)+.05*sin(t*2.3),i=1.5*exp(-pow(d/.017,2.))+.80*exp(-d*30./b)+.30*exp(-d*9./b);
      i=min(i,1.); o=vec4(mix(vec3(1.,.84,.45),vec3(1.,.98,.86),smoothstep(.35,1.,i))*i,i*.9);
    }else if(K>7.5){                                       // logo kính vàng sáng, cùng kiểu với web văn nghệ. T: pháp tuyến, độ dày, nét; N: cảnh phía sau; C: rộng, cao, mép trên, chiều cao hình
      vec4 m=texture(T,uv); if(m.a<.004) discard; vec2 n=(m.xy*255.-128.)/127.; float d=m.z; vec2 p=vec2(uv.x,1.-uv.y),k=vec2(C.y/C.x,1.)*n*vec2(1.,-1.);
      vec3 r=vec3(texture(N,p-k*.34).r,texture(N,p-k*.40).g,texture(N,p-k*.46).b); r=vec3(dot(r,vec3(.3,.55,.15)))*vec3(.16,.15,.05); // trời ban ngày rất sáng: chỉ lấy sáng tối, không lấy màu xanh
      float y=clamp((uv.y-C.z)/C.w,0.,1.),l=length(n),L1=C.x/C.y,q1=uv.x*L1+uv.y*.55; y=y<.57?y/.53:(y-.605)/.395;
      vec3 v=mix(vec3(1.,.90,.02),vec3(1.,.83,.0),smoothstep(.10,.60,y)); v=mix(v,vec3(1.,.95,.12),smoothstep(.55,1.,y));
      vec3 c=r*vec3(1.5,1.35,1.15)*(.95-.25*y)+v*mix(.72,.98,y)*(.72+.28*d); c+=vec3(1.,.80,.42)*exp(-pow((y-.90)*4.2,2.))*.30*d;
      float a=dot(n,normalize(vec2(-.50,-.87))),b=dot(n,normalize(vec2(.50,.87))),vm=smoothstep(.34,.80,l); c+=v*.16; c*=1.-.22*smoothstep(.12,.55,l)*(1.-vm); // rãnh tối trong mép cho thấy độ dày
      c=mix(c,vec3(1.,.97,.86),vm*(.40+.58*smoothstep(.15,.85,a)+.42*smoothstep(.55,1.,b)));
      float w=smoothstep(.47,.40,y+.05*sin(uv.x*17.))*smoothstep(.03,.12,y)*smoothstep(.72,.97,d); c+=vec3(1.,.98,.92)*w*(.42-.45*y); // bóng cửa sổ trên mặt kính
      float x=mod(t*.8,L1+8.)-1.5; c+=vec3(1.,.96,.84)*(.42*exp(-pow((q1-x)*2.4,2.))+.28*exp(-pow((q1-x-.62)*6.,2.)))*(.55+.45*l); // vệt sáng lướt chậm
      vec3 h=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+uv.x*2.6+n.x*.4+n.y*.25+t*.03)); c=mix(c,c*(.74+.56*h),vm*.42);
      if(uv.y<.57){ vec2 z=(vec2((uv.x-.5)*L1/C.w,(uv.y-C.z)/C.w-.265))/.262; float R1=length(z); // hình tròn: vòm kính
        c+=vec3(1.,1.,.90)*(.50*smoothstep(.90,.80,length(z*vec2(1.,1.25)+vec2(0.,.22)))*smoothstep(-.02,-.75,z.y)+.30*smoothstep(.70,.88,R1)*smoothstep(.97,.90,R1)*smoothstep(.35,.95,z.y)); }
      c.b*=mix(.80,1.,vm); o=vec4(min(c,1.),1.)*m.a*A;
    }else if(K>5.5){                                       // tiêu đề: khối kính lỏng màu hổ phách. T = pháp tuyến của chữ, N = cảnh phía sau, A = cỡ chữ
      vec4 m=texture(T,uv); float cov=m.b; vec2 n=(m.rg*255.-128.)/127.; float h=length(n);
      n+=(.10*vec2(sin(q.x*.06+t*1.3)+.6*sin(q.y*.11-t*1.7),cos(q.y*.09+q.x*.035+t*1.1)))*smoothstep(0.,.25,cov); // mặt kính gợn như nước
      n/=max(1.,length(n)*1.02); float z=sqrt(max(1.-dot(n,n),0.)); vec2 e=n*A*.30/P.zw,c0=vec2(uv.x,1.-uv.y),k=vec2(-1.,1.);
      vec3 b=vec3(texture(N,c0+e*k*.82).r,texture(N,c0+e*k).g,texture(N,c0+e*k*1.2).b); // khúc xạ, tách màu nhẹ
      float y=clamp((uv.y-.24)/.52,0.,1.); vec3 au=mix(vec3(1.,.90,.50),mix(vec3(1.,.72,.10),vec3(.93,.47,.0),smoothstep(.45,1.,y)),smoothstep(0.,.55,y));
      vec3 l3=clamp((b-.36)*2.1+.44,0.,1.); float l=dot(l3,vec3(.35,.45,.20)); // cảnh phía sau nhìn qua kính màu mật ong: tối thành hổ phách, sáng thành vàng chanh
      vec3 c=mix(mix(vec3(.80,.36,.0),vec3(1.,.70,.06),smoothstep(.0,.45,l)),vec3(1.,.95,.62),smoothstep(.50,1.,l)); c=mix(c,au,.24);
      c+=(l3-l)*vec3(.40,.0,.06); c*=1.06-.16*y;
      vec2 Lp=normalize(S-q); vec3 Ld=normalize(vec3(Lp,.62)),Nn=vec3(n,z);
      c*=1.-vec3(.22,.42,.60)*smoothstep(.35,.80,h)*smoothstep(-.35,.6,-dot(n,Lp)); // mặt khuất nắng sẫm lại cho khối dày
      c+=vec3(1.,.72,.24)*pow(max(-dot(n,Lp),0.),2.2)*smoothstep(1.,.80,h)*1.0; // nắng xuyên qua kính, tụ lại ở mép đối diện
      float qu=q.x-q.y*.55,v0=mod(t*.17,1.7)*(R.x*1.25)-R.x*.12,ve=exp(-pow((qu-v0)/(A*.55),2.)); // vệt sáng lướt ngang chữ
      float g=pow(max(dot(Nn,normalize(Ld+vec3(0.,0.,1.))),0.),70.)*1.1+smoothstep(.20,.0,abs(n.y+.50+.06*sin(t*.9+q.x*.03)))*smoothstep(.5,.1,abs(n.x))*1.0;
      float vi=smoothstep(.84,.97,h)*(.45+.55*smoothstep(-.3,.8,dot(n,Lp))+.35*smoothstep(.5,1.,-dot(n,Lp))); // viền nước sáng quanh nét chữ
      c=mix(c,vec3(1.,.985,.93),clamp((g+vi*.9)+ve*(.14+.6*h),0.,1.));
      c+=(vec3(1.,.15,.45)*smoothstep(.13,.0,abs(h-.62))+vec3(.0,.55,1.)*smoothstep(.13,.0,abs(h-.76)))*.13*(.55+.45*sin(q.x*.05+q.y*.08+t)); // ánh cầu vồng mỏng
      float bg=clamp(texture(T,uv-vec2(0.,A*.055/P.w)).a*.85+.35*m.a,0.,.85)*(1.-cov);
      o=vec4(min(c,1.)*cov+vec3(.01,.05,.16)*bg,cov+bg);
    }else if(K>4.5){                                       // dãy núi: nắng lướt qua sườn núi, dịu bớt sau tiêu đề
      vec4 c=texture(T,uv); float n=smoothstep(.0,1.,sin(dot(q,vec2(.9,.35))/L*6.5-t*.55));
      vec3 m=min(c.rgb*B/max(c.a,.001),1.); m*=.96+.17*n; m+=vec3(1.,.82,.5)*(.05*n+.16*exp(-d*3.2)); m=mix(m,vec3(.05,.24,.47),.42*tieude());
      o=vec4(min(m,1.)*c.a,c.a);
    }else if(K>3.5){                                       // trời
      float y=clamp(uv.y/.36,-1.2,1.); vec3 c=mix(vec3(.035,.29,.66),vec3(.16,.50,.85),clamp(y*1.15+.35,0.,1.)); c=mix(c,vec3(.66,.86,.97),smoothstep(.2,1.,y));
      c=mix(c,vec3(.043,.31,.66),.55*tieude()); o=vec4(c+vec3(1.,.9,.6)*.10*exp(-d*2.5),1.);
    }else if(K>2.5){                                       // lều, giá báo, bãi cỏ (nền trong suốt): cờ, mái lều, rèm cửa bay theo gió
      vec2 z=vec2(1584.,672.),p=uv*z,k0=clamp(uv,0.,1.),m=vec2(k0.x,k0.y*.5); // phía trên ảnh là trời kéo dài
      vec3 w=min(texture(M,m).rgb*Bm,1.); float y=min(texture(M,m+vec2(0.,.5)).r*Bm,1.),G=gust(t-p.x*.0012);
      vec2 e=vec2(0.); float h=p.x*.055;
      e+=w.r*.45*vec2(5.*sin(t*3.3-h)+3.5*G,2.5*sin(t*4.2-h*1.6)-1.5*G); e+=y*vec2(1.5*sin(t*1.2),4.5*(G*.5+.7*sin(t*1.6-p.x*.018)));
      float f=sin(dot(p,vec2(.045,.030))-t*2.3)+.6*sin(dot(p,vec2(.021,-.052))-t*1.7),r=sin(t*1.9-p.x*.03+p.y*.02)+.5*G;
      e+=w.g*vec2(1.5,2.1)*f; e.x+=w.b*4.6*r; e.y+=w.b*1.3*sin(t*2.4+p.x*.05);
      vec4 a=texture(T,(p-e)/z); vec3 c=min(a.rgb*B,vec3(a.a)); if(uv.y<0.)a=vec4(c=vec3(0.),0.); c*=1.+w.g*(.04*f+.02*G)+w.b*.09*sin(p.x*.13-t*2.6+p.y*.03)+w.r*.10*sin(t*3.3-h+1.);
      c*=.98+.09*smoothstep(.0,1.,sin(dot(q,vec2(.9,.35))/L*6.5-t*.55));
      vec2 kk=texture(M,clamp((p-e)/z,0.,1.)*vec2(1.,.5)+vec2(0.,.5)).gb*Bm; float kg=kk.x,vk=kk.y,x=p.x-p.y*.6,v0=mod(t*150.,2500.)-500.; // kg: bảng, bánh chưng thủy tinh; vk: viền kính trên lều vải
      float la=exp(-pow((x-v0)/46.,2.))+.55*exp(-pow((x-v0+110.)/18.,2.)),mn=min(c.r,min(c.g,c.b*1.15)),ne=.5+.5*sin(t*1.5+p.x*.045+p.y*.07);
      float go=kg*smoothstep(.45,.95,mn)*.8+vk*smoothstep(.38,.80,mn)*1.25; // chỉ gờ kính vốn đã sáng mới lấp lánh, mặt vải giữ nguyên
      c+=a.a*vec3(1.,.97,.90)*(kg*la*.10+go*(la*.34+.22*ne*ne*ne)); c+=a.a*vk*smoothstep(.38,.8,mn)*.16*vec3(sin(p.x*.09+p.y*.05+t),sin(p.x*.09+p.y*.05+t+2.1),sin(p.x*.09+p.y*.05+t+4.2)); // ánh cầu vồng mảnh trong viền kính
      o=vec4(clamp(c,vec3(0.),vec3(a.a)),a.a);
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
  const u = Object.fromEntries('P U W G R T M N K t A S C B Bm'.split(' ').map(n => [n, gl.getUniformLocation(pr, n)]));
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
    return {x, r: src.height / src.width, b: src.tagName === 'IMG' && window.SANG?.gl || 1} };
  const canhHoa = (a, b) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const m = g.createRadialGradient(32, 50, 2, 32, 30, 32); m.addColorStop(0, b); m.addColorStop(1, a); g.fillStyle = m; g.beginPath(); g.moveTo(32, 60); g.bezierCurveTo(4, 44, 8, 8, 30, 8); g.lineTo(32, 13); g.lineTo(34, 8); g.bezierCurveTo(56, 8, 60, 44, 32, 60); g.fill(); return c };

  let W, H, dpr, chay = false, thay = true, id, t0 = performance.now(), cham = 0, dem = 0, muc = 0, truoc = 0;
  const gust = t => Math.sin(t * .9) + .5 * Math.sin(t * 1.7 + 1.3) + .3 * Math.sin(t * 2.9);
  const ve = (tx, x, y, w, h, {uv = [0, 0, 1, 1], piv = [.5, .5], rot = 0, gio = 0, ben = 0, rung = 0, t = 0, mo = 1, luoi: o = O1, k = 0, mau = [1, 1, 0, 1]} = {}) => {
    gl.uniform4f(u.P, x, y, w, h); gl.uniform4fv(u.U, uv); gl.uniform4f(u.W, gio, t, ben, rung); gl.uniform3f(u.G, piv[0], piv[1], rot); gl.uniform1f(u.A, mo); gl.uniform1f(u.K, k); gl.uniform4fv(u.C, mau); gl.uniform1f(u.B, tx?.b || 1);
    if (tx) gl.bindTexture(gl.TEXTURE_2D, tx.x); gl.bindVertexArray(o.vao); gl.drawArrays(gl.TRIANGLES, 0, o.n);
  };
  const MAY = [['m1', .17, .06, .30, 7], ['m2', .12, .02, .70, 11], ['m3', .10, .10, .52, 9], ['m2', .08, .11, .08, 6], ['m3', .13, .01, .02, 13]]; // mây sau núi
  const SUONG = [['m1', .52, .46, .0, 9], ['m3', .46, .54, .45, 6], ['m1', .40, .38, .75, 12]]; // sương mỏng trôi ngang sườn núi
  const BUI = Array.from({length: 18}, (_, i) => ({a: .25 + (i * .618 % 1) * 2.3, r: .16 + (i * .377 % 1) * .8, p: i * 2.4, s: .6 + (i % 4) * .28})); // bụi nắng lấp lánh
  // Hai đàn én bay cao và xa, nối nhau lướt ngang trời, vừa bay vừa chao lượn; mỗi con lệch nhịp một chút
  const EN = Array.from({length: 13}, (_, i) => { const xa = i > 7, k = xa ? i - 8 : i;
    return {d: xa ? .52 : 0, xa, x: [0, -.035, .03, -.07, .012, -.02, -.105, -.055][k], y: [0, .05, .07, .02, -.045, .11, .06, -.03][k], p: i * 1.9, s: (xa ? .66 : 1) * [1, .86, .92, .78, .74, .84, .7, .72][k]} });
  const duongEn = (e, t) => { const hep = W < 640, k = (t / 34 + e.d + .28) % 1;
    return [W * (-.16 + 1.36 * k + e.x * (hep ? 1.7 : 1) + .012 * Math.sin(t * .8 + e.p)), H * ((hep ? .33 : .13) + (e.xa ? -.03 : 0) + (hep ? .04 : .055) * Math.sin(k * 15 + e.x * 9 + (e.xa ? 2 : 0)) + e.y * (hep ? .6 : .85) + .014 * Math.sin(t * 1.1 + e.p * 1.7))] };
  const CANH = Array.from({length: 14}, (_, i) => ({p: (i * .377) % 1, y: (i * .618) % 1, s: .7 + (i % 4) * .18, v: .035 + (i % 5) * .008, k: i % 2 ? 'pv' : 'ph'}));

  /* Tiêu đề kính lỏng: lấy đúng chữ, cỡ chữ và vị trí của thẻ h1, dựng thành khối có bề mặt cong */
  const h1 = canh.querySelector('h1'), lg = canh.querySelector('.logo'); let khoi = [], chuMoi = true;
  const cach = (f, w, h) => { // khoảng cách từ mỗi điểm trong chữ ra mép chữ
    const n = Math.max(w, h), v = new Int32Array(n), z = new Float32Array(n + 1), g = new Float32Array(n);
    const mot = (o, b, m) => { for (let i = 0; i < m; i++) g[i] = f[o + i * b]; let k = 0; v[0] = 0; z[0] = -1e9; z[1] = 1e9;
      for (let i = 1; i < m; i++) { let s; while ((s = (g[i] + i * i - g[v[k]] - v[k] * v[k]) / (2 * i - 2 * v[k])) <= z[k]) k--; v[++k] = i; z[k] = s; z[k + 1] = 1e9 }
      k = 0; for (let i = 0; i < m; i++) { while (z[k + 1] < i) k++; f[o + i * b] = (i - v[k]) ** 2 + g[v[k]] } };
    for (let x = 0; x < w; x++) mot(x, w, h); for (let y = 0; y < h; y++) mot(y * w, 1, w);
  };
  const nhoe = (a, w, h, r) => { r = Math.max(1, Math.round(r)); const b = new Float32Array(a.length); for (let l = 0; l < 2; l++) { // làm mờ bằng tổng trượt
    for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { if (x + r < w) s += a[y * w + x + r]; if (x - r > 0) s -= a[y * w + x - r - 1]; if (x >= 0) b[y * w + x] = s / (2 * r + 1) } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { if (y + r < h) s += b[(y + r) * w + x]; if (y - r > 0) s -= b[(y - r - 1) * w + x]; if (y >= 0) a[y * w + x] = s / (2 * r + 1) } } } return a };
  const dungKhoi = (x0, y0, w, h, k, co, be, kieu, to) => { // to(g): vẽ hình trắng lên canvas; hình đó thành khối kính bo tròn, be = bề rộng phần cong
    const c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently: true}); c.width = w; c.height = h; g.fillStyle = '#fff'; to(g);
    const px = g.getImageData(0, 0, w, h).data, N = w * h, cov = new Float32Array(N), f = new Float32Array(N);
    for (let i = 0; i < N; i++) { cov[i] = px[i * 4 + 3] / 255; f[i] = cov[i] > .5 ? 1e8 : 0 } cach(f, w, h);
    for (let i = 0; i < N; i++) { const u = 1 - Math.min(1, Math.max(0, Math.sqrt(f[i]) - .5 + (cov[i] > .5 ? cov[i] - .5 : 0)) / be); f[i] = Math.sqrt(1 - u * u) } nhoe(f, w, h, be * .20);
    const bong = nhoe(cov.slice(), w, h, co * k * .06), ra = new Uint8Array(N * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, a = (f[y * w + Math.max(0, x - 1)] - f[y * w + Math.min(w - 1, x + 1)]) * be * .5, b = (f[Math.max(0, y - 1) * w + x] - f[Math.min(h - 1, y + 1) * w + x]) * be * .5, l = Math.hypot(a, b, .36);
      ra[i * 4] = 128 + a / l * 127; ra[i * 4 + 1] = 128 + b / l * 127; ra[i * 4 + 2] = cov[i] * 255; ra[i * 4 + 3] = Math.min(1, bong[i] * 1.5) * 255 }
    const tao = d => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return x };
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); const x = tao(ra); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    khoi.push({x, n: tao(null), px: x0, py: y0, w, h, k, co, kieu});
  };
  const dungLogo = (v, g0, D) => { // logo: mặt kính bo cong và bóng đổ
    const z = v.height, vien = Math.ceil(z * .16 * D), lw = Math.round(v.width * D), lh = Math.round(z * D), w = lw + vien * 2, h = lh + vien * 2, c = document.createElement('canvas'); c.width = w; c.height = h;
    const l = c.getContext('2d', {willReadFrequently: true}); l.imageSmoothingQuality = 'high'; l.drawImage(lg, vien, vien, lw, lh);
    const p = l.getImageData(0, 0, w, h).data, N = w * h, cao = new Float32Array(N), day = Math.max(2.2, z * .036 * D), e = new Uint8Array(N * 4); for (let i = 0; i < N; i++) cao[i] = p[i * 4 + 3] > 127 ? 1e8 : 0; cach(cao, w, h);
    for (let i = 0; i < N; i++) { const u = 1 - Math.min(1, Math.max(0, Math.sqrt(cao[i]) - .5 + Math.max(0, p[i * 4 + 3] / 255 - .5)) / day); cao[i] = Math.sqrt(1 - u * u) } nhoe(cao, w, h, 1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let nx = -(cao[y * w + Math.min(w - 1, x + 1)] - cao[y * w + Math.max(0, x - 1)]) * day * .62, ny = -(cao[Math.min(h - 1, y + 1) * w + x] - cao[Math.max(0, y - 1) * w + x]) * day * .62; const q = Math.max(1, Math.hypot(nx, ny)); e[i * 4] = 128 + nx / q * 127; e[i * 4 + 1] = 128 + ny / q * 127; e[i * 4 + 2] = cao[i] * 255; e[i * 4 + 3] = p[i * 4 + 3] }
    const b = document.createElement('canvas'); b.width = w; b.height = h; const s = b.getContext('2d'); s.shadowColor = '#000'; for (const [bl, dy] of [[z * .10, z * .035], [z * .03, z * .015]]) { s.globalAlpha = .62; s.shadowBlur = bl * D; s.shadowOffsetY = dy * D; s.drawImage(c, 0, 0) }
    s.globalAlpha = 1; s.shadowColor = 'transparent'; s.globalCompositeOperation = 'source-in'; s.fillStyle = '#021a3c'; s.fillRect(0, 0, w, h);
    const tao = (d, nd) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); if (nd) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nd); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); for (const [a, q] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, q); return x };
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); const x = tao(e); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    khoi.push({x, n: tao(null), bong: tao(null, b), px: Math.round((v.left - g0.left) * D) - vien, py: Math.round((v.top - g0.top) * D) - vien, w, h, k: D, co: 1, kieu: 8, mau: [w, h, vien / h, lh / h]});
  };
  const dungChu = () => {
    chuMoi = false; for (const c of khoi) { gl.deleteTexture(c.x); gl.deleteTexture(c.n); if (c.bong) gl.deleteTexture(c.bong) } khoi = []; canh.classList.remove('chukinh', 'logokinh');
    const g0 = canh.getBoundingClientRect(), k = cv.width / W, st = getComputedStyle(h1), co = parseFloat(st.fontSize), chuoi = h1.textContent.trim().toLocaleUpperCase('vi');
    if (lg?.complete && lg.naturalWidth) { const v = lg.getBoundingClientRect(), z = v.height; if (z) { dungLogo(v, g0, k); canh.classList.add('logokinh') } }
    if (!chuoi || !co) return;
    const r = document.createRange(), moc = document.createElement('span'); r.selectNodeContents(h1); const hop = r.getBoundingClientRect();
    moc.style.cssText = 'display:inline-block;width:0;height:0'; h1.append(moc); const day = moc.getBoundingClientRect().bottom - g0.top; moc.remove();
    const le = co * .34, x0 = Math.floor((hop.left - g0.left - le) * k), y0 = Math.floor((day - co * 1.22) * k);
    dungKhoi(x0, y0, Math.ceil((hop.width + le * 2) * k), Math.ceil(co * 1.68 * k), k, co, co * k * .088, 6, g => {
      const phong = z => g.font = `${st.fontWeight} ${z}px ${st.fontFamily}`; phong(co * k); phong(co * k * hop.width * k / g.measureText(chuoi).width); // khớp đúng bề ngang chữ thật, kể cả khi máy phóng to chữ
      g.fillText(chuoi, (hop.left - g0.left) * k - x0, day * k - y0) });
    canh.classList.add('chukinh'); // chữ thường ẩn đi, chỉ khi khối kính đã dựng xong
  };
  const veChu = () => {
    if (chuMoi) dungChu();
    for (const c of khoi) { const {px, py, w, h, k} = c; if (c.bong) ve({x: c.bong}, px / k, py / k, w / k, h / k, {mo: .9});
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, c.n); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, px, cv.height - py - h, w, h); gl.activeTexture(gl.TEXTURE0); // chụp cảnh ngay phía sau
      ve(c, px / k, py / k, w / k, h / k, {k: c.kieu, mo: c.co, mau: c.mau || [1, 1, 0, 1]}) }
  };

  function khung(gio) {
    const t = it.matches ? 4 : (gio - t0) / 1000 + 4, hep = W < 640; // giây thứ 4 là khung hình trong ảnh chờ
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
    veChu();
  }
  function co() { const r = canh.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, (W < 640 ? [3, 2.2, 1.8] : [2, 1.4, 1])[muc]); cv.width = W * dpr; cv.height = H * dpr; chuMoi = true }
  const it = matchMedia('(prefers-reduced-motion:reduce)');
  let moDau = 0;
  function lap(g) {
    id = 0; if (!chay) return;
    if (truoc) { dem++; if (g - truoc > 36) cham++; if (dem === 90) { if (cham > 45 && muc < 2) { muc++; co() } dem = cham = 0 } } // máy yếu: giảm dần độ nét, trên điện thoại vẫn giữ đủ rõ
    if (moDau < 3) { moDau++; t0 = g; if (moDau === 3) canh.classList.add('hien') } // vài khung đầu máy còn khựng: đứng ở khung của ảnh chờ rồi mới chuyển động
    truoc = g; khung(g); if (it.matches) canh.classList.add('hien'); else id = requestAnimationFrame(lap);
  }
  const bat = () => { const nen = !document.hidden && thay && W; if (nen && !chay) { chay = true; truoc = 0; id ||= requestAnimationFrame(lap) } else if (!nen) chay = false };
  Promise.all(Object.entries(TEN).map(([k, n]) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok([k, i]); i.onerror = ko; i.src = n + '.webp' + PB }))).then(async ds => {
    await window.CHO_SANG; gl.uniform1f(u.Bm, window.SANG?.gl || 1);
    for (const [k, i] of ds) anh[k] = nap(i);
    const bd = new Image(); bd.src = 'ban-do-gio.png' + PB; await bd.decode(); gl.activeTexture(gl.TEXTURE1); nap(bd); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.M, 1); gl.uniform1i(u.N, 2);
    { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 32; const m = g.createRadialGradient(16, 16, 0, 16, 16, 16); m.addColorStop(0, '#FFFBE6'); m.addColorStop(.25, '#FFEFAECC'); m.addColorStop(1, '#FFE08A00'); g.fillStyle = m; g.fillRect(0, 0, 32, 32); anh.bui = nap(c) }
    anh.ph = nap(canhHoa('#FBC4D3', '#E77A9B')); anh.pv = nap(canhHoa('#FFE45C', '#F0B400'));
    canh.chuDoi = () => { chuMoi = true; if (it.matches && W) khung(performance.now()) }; await document.fonts?.load('800 40px Phudu', h1.textContent).catch(() => 0); await document.fonts?.ready; if (lg && !lg.complete) lg.addEventListener('load', canh.chuDoi);
    co(); new ResizeObserver(() => { co(); if (it.matches && W) khung(performance.now()) }).observe(canh);
    new IntersectionObserver(e => { thay = e[0].isIntersecting; bat() }).observe(canh);
    document.addEventListener('visibilitychange', bat); it.addEventListener('change', () => { chay = false; bat() }); bat();
  }).catch(tinh);
};
