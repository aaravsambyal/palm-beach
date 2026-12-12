import * as T from 'three'
import {load,build,scene,camera,renderer,assets,texture,PI,H,cos,sin,V,clamp,render,resize,halo,blob,plane,types,people,rng,solids,blocks,omit} from './scenery.js'
const $=id=>document.getElementById(id),view=$('view'),keys={},held=k=>!!keys[k]
const colors=[0x16afbb,0xd65b42,0xa745a5,0x384871,0xf2c297,0x7e9ac0,0xf3dcd3,0xfca035,0x4e87ac]
const cars=[],walkers=[]
const glow=halo('#ff214a'),tail=new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false})
const paintMap=texture(512,256,(c,w,h)=>{let gr=c.createLinearGradient(0,0,0,h);for(let [i,col] of ['#a08bfd','#ffd1ab','#fff7e4','#ff709c','#382751','#a284a1','#352749'].entries())gr.addColorStop([0,.26,.415,.455,.5,.625,1][i],col);c.fillStyle=gr;c.fillRect(0,0,w,h);for(let i=0;i<70;i++){c.fillStyle=rng()>.5?'#31284488':'#ffdebd88';c.fillRect(rng()*w,80+rng()*40,rng()*17,48)}})
paintMap.mapping=T.EquirectangularReflectionMapping
const plate=texture(320,152,(c,w,h)=>{c.fillStyle='#fff1c9';c.fillRect(0,0,w,h);c.fillStyle='#c61a57';c.textAlign='center';c.font='bold italic 24px sans-serif';c.fillText('FLORIDA',160,32);c.font='bold 76px monospace';c.fillStyle='#261635';c.fillText('P4LM 86',160,116,292)})
function vehicle(type,x,z,yaw,color){
 let hero=type=='astra',g=assets[type].scene.children[0].clone(true),wheels=[],lamps=[]
 g.traverse(o=>{
 if(!o.isMesh)return
 let m=o.material,k=m.name
 if(k=='color')o.material=new T.MeshLambertMaterial({vertexColors:true,side:2})
 if(k=='body'||k=='paint'||k=='chrome'||k=='cream'||k=='glass')o.material=new T.MeshPhongMaterial({color:k=='body'?color:m.color,side:2,envMap:paintMap,combine:T.MixOperation,reflectivity:k=='glass'?.43:k=='chrome'?.79:hero?.18:.125,shininess:74,specular:0xffccdd})
 if(k=='tire'||k=='black')o.material=new T.MeshLambertMaterial({color:m.color,side:2})
 if(['red','lit','blue'].includes(k)){o.material=new T.MeshBasicMaterial({color:m.color,side:2});if(k=='red')lamps.push(o)}
 })
 if(hero){
 wheels=g.children.filter(o=>o.name.startsWith('wheel'))
 let tag=plane(.475,.221,new T.MeshBasicMaterial({map:plate}));tag.position.set(0,.553,2.405);g.add(tag)
 for(let i of [-1,1]){
 let sp=new T.Sprite(tail);sp.scale.set(1.34,.52,1);sp.position.set(i*.651,.715,2.409);g.add(sp)
 }
 let neon=plane(4.31,6.48,new T.MeshBasicMaterial({map:halo('#ff118f'),transparent:true,blending:T.AdditiveBlending,opacity:.412,depthWrite:false}));neon.rotation.x=-H;neon.position.y=.068;g.add(neon)
 }
 let shadow=blob(4.65,8.12,1);g.add(shadow)
 let contact=blob(3.26,5.82,.92);contact.position.y=.031;g.add(contact)
 let lights=plane(5.285,12,new T.MeshBasicMaterial({map:halo('#ffedb8'),transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.34}));lights.rotation.x=-H;lights.position.set(0,.048,-5.11);g.add(lights)
 let pool=plane(2.97,3.74,new T.MeshBasicMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,opacity:.315,depthWrite:false}));pool.rotation.x=-H;pool.position.set(0,.058,2.575);g.add(pool)
 scene.add(g);g.position.set(x,0,z);g.rotation.y=yaw
 let car={g,type,p:g.position,yaw,vel:new V,speed:0,wheels,lamps,pool,ai:false}
 cars.push(car);return car
}
function person(type,x,z){
 let g=assets[type].scene.children[0].clone(true)
 g.traverse(o=>{if(o.isMesh)o.material=new T.MeshLambertMaterial({vertexColors:true,side:2})})
 let mix=new T.AnimationMixer(g),action=mix.clipAction(assets[type].animations[0]);action.play();mix.setTime(.25)
 let sh=blob(1.49,1.14,.931);g.add(sh)
 let cast=blob(.92,4.66,.56);cast.rotation.order='YXZ';cast.position.set(-.284,.032,1.17);scene.add(cast)
 if(type=='rider'){
 let tx=texture(256,256,(c,w,h)=>{let gr=c.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#fff896');gr.addColorStop(.7,'#ff8039');gr.addColorStop(1,'#ff396b');c.fillStyle=gr;c.beginPath();c.arc(128,128,118,0,PI*2);c.fill();for(let y=117;y<250;y+=17)c.clearRect(0,y,w,6)
 c.fillStyle='#301331';c.translate(118,84);c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(-4,55,-47,158);c.lineTo(-25,160);c.quadraticCurveTo(3,69,3,0);c.fill()
 for(let i=0;i<8;i++){c.rotate(.805);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(42,-42,88,6);c.quadraticCurveTo(49,-9,0,0);c.fill()}})
 let badge=plane(.303,.303,new T.MeshBasicMaterial({map:tx,transparent:true}));badge.position.set(0,1.185,-.176);badge.rotation.y=PI;g.add(badge)
 }
 g.position.set(x,0,z);scene.add(g)
 return {g,mix,action,p:g.position,sh,cast}
}
let hero,player
let driving=null,near=null,mode=0,paused=false,time=0,weather=0,wet=false,jump=0,heading=0,pitch=-.104,orbit=0,camYaw=0,camPitch=-.104,steer=0,slide=false,manual=0,heat=0,money=0,banner=0,step=0,trip=0,chase=null,busted=0
const foot=()=>driving||player,center=()=>foot().p,dist=(p,b)=>Math.hypot(p.x-b.x,p.z-b.z),lerp=(a,b,t)=>a+(b-a)*t,angle=(a,b)=>Math.atan2(sin(b-a),cos(b-a)),forward=a=>new V(-sin(a),0,-cos(a)),right=a=>new V(cos(a),0,-sin(a))
const skyNames=['Sunset','Night','Day','Rain'],ride=c=>c==hero?'coupe':c.type=='police'?'patrol car':c.type
const jobs=[
 ['Neon run','Enter the pink coupe'],
 ['Neon run','Drive to the marina',1.86,-179],
 ['Neon run','Lose the patrol'],
 ['Neon run','Reach the garage',-189,-168],
 ['Night shift','Pick up the fare',-286,-94],
 ['Night shift','Drop off at Mirage',-3,21],
 ['Beach break','Park by the beach',4.5,106],
 ['Beach break','Walk to the shore',42,108],
 ['Free roam','Explore Palm Bay']
]
const jobIds=[1,1,1,1,2,2,3,3,0]
function message(str,duration=2.7){$('notice').textContent=str;banner=duration}
function target(){
 if(!step)return hero.p
 if(step==2||step==8)return null
 let [,,x,z]=jobs[step];return new V(x,0,z)
}
function go(n){step=n
 let [title,task]=jobs[n]
 $('number').innerHTML=(jobIds[n]?'<span>JOB 0'+jobIds[n]+'</span>':'')+title
 $('task').textContent=task
}
const ring=new T.Mesh(new T.RingGeometry(4.7,5.24,60),new T.MeshBasicMaterial({color:0xffda44,transparent:true,opacity:.92,side:2}))
ring.rotation.x=-H;scene.add(ring)
const pillar=new T.Mesh(new T.CylinderGeometry(5,5,1.85,48,1,true),new T.MeshBasicMaterial({map:texture(8,128,(c,w,h)=>{let gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#ffe34200');gr.addColorStop(1,'#ffe34288');c.fillStyle=gr;c.fillRect(0,0,w,h)}),transparent:true,side:2,depthWrite:false}))
scene.add(pillar)
function reward(n){money+=n;message('Delivered  +$'+n.toLocaleString('en-US'))}
function objectives(dt){
 let goal=target(),p=center()
 if(step==2){
 heat-=dt*(dist(p,chase.p)>14?1:.65)
 if(dist(p,chase.p)<5&&(!driving||Math.abs(driving.speed)<2))busted+=dt;else busted=0
 if(busted>4){
 message('Caught • Try the run again');reset();return}
 $('task').textContent=busted>1?'Get moving!  '+Math.ceil(4-busted)+'s':'Lose the patrol  •  '+Math.ceil(Math.max(0,heat))+'s'
 if(heat<=0){message('Patrol lost');heat=0;go(3);chase.g.visible=false}
 }else if(step==0&&driving===hero){go(1);message('Follow the gold marker')}
 else if(step>0&&goal&&dist(p,goal)<(step==7?5:6.1)){
 if(step==7){if(!driving){money+=500;go(8);message('Beach break  +$500  •  Free roam',4)}}
 else if(driving){
 if(step==1){
 heat=17;chase.p.copy(p).addScaledVector(forward(driving.yaw),-17);chase.yaw=driving.yaw;chase.g.visible=true;message('Patrol alerted  •  Keep moving')
 }else if(step==3){reward(1250);sky(1)}
 else if(step==4)message('Passenger aboard')
 else if(step==5){reward(1800);sky(2)}
 else if(step==6)message('Exit and head for the water')
 go(step+1)
 }}
 goal=target();ring.visible=pillar.visible=!!(step&&goal)
 if(ring.visible){ring.position.set(goal.x,.081,goal.z);pillar.position.set(goal.x,.928,goal.z)}
 if(step>0&&step<7&&step!=2)$('task').textContent=driving?jobs[step][1]:'Enter a vehicle'
 if(step==7)$('task').textContent=driving?'Get out of the car':jobs[step][1]
}
function sky(n){weather=n;$('time').lastElementChild.textContent=skyNames[n]}
function populate(){
 const carTypes=[0xffbd19,0x23304b]
 function traffic(idx,x,z,a=0,speed=8){
 let car=vehicle(types[idx],x,z,a,carTypes[idx]??colors[Math.floor(rng()*colors.length)])
 car.ai=speed>0;car.cruise=speed;car.speed=speed;car.last=null;return car
 }
 traffic(0,-2.03,14,PI,7.3);traffic(2,-5.57,27.16,PI,0);traffic(5,1.88,3,0,8.5);traffic(3,-5.35,-45,PI,0)
 for(let j=0;j<87;j++){
 let x=(j%5)*-96,z=-340+rng()*680,dir=rng()>.5?1:-1
 if(x==0&&Math.abs(z)<222&&(j%5==2||Math.abs(z)<58))continue
 traffic(Math.floor(rng()*6),x+dir*(j%5==2?5.36:1.84),z,dir==1?0:PI,j%5==2?0:6.32+rng()*6.26)
 }
 for(let j=0;j<57;j++){
 let x=-21-rng()*341,z=(j%9-4)*96,dir=rng()>.5?1:-1
 traffic(Math.floor(rng()*6),x,z+dir*1.85,dir==1?-H:H,7+rng()*4.33)
 }
 chase=traffic(1,0,0,0,0);chase.g.visible=false
 function walk(type,x,z,dir,horiz=false){
 let a=person(people[type],x,z);a.dir=dir;a.horiz=horiz;a.speed=.78+rng()*.81;a.base=horiz?z:x;a.pause=0;a.wait=2+12*rng();a.mix.setTime(rng());walkers.push(a)
 }
 walk(1,10.62,27.34,1);walk(3,10.86,17.5,-1);walk(0,-10.46,24.46,1);walk(2,-10.72,33.7,-1);walk(0,11.51,7.5,1)
 for(let j=0;j<158;j++){
 let xx=-96*(j%5)+(j%2?1:-1)*(9.94+rng()*1.77),zz=-380+rng()*760
 if(Math.abs(xx)<20&&Math.abs(zz)<56)continue
 if(j%4==2)walk(j%3,-19-rng()*350,(j%7-3)*96+10.6,j%3?1:-1,true)
 else walk(Math.floor(rng()*4),xx,zz,j%3?1:-1)
 }
 for(let j=0;j<29;j++)walk(j%4,10.14+rng()*1.42,-356+24.36*j,j%2?1:-1)
}
function traffic(dt){
 for(let a of walkers){
 let dx=a.horiz?'x':'z',dz=a.horiz?'z':'x'
 a.g.visible=dist(a.p,camera.position)<73
 a.cast.visible=a.g.visible;a.cast.position.set(a.p.x-.28,.033,a.p.z+1.162)
 if(a.pause>0){a.pause-=dt;continue}
 if((a.wait-=dt)<0){a.wait=rng()*18+4;a.pause=.4+2.2*rng();if(rng()>.45)a.dir*=-1}
 if(a.p[dx]>(a.horiz?-13:380))a.dir=-1
 if(a.p[dx]<-380)a.dir=1
 a.p[dx]+=a.dir*a.speed*dt
 a.p[dz]=a.base+.46*sin(a.p[dx]*.32)
 if(a.g.visible){
 a.g.rotation.y=a.horiz?H*a.dir:a.dir==1?0:PI
 a.mix.update(a.speed*dt*.863)
 }
 }
 for(let a of cars){
 if(a===driving||a===chase)continue
 a.g.visible=dist(a.p,camera.position)<137
 if(!a.ai)continue
 let p=a.p,v=forward(a.yaw),hor=Math.abs(v.x)>.5,ax=hor?'x':'z',other=hor?'z':'x'
 let cruise=a.cruise
 if(dist(p,center())<80)for(let b of cars){
 if(a==b||b===chase||dist(p,b.p)>10)continue
 let dx=(b.p[ax]-p[ax])*v[ax],off=Math.abs(b.p[other]-p[other])
 if(off<1.86&&dx>0&&dx<9)cruise=Math.min(cruise,Math.max(0,(dx-4.72)*2.1))
 }
 a.speed=lerp(a.speed,cruise,1-Math.exp(-4*dt));p.addScaledVector(v,a.speed*dt)
 let junction=Math.round(p[ax]/96)*96,delta=(junction-p[ax])*v[ax]
 if(delta>1.83&&delta<5.85&&a.last!==junction){
   let turn=rng(),exit=hor?((junction>=0&&v.x>0)||(junction<=-384&&v.x<0)):Math.abs(junction)>=384
   let change=exit||turn<.48
   if(change){
    let sign=rng()<.5?1:-1
    if(hor&&Math.abs(p.z)>380)sign=-Math.sign(p.z)
    if(!hor&&p.x>-6)sign=-1
    if(!hor&&p.x<-380)sign=1
    a.turn={coord:junction+1.84*sign*(hor?-1:1),yaw:hor?(sign>0?PI:0):(sign>0?-H:H)}
   }
   a.last=junction
 }
 if(a.turn&&(p[ax]-a.turn.coord)*v[ax]>=0){
  p[ax]=a.turn.coord;a.yaw=a.turn.yaw;a.turn=null;a.last=Math.round(p[other]/96)*96
 }
 if(p.x>4||p.x<-388||Math.abs(p.z)>388){
   a.yaw+=PI;p[ax]-=v[ax]*6;p[other]=Math.round(p[other]/96)*192-p[other];a.turn=null;a.last=null
 }
 a.g.rotation.y+=angle(a.g.rotation.y,a.yaw)*(1-Math.exp(-7*dt))

 }
 if(heat>0){
 let p=chase.p,to=center().clone().sub(p),d=to.length()
 if(d>84){p.copy(center()).addScaledVector(forward(driving?.yaw??heading),-36)}
 chase.yaw+=clamp(angle(chase.yaw,Math.atan2(-to.x,-to.z)),-3*dt,3*dt)
 p.addScaledVector(forward(chase.yaw),dt*Math.min(25,Math.max(d-3,0)*1.93));chase.g.rotation.y=chase.yaw
 collide(p,1.2)
 let flashes=Math.floor(time*6)%2
 chase.pool.material.color.set(flashes?0xff3333:0x2277ff)
 chase.pool.material.map=flashes?glow:blueGlow;chase.pool.scale.set(2,2,2);chase.pool.material.opacity=1
 }
}
const blueGlow=halo('#225aff')
function collide(p,r){
 let hit=false
 for(let [x,z,w,d]of blocks){
 let ix=w+r-Math.abs(p.x-x),iz=d+r-Math.abs(p.z-z)
 if(ix<=0||iz<=0)continue
 if(ix<iz)p.x=x+(p.x<x?-1:1)*(w+r)
 else p.z=z+(p.z<z?-1:1)*(d+r)
 hit=true
 }
 for(let [x,z,sz]of solids){
 if(Math.abs(x-p.x)>3.6||Math.abs(z-p.z)>3.6)continue
 let d=Math.hypot(p.x-x,p.z-z)
 if(d<r+sz){let a=Math.atan2(p.x-x,p.z-z);p.x=x+sin(a)*(r+sz);p.z=z+cos(a)*(r+sz);hit=true}
 }
 return hit
}
function findCar(){
 let best=4.72;near=null
 for(let c of cars){let d=dist(c.p,player.p)
 if(c!=chase&&d<best&&Math.abs(c.speed)<4){near=c;best=d}}
}
function interact(){
 if(mode==2||paused)return
 if(driving){
 if(Math.abs(driving.speed)>4){message('Slow down to exit');return}
 player.p.copy(driving.p).addScaledVector(right(driving.yaw),1.88)
 if(collide(player.p,.32))player.p.copy(driving.p).addScaledVector(right(driving.yaw),-1.88)
 player.g.rotation.y=driving.yaw+PI;heading=driving.yaw
 player.g.visible=true;driving.speed=0;driving.vel.setScalar(0);driving=null;jump=0;mode=0;orbit=0;pitch=-.104
 }else{
 findCar()
 if(!near)return
 tracks.fill(null);driving=near;driving.ai=false;driving.vel.setScalar(0);player.g.visible=false;steer=orbit=0;pitch=-.128;mode=0
 }
 hints();updateCamera(.25,true)
}
function reset(){
 driving=null;player.g.visible=true;player.p.set(7.38,0,35);player.g.rotation.y=PI
 hero.g.visible=true;hero.p.set(5.28,0,32.45);hero.g.rotation.set(0,0,0);hero.yaw=0;hero.speed=0;hero.vel.setScalar(0)
 if(chase)chase.g.visible=false
 heat=busted=jump=heading=orbit=mode=steer=trip=0;camPitch=pitch=-.104;camYaw=0;go(0);hints();sky(0);updateCamera(1,true)
}
let stickX=0,stickY=0
const axis=()=>[clamp(+held('KeyD')-held('KeyA')+stickX,-1,1),clamp(+held('KeyW')-held('KeyS')+stickY,-1,1)]
function onFoot(dt){
 let [x,z]=axis(),p=player.p,run=held('ShiftLeft'),speed=wet?2.67:run?6.52:3.49
 let move=right(heading).multiplyScalar(x).addScaledVector(forward(heading),z).clampLength(0,1)
 if(move.length()>.021){
 p.addScaledVector(move,dt*speed);player.g.rotation.y+=angle(player.g.rotation.y,Math.atan2(move.x,move.z))*(1-Math.exp(-dt*18))
 player.action.weight=1;player.mix.update(dt*(run?2.03:1.33)*move.length())
 }else{player.action.weight=Math.max(0,player.action.weight-dt*6);player.mix.update(0)}
 collide(p,.29)
 for(let c of cars)if(c.g.visible&&dist(c.p,p)<2.8){
 let r=right(c.yaw),f=forward(c.yaw),v=p.clone().sub(c.p),u=v.dot(r),l=v.dot(f)
 if(Math.abs(u)<1.31&&Math.abs(l)<2.54)p.addScaledVector(r,(u<0?-1.32:1.32)-u)
 }
 p.x=clamp(p.x,-456,94);p.z=clamp(p.z,-456,456);wet=p.x>44||p.x<-427||Math.abs(p.z)>428
 jump-=dt*17;p.y+=jump*dt
 let floor=wet?-1.09+sin(time*2.5)*.093:0
 if(p.y<=floor){p.y=floor;jump=0}
 player.sh.visible=!wet;player.sh.position.y=-p.y+.022
 findCar()
}
const smoke=halo('#e6dbe5'),dust=[],marks=[],tracks=[null,null]
let dustIdx=0,trackIdx=0,lastMark=0
function tireFX(dt){
 if(!slide){tracks.fill(null);return}
 if(time-lastMark<.027)return
 lastMark=time
 let r=right(driving.yaw),f=forward(driving.yaw)
 for(let j=0;j<2;j++){
 let p=driving.p.clone().addScaledVector(r,j?1:-1).addScaledVector(f,-1.4);p.y=.041
 let prev=tracks[j]
 if(prev){
 let m=marks[trackIdx]
 if(!m){m=plane(.221,1,new T.MeshBasicMaterial({color:0x180e21,transparent:true,opacity:.62,depthWrite:false}));marks.push(m);scene.add(m)}
 trackIdx=(trackIdx+1)%300
 m.position.lerpVectors(p,prev,.5);m.rotation.order='YXZ';m.rotation.set(-H,Math.atan2(p.x-prev.x,p.z-prev.z),0);m.scale.y=dist(p,prev)+.062
 }
 tracks[j]=p
 let s=dust[dustIdx]
 if(!s){s=new T.Sprite(new T.SpriteMaterial({map:smoke,transparent:true,depthWrite:false}));dust.push(s);scene.add(s)}
 dustIdx=(dustIdx+1)%48;s.life=1;s.position.copy(p);s.position.y=.25
 }
}
function drive(dt){
 let [turn,gas]=axis(),a=driving,p=a.p,vel=a.vel,f=forward(a.yaw),speed=f.dot(vel),brake=held('Space')
 steer=lerp(steer,turn,1-Math.exp(-dt*8.5))
 let accel=gas*(gas*speed<0?23:gas>0?12.7:8.4)
 speed+=dt*(accel-speed*(.181+.0029*Math.abs(speed))-(brake?speed*.74:0))
 if(!gas)speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-dt*2.57)
 let side=vel.dot(right(a.yaw))
 let onSand=p.x>15||p.x<-398||Math.abs(p.z)>399
 speed=clamp(speed,-11,hero==a?47:36)
 if(onSand)speed*=Math.exp(-dt*.63)
 side*=Math.exp(-(brake?1.38:weather==3?5.19:7.55)*dt)
 vel.copy(f).multiplyScalar(speed).addScaledVector(right(a.yaw),side)
 a.yaw-=steer*dt*(brake?2.16:1.54)*clamp(speed/6,-1,1)/(1+Math.abs(speed)*.019)
 slide=(brake||Math.abs(side)>4.8)&&vel.length()>5.6
 p.addScaledVector(vel,dt)
 if(collide(p,1.245)){vel.multiplyScalar(-.24);speed*=-.24}
 for(let b of cars)if(a!=b&&b.g.visible&&dist(b.p,p)<4.8){
 let off=p.clone().sub(b.p),x=off.dot(right(b.yaw)),z=off.dot(forward(b.yaw))
 if(Math.abs(x)<2.045&&Math.abs(z)<4.16){
 if(2.045-Math.abs(x)<4.16-Math.abs(z))p.addScaledVector(right(b.yaw),(x<0?-2.046:2.046)-x)
 else p.addScaledVector(forward(b.yaw),(z<0?-4.161:4.161)-z)
 vel.multiplyScalar(-.22);speed*=-.22
 }}
 if(p.x>42||p.x<-426||Math.abs(p.z)>426){p.x=clamp(p.x,-426,42);p.z=clamp(p.z,-426,426);vel.multiplyScalar(-.32)}
 a.speed=speed;a.g.rotation.order='YXZ';a.g.rotation.set(0,a.yaw,-steer*.046*clamp(speed/15,-1,1));a.pool.material.opacity=brake||speed*gas<0?.97:.37
 for(let w of a.wheels){w.rotation.order='YXZ';w.rotation.x-=speed*dt/.358;if(w.name.endsWith('F'))w.rotation.y=-steer*.407}
 tireFX(dt)
}
function updateCamera(dt,snap=false){
 let [x,z]=axis(),k=snap?1:1-Math.exp(-dt*7.24)
 if(mode==2){
 let s=dt*(held('ShiftLeft')?47:17)
 let v=camera.getWorldDirection(new V)
 camera.position.addScaledVector(v,s*z).addScaledVector(right(camYaw),s*x)
 camera.position.y+=s*(+held('Space')-held('ControlLeft'))
 camera.position.y=clamp(camera.position.y,.31,135)
 camera.position.x=clamp(camera.position.x,-504,158);camera.position.z=clamp(camera.position.z,-499,499)
 }else{
 let p=center(),car=!!driving,far=mode==1
 if(car&&manual<time&&Math.abs(driving.speed)>1.6){orbit=lerp(orbit,0,k);pitch=lerp(pitch,far?-.237:-.128,k)}
 let y=car?driving.yaw+orbit:heading
 camYaw+=angle(camYaw,y)*(car?k:1)
 camPitch=lerp(camPitch,pitch,k)
 let gap=(car?(far?8.95:6.17):(far?6.43:4.24))*clamp(1.28/camera.aspect,1,1.59)
 let base=car?1.19:Math.max(.717,p.y*.63+1.19)
 let toward=forward(camYaw).multiplyScalar(-cos(camPitch)*gap)
 toward.y=-sin(camPitch)*gap
 let o=new V(p.x,base,p.z);if(!car&&camera.aspect<.85)o.addScaledVector(right(camYaw),-.496)
 for(let i=1;i<=18;i++){
 let pos=o.clone().addScaledVector(toward,i/18)
 if(blocks.some(([x,z,w,d])=>Math.abs(x-pos.x)<w+.24&&Math.abs(z-pos.z)<d+.24)){toward.multiplyScalar(Math.max(.13,(i-1)/18));break}
 }
 camera.position.copy(o).add(toward);camera.position.y=Math.max(.39,camera.position.y)
 }
 camera.rotation.set(camPitch,camYaw,0,'YXZ');camera.updateMatrixWorld()
}
function cycleCamera(n=(mode+1)%3){
 mode=n
 if(n==2){camera.position.y+=3;camPitch=-.31;message('Free camera  •  Drag to look')}
 else{orbit=0;pitch=mode?-.23:driving?-.128:-.104;message(mode?'Wide camera':'Follow camera');updateCamera(0,true)}
 hints()
}
function hints(){
 let bind=mode==2?[['WASD','Fly'],['Space','Rise'],['Ctrl','Lower'],['C','Return']]:driving?[['WASD','Drive'],['Space','Drift'],['E','Exit'],['C','Camera']]:[['WASD','Move'],['Shift','Sprint'],['Space','Jump'],['Drag','Look']]
 $('help').innerHTML=bind.map(([k,s])=>'<span><div>'+(k=='WASD'?[...k]:[k]).map(t=>'<kbd>'+t+'</kbd>').join('')+'</div>'+s+'</span>').join('')
 let [a,b,c,d]=$('pedals').children
 a.textContent=mode==2?'Up':driving?'Drift':'Jump';b.textContent=mode==2?'Down':'Run';b.dataset.key=mode==2?'ControlLeft':'ShiftLeft';b.hidden=!!driving&&mode!=2
 c.hidden=d.hidden=!driving||mode==2
 $('free').textContent=mode==2?'Return to player':'Switch to free camera'
}
let muted=false,music=false,ac,engine,gain,master,song,beat=0
function sound(){
 if(ac||!(window.AudioContext||window.webkitAudioContext))return
 ac=new (window.AudioContext||window.webkitAudioContext)()
 master=ac.createGain();master.gain.value=muted?0:.32;master.connect(ac.destination)
 engine=ac.createOscillator();gain=ac.createGain();gain.gain.value=0;engine.type='triangle';engine.connect(gain);gain.connect(master);engine.start()
 song=setInterval(()=>{
 if(!music||paused||muted)return
 let index=Math.floor(beat/16)%4,n=[45,41,48,43][index],offsets=[0,7,12,15,19,12,7,10],lead=n+12+offsets[beat%8]+(index==0?0:1)
 function note(n,volume,duration,type='sine'){
 let osc=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime
 osc.type=type;osc.frequency.value=440*Math.pow(2,(n-69)/12)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 osc.connect(g);g.connect(master);osc.start();osc.stop(t+duration)
 }
 if(beat%2==0)note(n-12,.46,.29,'triangle')
 if(beat%4==0)note(35,.52,.16)
 if(beat%16==0)for(let i of [0,index==0?3:4,7])note(n+i,.131,2.63,'triangle')
 note(lead,.115,.52);beat++
 },144)
}
function toggleSound(){sound();muted=!muted;$('audio').classList.toggle('muted',muted);if(master)master.gain.value=muted?0:.32;message(muted?'Sound off':'Sound on')}
function setPause(v){
 paused=v;$('menu').hidden=!v;clearKeys()
 if(gain)gain.gain.value=0
}
function clearKeys(){for(let k of Object.keys(keys))keys[k]=false;stickX=stickY=0;$('stick').firstElementChild.style.transform='none'}
function keyDown(k){
 sound()
 if(k=='Escape'||k=='KeyP'){setPause(!paused);return}
 if(paused)return
 if(k=='KeyE')interact()
 if(k=='KeyR')reset()
 if(k=='KeyC')cycleCamera()
 if(k=='KeyM')toggleSound()
 if(k=='KeyT'){sky((weather+1)%4);message(skyNames[weather])}
 if(k=='Space'&&!driving&&mode!=2&&jump==0&&!wet)jump=6.36
 keys[k]=true
}
const alias=k=>({ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD',ShiftRight:'ShiftLeft',ControlRight:'ControlLeft'}[k]||k)
window.addEventListener('keydown',e=>{if(e.ctrlKey&&e.code!='ControlLeft'||e.metaKey)return;if(e.code=='Space'||e.code.startsWith('Arrow'))e.preventDefault();if(!e.repeat)keyDown(alias(e.code))})
addEventListener('keyup',e=>keys[alias(e.code)]=false)
addEventListener('blur',clearKeys)
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPause(true)})
let pointer=null,sx,sy
view.onpointerdown=e=>{sound();pointer=e.pointerId;view.setPointerCapture(pointer);sx=e.clientX;sy=e.clientY}
view.onpointermove=e=>{
 if(pointer!=e.pointerId||paused)return
 let dx=(e.clientX-sx)*.005,dy=(e.clientY-sy)*.004;sx=e.clientX;sy=e.clientY
 if(mode==2){camYaw-=dx;camPitch=clamp(camPitch-dy,-1.48,1.37)}
 else{if(driving){orbit=angle(0,orbit-dx);manual=time+1.27}else heading-=dx;pitch=clamp(pitch-dy,-1.12,.148)}
}
view.onlostpointercapture=()=>pointer=null
let stick=$('stick')
function joystick(e){let box=stick.getBoundingClientRect(),x=e.clientX-box.x-53,y=e.clientY-box.y-53,l=Math.max(35,Math.hypot(x,y));stickX=x/l;stickY=-y/l;stick.firstElementChild.style.transform='translate('+stickX*34+'px,'+-stickY*34+'px)'}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joystick(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))joystick(e)}
stick.onlostpointercapture=()=>{stickX=stickY=0;stick.firstElementChild.style.transform='none'}
for(let b of $('pedals').children){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keyDown(b.dataset.key)};b.onlostpointercapture=()=>keys[b.dataset.key]=false}
$('audio').onclick=toggleSound;$('pause').onclick=()=>setPause(true);$('resume').onclick=()=>setPause(false)
$('reset').onclick=()=>{reset();setPause(false)}
$('cam').onclick=()=>cycleCamera();$('free').onclick=()=>{cycleCamera(mode==2?0:2);setPause(false)}
$('time').onclick=()=>sky((weather+1)%4)
$('music').onclick=()=>{sound();music=!music;$('music').lastElementChild.textContent=music?'On':'Off'}
$('action').onclick=()=>{sound();interact()}
$('bindings').innerHTML=[['Move or drive','WASD / Arrows'],['Enter or exit','E'],['Jump or drift','Space'],['Sprint on foot','Shift'],['Look around','Drag'],['Change camera','C'],['Change sky','T'],['Sound','M'],['Reset run','R']].map(pair=>'<div>'+pair[0]+'<span>'+pair[1]+'</span></div>').join('')
const map=$('map').getContext('2d')
function radar(goal){
 let p=mode==2?camera.position:center(),scale=driving?1.47:2.26
 map.save();map.fillStyle='#277c94';map.fillRect(0,0,420,420);map.translate(210,210);map.rotate(camYaw);map.scale(scale,scale);map.translate(-p.x,-p.z)
 function rect(x,z,w,h,c){map.fillStyle=c;map.fillRect(x,z,w,h)}
 rect(-431,-431,476,862,'#56b9bd');rect(-426,-426,468,852,'#e7bd87');rect(-400,-400,416,800,'#20243d')
 for(let x=-384;x<=0;x+=96)rect(x-7.6,-391,15.2,782,'#858ca2')
 for(let z=-384;z<=384;z+=96)rect(-391,z-7.6,393,15.2,'#858ca2')
 rect(9,-394,4,788,'#b9897e')
 for(let [x,z,w,h]of blocks){if(Math.abs(x-p.x)<180&&Math.abs(z-p.z)<180)rect(x-w,z-h,2*w,2*h,'#3e4761')}
 for(let a of cars)if(a!=driving&&a.g.visible&&a.ai)rect(a.p.x-1,a.p.z-1,2,2,'#f0f0fb')
 map.restore();map.save();map.translate(210,210);map.rotate(camYaw)
 function pin(v,col,size){
 let x=(v.x-p.x)*scale,z=(v.z-p.z)*scale,d=Math.max(1,Math.hypot(x,z)/176)
 map.save();map.translate(x/d,z/d);map.rotate(PI/4);map.fillStyle=col;map.strokeStyle='#1a1531';map.lineWidth=4;map.fillRect(-size,-size,size*2,size*2);map.strokeRect(-size,-size,size*2,size*2);map.restore()
 }
 if(goal&&dist(p,goal)>6)pin(goal,'#ffdb58',12)
 if(heat>0)pin(chase.p,'#ff405e',9)
 if(!driving&&step&&dist(hero.p,p)<145)pin(hero.p,'#f57cc5',7)
 map.fillStyle='#16182d';map.beginPath();map.arc(0,-181,26,0,PI*2);map.fill();map.fillStyle='white';map.textAlign='center';map.font='800 30px Barlow';map.fillText('N',0,-170)
 map.rotate(-(mode==2?camYaw:driving?.yaw??heading))
 map.beginPath();map.moveTo(0,-25);map.lineTo(-17,18);map.lineTo(0,11);map.lineTo(17,18);map.closePath();map.fillStyle='#fff9ef';map.lineWidth=5;map.strokeStyle='#141932';map.fill();map.stroke();map.restore()
}
let lastLabel=''
function hud(dt){
 let goal=target(),p=center(),free=mode==2
 radar(goal)
 $('street').textContent=free?'Free camera':p.x>43?'Palm Bay':p.x>14?'Sunset Beach':p.x>-12?'Ocean Drive':p.x>-121?'Coral Ave':p.x>-242?'Midtown':'West Keys'
 $('notice').hidden=(banner-=dt)<=0
 $('speed').hidden=!driving||free
 if(driving){
 let mph=Math.round(driving.vel.length()*2.237)
 $('speed').firstElementChild.textContent=String(mph).padStart(2,'0');$('speed').querySelector('i').style.width=clamp(4+mph,4,100)+'%'
 }
 $('money').textContent=money.toLocaleString('en-US')
 ;[...$('heat').children].forEach((el,j)=>el.classList.toggle('on',heat>j*5.67))
 let action=$('action'),label=driving?'Exit '+ride(driving):near?'Enter '+ride(near):''
 action.hidden=!label||free||!!(driving&&(Math.abs(driving.speed)>3.5||!matchMedia('(pointer:coarse)').matches&&step!=7))
 if(label&&label!=lastLabel){action.innerHTML='<kbd>E</kbd> '+label;lastLabel=label}
 let m=$('marker')
 m.hidden=!goal||free
 if(goal&&!free){
 let d=dist(goal,p),pr=goal.clone();pr.y=(step?3.62:1.73)+sin(time*2.47)*.069
 pr.project(camera)
 if(pr.z>1||Math.abs(pr.x)>1){if(d<7){m.hidden=true;return}pr.x=angle(camYaw,Math.atan2(p.x-goal.x,p.z-goal.z))>0?-.89:.89;pr.y=.018}
 m.style.left=clamp((pr.x+1)*50,6,94)+'%';m.style.top=clamp((1-pr.y)*50,24,78)+'%'
 m.querySelector('use').setAttribute('href',step?'#pin':'#car');m.querySelector('b').textContent=d>7?Math.round(d)+' m':''
 }
}
const rainGeo=new T.BufferGeometry(),drops=new Float32Array(1400*6)
for(let i=0;i<drops.length;i+=6){drops[i]=drops[i+3]=rng()*44-22;drops[i+1]=rng()*20-5;drops[i+4]=drops[i+1]+.412;drops[i+2]=drops[i+5]=rng()*44-22}
rainGeo.setAttribute('position',new T.BufferAttribute(drops,3))
const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xbae6ff,transparent:true,opacity:.43,depthWrite:false}));scene.add(rain)
let last=0,slow=0,quality=1
function tick(now){
 requestAnimationFrame(tick)
 let delta=last?(now-last)/1000:.016;last=now
 if(paused)return
 let dt=Math.min(.115,delta)
 if(delta>.045&&quality>.58)slow++
 if(slow>10){quality=quality==1?.76:.56;resize(quality);slow=0}
 time+=dt
 let steps=Math.ceil(dt/.0167)
 for(let i=0;i<steps;i++){
 let sub=dt/steps
 if(mode!=2){driving?drive(sub):onFoot(sub)}
 traffic(sub)
 }
 player.cast.visible=player.g.visible&&!wet
 player.cast.position.set(player.p.x-.28,.033,player.p.z+1.162)
 if(driving)tireFX(dt)
 for(let s of dust){s.life=Math.max(0,s.life-dt*1.26);s.material.opacity=s.life*.57;s.visible=s.life>0;s.position.y+=dt*.67;s.scale.setScalar(.5+(1-s.life)*1.78)}
 if(gain){gain.gain.setTargetAtTime(driving?.176:0,ac.currentTime,.08);engine.frequency.setTargetAtTime(46+Math.abs(driving?.speed||0)*4.35,ac.currentTime,.088)}
 objectives(dt);updateCamera(dt)
 rain.visible=weather==3
 if(rain.visible){rain.position.copy(camera.position);for(let i=1;i<drops.length;i+=6){drops[i]-=dt*19;if(drops[i]<-5)drops[i]+=20;drops[i+3]=drops[i]+.46}rainGeo.attributes.position.needsUpdate=true}
 hud(dt);render(time,weather,dt)
}
function start(){
 build();hero=vehicle('astra',5.28,32.45,0);player=person('rider',7.38,35);populate()
 reset();traffic(0);player.cast.position.set(7.1,.033,36.16);findCar();hud(0);render(0,0,.016)
 $('load').hidden=true;requestAnimationFrame(tick)
}
load().then(start).catch(e=>{$('loading').textContent=e.message;console.error(e)})
