(function(){
"use strict";
var el=function(id){return document.getElementById(id);};
var reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var motion=!reduce&&!!window.gsap&&!!window.ScrollTrigger;

/* ================= kinetic model =================
   Calibrated: k0=0.18, RAF ratio=1.00, cold-crystallisation=0.015/h
   Targets reproduced: 4.2% Xc -> 89% @48h; 37.3% Xc -> 24% @144h           */
var K0=0.18, RAF=1.00, RCC0=0.015;

function mafOf(xc,o){
  var rr = o.maf ? 0.75 : RAF;
  return Math.max(0.01, 1-(xc/100)*(1+rr));
}
function simulate(xc,T,o,tmax,dt){
  var maf=mafOf(xc,o), A=maf, B=1-maf;
  var S=(o.fusion?1.9:1)*(o.oxid?0.85:1);
  if(o.oxid){ var mv=B*(o.open===undefined?0.45:o.open); B-=mv; A+=mv; }
  var arr=Math.exp((45000/8.314)*(1/338.15-1/(T+273.15)));
  var E=arr/(1+Math.exp((T-84)/2.5));
  var rcc=RCC0/(1+Math.exp(-(T-68)/5));
  var k=K0*E*S*Math.pow(maf,0.6);
  var pts=[{t:0,c:0}], n=Math.round(tmax/dt);
  for(var i=1;i<=n;i++){
    var dA=k*A, cr=rcc*A;
    A+=(-dA-cr)*dt; B+=cr*dt; if(A<0)A=0;
    pts.push({t:i*dt,c:Math.min(1,Math.max(0,1-(A+B)))});
  }
  return pts;
}
function ceilingOf(xc,T,o){var p=simulate(xc,T,o,300,0.2);return p[p.length-1].c;}
function at(pts,t){var i=Math.round(t/(pts[1].t-pts[0].t));return pts[Math.min(i,pts.length-1)].c;}

var st={xc:32,T:72,fusion:false,maf:false,oxid:false,open:0.45};

/* ================= shared helpers ================= */
var clamp=function(v,a,b){return Math.min(b,Math.max(a,v));};
var mix=function(a,b,t){return a+(b-a)*t;};
var smooth=function(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
function lin(hex){return new THREE.Color(hex).convertSRGBToLinear();}

/* Runs frame(t,dt) only while the canvas is near the viewport.
   With reduced motion it draws single frames, on request. */
function stage(cv,frame,onSize){
  var on=false,last=0,raf=0;
  function tick(now){
    raf=0;var dt=Math.min(0.05,(now-last)/1000||0.016);last=now;
    frame(reduce?0:now/1000,dt);
    if(on&&!reduce)raf=requestAnimationFrame(tick);
  }
  function kick(){if(!raf)raf=requestAnimationFrame(tick);}
  new IntersectionObserver(function(e){on=e[e.length-1].isIntersecting;if(on)kick();},{rootMargin:"120px"}).observe(cv);
  new ResizeObserver(function(){onSize();kick();}).observe(cv);
  onSize();
  /* one frame now, so shaders compile at load rather than on first scroll */
  kick();
  return kick;
}
function makeRenderer(cv,flat){
  if(typeof THREE==="undefined")return null;
  try{var r=new THREE.WebGLRenderer({canvas:cv,antialias:!flat,alpha:true,powerPreference:"high-performance"});
    r.setPixelRatio(Math.min(window.devicePixelRatio||1,flat?1.25:1.5));r.debug.checkShaderErrors=false;return r;}catch(e){return null;}
}
function fitRenderer(r,cam,cv){
  var w=cv.clientWidth,h=cv.clientHeight;if(w<2||h<2)return 0;
  r.setSize(w,h,false);cam.aspect=w/h;return w/h;
}

/* ================= opening: plastic waste becomes a PET chain ================= */
var hero={p:0,kick:null};

/* Space-filling PET backbone in the all-trans zigzag, in units of one bond length. */
function petAtoms(repeats){
  var k=0.866,a=[],C=0,O=1,H=2;
  for(var r=0;r<repeats;r++){
    var ox=(r-(repeats-1)/2)*9*k,oy=(r-(repeats-1)/2)*1.5;
    var add=function(x,y,z,e){a.push([ox+x,oy+y,z,e]);};
    for(var i=0;i<6;i++){
      var t=(30+60*i)*Math.PI/180,cx=Math.cos(t),sy=Math.sin(t);
      add(cx,sy,0,C);
      if(i!==0&&i!==3)add(cx*1.78,sy*1.78,0,H);
    }
    add(2*k,1,0,C);add(2*k,1.9,0,O);add(3*k,0.5,0,O);
    add(-2*k,-1,0,C);add(-2*k,-1.9,0,O);add(-3*k,-0.5,0,O);
    add(4*k,1,0,C);add(4*k,1.42,0.64,H);add(4*k,1.42,-0.64,H);
    add(5*k,0.5,0,C);add(5*k,0.08,0.64,H);add(5*k,0.08,-0.64,H);
  }
  var th=-Math.atan2(1.5,9*k),c=Math.cos(th),s=Math.sin(th);
  return a.map(function(p){return [p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2],p[3]];});
}

function initHero(){
  var cv=el("heroCanvas"),ren=makeRenderer(cv,true);
  if(!ren||!window.BALES)return;
  var img=new Image();
  img.onload=function(){
    var W=img.width,H=img.height,c=document.createElement("canvas");c.width=W;c.height=H;
    var g=c.getContext("2d");g.drawImage(img,0,0);
    var px=g.getImageData(0,0,W,H).data,n=W*H;
    var atoms=petAtoms(5),rad=[1.14,1.04,0.8];
    var area=atoms.map(function(a){return rad[a[3]]*rad[a[3]];});
    var tot=area.reduce(function(s,v){return s+v;},0),cum=0,next=0,own=new Uint16Array(n);
    for(var i=0,j=0;i<n;i++){while(j<atoms.length-1&&i>=(cum+area[j])/tot*n){cum+=area[j];j++;}own[i]=j;}
    /* shuffle so neighbouring pixels scatter along the whole chain */
    for(i=n-1;i>0;i--){next=(next*16807+11)%2147483647;var q=next%(i+1),tmp=own[i];own[i]=own[q];own[q]=tmp;}
    var uv=new Float32Array(n*3),col=new Float32Array(n*3),mol=new Float32Array(n*3),nor=new Float32Array(n*3),mc=new Float32Array(n*3),rnd=new Float32Array(n*3);
    var tint=[[0.36,0.50,0.43],[0.80,0.50,0.24],[0.92,0.91,0.84]];
    for(i=0;i<n;i++){
      var r=px[i*4]/255,gr=px[i*4+1]/255,b=px[i*4+2]/255,l=r*0.3+gr*0.59+b*0.11;
      uv.set([(i%W+0.5)/W-0.5,0.5-(Math.floor(i/W)+0.5)/H,l],i*3);
      /* pull the photograph toward the site palette but keep its variety */
      var tone=Math.pow(l,0.8)*0.98,sat=1.2;
      col.set([Math.max(0,tone+(r-l)*sat),Math.max(0,tone*1.05+(gr-l)*sat),Math.max(0,tone*0.9+(b-l)*sat*0.8)],i*3);
      /* keep points on the outside of the molecule: retry any that fall inside a neighbouring atom */
      var A,R,nx,ny,nz,tries=0,hid=true;
      while(hid&&tries++<14){
        A=atoms[tries<7?own[i]:Math.floor(Math.random()*atoms.length)];R=rad[A[3]];
        var u=Math.random()*2-1,ph=Math.random()*6.2832,sr=Math.sqrt(1-u*u);nx=sr*Math.cos(ph);ny=u;nz=sr*Math.sin(ph);
        hid=false;
        for(var k=0;k<atoms.length&&!hid;k++){var B=atoms[k],ax=A[0]+nx*R-B[0];if(B===A||ax>1.2||ax<-1.2)continue;
          var ay=A[1]+ny*R-B[1],az=A[2]+nz*R-B[2],rb=rad[B[3]]*0.97;hid=ax*ax+ay*ay+az*az<rb*rb;}
      }
      nor.set([nx,ny,nz],i*3);mol.set([A[0]+nx*R,A[1]+ny*R,A[2]+nz*R],i*3);mc.set(tint[A[3]],i*3);
      rnd.set([Math.random(),Math.random(),Math.random()],i*3);
    }
    var geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.BufferAttribute(uv,3));
    [["aCol",col],["aMol",mol],["aNor",nor],["aMc",mc],["aRnd",rnd]].forEach(function(a){geo.setAttribute(a[0],new THREE.BufferAttribute(a[1],3));});
    var U={uP:{value:0},uT:{value:0},uCover:{value:new THREE.Vector2(1,1)},uDot:{value:6},uMolDot:{value:3},uScale:{value:0.4},uPtr:{value:new THREE.Vector2()},uMouse:{value:new THREE.Vector3(0,0,0)}};
    var mat=new THREE.ShaderMaterial({uniforms:U,transparent:true,vertexShader:[
      "uniform float uP,uT,uDot,uMolDot,uScale;uniform vec2 uCover,uPtr;uniform vec3 uMouse;",
      "attribute vec3 aCol,aMol,aNor,aMc,aRnd;varying vec3 vC;varying float vA;",
      "mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}",
      "mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}",
      "void main(){",
      " float d=smoothstep(.06+aRnd.x*.16,.30+aRnd.x*.16,uP);",
      " float m=smoothstep(.43+aRnd.y*.10,.60+aRnd.y*.10,uP);",
      " vec3 photo=vec3(position.xy*uCover,(position.z-.5)*.9);",
      /* idle life: a slow swell, a drifting light, flecks lifting off, a rise under the cursor */
      " vec2 q=photo.xy;float swell=sin(q.x*.85+uT*.62)+sin(q.y*1.35-uT*.5+q.x*.45)+.6*sin((q.x-q.y)*1.7+uT*.8);",
      " photo.z+=swell*.2;",
      " photo.xy+=vec2(sin(q.y*1.2+uT*.45),cos(q.x*.95+uT*.38))*.13+vec2(sin(uT*.11)*.22,cos(uT*.14)*.12);",
      " vec2 md=q-uMouse.xy;float near=exp(-dot(md,md)*.9)*uMouse.z;photo.z+=near*.9;photo.xy+=md*near*.22;",
      " float fleck=step(.86,aRnd.z)*step(.001,uT),life=fract(uT*(.045+.03*aRnd.y)+aRnd.x);",
      " photo+=fleck*life*vec3(sin(uT*.5+aRnd.x*30.)*.5,1.1+aRnd.y,3.2);",
      " float band=q.x*.75+q.y*.5-mod(uT*1.15,20.)+10.;",
      " float lit=1.+.1*swell+.42*exp(-band*band*.16)*step(.001,uT)+near*.3;",
      " float a=uT*.05+aRnd.z*6.283;",
      " vec3 cloud=vec3(position.xy*uCover*1.15,(aRnd.y-.5)*7.-.5);",
      " cloud+=vec3(sin(a+cloud.y*1.3),cos(a*1.2+cloud.x*1.1),sin(a*.8+cloud.x))*(.45+.5*aRnd.x);",
      " mat3 R=rz(.16)*rx(.35+uT*.10+uP*1.2);",
      " vec3 chain=R*(aMol*uScale)+vec3(0.,.75,0.);",
      " vec3 p=mix(mix(photo,cloud,d),chain,m);",
      " p+=vec3(sin(uT*.6+aRnd.x*40.),cos(uT*.5+aRnd.y*40.),0.)*.012*(1.+6.*d*(1.-m));",
      " p.xy+=uPtr*(.05+.10*d)*(p.z+2.);",
      " vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;",
      " gl_PointSize=mix(uDot*(.62+position.z*.5)*(1.-.5*d),uMolDot,m)*10./-mv.z;",
      " vec3 nn=R*aNor;float li=.16+.95*max(dot(nn,normalize(vec3(-.45,.75,.6))),0.)+.35*pow(max(0.,1.-abs(nn.z)),3.);",
      " li*=mix(.16,1.,smoothstep(-.35,.25,nn.z));",
      " vC=mix(min(aCol*mix(lit,.95,d),vec3(.9,.89,.82)),aMc*li,m);",
      " vA=mix(mix(mix(1.,sin(life*3.1416),fleck),smoothstep(-5.,0.,p.z)*.8+.1,d),1.,m);",
      "}"].join("\n"),fragmentShader:[
      "varying vec3 vC;varying float vA;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;",
      "gl_FragColor=vec4(vC,vA*smoothstep(.5,.4,r));}"].join("\n")});
    var scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,0.1,60);cam.position.z=10;
    var pts=new THREE.Points(geo,mat);pts.frustumCulled=false;scene.add(pts);
    var tx=0,ty=0,sp=0,vw=1,vh=1,over=0;
    if(!reduce&&matchMedia("(hover:hover)").matches)addEventListener("pointermove",function(e){tx=e.clientX/innerWidth-0.5;ty=0.5-e.clientY/innerHeight;over=1;},{passive:true});
    document.documentElement.addEventListener("pointerleave",function(){over=0;});
    hero.kick=stage(cv,function(t,dt){
      sp+=(hero.p-sp)*Math.min(1,dt*14);if(reduce)sp=0;
      U.uP.value=sp;U.uT.value=t;
      U.uPtr.value.x+=(tx-U.uPtr.value.x)*0.04;U.uPtr.value.y+=(ty-U.uPtr.value.y)*0.04;
      var mo=U.uMouse.value,e=Math.min(1,dt*4);mo.x+=(tx*vw-mo.x)*e;mo.y+=(ty*vh-mo.y)*e;mo.z+=(over-mo.z)*e;
      ren.render(scene,cam);
    },function(){
      var as=fitRenderer(ren,cam,cv);if(!as)return;cam.updateProjectionMatrix();
      vh=2*10*Math.tan(20*Math.PI/180);vw=vh*as;var w=Math.max(vw,vh*W/H)*1.18;
      U.uCover.value.set(w,w*H/W);
      var ppu=cv.clientHeight/vh*ren.getPixelRatio();
      U.uDot.value=w/W*ppu*1.3;
      U.uScale.value=clamp(vw/24,0.27,0.52);
      U.uMolDot.value=Math.max(2,U.uScale.value*ppu*0.2);
    });
  };
  img.src=window.BALES;
}

