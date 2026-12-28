// Adib, sitting in the desk chair with a coffee. Built the same way as the cat: distance fields turned into meshes,
// with hair, beard, suit and tie coloured in the shader so their edges stay sharp up close.
// Local space is the chair's: +z is the way he faces, +x is his left. About 2 units to a metre.
function* makeMe(T,H){
  const{V,lin,ell,cone,sm,ss,blob,free,spot,Gp,put,ball,tube,lathe,cyl,cream,top,ground}=H;
  const S=spot(-1.35,.35,'floor'),DIR=[.55,.5,.75],me=Gp(top);me.userData={act:'me'};
  const NB={nb:1};

  // Room light sampled at the floor, plus the glow of the lamp and screens that a person at the desk would catch
  const GL=`float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
    float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
  const mat=(key,c,o,paint='')=>{const m=free(c,S,DIR,o,sh=>{
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+GL)
        .replace('lm*=.42+','lm=lm*.8+w.x*vec3(.20,.135,.085)+w.y*vec3(.035,.05,.075)+w.w*vec3(.12,.13,.14);lm+=w.x*vec3(.62,.36,.17)*pow(max(0.,dot(vWn,normalize(vec3(.8,.25,-.55)))),1.5);lm*=.42+')
        .replace('#include <color_fragment>','#include <color_fragment>\n{vec3 p=vOb;float s=abs(p.x);'+paint+'}')});
    m.customProgramCacheKey=()=>'me-'+key;return m};
  const WEAVE='diffuseColor.rgb*=.86+.28*n3(p*vec3(210.,60.,210.));';
  const suit=mat('suit','#2b2624',{roughness:.86},WEAVE),trouser=mat('trouser','#25211f',{roughness:.88},WEAVE),shirt=mat('shirt','#eceef0',{roughness:.8}),shoe=mat('shoe','#1a1210',{roughness:.3});

  // ---- legs and shoes. One foot sits a little further forward, so he does not look posed
  yield;
  const leg=(x,y,z,k,f)=>{const a=k*x;let d=cone(a,y,z,[.16,1.13,-.1],[.235,1.12,.64],.18,.128);d=sm(d,cone(a,y,z,[.235,1.1,.65],[.25,.2,.68+f],.122,.092),.07);return d};
  put(me,yield* blob((x,y,z)=>{let d=ell(x,y,z,[0,1.15,-.18],[.37,.2,.27]);d=sm(d,leg(x,y,z,1,.16),.06);d=sm(d,leg(x,y,z,-1,.02),.06);return Math.max(d,.17-y)+.004*Math.sin(y*38+z*9)*ss(.9,.4,y)},[-.46,.1,-.52],[.46,1.42,1.02],.024,()=>[[1,1,1],0]),trouser,0,0,0,NB);
  yield;
  [[1,.16],[-1,.02]].forEach(([k,f])=>{const g=new T.SphereGeometry(1,28,18),p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),y=p.getY(i);p.setXYZ(i,p.getX(i)*(.088-.018*z*z),Math.max(0,.075+y*(.085-.03*z)),z*.21)}g.computeVertexNormals();put(me,g,shoe,k*.26,.012,.82+f,{nb:1,r:[0,k*.14,0]})});

  // ---- jacket, shirt and tie
  yield;
  const vee=(s,y)=>(y-1.5)*.27-s; // above 0: inside the open front of the jacket
  put(me,yield* blob((x,y,z)=>{const s=Math.abs(x);let d=ell(x,y,z,[0,1.3,-.17],[.385,.32,.27]);d=sm(d,ell(x,y,z,[0,1.76,-.19],[.415,.45,.262]),.14);d=sm(d,cone(s,y,z,[.08,2.13,-.2],[.4,2.045,-.19],.115,.128),.13);
      const front=ss(-.12,.02,z),v=vee(s,y);d+=.02*front*ss(-.012,.02,v);d-=.012*front*ss(-.13,-.1,v)*ss(-.004,-.03,v)*ss(1.5,1.62,y);d-=.017*front*ss(.052,.036,s)*ss(1.5,1.56,y);return Math.max(d,1.06-y)},[-.58,1.02,-.5],[.58,2.32,.2],.0185,()=>[[1,1,1],0]),
    mat('jacket','#2b2624',{roughness:.86},WEAVE+`
      float f=smoothstep(-.14,-.08,p.z),v=(p.y-1.5)*.27-s,aw=fwidth(v)+.0015;
      float open=f*smoothstep(-aw,aw,v);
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
  put(me,yield* blob((x,y,z)=>{const s=Math.abs(x),Z=z+.165,r=Math.sqrt(x*x+Z*Z),fr=ss(.02,.1,Z),R=.147+(2.27-y)*.14*(1+fr*.5);let d=Math.abs(r-R)-.0105;d=Math.max(d,y-(2.315-fr*.055));d=Math.max(d,2.17-fr*.075*ss(.015,.06,s)*ss(.15,.1,s)-y);return Math.max(d,Z>0?(.006+(2.235-y)*.6-s)*.85:-9)},[-.23,2.06,-.4],[.23,2.35,.1],.0085,()=>[[1,1,1],0]),shirt,0,0,0,NB);

  {const b=ball(me,.08,shirt,0,2.135,-.075,{nb:1,n:24});b.scale.set(1,.65,.95)}
  // tie knot, tucked between the collar points
  {const k=new T.SphereGeometry(1,24,18),p=k.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setXYZ(i,p.getX(i)*(.043+.013*y),y*.06,p.getZ(i)*.034)}k.computeVertexNormals();
    put(me,k,mat('knot','#0d0d10',{roughness:.6},`vec2 q=vec2(p.x+p.y,p.x-p.y)*17.,c=abs(fract(q)-.5);float r=mod(floor(q.x)+floor(q.y),3.);diffuseColor.rgb=mix(vec3(.012,.012,.015),r<1.?vec3(.42,.43,.45):r<2.?vec3(.10,.10,.11):vec3(.03),smoothstep(.40,.34,max(c.x,c.y)));`),0,2.168,.012,{nb:1,r:[-.22,0,0]})}
  // ---- head
  yield;
  const SK=`diffuseColor.rgb*=.95+.1*n3(p*60.);`;
  const skin=mat('skin','#b97d5a',{roughness:.56},SK);
  cyl(me,.124,.136,.34,skin,0,2.27,-.155,{r:[.12,0,0],nb:1,n:32});
  const neck=Gp(me,0,2.345,-.15),hd=Gp(neck,0,.268,.045);hd.scale.setScalar(1.2);
  const face=(x,y,z)=>{const s=Math.abs(x);let d=ell(x,y,z,[0,.05,-.022],[.172,.19,.198]);d=sm(d,ell(x,y,z,[0,-.085,.02],[.16,.142,.152]),.08);d=sm(d,ell(s,y,z,[.088,-.05,.09],[.07,.064,.064]),.06);d=sm(d,ell(x,y,z,[0,-.192,.098],[.062,.042,.05]),.07);
    d=sm(d,ell(s,y,z,[.066,.062,.15],[.05,.017,.026]),.04);const e=ell(s,y,z,[.064,.016,.196],[.041,.023,.034]);d=-sm(-d,e,.02);
    d=sm(d,cone(x,y,z,[0,.04,.168],[0,-.038,.206],.014,.0245),.03);d=sm(d,ell(s,y,z,[.024,-.046,.184],[.017,.0145,.02]),.014);
    d=sm(d,ell(s,y,z,[.18,-.004,-.018],[.02,.05,.034]),.018);d=sm(d,ell(x,y,z,[0,-.1025,.1665],[.046,.0105,.014]),.01);return sm(d,ell(x,y,z,[0,-.121,.163],[.038,.0125,.0155]),.01)};
  // how much beard: a cheek line falling from the ear to the mouth, open around the lips
  const beard=(x,y,z)=>{const s=Math.abs(x),line=.03-.86*Math.max(0,z-.01),jaw=ss(line+.012,line-.02,y)*ss(-.07,-.03,z),mx=s/.066,my=(y+.108)/.036,lips=1-ss(.85,1.15,Math.sqrt(mx*mx+my*my)),mo=ss(.082,.064,s)*ss(-.0945,-.0885,y-(-s*.12+.004))*ss(-.064,-.071,y+s*.22)*ss(.1,.13,z);return Math.max(jaw*(1-lips),mo*.75)};
  put(hd,yield* blob((x,y,z)=>face(x,y,z)-.0125*beard(x,y,z)*(1-.45*ss(.06,.02,Math.abs(x))*ss(-.17,-.14,y)),[-.23,-.28,-.26],[.23,.27,.26],.0105,()=>[[1,1,1],0]),
    mat('face','#b97d5a',{roughness:.54},SK+`
      float n=n3(p*vec3(150.,60.,150.))-.5,n2=n3(p*42.)-.5;
      float line=.03-.86*max(0.,p.z-.01)+n*.02+n2*.02;
      float jaw=smoothstep(line+.008,line-.02,p.y)*smoothstep(-.07,-.035,p.z);
      vec2 mm=vec2(s/.066,(p.y+.108)/.036);float lips=1.-smoothstep(.85,1.12,length(mm)+n*.12);
      float mo=smoothstep(.084,.066,s+n*.01)*smoothstep(-.0955,-.0885,p.y+s*.12-.004)*smoothstep(-.062,-.070,p.y+s*.22+n*.006)*smoothstep(.1,.13,p.z);
      float soul=.5*smoothstep(.03,.012,s)*smoothstep(-.133,-.14,p.y);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.10,.86,.80),.6*smoothstep(.07,.0,length(vec3(s,p.y,p.z)-vec3(.088,-.03,.15))));
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.08,.84,.78),.6*smoothstep(.05,.0,length(p-vec3(0.,-.035,.21))));
      float lp=smoothstep(1.12,.88,length(vec2(s/.048,(p.y+.1125)/.0195)))*step(.12,p.z);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.135,.11),lp*.8);
      diffuseColor.rgb*=1.-.75*step(.12,p.z)*smoothstep(.0035,.0008,abs(p.y+.1125-s*s*1.2))*smoothstep(.052,.044,s);
      diffuseColor.rgb*=1.-.55*smoothstep(.0085,.004,length(vec2(s-.0135,(p.y+.0575)*1.2)))*step(.17,p.z);
      float b=max(max(jaw*(1.-lips),mo*.86),soul*jaw);b=b*(1.02+.3*n);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.007,.0055,.0055)*(1.+n*1.4),clamp(b,0.,1.));
      diffuseColor.rgb*=1.-.35*smoothstep(-.16,-.25,p.y);`),0,0,0,NB);
  // hair: short at the sides, longer on top and swept over to his left
  yield;
  const hair=mat('hair','#14100f',{roughness:.42},`float a=n3(vec3(p.x*16.+p.z*30.,p.y*46.-p.x*22.,p.z*95.));diffuseColor.rgb*=.45+1.5*a*a+.5*n3(p*vec3(40.,160.,160.));`);
  put(hd,yield* blob((x,y,z)=>{const s=Math.abs(x);let d=ell(x,y,z,[.004,.074,-.04],[.19,.2,.2]);
      const f=ss(.045,.115,z),hl=f*(.148+.10*Math.max(0,-x-.03)-.05*Math.max(0,x))+(1-f)*(z>-.02?-.035:-.035-.12*ss(-.02,-.09,z));d=Math.max(d,(hl-y)*.72);
      d=Math.max(d,-ell(s,y,z,[.2,-.012,-.012],[.052,.058,.044]));
      d=sm(d,cone(x,y,z,[-.105,.196,.112],[.128,.186,.108],.036,.05),.05);d=sm(d,cone(x,y,z,[-.06,.236,.03],[.12,.232,.02],.036,.05),.06);d=sm(d,cone(x,y,z,[.125,.19,.105],[.168,.128,.062],.042,.02),.03);
      return d+.0042*Math.sin(x*34+y*66+z*92)+.003*Math.sin(x*70-z*120)},[-.24,-.22,-.28],[.26,.32,.2],.0125,()=>[[1,1,1],0]),hair,0,0,0,NB);
  yield;
  // eyes and brows
  const eyes=[],white=mat('eye','#ddd9d2',{roughness:.12},`vec2 e=p.xy;float r=length(e),z=step(0.,p.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.022,.010)*(1.+1.6*smoothstep(.004,.0135,r)),z*smoothstep(.0152,.0138,r));diffuseColor.rgb*=1.-z*smoothstep(.0072,.006,r);diffuseColor.rgb*=1.-.35*smoothstep(.0,.03,p.y);`);
  [-1,1].forEach(k=>{const e=Gp(hd,k*.064,.0155,.1475,[0,k*.12,0]),lash=mat('lash','#0d0908',{roughness:.7});
    const eb=put(e,new T.SphereGeometry(.033,28,20),white,0,0,0,NB),lid=put(e,new T.SphereGeometry(.0352,30,12,0,Math.PI*2,0,Math.PI/2),mat('lid','#ab7150',{roughness:.6,side:T.DoubleSide}),0,0,0,NB),low=put(e,new T.SphereGeometry(.0348,30,12,0,Math.PI*2,Math.PI/2,Math.PI/2),mat('lid','#ab7150',{roughness:.6,side:T.DoubleSide}),0,0,0,NB);
    put(lid,new T.TorusGeometry(.0354,.0021,6,40),lash,0,0,0,{nb:1,r:[Math.PI/2,0,0]});low.rotation.x=.36;
    const gl=ball(e,.0032,new T.MeshBasicMaterial({color:0xffffff}),.007,.0085,.0325,{n:8,nb:1});eyes.push({eb,lid,gl});
    const b=put(hd,new T.TubeGeometry(new T.CatmullRomCurve3([V(k*.03,.066,.191),V(k*.055,.0725,.189),V(k*.08,.0735,.18),V(k*.105,.068,.1655)]),18,.0066,8),hair,0,0,0,NB),q=b.geometry.attributes.position;
    for(let i=0;i<q.count;i++){const x=Math.abs(q.getX(i)),t=ss(.075,.122,x);q.setY(i,q.getY(i)-(q.getY(i)-(.0735-ss(.075,.122,x)*.011))*t*.7)}b.geometry.computeVertexNormals()});

  // ---- arms: each sleeve is aimed from joint to joint, so the hand can go anywhere
  yield;
  const L1=.6,L2=.53,sleeve=(a,b,l)=>{const q=[[0,a*.98]];for(let i=1;i<6;i++){const t=i/6*Math.PI/2;q.push([a*Math.sin(t),a*Math.cos(t)])}for(let i=0;i<=8;i++){const t=i/8;q.push([a+(b-a)*t+.004*Math.sin(t*19),-l*t])}return q};
  const arm=k=>{const u=Gp(me,k*.425,2.045,-.185),f=Gp(me);lathe(u,[...sleeve(.126,.094,L1),[.07,-L1-.07],[0,-L1-.09]].reverse(),suit,0,0,0,NB);lathe(f,[...sleeve(.0945,.073,L2-.05),[.06,-L2+.05]].reverse(),suit,0,0,0,NB);lathe(f,[[.064,-L2+.012],[.07,-L2+.012],[.071,-L2+.06],[.06,-L2+.06]],shirt,0,0,0,NB);return{u,f,s:u.position}};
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
    eyes.forEach(e=>{e.lid.rotation.x=-.4+sh*.73+Math.max(0,nod)*.3;e.gl.visible=sh<.45;e.eb.rotation.set(tip*.3,gaze*.25,0)});
  }
  return{g:me,mug,pose,head:hd};
}
