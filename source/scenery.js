import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
export const PI=Math.PI,H=PI/2,sin=Math.sin,cos=Math.cos,clamp=T.MathUtils.clamp,V=T.Vector3
let seed=54276
export function rng(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
export const scene=new T.Scene, camera=new T.PerspectiveCamera(55,innerWidth/innerHeight,.055,750)
export const renderer=new T.WebGLRenderer({canvas:document.querySelector('#view'),antialias:true,powerPreference:'high-performance'})
export const assets={},types=['taxi','police','pickup','convertible','coupe','van'],people=['tourist','beachgoer','officer','skater'],hotels=['solara','tropico','club','surf','marina','coral','glass','azure','fuel','garage']
const props=['palm0','palm1','palm2','lamp','signal','bench','parasol','chair','rescue','sign','planter','pier','boat']
const loader=new GLTFLoader
export async function load(){
 let n=0,list=[]
 for(let [dir,names] of Object.entries({cars:['astra'],traffic:types,npc:people.concat('rider'),city:hotels,props}))for(let name of names)list.push([dir,name])
 await Promise.all([...list.map(async ([dir,name])=>{
 let path='assets/'+dir+'/'+name+'.glb'
 assets[name]=await loader.loadAsync(window.glbData?.[path]??path)
 document.getElementById('loading').textContent='Loading Ocean Drive  •  '+Math.round(++n/list.length*100)+'%'
 }),...['16px Script','16px Race','16px Bebas','16px Barlow','16px Digits'].map(f=>document.fonts.load(f))])
}
export function texture(w,h,draw,srgb=true){
 const a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'),w,h)
 let tx=new T.CanvasTexture(a);tx.anisotropy=4;if(srgb)tx.colorSpace=T.SRGBColorSpace;return tx
}
function gradient(c,h,colors){let g=c.createLinearGradient(0,0,0,h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function sign(text,color,font='Bebas',bg='',w=768,h=160){
 return texture(w,h,c=>{if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}c.textAlign='center';c.textBaseline='middle';c.font=h*.82+'px '+font;c.fillStyle='#fffbe6';c.shadowColor=color;c.shadowBlur=21
 for(let i=0;i<4;i++)c.fillText(text,w/2,h*.552,w*.921)})
}
function facade(kind,idx){
 let tall=kind=='side',shop=kind=='shop',rows=tall?6:1
 return texture(1024,rows*180,(c,w,h)=>{
 let fill=(x,y,s,d,col)=>{c.fillStyle=col;c.fillRect(x,y,s,d)}
 fill(0,0,w,h,'#35253c')
 for(let r=0;r<rows;r++){
 c.save();c.translate(0,r*180)
 for(let j=0;j<12;j++){
 let a=j*85.34,warm=rng()<(shop?.66:.24),tint=shop&&idx==2
 fill(a+2,2,81,176,gradient(c,180,tint?['#261836','#b62d8f','#241935']:warm?['#55354f','#fea76e','#ed8467','#8d494e']:rng()>.5?['#241d41','#564072','#855778','#392c56']:['#332348','#524474','#655579','#241f47']))
 if(warm){fill(a+7,20,65,6,'#ffeac1');fill(a+14,26,3,118,'#ffe3a944');fill(a+60,25,7,130,'#ffe3a944')}
 if(shop){for(let k=0;k<4;k++)fill(a+rng()*57,95+rng()*38,12+rng()*28,75,'#1b173566');fill(a+33,100,6,36,'#ffebc6')}
 else{let len=rng()*80;fill(a,1,84,len,'#170e2f55');for(let y=3;y<len;y+=6)fill(a,y,84,2,'#ffd5bc38');fill(a+44,0,3,180,'#201630aa')}
 fill(a,34,85,5,'#28132eab')
 }
 fill(0,0,w,12,'#17132f77');fill(0,159,w,7,'#291a36');fill(0,166,w,4,'#f89c8670')
 if(tall){fill(0,161,w,19,idx>=6?'#463657':'#b57279');for(let x=0;x<1023;x+=256)fill(x,0,14,180,idx>=6?'#615176':'#bf7b7a')}
 c.restore()
 }
 })
}
const hemi=new T.HemisphereLight(0xffe0ed,0xc799df,1.97),sun=new T.DirectionalLight(0xffdd9a,2.04)
sun.position.set(8,6,-13);scene.add(hemi,sun)
scene.fog=new T.FogExp2(0xffb292,.0096)
const U={clock:{value:0},night:{value:0},day:{value:0},rain:{value:0},sunDir:{value:new V(.206,.14,-1).normalize()},fogTint:{value:new T.Color('#ffb48c')},noiseTex:{value:null}}
const noise=texture(512,512,(c,w,h)=>{let id=c.createImageData(w,h);for(let i=0;i<w*h*4;i+=4){for(let j=0;j<3;j++)id.data[i+j]=rng()*255;id.data[i+3]=255}c.putImageData(id,0,0)},false)
noise.wrapS=noise.wrapT=T.RepeatWrapping;U.noiseTex.value=noise
const functions=`
uniform float clock,day,night,rain;
uniform vec3 sunDir,fogTint;
uniform sampler2D noiseTex;
varying vec3 wp;
float noise(vec2 v){vec2 f=fract(v);return texture2D(noiseTex,(floor(v)+f*f*(3.-2.*f)+.5)/512.).r;}
float fbm(vec2 uv){return .5*noise(uv)+.25*noise(uv*2.07)+.125*noise(uv*4.1)+.0625*noise(uv*8.34)+.031*noise(uv*16.42);}
vec3 skyColor(vec3 v){
 float y=max(v.y,0.),s=length(v-sunDir);
 vec3 c=mix(vec3(1.,.55,.274),vec3(1.,.225,.273),smoothstep(.015,.258,y));
 c=mix(c,vec3(.24,.098,.395),smoothstep(.152,.55,y));
 c=mix(c,vec3(.041,.041,.208),smoothstep(.38,.92,y));
 c=mix(c,mix(vec3(.68,.812,1.),vec3(.04,.339,.85),smoothstep(.01,.7,y)),day);
 c=mix(c,mix(vec3(.124,.071,.208),vec3(.008,.005,.045),smoothstep(.0,.39,y)),night);
 c=mix(c,mix(vec3(.458,.499,.633),vec3(.07,.083,.151),smoothstep(.032,.45,y)),rain);
 vec2 uv=v.xz/(y+.051)*vec2(1.9,4.5)+clock*.007;
 float cloud=smoothstep(.47,.74,fbm(uv))*smoothstep(.009,.17,y);
 c=mix(c,mix(vec3(1.,.49,.454),vec3(.58,.26,.46),smoothstep(.08,.43,y))*(1.-night*.875)+day*.54,cloud*.56*(1.-rain*.74));
 c+=vec3(1.,.42,.113)*(.48*exp(-s*3.5)+1.3*exp(-s*11.))*(1.-night)*(1.-rain);
 c=mix(c,vec3(1.,.985,.704),(1.-smoothstep(.054,.057,s))*(1.-rain));
 c+=night*vec3(.6)*step(.995,noise(v.xy*743.))*smoothstep(.03,.35,y);
 return c;
}
`
const vertexShader='varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}'
const end='\n#include <colorspace_fragment>\n}'
const sky=new T.Mesh(new T.SphereGeometry(580,38,18),new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader,depthWrite:false,fragmentShader:functions+'void main(){gl_FragColor=vec4(skyColor(normalize(wp-cameraPosition)),1.);'+end}))
sky.renderOrder=900;scene.add(sky)
const target=new T.WebGLRenderTarget(640,360,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter}),mirror=new T.PerspectiveCamera,flip=new T.Matrix4().makeScale(1,-1,1)
const ground=new T.Mesh(new T.PlaneGeometry(1420,1660),new T.ShaderMaterial({uniforms:{...U,ref:{value:target.texture},res:{value:new T.Vector2()}},vertexShader,fragmentShader:functions+`
uniform sampler2D ref;uniform vec2 res;
float stripe(float x,float w){return 1.-smoothstep(w,w+max(.007,fwidth(x)),abs(x));}
void main(){
 vec2 p=wp.xz,q=abs(mod(p+48.,96.)-48.);
 vec3 view=wp-cameraPosition;float dst=length(view);vec3 v=normalize(view);
 float b=max(max(-p.x-398.,p.x-15.),abs(p.y)-399.);
 vec3 col;
 vec3 grain=texture2D(noiseTex,p*.14).xyz;
 float patches=fbm(p*.389),n=grain.r-.5;
 float wet=smoothstep(.23,.667,patches);
 vec2 reflUV=gl_FragCoord.xy/res+vec2(n,grain.b-.5)*vec2(.008,.032)*(1.-wet*.73)+vec2(.002,.008)*(patches-.5);
 vec3 refl=texture2D(ref,reflUV,1.2-wet).rgb;
 float gloss=pow(1.-abs(v.y),3.);
 float glint=pow(max(0.,dot(normalize(vec3(v.x,-v.y,v.z)),sunDir)),110.)*(1.-night)*(1.-rain);
 if(b>0.){
  col=vec3(.87,.505,.312)*(.89+patches*.27+n*.185);
  float foam=sin(p.y*1.4+clock*2.)*.214+sin(p.y*.581-clock)*.376;
  if(b>29.+foam){
    float a=smoothstep(28.8,31.,b);
    float ripples=fbm(vec2(p.x*2.72,p.y*.53)+vec2(clock*.85,clock*.32));
    col=mix(vec3(.063,.664,.613),vec3(.013,.204,.363),smoothstep(31.,75.,b))*(ripples+.54);
    col=mix(col,refl,.08+gloss*.45)+vec3(1.,.63,.28)*glint*ripples*1.98;
    col+=vec3(.66,.73,.83)*(1.-a)*(.7+grain.g*.43);
  }
 }else{
 float road=min(q.x,q.y);
 if((road<7.42&&p.x<7.43)){
  col=mix(vec3(.038,.029,.06),vec3(.092,.07,.111),wet)+n*.057;
  float other=max(q.x,q.y),longi=q.x<q.y?p.y:p.x;
  float split=stripe(mod(longi+4.,8.)-4.,1.72);
  float line=max(stripe(road-3.66,.071)*split,stripe(road-7.12,.076));
  if(other>10.||p.x>=-7.42&&q.x<7.42){
   col=mix(col,vec3(1.,.503,.032),stripe(road-.137,.06)*.96);
   col=mix(col,vec3(.84,.635,.61),line*.78);
  }
  if(p.x<0.&&other<10.5&&other>7.46)col=mix(col,vec3(.83,.69,.65),.76*max(stripe(other-10.22,.087),stripe(other-8.834,1.073)*stripe(mod(road+.645,1.29)-.645,.359)));
  col=mix(col,refl,clamp((.076+.455*gloss+rain*.246)*(.38+wet*.87),.03,.82));
  col+=vec3(1.,.41,.17)*glint*(.18+.5*wet);
  col*=.7+.3*(1.-smoothstep(6.725,7.4,road));
 }else{
  vec2 t=mod(p+1.,2.)-1.;
  float tile=max(stripe(t.x,.012),stripe(t.y,.012));
  col=vec3(.533,.331,.329)*(.8+.33*patches+.13*n-.31*tile);
  if(p.x>12.)col=vec3(.48,.212,.136)*(.8+patches*.22-stripe(mod(p.y,.219),.014)*.389);
  col=mix(col,refl,.12+.25*gloss+.24*rain);
  col+=vec3(1.,.55,.255)*glint*.61;
  if(p.x>7.4&&p.x<7.7||p.x<0.&&road<7.72)col=mix(vec3(.62,.05,.08),vec3(.9,.65,.51),step(2.,mod(p.x+p.y,4.)));
 }
 }
 col*=mix(vec3(1.),vec3(.26,.29,.46),night*.84)+day*.32;
 col=mix(col,fogTint,1.-exp(-.000087*dst*dst));
 gl_FragColor=vec4(col,1.);
`+end}))
ground.renderOrder=250;ground.rotation.x=-H;ground.position.x=-160;scene.add(ground)
let quality=1
export function resize(q=quality){
 quality=q;camera.aspect=innerWidth/innerHeight;camera.fov=clamp(55/Math.pow(camera.aspect/1.71,.34),54,84);camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(1.55,devicePixelRatio,Math.sqrt(2410000/(innerWidth*innerHeight)))*q);renderer.setSize(innerWidth,innerHeight,false)
 let size=renderer.getDrawingBufferSize(ground.material.uniforms.res.value)
 target.setSize(Math.round(size.x*.5),Math.round(size.y*.5))
}
resize();addEventListener('resize',()=>resize())
let batches=new Map,sets={},dusk=[],fogs=['#ffbc91','#504478','#a9d2ed','#a9a1b4']
const basic=(tx,opts={})=>new T.MeshBasicMaterial({map:tx,side:T.DoubleSide,...opts})
export const plane=(w,h,m)=>new T.Mesh(new T.PlaneGeometry(w,h),m)
export function halo(c){
 return texture(128,128,ctx=>{let gr=ctx.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,c);gr.addColorStop(.39,c+'66');gr.addColorStop(1,c+'00');ctx.fillStyle=gr;ctx.fillRect(0,0,128,128)})
}
const flat=(w,h,m)=>{let p=plane(w,h,m);p.rotation.x=-H;return p}
const ao=halo('#150d2a')
export const blob=(w,h,opacity=.85)=>{let p=flat(w,h,basic(ao,{transparent:true,depthWrite:false,opacity}));p.position.y=.025;return p}
function setup(){
 let names=['SOLARA','TROPICO','Mirage','SURF  CLUB','MARINA','CORAL  BAY','AVENUE','OCEANA','SUN  OIL','BAY  GARAGE'],labels=['HOTEL','HOTEL','DISCO','','HOTEL','MOTEL']
 for(let [idx,name] of [...hotels,...props].entries()){
 let g=assets[name].scene.children[0],shadow
 g.traverse(o=>{if(!o.isMesh)return
 let key=o.material.name
 if(key=='color'){o.material=basic(null,{vertexColors:true});dusk.push(o.material)}
 else if(key[0]=='@'){o.material=basic(facade(key.slice(1),idx))}
 })
 if(idx<hotels.length){
 let col=idx%3?'#ff207a':'#00efff'
 let m=basic(sign(names[idx],col,idx==2?'Script':'Bebas','#281f3b'))
 let title=plane(14.92,1.6,m);title.position.set(0,idx==8?4.641:idx==9?5.53:5.212,idx==8?-.43:idx==9?.47:.264);g.add(title)
 if(labels[idx]){
 let text=labels[idx],panel=texture(170,650,(c,w,h)=>{c.fillStyle='#312144';c.fillRect(0,0,w,h);c.font='118px Bebas';c.textAlign='center';c.fillStyle='#fff4cd';c.shadowBlur=16;c.shadowColor=idx%2?'#18fdff':'#ff197b';[...text].forEach((v,j)=>{for(let i=0;i<4;i++)c.fillText(v,w/2,j*124+122)})})
 for(let i of [-1,1]){let p=plane(2.29,7.61,basic(panel));p.position.set(i*.408,9.95,1.645);p.rotation.y=i*H;g.add(p)}
 }
 shadow=blob(36,19,.59);shadow.position.z=-1.645;g.add(shadow)
 let pool=flat(17,7,basic(halo(col),{transparent:true,blending:T.AdditiveBlending,opacity:.355,depthWrite:false}));pool.position.set(0,.04,1.52);g.add(pool)
 }else if(name.startsWith('palm')){
 let cast=texture(256,512,(c,w,h)=>{c.strokeStyle=c.fillStyle='#241634';c.lineWidth=6;c.beginPath();c.moveTo(128,512);c.lineTo(119,127);c.stroke();for(let i=0;i<16;i++){c.save();c.translate(119,127);c.rotate(i*2.4);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(50,-22,109,19);c.quadraticCurveTo(45,0,0,0);c.fill();c.restore()}})
 shadow=flat(7,15,basic(cast,{transparent:true,depthWrite:false,opacity:.295}));shadow.position.set(-3.54,.019,6.62);shadow.rotation.order='YXZ';shadow.rotation.y=-.491;g.add(shadow,blob(2.2,2.3))
 }else if(name=='sign'){
 for(let i of [-1,1]){let p=plane(4.42,1.55,basic(sign('BEACH','#14fff6','Race','#322041',560,190)));p.position.set(0,4.819,.127*i);p.rotation.y=i<0?PI:0;g.add(p)}
 }else if(name=='signal'){
 for(let i of [-1,1]){let p=plane(2.946,.637,basic(sign('OCEAN  DR','#347c72','Bebas','#155556')));p.position.set(i*.089,5.88,1.592);p.rotation.y=i*H;g.add(p)}
 }else if(name=='lamp'){
 let p=flat(7,11,basic(halo('#ff9966'),{transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.19}));p.position.set(0,.024,2.81);g.add(p)
 }else if(name!='boat'&&name!='pier')g.add(blob(4.7,3,.71))
 g.updateMatrixWorld(true)
 sets[name]={name,obj:g,instances:[],meshes:[],radius:idx<hotels.length?27:12}
 }
}
const temp=new T.Object3D
export const blocks=[],solids=[]
function add(name,x,z,a=0,s=1,y=0){
 let set=sets[name];temp.position.set(x,y,z);temp.rotation.y=a;temp.scale.setScalar(s);temp.updateMatrix()
 set.instances.push({matrix:temp.matrix.clone(),x,z})
 if(hotels.includes(name)&&name!='fuel'){
 let bx=x-8*sin(a),bz=z-8*cos(a),dx=Math.abs(sin(a))>.5?8:11.925
 blocks.push([bx,bz,dx,19.925-dx])
 }else if(/palm|bench|sign|planter|signal|lamp|rescue/.test(name))solids.push([x,z,name=='rescue'?1.866:name=='planter'||name=='bench'?.922:.211])
}
let fr=new T.Frustum,mat=new T.Matrix4
// Reduce foliage geometry beyond the first few blocks.
function distantTree(){
 const group=new T.Group(),m=new T.MeshBasicMaterial({color:0x4a3344})
 let stem=new T.Mesh(new T.CylinderGeometry(.137,.241,9.7,5),m);stem.position.y=4.85;group.add(stem)
 const points=[]
 for(let i=0;i<16;i++){
  let a=i*2.4,f=i/16,l=3.88-1.29*f,pt=(t,w)=>[cos(a)*t*l-sin(a)*w,9.7+(1.21+3.1*f)*t-(3.62-1.6*f)*t*t,sin(a)*t*l+cos(a)*w]
  let a1=pt(0,0),b=pt(.49,.442),c=pt(.49,-.442),d=pt(1,0)
  points.push(...a1,...b,...c,...b,...c,...d)
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));group.add(new T.Mesh(geo,basic(null,{color:0x214250})));group.updateMatrixWorld(true)
 sets.farPalm={name:'farPalm',obj:group,instances:[0,1,2].flatMap(i=>sets['palm'+i].instances),meshes:[],radius:11}
}
function batch(){
 distantTree()
 for(let set of Object.values(sets))set.obj.traverse(o=>{
 if(!o.isMesh||!set.instances.length)return
 let m=new T.InstancedMesh(o.geometry,o.material,set.instances.length)
 m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 set.meshes.push([m,o.matrixWorld.clone()]);scene.add(m)
 })
}
let sph=new T.Sphere,prev=new V(8000,0,0),dir=new V,look=new V
function cull(){
 camera.getWorldDirection(look)
 if(prev.distanceToSquared(camera.position)<2&&dir.dot(look)>.999)return
 prev.copy(camera.position);dir.copy(look)
 fr.setFromProjectionMatrix(mat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 for(let set of Object.values(sets)){
 let n=0
 for(let {matrix,x,z} of set.instances){
 let d=(x-prev.x)**2+(z-prev.z)**2
 const tree=set.name.startsWith('palm'),near=quality>.7?54:36
 if(tree&&d>near*near||set.name=='farPalm'&&d<=near*near)continue
 let limit=set.radius>12?193:set.name=='planter'||set.name=='chair'||set.name=='bench'?62:127
 if(d>limit*limit)continue
 sph.center.set(x,6,z);sph.radius=set.radius+(set.radius>12?3:1)
 if(!fr.intersectsSphere(sph))continue
 for(let [m,local]of set.meshes)m.setMatrixAt(n,mat.multiplyMatrices(matrix,local))
 n++}
 for(let [m] of set.meshes){m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true}
 }
}
export function build(){
 setup()
 for(let x=-384;x<0;x+=96)for(let z=-384;z<384;z+=96){
 let center=x+48,cz=z+48
 for(let side=0;side<4;side++){
 let a=side*H
 for(let k=-1;k<=1;k++){
 let bx=center+34.35*sin(a)+k*24*cos(a),bz=cz+34.35*cos(a)-k*24*sin(a)
 let type=Math.floor(rng()*(x>=-96?6:9))
 if(x==-96&&side==1){type=z==0?[1,0,2][k+1]:z==-96?[5,4,3][k+1]:Math.floor(rng()*6)}
 if(x==-192&&z==-192&&side==3&&k==-1)type=9
 if((side==0||side==2)&&k!==0)continue
 add(hotels[type],bx,bz,a)
 }
 }
 if(x<-96||rng()>.54)add(rng()>.5?'glass':'azure',center,cz,0,1+rng()*.44)
 for(let s of [-1,1]){
 let xx=center+s*39.53,zz=cz+s*39.53
 for(let k=-2;k<=2;k++){
 let along=k*15.5
 add('palm'+Math.floor(rng()*3),xx,cz+along,0,.788+rng()*.367)
 if(k%2==0)add('palm1',center+along,zz,0,.843)
 }
 for(let i of [-1,1]){add('lamp',xx,cz+i*22.6,s*H);add('lamp',center+i*23.8,zz,s>0?0:PI)}
 add('bench',xx,cz-8,s*H);add('planter',xx,cz+8,s*H)
 }
 add('signal',center+39.91,cz-39.89,H)
 }
 for(let z=-384;z<=384;z+=96){
 if(z!=384)for(let j=0;j<6;j++){
 let v=z+j*16+3
 add('palm'+(j%3),j==2?14.5:j%2?12.55:9.04,v,0,.75+rng()*.37)
 add('palm'+((j+1)%3),17+rng()*3.5,v+5,0,.69+rng()*.4)
 if(j%2==0){add('lamp',8.32,v+6.32,-H);add('bench',13,v+4,-H)}
 else add('planter',13,v+6,H)
 for(let k=0;k<2;k++){
 let l=v+k*7.51,xx=23+6*rng()
 add('parasol',xx,l,0,.87+rng()*.4);add('chair',xx+1.877,l+1.27,H+.146);add('chair',xx+1.752,l-1.171,H-.1)}
 }
 add('signal',8.32,z-7.844,-H)
 add('rescue',34,z+13,H);add('boat',59+rng()*54,z,rng()*3)
 add('sign',13.71,z+23,.03)
 }
 add('pier',61,-97,H);add('pier',61,188,H)
 batch()
}
const wetHide=[]
export const omit=o=>{wetHide.push(o);return o}
let frame=0,lighting=0
export function render(time,weather,dt){
 let d=1-Math.exp(-dt*1.35)
 for(let [i,key]of ['night','day','rain'].entries())U[key].value+=((weather==i+1?1:0)-U[key].value)*d
 const night=U.night.value,day=U.day.value,rain=U.rain.value
 U.clock.value=time;U.sunDir.value.set(.194,.138+day*.364+night*.135,-1).normalize()
 scene.fog.color.lerp(new T.Color(fogs[weather]),d);U.fogTint.value.copy(scene.fog.color)
 hemi.intensity=1.87-night*1.28+day*.48;sun.intensity=2.49-night*2.03-rain*1.77
 for(let m of dusk)m.color.setRGB(1-night*.738-rain*.337,.857-night*.598+day*.14,.906-night*.38)
 sky.position.copy(camera.position)
 camera.updateMatrixWorld();cull()
 if(quality>.66||frame++%3==0||camera.position.distanceToSquared(mirror.position)>4){
 ground.visible=false;for(let obj of wetHide)obj.visible=false
 mirror.position.copy(camera.position);mirror.matrixAutoUpdate=false;mirror.matrixWorldAutoUpdate=false
 mirror.projectionMatrix.copy(camera.projectionMatrix);mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
 mirror.matrixWorld.multiplyMatrices(flip,camera.matrixWorld);mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert()
 renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(null)
 ground.visible=true;for(let obj of wetHide)obj.visible=true
 }
 renderer.render(scene,camera)
}