/* ================= enzyme geometry (PDB 6THT) ================= */
var enzymeGeo=null;
function b64(s,T){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);}
function loadEnzyme(){
  if(enzymeGeo||!window.LCC)return enzymeGeo;
  var L=window.LCC,f=function(s){return Float32Array.from(b64(s,Int16Array),function(v){return v/100;});};
  var surf=new THREE.BufferGeometry();
  surf.setAttribute("position",new THREE.BufferAttribute(f(L.v),3));
  surf.setIndex(new THREE.BufferAttribute(b64(L.i,Uint16Array),1));surf.computeVertexNormals();
  var tri=f(L.triad),T=[0,1,2].map(function(i){return new THREE.Vector3(tri[i*3],tri[i*3+1],tri[i*3+2]);});
  enzymeGeo={surf:surf,ribbon:ribbon(f(L.ca),f(L.o),L.ss),triad:T};
  return enzymeGeo;
}
/* Cartoon ribbon: a spline through the CA trace, widened for helices and strands, arrowed at strand ends. */
function ribbon(ca,o,ss){
  var n=ss.length,V=THREE.Vector3,P=[],N=[],i,j;
  var g=function(a,i){return new V(a[i*3],a[i*3+1],a[i*3+2]);};
  for(i=0;i<n;i++){
    var p=g(ca,i);
    if(ss[i]==="2"&&i>0&&i<n-1)p.multiplyScalar(2).add(g(ca,i-1)).add(g(ca,i+1)).multiplyScalar(0.25);
    P.push(p);
    var v=g(o,i).sub(g(ca,i)).normalize();
    if(i&&v.dot(N[i-1])<0)v.negate();
    N.push(v);
  }
  var S=N.map(function(v,i){return v.clone().add(N[Math.max(0,i-1)]).add(N[Math.min(n-1,i+1)]).normalize();});
  var dim=function(i){
    if(ss[i]==="1")return [1.35,0.26];
    if(ss[i]==="2")return [1.25,0.24];
    return [0.3,0.3];
  };
  var curve=new THREE.CatmullRomCurve3(P,false,"centripetal"),sub=7,M=(n-1)*sub,K=12,pos=[],col=[],idx=[];
  var cols={0:lin("#9fb3a2"),1:lin("#3fa98f"),2:lin("#dfe3d2")},tmp=new THREE.Color();
  for(i=0;i<=M;i++){
    var u=i/M,x=u*(n-1),a=Math.min(n-2,Math.floor(x)),t=x-a,c=curve.getPoint(u),tg=curve.getTangent(u);
    var nn=S[a].clone().lerp(S[a+1],t);nn.addScaledVector(tg,-nn.dot(tg)).normalize();
    var bn=new V().crossVectors(tg,nn),d0=dim(a),d1=dim(a+1),e=t*t*(3-2*t),w=mix(d0[0],d1[0],e),h=mix(d0[1],d1[1],e);
    if(ss[a]==="2"&&ss[a+1]!=="2"){w=0.3;h=0.3;}
    if(ss[a]==="2"&&ss[a+1]==="2"&&(a+2>=n||ss[a+2]!=="2"))w=mix(2.2,0.3,t);
    tmp.copy(cols[ss[a]]).lerp(cols[ss[a+1]],e);
    for(j=0;j<K;j++){
      var th=j/K*6.2832,q=c.clone().addScaledVector(nn,Math.cos(th)*w).addScaledVector(bn,Math.sin(th)*h);
      pos.push(q.x,q.y,q.z);col.push(tmp.r,tmp.g,tmp.b);
      if(i<M){var A=i*K+j,B=i*K+(j+1)%K;idx.push(A,B,A+K,B,B+K,A+K);}
    }
  }
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
  geo.setIndex(idx);geo.computeVertexNormals();return geo;
}
/* Translucent molecular surface: clear face-on, luminous at the rim. */
function surfaceMat(hex,lo,hi){
  return new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{uC:{value:new THREE.Color(hex)},uLo:{value:lo},uHi:{value:hi}},
    vertexShader:"varying vec3 vN,vP;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vP=m.xyz;gl_Position=projectionMatrix*m;}",
    fragmentShader:["uniform vec3 uC;uniform float uLo,uHi;varying vec3 vN,vP;void main(){vec3 n=normalize(vN),v=normalize(-vP);",
      "float f=pow(1.-abs(dot(n,v)),1.7);float l=max(dot(n,normalize(vec3(-.4,.8,.5))),0.);",
      "float s=pow(max(dot(reflect(-normalize(vec3(-.4,.8,.5)),n),v),0.),28.);",
      "gl_FragColor=vec4(uC*(.45+.75*l+.5*f)+s*.35,uLo+uHi*f+s*.35);}"].join("\n")});
}
function glowSprite(hex,size){
  var c=document.createElement("canvas");c.width=c.height=128;var g=c.getContext("2d"),r=g.createRadialGradient(64,64,0,64,64,64);
  r.addColorStop(0,hex+"cc");r.addColorStop(0.25,hex+"55");r.addColorStop(1,hex+"00");g.fillStyle=r;g.fillRect(0,0,128,128);
  var s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,transparent:true}));
  s.scale.set(size,size,1);return s;
}

