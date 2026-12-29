// The room: every object is built here from simple shapes. Light is not computed live. Four light layers
// (desk lamp, screens, night sky, day sky) were baked in Blender; the page mixes them, so lamps still switch.
// Built in small steps (each yield is a place to pause) so the page never freezes while it works.
function makeRoom(T){const g=roomSteps(T);let r;do r=g.next();while(!r.done);return r.value}
function* roomSteps(T,ready=[]){
  const V=(x,y,z)=>new T.Vector3(x,y,z),lin=c=>new T.Color(c).convertSRGBToLinear();
  const room=new T.Group(),O={},props=[],parts={};
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

  // ---- baked light, added to every standard material
  const white=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1,T.RGBAFormat);white.needsUpdate=true;
  const L={lA:{value:white},lB:{value:white},lC:{value:white},lD:{value:white},w:{value:new T.Vector4(1,1,1,0)},amb0:{value:0}};
  function lit(sh){
    Object.assign(sh.uniforms,L);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 luv;varying vec2 vLm;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLm=luv;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D lA,lB,lC,lD;uniform vec4 w;uniform float amb0;varying vec2 vLm;\nvec3 lx(sampler2D t){vec3 c=texture2D(t,vec2(vLm.x,1.-vLm.y)).rgb;return c*c*4.;}')
      .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
        vec3 lm=w.x*lx(lA)+w.y*lx(lB)+w.z*lx(lC)+w.w*lx(lD)+amb0;
        #if defined(RE_IndirectDiffuse)
          irradiance=lm*PI;
          #if defined(USE_ENVMAP)
            iblIrradiance=vec3(0.);
          #endif
        #endif
        #if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
          radiance*=.35+.65*smoothstep(0.,.3,dot(lm,vec3(.333)));
        #endif`);
  }

  // ---- textures drawn in code: grain, weave and plaster
  const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
  const tex=(c,srgb,rep=1)=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=8;if(srgb)t.encoding=T.sRGBEncoding;return t};
  const grain=canvas(1024,512,(g,w,h)=>{g.fillStyle='#e2e2e2';g.fillRect(0,0,w,h);
    for(let i=0;i<420;i++){const y=rnd()*h,a=2+rnd()*7,f=.002+rnd()*.004,p=rnd()*9;g.strokeStyle=rnd()<.62?`rgba(60,45,32,${.03+rnd()*.13})`:`rgba(255,255,255,${.04+rnd()*.12})`;g.lineWidth=.5+rnd()*2.4;g.beginPath();for(let x=-10;x<=w+10;x+=16)g.lineTo(x,y+Math.sin(x*f*6.283+p)*a+Math.sin(x*.021+p)*1.1);g.stroke()}
    for(let i=0;i<900;i++){g.fillStyle=`rgba(40,28,20,${rnd()*.22})`;g.fillRect(rnd()*w,rnd()*h,6+rnd()*26,.8)}});
  yield;
  const noise=(n,lo,hi,s)=>canvas(n,n,(g)=>{const d=g.createImageData(n,n);for(let i=0;i<n*n;i++){const v=lo+(hi-lo)*rnd();d.data.set([v,v,v,255],i*4)}g.putImageData(d,0,0);if(s){g.globalAlpha=.6;g.filter=`blur(${s}px)`;g.drawImage(g.canvas,0,0)}});
  yield;
  const weave=canvas(256,256,(g,w,h)=>{for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){const v=((x+y)/4)%2?226:196,k=v+rnd()*28;g.fillStyle=`rgb(${k},${k},${k})`;g.fillRect(x,y,4,4)}});
  yield;
  const tGrain=tex(grain,true),bGrain=tex(grain),bPlaster=tex(noise(256,120,220,1.2)),bWeave=tex(weave),tWeave=tex(weave,true),tSmudge=tex(noise(256,90,230,9));

  const M=(c,o={})=>{const m=new T.MeshStandardMaterial({color:lin(c),roughness:.6,...o});m.onBeforeCompile=lit;return m};
  const wood=(c,o={})=>M(c,{map:tGrain,bumpMap:bGrain,bumpScale:.0016,roughness:.5,...o}),cloth=(c,o={})=>M(c,{map:tWeave,bumpMap:bWeave,bumpScale:.004,roughness:1,...o});
  const glow=(c,k,lay)=>{const m=new T.MeshStandardMaterial({color:0,emissive:lin(c),emissiveIntensity:k,roughness:.4});m.onBeforeCompile=lit;m.userData={lay,e:k};return m};
  yield;
  const m={
    wall:M('#7f8d9c',{bumpMap:bPlaster,bumpScale:.0012,roughness:.95}),trim:M('#e9e7e1',{roughness:.45}),
    oak:wood('#c99a63'),walnut:wood('#7d5233'),pale:wood('#dcb98a'),
    white:M('#e8e8e6',{roughness:.38}),shell:M('#d9dadb',{roughness:.42}),grey:M('#8b8e94',{roughness:.5}),dark:M('#26282d',{roughness:.5}),black:M('#121316',{roughness:.32}),
    steel:M('#c4c7cc',{roughness:.28,metalness:1}),alu:M('#b9bcc2',{roughness:.36,metalness:.95,roughnessMap:tSmudge}),brass:M('#c79a4c',{roughness:.27,metalness:1}),iron:M('#1b1c20',{roughness:.45,metalness:.5}),
    enamel:M('#c4553a',{roughness:.3}),cream:M('#efe6d6',{roughness:.35}),clay:M('#b9694a',{roughness:.85}),soil:M('#33241b',{roughness:1}),
    kraft:M('#b98d5e',{roughness:.95,bumpMap:bPlaster,bumpScale:.0012}),kraftIn:M('#a77c50',{roughness:.95}),tissue:M('#f4eef0',{roughness:.95,side:T.DoubleSide}),rose:M('#d98a9f',{roughness:.6}),
    paper:M('#f3f1ea',{roughness:.95}),teal:M('#2f9d8c',{roughness:.45}),coral:M('#d9614a',{roughness:.45}),rubber:M('#1e1f22',{roughness:.9}),
    seat:cloth('#4c5b66'),rugA:cloth('#d8d1c4'),rugB:cloth('#6b7f96'),curtain:cloth('#c9c6bd',{side:T.DoubleSide,roughness:1}),leaf:M('#3d7146',{roughness:.42,side:T.DoubleSide}),leaf2:M('#5c8c4d',{roughness:.42,side:T.DoubleSide})
  };

  // ---- geometry helpers
  // Smooth normals across soft edges only, so small bevels catch the light
  function soft(g,deg=52){
    g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=p.count,c=Math.cos(deg*Math.PI/180),F=[],H=new Map(),a=V(),b=V(),d=V();
    for(let i=0;i<n;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);d.fromBufferAttribute(p,i+2).sub(a);F.push(b.clone().cross(d))}
    const key=i=>`${Math.round(p.getX(i)*2e3)},${Math.round(p.getY(i)*2e3)},${Math.round(p.getZ(i)*2e3)}`;
    for(let i=0;i<n;i++){const k=key(i);(H.get(k)||H.set(k,[]).get(k)).push(i/3|0)}
    const N=new Float32Array(n*3),U=F.map(f=>f.clone().normalize());
    for(let i=0;i<n;i++){const me=U[i/3|0];a.set(0,0,0);for(const j of H.get(key(i)))if(U[j].dot(me)>c)a.add(F[j]);a.normalize();N.set([a.x,a.y,a.z],i*3)}
    g.setAttribute('normal',new T.BufferAttribute(N,3));return g;
  }
  // Texture coordinates from real size, grain along the long side
  function wuv(g,s=.35,off=0){
    g=g.index?g.toNonIndexed():g;g.computeBoundingBox();const q=g.boundingBox.getSize(V()).toArray(),p=g.attributes.position.array,n=g.attributes.position.count,U=new Float32Array(n*2),a=V(),b=V(),c=V();
    for(let i=0;i<n;i+=3){a.fromArray(p,i*3);b.fromArray(p,i*3+3).sub(a);c.fromArray(p,i*3+6).sub(a);b.cross(c);const k=[Math.abs(b.x),Math.abs(b.y),Math.abs(b.z)],ax=k.indexOf(Math.max(...k)),o=[0,1,2].filter(v=>v!==ax).sort((x,y)=>q[y]-q[x]);
      for(let j=0;j<3;j++){U[(i+j)*2]=p[(i+j)*3+o[0]]*s+off;U[(i+j)*2+1]=p[(i+j)*3+o[1]]*s*2+off*1.7}}
    g.setAttribute('uv',new T.BufferAttribute(U,2));return g;
  }
  function rr(w,h,r){const s=new T.Shape(),x=-w/2,y=-h/2,P=Math.PI;s.absarc(x+w-r,y+r,r,-P/2,0);s.absarc(x+w-r,y+h-r,r,0,P/2);s.absarc(x+r,y+h-r,r,P/2,P);s.absarc(x+r,y+r,r,P,P*1.5);return s}
  function rb(w,h,d,r=.02,q=2){const b=Math.min(r,d/2.3,w/2.3,h/2.3),g=new T.ExtrudeGeometry(rr(w-2*b*.6,h-2*b*.6,Math.max(.002,Math.min(r,w/2-b,h/2-b))),{depth:d-2*b*.6,bevelEnabled:true,bevelThickness:b*.6,bevelSize:b*.6,bevelSegments:q,curveSegments:q});g.translate(0,0,-d/2+b*.6);return wuv(soft(g),.35,rnd()*5)}
  const put=(p,g,mt,x=0,y=0,z=0,o={})=>{const a=new T.Mesh(g.index?g.toNonIndexed():g,mt);a.position.set(x,y,z);if(o.r)a.rotation.set(...o.r);if(o.nb)a.userData.nb=1;p.add(a);return a};
  const box=(p,w,h,d,mt,x,y,z,r,o)=>put(p,rb(w,h,d,r,o?.q),mt,x,y,z,o);
  const slab=(p,w,h,d,mt,x,y,z,o)=>put(p,wuv(new T.BoxGeometry(w,h,d),.35,rnd()*5),mt,x,y,z,o);
  const cyl=(p,a,b,h,mt,x,y,z,o={})=>put(p,wuv(soft(new T.CylinderGeometry(a,b,h,o.n||28,1,!!o.open))),mt,x,y,z,o);
  const ball=(p,r,mt,x,y,z,o={})=>put(p,new T.SphereGeometry(r,o.n||20,(o.n||20)*.7|0),mt,x,y,z,o);
  const lathe=(p,q,mt,x,y,z,o={})=>put(p,soft(new T.LatheGeometry(q.map(v=>new T.Vector2(v[0],v[1])),o.n||32)),mt,x,y,z,o);
  const tube=(p,pts,r,mt,o={})=>put(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>V(...q))),o.s||24,r,o.k||8),mt,0,0,0,o);
  // Many small pieces of one material become a single mesh
  function merge(list){const N=list.reduce((a,g)=>a+g.attributes.position.count,0),o=new T.BufferGeometry();[['position',3],['normal',3],['uv',2]].forEach(([k,s])=>{const A=new Float32Array(N*s);let i=0;list.forEach(g=>{A.set(g.attributes[k].array,i);i+=g.attributes[k].array.length});o.setAttribute(k,new T.BufferAttribute(A,s))});return o}
  const Gp=(p,x=0,y=0,z=0,r)=>{const g=new T.Group();g.position.set(x,y,z);if(r)g.rotation.set(...r);p.add(g);return g};
  const redraw=[];
  const paint=(w,h,f)=>{const c=canvas(w,h,f),t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;redraw.push(()=>{f(c.getContext('2d'),w,h);t.needsUpdate=true});t.userData={c,f};return t};
  const print=(p,w,h,map,x,y,z,o={})=>put(p,new T.PlaneGeometry(w,h),M('#ffffff',{map,roughness:o.rough??.9}),x,y,z,o);
  // A screen gives off its picture and still reflects the room
  const screen=(p,w,h,map,x,y,z,lay='B',avg='#1c3a70',k=.95)=>{const mt=new T.MeshStandardMaterial({color:lin('#050608'),roughness:.16,emissive:0xffffff,emissiveMap:map,emissiveIntensity:k});mt.onBeforeCompile=lit;mt.userData={lay,avg:lin(avg),e:2.2};return put(p,new T.PlaneGeometry(w,h),mt,x,y,z)};
  const thing=(id,x,y,z,ry=0)=>{const g=Gp(room,x,y,z,[0,ry,0]);g.userData={id,y};O[id]=g;props.push(g);return g};
  const prop=(x,y,z,ry=0,act)=>{const g=Gp(room,x,y,z,[0,ry,0]);g.userData={y,act};props.push(g);return g};

  yield;
  // ---- shell: oak planks, painted plaster, window with curtains
  yield;
  slab(room,16.6,.2,15.6,m.walnut,3.55,-.16,4.05);
  yield;
  {const tint=[.88,.98,1.06,1.16,1.26].map(k=>wood('#'+new T.Color('#a9794c').multiplyScalar(k).getHexString(),{roughness:.46})),lots=tint.map(()=>[[],[]]);
  yield;
  for(let r=0;r<37;r++){let x=-4.7+(r%3)*-.9;while(x<11.8){const len=2.3+rnd()*1.3,a=Math.max(x,-4.7),b=Math.min(x+len,11.8);if(b-a>.06){const g=wuv(new T.BoxGeometry(b-a-.008,.05,.4),.35,rnd()*5);g.translate((a+b)/2,-.025,-3.35+r*.408);lots[rnd()*5|0][(-3.35+r*.408<4.3&&a<7.6)?0:1].push(g)}x+=len}}
  yield;
  lots.forEach((q,i)=>q.forEach((l,far)=>{if(l.length){const k=put(room,merge(l),tint[i]);if(far)k.userData.den=.4}}))}
  yield;
  parts.wall=slab(room,12.9,7,.16,m.wall,1.7,3.5,-3.64);slab(room,3.7,10,.16,m.wall,10,5,-3.64).userData.den=.3;slab(room,12.9,3,.16,m.wall,1.7,8.5,-3.64).userData.den=.3;
  yield;
  {const s=new T.Shape(),h=new T.Path();s.moveTo(-1.35,-5);s.lineTo(7.87,-5);s.lineTo(7.87,2);s.lineTo(-1.35,2);s.closePath();h.moveTo(2.15,-2.9);h.lineTo(2.15,-.6);h.lineTo(5.05,-.6);h.lineTo(5.05,-2.9);h.closePath();s.holes.push(h);put(room,wuv(new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false})),m.wall,-4.88,5,4.15,{r:[0,Math.PI/2,0]})}
  yield;
  slab(room,.16,7,6.5,m.wall,-4.8,3.5,8.75).userData.den=.3;slab(room,.16,3,15.7,m.wall,-4.8,8.5,4.15).userData.den=.3;
  yield;
  box(room,16.5,.17,.05,m.trim,3.55,.085,-3.535,.012);box(room,.05,.17,15.4,m.trim,-4.695,.085,4.1,.012);
  yield;
  const win=Gp(room,-4.8,3.25,.55,[0,Math.PI/2,0]);win.userData={act:'window'};parts.win=win;
  yield;
  [[2.92,.09,0,1.12],[2.92,.09,0,-1.12],[.09,2.3,-1.42,0],[.09,2.3,1.42,0],[.05,2.2,0,0],[2.8,.045,0,.18]].forEach(([w,h,x,y])=>box(win,w,h,.13,m.trim,x,y,0,.012));box(win,3.1,.06,.36,m.trim,0,-1.19,.16,.015);
  yield;
  const view=put(win,new T.PlaneGeometry(4.6,3.27),new T.MeshBasicMaterial({map:null,toneMapped:false}),0,.05,-1.0,{nb:1});parts.view=view;
  yield;
  tube(win,[[-1.95,1.36,.2],[1.95,1.36,.2]],.022,m.brass,{s:2});[-1.95,1.95].forEach(x=>ball(win,.045,m.brass,x,1.36,.2));
  yield;
  [-1,1].forEach(s=>{const g=new T.PlaneGeometry(.78,3.05,44,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),k=.6+.4*(.5-y/3.05);p.setZ(i,Math.sin(x*46)*.05*k+Math.sin(x*17+y)*.02);p.setX(i,x*(1+.1*(.5-y/3.05)))}g.computeVertexNormals();put(win,g,m.curtain,s*1.6,-.17,.2)});
  yield;
  // rug with a woven border
  yield;
  const rug=Gp(room,.75,0,1.45,[0,.12,0]);box(rug,3.9,.035,2.5,m.rugA,0,.018,0,.015);[[3.5,.09,0,1.05],[3.5,.09,0,-1.05]].forEach(([w,d,x,z])=>slab(rug,w,.006,d,m.rugB,x,.037,z));[-1.7,1.7].forEach(x=>slab(rug,.09,.006,2.19,m.rugB,x,.037,0));for(let i=0;i<6;i++)for(let j=0;j<3;j++)put(rug,wuv(new T.BoxGeometry(.24,.005,.24)),m.rugB,-1.25+i*.5,.037,-.6+j*.6,{r:[0,.785,0]});
  yield;
  [-1,1].forEach(s=>{for(let i=0;i<34;i++)slab(rug,.09,.008,.018,m.rugA,s*1.99,.012,-1.2+i*.0727,{r:[0,(rnd()-.5)*.4,0]})});

  yield;
  // ---- desk
  yield;
  const Y=1.55,desk=prop(.1,0,-2.3);box(desk,6.5,.075,1.9,m.oak,0,Y-.037,0,.012);
  yield;
  [[-3.05,-.8],[-3.05,.8],[3.05,-.8],[3.05,.8]].forEach(([x,z])=>box(desk,.08,Y-.075,.08,m.iron,x,(Y-.075)/2,z,.008));[-3.05,3.05].forEach(x=>box(desk,.06,.06,1.5,m.iron,x,.22,0,.008));box(desk,6.0,.06,.05,m.iron,0,1.42,-.8,.008);
  yield;
  box(desk,1.2,1.12,1.5,m.trim,2.25,.9,.05,.012);[.53,.9,1.27].forEach(y=>{box(desk,1.13,.33,.03,m.white,2.25,y,.815,.008);tube(desk,[[2.05,y+.06,.83],[2.06,y+.06,.875],[2.44,y+.06,.875],[2.45,y+.06,.83]],.011,m.brass,{s:16})});
  yield;
  box(room,2.25,.012,.95,M('#39414c',{roughness:.9,bumpMap:bPlaster,bumpScale:.0012}),-.45,Y+.006,-1.78,.006);
  yield;
  // monitor
  yield;
  const mon=thing('portal',-.6,Y,-2.75);box(mon,.72,.018,.46,m.alu,0,.01,.06,.006);box(mon,.1,.62,.045,m.alu,0,.32,-.09,.01,{r:[-.08,0,0]});box(mon,2.14,1.28,.05,m.black,0,1.02,0,.02);slab(mon,2.1,.04,.01,m.dark,0,.41,.026);
  yield;
  parts.s1=screen(mon,2.07,1.2,paint(64,40,(g,w,h)=>{g.fillStyle='#0c1a33';g.fillRect(0,0,w,h)}),0,1.035,.0265,'B','#1d4a92');
  yield;
  tube(room,[[-.6,Y+.5,-2.9],[-.5,Y+.1,-3.1],[-.3,Y+.02,-3.2],[-.2,1.1,-3.3],[.6,.5,-3.4],[1.0,.45,-3.52]],.014,m.rubber,{s:40,k:6});box(room,.26,.17,.03,m.white,1.05,.5,-3.55,.012);
  yield;
  // keyboard: each key is its own piece so it can be pressed
  yield;
  const kb=prop(-.62,Y+.012,-1.8,.02,'keys');kb.rotation.x=.03;box(kb,1.2,.035,.4,m.alu,0,.018,0,.014);const keys=[];
  yield;
  [[14,0],[13,.03],[12,.055],[11,.08]].forEach(([n,ofs],r)=>{const pitch=1.13/14;for(let i=0;i<n;i++)keys.push(box(kb,pitch*.86,.024,.066,(r===0&&i===0)||(r===2&&i===n-1)?m.coral:m.white,-.565+pitch*(i+.5)+ofs,.046,-.145+r*.077,.008,{q:1}))});keys.push(box(kb,.46,.024,.062,m.white,-.03,.046,.163,.008,{q:1}));[-.42,-.33,.28,.37,.46].forEach(x=>keys.push(box(kb,.07,.024,.062,m.shell,x,.046,.163,.008,{q:1})));keys.forEach(k=>k.userData.y=k.position.y);parts.keys=keys;
  yield;
  const mouse=prop(.2,Y+.012,-1.76,-.1);{const g=new T.SphereGeometry(.1,28,16,0,Math.PI*2,0,Math.PI/2);g.scale(.66,.52,1.1);put(mouse,g,m.white);box(mouse,.012,.012,.04,m.dark,0,.047,-.055,.004)}
  yield;
  // laptop
  yield;
  const lap=thing('study',1.45,Y,-2.12,-.3);box(lap,1.2,.032,.8,m.alu,0,.018,0,.012);slab(lap,1.04,.003,.32,m.dark,0,.035,-.13);for(let r=0;r<4;r++)for(let i=0;i<13;i++)slab(lap,.066,.006,.062,m.black,-.475+i*.079,.038,-.245+r*.076);slab(lap,.36,.002,.2,m.grey,0,.0352,.2);
  yield;
  const lid=Gp(lap,0,.03,-.4,[-.3,0,0]);parts.lid=lid;box(lid,1.2,.8,.022,m.alu,0,.4,-.004,.012);slab(lid,1.17,.77,.003,m.black,0,.4,.0085);parts.s2=screen(lid,1.12,.72,paint(64,40,(g,w,h)=>{g.fillStyle='#241012';g.fillRect(0,0,w,h)}),0,.405,.0105,'B','#5a2a30');
  yield;
  // phone
  yield;
  const ph=thing('contact',.62,Y,-1.5,.12);box(ph,.2,.03,.17,m.walnut,0,.015,0,.01);const pb=Gp(ph,0,.03,.02,[-.32,0,0]);box(pb,.25,.52,.024,m.black,0,.26,0,.012);
  yield;
  parts.phone=screen(pb,.232,.5,paint(188,404,(g,w,h)=>{g.fillStyle='#0f1730';g.fillRect(0,0,w,h);const a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'#28427f');a.addColorStop(1,'#101a38');g.fillStyle=a;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='700 46px Figtree,sans-serif';g.textAlign='center';g.fillText('3:29',w/2,92);[[164,'Email'],[232,'LinkedIn'],[300,'GitHub']].forEach(([y,t])=>{g.fillStyle='rgba(255,255,255,.16)';g.beginPath();g.moveTo(26,y);g.arcTo(w-14,y,w-14,y+54,14);g.arcTo(w-14,y+54,14,y+54,14);g.arcTo(14,y+54,14,y,14);g.arcTo(14,y,w-14,y,14);g.fill();g.fillStyle='#fff';g.font='600 21px Figtree,sans-serif';g.fillText(t,w/2,y+34)})}),0,.26,.0125,'B','#33508a');
  yield;
  // lamp: two thin arms and an enamel shade with a real bulb inside
  yield;
  const lamp=prop(2.98,Y,-2.88,.42,'lamp');cyl(lamp,.2,.21,.035,m.enamel,0,.018,0,{n:40});cyl(lamp,.018,.018,.12,m.brass,0,.09,0);
  yield;
  const arm=(a,b)=>{const A=V(...a),B=V(...b),d=B.clone().sub(A);[-.022,.022].forEach(z=>{const c=cyl(lamp,.009,.009,d.length(),m.brass,0,0,0,{n:10});c.position.copy(A).addScaledVector(d,.5);c.position.z+=z;c.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize())});[A,B].forEach(p=>cyl(lamp,.026,.026,.07,m.brass,p.x,p.y,0,{r:[Math.PI/2,0,0],n:18}))};
  yield;
  arm([0,.14,0],[-.22,.98,0]);arm([-.22,.98,0],[-.98,1.4,0]);
  yield;
  const head=Gp(lamp,-1.03,1.37,0,[0,0,-.3]);parts.head=head;lathe(head,[[.045,.16],[.075,.155],[.09,.12],[.1,.06],[.2,-.03],[.29,-.17],[.297,-.2],[.285,-.2],[.19,-.045],[.09,.045],[.03,.05]],M('#c4553a',{roughness:.3,side:T.DoubleSide}),0,0,0,{n:44});
  yield;
  parts.bulb=glow('#ffca85',2.4,'A');ball(head,.082,parts.bulb,0,-.075,0);parts.bulb.userData.e=95;
  yield;
  tube(room,[[2.98,Y+.02,-3.02],[3.05,Y+.01,-3.2],[3.1,1.2,-3.32],[3.12,.6,-3.45]],.011,m.rubber,{k:6});
  yield;
  // mug, notebook, pens, headphones
  yield;
  const mug=prop(-1.78,Y,-1.72,.5);parts.mug=mug;lathe(mug,[[0,.012],[.1,.012],[.115,0],[.125,.012],[.128,.05],[.128,.27],[.122,.275],[.114,.27],[.112,.05],[0,.04]],m.cream,0,0,0);cyl(mug,.112,.112,.004,M('#3b2114',{roughness:.12}),0,.235,0);tube(mug,[[.122,.22,0],[.19,.225,0],[.215,.15,0],[.185,.075,0],[.124,.07,0]],.0165,m.cream,{s:20,k:10});
  yield;
  const nb=prop(.98,Y,-1.55,.35);box(nb,.44,.03,.6,M('#2d4a5e',{roughness:.7}),0,.016,0,.008);box(nb,.42,.022,.58,m.paper,.004,.018,0,.004);cyl(nb,.012,.012,.42,m.coral,.05,.044,0,{r:[Math.PI/2,0,.5],n:10});
  yield;
  const cup=prop(-2.05,Y,-2.85);cyl(cup,.1,.09,.24,m.clay,0,.12,0,{open:true});cyl(cup,.09,.09,.01,m.clay,0,.006,0);[['#d9614a',.2,.1],['#2f9d8c',-.18,.4],['#e0b04e',.05,-.2],['#f3f1ea',-.12,-.12]].forEach(([c,a,b],i)=>cyl(cup,.011,.011,.42,M(c,{roughness:.4}),a*.2,.25,b*.15,{r:[b*.6,0,-a],n:8}));
  yield;
  // flasks
  yield;
  const lab=prop(-2.55,Y,-2.35,0,'flask');parts.lab=lab;
  yield;
  const glass=new T.MeshPhysicalMaterial({color:lin('#eef6ff'),roughness:.03,transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false,envMapIntensity:2.2});
  yield;
  const erl=[[0,.006],[.24,.006],[.275,.02],[.285,.05],[.27,.09],[.085,.46],[.078,.5],[.078,.68],[.1,.7],[.1,.715],[.085,.715]],liquid=(c,k)=>{const q=glow(c,k,'B');q.transparent=true;q.opacity=.9;q.color=lin(c);q.roughness=.1;q.userData.e=k*1.6;return q};
  yield;
  const fA=Gp(lab),fB=Gp(lab,.52,0,.38);fB.scale.setScalar(.72);parts.liqA=liquid('#25c7b0',.35);parts.liqB=liquid('#ff8a45',.32);
  yield;
  lathe(fA,[[0,.02],[.235,.02],[.265,.03],[.273,.055],[.258,.09],[.158,.3],[0,.3]],parts.liqA,0,0,0);lathe(fB,[[0,.02],[.235,.02],[.265,.03],[.273,.055],[.258,.09],[.187,.24],[0,.24]],parts.liqB,0,0,0);[fA,fB].forEach(f=>lathe(f,erl,glass,0,0,0,{nb:1}));
  yield;
  parts.bub=[];for(let i=0;i<14;i++){const b=ball(fA,.012+.007*(i%3),new T.MeshBasicMaterial({color:0xd9fff7,transparent:true,opacity:.75}),0,0,0,{nb:1,n:10});b.userData.a=i*2.4;b.userData.o=i/14;parts.bub.push(b)}
  yield;
  const rack=Gp(lab,-.02,0,.68,[0,.1,0]);[.03,.3].forEach(y=>box(rack,.66,.03,.17,m.pale,0,y,0,.006));[-.31,.31].forEach(x=>box(rack,.03,.33,.17,m.pale,x,.165,0,.006));['#5a86e8','#d9728f','#25c7b0','#e8b545'].forEach((c,i)=>{const x=-.195+i*.13;cyl(rack,.036,.03,.2,liquid(c,.22),x,.15,0,{n:14});cyl(rack,.043,.043,.44,glass,x,.265,0,{n:14,open:true,nb:1})});

  yield;
  // ---- shelf
  yield;
  const sh=prop(1.55,3.3,-3.29);box(sh,4.0,.06,.52,m.oak,0,0,0,.01);[-1.5,1.5].forEach(x=>{box(sh,.03,.3,.03,m.iron,x,-.17,-.235,.005);box(sh,.03,.03,.42,m.iron,x,-.045,-.03,.005);tube(sh,[[x,-.3,-.23],[x,-.2,-.05],[x,-.05,.12]],.009,m.iron,{s:8,k:6})});
  yield;
  let bx=.93;[['#8f3b2c',.66,.1,'CHEMISTRY'],['#e4dccb',.72,.085,''],['#2c5a58',.58,.13,'KINETICS'],['#32456b',.68,.09,''],['#c39243',.62,.11,'ORGANIC'],['#3a3d45',.7,.075,'']].forEach(([c,h,w,t],i)=>{const g=Gp(sh,bx+w/2,.03+h/2,.02,i===5?[0,0,-.13]:null);box(g,w,h,.4,M(c,{roughness:.75,bumpMap:bPlaster,bumpScale:.0012}),0,0,0,.012);slab(g,w*.8,h-.03,.385,m.paper,0,.006,-.012);if(t)print(g,w*.62,h*.72,paint(64,320,(x,W,H)=>{x.fillStyle=c;x.fillRect(0,0,W,H);x.save();x.translate(W/2,H/2);x.rotate(Math.PI/2);x.fillStyle='#f0e6cf';x.font='700 38px Figtree,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,0,2);x.restore()}),0,0,.2035);bx+=w+.006+(i===4?.05:0)});
  yield;
  const book=(p,x,w,h,c,tilt=0)=>{const g=Gp(p,x+w/2,h/2,0,[0,0,tilt]);box(g,w,h,.4,M(c,{roughness:.75}),0,0,0,.012,{q:1});slab(g,w*.76,h-.03,.385,m.paper,0,.006,-.012);if(rnd()<.6)slab(g,w+.002,.02,.002,m.brass,0,h*.3,.2);return g};
  yield;
  // ball and stick model
  yield;
  const mol=Gp(sh,-1.45,.47,.02);mol.userData={act:'mol'};parts.mol=mol;{const D=M('#1c1d21',{roughness:.22}),R=M('#c23a2b',{roughness:.22}),W=M('#ece9e2',{roughness:.22}),c=[[0,0,0,.125,D],[.3,.1,.05,.1,R],[-.2,.2,.08,.07,W],[-.14,-.22,.12,.07,W],[.05,-.06,-.27,.07,W],[.46,-.06,.12,.06,W]];c.forEach(a=>ball(mol,a[3],a[4],a[0],a[1],a[2],{n:26}));[[0,1],[0,2],[0,3],[0,4],[1,5]].forEach(([a,b])=>{const p=V(...c[a].slice(0,3)),q=V(...c[b].slice(0,3)),d=q.clone().sub(p),k=cyl(mol,.018,.018,d.length(),m.grey,0,0,0,{n:12});k.position.copy(p).addScaledVector(d,.5);k.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())})}cyl(sh,.13,.14,.03,m.walnut,-1.45,.045,.02);cyl(sh,.008,.008,.34,m.steel,-1.45,.2,.02,{n:8});
  yield;
  // candles
  yield;
  const tr=thing('trading',1.62,3.33,-3.27);box(tr,1.5,.05,.3,m.walnut,0,.025,0,.01);const cand=[];[.42,.55,.46,.68,.6,.82,.74,.98].forEach((h,i,a)=>{const up=i===0||h>a[i-1],x=-.6+i*.171;cyl(tr,.006,.006,1.0,m.steel,x,.55,0,{n:8});const g=Gp(tr,x,.1+h*.62,0);const b=box(g,.1,.26,.1,up?m.teal:m.coral,0,0,0,.012);cyl(g,.012,.012,.42,m.brass,0,0,0,{n:10});g.userData={y:g.position.y,i};g.b=b;cand.push(g)});parts.cand=cand;
  yield;
  // plants
  yield;
  const leafG=(l,w,bend)=>{const g=new T.PlaneGeometry(1,1,6,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i)+.5,k=Math.pow(Math.sin(Math.PI*Math.min(.999,v*.96+.03)),.75)*w;p.setXYZ(i,u*k,v*l-Math.pow(v,2)*bend*l*.45,v*l*.35*bend+Math.pow(v,2)*l*bend*.6+Math.abs(u)*k*.28)}g.computeVertexNormals();return g};
  yield;
  const pot=prop(4.0,0,-2.85,0,'plant');parts.plant=pot;lathe(pot,[[0,.01],[.3,.01],[.33,.04],[.42,.72],[.44,.75],[.43,.78],[.39,.78],[.37,.66],[0,.66]],m.clay,0,0,0,{n:40});cyl(pot,.375,.375,.02,m.soil,0,.665,0);
  yield;
  const stem=Gp(pot,0,.66,0);parts.stem=stem;[[0,0,1.7],[.09,.5,1.35],[-.1,-.4,1.15]].forEach(([x,b,h],j)=>{tube(stem,[[x,0,x*.5],[x+b*.08,h*.5,x],[x+b*.2,h,x*1.2]],.018,m.walnut,{s:12,k:7});for(let i=0;i<8-j;i++){const t=.3+.7*(i/(7-j)),a=i*2.4+j,l=put(stem,leafG(.66-.16*t,.21,.55+.5*(1-t)),i%3?m.leaf:m.leaf2,x+b*.2*t*t,h*t,x*1.1);l.rotation.set(0,a,0);l.rotateX(.75-t*.6)}});
  yield;
  const sp=Gp(sh,-.72,.03,.02);lathe(sp,[[0,0],[.1,0],[.125,.17],[.11,.17],[.1,.13],[0,.13]],m.cream,0,0,0);for(let i=0;i<13;i++){const l=put(sp,leafG(.3+.08*(i%3),.028,.8+.5*(i%2)),i%2?m.leaf:m.leaf2,0,.13,0);l.rotation.set(0,i*2.4,0);l.rotateX(.3+(i%3)*.2)}

  yield;
  // ---- blackboard you can write on
  yield;
  const bd=thing('about',-2.62,3.72,-3.53);[[2.98,.07,0,.83],[2.98,.07,0,-.83],[.07,1.72,-1.455,0],[.07,1.72,1.455,0]].forEach(([w,h,x,y])=>box(bd,w,h,.06,m.oak,x,y,0,.01));
  yield;
  const chalk=(g,w,h)=>{g.fillStyle='#22332f';g.fillRect(0,0,w,h);for(let i=0;i<60;i++){const x=rnd()*w,y=rnd()*h,r=90+rnd()*160,a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,'rgba(225,235,228,.035)');a.addColorStop(1,'rgba(225,235,228,0)');g.fillStyle=a;g.fillRect(0,0,w,h)}
    g.lineWidth=5;g.lineCap='round';g.strokeStyle=g.fillStyle='rgba(238,243,236,.9)';g.font='700 100px Caveat,cursive';g.fillText("Hi, I'm Adib",56,128);g.fillStyle='rgba(247,214,150,.92)';g.font='700 60px Caveat,cursive';g.fillText('chemistry teacher',60,214);g.fillText('+ software builder',60,282);g.fillStyle='rgba(238,243,236,.9)';g.fillText('2H₂ + O₂ → 2H₂O',60,440);g.fillText('ΔH < 0',60,520);
    const cx=870,cy=330,r=112,p=[...Array(6)].map((_,i)=>[cx+r*Math.sin(i*Math.PI/3),cy-r*Math.cos(i*Math.PI/3)]);g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.stroke();g.beginPath();g.arc(cx,cy,68,0,7);g.stroke();g.beginPath();g.moveTo(...p[1]);g.lineTo(p[1][0]+66,p[1][1]-40);g.moveTo(...p[4]);g.lineTo(p[4][0]-66,p[4][1]+40);g.stroke();g.fillText('OH',p[1][0]+72,p[1][1]-42)};
  yield;
  parts.boardT=paint(1120,640,chalk);parts.board=print(bd,2.86,1.62,parts.boardT,0,0,.006,{rough:.92});box(bd,2.2,.03,.12,m.oak,0,-.88,.07,.006);[[-.4,m.paper],[-.2,m.paper],[.1,M('#e6c36a',{roughness:.95})]].forEach(([x,k])=>cyl(bd,.014,.014,.14,k,x,-.85,.09,{r:[0,.2,Math.PI/2],n:10}));box(bd,.24,.06,.09,m.walnut,.55,-.835,.08,.01);
  yield;
  // pinned papers beside the shelf
  yield;
  const pin=(x,y,w,h,r,f)=>{const g=Gp(room,x,y,-3.552,[0,0,r]);print(g,w,h,paint(Math.round(w*380),Math.round(h*380),f),0,0,0);ball(g,.018,m.coral,0,h/2-.05,.012,{n:10})};
  yield;
  pin(4.02,4.15,.95,.66,-.02,(g,w,h)=>{g.fillStyle='#f1ede2';g.fillRect(0,0,w,h);const C=['#d9728f','#e0a04e','#d8c66b','#7fae78','#6f9ec4','#8c86bd'],q=w/20;for(let c=0;c<18;c++)for(let r=0;r<7;r++){if((r===0&&c>0&&c<17)||((r===1||r===2)&&c>1&&c<12))continue;g.fillStyle=C[c<2?0:c<12?1+(r%2):c<16?3:c<17?4:5];g.fillRect(q+c*q+1,h*.2+r*q*1.12,q-2,q*1.12-2)}g.fillStyle='#26282d';g.font='700 20px Figtree,sans-serif';g.fillText('Periodic table',q,h*.13)});
  yield;
  [['#f0d77b',3.78,3.38,.05],['#a9d3c6',4.12,3.32,-.07],['#eeb0a0',4.0,2.95,.03]].forEach(([c,x,y,r])=>pin(x,y,.27,.27,r,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);g.fillStyle='rgba(40,40,50,.6)';for(let i=0;i<4;i++)g.fillRect(14,24+i*18,i===3?40:w-30,3)}));

  yield;
  // ---- printer
  yield;
  const cab=prop(-4.05,0,.95,Math.PI/2);box(cab,1.62,.92,.95,m.oak,0,.55,0,.012);[-.4,.4].forEach(x=>{box(cab,.77,.84,.025,m.pale,x,.55,.485,.008);cyl(cab,.017,.017,.035,m.brass,x*.2,.62,.51,{r:[Math.PI/2,0,0],n:14})});[[-.7,-.38],[.7,-.38],[-.7,.38],[.7,.38]].forEach(([x,z])=>cyl(cab,.028,.02,.1,m.iron,x,.05,z,{n:12}));
  yield;
  const pr=thing('paper',-4.05,1.01,.95,Math.PI/2);box(pr,1.14,.4,.74,m.shell,0,.21,0,.045,{q:3});box(pr,1.145,.012,.745,m.grey,0,.3,0,.004);slab(pr,.94,.06,.02,m.black,0,.17,.366);box(pr,.9,.018,.46,m.grey,0,.045,.56,.008);box(pr,.86,.5,.02,m.shell,0,.6,-.28,.02,{r:[-.35,0,0]});slab(pr,.76,.46,.012,m.paper,0,.66,-.27,{r:[-.35,0,0]});slab(pr,.24,.004,.13,m.black,.37,.411,.18);[0,1,2].forEach(i=>cyl(pr,.016,.016,.008,m.grey,.12+i*.06,.413,.2,{n:12}));parts.led=glow('#59f0b0',1.4,'B');parts.led.userData.e=2;ball(pr,.01,parts.led,.02,.412,.2,{n:8});
  yield;
  const exam=(n)=>paint(300,232,(g,w,h)=>{g.fillStyle='#fbfaf6';g.fillRect(0,0,w,h);g.fillStyle='#23262e';g.font='700 21px Figtree,sans-serif';g.fillText(['Chemistry paper 1','Organic chemistry','Energetics test'][n%3],18,34);g.fillStyle='#9a9da6';for(let i=0;i<8;i++)g.fillRect(18,54+i*19,[250,262,130,255,240,258,170,250][(i+n*3)%8],5)});
  yield;
  parts.sheets=[0,1,2].map(i=>{const s=put(pr,new T.BoxGeometry(.72,.004,.54),M('#ffffff',{map:exam(i),roughness:.95}),0,.062+i*.006,.62);return s});

  yield;
  // ---- parcel
  yield;
  const pc=thing('nari',2.72,.04,1.35,-.42);[[1.2,.74,.02,0,.37,.48,0],[1.2,.74,.02,0,.37,-.48,0],[.02,.74,.96,-.59,.37,0,0],[.02,.74,.96,.59,.37,0,0]].forEach(([w,h,d,x,y,z])=>slab(pc,w,h,d,m.kraft,x,y,z));slab(pc,1.18,.02,.96,m.kraftIn,0,.02,0);
  yield;
  parts.flaps=[[-.59,1],[.59,-1]].map(([x,s])=>{const g=Gp(pc,x,.74,0);slab(g,.56,.015,.95,m.kraft,-s*.28,0,0);g.rotation.z=s*.75;g.userData={s,open:s*.75,shut:s*3.1};return g});[[-.48,1],[.48,-1]].forEach(([z,s])=>{const g=Gp(pc,0,.74,z,[s*-.95,0,0]);slab(g,1.17,.015,.3,m.kraft,0,0,-s*.15)});
  yield;
  {const g=new T.PlaneGeometry(1.14,.92,30,26),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*13+p.getY(i)*7)*.022+Math.sin(p.getY(i)*23-p.getX(i)*9)*.018+(rnd()-.5)*.03);g.computeVertexNormals();put(pc,g,m.tissue,0,.55,0,{r:[-Math.PI/2,0,0]})}
  yield;
  parts.packs=[[-.3,.13,.2],[.02,-.15,-.15],[.32,.12,.1]].map(([x,z,r],i)=>{const g=Gp(pc,x,.62,z,[0,r,0]);box(g,.25,.12,.36,i===1?m.cream:m.rose,0,0,0,.035,{q:3});print(g,.13,.13,paint(64,64,(c,w,h)=>{c.fillStyle=i===1?'#efe6d6':'#d98a9f';c.fillRect(0,0,w,h);c.fillStyle=i===1?'#d98a9f':'#fff';c.beginPath();c.moveTo(32,52);c.bezierCurveTo(4,30,14,8,32,22);c.bezierCurveTo(50,8,60,30,32,52);c.fill()}),0,.0615,0,{r:[-Math.PI/2,0,0]});g.userData.y=.62;return g});
  yield;
  print(pc,.5,.32,paint(200,128,(g,w,h)=>{g.fillStyle='#f6f4ee';g.fillRect(0,0,w,h);g.fillStyle='#26282d';g.font='700 26px Figtree,sans-serif';g.fillText('NariCare',14,36);for(let i=0;i<34;i++)g.fillRect(14+i*5,78,1+(i*7%4),36);g.fillRect(14,50,110,4);g.fillRect(14,60,80,4)}),.1,.42,.4915);slab(pc,1.202,.09,.002,M('#c9a06f',{roughness:.35}),0,.68,.4912);

  yield;
  // ---- side table with a scale model of a school, still being built
  yield;
  const st=thing('acadrix',-1.0,0,1.65,.3);lathe(st,[[0,.6],[.64,.6],[.69,.615],[.7,.64],[.69,.665],[.64,.675],[0,.67]],m.walnut,0,0,0,{n:56});[0,1,2].forEach(i=>{const a=i*2.094+.3,b=V(Math.cos(a)*.38,.6,Math.sin(a)*.38),e=V(Math.cos(a)*.56,0,Math.sin(a)*.56),d=e.clone().sub(b),c=cyl(st,.03,.02,d.length(),m.walnut,0,0,0,{n:14});c.position.copy(b).addScaledVector(d,.5);c.quaternion.setFromUnitVectors(V(0,-1,0),d.normalize())});
  yield;
  const sc=Gp(st,0,.675,0);box(sc,1.02,.035,.78,M('#d8d3c6',{roughness:.9}),0,.018,0,.006);slab(sc,.9,.006,.3,M('#8fa07a',{roughness:1}),0,.038,.2);slab(sc,.16,.004,.34,m.paper,-.17,.043,.2);
  yield;
  const pane2=M('#33506b',{roughness:.12}),block=M('#efece4',{roughness:.7}),brick=M('#b8674a',{roughness:.85});
  yield;
  // finished wing
  yield;
  slab(sc,.42,.36,.28,block,-.24,.215,-.12);slab(sc,.46,.02,.32,brick,-.24,.405,-.12);[.13,.25,.355].forEach((y,j)=>{for(let i=0;i<5;i++)slab(sc,.05,.06,.006,pane2,-.41+i*.085,y-.015,.022)});slab(sc,.13,.1,.03,brick,-.24,.085,.03);slab(sc,.07,.08,.034,pane2,-.24,.075,.032);
  yield;
  tube(sc,[[-.44,.41,-.02],[-.44,.62,-.02]],.005,m.steel,{s:2,k:6});slab(sc,.1,.06,.003,m.coral,-.385,.59,-.02);
  yield;
  // wing under construction: bare floors, columns, scaffold
  yield;
  [0,1,2].forEach(f=>{slab(sc,.42,.014,.28,m.shell,.22,.045+f*.125,-.12);if(f<2)[-.19,0,.19].forEach(x=>[-.12,.12].forEach(z=>slab(sc,.018,.115,.018,m.grey,.22+x,.108+f*.125,-.12+z)))});slab(sc,.2,.1,.012,brick,.12,.1,.012);slab(sc,.09,.06,.012,brick,.32,.08,.012);
  yield;
  [0,1,2,3].forEach(i=>cyl(sc,.004,.004,.42,m.brass,.01+i*.14,.25,.055,{n:6}));[.14,.27,.4].forEach(y=>{cyl(sc,.0035,.0035,.44,m.brass,.22,y,.055,{r:[0,0,Math.PI/2],n:6});slab(sc,.42,.005,.05,m.pale,.22,y-.012,.05)});
  yield;
  [[-.44,.27],[-.36,.33],[.12,.3],[.42,.24]].forEach(([x,z],i)=>{cyl(sc,.006,.007,.06,m.walnut,x,.065,z,{n:7});ball(sc,.042+.008*(i%2),m.leaf2,x,.12,z,{n:12})});
  yield;
  const mast=Gp(sc,.42,.035,-.3);[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b])=>cyl(mast,.0045,.0045,.74,m.gold2||(m.gold2=M('#e0a838',{roughness:.45})),a*.02,.37,b*.02,{n:6}));for(let i=0;i<9;i++)[0,1].forEach(k=>cyl(mast,.003,.003,.085,m.gold2,k?0:.02*(i%2?1:-1),.04+i*.08,k?.02*(i%2?1:-1):0,{n:5,r:k?[0,0,.5*(i%2?1:-1)]:[.5*(i%2?1:-1),0,0]}));
  yield;
  const jib=Gp(mast,0,.75,0,[0,-2.5,0]);parts.jib=jib;box(jib,.05,.05,.05,m.gold2,0,0,0,.005);slab(jib,.62,.014,.014,m.gold2,.27,.03,0);slab(jib,.62,.008,.008,m.gold2,.27,.065,0);for(let i=0;i<8;i++)slab(jib,.006,.045,.006,m.gold2,0+i*.075,.047,0,{r:[0,0,i%2?.6:-.6]});slab(jib,.16,.012,.02,m.gold2,-.11,.03,0);box(jib,.06,.05,.04,m.grey,-.17,.01,0,.004);
  yield;
  parts.hook=Gp(jib,.42,.02,0);cyl(parts.hook,.002,.002,.16,m.iron,0,-.08,0,{n:5});slab(parts.hook,.09,.012,.05,brick,0,-.165,0);

  yield;
  // ---- tall bookcase: tools I use
  yield;
  const bc=thing('tools',6.0,0,-3.26);[-1,1].forEach(s=>box(bc,.06,4.7,.56,m.oak,s*1.02,2.35,0,.008));slab(bc,1.98,4.6,.03,m.pale,0,2.36,-.26);[.12,1.02,1.92,2.82,3.72,4.66].forEach(y=>box(bc,1.98,.05,.54,m.oak,0,y,0,.006));box(bc,1.98,.84,.03,m.pale,0,.57,.25,.008);slab(bc,.006,.8,.004,m.iron,0,.57,.267);[-.08,.08].forEach(x=>cyl(bc,.016,.016,.035,m.brass,x,.6,.28,{r:[Math.PI/2,0,0],n:14}));
  yield;
  const cols=['#8f3b2c','#e4dccb','#2c5a58','#32456b','#c39243','#3a3d45','#a9b4ad','#6d4a63','#d9d3c4','#4f6d4b'];
  yield;
  [[1.045,-.93,1.0],[1.945,-.93,.15],[1.945,.52,.95],[2.845,-.4,.93],[3.745,-.93,.3]].forEach(([y,a,b])=>{const row=Gp(bc,0,y,.02);let x=a;while(x<b-.09){const w=.06+rnd()*.07,h=.5+rnd()*.22;book(row,x,w,h,cols[rnd()*10|0]);x+=w+.004}});
  yield;
  {const g=Gp(bc,.34,1.945,.03);ball(g,.2,M('#4a7396',{roughness:.35}),0,.3,0,{n:28});tube(g,[[0,.53,0],[.17,.47,0],[.235,.3,0],[.17,.13,0],[0,.07,0]],.01,m.brass,{s:20});cyl(g,.1,.12,.03,m.walnut,0,.015,0);cyl(g,.012,.012,.06,m.brass,0,.05,0,{n:8})}
  yield;
  {const g=Gp(bc,-.68,2.845,.04);box(g,.44,.26,.2,m.walnut,0,.14,0,.02);print(g,.2,.2,paint(64,64,(c)=>{c.fillStyle='#22252b';c.fillRect(0,0,64,64);c.fillStyle='#3d424b';for(let i=0;i<64;i+=6)for(let j=0;j<64;j+=6)c.fillRect(i,j,3,3)}),-.09,.14,.1012);[.1,.17].forEach(x=>cyl(g,.022,.022,.02,m.brass,x,.17,.105,{r:[Math.PI/2,0,0],n:18}));tube(g,[[.17,.27,-.05],[.3,.55,-.07]],.004,m.steel,{s:2,k:5})}
  yield;
  {const g=Gp(bc,.62,3.745,.02);lathe(g,[[0,0],[.13,0],[.17,.05],[.18,.18],[.14,.27],[.15,.29],[.13,.29],[.12,.26],[0,.24]],M('#5b7f86',{roughness:.3}),0,0,0,{n:32});for(let i=0;i<20;i++){const l=put(g,leafG(.42+.2*(i%3)/2,.05,1.2+.7*(i%2)),i%3?m.leaf2:m.leaf,0,.25,0);l.rotation.set(0,i*2.4,0);l.rotateX(.6+(i%4)*.22)}}
  yield;
  [['#c9a878',-.55],['#8b97a5',.5]].forEach(([c,x])=>{box(bc,.66,.42,.42,cloth(c,{}),x,4.9,.02,.03);slab(bc,.16,.08,.004,m.paper,x,4.93,.234)});
  yield;
  // floor lamp behind the armchair
  yield;
  const fl=prop(7.65,0,-2.3,0,'lamp');cyl(fl,.24,.26,.04,m.iron,0,.02,0,{n:36});cyl(fl,.018,.018,3.3,m.iron,0,1.68,0,{n:12});parts.shade=glow('#ffcf94',.8,'A');parts.shade.side=T.DoubleSide;parts.shade.userData.e=2.4;lathe(fl,[[.27,3.72],[.4,3.18]],parts.shade,0,0,0,{n:40});parts.bulb2=glow('#ffc982',1.6,'A');parts.bulb2.userData.e=30;ball(fl,.1,parts.bulb2,0,3.42,0);
  yield;
  // ---- chair
  yield;
  const ch=prop(-2.55,0,-.3,.8,'chair');parts.chair=ch;for(let i=0;i<5;i++){const a=i*1.257,g=Gp(ch,0,0,0,[0,-a,0]);box(g,.5,.05,.07,m.iron,.27,.14,0,.02);cyl(g,.05,.05,.045,m.rubber,.5,.055,0,{r:[Math.PI/2,0,0],n:18});cyl(g,.012,.012,.07,m.steel,.5,.11,0,{n:8})}
  yield;
  const top=Gp(ch);parts.top=top;cyl(ch,.045,.045,.4,m.iron,0,.32,0);cyl(top,.028,.028,.34,m.steel,0,.64,0);box(top,.42,.04,.3,m.iron,0,.79,0,.01);
  yield;
  const cush=(w,h,d,puff)=>{const g=soft(new T.BoxGeometry(w,h,d,12,6,12),80),p=g.attributes.position,q=V();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const u=q.x/w*2,v=q.y/h*2,k=q.z/d*2,s=Math.pow(Math.abs(u),6)+Math.pow(Math.abs(k),6),f=1-.12*Math.min(1.6,s*.5);q.x*=1-.05*k*k*k*k;q.z*=1-.05*u*u*u*u;q.y=q.y*f+Math.sign(v)*puff*(1-u*u)*(1-k*k);p.setXYZ(i,q.x,q.y,q.z)}return wuv(soft(g,80),1.6)};
  yield;
  {  put(top,cush(.98,.13,.94,.035),m.seat,0,.88,0);put(top,cush(.92,.12,.92,.03),m.seat,0,1.52,-.47,{r:[Math.PI/2-.14,0,0]})}box(top,.09,.62,.03,m.iron,0,1.08,-.51,.01,{r:[-.1,0,0]});
  yield;
  [-1,1].forEach(s=>{tube(top,[[s*.4,.82,.1],[s*.56,.84,.1],[s*.57,1.14,.08]],.018,m.iron,{s:14});box(top,.08,.035,.4,m.rubber,s*.57,1.16,.06,.015)});

  yield;
  // ---- reading chair
  yield;
  const ac=prop(6.15,0,.15,-.62),tan=cloth('#b06f4c');[[-.62,-.5],[.62,-.5],[-.62,.55],[.62,.55]].forEach(([x,z])=>cyl(ac,.035,.022,.3,m.walnut,x,.15,z,{n:14}));put(ac,cush(1.5,.26,1.35,.02),tan,0,.42,0);put(ac,cush(1.1,.24,1.12,.05),tan,0,.66,.08);put(ac,cush(1.45,.26,1.35,.05),tan,0,1.12,-.6,{r:[Math.PI/2-.2,0,0]});[-1,1].forEach(s=>put(ac,cush(.26,.34,1.3,.02),tan,s*.7,.78,0));put(ac,cush(.62,.16,.6,.09),cloth('#d9cfb9'),.12,1.05,-.22,{r:[1.15,.1,.25]});
  yield;
  // framed print over the chair side of the wall
  yield;
  {const g=Gp(room,8.9,3.6,-3.54);box(g,1.5,1.9,.05,m.iron,0,0,0,.008);print(g,1.38,1.78,paint(276,356,(c,w,h)=>{c.fillStyle='#ece5d6';c.fillRect(0,0,w,h);[['#c4553a',138,150,74],['#2c5a58',100,214,56],['#d9a441',186,222,40]].forEach(([k,x,y,q])=>{c.globalAlpha=.88;c.fillStyle=k;c.beginPath();c.arc(x,y,q,0,7);c.fill()});c.globalAlpha=1}),0,0,.027)}

  yield;
  // ---- off the clock: a cat, a football and a burger
  // Smooth shapes come from a distance field turned into a mesh. Only + - * / and sqrt are used, so every browser builds the same mesh.
  yield;
  const mix3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
  yield;
  const ell=(x,y,z,c,r)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2],k=Math.sqrt(a*a+b*b+d*d),e=a/r[0],f=b/r[1],g=d/r[2];return k<1e-6?-Math.min(...r):k*(k-1)/Math.sqrt(e*e+f*f+g*g)};
  yield;
  const cone=(x,y,z,a,b,ra,rb)=>{const p=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],q=[x-a[0],y-a[1],z-a[2]],t=Math.max(0,Math.min(1,(p[0]*q[0]+p[1]*q[1]+p[2]*q[2])/(p[0]*p[0]+p[1]*p[1]+p[2]*p[2]))),u=q[0]-p[0]*t,v=q[1]-p[1]*t,w=q[2]-p[2]*t;return Math.sqrt(u*u+v*v+w*w)-ra-(rb-ra)*t};
  yield;
  const sm=(a,b,k)=>{const h=Math.max(0,k-Math.abs(a-b))/k;return Math.min(a,b)-h*h*k*.25};
  yield;
  // f(x,y,z) is the distance, look(x,y,z,n) gives [colour, fur length]
  yield;
  // Working these out takes seconds on a phone, so the finished shapes are kept in light/shapes.bin (see README). Each is stored
  // with a mark made from the code that shaped it: if that code has changed since, the shape is worked out again here
  const shapes=parts.shapes=[];let made=0;
  function* blob(f,lo,hi,s,look){
    const mark=[...(f+look+[lo,hi,s]).replace(/\r/g,'')].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261),k=ready[made++];let g;
    if(k&&k.mark===mark){g=new T.BufferGeometry();const n=k.tri.length,P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),F=new Float32Array(n);
      for(let i=0;i<n;i++){const v=k.tri[i];for(let j=0;j<3;j++){P[i*3+j]=k.min[j]+k.pos[v*3+j]*k.size[j]/16383;N[i*3+j]=k.nor[v*3+j]/511;C[i*3+j]=k.col[v*4+j]/1023}F[i]=k.col[v*4+3]/1023;if(i%6000===5999)yield}
      [['position',P,3],['normal',N,3],['color',C,3],['fl',F,1]].forEach(([q,a,w])=>g.setAttribute(q,new T.BufferAttribute(a,w)))}
    else g=yield* shape(f,lo,hi,s,look);
    shapes.push({mark,g});return g}
  function* shape(f,lo,hi,s,look){
    const N=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/s)+1),[nx,ny,nz]=N,at=(i,j,k)=>i+nx*(j+ny*k),F=new Float32Array(nx*ny*nz),I=new Int32Array(nx*ny*nz).fill(-1),P=[];
    for(let k=0;k<nz;k++,yield)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)F[at(i,j,k)]=f(lo[0]+i*s,lo[1]+j*s,lo[2]+k*s);
    for(let k=0;k<nz-1;k++,yield)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let n=0,x=0,y=0,z=0;const v=(a,b,c)=>F[at(i+a,j+b,k+c)],e=(a,b)=>{const p=v(...a),q=v(...b);if((p<0)!==(q<0)){const t=p/(p-q);x+=a[0]+(b[0]-a[0])*t;y+=a[1]+(b[1]-a[1])*t;z+=a[2]+(b[2]-a[2])*t;n++}};
      for(let a=0;a<2;a++)for(let b=0;b<2;b++){e([0,a,b],[1,a,b]);e([a,0,b],[a,1,b]);e([a,b,0],[a,b,1])}if(n){I[at(i,j,k)]=P.length;P.push([lo[0]+(i+x/n)*s,lo[1]+(j+y/n)*s,lo[2]+(k+z/n)*s])}}
    const T3=[],quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;flip?T3.push(a,c,b,a,d,c):T3.push(a,b,c,a,c,d)};
    for(let k=1;k<nz-1;k++,yield)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o=F[at(i,j,k)]<0;
      if(o!==F[at(i+1,j,k)]<0)quad(I[at(i,j-1,k-1)],I[at(i,j,k-1)],I[at(i,j,k)],I[at(i,j-1,k)],!o);
      if(o!==F[at(i,j+1,k)]<0)quad(I[at(i-1,j,k-1)],I[at(i-1,j,k)],I[at(i,j,k)],I[at(i,j,k-1)],!o);
      if(o!==F[at(i,j,k+1)]<0)quad(I[at(i-1,j-1,k)],I[at(i,j-1,k)],I[at(i,j,k)],I[at(i-1,j,k)],!o)}
    const e=s*.6,Nn=[],L2=[];for(const p of P){const[x,y,z]=p,a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=Math.sqrt(a*a+b*b+c*c)||1,n=[a/l,b/l,c/l];Nn.push(n);L2.push(look(x,y,z,n));if(Nn.length%150===0)yield}
    const g=new T.BufferGeometry(),A=(q,n)=>{const a=new Float32Array(T3.length*n);T3.forEach((v,i)=>a.set(q(v),i*n));return new T.BufferAttribute(a,n)};
    g.setAttribute('position',A(v=>P[v],3));g.setAttribute('normal',A(v=>Nn[v],3));g.setAttribute('color',A(v=>L2[v][0],3));g.setAttribute('fl',A(v=>[L2[v][1]],1));return g}
  yield;
  // Things that move carry their light with them: one light-map spot (pl), shaded by which way each face points
  yield;
  const spots=[];parts.spots=spots;
  yield;
  function spot(x,z,ref){const s={x,z,ref,pl:{value:new T.Vector2()}};spots.push(s);return s}
  yield;
  const free=(c,s,dir,o={},more)=>{const mt=new T.MeshStandardMaterial({color:lin(c),roughness:.6,...o});mt.onBeforeCompile=sh=>{lit(sh);sh.uniforms.pl=s.pl;sh.uniforms.sd={value:V(...dir).normalize()};
      sh.vertexShader=sh.vertexShader.replace('attribute vec2 luv;','uniform vec2 pl;varying vec3 vWn,vOb;').replace('vLm=luv;','vLm=pl;vOb=position;vWn=normalize(mat3(modelMatrix)*normal);');
      sh.fragmentShader=sh.fragmentShader.replace('varying vec2 vLm;','varying vec2 vLm;varying vec3 vWn,vOb;uniform vec3 sd;').replace('+amb0;','+amb0;lm*=.42+.34*vWn.y+.62*max(0.,dot(vWn,sd));');more?.(sh)};if(more)mt.customProgramCacheKey=()=>'ball';return mt};
  yield;
  // Fur: thin copies of the skin, each keeping only the strands that reach that high
  yield;
  const furs=[];parts.furs=furs;
  yield;
  function fur(p,g,len,comb,den,n=11){
    const skin=M('#c4bcb4',{vertexColors:true,roughness:.95});skin.userData.alb=[.42,.23,.1];const b=put(p,g,skin);
    for(let i=1;i<=n;i++){const mt=new T.MeshStandardMaterial({vertexColors:true,roughness:.8}),h=i/n;mt.onBeforeCompile=sh=>{lit(sh);Object.assign(sh.uniforms,{fh:{value:h},fr:{value:len},cb:{value:comb},dn:{value:den}});
        sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float fl;uniform float fh,fr;uniform vec3 cb;varying vec3 vRest;varying float vFl;').replace('vLm=luv;','vLm=luv;vRest=position;vFl=fl;transformed+=(normal*fh+cb*fh*fh)*fr*fl;');
        sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float fh,dn;varying vec3 vRest;varying float vFl;float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}')
          .replace('#include <color_fragment>','#include <color_fragment>\nvec3 q=vRest*dn,ce=floor(q),lo=fract(q)-.5;float far=smoothstep(.35,1.1,length(fwidth(q))),r=hs(ce);if(vFl<.05||mix(r,.62,far)<fh||dot(lo,lo)*(1.-far)>.55*(1.-fh/max(r,.01)))discard;diffuseColor.rgb*=(.62+.55*fh)*mix(1.,.82+.36*hs(ce+7.),clamp(vFl*1.3,0.,1.));')};
      const s=new T.Mesh(g,mt);s.userData.nb=1;s.userData.layer=i;s.raycast=()=>{};b.add(s);furs.push(s)}
    return b}
  yield;
  const GIN=lin('#d58a45').toArray(),STR=lin('#8f4a1d').toArray(),CRM=lin('#f6ecdd').toArray(),PNK=lin('#d98e84').toArray(),INK=lin('#2a1a12').toArray();
  yield;
  const wave=(v)=>{v=v-Math.floor(v);return v<.5?ss(0,.5,v):1-ss(.5,1,v)};
  yield;
  {
    yield;
    const cat=prop(.78,0,-.3,.42,'cat');parts.cat=cat;const X2=(x,a)=>Math.abs(x)-a;
    yield;
    const body=(x,y,z)=>{const s=Math.abs(x);let d=ell(x,y,z,[0,.21,-.1],[.225,.21,.25]);d=sm(d,cone(x,y,z,[0,.27,-.03],[0,.56,.08],.19,.118),.12);d=sm(d,ell(x,y,z,[0,.46,.115],[.122,.17,.105]),.07);d=sm(d,cone(x,y,z,[0,.56,.08],[0,.7,.12],.112,.1),.06);
      d=sm(d,ell(s,y,z,[.165,.17,.02],[.085,.145,.17]),.05);d=sm(d,ell(s,y,z,[.17,.035,.19],[.05,.038,.095]),.04);d=sm(d,cone(s,y,z,[.07,.42,.13],[.062,.07,.225],.066,.04),.05);d=sm(d,ell(s,y,z,[.063,.036,.258],[.047,.038,.066]),.03);return Math.max(d,.003-y)};
    yield;
    cat.body=fur(cat,yield* blob(body,[-.32,-.03,-.42],[.32,.86,.4],.0185,(x,y,z,n)=>{const s=Math.abs(x),chest=ss(.02,.14,z-s*.75-.02)*ss(.2,.34,y)*(1-ss(.6,.72,y)*.2),paw=1-ss(.055,.12,y),stripe=ss(.55,.85,wave(y*7.4+z*2.6+s*1.8))*(1-chest)*(1-paw);let c=mix3(GIN,STR,stripe*.85);c=mix3(c,CRM,Math.max(chest,paw*ss(.05,.14,z)));return[c,paw>.6?.45:1-.25*paw+.35*chest]}),.036,V(0,-.55,-.1),165);
    // tail, curled round to the front
    yield;
    const tp=[[.02,.075,-.3],[.2,.055,-.29],[.315,.05,-.14],[.335,.048,.05],[.27,.046,.21],[.15,.046,.31]],tail=Gp(cat);parts.tail=tail;
    yield;
    fur(tail,yield* blob((x,y,z)=>{let d=9;for(let i=0;i<5;i++)d=sm(d,cone(x,y,z,tp[i],tp[i+1],.052-i*.0045,.0475-i*.0045),.02);return Math.max(d,.003-y)},[-.08,-.03,-.42],[.44,.17,.42],.0165,(x,y,z)=>[mix3(GIN,STR,z>.2&&x<.24?.95:ss(.5,.8,wave(z*6.5+x*1.5))*.85),1]),.034,V(0,-.1,.3),165);
    yield;
    const hd=Gp(cat,0,.735,.135);parts.catHead=hd;
    yield;
    const head=(x,y,z)=>{const s=Math.abs(x);let d=ell(x,y,z,[0,.014,0],[.146,.138,.135]);d=sm(d,ell(s,y,z,[.066,-.04,.055],[.07,.058,.068]),.05);d=sm(d,cone(x,y,z,[0,.045,.095],[0,-.018,.135],.028,.022),.05);d=sm(d,ell(s,y,z,[.026,-.044,.13],[.034,.027,.034]),.025);d=sm(d,ell(x,y,z,[0,-.072,.108],[.03,.022,.028]),.025);
      let e=cone(s,y,z,[.08,.092,-.005],[.112,.222,-.014],.056,.008);e=Math.max(e,-ell(s,y,z,[.092,.148,.052],[.037,.075,.05]));d=sm(d,e,.03);return Math.max(d,-ell(s,y,z,[.062,.018,.135],[.03,.027,.026]))};
    yield;
    const skull=fur(hd,yield* blob(head,[-.2,-.13,-.19],[.2,.25,.2],.0115,(x,y,z,n)=>{const s=Math.abs(x),ex=(s-.062)/.036,ey=(y-.018)/.032,eye=z>.06?Math.sqrt(ex*ex+ey*ey):9,ear=y>.13&&s>.045,inner=ear&&y>.14&&n[2]>.5&&s>.062&&z>-.02,muz=ss(-.005,-.05,y-(z-.1)*.2)*ss(.03,.09,z),blaze=(1-ss(.012,.03,s))*ss(.09,.12,z)*(1-ss(.03,.07,y));
      let c=mix3(GIN,STR,(ear?.25:0)+(y>.05&&!ear?ss(.5,.8,wave(s*17+.32))*ss(-.02,.04,z)*.85:y<=.05&&s>.09?ss(.5,.8,wave(y*15+z*3))*.7:0));c=mix3(c,CRM,Math.max(muz,blaze*.8));if(inner)c=mix3(PNK,CRM,.25);c=mix3(INK,c,ss(.86,1.06,eye));return[c,inner?.15:ear?.4:eye<1.5?.12:z>.13?.2:muz>.5?.45:.9]}),.026,V(0,-.1,-.45),270);
    yield;
    skull.userData.den=1.6;
    yield;
    const cs=spot(.95,-.02,'floor'),cd=[.25,.6,.75],cf=(c,o)=>free(c,cs,cd,o);const eyes=Gp(hd);parts.catEyes=eyes;[-1,1].forEach(s=>{const e=Gp(eyes,s*.0615,.018,.1,[-.04,s*.2,0]);const ld=put(e,new T.SphereGeometry(.0335,28,12,0,Math.PI*2,0,Math.PI/2),cf('#d58a45',{side:T.DoubleSide,roughness:.9}),0,0,0,{nb:1});e.userData.lid=ld;e.userData.low=put(e,new T.SphereGeometry(.0334,28,12,0,Math.PI*2,Math.PI/2,Math.PI/2),cf('#d99a5c',{side:T.DoubleSide,roughness:.9}),0,0,0,{nb:1});put(ld,new T.TorusGeometry(.0333,.0016,6,40),cf('#2a1a12'),0,0,0,{nb:1,r:[Math.PI/2,0,0]});ball(e,.031,cf('#c8c648',{roughness:.05}),0,0,0,{n:28,nb:1});const pu=ball(e,.0215,cf('#08080a',{roughness:.03}),0,0,.0128,{n:24,nb:1});pu.scale.set(.42,.86,.9);const gl=ball(e,.0042,new T.MeshBasicMaterial({color:0xffffff}),s*.002+.009,.012,.031,{n:10,nb:1});e.userData.gl=gl});
    yield;
    const nz=ball(hd,.013,cf('#d9857a',{roughness:.35}),0,-.021,.158,{n:16,nb:1});nz.scale.set(1.15,.75,.7);[-1,1].forEach(s=>{tube(hd,[[0,-.03,.163],[s*.004,-.047,.164],[s*.022,-.056,.157]],.0021,cf('#6a3a2a'),{s:8,k:5,nb:1});[[.012,.05],[-.004,.02],[-.02,-.02]].forEach(([a,b])=>tube(hd,[[s*.04,-.042+a*.6,.15],[s*.12,-.036+a*1.6,.15],[s*.2,-.05+a*3+b*.2,.12]],.0011,cf('#fffaf0',{roughness:.5}),{s:8,k:4,nb:1}))});
  }
  yield;
  {
    // football: 12 pentagons and 20 hexagons, worked out per pixel so it can spin under fixed light
    yield;
    const f=prop(-.12,.235,.02,0,'ball'),s=spot(-.12,.02,'floor'),rot={value:new T.Matrix3()};parts.ball=f;f.rot=rot;f.spot=s;const g=1.618034,a=.525731,b=.850651,c=.57735,d=.934172,e=.356822,PV=[],HV=[];
    yield;
    [-1,1].forEach(i=>[-1,1].forEach(j=>{PV.push(V(0,i*a,j*b),V(i*a,j*b,0),V(j*b,0,i*a));HV.push(V(0,i*e,j*d),V(i*e,j*d,0),V(j*d,0,i*e));[-1,1].forEach(k=>HV.push(V(i*c,j*c,k*c)))}));
    yield;
    const mt=free('#f4f3ef',s,[.25,.9,.45],{roughness:.34},sh=>{sh.uniforms.rot=rot;sh.uniforms.pv={value:PV};sh.uniforms.hv={value:HV};sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform mat3 rot;uniform vec3 pv[12],hv[20];')
      .replace('#include <color_fragment>','#include <color_fragment>\nvec3 bd=rot*normalize(vOb);float p1=-9.,p2=-9.,h1=-9.,h2=-9.;for(int i=0;i<12;i++){float q=dot(bd,pv[i])/.9393;if(q>p1)p1=q;}for(int i=0;i<20;i++){float q=dot(bd,hv[i])/.9149;if(q>h1){h2=h1;h1=q;}else if(q>h2)h2=q;}float aw=fwidth(p1)+fwidth(h1)+.002,pn=smoothstep(-aw,aw,p1-h1),sm=min(abs(p1-h1),pn>.5?1.:h1-h2);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.02,.026),pn);diffuseColor.rgb*=mix(1.,.3+.7*smoothstep(.002,.005+aw,sm),1.-pn*.4);')});
    yield;
    put(f,new T.SphereGeometry(.235,56,40),mt,0,0,0,{nb:1});
    yield;
    const sh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:new T.CanvasTexture(canvas(64,64,q=>{const w=q.createRadialGradient(32,32,2,32,32,32);w.addColorStop(0,'rgba(3,5,10,.95)');w.addColorStop(.45,'rgba(3,5,10,.5)');w.addColorStop(1,'rgba(3,5,10,0)');q.fillStyle=w;q.fillRect(0,0,64,64)}))}));sh.userData.nb=1;sh.raycast=()=>{};sh.rotation.x=-Math.PI/2;sh.position.set(-.12,.004,.02);room.add(sh);parts.ballSh=sh;
  }
  yield;
  {
    yield;
    const pl=prop(2.42,Y,-1.78,0,'burger'),s=spot(1.98,-1.5,'desk'),D=[.55,.75,.1];pl.spot=s;lathe(pl,[[0,.012],[.17,.012],[.19,0],[.2,.008],[.3,.038],[.305,.044],[.297,.046],[.19,.02],[0,.02]],m.cream,0,0,0,{n:56});
    yield;
    const bun=o=>free('#b8732f',s,D,{roughness:.42,...o}),lay=[];parts.layers=lay;const layer=(y,k)=>{const q=Gp(pl,-.07,.02+y,.02);q.userData={y:.02+y,k};lay.push(q);return q};
    yield;
    let q=layer(0,0);lathe(q,[[0,0],[.12,0],[.15,.012],[.162,.035],[.156,.058],[.145,.064]],bun(),0,0,0,{n:44});lathe(q,[[.146,.063],[0,.066]],free('#ecc988',s,D),0,0,0,{n:44});
    yield;
    q=layer(.062,.12);{const g=new T.CylinderGeometry(.163,.165,.052,56,4),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z);if(r>.1){const w=1+Math.sin(x*91+y*40)*Math.cos(z*83-y*31)*.022-Math.pow(Math.abs(y)/.026,4)*.05;p.setX(i,x*w);p.setZ(i,z*w)}}g.computeVertexNormals();put(q,g,free('#4f2a18',s,D,{roughness:.62,bumpMap:bPlaster,bumpScale:.004}),0,.026,0)}
    yield;
    q=layer(.115,.2);{const g=new T.PlaneGeometry(.29,.29,20,20);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getZ(i)),k=Math.max(0,r-.152);p.setY(i,.006-k*.95);if(k>0){const q=1-k*.9;p.setX(i,p.getX(i)*q);p.setZ(i,p.getZ(i)*q)}}g.computeVertexNormals();put(q,g,free('#f0a92c',s,D,{roughness:.34,side:T.DoubleSide}),0,0,0,{r:[0,.5,0]})}
    yield;
    q=layer(.122,.32);[[-.06,.02],[.065,-.03],[.01,.075]].forEach(([x,z],i)=>{cyl(q,.078,.078,.017,free('#c93a26',s,D,{roughness:.25}),x,.01+i*.002,z,{n:32});cyl(q,.066,.066,.0185,free('#e0664a',s,D,{roughness:.25}),x,.01+i*.002,z,{n:28})});
    yield;
    q=layer(.142,.42);{const g=new T.RingGeometry(.02,.192,180,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),r=Math.hypot(x,y),t=Math.atan2(y,x),k=Math.pow(Math.max(0,(r-.1)/.09),1.6);p.setXYZ(i,x*(1+k*.05*Math.sin(t*5)),k*(Math.sin(t*13)*.0095+Math.sin(t*7+1)*.008-.012)+.004,-y*(1+k*.05*Math.sin(t*5)))}g.computeVertexNormals();put(q,g,free('#6fa63c',s,D,{roughness:.45,side:T.DoubleSide}))}
    yield;
    q=layer(.152,.62);lathe(q,[[0,0],[.15,.002],[.168,.022],[.17,.048],[.158,.085],[.128,.118],[.085,.139],[.04,.148],[0,.15]],bun(),0,0,0,{n:52});{const seeds=[];for(let i=0;i<46;i++){const t=i*2.399963,r=.012+.128*Math.sqrt(i/46),h=.151-Math.pow(r/.17,2.3)*.075,g=new T.SphereGeometry(.0085,8,6).toNonIndexed();g.scale(.62,.4,1);g.rotateY(t*3.1);g.rotateX(Math.cos(t)*r*3.4*.5);g.translate(Math.sin(t)*r,h,Math.cos(t)*r);seeds.push(g)}put(q,merge(seeds),free('#f4e3b8',s,D,{roughness:.5}))}
    // fries in a paper carton
    yield;
    const ct=Gp(pl,.17,.022,-.02,[0,-.35,0]);{const sh=new T.Shape();sh.moveTo(-.06,0);sh.lineTo(.06,0);sh.lineTo(.088,.15);sh.quadraticCurveTo(0,.1,-.088,.15);const g=new T.ShapeGeometry(sh,14);put(ct,g,M('#c7402e',{roughness:.6,side:T.DoubleSide}),0,0,.04);const g2=new T.ShapeGeometry((()=>{const h=new T.Shape();h.moveTo(-.06,0);h.lineTo(.06,0);h.lineTo(.088,.15);h.quadraticCurveTo(0,.215,-.088,.15);return h})(),14);put(ct,g2,M('#c7402e',{roughness:.6,side:T.DoubleSide}),0,0,-.035);[-1,1].map(k=>put(ct,new T.BufferGeometry().setFromPoints([V(k*.06,0,.04),V(k*.088,.15,.04),V(k*.088,.15,-.035),V(k*.06,0,.04),V(k*.088,.15,-.035),V(k*.06,0,-.035)]).setAttribute('uv',new T.BufferAttribute(new Float32Array(12),2)),M('#a83324',{roughness:.6,side:T.DoubleSide}))).forEach(o=>o.geometry.computeVertexNormals())}
    yield;
    for(let i=0;i<19;i++)box(ct,.017,.17+.05*((i*7)%5)/5,.017,M(['#e8b64c','#f0c766','#dba33a'][i%3],{roughness:.6}),-.062+(i%7)*.0205,.125+.02*((i*3)%4)/4,-.018+Math.floor(i/7)*.02,.003,{q:1,r:[((i*5)%7-3)*.03,0,-((i%7)-3)*.06]});
  }
  yield;
  parts.layers.forEach(g=>g.children.forEach(o=>o.userData.den=.2));
  yield;
  // Find the light-map spot under a point on the floor or desk
  yield;
  function* spotLight(){room.updateMatrixWorld(true);yield;const bb=new T.Box3(),tri={floor:[],desk:[]},v=V();for(const o of baked){const p=o.geometry.attributes.position,u=o.geometry.attributes.luv;if(!u)continue;o.geometry.boundingBox||o.geometry.computeBoundingBox();bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);if(Math.abs(bb.max.y)>.003&&!(bb.max.y>Y-.004&&bb.max.y<Y+.004))continue;yield;for(let i=0;i<p.count;i+=3){const q=[0,1,2].map(k=>v.fromBufferAttribute(p,i+k).applyMatrix4(o.matrixWorld).toArray()),y=(q[0][1]+q[1][1]+q[2][1])/3,w=Math.abs(y)<.002?'floor':Math.abs(y-Y)<.003?'desk':0;if(w&&Math.abs(q[0][1]-q[1][1])+Math.abs(q[0][1]-q[2][1])<.002)tri[w].push([q,[0,1,2].map(k=>[u.getX(i+k),u.getY(i+k)])])}}yield;
    spots.forEach(s=>{for(const[q,u]of tri[s.ref]){const d=(q[1][0]-q[0][0])*(q[2][2]-q[0][2])-(q[2][0]-q[0][0])*(q[1][2]-q[0][2]);if(Math.abs(d)<1e-7)continue;const x=s.x-q[0][0],z=s.z-q[0][2],a=(x*(q[2][2]-q[0][2])-(q[2][0]-q[0][0])*z)/d,b=((q[1][0]-q[0][0])*z-x*(q[1][2]-q[0][2]))/d;if(a>=0&&b>=0&&a+b<=1){const U=k=>(u[0][k]+(u[1][k]-u[0][k])*a+(u[2][k]-u[0][k])*b)/65535;s.pl.value.set(U(0),U(1));s.ok=1;break}}})}

  yield;
  parts.me=yield* makeMe(T,{V,lin,ell,cone,sm,ss,blob,free,spot,Gp,put,ball,tube,lathe,cyl,top,furs,ground:parts.ballSh});
  // ---- the chapterwise booklets, on a small stand
  yield;
  {const bk=thing('books',4.2,0,-.15,.04),s=spot(4.15,.5,'floor'),D=[.2,.5,.85],wood=free('#7a5030',s,D,{roughness:.62}),page=free('#e9e4d8',s,D,{roughness:.9}),cover=parts.covers=free('#16203a',s,D,{roughness:.42}),N={nb:1};
    [-1,1].forEach(k=>box(bk,.055,1.46,.075,wood,k*.76,.73,-.14,.012,{nb:1,r:[-.16,0,0]}));box(bk,1.5,.05,.05,wood,0,.08,-.03,.01,N);box(bk,1.5,.055,.05,wood,0,1.4,-.245,.01,N);
    const w=.44,h=w*467/330,A=[1024,951];
    [0,1].forEach(r=>{const y=r?.12:.79,z=r?.1:-.1,t=Gp(bk,0,y,z,[-.16,0,0]);box(t,1.6,.035,.17,wood,0,0,.02,.008,N);box(t,1.6,.06,.022,wood,0,.025,.105,.007,N);box(t,1.5,.04,.03,wood,0,h*.8,-.07,.008,N);
      for(let c=0;c<3;c++){const b=Gp(t,(c-1)*.505,.02+h/2,.03,[-.02,0,(c-1)*-.006]);box(b,w-.012,h-.012,.05,page,0,0,-.004,.004,N);box(b,w,h,.008,cover,0,0,-.033,.003,N);
        const g=new T.PlaneGeometry(w,h),u=g.attributes.uv,X0=c*347/A[0],Y0=1-r*484/A[1];for(let i=0;i<4;i++)u.setXY(i,X0+u.getX(i)*330/A[0],Y0-(1-u.getY(i))*467/A[1]);put(b,g,cover,0,0,.0225,N)}});
    const f=new T.Mesh(parts.ballSh.geometry,parts.ballSh.material.clone());f.userData.nb=1;f.raycast=()=>{};f.rotation.x=-Math.PI/2;f.position.set(0,.006,0);f.scale.set(2.1,.75,1);f.material.opacity=.8;bk.add(f)}
  // Static meshes in a fixed order: the baker and the page must agree on it
  const baked=[];room.traverse(o=>{if(o.isMesh&&!o.userData.nb)baked.push(o)});
  // Things hung up after the light was baked borrow the light of the wall behind them
  const late=[];
  function hang(im){
    const g=Gp(room,-.79,3.98,-3.54);g.userData={id:'about',late:1};const add=(w,h,d,mt,z)=>{const a=new T.Mesh(rb(w,h,d,.008),mt);a.position.z=z;g.add(a);late.push(a);return a};
    const sh=new T.Mesh(new T.PlaneGeometry(.86,1.0),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:new T.CanvasTexture(canvas(64,64,c=>{const a=c.createRadialGradient(32,32,12,32,32,32);a.addColorStop(0,'rgba(5,8,16,.6)');a.addColorStop(1,'rgba(5,8,16,0)');c.fillStyle=a;c.fillRect(0,0,64,64)}))}));sh.position.set(.03,-.05,-.012);g.add(sh);
    add(.58,.7,.035,m.oak,.01);add(.52,.64,.01,m.paper,.026);const tx=new T.Texture(im);tx.encoding=T.sRGBEncoding;tx.anisotropy=8;tx.needsUpdate=true;const p=new T.Mesh(new T.PlaneGeometry(.44,.55).toNonIndexed(),M('#ffffff',{map:tx,roughness:.45}));p.position.z=.032;g.add(p);late.push(p);
  }
  function lightLate(){
    const p=parts.wall.geometry.attributes.position,u=parts.wall.geometry.attributes.luv,o=parts.wall.position;let i=0;while(!(p.getZ(i)>.07&&p.getZ(i+1)>.07&&p.getZ(i+2)>.07))i+=3;
    const A=[0,1,2].map(k=>[p.getX(i+k)+o.x,p.getY(i+k)+o.y,u.getX(i+k),u.getY(i+k)]),d=(A[1][0]-A[0][0])*(A[2][1]-A[0][1])-(A[2][0]-A[0][0])*(A[1][1]-A[0][1]),v=V();room.updateMatrixWorld(true);
    late.forEach(m=>{const q=m.geometry.attributes.position,L2=new Uint16Array(q.count*2);for(let j=0;j<q.count;j++){v.fromBufferAttribute(q,j).applyMatrix4(m.matrixWorld);const x=v.x-A[0][0],y=v.y-A[0][1],s=(x*(A[2][1]-A[0][1])-(A[2][0]-A[0][0])*y)/d,w=((A[1][0]-A[0][0])*y-x*(A[1][1]-A[0][1]))/d;L2[j*2]=A[0][2]+s*(A[1][2]-A[0][2])+w*(A[2][2]-A[0][2]);L2[j*2+1]=A[0][3]+s*(A[1][3]-A[0][3])+w*(A[2][3]-A[0][3])}m.geometry.setAttribute('luv',new T.BufferAttribute(L2,2,true))});
  }
  function* useLight(uv){let k=0;baked.forEach(o=>{const n=o.geometry.attributes.position.count,a=uv.subarray(k,k+n*2);o.geometry.setAttribute('luv',new T.BufferAttribute(a,2,true));k+=n*2});yield;yield* spotLight();const s=parts.sheets;s[0].geometry.attributes.luv=s[1].geometry.attributes.luv=s[2].geometry.attributes.luv}
  // Things that never move apart from each other become one mesh per material, so there is far less to draw
  function* join(){
    room.updateMatrixWorld(true);const D=new Set([room]),add=o=>{if(o&&o.isObject3D)D.add(o);else if(Array.isArray(o))o.forEach(add)};Object.values(parts).forEach(add);props.forEach(add);parts.cand.forEach(g=>D.add(g.b));room.traverse(o=>{const u=o.userData;if(u.id||u.act||u.nb||u.y!==undefined)D.add(o)});yield;
    const B=new Map(),id=t=>t?t.uuid:0,mk=m=>m.userData.lay||m.onBeforeCompile!==lit?m.uuid:[m.color.getHexString(),id(m.map),id(m.bumpMap),m.bumpScale,m.roughness,id(m.roughnessMap),m.metalness,m.side].join();
    baked.forEach(o=>{const a=o.geometry.attributes;if(D.has(o)||a.color||!a.luv||o.children.length)return;let p=o.parent;while(!D.has(p))p=p.parent;const k=p.uuid+mk(o.material);(B.get(k)||B.set(k,{p,l:[]}).get(k)).l.push(o)});
    const X=new T.Matrix4(),N3=new T.Matrix3(),v=V();
    for(const{p,l}of B.values()){if(l.length<2)continue;const n=l.reduce((a,o)=>a+o.geometry.attributes.position.count,0),P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),L2=new Uint16Array(n*2);let i=0;X.copy(p.matrixWorld).invert();
      for(const o of l){const a=o.geometry.attributes,c=a.position.count,Q=new T.Matrix4().multiplyMatrices(X,o.matrixWorld);N3.getNormalMatrix(Q);for(let j=0;j<c;j++){v.fromBufferAttribute(a.position,j).applyMatrix4(Q).toArray(P,(i+j)*3);v.fromBufferAttribute(a.normal,j).applyMatrix3(N3).normalize().toArray(N,(i+j)*3)}if(a.uv)U.set(a.uv.array,i*2);L2.set(a.luv.array,i*2);i+=c;o.parent.remove(o);if(i%3000<c)yield}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setAttribute('luv',new T.BufferAttribute(L2,2,true));g.computeBoundingSphere();const o=new T.Mesh(g,l[0].material);o.matrixAutoUpdate=false;p.add(o);yield}
  }
  return{join,hang,lightLate,room,O,props,parts,L,baked,useLight,redraw,glass,lit,chalk};
}
