import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import fs from 'node:fs'
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
let seed=4891
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const PI=Math.PI,H=PI/2, cos=Math.cos,sin=Math.sin
const group=(name,x=0,y=0,z=0,p)=>{const a=new T.Group;a.name=name;a.position.set(x,y,z);p?.add(a);return a}
const colors={paint:0xff247d,cream:0xfff3eb,chrome:0xd7ceef,tire:0x171326,glass:0x272340,black:0x181324,red:0xff1039,lit:0xffe4a0,plate:0xfff5cc,blue:0x29efff,pink:0xff3698,body:0x7593ae}
let mats={}
function mat(c){return mats[c]??=Object.assign(new T.MeshStandardMaterial({color:colors[c]??(String(c).startsWith('@')?0xffffff:c),side:2}),{name:''+c})}
function mesh(g,geo,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){let o=new T.Mesh(geo,mat(c));g.add(o);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o}
const box=(g,c,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0)=>mesh(g,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)
const cyl=(g,c,x,y,z,rt,rb,h,n=12,rx=0,rz=0)=>mesh(g,new T.CylinderGeometry(rt,rb,h,n),c,x,y,z,rx,0,rz)
function ball(g,c,x,y,z,w,h,d,n=8){return mesh(g,new T.SphereGeometry(1,n,Math.max(n/2,5)),c,x,y,z).scale.set(w,h,d)}
function rod(g,c,a,b,r,r2=r,n=8){let p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p),m=p.lerp(q,.5),o=cyl(g,c,m.x,m.y,m.z,r2,r,v.length(),n);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
function faces(g,c,pos){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos.flat(),3));geo.setAttribute('uv',new T.Float32BufferAttribute(Array(pos.length*2).fill(0),2));geo.computeVertexNormals();mesh(g,geo,c)}
function loft(g,c,s){let rings=s.map(([z,b,t,w,u=w,r=.04])=>[[-w+r,b,z],[w-r,b,z],[w,b+r,z],[u,t-r,z],[u-r*1.8,t,z],[-u+r*1.8,t,z],[-u,t-r,z],[-w,b+r,z]]),ps=[]
 for(let j=1;j<s.length;j++)for(let i=0;i<8;i++){let a=rings[j-1],b=rings[j],k=(i+1)%8;ps.push(a[i],a[k],b[k],a[i],b[k],b[i])}
 for(let i=2;i<8;i++){let a=rings[0],b=rings.at(-1);ps.push(a[0],a[i],a[i-1],b[0],b[i-1],b[i])}faces(g,c,ps)}