/* ================= 01: PET lattice ================= */
var lattice={ok:false};
function initLattice(){
  var cv=el("scene"),ren=makeRenderer(cv);if(!ren)return;
  ren.outputEncoding=THREE.sRGBEncoding;
  var scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,2,0.1,100);
  scene.add(new THREE.HemisphereLight(0xcfe0d2,0x0c1d17,0.55));
  var key=new THREE.DirectionalLight(0xffeed6,1.5);key.position.set(-9,10,3);scene.add(key);
  var rim=new THREE.DirectionalLight(0x7fd6c0,0.7);rim.position.set(8,3,-6);scene.add(rim);
  var grp=new THREE.Group();scene.add(grp);
  var lamp=new THREE.PointLight(0xfff0d8,2.2,10,1.5);grp.add(lamp);

  var N=50,span=18,rows=7,n=N*rows,cols=[],i,r;
  var geo=new THREE.CylinderGeometry(0.1,0.1,5.4,9,72,true);
  var order=new Float32Array(n),goal=new Float32Array(n),phase=new Float32Array(n);
  var aOrder=new THREE.InstancedBufferAttribute(order,1);
  var U={uT:{value:0},uEx:{value:0},uNear:{value:14},uTeal:{value:lin("#3a9c84")},uAmber:{value:lin("#c78645")},uBg:{value:new THREE.Color("#07110d")}};
  var mat=new THREE.MeshStandardMaterial({roughness:0.36,metalness:0.12});
  mat.onBeforeCompile=function(s){
    Object.keys(U).forEach(function(k){s.uniforms[k]=U[k];});
    s.vertexShader=s.vertexShader
      .replace("#include <common>","#include <common>\nattribute float aOrder,aPh;uniform float uT,uEx;varying float vO,vY;")
      .replace("#include <begin_vertex>",[
        "vec3 transformed=vec3(position);float yy=position.y,loose=1.-aOrder;",
        /* beads mark repeat units: in register inside a lamella, out of register elsewhere */
        "transformed.xz*=1.+.2*sin(yy*12.+aPh*loose);",
        "vec2 w=vec2(sin(yy*1.9+aPh+uT*.55)+.55*sin(yy*3.7-aPh*1.7+uT*.4),cos(yy*1.6+aPh*1.3-uT*.5)+.5*sin(yy*3.2+aPh));",
        "transformed.xz+=w*vec2(.17,.24)*loose;",
        "transformed.y+=sin(aPh*5.)*.16*loose;",
        /* the hydrolase lifts nearby mobile chains */
        "float dx=instanceMatrix[3].x-uEx,dz=instanceMatrix[3].z-.8;",
        "transformed.y+=exp(-dx*dx*1.6-dz*dz*.5)*loose*.5*smoothstep(.2,2.7,yy);",
        "vO=aOrder;vY=yy;"].join("\n"));
    s.fragmentShader=s.fragmentShader
      .replace("#include <common>","#include <common>\nuniform vec3 uTeal,uAmber,uBg;uniform float uNear;varying float vO,vY;")
      .replace("#include <color_fragment>","diffuseColor.rgb=mix(uTeal,uAmber,vO)*mix(.5,1.,smoothstep(.2,2.6,vY));")
      .replace("#include <dithering_fragment>","float fd=smoothstep(-.7,1.7,vY)*(1.-.7*smoothstep(uNear,uNear+5.5,vViewPosition.z));gl_FragColor.rgb=mix(uBg,gl_FragColor.rgb,fd);");
  };
  var mesh=new THREE.InstancedMesh(geo,mat,n),m4=new THREE.Matrix4();mesh.frustumCulled=false;
  for(i=0;i<N;i++){
    cols.push({x:-span/2+(i/(N-1))*span,c:false});
    for(r=0;r<rows;r++){phase[i*rows+r]=i*2.4+r*1.9;}
  }
  geo.setAttribute("aOrder",aOrder);geo.setAttribute("aPh",new THREE.InstancedBufferAttribute(phase,1));
  grp.add(mesh);
  /* spread the same chains across the visible width, so every lamella stays in frame */
  function spread(width){
    span=width;var k=Math.pow(span/18,0.7);
    for(i=0;i<N;i++){
      cols[i].x=-span/2+(i/(N-1))*span;
      for(r=0;r<rows;r++){m4.makeScale(k,1,k);m4.setPosition(cols[i].x,0,1.6-r*0.85);mesh.setMatrixAt(i*rows+r,m4);}
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  spread(span);

  var enz=new THREE.Group(),E=loadEnzyme(),surf=surfaceMat("#b9c8b5",0.5,0.5),calm=new THREE.Color("#b9c8b5"),hot=new THREE.Color("#d98a45"),glow=null;
  if(E){
    var inner=new THREE.Group();inner.scale.setScalar(0.043);
    inner.add(new THREE.Mesh(E.ribbon,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.5,side:THREE.DoubleSide})));
    inner.add(new THREE.Mesh(E.surf,surf));
    glow=glowSprite("#e79b52",30);glow.position.copy(E.triad[0]);inner.add(glow);
    enz.add(inner);
  }
  grp.add(enz);

  var pGeo=new THREE.SphereGeometry(0.085,12,10),particles=[],reach=span/2-1,ey=4.1,block=0;
  function spawn(x){
    var m=new THREE.Mesh(pGeo,new THREE.MeshStandardMaterial({color:lin("#6fd0b8"),roughness:0.4,transparent:true}));
    m.position.set(x+(Math.random()-0.5)*0.8,3.0,1.7);grp.add(m);particles.push({m:m,life:0,v:(Math.random()-0.5)*0.012});
  }
  /* Same seeded placement as before: raising crystallinity only ever adds lamellae. */
  lattice.build=function(xc){
    var nCry=Math.round(N*xc/100),seed=11,placed=0,guard=0,isC=[];
    function rnd(){seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;}
    while(placed<nCry&&guard++<400){
      var len=2+Math.floor(rnd()*3),s=Math.floor(rnd()*(N-len));
      for(var k=s;k<s+len&&placed<nCry;k++)if(!isC[k]){isC[k]=true;placed++;}
    }
    for(i=0;i<N;i++){cols[i].c=!!isC[i];for(r=0;r<rows;r++)goal[i*rows+r]=isC[i]?1:0;}
    if(reduce){order.set(goal);aOrder.needsUpdate=true;}
    if(lattice.kick)lattice.kick();
  };
  lattice.build(st.xc);
  if(!reduce)spawn(0);
  lattice.ok=true;
  lattice.kick=stage(cv,function(t,dt){
    U.uT.value=t;
    var moving=false;
    for(i=0;i<n;i++){var d=goal[i]-order[i];if(Math.abs(d)>0.001){order[i]+=d*Math.min(1,dt*(2.2+(i%7)*0.35));moving=true;}}
    if(moving)aOrder.needsUpdate=true;
    grp.rotation.y=Math.sin(t*0.16)*0.1;
    var ex=Math.sin(t*0.3+0.5)*reach,near=cols[0],bd=1e9;
    for(i=0;i<N;i++){var dd=Math.abs(cols[i].x-ex);if(dd<bd){bd=dd;near=cols[i];}}
    var blocked=near.c,dip=blocked?0.5+Math.abs(Math.sin(t*5))*0.14:0.02+Math.abs(Math.sin(t*2.2))*0.05;
    ey+=(3.5+dip-ey)*Math.min(1,dt*9);block+=((blocked?1:0)-block)*Math.min(1,dt*6);
    enz.position.set(ex,ey,0.9);enz.rotation.z=Math.sin(t*0.3+0.5)*0.14;enz.rotation.y=Math.sin(t*0.23)*0.5;
    lamp.position.set(ex,ey+0.4,2.6);
    U.uEx.value=ex;surf.uniforms.uC.value.copy(calm).lerp(hot,block);
    if(glow)glow.material.opacity=1-block*0.75;
    if(!reduce&&!blocked&&Math.random()<dt*2.4)spawn(ex);
    for(var p=particles.length-1;p>=0;p--){
      var q=particles[p];q.life+=dt;q.m.position.y+=dt*0.75;q.m.position.x+=q.v+Math.sin(t*2+p)*0.003;
      q.m.material.opacity=Math.max(0,1-q.life/3.2);
      if(q.life>3.2){grp.remove(q.m);q.m.material.dispose();particles.splice(p,1);}
    }
    ren.render(scene,cam);
  },function(){
    var as=fitRenderer(ren,cam,cv);if(!as)return;
    var vh=Math.max(6.9,9.5/as),D=vh/2/Math.tan(15*Math.PI/180);U.uNear.value=D-1;
    cam.position.set(0,1.6+2.6,D+1);cam.lookAt(0,2.5,0);cam.updateProjectionMatrix();
    spread(clamp(vh*as*0.98,18,30));
    reach=Math.min(span/2,vh*as/2)-1.9;
  });
}

