// Đêm hội trại chuyển động: trời sao trôi chậm, mây mỏng, lửa trại cháy có tàn lửa bay.
// Gió: rèm nhung gợn sóng, dây đèn, cây, vải lều, cành hoa, lồng đèn và ngọn lửa cùng lay theo một luồng gió từ trái sang.
// Sân khấu mộc: khung chữ nhật bằng tre, vách và sàn ván gỗ, phông màn nhung xanh ĐMX liền một tấm; ánh sáng chỉ từ các dây bóng đèn vàng ấm giăng ngang phông, sáng lan dần theo nhịp từ hai cột vào giữa; lồng đèn có ngọn lửa bên trong.
// Chữ DMX là ảnh hộp đèn nét cao đặt trên cảnh; cảnh động chỉ vẽ quầng sáng của chữ.
// Vẽ bằng WebGL trên một canvas; tự dừng khi cuộn khỏi banner hoặc khi máy bật "giảm chuyển động".
const PB = new URL(document.currentScript.src).search; // số phiên bản, để ảnh và mã luôn cùng một bản
window.canhXuan = canh => {
  const cv = document.createElement('canvas'); cv.className = 'gio'; canh.querySelector('picture').after(cv);
  // Hai bố cục: máy tính và điện thoại. Tọa độ tính theo tỷ lệ của ảnh; r = cao / rộng
  // day: dây đèn, san: [mép trái, mép trên, tỷ lệ] của ảnh sân khấu, ld: lồng đèn dưới cỏ, dau: đèn dầu trong lều
  const CANH = {
    rong: {anh: 'canh-rong', r: .47, lua: [.182, .918, .050, .30], lt: [.1825, .915, .166], trang: [.715, .088, .034], san: /*rong*/[0.04, 0.0907447, 0.00046, 0.00045],
      ld: [[1402 / 1600, 668 / 752, .0235], [1217 / 1600, 708 / 752, .0195], [1465 / 1600, 708 / 752, .021]], dau: [[.0488, .725], [.2006, .725], [.8075, .727], [.953, .726]],
      day: /*drong*/[[0.0069,0.5093,1.0],[0.0275,0.496,0.88],[0.0481,0.4787,0.5],[0.0769,0.4867,0.37],[0.0944,0.508,0.68],[0.1138,0.5279,0.9],[0.1388,0.5439,1.0],[0.1631,0.5505,0.87],[0.1806,0.5492,0.65],[0.1975,0.5399,0.34],[0.8094,0.5412,0.32],[0.8263,0.5519,0.65],[0.8431,0.5545,0.87],[0.8712,0.5452,1.0],[0.8956,0.5279,0.86],[0.9113,0.512,0.66],[0.9269,0.4934,0.38],[0.9544,0.488,0.49],[0.9769,0.5053,0.91],[0.9925,0.5133,1.0],[0.309,0.5255,0.41],[0.2875,0.5404,0.85],[0.2655,0.5479,1.0],[0.2435,0.5457,0.85],[0.222,0.5351,0.41],[0.69,0.5255,0.34],[0.714,0.5426,0.82],[0.738,0.5489,1.0],[0.762,0.5457,0.85],[0.786,0.533,0.4]]},
    dt: {anh: 'canh-dt', r: 1049 / 1262, lua: [.168, .902, .070, .215], lt: [.1685, .897, .208], trang: [.655, .055, .046], san: /*dt*/[-0.114897, 0.219423, 0.000614105, 0.000614105],
      ld: [[1124 / 1262, 896 / 1049, .0295], [938 / 1262, 930 / 1049, .0255], [1186 / 1262, 933 / 1049, .027]], dau: [[.0959, .7005], [.896, .7005]],
      day: /*ddt*/[[0.0,0.571,0.98],[0.0293,0.5663,0.97],[0.0547,0.5539,0.79],[0.08,0.5386,0.46],[0.9113,0.5357,0.36],[0.9358,0.55,0.71],[0.9572,0.5596,0.91],[0.9826,0.5672,1.0],[0.2441,0.5539,0.3],[0.2124,0.5643,0.81],[0.1807,0.5634,1.0],[0.1482,0.552,0.85],[0.1165,0.531,0.4],[0.7528,0.5539,0.24],[0.7845,0.5634,0.78],[0.8162,0.5634,1.0],[0.8479,0.552,0.87],[0.8796,0.531,0.41]]}
  };
  // bóng đèn giăng trên phông, hai cột tre và mép sàn, tọa độ theo khung 2000 x 940: [x, y, nhóm (3 = mép sàn), trễ nhịp: 0 ở giữa, lớn dần ra hai cột]
  const BONG = [[624,435,0,0.88,0.0], [637,603,0,1.29,0.0], [638,515,0,1.08,0.0], [638,654,0,1.41,0.0], [639,471,0,0.97,0.0], [641,391,0,0.78,0.0], [641,428,0,0.87,0.0], [661,416,0,0.61,0.0], [692,394,0,0.56,0.0], [722,370,0,0.5,0.0], [746,382,0,0.46,0.0], [766,405,0,0.42,0.07], [787,374,0,0.38,0.0], [796,386,0,0.37,0.0], [797,406,0,0.37,0.1], [799,430,0,0.36,0.35], [829,380,0,0.31,0.0], [836,452,0,0.3,0.56], [836,399,0,0.3,0.06], [836,424,0,0.3,0.34], [873,382,0,0.23,0.0], [875,469,0,0.23,0.64], [875,439,0,0.23,0.58], [876,410,0,0.22,0.2], [915,382,0,0.15,0.0], [915,483,0,0.15,0.7], [916,449,0,0.15,0.7], [917,418,0,0.15,0.34], [958,455,0,0.08,0.74], [958,491,0,0.08,0.74], [959,378,0,0.07,0.0], [959,423,0,0.07,0.45], [1001,494,0,0.0,0.75], [1001,425,0,0.0,0.48], [1001,457,0,0.0,0.75], [1001,373,0,0.0,0.0], [1042,423,0,0.08,0.45], [1043,379,0,0.08,0.0], [1043,455,0,0.08,0.74], [1043,491,0,0.08,0.74], [1084,448,0,0.15,0.69], [1084,418,0,0.15,0.34], [1085,483,0,0.15,0.7], [1086,382,0,0.16,0.0], [1125,410,0,0.23,0.2], [1125,439,0,0.23,0.58], [1126,470,0,0.23,0.64], [1129,382,0,0.23,0.0], [1165,452,0,0.3,0.56], [1165,424,0,0.3,0.34], [1165,399,0,0.3,0.06], [1172,379,0,0.31,0.0], [1201,429,0,0.36,0.34], [1204,407,0,0.37,0.11], [1204,385,0,0.37,0.0], [1215,374,0,0.39,0.0], [1234,405,0,0.42,0.07], [1255,382,0,0.46,0.0], [1278,369,0,0.5,0.0], [1308,394,0,0.56,0.0], [1340,417,0,0.61,0.0], [1359,389,0,0.77,0.0], [1359,428,0,0.87,0.0], [1360,471,0,0.97,0.0], [1361,607,0,1.3,0.0], [1361,654,0,1.41,0.0], [1362,561,0,1.19,0.0], [1376,436,0,0.89,0.0], [510,758,3,1.92,0.0], [551,762,3,1.8,0.0], [592,763,3,1.68,0.0], [634,764,3,1.55,0.0], [675,765,3,1.42,0.0], [718,764,3,1.29,0.0], [759,762,3,1.17,0.0], [801,758,3,1.04,0.0], [1198,759,3,1.04,0.0], [1239,762,3,1.16,0.0], [1281,764,3,1.29,0.0], [1324,765,3,1.42,0.0], [1365,765,3,1.55,0.0], [1407,764,3,1.67,0.0], [1447,762,3,1.79,0.0], [1488,759,3,1.92,0.0]];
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
  precision highp float; in vec2 uv,q; out vec4 o; uniform sampler2D T,N,M,Y; uniform float K,t,A; uniform vec2 R; uniform vec4 L,C; uniform vec3 V[9];
  float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return .55*nz(p)+.28*nz(p*2.03+7.1)+.17*nz(p*4.1+3.7);}
  float bap(){return .5+.5*(.5*sin(t*2.3)+.3*sin(t*3.7+1.)+.2*sin(t*6.1+2.));} // lửa sáng tối bập bùng
  float nhip(float h,float i){float s=.5+.5*sin(t*1.15+h*5.2+i*1.7);return s*s*(3.-2.*s);} // nhịp sáng của dây đèn: h = 0 ở đỉnh, 1 ở chân khung
  float gust(float t){return sin(t*.6)+.5*sin(t*1.1+1.3)+.3*sin(t*1.9);}
  // cảnh trại có gió. Y: chỗ nào lay và lay bao nhiêu; M: nửa trên là vải nhung sạch, nửa dưới là phần vải nhìn thấy. V[0].x: độ mạnh
  vec4 canh(vec2 u,vec2 p){
    vec2 z=vec2(textureSize(T,0)); float a=u.x*9.,w=texture(Y,u).r;
    vec2 d=w*V[0].x*vec2(.0034*(.55*gust(t-u.x*2.2)+.45*sin(t*1.7-a*1.3)),.0014*sin(t*1.45-a)*z.x/z.y); vec4 c=texture(T,u-d);
    vec2 m=(p-vec2(712.,372.))/vec2(576.,334.),m0=clamp(m-d*R.x*vec2(1./C.y,z.y/z.x/C.w)/vec2(576.,334.),.004,.996); // m0: điểm vải gốc đang hiện ở đây
    if(m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.){                                                                     // rèm: treo cố định ở xà tre, càng xuống dưới càng đu đưa
      float s=texture(M,vec2(m0.x,.5+m0.y*.5)).g; if(s>.01){
        float h=pow(m.y,1.25),f=p.x*.0145-t*1.25+m.y*1.3,g=p.x*.031-t*1.9-m.y*.9+1.7,q=gust(t-1.1-m.y*.35);
        vec2 k=h*V[0].y*vec2(8.*sin(f)+3.5*sin(g)+7.*q,-2.5-2.5*sin(f+.6)); float sg=1.+h*(.26*cos(f)+.13*cos(g));
        vec2 b=clamp(m-k/vec2(576.,334.),.004,.996); vec3 r=texture(M,vec2(b.x,b.y*.5)).rgb*sg-texture(M,vec2(m0.x,m0.y*.5)).rgb; c.rgb=max(c.rgb+r*s*c.a,0.);
      }
    }
    return c;
  }
  void main(){
    if(K<.5){ vec4 c=texture(T,uv)*A; c.rgb*=mix(vec3(1.),C.rgb,C.a); o=c;  // ảnh rời, nhuộm màu đêm
    }else if(K>12.5){                                      // cành hoa trong đêm có lồng đèn bên cạnh. V[0]: tâm lồng đèn và tầm chiếu (px), V[1].x: đèn đang sáng cỡ nào
      vec4 c=texture(T,uv,-.6); if(c.a<.004){ o=vec4(0.); return; }
      vec4 m=textureLod(T,uv,log2(float(textureSize(T,0).x)/260.)); vec3 a=c.rgb/c.a,b=m.rgb/max(m.a,.05); a=clamp(a+(a-b)*.30*smoothstep(.5,1.,m.a),0.,1.); // giữ rõ gân cánh và nhụy
      a=pow(a,vec3(2.2)); vec2 v=V[0].xy-q; float r=length(v)/V[0].z; v/=max(length(v),1.);
      #define DAY(d) textureLod(T,uv+d,5.).a
      vec2 n=vec2(DAY(vec2(-.05,0.))-DAY(vec2(.05,0.)),DAY(vec2(0.,-.06))-DAY(vec2(0.,.06)));                              // chỉ xét cả chùm hoa quay về đâu, không đắp khối từng cánh
      float xa=V[1].x/(1.+r*r*9.)*smoothstep(1.35,.25,r),huong=clamp(1.-.75*dot(n,v),.45,1.6);
      vec3 l=vec3(.25,.255,.35)+mix(vec3(1.,.60,.30),vec3(1.,.80,.56),exp(-r*4.))*xa*huong*2.35;                              // trăng đêm dịu mát + ánh đèn ấm
      a*=l; a=a*(1.+a*.12)/(1.+a*.45); o=vec4(pow(a,vec3(.4545))*c.a,c.a)*A;
    }else if(K<1.5){                                       // trời sao: quay thật chậm quanh một điểm dưới chân trời
      float g=.16*sin(t*.016); vec2 z=q/R.x-vec2(.5,.95),v=vec2(z.x*cos(g)-z.y*sin(g),z.x*sin(g)+z.y*cos(g));
      vec2 w=(v+vec2(.5,.95)+vec2(.30+.05*sin(t*.011),.26))/vec2(1.62,1.08);
      vec3 b=textureLod(T,w,4.5).rgb,h=max(texture(T,w,-.4).rgb-b*.9,0.);
      float l=.45+1.0*nz(w*vec2(150.,100.)+t*.32);          // từng vì sao tỏ mờ lệch nhịp nhau
      vec3 c=b*vec3(.52,.68,.92)+h*l*1.4; float y=q.y/R.x; c+=vec3(.012,.035,.10)*smoothstep(.0,.30,y); c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),.30)*vec3(.80,.82,.78);
      o=vec4(c,1.);
    }else if(K<2.5){                                       // cảnh trại, trời để trong suốt
      vec2 p=uv; float r=R.y/R.x; 
      vec4 c=canh(p,vec2((q.x-C.x)/C.y,(q.y-C.z)/C.w)); float B=bap(),dd=length(vec2(uv.x-L.x,(uv.y-L.y+.06)*r));
      float am=smoothstep(.05,.45,c.r-c.b*.6); c.rgb*=1.+(B-.5)*(.38*exp(-dd*9.))*(.35+.65*am); // ánh lửa hắt lên cỏ, lều
      vec2 th=vec2((uv.x-L.x)/L.z,(uv.y-L.y+.012)/.055); float hg=exp(-dot(th,th)*.9)*smoothstep(.30,.75,c.r-c.b); // than hồng thở chậm theo từng vùng
      c.rgb*=1.+hg*(.85*nz(vec2(uv.x*150.,uv.y*110.)+t*vec2(.25,.55))-.22+.30*(B-.5));
      o=vec4(min(c.rgb,1.)*1.,c.a);
    }else if(K>8.5){                                       // sân khấu: ánh dây bóng đèn hắt lên tre, ván gỗ và vải nhung, sáng cùng nhịp với từng bóng
      vec2 p=vec2((q.x-C.x)/C.y,(q.y-C.z)/C.w); vec4 c=canh(uv,p); float g=dot(c.rgb,vec3(.3,.55,.15)),k=0.;
      float X=abs(p.x-1000.),U=min(X/285.,1.),day0=498.-92.*U*U;                                                                   // đường võng của dây đèn thấp nhất trên phông
      float tr=smoothstep(418.,392.,X)*smoothstep(338.,350.,p.y),d=max(p.y-day0,0.);                                                // trong lòng khung
      k+=tr*exp(-d*d/5200.)*(.12+.88*nhip(X/415.*.75,0.));                                                                           // ánh các dây giăng ngang đổ xuống phông và vách
      float z0=X-369.; k+=exp(-z0*z0/(z0<0.?1500.:300.))*smoothstep(325.,380.,p.y)*smoothstep(712.,690.,p.y)*(.10+.75*nhip(.75+(p.y-380.)/330.*.8,0.)); // bóng dọc hai cột
      float n=abs(p.x-1000.)-185.,l=smoothstep(0.,30.,n)*exp(-pow((p.y-762.)/26.,2.))*(.35+.65*nhip(1.+n/330.,3.));                  // hàng bóng ở mép sàn
      float v=smoothstep(.0,.10,c.g-c.r)*smoothstep(284.,276.,X)*smoothstep(374.,384.,p.y)*smoothstep(706.,692.,p.y),w=.5+.5*sin(p.x*.026+.7*sin(p.y*.009-t*.21)+t*.30); // nhung: ánh mượt lướt chậm trên mặt vải
      vec3 m=mix(vec3(1.,.62,.24),c.rgb/max(g,.05),.35+.40*v); vec3 r=m*(k*.34*(1.-.45*v)+l*.30)*(.10+g)+v*c.rgb*(.06+.24*w*w)*vec3(.7,1.,1.08);
      vec2 e=smoothstep(vec2(495.,240.),vec2(520.,262.),p)*smoothstep(vec2(1505.,800.),vec2(1486.,784.),p); o=vec4(max(r,0.)*e.x*e.y*c.a*A,0.);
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
      float h=clamp((.905-uv.y)/.86,0.,1.1),ng=uv.x-(C.w+.014*sin(t*3.3-h*4.5))*pow(h,1.15),x=C.y>0.?ng:1.-ng,k=mod(t*30.+C.x,96.),i0=floor(k),fr=k-i0,dy=(3.6+7.4*pow(h,.8))/422.;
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
    }else o=vec4(0.);
  }`;
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const u = Object.fromEntries('P U W G R T K t A L C N V M Y'.split(' ').map(n => [n, gl.getUniformLocation(pr, n)]));
  const luoi = (n, m) => { // lưới tam giác, cành hoa cần nhiều ô để uốn mềm
    const p = []; for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) for (const [i, j] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]) p.push((x + i) / n, (y + j) / m);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); return {vao, n: p.length / 2};
  };
  const O1 = luoi(1, 1), O40 = luoi(40, 30);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const anh = {};
  // Samsung Internet ở chế độ tối làm tối 30% mọi <img> đưa thẳng vào WebGL; vẽ qua canvas trước thì giữ nguyên màu
  const nguyen = i => { if (!window.EPTOI || !(i instanceof HTMLImageElement)) return i; const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); return c };
  const nap = (src, cuon = gl.CLAMP_TO_EDGE) => { src = nguyen(src); const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, cuon], [gl.TEXTURE_WRAP_T, cuon]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return {x, r: src.height / src.width, kt: [src.width, src.height]} };
  const quang = (...m) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const s = g.createRadialGradient(32, 32, 0, 32, 32, 32); m.forEach(([a, b]) => s.addColorStop(a, b)); g.fillStyle = s; g.fillRect(0, 0, 64, 64); return c };
  const canhHoa = (a, b) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const m = g.createRadialGradient(32, 50, 2, 32, 30, 32); m.addColorStop(0, b); m.addColorStop(1, a); g.fillStyle = m; g.beginPath(); g.moveTo(32, 60); g.bezierCurveTo(4, 44, 8, 8, 30, 8); g.lineTo(32, 13); g.lineTo(34, 8); g.bezierCurveTo(56, 8, 60, 44, 32, 60); g.fill(); return c };

  /* ---------- Màu đèn: đổi màu êm, mỗi bóng lệch nhau ---------- */
  const MAU = [[1, .80, .46], [1, .60, .10], [1, .20, .16], [1, .26, .62], [.66, .36, 1], [.22, .66, 1], [.24, 1, .62], [1, .86, .20]];
  const mauDen = v => { v = ((v % 8) + 8) % 8; const i = Math.floor(v), f = v - i, u = Math.min(1, Math.max(0, (f - .45) / .55)), k = u * u * (3 - 2 * u), a = MAU[i], b = MAU[(i + 1) % 8]; return [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * k) };

  const tron = (B, v) => { const n = B.length; v = ((v % n) + n) % n; const i = Math.floor(v), f = v - i, k = f * f * (3 - 2 * f), a = B[i], b = B[(i + 1) % n]; return [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * k) };
  const mauAm = v => tron([[1, .70, .34], [1, .56, .20], [1, .80, .50], [1, .50, .30]], v); // bóng dây tóc

  /* ---------- Tiêu đề kính lỏng ---------- */
  const ten = canh.querySelector('h1'); let chuK = null, dangChu = false, choChu = false, giuChu = false;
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
    if (!W) return; if (dangChu) { clearTimeout(henChu); henChu = setTimeout(dungChu, 60); return } dangChu = true;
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
      choChu = giuChu = false; canh.classList.add('chukinh'); canh.classList.toggle('logokinh', !!logK);
      if (it.matches && W) khung(performance.now());
    } catch (e) { chuK = logK = null; canh.classList.remove('chukinh', 'logokinh') } dangChu = false; hien();
  }
  // Cảnh động chỉ hiện khi đã đủ mọi thứ, và bắt đầu đúng khung hình của ảnh tĩnh đang nằm dưới, nên lúc chuyển không thấy nhảy hình
  // Chữ DMX: trình duyệt ở chế độ tối (Samsung Internet) tự làm tối mọi ảnh nhưng không đụng tới lớp WebGL, nên chữ được vẽ lại bằng một lớp WebGL riêng, đúng từng điểm của màn hình để giữ nét
  function dungDMX() {
    const im = canh.querySelector('img.chudmx'); if (!im || !im.naturalWidth) return;
    const c = document.createElement('canvas'), g = c.getContext('webgl', {premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true}); if (!g) return;
    c.className = 'chudmx'; c.setAttribute('aria-hidden', 'true');
    const P = g.createProgram(); for (const [k, m] of [[g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x+1.,1.-a.y)*.5;gl_Position=vec4(a,0.,1.);}'], [g.FRAGMENT_SHADER, 'precision mediump float;varying vec2 u;uniform sampler2D T;void main(){gl_FragColor=texture2D(T,u);}']]) { const h = g.createShader(k); g.shaderSource(h, m); g.compileShader(h); g.attachShader(P, h) }
    g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return; g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); const vt = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(vt); g.vertexAttribPointer(vt, 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const ve1 = () => {
      const r = im.getBoundingClientRect(), w = Math.min(1280, Math.round(r.width * (devicePixelRatio || 1))), h = Math.round(w * im.naturalHeight / im.naturalWidth); if (!w || !h || c.width === w && c.height === h && c.isConnected) return;
      let o = im, W0 = im.naturalWidth, H0 = im.naturalHeight; // thu nhỏ từng nửa một cho mịn, không răng cưa
      do { const W1 = Math.max(w, W0 >> 1), H1 = Math.max(h, H0 >> 1), b = document.createElement('canvas'); b.width = W1; b.height = H1; const x = b.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(o, 0, 0, W1, H1); o = b; W0 = W1; H0 = H1 } while (W0 > w || H0 > h);
      c.width = w; c.height = h; g.viewport(0, 0, w, h); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, o); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      if (!c.isConnected) im.after(c); im.style.visibility = 'hidden';
    };
    c.addEventListener('webglcontextlost', () => { c.remove(); im.style.visibility = '' }); // mất lớp vẽ thì trở về ảnh thường
    ve1(); new ResizeObserver(ve1).observe(canh);
  }
  function hien() { if (daHien) return; daHien = true; try { dungDMX() } catch (e) { console.error(e) } t0 = performance.now(); if (W && anh[mq.matches ? 'dt' : 'rong']) khung(t0); canh.classList.add('cdong') }
  function veChu() {
    if (choChu && !giuChu) return;
    for (const k of [logK, chuK]) { if (!k) continue; const D = k.D, x = k.x / D, y = k.y / D, w = k.w / D, h = k.h / D;
      thuong(); ve({x: k.b}, x, y, w, h, {mo: .9});
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, k.c); if (!giuChu) { gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, Math.max(0, -k.x), 0, Math.max(0, k.x), cv.height - k.y - k.h, Math.min(k.w, cv.width - Math.max(0, k.x)), k.h); gl.generateMipmap(gl.TEXTURE_2D) } gl.activeTexture(gl.TEXTURE0);
      ve({x: k.a}, x, y, w, h, {k: k.kieu, mau: [k.w, k.h, k.y0, k.cao]}) }
  }

  let henChu, W, H, dpr, B, chay = false, thay = true, id, t0 = performance.now(), cham = 0, dem = 0, muc = 0, truoc = 0, daHien = false;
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
  const nhipKhung = (h, i, t) => { const s = .5 + .5 * Math.sin(t * 1.15 + h * 5.2 + i * 1.7); return s * s * (3 - 2 * s) }; // cùng nhịp với hàm nhip trong phần tô màu
  const DEM = [.66, .58, .64, 1], AM = [.62, .47, .43, 1];

  function khung(gio) {
    const t = (gio - t0) / 1000 + 29, /*khung đầu trùng ảnh tĩnh*/ hep = mq.matches, c = CANH[hep ? 'dt' : 'rong'], ih = W * c.r, oy = H - ih; // luôn hiện trọn chiều ngang
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); thuong();
    gl.uniform2f(u.R, W, H); gl.uniform1f(u.t, t); gl.uniform4fv(u.L, c.lua);
    ve(anh.troi, 0, 0, W, H, {k: 1});
    const X = x => x * W, Y = y => oy + y * ih;
    { const [x, y, w] = c.trang, z = w * W, a = .5 + .5 * Math.sin(t * .35); cong(); ve(anh.sang, X(x) - z * 2.6, Y(y) - z * 2.6, z * 5.2, z * 5.2, {mo: .20 + .07 * a}); thuong(); ve(anh.trang, X(x) - z / 2, Y(y) - z / 2, z, z) }
    for (const [n, w, y, x, v] of MAY) { const cw = W * w * (hep ? 1.5 : 1), full = W + cw; ve(anh[n], ((x * full + t * v * W / 1100) % full) - cw, W * y * (hep ? 1.5 : 1), cw, cw * anh[n].r * .55, {mo: .17, mau: [.34, .43, .72, 1]}) }
    const [sx, sy, kx, ky] = c.san, SX = x => (sx + x * kx) * W, SY = y => oy + sy * ih + y * ky * W, S = v => v * kx * W; // toạ độ theo khung 2000 x 940 của bản máy tính
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, anh[hep ? 'wdt' : 'wrong'].x); gl.activeTexture(gl.TEXTURE0);
    const MANH = hep ? 1.7 : 1, SK = [SX(0), S(1), SY(0), SY(1) - SY(0)], lay = (x, w) => { const a = x * 9; return [w * MANH * .0034 * W * (.55 * gust(t - x * 2.2) + .45 * Math.sin(t * 1.7 - a * 1.3)), w * MANH * .0014 * W * Math.sin(t * 1.45 - a)] }; // cùng công thức với hàm canh() để bóng sáng đi theo dây
    gl.uniform3f(u.V, MANH, hep ? 1.6 : 1.3, 0); ve(anh[hep ? 'dt' : 'rong'], 0, oy, W, ih, {k: 2, mau: SK});
    cong();
    { const x0 = sx + 494 * kx, w = 1012 * kx, y0 = sy + 240 * ky / c.r, h = 562 * ky / c.r;
      ve(anh[hep ? 'dt' : 'rong'], X(x0), Y(y0), W * w, ih * h, {uv: [x0, y0, w, h], k: 9, mau: SK}) }
    for (const [x, y, p] of [[1194, 655, 0], [1271, 607, 2.2]]) { const b = .6 + .25 * Math.sin(t * 1.7 + p) + .15 * Math.sin(t * 4.3 + p) * Math.sin(t * 2.6); ve(anh.lua1, SX(x) - S(62), SY(y) - S(62), S(124), S(124), {mo: .20 + .32 * b}) } // hai đèn bão trên thùng gỗ
    for (const [i, x] of [655, 1345].entries()) ve(anh.quang, SX(x) - S(220), SY(806) - S(24), S(440), S(48), {mo: .13 + .07 * Math.sin(t * .9 + i * 2), mau: [1, .64, .26, 1]}); // hàng bóng mép sàn hắt nhẹ xuống cỏ
    { // chữ DMX là ảnh nét riêng (chu-dmx.webp) đặt trên cảnh, xem .chudmx trong index.html; ở đây là ánh sáng chữ hắt ra phông, sàn và bậc thang, sáng đều liên tục
      const toa = (X0, Y0, rw, rh, mo) => ve(anh.quang, SX(X0) - S(rw), SY(Y0) - S(rh), S(rw * 2), S(rh * 2), {mo, mau: [1, .72, .20, 1]});
      toa(1000, 662, 420, 225, .58); for (const X0 of [848, 1000, 1156]) toa(X0, 664, 185, 170, .56); toa(1000, 742, 330, 34, .55); toa(1000, 775, 250, 40, .30);
    }
    // từng bóng: thân bóng luôn hiện, tim đèn và quầng sáng tỏ mờ theo nhịp chậm 3 đến 5 giây, đổi màu dần
    const bong = (x, y, z, m, a) => { const px = X(x), py = Y(y), f = z * (.55 + .12 * a); ve(anh.quang, px - z * 3.1, py - z * 3.1, z * 6.2, z * 6.2, {mo: .05 + .62 * a * a, mau: [...m, 1]}); ve(anh.quang, px - z * 1.25, py - z * 1.25, z * 2.5, z * 2.5, {mo: .22 + .78 * a, mau: [...m, 1]}); ve(anh.tim, px - f * .62, py - f, f * 1.24, f * 2.1, {mo: .10 + .75 * a, mau: [.42 + .58 * m[0], .42 + .58 * m[1], .42 + .58 * m[2], 1]}) };
    const nhip = v => { const s = .5 + .5 * Math.sin(v); return s * s * (3 - 2 * s) };
    for (const [j, [x, y, i, h, w0]] of BONG.entries()) { const a = nhipKhung(h, i, t), z = S(13), m = mauAm(j * 1.62 + t * .16), [lx, ly] = lay(SX(x) / W, w0), px = SX(x) + lx, py = SY(y) + ly; ve(anh.quang, px - z * 2.6, py - z * 2.6, z * 5.2, z * 5.2, {mo: .05 + .40 * a, mau: [...m, 1]}); ve(anh.tim, px - z * .55, py - z * .7, z * 1.1, z * 1.4, {mo: .12 + .70 * a, mau: [1, .92, .74, 1]}) }
    const zd = W * (hep ? .0092 : .0062);
    for (const [i, [x0, y0, w0 = 0]] of c.day.entries()) { const [lx, ly] = lay(x0, w0), x = x0 + lx / W, y = y0 + ly / ih; bong(x, y, zd * (.92 + .16 * ng(i, 4)), mauAm(i * 1.62 + t * .16 + ng(i, 3) * .5), .22 + .78 * nhip(t * (1.35 + ng(i, 7) * .75) + ng(i, 8) * 6.3)); }
    for (const [i, [x, y, r]] of c.ld.entries()) { const z = r * W, T = t + i * 2.3, b = .62 + .24 * Math.sin(T * 1.7) + .14 * Math.sin(T * 4.3 + 1) * Math.sin(T * 2.6); ve(null, X(x) - z, Y(y) - z * .95, z * 2, z * 1.9, {k: 5, mo: .42, mau: [1, 1, 1, i * 2.3 / 7]}); ve(anh.lua1, X(x) - z * 3.2, Y(y) - z * 2.6, z * 6.4, z * 6.4, {mo: .16 + .24 * b}) }
    for (const [i, [x, y]] of c.dau.entries()) { const b = nhip(t * 2.3 + i * 1.9) * .6 + nhip(t * 5.1 + i) * .4, z = W * (hep ? .10 : .066); ve(anh.lua1, X(x) - z / 2, Y(y) - z / 2, z, z, {mo: .16 + .34 * b}) }
    { const [x, y, w, h] = c.lua, b = .5 + .25 * Math.sin(t * 2.3) + .15 * Math.sin(t * 3.7 + 1) + .1 * Math.sin(t * 6.1 + 2), z = W * w * 7, nga = .07 + .19 * gust(t - x * 2.2); ve(anh.lua1, X(x) - z / 2 + W * c.lt[2] * nga * .35, Y(y - h * .42) - z / 2, z, z, {mo: .20 + .16 * b});
      { const fw = W * c.lt[2], fh = fw * 232 / 176, fx = X(c.lt[0]), fy = Y(c.lt[1]); thuong(); // hai lớp lửa lệch nhịp cho dày và không thấy lặp
        ve(anh.lua, fx - fw * .47, fy - fh * .905 * .86, fw * .94, fh * .86, {k: 6, mo: .60, mau: [41, -1, .90, nga * .92]}); ve(anh.lua, fx - fw / 2, fy - fh * .905, fw, fh, {k: 6, mo: 1, mau: [0, 1, 1, nga]}); cong() }
      for (const e of TAN) { // tàn lửa bốc lên, chao theo gió rồi tắt dần
        const k = (e.p + t * e.v) % 1, cao = k * e.c * ih * (hep ? .52 : .66), lech = W * w * (e.x * .55 * (1 - k * .5) + .55 * k * Math.sin(t * .55 + e.l) + 4 * k * nga + .7 * k * k * gust(t - x * 2.2 - k * 1.4)), z = W * (hep ? .0105 : .0062) * e.s * (1 - k * .45);
        ve(anh.tan, X(x) + lech - z / 2, Y(y - h * .45) - cao - z / 2, z, z, {mo: Math.min(1, k * 9) * (1 - k) ** 1.1 * (.62 + .38 * Math.sin(t * 5 + e.l * 3))});
      } }
    thuong();
    const bw = hep ? W * .335 : W * .215, bien = bw * .046, den = (b, uvx, uvy, ph, chi) => { // lồng đèn treo vào đúng điểm trên cành nên nhún theo cành
      const d = b ? 1 - uvx : uvx, k = d ** 1.6, a = b ? anh.mai : anh.dao, x = (b ? W - bw : 0) + uvx * bw + bien * .4 * k * Math.sin(t * .9 - d * 3), y = uvy * bw * a.r + bien * k * (gust(t) * .55 + Math.sin(t * 1.2 - d * 4) * .4), w = bw * .25, h = w * anh.den.r;
      const T = t + ph * 7, bb = .62 + .24 * Math.sin(T * 1.7) + .14 * Math.sin(T * 4.3 + 1) * Math.sin(T * 2.6), rt = .078 * gust(t - .5 + ph) + .022 * Math.sin(t * 1.7 + ph);
      if (chi) return [x - Math.sin(rt) * w * 1.2, y + Math.cos(rt) * w * 1.2, bb]; // chỉ hỏi vị trí tâm và độ sáng, chưa vẽ
      cong(); ve(anh.lua1, x - w * 2.1, y - w * .9, w * 4.2, w * 4.2, {mo: .26 + .36 * bb}); thuong();
      ve(anh.den, x - w / 2, y, w, h, {piv: [.5, 0], rot: rt, mau: AM});
      { const lw = w * .97, lh = w * .84, ly = w * .80; cong(); ve(null, x - lw / 2, y + ly, lw, lh, {k: 5, piv: [.5, -ly / lh], rot: rt, mo: 1, mau: [1, 1, 1, ph]}); thuong() }
    };
    const hat = (...v) => { const [x, y, sang] = den(...v, 1); gl.uniform3fv(u.V, [x, y, bw, .35 + 1.05 * sang, 0, 0]) }; // ánh lồng đèn hắt lên cành, sáng tối theo đúng ngọn đèn
    den(0, .125, .20, 0); hat(0, .125, .20, 0);
    ve(anh.dao, 0, hep ? -4 : -8, bw, bw * anh.dao.r, {gio: bien, t, rung: bw * .0027, luoi: O40, mau: DEM, k: 13}); hat(1, .895, .20, 1.4);
    ve(anh.mai, W - bw, hep ? -4 : -8, bw, bw * anh.mai.r, {gio: bien, t: t + .6, ben: 1, rung: bw * .0027, luoi: O40, mau: DEM, k: 13});
    den(1, .895, .20, 1.4);
    for (const h of HOA) { const p = (h.p + t * h.v) % 1, z = (hep ? 5.5 : 8) * h.s, x = W * (p * 1.15 - .05) + Math.sin(t * .6 + h.y * 20) * 22 + gust(t - h.y) * (hep ? 7 : 14), y = H * (.10 + h.y * .35 + p * .62) + Math.sin(t * .9 + h.p * 30) * 10, xoay = Math.abs(Math.cos(t * 1.1 + h.p * 40)) * .8 + .2; ve(anh[h.k], x, y, z * xoay, z, {rot: t * .6 + h.p * 30, mo: Math.min(1, p * 8, (1 - p) * 6) * .9, mau: [.78, .70, .74, 1]}) }
    veChu();
  }
  function co() { const r = canh.getBoundingClientRect(); if (!r.width) return; const cungCo = Math.abs(r.width - W) < .5 && Math.abs(r.height - H) < .5; W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, (W < 640 ? [3, 2.25, 1.5] : [2, 1.4, 1])[muc]); cv.width = W * dpr; cv.height = H * dpr; if (chuK) { giuChu = cungCo && (giuChu || !choChu); choChu = true; if (!giuChu) canh.classList.remove('chukinh', 'logokinh') } clearTimeout(henChu); henChu = setTimeout(dungChu, chuK && !giuChu ? 120 : 0) } // chỉ đổi độ nét thì giữ chữ kính cũ cho tới khi có bản mới, không chớp
  const it = matchMedia('(prefers-reduced-motion:reduce)');
  function lap(g) {
    id = 0; if (!chay) return;
    if (truoc) { dem++; if (g - truoc > 36) cham++; if (dem === 90) { if (cham > 45 && muc < 2) { muc++; co() } dem = cham = 0 } } // máy yếu: giảm dần độ nét, trên điện thoại vẫn giữ đủ rõ
    truoc = g; if (anh[mq.matches ? 'dt' : 'rong']) khung(g); if (!it.matches) id = requestAnimationFrame(lap);
  }
  const bat = () => { const nen = !document.hidden && thay && W; if (nen && !chay) { chay = true; truoc = 0; id ||= requestAnimationFrame(lap) } else if (!nen) chay = false };
  const tai = n => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = n + '.webp' + PB });
  const TEN = {troi: 'troi-dem', dao: 'canh-dao', mai: 'canh-mai', den: 'long-den', m1: 'may-1', m3: 'may-3', trang: 'trang', lua: 'lua', man: 'man', wrong: 'gio-rong', wdt: 'gio-dt'};
  const napCanh = async () => { const k = mq.matches ? 'dt' : 'rong'; if (!anh[k]) anh[k] = nap(await tai(CANH[k].anh)) }; // chỉ tải bố cục đang cần
  Promise.all([napCanh(), ...Object.entries(TEN).map(async ([k, n]) => { const i = await tai(n + (mq.matches && ['troi', 'dao', 'mai'].includes(k) ? '-dt' : '')); anh[k] = nap(i, k === 'troi' ? gl.MIRRORED_REPEAT : undefined) })]).then(() => {
    anh.sang = nap(quang([0, '#DCE6FFB0'], [.25, '#AFC4FF50'], [1, '#8FA8FF00']));
    anh.quang = nap(quang([0, '#FFFFFFFF'], [.18, '#FFFFFF9C'], [.45, '#FFFFFF33'], [.75, '#FFFFFF0C'], [1, '#FFFFFF00']));
    anh.tim = nap(quang([0, '#FFFFFFFF'], [.42, '#FFFDF2F2'], [.7, '#FFF4D080'], [1, '#FFE8B000']));
    gl.uniform1i(u.T, 0); gl.uniform1i(u.N, 1); gl.uniform1i(u.M, 2); gl.uniform1i(u.Y, 3); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, anh.man.x); gl.activeTexture(gl.TEXTURE0);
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
