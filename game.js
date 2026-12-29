const $=s=>document.querySelector(s);
const canvas=$('#world');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x89b6bd); scene.fog=new THREE.FogExp2(0x89b6bd,.0028);
const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,1000);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=true;
const hemi=new THREE.HemisphereLight(0xbadfff,0x50613a,2); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffdfaa,3); sun.position.set(40,70,30); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); scene.add(sun);

const ground=new THREE.Mesh(new THREE.PlaneGeometry(210,210),new THREE.MeshStandardMaterial({color:0x6f8058,roughness:.95}));
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
const ocean=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshStandardMaterial({color:0x287b83,roughness:.28,metalness:.12,transparent:true,opacity:.92}));
ocean.rotation.x=-Math.PI/2; ocean.position.set(-155,-.18,0); scene.add(ocean);

function box(w,h,d,color,x,y,z,rough=.8){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:rough}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
for(let i=-72;i<=72;i+=24){box(.38,.01,150,0x555e5c,i,.025,0,.9);box(150,.01,.38,0x555e5c,0,.025,i,.9)}
for(let gx=-60;gx<=60;gx+=24)for(let gz=-60;gz<=60;gz+=24){
  if(Math.abs(gx)<24&&Math.abs(gz)<24)continue;
  if(Math.random()<.18){box(12,.12,12,0x567450,gx,.04,gz);continue}
  const w=8+Math.random()*8,d=8+Math.random()*8,h=6+Math.random()*25;
  const b=box(w,h,d,new THREE.Color().setHSL(.13+Math.random()*.04,.12,.25+Math.random()*.25),gx+(Math.random()-0.5)*3,h/2,gz+(Math.random()-0.5)*3,.72);
  for(let y=2;y<h-.5;y+=3)for(let x=-w/2+1;x<w/2;x+=2){const win=box(.035,.9,.9,0xffda8a,gx-w/2-.02,y,gz+x);win.material.emissive.setHex(0x332000)}
}

function palm(x,z){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28,.48,5,7),new THREE.MeshStandardMaterial({color:0x806442}));trunk.position.set(x,2.5,z);trunk.castShadow=true;scene.add(trunk);for(let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.7,4,3),new THREE.MeshStandardMaterial({color:0x4f7442,side:THREE.DoubleSide}));leaf.position.set(x+Math.cos(i/7*Math.PI*2)*1.7,5, z+Math.sin(i/7*Math.PI*2)*1.7);leaf.rotation.z=Math.PI/2;leaf.rotation.y=i/7*Math.PI*2;scene.add(leaf)}}
for(let i=-70;i<=70;i+=10)palm(i,-92+Math.abs(i)%8);for(let i=-70;i<=70;i+=14)palm(-94,i);

const player=new THREE.Group();const body=box(.9,1.7,.55,0x3b5268,0,1.1,0);player.add(body);box(.7,.7,.7,0x9b7358,0,2.25,0);player.remove(player.children[1]);scene.remove(body);scene.add(player);const head=new THREE.Mesh(new THREE.BoxGeometry(.7,.7,.7),new THREE.MeshStandardMaterial({color:0x9b7358}));head.position.y=2.15;player.add(head);player.position.set(0,0,18);

let keys={},paused=false,elapsed=0,health=100,missionIndex=0,inCar=false;
let characterIndex=0;
const characters=[
  {name:'MARCUS REED',initial:'M'},
  {name:'SAVANNAH COLE',initial:'S'},
  {name:'DANTE RIOS',initial:'D'}
];
const missions=[new THREE.Vector3(48,0,48),new THREE.Vector3(-48,0,-48),new THREE.Vector3(72,0,18)];
let activeMission=0;
const marker=new THREE.Mesh(new THREE.TorusGeometry(1.8,.12,8,32),new THREE.MeshBasicMaterial({color:0xdff082}));marker.position.copy(missions[0]);marker.position.y=2.2;scene.add(marker);

