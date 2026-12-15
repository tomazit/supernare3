import {createClub} from './club.js';
const clock={value:0};
import * as T from 'three';

// Outlines in a 100-unit cap height, with separate counters.
const outlines = {
 S:['98 100 18 100 0 82 0 56 13 43 72 37 72 21 0 21 0 0 81 0 100 19 100 44 87 57 28 63 28 79 98 79'],
 U:['0 100 0 19 19 0 81 0 100 19 100 100 73 100 73 23 27 23 27 100'],
 P:['0 0 27 0 27 30 82 30 100 48 100 82 82 100 0 100','27 52 27 78 73 78 73 52'],
 E:['0 0 92 0 92 21 27 21 27 40 85 40 85 60 27 60 27 79 92 79 92 100 0 100'],
 R:['0 0 27 0 27 34 47 34 72 0 104 0 77 35 99 53 99 82 81 100 0 100','27 55 27 78 72 78 72 55'],
 N:['0 0 25 0 25 60 73 0 100 0 100 100 75 100 75 40 27 100 0 100'],
 A:['0 0 28 0 35 18 82 18 89 0 117 0 76 100 41 100','42 39 58.5 82 75 39'],
 3:['0 0 81 0 100 19 100 41 89 51 100 62 100 83 83 100 0 100 0 79 73 79 73 61 22 61 22 41 73 41 73 21 0 21']
};
function trace(path, data){
 const a=data.split(' ').map(Number);
 for(let i=0;i<a.length;i+=2) path[i?'lineTo':'moveTo'](a[i],a[i+1]);
 path.closePath();
 return path;
}
const chrome=new T.ShaderMaterial({
 uniforms:{clock},
 vertexShader:`
 varying vec3 n,p,v;
 void main(){
   n=normalMatrix*normal;
   p=position;
   vec4 view=modelViewMatrix*vec4(position,1.);
   v=view.xyz;
   gl_Position=projectionMatrix*view;
 }`,
 fragmentShader:`
 uniform float clock;
 varying vec3 n,p,v;
 void main(){
   vec3 N=normalize(n);
   float y=p.y*.01;
   N.xy+=vec2(.026*sin(p.x*.065),.36*(y-.5)+.017*sin(p.x*.06))*abs(normalize(n).z);
   vec3 r=reflect(normalize(v),normalize(N));
   float h=r.y-.41+.038*sin(clock*1.2+p.x*.017)+.075*r.x;
   vec3 pink=vec3(1.,.015,.43);
   vec3 c=vec3(.045,.012,.045);
   c+=vec3(1.,.96,1.)*smoothstep(.095,.32,h)*(1.-smoothstep(.36,.73,h));
   c+=vec3(.84,.77,.88)*exp(-abs(h-.09)*29.);
   c+=pink*1.15*exp(-abs(h+.16)*17.);
   c+=vec3(1.,.84,.93)*exp(-abs(h+.27)*47.);
   c+=pink*.72*exp(-abs(h+.53)*7.);
   c+=vec3(1.)*exp(-abs(h-.82)*24.);
   float rim=1.-abs(normalize(n).z);
   c+=rim*(pink*(.58+.4*sin(p.x*.13+p.z*.14))+vec3(.88)*pow(abs(sin(p.x*.075+p.z*.038)),12.));
   float sweep=abs(v.x-v.y*.45+730.-mod(clock*230.,1900.));
   c+=vec3(.95,.82,.94)*exp(-sweep*.022);
   gl_FragColor=vec4(c,1.);
 }`
});
const scene=new T.Scene(), sign=new T.Group();
scene.add(sign);
let x=0;
for(const char of 'SUPERNARE3'){
 const [outer,...holes]=outlines[char];
 const shape=trace(new T.Shape(),outer);
 shape.holes=holes.map(h=>trace(new T.Path(),h));
 const geo=new T.ExtrudeGeometry(shape,{depth:37,bevelSize:4,bevelThickness:5,bevelSegments:6});
 geo.applyMatrix4(new T.Matrix4().makeShear(0,0,.34,0,0,0));
 const letter=new T.Mesh(geo,chrome);
 if(char==='3') letter.scale.setScalar(.44);
 letter.position.set(x-17+(char==='3'?10:0),-50+(char==='3'?89:0),-18.5+(char==='3'?20:0));
 sign.add(letter);
 x+=Math.max(...outer.split(' ').filter((_,i)=>i%2===0).map(Number))+12;
}
const bounds=new T.Box3().setFromObject(sign);
for(const mesh of sign.children) mesh.position.x-=bounds.getCenter(new T.Vector3()).x;

