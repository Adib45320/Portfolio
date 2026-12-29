// Adib, sitting in the desk chair with a coffee. Built the same way as the cat: distance fields turned into meshes,
// with hair, beard, suit and tie coloured in the shader so their edges stay sharp up close.
// Local space is the chair's: +z is the way he faces, +x is his left. About 2 units to a metre.
function* makeMe(T,H){
  const{V,lin,ell,cone,sm,ss,blob,free,spot,Gp,put,ball,tube,lathe,cyl,top,ground,furs}=H;
  const S=spot(-1.35,.35,'floor'),DIR=[.55,.5,.75],me=Gp(top);me.userData={act:'me'};
  const NB={nb:1};

  // Room light sampled at the floor, plus the glow of the lamp and screens that a person at the desk would catch
  const GL=`float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
    float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
  const mat=(key,c,o,paint='',extra)=>{const m=free(c,S,DIR,o,sh=>{extra?.(sh);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+GL)
        .replace('lm*=.42+','lm=lm*.8+w.x*vec3(.20,.135,.085)+w.y*vec3(.035,.05,.075)+w.w*vec3(.12,.13,.14);lm+=w.x*vec3(.62,.36,.17)*pow(max(0.,dot(vWn,normalize(vec3(.8,.25,-.55)))),1.5);lm*=.42+')
        .replace('#include <color_fragment>','#include <color_fragment>\n{vec3 p=vOb;float s=abs(p.x);'+paint+'}')});
    m.customProgramCacheKey=()=>'me-'+key;return m};
  const WEAVE='diffuseColor.rgb*=.86+.28*n3(p*vec3(210.,60.,210.));';
  const suit=mat('suit','#2b2624',{roughness:.86},WEAVE),trouser=mat('trouser','#25211f',{roughness:.88},WEAVE),shirt=mat('shirt','#eceef0',{roughness:.8}),shoe=mat('shoe','#1a1210',{roughness:.3});

  // Short hair: thin copies of the skin, each keeping only the strands that reach that high. fl is how long it grows at each point
  function strands(p,g,key,len,n,den,comb,lift,col){
    const F=g.attributes.fl.array,keep=[];for(let i=0;i<F.length;i+=3)if(F[i]+F[i+1]+F[i+2]>.06)keep.push(i,i+1,i+2);
    const q=new T.BufferGeometry();[['position',3],['normal',3],['fl',1]].forEach(([k,w])=>{const a=g.attributes[k].array,b=new Float32Array(keep.length*w);keep.forEach((v,i)=>{for(let j=0;j<w;j++)b[i*w+j]=a[v*w+j]});q.setAttribute(k,new T.BufferAttribute(b,w))});q.computeBoundingSphere();
    for(let i=1;i<=n;i++){const m=mat(key,col,{roughness:.55},`vec3 q=p*dn,ce=floor(q),lo=fract(q)-.5;float far=smoothstep(.35,1.1,length(fwidth(q))),r=h1(ce),grow=smoothstep(.02,.42,vFl);
        if(h1(ce+3.)>grow*1.04||mix(r,.62,far)<fh*.94||dot(lo,lo)*(1.-far)>.5*(1.-fh/max(r,.01)))discard;diffuseColor.rgb*=(.45+.95*fh)*(.7+.6*h1(ce+7.));`,
        sh=>{Object.assign(sh.uniforms,{fh:{value:i/n},dn:{value:den}});sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float fl;uniform float fh;varying float vFl;vec3 comb(vec3 p){'+comb+'}')
          .replace('vLm=pl;',`vLm=pl;vFl=fl;transformed+=(normal*fh*${lift.toFixed(2)}+comb(position)*fh*fh)*${len.toFixed(4)}*fl;`);sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float fh,dn;varying float vFl;')});
      const o=new T.Mesh(q,m);o.userData.nb=1;o.userData.layer=i;o.raycast=()=>{};p.add(o);furs.push(o)}
  }

  // ---- legs and shoes. One foot sits a little further forward, so he does not look posed
  yield;
  const leg=(x,y,z,k,f)=>{const a=k*x;let d=cone(a,y,z,[.17,1.14,-.1],[.245,1.12,.64],.198,.142);d=sm(d,cone(a,y,z,[.245,1.1,.65],[.26,.2,.68+f],.134,.094),.07);return d};
  put(me,yield* blob((x,y,z)=>{let d=ell(x,y,z,[0,1.15,-.18],[.36,.2,.27]);d=sm(d,leg(x,y,z,1,.16),.06);d=sm(d,leg(x,y,z,-1,.02),.06);d+=.006*Math.sin(y*44+z*16+x*9)*ss(.6,.3,y)+.007*Math.sin(z*30-y*46+x*12)*ss(.26,.08,Math.abs(z-.62))*ss(.85,1.02,y)*ss(1.3,1.12,y)+.006*Math.sin(z*52+x*22)*ss(.3,.05,Math.abs(z-.05));return Math.max(d,.17-y)},[-.5,.1,-.52],[.5,1.42,1.04],.022,()=>[[1,1,1],0]),trouser,0,0,0,NB);
  yield;
  [[1,.16],[-1,.02]].forEach(([k,f])=>{const g=new T.SphereGeometry(1,28,18),p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),y=p.getY(i);p.setXYZ(i,p.getX(i)*(.088-.018*z*z),Math.max(0,.075+y*(.085-.03*z)),z*.21)}g.computeVertexNormals();put(me,g,shoe,k*.26,.012,.82+f,{nb:1,r:[0,k*.14,0]})});

  // ---- jacket, shirt and tie
  yield;
  const vee=(s,y)=>(y-1.5)*.27-s; // above 0: inside the open front of the jacket
  put(me,yield* blob((x,y,z)=>{const s=Math.abs(x);let d=ell(x,y,z,[0,1.26,-.17],[.35,.3,.25]);d=sm(d,ell(x,y,z,[0,1.55,-.185],[.335,.4,.235]),.1);d=sm(d,ell(x,y,z,[0,1.84,-.19],[.45,.33,.275]),.14);d=sm(d,ell(s,y,z,[.2,1.87,-.05],[.215,.165,.165]),.09);d=sm(d,ell(s,y,z,[.36,1.8,-.24],[.14,.27,.18]),.1);d=sm(d,cone(s,y,z,[.09,2.17,-.2],[.46,2.05,-.19],.12,.15),.12);
      d+=.006*Math.sin((y-1.5)*52+s*30)*ss(.3,.1,Math.abs(y-1.48))*ss(.06,.2,s)*ss(-.3,-.05,z)+.005*Math.sin(y*60-s*24)*ss(1.36,1.24,y);
      const front=ss(-.12,.02,z),v=vee(s,y);d+=.02*front*ss(-.012,.02,v);d-=.012*front*ss(-.13,-.1,v)*ss(-.004,-.03,v)*ss(1.5,1.62,y);d-=.017*front*ss(.052,.036,s)*ss(1.5,1.56,y);return Math.max(d,1.06-y)},[-.68,1.02,-.54],[.68,2.34,.22],.0185,()=>[[1,1,1],0]),
    mat('jacket','#2b2624',{roughness:.86},WEAVE+`
      float f=smoothstep(-.14,-.08,p.z),v=(p.y-1.5)*.27-s,aw=fwidth(v)+.0015;
      float open=f*smoothstep(-aw,aw,v)*smoothstep(.192,.186,s);
      float lap=f*smoothstep(-.118-aw,-.118+aw,v)*(1.-smoothstep(-aw,aw,v))*step(1.52,p.y);
      float notch=smoothstep(.012,.004,abs(p.y-1.99-(s-.2)*.35))*step(.165,s);
      diffuseColor.rgb*=1.+.45*lap;diffuseColor.rgb*=1.-.75*lap*notch;
      diffuseColor.rgb*=1.-.7*f*smoothstep(.007,.0,abs(v+.118))*step(1.52,p.y);
      vec3 sh=vec3(.80,.83,.87)*(.92+.08*n3(p*90.))*(1.-.45*smoothstep(.035,.0,v));
      float w=p.y>2.115?.046:.028+(2.115-p.y)*.075;w=min(w,.062);
      float tie=smoothstep(.003,-.003,s-w);
      vec2 q=vec2(p.x+p.y,p.x-p.y)*17.;vec2 c=abs(fract(q)-.5);float r=mod(floor(q.x)+floor(q.y),3.);
      vec3 tc=mix(vec3(.012,.012,.015),r<1.?vec3(.42,.43,.45):r<2.?vec3(.10,.10,.11):vec3(.03),smoothstep(.40,.34,max(c.x,c.y)));
      tc*=1.-.6*smoothstep(.006,.0,abs(p.y-2.112));
      sh=mix(sh*(1.-.35*smoothstep(.022,.0,s-w)),tc,tie);diffuseColor.rgb=mix(diffuseColor.rgb,sh,open);
      diffuseColor.rgb*=1.-.6*f*(1.-open)*smoothstep(.006,.0,abs(p.x-.03*step(p.y,1.5)))*step(p.y,1.52);
      for(int i=0;i<2;i++){float b=length(p.xy-vec2(.0,1.45-.17*float(i)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.042,.038),f*smoothstep(.021,.018,b));}`),0,0,0,NB);
  // collar
  yield;
  put(me,yield* blob((x,y,z)=>{const s=Math.abs(x),Z=z+.165,r=Math.sqrt(x*x+Z*Z),fr=ss(.02,.1,Z),R=.166+(2.27-y)*.14*(1+fr*.5);let d=Math.abs(r-R)-.0105;d=Math.max(d,y-(2.315-fr*.055));d=Math.max(d,2.17-fr*.075*ss(.015,.06,s)*ss(.15,.1,s)-y);return Math.max(d,Z>0?(.006+(2.235-y)*.6-s)*.85:-9)},[-.25,2.06,-.42],[.25,2.35,.12],.0085,()=>[[1,1,1],0]),shirt,0,0,0,NB);

  {const b=ball(me,.09,shirt,0,2.135,-.066,{nb:1,n:24});b.scale.set(1,.65,.95)}
  // tie knot, tucked between the collar points
  {const k=new T.SphereGeometry(1,24,18),p=k.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setXYZ(i,p.getX(i)*(.043+.013*y),y*.06,p.getZ(i)*.034)}k.computeVertexNormals();
    put(me,k,mat('knot','#0d0d10',{roughness:.6},`vec2 q=vec2(p.x+p.y,p.x-p.y)*17.,c=abs(fract(q)-.5);float r=mod(floor(q.x)+floor(q.y),3.);diffuseColor.rgb=mix(vec3(.012,.012,.015),r<1.?vec3(.42,.43,.45):r<2.?vec3(.10,.10,.11):vec3(.03),smoothstep(.40,.34,max(c.x,c.y)));`),0,2.168,.031,{nb:1,r:[-.22,0,0]})}
  // ---- head
  yield;
  const SK=`diffuseColor.rgb*=.95+.1*n3(p*60.);`;
  const skin=mat('skin','#b97d5a',{roughness:.56},SK);
  cyl(me,.143,.158,.44,skin,0,2.32,-.155,{r:[.12,0,0],nb:1,n:36});
  const neck=Gp(me,0,2.345,-.15),hd=Gp(neck,0,.268,.045);hd.scale.setScalar(1.17);
  const face=(x,y,z)=>{const s=Math.abs(x),far=ell(x,y,z,[0,-.01,.0],[.19,.24,.21]);if(far>.07||far<-.075)return far;
    let d=ell(x,y,z,[0,.05,-.022],[.17,.19,.198]);d=sm(d,ell(x,y,z,[0,-.085,.018],[.154,.14,.148]),.07);d=sm(d,cone(s,y,z,[.132,-.1,-.01],[.05,-.196,.105],.036,.036),.06);d=sm(d,ell(s,y,z,[.088,-.034,.098],[.058,.046,.056]),.06);d=sm(d,ell(x,y,z,[0,-.19,.108],[.05,.04,.048]),.05);
    d=sm(d,ell(s,y,z,[.066,.062,.152],[.05,.017,.026]),.04);d=-sm(-d,ell(s,y,z,[.064,.012,.2],[.04,.024,.034]),.025);
    d=sm(d,cone(x,y,z,[0,.045,.17],[0,-.034,.207],.0125,.0205),.028);d=sm(d,ell(s,y,z,[.0225,-.045,.186],[.0152,.0138,.02]),.014);
    const ear=Math.max(ell(s,y,z,[.18,-.004,-.022],[.019,.052,.034]),-ell(s,y,z,[.2,.004,-.012],[.014,.03,.017]));d=sm(d,ear,.014);
    d=sm(d,ell(x,y,z,[0,-.1025,.1665],[.045,.0105,.015]),.01);d=sm(d,ell(x,y,z,[0,-.1205,.1645],[.037,.0125,.0165]),.01);
    // eyelids: skin drawn over the eyeball, then opened in an almond
    d=sm(d,ell(s,y,z,[.064,.0155,.1475],[.0368,.0368,.0368]),.012);const u=(s-.064)/.0285,h=.0114*(1-.5*u*u)+.0004;return Math.max(d,-Math.max(Math.abs(y-.0155-.002*u)-h,Math.abs(s-.064)-.0285,.15-z))};
  // Where facial hair grows, 0 to 1. The beard keeps to the jaw: a narrow sideburn before the ear, clean cheeks, fullest under the chin
  const beard=(x,y,z)=>{const s=Math.abs(x),line=-.138+.215*Math.exp(-Math.max(0,z-.005)/.062),back=y>-.045?.027:.027-.07*ss(-.045,-.1,y);
    const jaw=ss(line+.004,line-.034,y)*ss(back-.012,back+.014,z)*ss(-.275,-.215,y+Math.min(0,z-.06)*.55),mx=s/.066,my=(y+.112)/.037,lips=1-ss(.8,1.25,Math.sqrt(mx*mx+my*my));
    const chin=.5+.5*ss(.015,.075,s),soul=.55*ss(.022,.008,s)*ss(-.13,-.138,y)*ss(-.155,-.145,y);
    const mo=ss(.082,.062,s)*ss(-.097,-.088,y+s*.16)*ss(-.066,-.074,y+s*.24)*ss(.1,.13,z)*(.55+.45*ss(.004,.018,s)),link=ss(.02,.008,Math.abs(s-.072-.1*(y+.11)))*ss(-.082,-.095,y)*ss(-.16,-.14,y)*ss(.1,.12,z);
    return Math.max(jaw*(1-lips)*chin,mo*.42,link*.42,soul*.7)};
  const brow=(x,y,z)=>{const s=Math.abs(x),t=(s-.022)/.094;if(t<-.1||t>1.05||z<.08)return 0;const m=.0605+.017*t-.021*t*t*t,w=.0098*(1-.62*t*t);return ss(w+.0035,w*.35,Math.abs(y-m))*ss(-.05,.12,t)*ss(1.05,.85,t)};
  const headG=yield* blob(face,[-.215,-.26,-.235],[.215,.255,.245],.0076,(x,y,z)=>{const b=beard(x,y,z),w=brow(x,y,z),k=Math.max(ss(0,.62,b)*.95,ss(0,.7,w)*.93);return[[1-k*.93,1-k*.95,1-k*.96],Math.max(b,w*.5)]});
  put(hd,headG,mat('face','#b97d5a',{roughness:.52,vertexColors:true},SK+`
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.08,.88,.82),.55*smoothstep(.08,.0,length(vec3(s,p.y,p.z)-vec3(.09,-.03,.15))));
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.06,.86,.80),.5*smoothstep(.05,.0,length(p-vec3(0.,-.035,.21))));
      float fr=step(.12,p.z),lp=smoothstep(1.14,.84,length(vec2(s/.049,(p.y+.1115)/.0205)))*fr;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.165,.135),lp*.72);
      diffuseColor.rgb*=1.-.72*fr*smoothstep(.0032,.0006,abs(p.y+.1118-s*s*1.6))*smoothstep(.053,.04,s);
      diffuseColor.rgb*=1.-.6*smoothstep(.0085,.004,length(vec2(s-.0135,(p.y+.0565)*1.25)))*step(.17,p.z);
      float u=(s-.064)/.0285,h=.0114*(1.-.5*u*u),e=p.y-.0155-.002*u,ey=smoothstep(1.16,.96,abs(u))*step(.14,p.z);
      diffuseColor.rgb*=1.-.93*ey*smoothstep(h+.0052,h+.0012,e)*step(0.,e);
      diffuseColor.rgb*=1.-.38*ey*smoothstep(h+.0028,h,-e)*step(e,0.);
      diffuseColor.rgb*=1.-.22*ey*smoothstep(.0024,.0,abs(e-h-.0105));
      diffuseColor.rgb*=1.-.3*smoothstep(-.17,-.25,p.y);`),0,0,0,NB);
  strands(hd,headG,'beard',.0165,9,430,'float b=step(.03,p.y)*step(.08,p.z);return mix(vec3(sign(p.x)*.12,-.75,.12),vec3(sign(p.x)*1.5,.1,-.3),b);',.6,'#1a1311');
  // hair: short at the sides, longer on top and swept over to his left
  yield;
  const hair=mat('hair','#120e0d',{roughness:.5},`float a=n3(vec3(p.x*9.+p.z*20.,p.y*50.-p.x*18.,p.z*110.));diffuseColor.rgb*=.5+1.1*a;`);
  const hairG=yield* blob((x,y,z)=>{const s=Math.abs(x),far=ell(x,y,z,[0,.09,-.03],[.21,.24,.23]);if(far>.075||far<-.12)return far;let d=ell(x,y,z,[.002,.07,-.038],[.18,.194,.195]);
      const f=ss(.045,.115,z),hl=f*(.140+.10*Math.max(0,-x-.03)+.12*Math.max(0,x-.09))+(1-f)*(z>.004?-.012+.5*Math.max(0,z-.045):-.012-.16*ss(.004,-.07,z));d=Math.max(d,(hl-y)*.72);d=Math.max(d,-ell(s,y,z,[.2,-.008,-.016],[.046,.06,.042]));
      d=sm(d,cone(x,y,z,[-.095,.182,.1],[.118,.186,.1],.03,.043),.06);d=sm(d,cone(x,y,z,[-.07,.208,.03],[.108,.212,.02],.036,.044),.07);d=sm(d,cone(x,y,z,[.118,.192,.098],[.158,.15,.06],.038,.02),.04);
      return d+.0026*Math.sin(z*95+y*40-x*22)*ss(.1,.16,y)},[-.235,-.22,-.275],[.25,.31,.205],.0098,(x,y,z)=>[[1,1,1],(.24+.76*ss(.09,.19,y))*(z>.1?.55+.45*ss(.14,.2,y):1)]);
  put(hd,hairG,hair,0,0,0,NB);
  strands(hd,hairG,'strands',.03,9,300,'float t=smoothstep(.09,.17,p.y);return mix(vec3(0.,-.8,-.7),vec3(1.15,-.05,-.35),t);',.5,'#1a1412');
  yield;
  // eyes and brows
  const eyes=[],white=mat('eye','#ddd9d2',{roughness:.12},`vec2 e=p.xy;float r=length(e),z=step(0.,p.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.014,.007)*(1.+1.5*smoothstep(.004,.0145,r)),z*smoothstep(.0164,.0148,r));diffuseColor.rgb*=1.-z*smoothstep(.0072,.006,r);diffuseColor.rgb*=1.-.35*smoothstep(.0,.03,p.y);`);
  [-1,1].forEach(k=>{const e=Gp(hd,k*.064,.0155,.1475,[0,k*.07,0]),lidM=mat('lid','#a56c4c',{roughness:.6,side:T.DoubleSide});
    const eb=put(e,new T.SphereGeometry(.0328,30,22),white,0,0,0,NB),lid=put(e,new T.SphereGeometry(.0345,30,12,0,Math.PI*2,0,Math.PI/2),lidM,0,0,0,NB);
    put(lid,new T.TorusGeometry(.0345,.0016,6,40),mat('lash','#0d0908',{roughness:.7}),0,0,0,{nb:1,r:[Math.PI/2,0,0]});
    const gl=ball(e,.0028,new T.MeshBasicMaterial({color:0xffffff}),.0065,.006,.0322,{n:8,nb:1});eyes.push({eb,lid,gl})});

  // ---- arms: each sleeve is aimed from joint to joint, so the hand can go anywhere
  yield;
  const L1=.6,L2=.53,sleeve=(a,b,l,m,at)=>{const q=[[0,a*.98]];for(let i=1;i<6;i++){const t=i/6*Math.PI/2;q.push([a*Math.sin(t),a*Math.cos(t)])}for(let i=0;i<=20;i++){const t=i/20;q.push([a+(b-a)*t+m*Math.exp(-Math.pow((t-at)/.24,2))+.0035*Math.sin(t*34)*ss(.45,.9,at<.4?1-t:t),-l*t])}return q};
  const arm=k=>{const u=Gp(me,k*.475,2.035,-.19),f=Gp(me);lathe(u,[...sleeve(.15,.108,L1,.022,.52),[.08,-L1-.07],[0,-L1-.09]].reverse(),suit,0,0,0,NB);lathe(f,[...sleeve(.108,.076,L2-.05,.016,.26),[.06,-L2+.05]].reverse(),suit,0,0,0,NB);lathe(f,[[.064,-L2+.012],[.07,-L2+.012],[.071,-L2+.06],[.06,-L2+.06]],shirt,0,0,0,NB);return{u,f,s:u.position}};
  const R=arm(-1),L=arm(1),dn=V(0,-1,0),a1=V(),a2=V(),el=V();
  const reach=(A,w,pole)=>{a1.copy(w).sub(A.s);const d=Math.min(L1+L2-.004,a1.length());a1.normalize();const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a));a2.copy(pole).addScaledVector(a1,-pole.dot(a1)).normalize();el.copy(A.s).addScaledVector(a1,a).addScaledVector(a2,h);
    A.f.position.copy(el);A.u.quaternion.setFromUnitVectors(dn,a2.copy(el).sub(A.s).normalize());A.f.quaternion.setFromUnitVectors(dn,a2.copy(w).sub(el).normalize())};
  // right hand, wrapped round the mug
  yield;
  const grip=Gp(me),cr=o=>mat('mug','#efe6d6',{roughness:.35,...o});
  const arc=(y,a,b,r,q0,q1)=>{const n=5,p=[];for(let i=0;i<=n;i++){const t=(a+(b-a)*i/n)*Math.PI/180;p.push([Math.cos(t)*r,y+(q1||0)*i/n,Math.sin(t)*r])}return p};
  const fing=[[.048,176,62],[.088,176,50],[.128,176,52],[.166,176,66]].map(([y,a,b])=>arc(y,a,b,.121)),th=arc(.115,188,292,.124,0,.045);
  put(grip,yield* blob((x,y,z)=>{let d=ell(x,y,z,[-.137,.104,-.012],[.036,.082,.07]);d=sm(d,cone(x,y,z,[-.15,.085,-.03],[-.27,.045,-.055],.047,.046),.05);
      fing.forEach((p,j)=>{let e=9;for(let i=0;i<5;i++)e=Math.min(e,cone(x,y,z,p[i],p[i+1],.0215-i*.0008,.0207-i*.0008));d=sm(d,e,.008)});let e=9;for(let i=0;i<5;i++)e=Math.min(e,cone(x,y,z,th[i],th[i+1],.026-i*.001,.025-i*.001));return sm(d,e,.02)},[-.34,-.03,-.19],[.12,.23,.19],.0105,()=>[[1,1,1],0]),skin,0,0,0,NB);
  const mug=Gp(grip);mug.scale.setScalar(.8);lathe(mug,[[0,.012],[.1,.012],[.115,0],[.125,.012],[.128,.05],[.128,.27],[.122,.275],[.114,.27],[.112,.05],[0,.04]],cr({side:T.DoubleSide}),0,0,0,NB);cyl(mug,.112,.112,.004,mat('mug','#3b2114',{roughness:.12}),0,.225,0,NB);tube(mug,[[.122,.22,0],[.19,.225,0],[.215,.15,0],[.185,.075,0],[.124,.07,0]],.0165,cr(),{s:20,k:10,nb:1});
  // left hand, resting on his leg
  yield;
  const rest=Gp(me,.285,1.285,.42,[.1,-.16,-.12]);
  put(rest,yield* blob((x,y,z)=>{let d=ell(x,y,z,[0,.004,0],[.068,.03,.085]);d=sm(d,cone(x,y,z,[0,.004,-.05],[.01,.03,-.17],.042,.044),.05);[[-.047,.1],[-.016,.118],[.016,.112],[.046,.09]].forEach(([a,l])=>{d=sm(d,Math.min(cone(x,y,z,[a,.008,.05],[a*1.1,.006,.05+l*.55],.0215,.02),cone(x,y,z,[a*1.1,.006,.05+l*.55],[a*1.1,-.022,.05+l],.02,.0165)),.012)});return sm(d,Math.min(cone(x,y,z,[-.05,0,-.03],[-.095,-.006,.03],.026,.022),cone(x,y,z,[-.095,-.006,.03],[-.1,-.014,.078],.022,.018)),.02)},[-.14,-.06,-.24],[.09,.09,.2],.0105,()=>[[1,1,1],0]),skin,0,0,0,NB);
  const wristL=V(.297,1.318,.262);

  // soft shadow where his shoes meet the floor
  [[.26,.98],[-.26,.84]].forEach(([x,z])=>{const s=new T.Mesh(ground.geometry,ground.material.clone());s.userData.nb=1;s.raycast=()=>{};s.rotation.x=-Math.PI/2;s.position.set(x,.006,z);s.scale.set(.36,.62,1);s.material.opacity=.8;me.add(s)});

  // ---- movement. k: 0 mug held by his chest, 1 at his lips. t: how far it tips
  const low=V(-.1,1.62,.36),mid=V(-.17,2.04,.42),q=V(),w=V(),poleR=V(-.75,-.8,.05),poleL=V(.8,-.35,-.45),mouth=V(),rim=V(),E=new T.Euler();
  let blink=2,gaze=0,nod=0;
  function pose(k,tip,look,up,dt,time,calm){
    const br=calm?0:Math.sin(time*1.5);
    gaze+=(look-gaze)*(1-Math.exp(-4*dt));nod+=(up-nod)*(1-Math.exp(-4*dt));
    neck.rotation.set(nod*(1-k)-.05*k-.13*tip,gaze*(1-.75*k),-.03+.02*br*.4);neck.position.y=2.345+br*.003;me.position.y=br*.0025;
    neck.updateMatrix();hd.updateMatrix();mouth.set(0,-.112,.182).applyMatrix4(hd.matrix).applyMatrix4(neck.matrix);
    E.set(-.08-.2*k-.34*tip,.12*k,.04*(1-k));grip.rotation.copy(E);
    rim.set(0,.218,-.098).applyEuler(E);rim.multiplyScalar(-1).add(mouth);
    const a=1-k;q.set(0,0,0).addScaledVector(low,a*a).addScaledVector(mid,2*a*k).addScaledVector(rim,k*k);grip.position.copy(q);
    w.set(-.262,.048,-.054).applyEuler(E).add(q);reach(R,w,poleR);reach(L,wristL,poleL);
    blink-=dt;if(blink<-.15)blink=2.2+Math.random()*3.5;const sh=calm?0:Math.max(blink<0?1-Math.abs(blink+.075)/.075:0,tip*.62);
    eyes.forEach(e=>{e.lid.rotation.x=-.36+sh*.72;e.gl.visible=sh<.45;e.eb.rotation.set(tip*.3,gaze*.25,0)});
  }
  return{g:me,mug,pose,head:hd};
}
