// Outside, at night: a block of flats with the power out in every window but one.
// Nothing here is lit live. Moonlight with the warm spill from the one lit window, and plain daylight, are both worked out
// once per corner, and the page fades between the two.
// The origin is the middle of the lit window; the page puts it right behind the camera's place in the room.
function* outsideSteps(T){
  const g=new T.Group(),V=(x,y,z)=>new T.Vector3(x,y,z),lin=c=>new T.Color(c).convertSRGBToLinear();
  let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const BW=7.6,FH=7.2,WW=5.2,WH=3.8,COLS=3,UP=2,DOWN=8; // bays each side, floors above and below
  const moon=V(-.5,.62,.6).normalize(),AMB=lin('#8ea6d8').multiplyScalar(.2),MOON=lin('#a9c0f0').multiplyScalar(.52),WARM=lin('#ffb45e');
  const sun=V(.42,.7,.58).normalize(),SKY=lin('#a9c8ea').multiplyScalar(.62),SUN=lin('#fff0d6').multiplyScalar(1.05);
  // What each night colour is by day
  const DAY={'#7d7a78':'#ecd9bf','#928f8b':'#f4ebdd','#5e6168':'#7a828c','#232c40':'#8db4d0','#1d2537':'#7499b8','#4b4f58':'#4d5560','#39415a':'#e6e2d8','#8b8f94':'#eceeee','#3a3f49':'#59616b','#6a6f78':'#a9b4bd','#141a28':'#7d95a8','#3c4252':'#cdb79f','#343a4a':'#b4c0c8','#3a4050':'#d6c6ae','#3f4556':'#c3a793','#323848':'#b9c6d0','#303646':'#c2cdd6'};
  const P=[],C=[],E=[],a=V(),b=V(),c=V(),n=V(),m=V(),col=new T.Color();
  // Add a shape in one colour. spill: how strongly the lit window reaches it
  function add(geo,x,y,z,hex,spill=1){
    const q=geo.index?geo.toNonIndexed():geo,p=q.attributes.position,base=lin(hex),bd=lin(DAY[hex]||hex);
    for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);n.copy(b).sub(a).cross(m.copy(c).sub(a)).normalize();
      for(const v of[a,b,c]){const X=v.x+x,Y=v.y+y,Z=v.z+z,lit=Math.max(0,n.dot(moon)),dl=Math.max(0,n.dot(sun)),up=.8+.2*n.y;
        const dx=Math.max(0,Math.abs(X)-WW/2),dy=Math.max(0,Math.abs(Y)-WH/2),r=Math.sqrt(dx*dx+dy*dy+Z*Z*.3),k=spill*.9*Math.exp(-r*.62)*(.45+.55*Math.max(0,-(n.x*Math.sign(X)*(dx>0?1:0)+n.y*Math.sign(Y)*(dy>0?1:0))+n.z*.35));
        col.setRGB(base.r*(AMB.r+MOON.r*lit+WARM.r*k),base.g*(AMB.g+MOON.g*lit+WARM.g*k),base.b*(AMB.b+MOON.b*lit+WARM.b*k));
        P.push(X,Y,Z);C.push(col.r,col.g,col.b);E.push(bd.r*(SKY.r*up+SUN.r*dl),bd.g*(SKY.g*up+SUN.g*dl),bd.b*(SKY.b*up+SUN.b*dl))}}
  }
  const box=(w,h,d,x,y,z,hex,spill)=>add(new T.BoxGeometry(w,h,d),x,y,z,hex,spill);
  const flat=(w,h,x,y,z,hex,sx=1,sy=1)=>add(new T.PlaneGeometry(w,h,sx,sy),x,y,z,hex);
  const WALL='#7d7a78',BAND='#928f8b',FRAME='#5e6168',GLASS='#232c40',METAL='#4b4f58';

  yield;
  const left=-(COLS+.5)*BW,right=-left,roof=(UP+.5)*FH+.6,base=-(DOWN+.5)*FH;
  // front wall, in four pieces round the lit window, finely cut near it so the glow falls off smoothly
  const hx=WW/2,hy=WH/2,NX=BW*1.5,NY=FH*1.5;
  [[-NX,-hx,-NY,NY,14,26],[hx,NX,-NY,NY,14,26],[-hx,hx,hy,NY,14,16],[-hx,hx,-NY,-hy,14,16],[left,-NX,base,roof,1,1],[NX,right,base,roof,1,1],[-NX,NX,NY,roof,1,1],[-NX,NX,base,-NY,1,1]].forEach(([x0,x1,y0,y1,sx,sy])=>flat(x1-x0,y1-y0,(x0+x1)/2,(y0+y1)/2,0,WALL,sx,sy));
  yield;
  // the side that the camera can see, and the roof
  add(new T.PlaneGeometry(26,roof-base).rotateY(Math.PI/2),right,(roof+base)/2,-13,WALL,0);add(new T.PlaneGeometry(26,roof-base).rotateY(-Math.PI/2),left,(roof+base)/2,-13,WALL,0);
  box(right-left+1,1.1,.9,0,roof+.3,-.1,BAND);
  box(9,6,8,-9,roof+3.6,-9,WALL,0);box(9.8,.5,8.8,-9,roof+6.8,-9,BAND,0);[[7,0],[11.6,-1.5]].forEach(([x,z])=>{add(new T.CylinderGeometry(1.9,1.9,3.4,20),x,roof+4.2,z-7,'#6a6f78',0);add(new T.ConeGeometry(2,.8,20),x,roof+6.3,z-7,'#6a6f78',0);[-1,1].forEach(s=>box(.25,2.4,.25,x+s*1.3,roof+1.6,z-7,METAL,0))});
  [[16,7],[17.4,5]].forEach(([x,h])=>{box(.14,h,.14,x,roof+h/2+.6,-4,METAL,0);for(let i=0;i<4;i++)box(1.8-i*.3,.08,.08,x,roof+h-.4-i*.6,-4,METAL,0)});
  yield;
  for(let f=-DOWN;f<=UP;f++){
    const y=f*FH;box(right-left+.5,.34,.42,0,y-FH/2,.16,BAND);
    for(let k=-COLS;k<=COLS;k++){
      const x=k*BW,mine=!f&&!k,bal=Math.abs(k)===2;
      // frame and sill stand proud of the wall
      [[WW+.5,.25,0,hy+.12],[.25,WH,-hx-.12,0],[.25,WH,hx+.12,0]].forEach(([w,h,X,Y])=>box(w,h,.3,x+X,y+Y,.12,FRAME));box(WW+.9,.26,.75,x,y-hy-.13,.32,BAND);
      box(WW+1.1,.18,1.1,x,y+hy+.62,.5,BAND);
      if(mine)continue;
      // black glass: only a trace of sky in the upper panes
      const p=new T.PlaneGeometry(WW,WH,1,3);add(p,x,y,.03,rnd()<.5?GLASS:'#1d2537');
      [-WW/4,WW/4].forEach(s=>box(.12,WH,.1,x+s*(rnd()<.3?.7:1),y,.08,FRAME));box(WW,.1,.1,x,y+WH*.18,.08,FRAME);
      if(rnd()<.55){const w=.8+rnd()*1.5;flat(w,WH*.96,x+(rnd()<.5?-1:1)*(hx-w/2),y,.045,'#39415a')}
      if(bal){box(BW-1,.3,2.6,x,y-hy-.75,1.3,BAND);box(BW-1,.12,.12,x,y-hy+.95,2.5,METAL);box(.12,.12,2.5,x-(BW-1)/2,y-hy+.95,1.25,METAL);box(.12,.12,2.5,x+(BW-1)/2,y-hy+.95,1.25,METAL);for(let i=0;i<=14;i++)box(.07,1.6,.07,x-(BW-1)/2+i*(BW-1)/14,y-hy+.15,2.5,METAL)}
      else if(rnd()<.38){const s=rnd()<.5?-1:1;box(1.9,1.25,.8,x+s*1.4,y-hy-1.35,.55,'#8b8f94');box(1.1,1,.06,x+s*1.4-.25,y-hy-1.35,.97,'#3a3f49')}
    }
    yield;
  }
  // the lit window: deep reveals, a planter on the sill
  const D=.7;box(.1,WH,D,-hx-.05,0,-D/2+.02,'#e9dcc6',2);box(.1,WH,D,hx+.05,0,-D/2+.02,'#e9dcc6',2);box(WW+.2,.1,D,0,hy+.05,-D/2+.02,'#e9dcc6',2);box(WW+.2,.1,D,0,-hy-.05,-D/2+.02,'#e9dcc6',2);
  box(1.7,.42,.44,-1.55,-hy+.21,.38,'#9a5a40',1.4);for(let i=0;i<34;i++){const l=.3+rnd()*.55;add(new T.ConeGeometry(.06,l,4).rotateZ((rnd()-.5)*1.1).rotateX((rnd()-.5)*.8),-2.3+rnd()*1.5,-hy+.4+l*.42,.3+rnd()*.18,'#4f7a48',1.6)}
  yield;
  // dark neighbours
  [[-58,-26,30,-2,'#3c4252'],[-88,-60,26,14,'#343a4a'],[52,-34,24,4,'#3a4050'],[78,-20,26,-12,'#3f4556'],[100,-66,34,20,'#323848'],[-36,-80,20,26,'#303646'],[36,-88,22,24,'#303646']].forEach(([x,z,w,h,hex])=>{
    box(w,h-base,20,x,(h+base)/2,z-10,hex,0);box(w+.8,.8,20.6,x,h+.3,z-10,hex,0);for(let i=0;i<w/4.6-1;i++)for(let j=0;j<8;j++)flat(2.6,2.6,x-w/2+3.4+i*4.6,h-4.5-j*6.4,z+.06,'#141a28');
  });
  yield;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));geo.setAttribute('color',new T.BufferAttribute(new Float32Array(C),3));geo.setAttribute('byDay',new T.BufferAttribute(new Float32Array(E),3));geo.computeBoundingSphere();
  const dayK={value:0},fade=(m,by)=>{m.onBeforeCompile=sh=>{sh.uniforms.dayK=dayK;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float dayK;'+(by?'attribute vec3 byDay;':'')).replace('#include <color_vertex>','#include <color_vertex>\nvColor.rgb=mix(vColor.rgb,'+(by||'vColor.rgb*vec3(1.0,1.12,1.3)')+',dayK);')};m.customProgramCacheKey=()=>'street'+by;return m};
  const solid=new T.Mesh(geo,fade(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),'byDay'));solid.renderOrder=-1;g.add(solid); // drawn first, so the room behind the wall costs nothing
  yield;

  const canvas=(w,h,f)=>{const q=document.createElement('canvas');q.width=w;q.height=h;f(q.getContext('2d',{willReadFrequently:true}),w,h);const t=new T.CanvasTexture(q);t.encoding=T.sRGBEncoding;return t};
  const plane=(w,h,x,y,z,map,o={})=>{const q=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,...o}));q.position.set(x,y,z);g.add(q);return q};
  // sky, stars and a moon
  const sky=plane(420,260,0,0,-110,canvas(2048,1268,(q,w,h)=>{const l=q.createLinearGradient(0,0,0,h);l.addColorStop(0,'#03060f');l.addColorStop(.45,'#0a1226');l.addColorStop(.68,'#15203a');l.addColorStop(1,'#0a101f');q.fillStyle=l;q.fillRect(0,0,w,h);
    for(let i=0;i<620;i++){const y=rnd()*h*.62,r=rnd();q.globalAlpha=(.12+r*r*.8)*(1-y/(h*.7));q.fillStyle=r>.8?'#ffe9cc':'#dfe8ff';q.beginPath();q.arc(rnd()*w,y,.5+r*r*1.1,0,7);q.fill()}q.globalAlpha=1;
    const x=1395,y=372,m=q.createRadialGradient(x,y,8,x,y,190);m.addColorStop(0,'rgba(214,226,255,.30)');m.addColorStop(1,'rgba(214,226,255,0)');q.fillStyle=m;q.fillRect(x-200,y-200,400,400);q.fillStyle='#e9eefb';q.beginPath();q.arc(x,y,17,0,7);q.fill();q.fillStyle='rgba(150,165,200,.4)';[[-5,-4,5],[6,3,4],[-1,8,3]].forEach(([a,b,r])=>{q.beginPath();q.arc(x+a,y+b,r,0,7);q.fill()})}));
  sky.renderOrder=-2;
  yield;
  // light in the window seen from far off, which clears as you come closer, and the glow around it
  const pane=plane(WW,WH,0,0,-.35,canvas(256,188,(q,w,h)=>{const l=q.createRadialGradient(w*.62,h*.42,6,w*.5,h*.5,w*.62);l.addColorStop(0,'#ffe2ae');l.addColorStop(.45,'#ffbe6c');l.addColorStop(1,'#d98438');q.fillStyle=l;q.fillRect(0,0,w,h)}));
  const glow=canvas(256,256,(q)=>{const l=q.createRadialGradient(128,128,0,128,128,128);l.addColorStop(0,'rgba(255,190,110,.62)');l.addColorStop(.25,'rgba(255,170,85,.24)');l.addColorStop(1,'rgba(255,150,60,0)');q.fillStyle=l;q.fillRect(0,0,256,256)});
  const halo=plane(30,26,0,0,1.6,glow,{blending:T.AdditiveBlending});
  // curtains, pushed to either side
  const cur=[-1,1].map(s=>{const G=new T.PlaneGeometry(.75,WH,30,6),p=G.attributes.position,k=new Float32Array(p.count*3),q=lin('#e8b87c');for(let i=0;i<p.count;i++){const x=p.getX(i),f=Math.sin(x*42);p.setZ(i,f*.07);const l=.42+.3*f+.12*p.getY(i)/WH;k.set([q.r*l,q.g*l,q.b*l],i*3)}G.setAttribute('color',new T.BufferAttribute(k,3));const o=new T.Mesh(G,fade(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}),''));o.position.set(s*(hx-.36),0,-.5);g.add(o);return o});

  // Daytime extras, made the first time they are needed so the night start stays quick: sky with clouds, daylight on my
  // window, and the shadows that ledges and balconies throw down the wall
  let dayT=null;
  function makeDay(){if(dayT)return;
    const blue=plane(420,260,0,0,-109,canvas(1024,634,(q,w,h)=>{const l=q.createLinearGradient(0,0,0,h);l.addColorStop(0,'#4f93d2');l.addColorStop(.45,'#8fc0e6');l.addColorStop(.72,'#d3e6f1');l.addColorStop(1,'#e9eef0');q.fillStyle=l;q.fillRect(0,0,w,h);
      const puff=(x,y,r,a)=>{const m=q.createRadialGradient(x,y,0,x,y,r);m.addColorStop(0,`rgba(255,255,255,${a})`);m.addColorStop(.5,`rgba(255,255,255,${a*.55})`);m.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=m;q.fillRect(x-r,y-r,r*2,r*2)};
      [[290,262,1.1],[395,232,.8],[352,330,.7],[610,232,1],[715,275,.8],[748,215,.95],[180,200,1],[880,250,1]].forEach(([x,y,k])=>{for(let i=0;i<26;i++){const u=rnd()*2-1;puff(x+u*62*k,y-(1-u*u)*rnd()*22*k+4,(9+rnd()*17*(1.2-Math.abs(u)))*k,.34)}})}));blue.renderOrder=-2;
    const lite=plane(WW,WH,0,0,-.34,canvas(256,188,(q,w,h)=>{const l=q.createLinearGradient(0,0,w*.5,h);l.addColorStop(0,'#cfe4f1');l.addColorStop(.55,'#b3cbd9');l.addColorStop(1,'#d8cdb6');q.fillStyle=l;q.fillRect(0,0,w,h);q.fillStyle='rgba(255,255,255,.16)';q.beginPath();q.moveTo(60,0);q.lineTo(120,0);q.lineTo(50,h);q.lineTo(-10,h);q.fill()}));
    const Q=[],sx=-sun.x/sun.z,sy=sun.y/sun.z,cast=(x,y,w,d,z,floor)=>{const b=Math.max(floor,y-d*sy),s=sx*(y-b)/sy;Q.push(x-w/2,y,z,x+w/2+s,b,z,x+w/2,y,z,x-w/2,y,z,x-w/2+s,b,z,x+w/2+s,b,z)};
    for(let f=-DOWN;f<=UP;f++){const y=f*FH;for(let k=-COLS;k<=COLS;k++){const x=k*BW;if(f||k)cast(x,y+hy+.53,WW+1.1,1.02,.29,-1e9);if(Math.abs(k)===2)cast(x,y-hy-.9,BW-1,2.55,.4,-1e9);else cast(x,y-hy-.26,WW+.9,.68,.03,-1e9)}}
    const g2=new T.BufferGeometry();g2.setAttribute('position',new T.BufferAttribute(new Float32Array(Q),3));const shade=new T.Mesh(g2,new T.MeshBasicMaterial({color:lin('#2c3a55'),map:canvas(2,2,q=>{q.fillStyle='#fff';q.fillRect(0,0,2,2)}),transparent:true,depthWrite:false,toneMapped:false}));g.add(shade);
    dayT={blue,lite,shade}}

  // q: 0 far away, 1 in the room. hold: keep the window shut while the room is still being made. d: 0 night, 1 day
  const ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
  function at(q,t,calm,hold=0,d=0){dayK.value=d;if(d>0)makeDay();const fl=calm?1:1+.025*Math.sin(t*2.1)+.015*Math.sin(t*5.3);
    const open=Math.max(hold,(1-.1*ss(.08,.2,q))*(1-ss(.12,.62,q)));pane.material.opacity=open*(1-d);pane.visible=pane.material.opacity>.004;halo.material.opacity=Math.min(1,(1-ss(.35,.8,q))*fl)*(1-d);halo.visible=halo.material.opacity>.004;const far=1-ss(.82,.95,q);sky.material.opacity=far;sky.visible=d<1;
    if(dayT){dayT.blue.material.opacity=far*d;dayT.lite.material.opacity=open*d;dayT.shade.material.opacity=.42*d;for(const k in dayT)dayT[k].visible=dayT[k].material.opacity>.004}
    cur.forEach((c,i)=>c.rotation.y=calm?0:Math.sin(t*.7+i*2)*.05)}
  return{g,at,w:WW,h:WH};
}
