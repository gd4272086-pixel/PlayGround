const $=s=>document.querySelector(s);
const canvas=$('#world');
const scene=new THREE.Scene();
const skyCanvas=document.createElement('canvas');skyCanvas.width=1024;skyCanvas.height=512;
const skyContext=skyCanvas.getContext('2d'),skyTexture=new THREE.CanvasTexture(skyCanvas);skyTexture.mapping=THREE.EquirectangularReflectionMapping;skyTexture.colorSpace=THREE.SRGBColorSpace;
function setSky(type){
 const palettes={clear:['#254e70','#5e9aac','#efc89b'],rain:['#405361','#71868a','#a0a49b'],storm:['#263641','#66777b','#889292'],night:['#071326','#17283e','#334052']};
 const colors=palettes[type]||palettes.clear,g=skyContext.createLinearGradient(0,0,0,512);g.addColorStop(0,colors[0]);g.addColorStop(.58,colors[1]);g.addColorStop(1,colors[2]);skyContext.fillStyle=g;skyContext.fillRect(0,0,1024,512);
 if(type!=='night')for(let i=0;i<30;i++){const x=(i*173+61)%1024,y=105+(i*47)%190,w=55+(i*29)%100;skyContext.fillStyle=`rgba(239,244,229,${type==='storm'?.045:.075})`;skyContext.beginPath();skyContext.ellipse(x,y,w,8+(i%5)*2,0,0,Math.PI*2);skyContext.fill()}
 if(type==='clear'){const glow=skyContext.createRadialGradient(760,230,4,760,230,68);glow.addColorStop(0,'rgba(255,239,190,.9)');glow.addColorStop(.18,'rgba(255,223,159,.55)');glow.addColorStop(1,'rgba(255,223,159,0)');skyContext.fillStyle=glow;skyContext.fillRect(680,150,160,160)}
 skyTexture.needsUpdate=true;scene.background=skyTexture;
}
setSky('clear');scene.fog=new THREE.FogExp2(0x89b6bd,.0028);
const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,1000);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const hemi=new THREE.HemisphereLight(0xc7e4ff,0x596c3c,2.1); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe1b0,3.5); sun.position.set(55,85,35); sun.castShadow=true;
 sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-110; sun.shadow.camera.right=110;
sun.shadow.camera.top=110; sun.shadow.camera.bottom=-110; sun.shadow.camera.near=1; sun.shadow.camera.far=220;
sun.shadow.bias=-0.00018; sun.shadow.normalBias=.04; sun.shadow.radius=3; scene.add(sun);
const cubeRT=new THREE.WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
scene.environment=cubeRT.texture;

function makeSurfaceMaps(rough=0x999999){
 const size=128,normalCanvas=document.createElement('canvas'); normalCanvas.width=normalCanvas.height=size;
 const nctx=normalCanvas.getContext('2d'),normalData=nctx.createImageData(size,size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const wave=Math.sin(x*.31)*Math.cos(y*.27)*5,grain=((x*17+y*31+(x*y)%23)%7)-3,j=(y*size+x)*4;
  normalData.data[j]=128+wave+grain;normalData.data[j+1]=128-wave*.8+grain;normalData.data[j+2]=250;normalData.data[j+3]=255;
 }
 nctx.putImageData(normalData,0,0);const normal=new THREE.CanvasTexture(normalCanvas);normal.wrapS=normal.wrapT=THREE.RepeatWrapping;normal.colorSpace=THREE.NoColorSpace;
 const roughCanvas=document.createElement('canvas');roughCanvas.width=roughCanvas.height=size;
 const rctx=roughCanvas.getContext('2d'),roughData=rctx.createImageData(size,size),base=((rough>>16&255)+(rough>>8&255)+(rough&255))/3;
 for(let i=0;i<size*size;i++){const grain=((i*13+(i>>7)*19)%31)-15,v=Math.max(0,Math.min(255,base+grain));const j=i*4;roughData.data[j]=roughData.data[j+1]=roughData.data[j+2]=v;roughData.data[j+3]=255}
 rctx.putImageData(roughData,0,0);const roughTex=new THREE.CanvasTexture(roughCanvas);roughTex.wrapS=roughTex.wrapT=THREE.RepeatWrapping;roughTex.colorSpace=THREE.NoColorSpace;
 return {normal,rough:roughTex};
}
const concreteMaps=makeSurfaceMaps(0xaaa69b);