function switchCharacter(){characterIndex=(characterIndex+1)%characters.length;const c=characters[characterIndex];$('#characterName').textContent=c.name;$('#avatarInitial').textContent=c.initial;showToast(`NOW PLAYING AS ${c.name}`)}
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape')togglePause();if(e.code==='KeyE')toggleVehicle();if(e.code==='KeyQ')switchCharacter(); });
addEventListener('keyup',e=>keys[e.code]=false);
for(const b of document.querySelectorAll('[data-move]')){const code={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD'}[b.dataset.move];b.addEventListener('pointerdown',e=>{e.preventDefault();keys[code]=true});b.addEventListener('pointerup',()=>keys[code]=false);b.addEventListener('pointerleave',()=>keys[code]=false);b.addEventListener('pointercancel',()=>keys[code]=false)}
for(const b of document.querySelectorAll('[data-action]'))b.addEventListener('pointerdown',e=>{e.preventDefault();if(b.dataset.action==='interact')toggleVehicle();if(b.dataset.action==='switch')switchCharacter();if(b.dataset.action==='boost')keys.boost=true});
for(const b of document.querySelectorAll('[data-action="boost"]'))b.addEventListener('pointerup',()=>keys.boost=false);

let car=null;function toggleVehicle(){if(!inCar&&car&&player.position.distanceTo(car.position)<5){inCar=true;$('#vehicleHud').classList.add('active');$('#interaction').classList.remove('show');showToast('VEHICLE ENGAGED')}else if(inCar){inCar=false;car.rotation.y=player.rotation.y;player.position.set(car.position.x-Math.sin(car.rotation.y)*3,0,car.position.z-Math.cos(car.rotation.y)*3);$('#vehicleHud').classList.remove('active');showToast('VEHICLE EXITED')}}
car=new THREE.Group();const carBody=new THREE.Mesh(new THREE.BoxGeometry(2.5,1,5),new THREE.MeshStandardMaterial({color:0xa9bf5a,metalness:.4,roughness:.35}));carBody.position.y=1;car.add(carBody);scene.add(car);car.position.set(4,0,18);

function togglePause(){paused=!paused;$('#pauseOverlay').classList.toggle('open',paused)}
$('#pauseBtn').onclick=togglePause;$('#resumeBtn').onclick=togglePause;
$('#mapBtn').onclick=()=>$('#mapOverlay').classList.add('open');$('#closeMap').onclick=()=>$('#mapOverlay').classList.remove('open');
$('#saveBtn').onclick=()=>{localStorage.setItem('vice-save',JSON.stringify({x:player.position.x,z:player.position.z,cash:2450,mission:missionIndex,character:characterIndex,carX:car.position.x,carZ:car.position.z,carR:car.rotation.y,inCar}));showToast('GAME SAVED')};
$('#loadBtn').onclick=()=>{const s=JSON.parse(localStorage.getItem('vice-save')||'null');if(s){player.position.set(s.x,0,s.z);missionIndex=s.mission||0;activeMission=Math.min(missionIndex,missions.length-1);marker.position.copy(missions[activeMission]);if(typeof s.character==='number'){characterIndex=s.character;const c=characters[characterIndex];$('#characterName').textContent=c.name;$('#avatarInitial').textContent=c.initial}if(typeof s.carX==='number')car.position.set(s.carX,0,s.carZ);if(typeof s.carR==='number')car.rotation.y=s.carR;if(s.inCar){inCar=true;player.position.copy(car.position);$('#vehicleHud').classList.add('active')}showToast('SAVE LOADED')}else showToast('NO SAVE FOUND')};
$('#quality').onchange=e=>renderer.setPixelRatio(e.target.value==='Low'?1:e.target.value==='Ultra'?2:Math.min(devicePixelRatio,1.5));
$('#weatherSelect').onchange=e=>setWeather(e.target.value);
function setWeather(type){const clear=type==='clear';scene.background.set(clear?0x89b6bd:type==='night'?0x101b31:type==='storm'?0x647679:0x718f9b);scene.fog.color.copy(scene.background);$('#weatherName').textContent=type.toUpperCase();$('#weatherIcon').textContent=type==='rain'||type==='storm'?'☂':type==='night'?'☾':'☀'}
function showToast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(showToast.t);showToast.t=setTimeout(()=>$('#toast').classList.remove('show'),2200)}

const mini=$('#minimap').getContext('2d');function drawMinimap(){const w=190,h=190;mini.clearRect(0,0,w,h);mini.fillStyle='#14505a';mini.fillRect(0,0,w,h);mini.fillStyle='#526f53';mini.beginPath();mini.arc(w/2,h/2,86,0,Math.PI*2);mini.fill();mini.strokeStyle='#cbbb88';mini.lineWidth=2;for(let v=-70;v<=70;v+=24){mini.beginPath();mini.moveTo(w/2+v,h/2-75);mini.lineTo(w/2+v,h/2+75);mini.stroke();mini.beginPath();mini.moveTo(w/2-75,h/2+v);mini.lineTo(w/2+75,h/2+v);mini.stroke()}const px=w/2+player.position.x*.75,py=h/2+player.position.z*.75;mini.fillStyle='#d9ef82';mini.beginPath();mini.arc(px,py,4,0,Math.PI*2);mini.fill()}

let worldTime=18.42;function animate(now){requestAnimationFrame(animate);const dt=Math.min(.04,(now-(animate.last||now))/1000);animate.last=now;if(!paused){elapsed+=dt;worldTime=(worldTime+dt*.012)%24;const forward=keys.KeyW?-1:keys.KeyS?1:0,turn=(keys.KeyA?1:0)-(keys.KeyD?1:0);if(!inCar){if(forward||turn){player.rotation.y+=turn*dt*2.2;const a=player.rotation.y;player.position.x+=Math.sin(a)*forward*dt*8;player.position.z+=Math.cos(a)*forward*dt*8;player.position.x=Math.max(-95,Math.min(95,player.position.x));player.position.z=Math.max(-95,Math.min(95,player.position.z))}}else{if(keys.KeyW||keys.KeyS){car.position.x+=Math.sin(car.rotation.y)*(keys.KeyW?dt*12:-dt*7);car.position.z+=Math.cos(car.rotation.y)*(keys.KeyW?dt*12:-dt*7)}if(keys.KeyA||keys.KeyD)car.rotation.y+=(keys.KeyA?1:-1)*dt*1.5;player.position.copy(car.position)}
 marker.rotation.y=elapsed*.8;marker.position.y=2.2+Math.sin(elapsed*2)*.12;const d=player.position.distanceTo(missions[activeMission]);$('#distance').textContent=`${Math.round(d)} m`;if(d<3.2){activeMission=(activeMission+1)%missions.length;missions[activeMission];marker.position.copy(missions[activeMission]);marker.position.y=2.2;missionIndex=activeMission;showToast('OBJECTIVE COMPLETE')}
 ocean.position.y=-.18+Math.sin(elapsed*.8)*.04;camera.position.lerp(new THREE.Vector3(player.position.x-Math.sin(player.rotation.y)*9,player.position.y+5.2,player.position.z-Math.cos(player.rotation.y)*9),.08);camera.lookAt(player.position.x,1.1,player.position.z);drawMinimap();}
renderer.render(scene,camera)}

addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
showToast('WELCOME TO VICE COUNTY'); requestAnimationFrame(animate);