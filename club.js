import * as T from 'three';

export function createClub(clock){
 const stage=new T.Scene();
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,20);
 camera.position.z=6;
 const data=new Uint8Array(256*256);
 for(let i=0;i<data.length;i++) data[i]=Math.random()*256;
 const noise=new T.DataTexture(data,256,256,T.RedFormat);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;
 noise.minFilter=noise.magFilter=T.LinearFilter;
 noise.needsUpdate=true;
 const aspect={value:1};
 const fog=new T.ShaderMaterial({
 uniforms:{clock,aspect,noiseMap:{value:noise}},
 depthWrite:false,
 vertexShader:`varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy, .999,1.);}`,
 fragmentShader:`
 varying vec2 coord;
 uniform sampler2D noiseMap;
 uniform float clock,aspect;
 float clouds(vec2 p){
   float f=0.,amp=.52;
   for(int i=0;i<6;i++){
     vec2 a=fract(p);
     f+=amp*texture2D(noiseMap,(floor(p)+a*a*(3.-2.*a)+.5)/256.).r;
     p=mat2(1.65,1.28,-1.28,1.65)*p+3.7;
     amp*=.51;
   }
   return f;
 }
 vec3 laser(vec2 p,float slope){
   float d=abs(p.y-slope*p.x);
   float k=.0014+.001*p.x;
   return vec3(1.,.67,.91)*(1.-smoothstep(0.,k,d))
     +vec3(1.,.005,.29)*(.8*exp(-d*170.)+.24*exp(-d*32.));
 }
 void main(){
   vec2 u=coord;
   float t=clock;
   vec2 p=u*vec2(aspect,1.)*5.5-vec2(t*.09,t*.19);
   float warp=clouds(p*.81+vec2(.12*t,2.));
   float f=clouds(p+3.7*warp+vec2(0.,.15*t));
   float g=clouds(p*1.8+4.*f);
   float edge=abs(u.x-.5)*2.;
   float mask=smoothstep(.24,.94,u.y)+.77*pow(edge,3.);
   float density=pow(max(0.,f+.46*g-.38),2.)*mask;
   vec3 color=vec3(.012,0.,.009)+density*vec3(1.46,.008,.47)
      +pow(density,2.)*vec3(.8,.18,.35);
   vec2 a=vec2(u.x*aspect+.04,u.y-.47);
   vec2 b=vec2((1.-u.x)*aspect+.04,u.y-.49);
   float s=.12*sin(t*.38),r=.1*cos(t*.45);
   color+=(laser(a,.29+s)+laser(a,.48+s)+laser(a,.56+s)+laser(a,-.26+s))
      *exp(-a.x*3.8)*1.8;
   color+=(laser(b,.53+r)+laser(b,.82+r)+laser(b,.95+r)+laser(b,-.19+r))
      *exp(-b.x*3.1)*1.6;
   gl_FragColor=vec4(color*mix(.16,1.,smoothstep(.35,.48,u.y)) + color*.84*(1.-smoothstep(.35,.48,u.y))*smoothstep(.5,.98,edge),1.);
 }`
 });
 const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),fog);
 backdrop.frustumCulled=false;
 backdrop.renderOrder=-10;
 stage.add(backdrop);
 const mirrors=new T.ShaderMaterial({
 uniforms:{clock},
 vertexShader:`
 varying vec2 coord;
 varying vec3 normalView;
 void main(){
   coord=uv;normalView=normalMatrix*normal;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 uniform float clock;
 varying vec2 coord;
 varying vec3 normalView;
 uniform mat3 normalMatrix;
 float hash(vec2 q){return fract(52.982*fract(dot(q,vec2(.06711,.005837))));}
 void main(){
   vec2 q=coord*vec2(72.,36.);
   vec2 tile=floor(q);
   vec2 d=fract(q)-.5;
   vec3 n=normalize(normalView);
   vec2 slope=vec2(hash(tile),hash(tile+3.1))-.5;
   vec2 ang=(tile+.5)*.08726646;
   vec3 flatN=normalMatrix*vec3(-cos(ang.x)*sin(ang.y),-cos(ang.y),sin(ang.x)*sin(ang.y));
   vec2 h=normalize(flatN).xy+slope*.16-d*.009;
   float hot=exp(-13.*pow(length(h-vec2(.34+.12*sin(clock*.63),-.39)),2.))
            +exp(-13.*pow(length(h+vec2(.48,-.44+.1*cos(clock*.55))),2.));
   float band=pow(.5+.5*cos(11.*h.y-6.*h.x+sin(h.x*6.+clock*.4)),5.);
   float shine=hot+band*.49+.2*pow(1.-n.z,2.);
   vec3 c=vec3(.09,.003,.048)+vec3(1.65,.012,.6)*shine;
   c+=vec3(1.,.86,.92)*pow(shine,4.)*1.9;
   float gap=max(abs(d.x),abs(d.y));
   c+=vec3(.84,.41,.6)*smoothstep(.41,.47,gap)*(.16+shine);
   c*=1.-.91*smoothstep(.458,.50,gap);
   gl_FragColor=vec4(c,1.);
 }`
 });
 const sphere=new T.SphereGeometry(1,96,64);
 const balls=[new T.Mesh(sphere,mirrors),new T.Mesh(sphere,mirrors)];
 stage.add(...balls);
 return {stage,camera,resize(w,h){
   const a=aspect.value=w/h;
   camera.left=-a;camera.right=a;
   camera.updateProjectionMatrix();
   const radius=Math.min(.54,a*.84);
   balls.forEach((ball,i)=>{
     ball.scale.setScalar(radius);
     const side=i?1:-1;
     ball.position.set(side*(a+.13*radius),-side*(1+.08*radius),0);
   });
 },update(t){
   balls[0].rotation.set(.32,t*.118,-.46,'ZXY');
   balls[1].rotation.set(-.27,-t*.092,.34,'ZXY');
 }};
}