const ground=new THREE.Mesh(new THREE.PlaneGeometry(210,210),new THREE.MeshPhysicalMaterial({color:0x6f8058,roughness:.92,roughnessMap:concreteMaps.rough,normalMap:concreteMaps.normal,normalScale:new THREE.Vector2(.18,.18),envMapIntensity:.18}));
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
const ocean=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshPhysicalMaterial({color:0x287b83,roughness:.18,metalness:.05,clearcoat:1,clearcoatRoughness:.12,transparent:true,opacity:.94,envMapIntensity:1.15,reflectivity:.75,normalMap:concreteMaps.normal,normalScale:new THREE.Vector2(.09,.09)}));
ocean.rotation.x=-Math.PI/2; ocean.position.set(-155,-.18,0); scene.add(ocean);

function box(w,h,d,color,x,y,z,rough=.8){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshPhysicalMaterial({color,roughness:rough,roughnessMap:concreteMaps.rough,normalMap:concreteMaps.normal,normalScale:new THREE.Vector2(.12,.12),clearcoat:.08,clearcoatRoughness:.45,envMapIntensity:.32}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
const asphalt=new THREE.MeshPhysicalMaterial({color:0x343a3c,roughness:.94,roughnessMap:concreteMaps.rough,normalMap:concreteMaps.normal,normalScale:new THREE.Vector2(.07,.07),envMapIntensity:.08});
const lanePaint=new THREE.MeshStandardMaterial({color:0xd3b75f,roughness:.8});
for(let i=-72;i<=72;i+=24){
 const northRoad=new THREE.Mesh(new THREE.BoxGeometry(7,.055,150),asphalt);northRoad.position.set(i,.025,0);northRoad.receiveShadow=true;scene.add(northRoad);
 const eastRoad=new THREE.Mesh(new THREE.BoxGeometry(150,.055,7),asphalt);eastRoad.position.set(0,.026,i);eastRoad.receiveShadow=true;scene.add(eastRoad);
 const northLine=new THREE.Mesh(new THREE.BoxGeometry(.1,.012,150),lanePaint);northLine.position.set(i,.058,0);scene.add(northLine);
 const eastLine=new THREE.Mesh(new THREE.BoxGeometry(150,.012,.1),lanePaint);eastLine.position.set(0,.059,i);scene.add(eastLine);
}
for(let gx=-60;gx<=60;gx+=24)for(let gz=-60;gz<=60;gz+=24){
  if(Math.abs(gx)<24&&Math.abs(gz)<24)continue;
  if(Math.random()<.18){box(12,.12,12,0x567450,gx,.04,gz);continue}
  const w=8+Math.random()*8,d=8+Math.random()*8,h=6+Math.random()*25;
  const b=box(w,h,d,new THREE.Color().setHSL(.13+Math.random()*.04,.12,.25+Math.random()*.25),gx+(Math.random()-0.5)*3,h/2,gz+(Math.random()-0.5)*3,.72);
  for(let y=2;y<h-.5;y+=3)for(let x=-w/2+1;x<w/2;x+=2){const win=box(.035,.9,.9,0xffda8a,gx-w/2-.02,y,gz+x);win.material.emissive.setHex(0x332000)}
}

function palm(x,z){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28,.48,5,7),new THREE.MeshStandardMaterial({color:0x806442}));trunk.position.set(x,2.5,z);trunk.castShadow=true;scene.add(trunk);for(let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.7,4,3),new THREE.MeshStandardMaterial({color:0x4f7442,side:THREE.DoubleSide}));leaf.position.set(x+Math.cos(i/7*Math.PI*2)*1.7,5, z+Math.sin(i/7*Math.PI*2)*1.7);leaf.rotation.z=Math.PI/2;leaf.rotation.y=i/7*Math.PI*2;scene.add(leaf)}}
for(let i=-70;i<=70;i+=10)palm(i,-92+Math.abs(i)%8);for(let i=-70;i<=70;i+=14)palm(-94,i);