/* ================= 04: the enzyme ================= */
function initProtein(){
  var cv=el("protein"),ren=makeRenderer(cv),E=loadEnzyme();if(!ren||!E)return;
  ren.outputEncoding=THREE.sRGBEncoding;
  var scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,1,400),g=new THREE.Group();scene.add(g);
  scene.add(new THREE.HemisphereLight(0xe6efe2,0x0c1a15,0.6));
  var k=new THREE.DirectionalLight(0xfff3e0,1.35);k.position.set(-40,70,60);scene.add(k);
  var b=new THREE.DirectionalLight(0x63c9b0,0.9);b.position.set(50,-20,-60);scene.add(b);
  g.add(new THREE.Mesh(E.ribbon,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.38,metalness:0.1,side:THREE.DoubleSide})));
  var am=new THREE.MeshStandardMaterial({color:lin("#e79b52"),emissive:lin("#c78645"),emissiveIntensity:0.25,roughness:0.4}),sg=new THREE.SphereGeometry(1.25,24,18),mid=new THREE.Vector3();
  E.triad.forEach(function(t){var m=new THREE.Mesh(sg,am);m.position.copy(t);g.add(m);mid.add(t);});
  var s=glowSprite("#e79b52",34);s.position.copy(mid.multiplyScalar(1/3));g.add(s);
  var surf=new THREE.Mesh(E.surf,surfaceMat("#5f9c7e",0.05,0.5));surf.renderOrder=2;g.add(surf);
  stage(cv,function(t){
    var r=cv.getBoundingClientRect(),y=clamp(1-r.bottom/(innerHeight+r.height),0,1);
    g.rotation.set(-0.95+Math.sin(t*0.2)*0.08,(reduce?0.6:t*0.14)+y*0.8,0.1);
    s.material.opacity=0.8+Math.sin(t*1.3)*0.2;
    ren.render(scene,cam);
  },function(){
    var as=fitRenderer(ren,cam,cv);if(!as)return;
    cam.position.z=58/Math.min(1,as)/2/Math.tan(14*Math.PI/180);cam.updateProjectionMatrix();
  });
}