// Bake fixed pieces into shared buffers. Keep moving joints and surface slots separate.
function pack(g,mode='all'){
 let bins={};for(let o of [...g.children]){
 if(!o.isMesh){pack(o,mode);continue}
 let k=o.material.name,keep=mode=='car'||mode=='traffic'&&['body','glass','red','lit','blue'].includes(k)||k.startsWith('@')
 let key=keep?k:'color',a=o.geometry.index?o.geometry.toNonIndexed():o.geometry;o.updateMatrix();a.applyMatrix4(o.matrix)
 if(!keep){let col=o.material.color,arr=[],n=a.attributes.normal
 for(let i=0;i<n.count;i++){let light=mode=='city'?(k in colors?1:0.88+.15*n.getZ(i)+.08*n.getY(i)-.09*n.getX(i)):.84+.13*n.getY(i)+.13*n.getZ(i)-.12*n.getX(i)
 arr.push(col.r*light,col.g*light,col.b*light)}a.setAttribute('color',new T.Float32BufferAttribute(arr,3))}
 ;(bins[key]??=[]).push(a);g.remove(o)}
 for(let k in bins){let m=mesh(g,mergeGeometries(bins[k]),k=='color'?0xffffff:k);if(k=='color'){m.material.vertexColors=true;m.material.name='color'}m.name=g.name+'_'+k.replace('@','tex')}
}
async function save(g,path,mode,animations=[]){pack(g,mode);const data=await new GLTFExporter().parseAsync(g,{binary:true,animations});fs.writeFileSync('public/assets/'+path+'.glb',Buffer.from(data))}
function hero(){
 let g=group('Astra'),b=(...a)=>box(g,...a)
 loft(g,'paint',[[-2.36,.27,.54,.97,.98],[-2.23,.2,.62,1.04,1.02],[-1.59,.19,.78,1.09,1.04],[-.92,.18,.8,1.06,1.01],[.48,.17,.82,1,1],[1.27,.18,.92,1.135,1.11],[1.98,.22,.92,1.11,1.1],[2.26,.28,.89,1.06,1.05]])
 loft(g,'glass',[[-1.13,.72,.78,.97,.96],[-.21,.76,1.283,.995,.771],[.52,.8,1.29,.999,.78],[1.6,.88,.925,.94,.91]])
 b('paint',0,1.286,.17,1.57,.068,.84,.034)
 b('black',0,.175,.02,2.06,.075,4.46,.035)
 b('black',0,.235,2.18,2.16,.11,.32,.05)
 b('black',0,.21,-2.255,2.16,.065,.34,.025)
 for(let i of [-1,1]){
 b('cream',i*.207,1.322,.17,.245,.008,.79)
 b('cream',i*.207,.803,-.98,.245,.014,.27,0,-.035)
 b('cream',i*.207,.693,-1.744,.245,.012,1.32,0,-.157)
 b('cream',i*.207,.931,1.91,.245,.012,.64,0,.035)
 rod(g,'paint',[i*.963,.77,-1.13],[i*.755,1.287,-.185],.044,.039)
 rod(g,'paint',[i*.74,1.29,.5],[i*.936,.889,1.77],.078,.11)
 b('paint',i*.86,1.034,.54,.073,.55,.12,.025,0,0,i*.38)
 b('paint',i*1.04,.944,-.67,.26,.046,.079,.016,0,i*.3)
 b('paint',i*1.177,.982,-.64,.25,.129,.196,.055,0,i*.2)
 b('glass',i*1.181,.99,-.54,.188,.083,.02,.009,0,i*.2)
 b('black',i*1.044,.502,.19,.08,.387,1.48,0,0,i*.075)
 for(let j=0;j<6;j++)b('paint',i*1.09,.334+j*.065,.235,.045,.026,1.48,.01,0,i*.075)
 b('cream',i*1.082,.256,0,.039,.05,2.11,0,0,i*.026)
 b('paint',i*1.058,.2,0,.118,.09,2.44,.032)
 b('chrome',i*1.029,.758,.406,.044,.035,.214,.01)
 b('black',i*.786,.709,-1.715,.461,.032,.385,.012,-.15)
 b('paint',i*.786,.723,-1.715,.442,.028,.366,.01,-.15)
 b('black',i*.732,.437,-2.352,.55,.135,.053,.018)
 b('lit',i*.725,.447,-2.385,.475,.078,.025,.011)
 for(let z of [-1.48,1.474]){
 let wheel=group('wheel'+(i<0?'L':'R')+(z<0?'F':'B'),i*(z<0?1.01:1.054),.358,z,g)
 cyl(wheel,'tire',0,0,0,.357,.357,.257,48,0,H)
 for(let [c,x,r,h]of [['tire',.129,.343,.015],['chrome',.143,.272,.028],['black',.16,.244,.012],['chrome',.171,.092,.034],['black',.193,.053,.012]])cyl(wheel,c,i*x,0,0,r,r,h,40,0,H)
 for(let j=0;j<15;j++){let a=j*2*PI/15;box(wheel,'chrome',i*.17,.163*cos(a),.163*sin(a),.023,.168,.029,0,a)}
 for(let j=0;j<5;j++){let a=j*2*PI/5;cyl(wheel,'chrome',i*.2,.065*cos(a),.065*sin(a),.011,.011,.017,8,0,H)}
 for(let j=0;j<3;j++)mesh(wheel,new T.TorusGeometry(.352,.006,5,40),'black',i*(.025+j*.043),0,0,0,H)
 }
 }
 for(let j=0;j<11;j++){let z=.633+.09*j
 b('black',0,1.295-.0309*j,z,1.47+.014*j,.039,.116,.012,.125)
 b(0x705171,0,1.312-.0309*j,z+.049,1.44+.014*j,.007,.016)}
 b('black',0,.699,2.266,2.049,.307,.066,.029)
 b('paint',0,.468,2.277,2.15,.143,.165,.042)
 b('chrome',0,.533,2.351,2.081,.017,.014)
 b('black',0,.326,2.262,1.91,.138,.115,.029)
 b('black',0,.547,2.367,.547,.278,.046,.022)
 b('plate',0,.553,2.394,.477,.221,.015)
 b('chrome',0,.785,2.306,.192,.021,.012)
 b('red',0,.933,2.248,.574,.03,.024)
 for(let i of [-1,1]){
 b('paint',i*.786,1.0,2.016,.088,.214,.215,.02,.34)
 b('black',i*.66,.718,2.309,.676,.198,.022,.01)
 for(let j=0;j<3;j++)for(let k=0;k<2;k++){
 b('red',i*(.448+j*.215),.668+k*.089,2.328,.2,.072,.025,.011)
 b(0xff957c,i*(.448+j*.215),.683+k*.089,2.342,.184,.017,.008)}
 b('lit',i*.355,.705,2.332,.051,.138,.024)
 b('red',i*.917,.448,2.359,.191,.034,.016)
 for(let j=0;j<2;j++){let x=i*(.697+j*.163)
 cyl(g,'chrome',x,.288,2.334,.075,.075,.209,28,H)
 cyl(g,'black',x,.288,2.444,.06,.06,.015,28,H)}
 for(let j=0;j<3;j++)b('black',i*(.22+j*.142),.234,2.328,.023,.135,.239,0,-.176)
 b('cream',i*.207,.463,2.36,.236,.097,.009)
 b('cream',i*.207,.879,2.264,.242,.071,.015)
 }
 b('paint',0,1.12,2.003,2.224,.087,.281,.039,-.065)
 b('black',0,1.085,2.131,2.154,.023,.026)
 for(let i of [-1,1]){b('cream',i*.207,1.161,2.003,.245,.013,.256,0,-.065);b('cream',i*.207,1.136,2.144,.245,.062,.01)}
 return g
}
await save(hero(),'cars/astra','car')
for(let type of ['taxi','police','pickup','convertible','coupe','van']){
 let g=group(type),b=(...a)=>box(g,...a),v=type=='van',p=type=='pickup',s=type=='coupe',u=type=='convertible',k=type=='police',h=v||p?1.12:s||u?.71:.855,l=v?2.41:2.16,end=v?2.29:p?.33:s?1.52:1.32
 loft(g,'body',[[-l,.29,h-.11,.848,.859],[-l+.39,.219,h,.93,.909],[l-.19,.219,h,.934,.912],[l,.309,h-.044,.85,.84]])
 if(!u){
 let y=h+(v?.94:p?.643:s?.447:.541)
 loft(g,'glass',[[-1.314,h-.06,h,.877,.866],[-.69,h-.06,y,.899,.748],[end-(s?.798:v||p?.111:.51),h-.03,y,.899,.743],[end,h-.055,v||p?y-.05:h+.018,.861,.814]])
 b('body',0,y,.5*(end-(s?.798:v||p?.111:.51)-.69),1.54,.061,end-(s?.798:v||p?.111:.51)+.69)
 if(v)b('body',0,1.55,1.189,1.81,.926,2.322)
 for(let i of [-1,1]){b('body',i*.825,(y+h)/2,.063,.062,y-h+.042,.13,0,0,0,i*.235)
 rod(g,'body',[i*.875,h,-1.256],[i*.741,y,-.686],.045)}
 }else{
 b('glass',0,.947,-.921,1.72,.532,.045,0,.75)
 b('black',0,.722,.19,1.561,.025,1.59)
 for(let i of [-1,1]) b(0xd5aa9c,i*.368,.859,.559,.556,.516,.16)
 }
 if(p)b('black',0,h,.016+1.247,1.53,.036,1.551)
 if(type=='taxi')b('lit',0,1.525,.023,.52,.168,.257)
 if(k){b('cream',0,.692,-.14,1.87,.42,1.76);b('red',-.33,1.521,0,.646,.156,.264);b('blue',.33,1.521,0,.646,.156,.264)}
 for(let i of [-1,1]){
 for(let z of [-1.413,1.433]){cyl(g,'tire',i*.859,.338,z,.342,.342,.211,16,0,H);cyl(g,'chrome',i*.97,.338,z,.204,.204,.017,12,0,H);cyl(g,'black',i*.982,.338,z,.114,.114,.02,12,0,H)}
 b('chrome',0,.366,i*l,1.823,.127,.159)
 b('black',0,h-.243,i*l,1.697,.216,.039)
 b('red',i*.621,h-.212,l+.034,.394,.15,.032)
 b('lit',i*.621,h-.212,-l-.034,.388,.152,.032)
 b('black',i*.967,h+.082,-.872,.214,.123,.144)
 }
 b(0xffdcb0,0,h-.228,l+.024,.379,.158,.037)
 for(let i of [-1,1]){
 b(0x231d38,i*.937,.44,0,.029,.066,3.472)
 b(0xcbadab,i*.944,.701,.23,.045,.053,.223)
 if(p) {b('body',i*.886,1.211,1.24,.115,.286,1.839);b('black',i*.882,1.36,1.253,.119,.03,1.844)}
 if(v){b('glass',i*.471,1.611,2.315,.65,.514,.057);b('glass',i*.912,1.628,1.122,.044,.593,1.412)}
 }
 await save(g,'traffic/'+type,'traffic')
}
for(let [idx,type] of ['tourist','beachgoer','officer','skater','rider'].entries()){
 let g=group(type),skin=[0xb46b48,0xf4b38b,0x985435,0xd78a59,0xae6245][idx],shirt=[0x00a9ac,0xff4993,0x283352,0xffb329,0xc62e66][idx],pants=[0xffddab,0xfbe8b2,0x181f37,0x514684,0x292342][idx],tracks=[]
 let f=idx==1,o=idx==2,sk=idx==3
 function swing(parent,name,x,y,z,angle,phase=0){let a=group(name,x,y,z,parent);tracks.push(new T.NumberKeyframeTrack(name+'.rotation[x]',[0,.25,.5,.75,1],[angle,0,-angle,0,angle].map(v=>v+phase)));return a}
 if(idx===4)cyl(g,0xffd99c,0,.956,0,.23,.23,.046).scale.z=.72
 cyl(g,shirt,0,1.172,0,f?.188:.232,f?.132:.222,.542,12).scale.z=.681
 ball(g,shirt,0,1.366,0,f?.194:.249,.104,f?.116:.158,14)
 if(idx==4){cyl(g,0xffdbb5,0,1.443,0,.118,.156,.073).scale.z=.9;cyl(g,0xae1949,0,.918,0,.231,.223,.034).scale.z=.735}
 cyl(g,pants,0,.899,0,.196,f?.262:.214,.183).scale.z=.71
 cyl(g,skin,0,1.464,0,.072,.077,.17)
 if(idx==4){for(let j=0;j<24;j++)ball(g,0x251529,.112*cos(j*2.4),1.736+rand()*.064,.118*sin(j*2.4),.078,.087,.08);for(let j=0;j<8;j++)ball(g,0x29162d,.085*cos(j*2.4),1.813,.085*sin(j*2.4),.091,.086,.09)}
 ball(g,skin,0,1.624,0,.139,.182,.14)
 ball(g,f?0x652f26:0x302037,0,1.726,-.029,.147,.118,.139)
 if(f)ball(g,0x652f26,0,1.563,-.102,.161,.211,.099)
 if(o||sk){cyl(g,o?shirt:0xde2056,0,1.782,0,.134,.157,.084);box(g,o?shirt:0xde2056,0,1.747,.119,.244,.032,.156)}
 if(!sk)box(g,0x1e152c,0,1.653,.118,.243,.055,.044)
 if(!idx)for(let j=0;j<22;j++){let a=rand()*6.28;ball(g,j%2?0xff6862:0xffde98,.235*cos(a),.996+rand()*.39,.166*sin(a),.042,.036,.018,5)}
 if(o){box(g,0xffbf33,-.117,1.32,.143,.064,.086,.032);cyl(g,0x171227,0,.935,0,.235,.235,.092).scale.z=.72}
 for(let i of [-1,1]){
 let a=swing(g,'arm'+(i+1),i*(f?.195:.24),1.35,0,i*.431,.094),l=swing(g,'leg'+(i+1),i*.108,.889,0,-i*.488)
 let shin=group('knee'+(i+1),0,-.42,0,l)
 ball(a,idx==4?0xffefd7:f?skin:shirt,0,.02,0,.092,.083,.089,10)
 cyl(a,idx==4?0xffe6ce:f?skin:shirt,0,-.081,0,.091,.083,.24,7)
 rod(a,idx==4?0xffdfb5:skin,[0,-.14,0],[0,-.361,.023],.074,.055)
 rod(a,idx==4?0xffdfb5:skin,[0,-.361,.023],[0,-.622,.121],.063,.047)
 ball(a,idx==4?0xffe1c5:skin,0,-.339,.013,.061,.078,.062)
 if(idx==4){
  cyl(a,0xab1438,0,-.577,.106,.062,.058,.078)
  cyl(a,0xffdfb5,0,-.573,.106,.063,.061,.017)
  ball(a,0xffe1c5,0,-.518,.083,.065,.101,.067)
  ball(l,pants,0,-.083,0,.113,.164,.122)
  ball(l,pants,0,-.397,0,.088,.099,.092)
  ball(shin,pants,0,-.1,0,.088,.175,.092)
  cyl(shin,0x161630,0,-.344,0,.079,.074,.076)
  box(shin,0xd52257,0,-.384,-.013,.15,.088,.155,.029)
 }
 ball(a,skin,0,-.646,.128,.059,.082,.054)
 cyl(l,f?skin:pants,0,-.211,0,.11,.087,.436,8)
 tracks.push(new T.NumberKeyframeTrack(shin.name+'.rotation[x]',[0,.25,.5,.75,1],i==1?[.11,.53,.08,.06,.11]:[.08,.06,.11,.53,.08]))
 cyl(shin,o||sk||idx==4?pants:skin,0,-.191,0,.081,idx==4?.075:.055,.409,8)
 if(idx==4){box(shin,0xd02c4d,0,-.397,-.057,.155,.061,.066);box(shin,0xfff3e8,0,-.453,.043,.158,.04,.28);for(let j=0;j<2;j++)cyl(a,0xd42057,0,-.136-.051*j,0,.093,.094,.028,8)};box(shin,o?0x13162a:0xfff0ec,0,-.414,.041,.148,.124,.256,.029)
 }
 // Store joint animation as quaternions for portable glTF clips.
 let clips=tracks.map(track=>new T.QuaternionKeyframeTrack(track.name.split('.')[0]+'.quaternion',track.times,Array.from(track.values).flatMap(v=>new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),v).toArray())))
 await save(g,'npc/'+type,'all',[new T.AnimationClip('Walk',1,clips)])
}
for(let [j,type] of ['solara','tropico','club','surf','marina','coral','glass','azure','fuel'].entries()){
 let g=group(type),b=(...a)=>box(g,...a),wall=[0xffb998,0xfa9ab0,0x804aa2,0x5fbfbb,0xffdeb8,0xed897d,0x435889,0x83acc6,0xff9061][j],accent=['blue','pink','pink','lit','pink','lit','blue','blue','lit'][j],floors=[4,6,1,1,5,7,13,11,0][j],t=4.5+floors*3.2
 if(j===8){
 b(wall,0,2,-11,22,4,8);b(0xffcb86,0,4.72,-5,22,.57,9);b(0xe13858,0,4.5,-5,22,.24,9)
 for(let x of [-7,0,7]){b(0xe7cdac,x,2.25,-4,.65,4.5,.65);b(0xc33b51,x,1,-3,1.43,2,.78);b(0x24203e,x,1.41,-2.58,1.14,.6,.12)}
 }else{
 b(wall,0,t/2,-8.38,23.7,t,16.1)
 b(0x262241,0,2.1,-.276,23.3,4.2,.35)
 mesh(g,new T.PlaneGeometry(23,3.8),'@shop',0,2,-.08)
 for(let x=-11.55;x<12;x+=3.85)b(wall,x,2,-.022,.33,4.13,.513)
 b(wall,0,4.18,.15,23.98,.466,2.613)
 for(let y of [4.03,4.32])b(accent,0,y,1.467,23.85,.072,.063)
 if(j==3||j==5) for(let i=0;i<24;i++)b(i%2?0xff5574:0xfff6c6,i*.943-10.86,3.48,.815,.95,.21,1.87,0,.33)
 b(0x342445,0,5.22,.01,15,1.62,.48)
 for(let i=0;i<floors;i++){
 let y=6.39+i*3.2,w=j>5?23.45:21.8
 mesh(g,new T.PlaneGeometry(w,2.38),'@windows',0,y,-.311)
 if(i<8) {
 b(j==2?0xaf87ba:0xffd5bc,0,y-1.39,-.136,23.9,.19,1.09)
 if((i+j)%3==0||j==1){b(0xf9bea8,0,y-.651,.336,23.91,.065,.079);for(let x=-11.5;x<12;x+=1.44)b(0xffc298,x,y-1,.346,.036,.726,.038)}
 }
 }
 for(let x of [-11.62,11.62]){
 b(wall,x,t/2+2.2,-.22,.613,t-4,.832)
 if(j!=3)b(accent,x,t/2+2.23,.224,.094,t-4.34,.077)
 let o=mesh(g,new T.PlaneGeometry(15.46,t-1),'@side',Math.sign(x)*11.864,t/2,-8.28,0,Math.sign(x)*H)
 }
 if(j<6&&j!=3){b(wall,0,t/2+3,-.106,3.9,t-5,.912)
 for(let x of [-1.65,-1.257,1.257,1.65])b(accent,x,t/2+3,.392,.085,t-5,.064)
 b(0x322345,0,9.95,1.645,.775,7.684,2.353)
 for(let x of [-.369,.369])b(accent,x,9.96,2.829,.098,7.64,.081)
 }
 b(wall,0,t+.237,-7.52,24,.6,16.46);b(accent,0,t+.12,.735,23.981,.11,.1)
 b(wall,0,t+1.33,-6.7,12,2,9);b(wall,0,t+2.5,-7,9,1.42,6)
 if(j>4)cyl(g,0x574159,1,t+5,-7,.044,.106,9)
 }
 await save(g,'city/'+type,'city')
}
for(let v=0;v<3;v++){
 let g=group('palm'),h=8.6+v*1.35,lean=rand()*2-1
 for(let i=0;i<24;i++){let a=i/24,b=(i+1)/24,x=q=>lean*q*q*1.3,r=.24-.115*a+.08*Math.exp(-i*.6)
 rod(g,[0x774451,0x925750,0x79464a,0x633943][i%4],[x(a),a*h,0],[x(b),b*h+.026,0],r*.93,r,8)}
 let x=lean*1.3
 for(let j=0;j<19;j++){
 let a=j*2.4,u=j/19,l=(2.9+rand()*1.5)*(1-.61*u*u),up=1.44+u*2.42,drop=3.38-1.56*u,ps=[]
 const pt=(t,w=0,d=0)=>[x+cos(a)*l*t-sin(a)*w,h+up*t-drop*t*t-d,sin(a)*l*t+cos(a)*w]
 let c=[0x13434a,0x205449,0x25664f,0x194552,0x1a3850,0x475d49][j%6]
 for(let i=0;i<14;i++){
 let q=i/14,r=(i+1)/14,w=.055+.42*Math.pow(sin(q*PI),.68),f=.14+rand()*.16
 for(let s of [-1,1]){
 let m=pt(q+.118,w*s,f),n=pt(r+.09,w*.841*s,f+.034)
 ps.push(pt(q),m,pt(r),pt(r),m,n,pt(q),pt(q,s*.104,.056),pt(r))
 }}
 faces(g,c,ps)
 }
 for(let j=0;j<5;j++)ball(g,0x422732,x+.214*sin(j*1.26),h-.19,.214*cos(j*1.26),.136,.24,.155)
 await save(g,'props/palm'+v)
}
for(let type of ['lamp','signal','bench','parasol','chair','rescue','sign','planter','pier','boat']){
 let g=group(type),b=(...a)=>box(g,...a),d=0x342338,w=0xffdebd,c=0xf74a72
 if(type=='lamp'||type=='signal'){
 cyl(g,d,0,3.33,0,.069,.123,6.66);cyl(g,d,0,.373,0,.199,.234,.749)
 rod(g,d,[0,6.6,0],[0,7.376,1.087],.076);rod(g,d,[0,7.376,1.087],[0,7.376,2.72],.076)
 rod(g,d,[0,6.352,0],[0,7.376,2],.043)
 b(d,0,7.343,2.815,.473,.164,1.228);b('lit',0,7.225,2.815,.382,.088,1.104)
 if(type=='signal'){b(d,0,5.6,3.48,.131,.168,7)
 for(let z of [2.78,6.42]){b(0x35233a,0,4.91,z,.42,1.44,.612)
 for(let i=0;i<3;i++)cyl(g,i==2?0x36ffc4:0x652336,0,5.375-.45*i,z,.169,.169,.475,12,0,H)}
 b(0x223946,0,5.88,1.592,.174,.645,2.954)}
 }else if(type=='bench'){
 for(let i=0;i<4;i++){b(0xc67045,0,.573,-.24+i*.164,2.417,.069,.148);if(i<3)b(0xca7248,0,.751+i*.181,-.28,2.416,.144,.063)}
 for(let i of [-1,1]){b(d,i*.882,.307,0,.131,.616,.46);b(d,i*.887,.783,-.286,.093,.831,.084)}
 }else if(type=='parasol'){
 cyl(g,w,0,1.23,0,.043,.054,2.52)
 for(let i=0;i<12;i++){let p=(a,r,y)=>[r*cos(a*PI/6),y,r*sin(a*PI/6)];let A=p(i,1.08,2.279),B=p(i+1,1.08,2.279),C=p(i,1.79,1.924),D=p(i+1,1.79,1.924)
 faces(g,i%2?w:c,[[0,2.577,0],A,B,A,B,C,C,D,B,C,D,p(i+.5,1.763,1.655)])}
 }else if(type=='chair'){
 b(0x20bad4,0,.374,0,.779,.08,1.4);b(0x20bad4,0,.682,-.98,.779,.073,.874,0,.75)
 for(let i of [-1,1]){b(w,i*.371,.28,0,.08,.21,1.5);b(w,i*.321,.17,.396,.071,.38,.09)}
 }else if(type=='rescue'){
 for(let i of [-1,1])for(let k of [-1,1])b(0x994b3c,i*1.49,1.471,k*1.43,.22,2.96,.22)
 b(w,0,2.9,0,5.579,.194,5.579);b(0x24a7c6,0,3.69,0,3.79,1.5,3.74);b(0x3a3b69,0,4.725,0,3.77,.838,3.74);b(c,0,5.21,0,4.59,.204,4.59)
 for(let i=0;i<11;i++)b(w,0,.259*i+.26,5.26-.24*i,1.33,.116,.28)
 }else if(type=='sign'){
 cyl(g,d,0,2.468,0,.126,.18,4.95)
 b(0x32274e,0,4.819,0,4.58,1.726,.227)
 for(let i of [-1,1]){b('pink',0,4.819+i*.829,0,4.65,.081,.27);b('pink',i*2.284,4.819,0,.081,1.68,.269)}
 }else if(type=='planter'){
 b(0xf0b999,0,.343,0,3.714,.688,1.27);b(0x83464a,0,.688,0,3.542,.03,1.12)
 for(let j=0;j<75;j++){
 let x=rand()*3.4-1.7,z=rand()-.5,dx=rand()-.5,h=.84+rand()*.74
 faces(g,j%3?0x25664e:0x58723a,[[x-.156,.69,z],[x+dx,h,z+rand()-.5],[x+.156,.69,z]])
 if(j%5==0)ball(g,c,x,h-.084,z,.122,.1,.144,5)}
 }else if(type=='pier'){
 b(0xa16a55,0,1.245,0,7,.36,64)
 for(let i of [-1,1])for(let j=0;j<13;j++)cyl(g,d,i*3,.736,5*j-30,.157,.179,3.19)
 }else{loft(g,w,[[-6,.18,.945,.157,.37],[-3,.04,1.21,1.467,1.963],[5,.07,1.19,1.447,1.939]]);b(0x323252,0,1.608,0,3,.886,4);b(w,0,2.116,0,3.62,.19,4.4);cyl(g,w,0,3.97,0,.034,.063,3.75)}
 await save(g,'props/'+type)
}
{
 let g=group('garage'),b=(...a)=>box(g,...a)
 b(0x55416f,0,4,-8.14,23.855,8,16.21)
 for(let i of [-1,1]){
 let x=i*5.76
 b(0x1d1932,x,2.21,.056,9.13,4.42,.127)
 b(0x504467,x,2.25,.146,8.69,4.19,.144)
 for(let j=0;j<15;j++)b(0x302747,x,.27+j*.294,.23,8.69,.036,.043)
 for(let k of [-1,1]) b('blue',x+k*4.73,2.34,.21,.14,4.68,.139)
 b('blue',x,4.666,.21,9.54,.136,.148)
 for(let j=0;j<5;j++)b(0xf09669,x-3.4+j*1.7,3.46,.264,1.45,.651,.054)
 }
 b(0x2a2042,0,5.533,.12,16.06,1.778,.675)
 b('pink',0,7.612,.133,23.81,.156,.265)
 b('pink',0,7.216,.133,23.81,.104,.265)
 b(0x372c52,0,8.246,-7.42,23.96,.509,16.82)
 await save(g,'city/garage','city')
}