const player=new THREE.Group();
const shirt=new THREE.MeshPhysicalMaterial({color:0x3b5268,roughness:.78,normalMap:concreteMaps.normal,normalScale:new THREE.Vector2(.08,.08),clearcoat:.12,clearcoatRoughness:.5,envMapIntensity:.25});
const pants=new THREE.MeshPhysicalMaterial({color:0x202c35,roughness:.86}),skin=new THREE.MeshPhysicalMaterial({color:0x9b7358,roughness:.82,normalMap:concreteMaps.normal,normalScale:new THREE.Vector2(.06,.06),envMapIntensity:.2}),shoes=new THREE.MeshStandardMaterial({color:0x171a1d,roughness:.8});
function personPart(geometry,material,x,y,z){const part=new THREE.Mesh(geometry,material);part.position.set(x,y,z);part.castShadow=true;part.receiveShadow=true;player.add(part);return part}
personPart(new THREE.CylinderGeometry(.4,.32,1.12,10),shirt,0,1.16,0);
personPart(new THREE.SphereGeometry(.36,12,8),shirt,0,1.69,0);
personPart(new THREE.CylinderGeometry(.12,.12,.78,8),skin,0,1.93,0);
personPart(new THREE.SphereGeometry(.32,12,10),skin,0,2.25,0);
personPart(new THREE.SphereGeometry(.325,12,6,0,Math.PI*2,0,Math.PI*.43),new THREE.MeshStandardMaterial({color:0x201b19,roughness:.95}),0,2.34,-.025);
for(const side of [-1,1]){
 personPart(new THREE.CylinderGeometry(.14,.13,.78,8),shirt,side*.51,1.2,0);
 personPart(new THREE.SphereGeometry(.14,8,6),skin,side*.51,.78,0);
 personPart(new THREE.CylinderGeometry(.17,.15,.82,8),pants,side*.2,.43,0);
 personPart(new THREE.BoxGeometry(.32,.18,.48),shoes,side*.2,.12,.08);
}
scene.add(player);player.position.set(0,0,18);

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
car=new THREE.Group();const carBody=new THREE.Mesh(new THREE.BoxGeometry(2.5,1,5),new THREE.MeshPhysicalMaterial({color:0xa9bf5a,metalness:.72,roughness:.22,roughnessMap:concreteMaps.rough,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.6,normalMap:concreteMaps.normal,normalScale:new THREE.Vector2(.05,.05)}));carBody.position.y=1;carBody.castShadow=true;carBody.receiveShadow=true;car.add(carBody);
const windshield=new THREE.Mesh(new THREE.BoxGeometry(2.12,.75,2.15),new THREE.MeshPhysicalMaterial({color:0x1d3f48,metalness:.15,roughness:.08,clearcoat:1,clearcoatRoughness:.03,transparent:true,opacity:.78,envMapIntensity:2}));windshield.position.set(0,1.65,.25);windshield.castShadow=true;car.add(windshield);
const roof=new THREE.Mesh(new THREE.BoxGeometry(1.9,.22,2.05),new THREE.MeshPhysicalMaterial({color:0x829344,metalness:.55,roughness:.24,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.4}));roof.position.set(0,2.07,-.35);roof.castShadow=true;car.add(roof);
const tireMaterial=new THREE.MeshStandardMaterial({color:0x171a19,roughness:.86}),hubMaterial=new THREE.MeshStandardMaterial({color:0xb6b7a6,metalness:.72,roughness:.28});
const tireGeometry=new THREE.CylinderGeometry(.46,.46,.34,16),hubGeometry=new THREE.CylinderGeometry(.23,.23,.355,12);
for(const x of [-1.12,1.12])for(const z of [-1.58,1.58]){
 const tire=new THREE.Mesh(tireGeometry,tireMaterial);tire.rotation.z=Math.PI/2;tire.position.set(x,.46,z);tire.castShadow=true;tire.receiveShadow=true;car.add(tire);
 const hub=new THREE.Mesh(hubGeometry,hubMaterial);hub.rotation.z=Math.PI/2;hub.position.set(x*1.02,.46,z);car.add(hub);
}
const lampMaterial=new THREE.MeshStandardMaterial({color:0xffedb0,emissive:0x665122,roughness:.22});
for(const x of [-.82,.82]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.42,.22,.07),lampMaterial);lamp.position.set(x,.94,2.53);car.add(lamp);const tail=new THREE.Mesh(new THREE.BoxGeometry(.38,.25,.07),new THREE.MeshStandardMaterial({color:0xd94736,emissive:0x38100c}));tail.position.set(x,.94,-2.53);car.add(tail)}
scene.add(car);car.position.set(4,0,18);
const reflectionCamera=new THREE.CubeCamera(.1,350,cubeRT);scene.add(reflectionCamera);
let reflectionFrame=0,reflectionX=NaN,reflectionZ=NaN,reflectionRotation=NaN;