/* ================= 06: enzyme and radicals at one scale ================= */
function initScale(){
  var cv=el("scale"),E=window.THREE&&loadEnzyme();if(!E)return;
  var g=cv.getContext("2d"),P=E.surf.attributes.position.array,Nn=E.surf.attributes.normal.array,n=P.length/3,R=[],i;
  for(i=0;i<14;i++)R.push([i*2.399,22+(i*7.3)%11]);
  stage(cv,function(t){
    var d=Math.min(devicePixelRatio||1,2),w=cv.clientWidth;if(w<2)return;
    if(cv.width!==Math.round(w*d))cv.width=cv.height=Math.round(w*d);
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,w);
    var s=w/80,c=Math.cos(t*0.16),q=Math.sin(t*0.16),m=w/2;
    g.fillStyle="#eeebdd";
    for(i=0;i<n;i++){
      var x=P[i*3]*c+P[i*3+2]*q,nz=-Nn[i*3]*q+Nn[i*3+2]*c,nx=Nn[i*3]*c+Nn[i*3+2]*q;
      if(nz<0)continue;
      var l=0.12+0.6*Math.max(0,-0.5*nx+0.7*Nn[i*3+1]+0.35*nz)+0.35*Math.pow(1-nz,3),r=s*0.42;
      g.globalAlpha=Math.min(1,l);g.beginPath();g.arc(m+x*s,m-P[i*3+1]*s,r,0,6.284);g.fill();
    }
    /* a hydroxyl radical is about 3 angstrom across */
    g.globalAlpha=1;g.fillStyle="#efb57b";
    R.forEach(function(p){var a=p[0]+t*0.12,rr=p[1]+Math.sin(t*0.7+p[0])*2;g.beginPath();g.arc(m+Math.cos(a)*rr*s,m+Math.sin(a)*rr*s*0.94,1.5*s,0,6.284);g.fill();});
  },function(){});
}