// Small glints anchored to the metal.
const star=document.createElement('canvas');
star.width=star.height=128;
const ctx=star.getContext('2d');
const glow=ctx.createRadialGradient(64,64,0,64,64,64);
glow.addColorStop(0,'white');glow.addColorStop(.22,'#ffaadf99');glow.addColorStop(1,'#ff007700');
ctx.fillStyle=glow;ctx.fillRect(0,0,128,128);
ctx.fillStyle='white';ctx.translate(64,64);
for(let i=0;i<4;i++){
 ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(0,64);ctx.lineTo(4,0);ctx.fill();ctx.rotate(Math.PI/2);
}
const light=new T.SpriteMaterial({map:new T.CanvasTexture(star),depthWrite:false,blending:T.AdditiveBlending});
const sparks=[];
for(const [i,u,y,s] of [[0,42,100,62],[4,72,100,73],[5,5,0,47],[8,87,100,49]]){
 const spark=new T.Sprite(light.clone());
 sparks.push(spark);
 spark.position.set(u+.34*y,y,44);spark.scale.set(s,s,1);
 sign.children[i].add(spark);
}
const camera=new T.PerspectiveCamera(10,1,1,5000);
camera.position.z=1950;
const canvas=document.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});

const club=createClub(clock);
renderer.autoClear=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const mobile=matchMedia('(pointer: coarse), (max-width: 760px)');
let tx=0,ty=0,rx=0,ry=0,last=0,w,h,width,height;
let center=document.body.classList.contains('started') ? 1 : 0;
let transitionStart=null;
window.addEventListener('countdownend',()=>{
 transitionStart=performance.now();
 if(reduced.matches){center=1;draw()}
});
function draw(){
 const t=clock.value;
 club.update(t);
 renderer.setViewport(0,0,w,h);
 renderer.clear();
 renderer.render(club.stage,club.camera);
 renderer.clearDepth();
 const offset=(w/h<=4/3 ? .07 : .06)*(1-center);
 renderer.setViewport((w-width)/2,h*(.5+offset)-height/2,width,height);
 sign.rotation.set(-.23+ry,.045+rx,.016);
 sparks.forEach((spark,i)=>{
   const pulse=Math.pow(.5+.5*Math.cos(t*2.5-i*4.35),6);
   spark.material.opacity=.43+.57*pulse;
   spark.material.rotation=.16*Math.sin(t*1.7+i);
   spark.scale.setScalar((i===3?66:57)*(1+pulse*.83));
 });
 renderer.render(scene,camera);
}
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight;
 width=Math.min(w,h*1.85);height=width*.34;
 renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2100000/(w*h))));
 renderer.setSize(w,h,false);
 club.resize(w,h);
 camera.aspect=width/height;
 camera.fov=360/Math.PI*Math.atan(593/camera.aspect/camera.position.z);
 camera.updateProjectionMatrix();
 draw();
}
function animate(now){
 if(document.hidden||reduced.matches||now-last<15)return;
 const dt=Math.min(70,now-last);
 last=now;
 if(transitionStart!==null && center<1){
   center=T.MathUtils.smoothstep(now-transitionStart,0,950);
 }
 clock.value+=dt*.001;
 const a=1-Math.exp(-dt/130);
 const idle=mobile.matches && tx===0 && ty===0;
 const yaw=idle ? .165*Math.sin(clock.value*.82) : tx;
 const pitch=idle ? .085*Math.sin(clock.value*1.12) : ty;
 rx+=(yaw-rx)*a;ry+=(pitch-ry)*a;
 draw();
}
function aim(x,y){tx=x;ty=y}
function motion(){
 renderer.setAnimationLoop(reduced.matches?null:animate);
 if(reduced.matches){
   if(transitionStart!==null) center=1;
   rx=ry=tx=ty=0;draw();
 }
}
reduced.addEventListener('change',motion);
window.addEventListener('pointermove',e=>{
 if(!reduced.matches) aim((2*e.clientX/innerWidth-1)*.26,(2*e.clientY/innerHeight-1)*.13);
});
const reset=()=>aim(0,0);
document.documentElement.addEventListener('pointerleave',reset);
window.addEventListener('blur',reset);
window.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')reset()});
window.addEventListener('pointercancel',reset);
window.addEventListener('resize',resize);
canvas.addEventListener('webglcontextlost',()=>document.body.classList.remove('ready'));
canvas.addEventListener('webglcontextrestored',()=>{resize();document.body.classList.add('ready')});
resize();
document.body.classList.add('ready');



motion();