function togglePause(){paused=!paused;$('#pauseOverlay').classList.toggle('open',paused)}
$('#pauseBtn').onclick=togglePause;$('#resumeBtn').onclick=togglePause;
$('#mapBtn').onclick=()=>$('#mapOverlay').classList.add('open');$('#closeMap').onclick=()=>$('#mapOverlay').classList.remove('open');
$('#saveBtn').onclick=()=>{localStorage.setItem('vice-save',JSON.stringify({x:player.position.x,z:player.position.z,cash:2450,mission:missionIndex,character:characterIndex,carX:car.position.x,carZ:car.position.z,carR:car.rotation.y,inCar}));showToast('GAME SAVED')};
$('#loadBtn').onclick=()=>{const s=JSON.parse(localStorage.getItem('vice-save')||'null');if(s){player.position.set(s.x,0,s.z);missionIndex=s.mission||0;activeMission=Math.min(missionIndex,missions.length-1);marker.position.copy(missions[activeMission]);if(typeof s.character==='number'){characterIndex=s.character;const c=characters[characterIndex];$('#characterName').textContent=c.name;$('#avatarInitial').textContent=c.initial}if(typeof s.carX==='number')car.position.set(s.carX,0,s.carZ);if(typeof s.carR==='number')car.rotation.y=s.carR;if(s.inCar){inCar=true;player.position.copy(car.position);$('#vehicleHud').classList.add('active')}showToast('SAVE LOADED')}else showToast('NO SAVE FOUND')};
$('#quality').onchange=e=>{const q=e.target.value;renderer.setPixelRatio(q==='Low'?1:q==='Ultra'?2:Math.min(devicePixelRatio,1.5));sun.shadow.mapSize.set(q==='Ultra'?2048:q==='High'?1024:512,q==='Ultra'?2048:q==='High'?1024:512);renderer.shadowMap.needsUpdate=true};
$('#weatherSelect').onchange=e=>setWeather(e.target.value);
function setWeather(type){const clear=type==='clear';const color=clear?0x89b6bd:type==='night'?0x101b31:type==='storm'?0x647679:0x718f9b;setSky(type);scene.fog.color.set(color);hemi.intensity=type==='night'?0.38:type==='storm'?1.1:1.8;sun.intensity=type==='night'?0.12:type==='storm'?1.15:clear?3.5:2.2;sun.color.set(type==='night'?0x91a8ff:type==='storm'?0xc1c8cb:0xffe1b0);$('#weatherName').textContent=type.toUpperCase();$('#weatherIcon').textContent=type==='rain'||type==='storm'?'☂':type==='night'?'☾':'☀'}
function showToast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(showToast.t);showToast.t=setTimeout(()=>$('#toast').classList.remove('show'),2200)}