/* ================= 03: chart ================= */
var chart=el("chart"),cx=chart.getContext("2d",{willReadFrequently:true}),TMAX=72,DT=0.05,shown=null,reveal=motion?0:1,hover=null;
function css(n){return getComputedStyle(chart).getPropertyValue(n).trim();}
function draw(){
  if(!shown)return;
  var d=Math.min(window.devicePixelRatio||1,2),w=chart.clientWidth,h=chart.clientHeight;if(w<2)return;
  if(chart.width!==Math.round(w*d)||chart.height!==Math.round(h*d)){chart.width=Math.round(w*d);chart.height=Math.round(h*d);}
  cx.setTransform(d,0,0,d,0,0);cx.clearRect(0,0,w,h);
  var L=48,R=12,Tp=12,B=32,pw=w-L-R,ph=h-Tp-B;
  var X=function(t){return L+(t/TMAX)*pw;},Y=function(c){return Tp+ph-c*ph;};
  var ink=css("--fg"),ink3=css("--fg3"),acc=css("--teal"),amb=css("--amber"),mist=css("--mist"),bg=css("--pine");
  var mono='"IBM Plex Mono",monospace';
  cx.font="13px "+mono;cx.lineWidth=1;cx.textBaseline="middle";cx.textAlign="right";
  for(var g=0;g<=100;g+=25){var y=Math.round(Y(g/100))+0.5;cx.strokeStyle=css("--rule");cx.beginPath();cx.moveTo(L,y);cx.lineTo(L+pw,y);cx.stroke();cx.fillStyle=ink3;cx.fillText(g+"%",L-10,y);}
  cx.textAlign="center";cx.textBaseline="top";
  for(var t=0;t<=TMAX;t+=w<520?24:12)cx.fillText(t+" h",clamp(X(t),0,w-18),Tp+ph+12);
  cx.save();cx.beginPath();cx.rect(0,0,L+(pw+R)*reveal,h);cx.clip();
  function path(a){cx.beginPath();for(var i=0;i<a.length;i+=6)i?cx.lineTo(X(i*DT),Y(a[i])):cx.moveTo(X(0),Y(a[0]));}
  path(shown.cur);cx.lineTo(X(TMAX),Y(0));cx.lineTo(X(0),Y(0));cx.closePath();
  var gr=cx.createLinearGradient(0,Y(shown.ceil),0,Tp+ph);gr.addColorStop(0,acc+"38");gr.addColorStop(1,acc+"05");cx.fillStyle=gr;cx.fill();
  cx.lineWidth=2;cx.setLineDash([2,5]);cx.strokeStyle=amb;cx.beginPath();cx.moveTo(L,Y(shown.ceil));cx.lineTo(L+pw,Y(shown.ceil));cx.stroke();
  cx.setLineDash([]);cx.lineWidth=2.5;cx.lineJoin="round";cx.strokeStyle=acc;path(shown.cur);cx.stroke();
  cx.setLineDash([7,6]);cx.lineWidth=2;cx.strokeStyle=mist;path(shown.base);cx.stroke();cx.setLineDash([]);
  var e=shown.cur[shown.cur.length-1];cx.beginPath();cx.arc(X(TMAX)-1,Y(e),7,0,6.284);cx.fillStyle=bg;cx.fill();
  cx.beginPath();cx.arc(X(TMAX)-1,Y(e),5,0,6.284);cx.fillStyle=acc;cx.fill();
  cx.fillStyle=ink;cx.textAlign="left";cx.textBaseline="bottom";cx.font="500 14px "+mono;
  cx.fillText("ceiling "+Math.round(shown.ceil*100)+"%",L+8,Y(shown.ceil)-7);
  cx.restore();
  if(hover!==null){
    var ht=clamp((hover-L)/pw*TMAX,0,TMAX),hi=Math.min(shown.cur.length-1,Math.round(ht/DT)),hx=X(ht);
    cx.strokeStyle=ink3;cx.lineWidth=1;cx.beginPath();cx.moveTo(hx,Tp);cx.lineTo(hx,Tp+ph);cx.stroke();
    [[shown.base,mist],[shown.cur,acc]].forEach(function(s){cx.beginPath();cx.arc(hx,Y(s[0][hi]),4.5,0,6.284);cx.fillStyle=s[1];cx.fill();});
    var rows=[Math.round(ht)+" h","intervention "+Math.round(shown.cur[hi]*100)+"%","untreated    "+Math.round(shown.base[hi]*100)+"%"];
    cx.font="13px "+mono;var bw=cx.measureText(rows[2]).width+24,bx=hx+14+bw>w?hx-14-bw:hx+14;
    cx.fillStyle="rgba(7,17,13,.92)";cx.fillRect(bx,Tp+2,bw,70);cx.fillStyle=ink;cx.textAlign="left";cx.textBaseline="top";
    rows.forEach(function(s,i){cx.fillText(s,bx+12,Tp+12+i*19);});
  }
}
chart.addEventListener("pointermove",function(e){hover=e.offsetX;draw();});
chart.addEventListener("pointerleave",function(){hover=null;draw();});

function pts(v){var d=Math.round(v*10)/10;return (d>0?"+":"")+d.toFixed(1)+" pts";}
function numbers(){
  el("s24").textContent=Math.round(shown.s24*100)+"%";
  el("s72").textContent=Math.round(shown.s72*100)+"%";
  el("sceil").textContent=Math.round(shown.ceil*100)+"%";
  el("sdelta").textContent=pts(shown.delta);
}
var tween=null,verdictKey="";
function render(){
  var o={fusion:st.fusion,maf:st.maf,oxid:st.oxid,open:st.open},none={fusion:false,maf:false,oxid:false};
  var cur=simulate(st.xc,st.T,o,TMAX,DT), base=simulate(st.xc,st.T,none,TMAX,DT);
  var ceil=ceilingOf(st.xc,st.T,o), cb=ceilingOf(st.xc,st.T,none);
  /* ceilings are fractions; the readout is in percentage points */
  var d=Math.round((ceil-cb)*1000)/10;
  var c=function(p){return p.c;},to={cur:cur.map(c),base:base.map(c),ceil:ceil,delta:d,s24:at(cur,24),s72:at(cur,72)};
  if(tween)tween.kill();
  if(!shown||!motion){shown=to;draw();numbers();}
  else{
    var from=shown,k={v:0},m=function(a,b){return a.map(function(v,i){return mix(v,b[i],k.v);});};
    tween=gsap.to(k,{v:1,duration:0.6,ease:"power2.out",onUpdate:function(){
      shown=k.v>=1?to:{cur:m(from.cur,to.cur),base:m(from.base,to.base),ceil:mix(from.ceil,to.ceil,k.v),delta:mix(from.delta,to.delta,k.v),s24:mix(from.s24,to.s24,k.v),s72:mix(from.s72,to.s72,k.v)};
      draw();numbers();
    }});
  }
  chart.setAttribute("aria-label","Modelled PET conversion over 72 hours at "+st.xc+"% crystallinity and "+st.T+" °C: "+Math.round(to.s72*100)+"% at 72 hours, ceiling "+Math.round(ceil*100)+"%.");

  var v=el("verdict"),any=st.fusion||st.maf||st.oxid,txt,cls="",ds=(d>0?"+":"")+d.toFixed(1);
  if(!any){
    if(st.xc<=8){txt="<b>This is the published benchmark.</b> Amorphous PET at "+Math.round(ceil*100)+"% conversion — the state of the art, and only reachable after an extruder has melted and ground the plastic first.";cls="good";}
    else{txt="<b>Conversion stops at "+Math.round(ceil*100)+"%.</b> The rest is crystalline, plus the rigid amorphous layer pinned against it. No amount of enzyme reaches it.";cls="block";}
  }else if(st.oxid){
    txt="<b>The ceiling moved "+ds+" points</b> — <em>if</em> the pre-attack opens "+Math.round(st.open*100)+"% of the blocked pool, which nobody has measured. Radical chemistry is the only lever here that changes what is <em>reachable</em> rather than how fast it is reached — but how much it opens is our hypothesis, not a result.";cls=(d>3?"good":"block");
  }else if(st.fusion&&!st.maf){
    txt="<b>The ceiling barely moved — "+ds+" points.</b> Better binding reaches the same accessible chains sooner. It does not create new ones. This is rule-out 1.";cls="block";
  }else{
    txt="<b>Ceiling "+ds+" points.</b> Converting rigid amorphous into mobile amorphous would help — but the controlled T<sub>g</sub> experiment in rule-out 2 found no rate gain from this mechanism. Treat as unproven.";cls="block";
  }
  v.innerHTML=txt;v.className="verdict "+cls;
  var key=[st.fusion,st.maf,st.oxid,st.xc<=8].join();
  if(motion&&verdictKey&&key!==verdictKey)gsap.fromTo(v,{opacity:0,y:10},{opacity:1,y:0,duration:0.5,ease:"power2.out"});
  verdictKey=key;
}
function sync(){
  el("xcv").textContent=st.xc+"%";el("tv").textContent=st.T+" °C";el("sceneTag").textContent=st.xc+"% crystalline";
  ["fusion","maf","oxid"].forEach(function(id){el("tg-"+id).dataset.on=st[id]?"1":"0";});
  if(el("ofv")){el("ofv").textContent=Math.round(st.open*100)+"%";el("openctl").style.opacity=st.oxid?"1":".4";}
  Array.prototype.forEach.call(document.querySelectorAll(".preset"),function(b){b.setAttribute("aria-pressed",String(+b.dataset.xc===st.xc));});
  render();
}
function setXc(v){st.xc=v;el("xc").value=v;if(lattice.ok)lattice.build(v);sync();}
el("xc").addEventListener("input",function(e){setXc(+e.target.value);});
el("temp").addEventListener("input",function(e){st.T=+e.target.value;sync();});
["fusion","maf","oxid"].forEach(function(id){el(id).checked=false;el(id).addEventListener("change",function(e){st[id]=e.target.checked;sync();});});
if(el("openf")){el("openf").value=45;el("openf").addEventListener("input",function(e){st.open=(+e.target.value)/100;if(!st.oxid){st.oxid=true;el("oxid").checked=true;}sync();});}
Array.prototype.forEach.call(document.querySelectorAll(".preset"),function(b){b.addEventListener("click",function(){setXc(+b.dataset.xc);});});
new ResizeObserver(draw).observe(chart);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(draw);

[["ro1a",30],["ro1b",38]].forEach(function(r){
  el(r[0]).textContent="+"+((ceilingOf(r[1],72,{fusion:true})-ceilingOf(r[1],72,{}))*100).toFixed(1)+" pts";
  el(r[0]).setAttribute("data-count","");
});