const mini=$('#minimap').getContext('2d');function drawMinimap(){const w=190,h=190;mini.clearRect(0,0,w,h);mini.fillStyle='#14505a';mini.fillRect(0,0,w,h);mini.fillStyle='#526f53';mini.beginPath();mini.arc(w/2,h/2,86,0,Math.PI*2);mini.fill();mini.strokeStyle='#cbbb88';mini.lineWidth=2;for(let v=-70;v<=70;v+=24){mini.beginPath();mini.moveTo(w/2+v,h/2-75);mini.lineTo(w/2+v,h/2+75);mini.stroke();mini.beginPath();mini.moveTo(w/2-75,h/2+v);mini.lineTo(w/2+75,h/2+v);mini.stroke()}const px=w/2+player.position.x*.75,py=h/2+player.position.z*.75;mini.fillStyle='#d9ef82';mini.beginPath();mini.arc(px,py,4,0,Math.PI*2);mini.fill()}

let worldTime=18.42;function animate(now){requestAnimationFrame(animate);const dt=Math.min(.04,(now-(animate.last||now))/1000);animate.last=now;if(!paused){elapsed+=dt;worldTime=(worldTime+dt*.012)%24;const forward=keys.KeyW?-1:keys.KeyS?1:0,turn=(keys.KeyA?1:0)-(keys.KeyD?1:0);if(!inCar){if(forward||turn){player.rotation.y+=turn*dt*2.2;const a=player.rotation.y;player.position.x+=Math.sin(a)*forward*dt*8;player.position.z+=Math.cos(a)*forward*dt*8;player.position.x=Math.max(-95,Math.min(95,player.position.x));player.position.z=Math.max(-95,Math.min(95,player.position.z))}}else{if(keys.KeyW||keys.KeyS){car.position.x+=Math.sin(car.rotation.y)*(keys.KeyW?dt*12:-dt*7);car.position.z+=Math.cos(car.rotation.y)*(keys.KeyW?dt*12:-dt*7)}if(keys.KeyA||keys.KeyD)car.rotation.y+=(keys.KeyA?1:-1)*dt*1.5;player.position.copy(car.position)}
 marker.rotation.y=elapsed*.8;marker.position.y=2.2+Math.sin(elapsed*2)*.12;const d=player.position.distanceTo(missions[activeMission]);$('#distance').textContent=`${Math.round(d)} m`;if(d<3.2){activeMission=(activeMission+1)%missions.length;missions[activeMission];marker.position.copy(missions[activeMission]);marker.position.y=2.2;missionIndex=activeMission;showToast('OBJECTIVE COMPLETE')}
 ocean.position.y=-.18+Math.sin(elapsed*.8)*.04;camera.position.lerp(new THREE.Vector3(player.position.x-Math.sin(player.rotation.y)*9,player.position.y+5.2,player.position.z-Math.cos(player.rotation.y)*9),.08);camera.lookAt(player.position.x,1.1,player.position.z);drawMinimap();}
const moved=!Number.isFinite(reflectionX)||Math.hypot(car.position.x-reflectionX,car.position.z-reflectionZ)>.35||Math.abs(car.rotation.y-reflectionRotation)>.08;
 if(moved&&reflectionFrame++%24===0){const env=scene.environment,wasCar=car.visible,wasOcean=ocean.visible;reflectionX=car.position.x;reflectionZ=car.position.z;reflectionRotation=car.rotation.y;car.visible=false;ocean.visible=false;scene.environment=null;reflectionCamera.position.set(car.position.x,car.position.y+1.4,car.position.z);reflectionCamera.update(renderer,scene);scene.environment=env;car.visible=wasCar;ocean.visible=wasOcean}
 renderer.render(scene,camera)}

addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
showToast('WELCOME TO VICE COUNTY'); requestAnimationFrame(animate);