/* ================= scroll choreography ================= */
function initMotion(){
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add("cine");
  var ease="power3.out";

  /* opening */
  var intro=[gsap.from("h1",{y:46,opacity:0,duration:1.3,ease:ease,delay:0.1}),
    gsap.from(".beat:first-child",{y:22,opacity:0,duration:1.1,ease:ease,delay:0.45})];
  gsap.from(".hero-label",{opacity:0,duration:1.2,delay:0.5});
  var beats=document.querySelectorAll(".beat"),tl=gsap.timeline({defaults:{ease:"none"},
    scrollTrigger:{trigger:"#hero",start:"top top",end:"bottom bottom",scrub:0.2,onUpdate:function(s){hero.p=s.progress;}}});
  tl.to(".hero-photo",{opacity:0,scale:1.12,duration:0.24},0.02)
    .fromTo(".hero-film",{opacity:0,scale:1.25},{opacity:0.55,scale:1.08,duration:0.2},0.16)
    .to(".hero-film",{opacity:0,scale:1,duration:0.2},0.5)
    /* the wrapper moves, so this never fights the load-in tween on the title itself */
    .fromTo(beats[1],{opacity:0,y:40},{opacity:1,y:0,duration:0.08},0.25)
    .to(beats[1],{opacity:0,y:-30,duration:0.06},0.52)
    .fromTo(beats[2],{opacity:0,y:40},{opacity:1,y:0,duration:0.08},0.63)
    .to({},{duration:0.29},0.71);
  var first=[document.querySelector("h1"),beats[0]];
  ScrollTrigger.create({trigger:"#hero",start:"top top",end:"bottom bottom",onUpdate:function(s){
    intro.forEach(function(t){t.progress(1);t.kill();});intro=[];
    var o=1-smooth(0.13,0.26,s.progress);first.forEach(function(e){e.style.visibility=o<0.01?"hidden":"";e.style.opacity=o;});
  }});

  /* headings and text */
  gsap.set(".rv",{opacity:0,y:30});
  ScrollTrigger.batch(".rv",{start:"top 88%",once:true,onEnter:function(b){gsap.to(b,{opacity:1,y:0,duration:0.95,ease:ease,stagger:0.12});}});

  /* numbers count to exactly the text in the markup */
  Array.prototype.forEach.call(document.querySelectorAll("[data-count]"),function(n){
    var full=n.textContent,m=full.match(/[\d.]+/),dec=(m[0].split(".")[1]||"").length,k={v:0};
    ScrollTrigger.create({trigger:n,start:"top 90%",once:true,onEnter:function(){
      n.style.minWidth=n.offsetWidth+"px";
      gsap.to(k,{v:+m[0],duration:1.2,ease:ease,onUpdate:function(){n.textContent=full.replace(m[0],k.v.toFixed(dec));},onComplete:function(){n.textContent=full;n.style.minWidth="";}});
    }});
  });

  /* 02: bonds are cut, the arrow draws, the products arrive */
  var once=function(t,s){return {trigger:t,start:s||"top 72%",once:true};};
  gsap.set(".cut,.r-arrow .shaft",{strokeDasharray:1,strokeDashoffset:1});
  gsap.timeline({scrollTrigger:once("#rxn"),defaults:{ease:"power2.inOut"}})
    .from(".r-pet",{opacity:0,duration:0.7})
    .from(".note",{opacity:0,duration:0.4},0.6)
    .to(".cut",{strokeDashoffset:0,duration:0.55,stagger:0.18},0.6)
    .to(".r-arrow .shaft",{strokeDashoffset:0,duration:0.7},1.1)
    .from(".r-arrow .tip,.r-arrow span",{opacity:0,duration:0.4},1.5)
    .from(".r-tpa,.r-plus,.r-eg",{opacity:0,x:-18,duration:0.7,stagger:0.14,ease:ease},1.6);

  /* 03: lines draw in */
  var rv={v:0};
  gsap.to(rv,{v:1,duration:1.7,ease:"power2.inOut",scrollTrigger:once("#chart","top 75%"),onUpdate:function(){reveal=rv.v;draw();}});

  /* 04 */
  gsap.timeline({scrollTrigger:once("#construct")})
    .from(".c-seg",{scaleX:0,duration:0.7,stagger:0.16,ease:ease})
    .from(".c-wires",{opacity:0,duration:0.6},0.6)
    .from(".c-vals>div",{opacity:0,y:18,duration:0.7,stagger:0.12,ease:ease},0.8);

  /* conclusions: an amber rule draws, then the finding */
  Array.prototype.forEach.call(document.querySelectorAll(".closing"),function(c){
    gsap.timeline({scrollTrigger:once(c,"top 80%")})
      .from(c.querySelector(".rule"),{scaleX:0,duration:1.1,ease:"power3.inOut"})
      .from(c.querySelectorAll(".closing-grid>*"),{opacity:0,y:26,duration:0.9,stagger:0.15,ease:ease},0.5);
  });

  /* 05 */
  gsap.timeline({scrollTrigger:once("#heat")})
    .from(".h-track i",{scaleX:0,duration:0.9,stagger:0.12,ease:ease})
    .from(".h-track b",{scale:0,duration:0.5,stagger:0.12,ease:ease},0.1);

  /* 06, 07 */
  gsap.from("#steps li",{opacity:0,x:-24,duration:0.8,stagger:0.16,ease:ease,scrollTrigger:once("#steps","top 80%")});
  gsap.from("#cal .cal-row",{opacity:0,y:20,duration:0.8,stagger:0.14,ease:ease,scrollTrigger:once("#cal","top 80%")});
  gsap.from("#evid>div",{opacity:0,y:24,duration:0.8,stagger:0.14,ease:ease,scrollTrigger:once("#evid","top 82%")});
  gsap.from("#real .cal-x i",{scaleX:0,transformOrigin:"left",duration:0.8,stagger:0.1,ease:ease,scrollTrigger:once("#real","top 78%")});

  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){ScrollTrigger.refresh();});
}

sync();
if(motion)initMotion();
initHero();initLattice();initProtein();initScale();
})();

/* Section 08 downloads: save the file without navigating away, so the page
   (and its scroll/reveal state) is never torn down by a JSON/CSV/MD view. */
(function () {
  document.querySelectorAll('a.wf-b[download]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var url = a.getAttribute('href');
      var name = url.split('/').pop();
      function save(href) {
        var t = document.createElement('a');
        t.href = href; t.download = name; t.style.display = 'none';
        document.body.appendChild(t); t.click(); document.body.removeChild(t);
      }
      fetch(url).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.blob();
      }).then(function (b) {
        var u = URL.createObjectURL(new Blob([b], { type: 'application/octet-stream' }));
        save(u);
        setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      }).catch(function () { save(url); });
    });
  });
})();
