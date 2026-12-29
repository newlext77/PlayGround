(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const minimap = document.getElementById('minimap');
  const mctx = minimap.getContext('2d');
  const TAU = Math.PI * 2;
  const cars = [
    {name:'ЛАДА ГРАНТА',year:'Седан · 2014',badge:'ВАЗ',type:'sedan',color:'#e4e1d2',dark:'#a8a99e',speed:78,control:82,length:4.5,width:1.85,top:1.38},
    {name:'ВАЗ 2108',year:'Хэтчбек · 1987',badge:'ЛАДА',type:'hatch',color:'#d94e42',dark:'#9d342f',speed:88,control:88,length:4.15,width:1.8,top:1.25},
    {name:'ЛАДА ПРИОРА',year:'Седан · 2007',badge:'ВАЗ',type:'sedan',color:'#202a35',dark:'#10171e',speed:91,control:76,length:4.65,width:1.85,top:1.4},
    {name:'УАЗ «БУХАНКА»',year:'Микроавтобус · 1965',badge:'УАЗ',type:'uaz',color:'#829b71',dark:'#5b7050',speed:63,control:63,length:4.4,width:2.05,top:2.12},
    {name:'ГАЗЕЛЬ',year:'Фургон · 1994',badge:'ГАЗ',type:'van',color:'#e8e6dc',dark:'#b9b8ac',speed:70,control:70,length:5.35,width:2.08,top:2.05},
    {name:'ЛИАЗ 677',year:'Городской автобус · 1978',badge:'ЛИАЗ',type:'bus',color:'#d8a847',dark:'#9d7432',speed:58,control:54,length:7.5,width:2.38,top:2.65}
  ];
  let selected = 0, width = 0, height = 0, dpr = 1, last = 0, toastTimer = 0;
  const keys = new Set();
  const player = {x:2,y:2,angle:.25,speed:0,steer:0};
  const cam = {x:0,y:0};
  let cash = 1250, collected = 0, muted = false;
  const tokens = [{x:18,y:7,got:false},{x:-15,y:17,got:false},{x:25,y:-14,got:false},{x:-23,y:-18,got:false},{x:8,y:34,got:false}];
  const traffic = [
    {x:9,y:-7,a:Math.PI/2,c:1},{x:-8,y:13,a:Math.PI,c:2},{x:21,y:18,a:Math.PI/2,c:3},
    {x:-18,y:-4,a:0,c:0},{x:12,y:-25,a:Math.PI,c:4},{x:-29,y:20,a:Math.PI/2,c:5}
  ];
  const spec = () => cars[selected];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function resize(){
    dpr=Math.min(window.devicePixelRatio||1,2);width=innerWidth;height=innerHeight;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  window.addEventListener('resize',resize); resize();
  function project(x,y,z=0){
    const dx=x-cam.x,dy=y-cam.y,s=12.6;
    return {x:width*.5+(dx-dy)*s*.72,y:height*.53+(dx+dy)*s*.36-z*s};
  }
  function poly(points,fill,stroke){
    ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}
  }
  function tile(x,y,color){
    const p=[project(x,y),project(x+4,y),project(x+4,y+4),project(x,y+4)];poly(p,color);
  }
  function hash(x,y){let n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
  function mod(n,m){return ((n%m)+m)%m}
  function drawGround(){
    const cx=Math.floor(cam.x/4),cy=Math.floor(cam.y/4);
    for(let sum=-38;sum<=38;sum++){
      for(let i=-28;i<=28;i++){
        const ix=cx+i,iy=cy+sum-i;if(Math.abs(iy-cy)>28)continue;
        const wx=ix*4,wy=iy*4,mx=mod(wx+16,32),my=mod(wy+16,32);
        const roadX=mx<8,roadY=my<8;
        if(roadX||roadY){
          tile(wx,wy,(hash(ix,iy)>.5?'#424c4d':'#454f50'));
          if(roadX!==roadY){
            const laneX=roadX;
            if((laneX?mod(iy,3):mod(ix,3))===1){
              const a=laneX?project(wx+1.9,wy+2):project(wx+2,wy+1.9);
              const b=laneX?project(wx+2.15,wy+2):project(wx+2,wy+2.15);
              const c=laneX?project(wx+2.15,wy+3.1):project(wx+3.1,wy+2.15);
              const d=laneX?project(wx+1.9,wy+3.1):project(wx+3.1,wy+1.9);poly([a,b,c,d],'#b4a77b');
            }
          }
        }else if(mx<10||my<10){
          tile(wx,wy,(hash(ix,iy)>.55?'#a9a58f':'#a29f8a'));
        }else{
          const greens=['#627c62','#687e64','#6b8065','#718467'];
          tile(wx,wy,greens[Math.floor(hash(ix,iy)*greens.length)]);
        }
      }
    }
  }
  function localPoint(car,x,y,z,angle=0){
    const a=angle,rx=x*Math.cos(a)-y*Math.sin(a),ry=x*Math.sin(a)+y*Math.cos(a);
    return project(car.x+rx,car.y+ry,z);
  }
  function box(car,x,y,z,l,w,h,color,angle=0,topColor=null,frontColor=null){
    const corners=[[-l/2,-w/2],[l/2,-w/2],[l/2,w/2],[-l/2,w/2]];
    const low=corners.map(([a,b])=>localPoint(car,x+a,y+b,z,angle));
    const high=corners.map(([a,b])=>localPoint(car,x+a,y+b,z+h,angle));
    // Faces are shaded as chunky voxel sides.
    poly([low[0],low[1],high[1],high[0]],frontColor||shade(color,.83));
    poly([low[1],low[2],high[2],high[1]],shade(color,.63));
    poly([low[2],low[3],high[3],high[2]],shade(color,.76));
    poly([low[3],low[0],high[0],high[3]],shade(color,.92));
    poly(high,topColor||shade(color,1.12));
  }
  function shade(hex,mult){
    let h=hex.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');
    const n=parseInt(h,16),r=clamp(((n>>16)&255)*mult,0,255)|0,g=clamp(((n>>8)&255)*mult,0,255)|0,b=clamp((n&255)*mult,0,255)|0;
    return `rgb(${r},${g},${b})`;
  }
  function drawCar(car,def,scale=1,playerCar=false){
    const L=def.length*scale,W=def.width*scale,base=car.z||0;
    // Soft contact shadow
    const sh=[localPoint(car,0,0,base+.02,car.angle),localPoint(car,L*.55,0,base+.02,car.angle),localPoint(car,0,W*.55,base+.02,car.angle),localPoint(car,-L*.55,0,base+.02,car.angle)];
    ctx.save();ctx.globalAlpha=.24;poly(sh,'#172128');ctx.restore();
    // Wheel blocks sit outside the sills.
    const axle=def.type==='bus'?L*.32:L*.32;
    for(const x of [-axle,axle])for(const side of [-1,1]){
      box(car,x,side*(W*.48),.16,.75*scale,.27*scale,.52*scale,'#252b2c',car.angle,'#394041');
      box(car,x,side*(W*.48),.2,.26*scale,.29*scale,.38*scale,'#4a4b45',car.angle,'#68665a');
    }
    box(car,0,0,.36,L,W*.94,.78*scale,def.color,car.angle,shade(def.color,1.14));
    // Bumpers, grille and lights: local front is +x.
    box(car,L*.51,0,.32,.24*scale,W*.98,.27*scale,'#adb1aa',car.angle,'#c5c8be');
    box(car,L*.53,0,.48,.09*scale,.75*scale,.23*scale,'#313b3d',car.angle,'#20292b');
    for(const side of [-1,1])box(car,L*.5,side*W*.34,.78,.13*scale,.28*scale,.19*scale,playerCar?'#fff4cb':'#f7df9b',car.angle,'#fff7d9');
    if(def.type==='bus'||def.type==='van'||def.type==='uaz'){
      const cabinX=def.type==='bus'?-L*.05:-L*.06;
      box(car,cabinX,0,1.08*scale,L*.56,W*.83,def.top*scale-.95*scale,def.color,car.angle,shade(def.color,1.17));
      const windowZ=1.46*scale,winL=def.type==='bus'?L*.18:L*.28,winW=W*.77;
      const xs=def.type==='bus'?[-L*.34,-L*.1,L*.14,L*.37]:[-L*.23,L*.04];
      xs.forEach((x)=>box(car,x,0,windowZ,winL,winW,.42*scale,'#354b50',car.angle,'#587579'));
      box(car,L*.25,0,windowZ,L*.24,W*.79,.42*scale,'#28383b',car.angle,'#496367');
      if(def.type==='bus'){
        box(car,-L*.05,0,.37,L*.67,W*1.015,.18,'#d9c073',car.angle,'#ead18b');
        box(car,L*.32,0,.67,.1,W*.8,.25,'#cfb65d',car.angle);
      }
      if(def.type==='van'){
        box(car,-L*.2,0,1.4*scale,L*.27,W*.79,.4*scale,'#405356',car.angle,'#627d7e');
        box(car,L*.25,0,1.4*scale,L*.25,W*.79,.4*scale,'#405356',car.angle,'#627d7e');
      }
    }else{
      const cabinL=def.type==='hatch'?L*.53:L*.49;
      box(car,-L*.04,0,.98*scale,cabinL,W*.78,def.top*scale-.96*scale,def.color,car.angle,shade(def.color,1.22));
      // Roof panel and front/rear glass blocks.
      box(car,-L*.06,0,def.top*scale-.04*scale,cabinL*.47,W*.67,.07*scale,shade(def.color,1.3),car.angle);
      box(car,L*.17,0,1.05*scale,L*.19,W*.72,.34*scale,'#33484d',car.angle,'#597378');
      box(car,-L*.26,0,1.04*scale,L*.17,W*.72,.29*scale,'#33484d',car.angle,'#526b6f');
      for(const side of [-1,1]){
        box(car,-L*.01,side*W*.402,1.05*scale,L*.23,.05,.3*scale,'#40575a',car.angle,'#688385');
        box(car,L*.055,side*W*.445,.81*scale,.12,.1,.12,'#ded8bf',car.angle,'#f1e6c8');
      }
    }
    // Small rear lamps and mirror cubes.
    for(const side of [-1,1]){
      box(car,-L*.51,side*W*.34,.69,.12,.16,.17,'#ba5144',car.angle,'#e06c5a');
      if(!['bus','van','uaz'].includes(def.type))box(car,L*.12,side*W*.5,1.05,.2,.13,.12,def.dark,car.angle,shade(def.color,1.12));
    }
    if(playerCar){
      const beacon=localPoint(car,0,0,def.top*scale+.18,car.angle);
      ctx.fillStyle='#ffb34e';ctx.globalAlpha=.75;ctx.fillRect(beacon.x-2,beacon.y-2,4,4);ctx.globalAlpha=1;
    }
  }
  function drawTree(x,y,variant=0){
    const p=project(x,y,0),height=variant===1?2.2:2.8;
    // trunk and layered square foliage, like a tiny voxel park tree.
    box({x,y,angle:0},0,0,.1,.43,.43,1.2,'#695443',0,'#886344');
    const colors=['#45664d','#50714f','#5c7951'];
    box({x,y,angle:0},0,0,1.1,1.6,1.45,height*.43,colors[variant%3],0,'#779064');
    box({x,y,angle:0},.08,-.04,1.75,1.22,1.18,height*.34,colors[(variant+1)%3],0,'#81936a');
    ctx.fillStyle='#bdd89a';ctx.globalAlpha=.22;ctx.fillRect(p.x-7,p.y-29,5,4);ctx.globalAlpha=1;
  }
  function drawBuilding(x,y,seed){
    const h=3.8+(seed%4)*.65,w=7.2+(seed%2)*1.3,l=8.5+((seed+1)%3)*.8;
    const car={x,y,angle:0};
    // Low-rise Soviet apartment blocks, spaced around the streets.
    box(car,0,0,0,l,w,h,'#c6ad83',0,seed%2?'#bd9971':'#c3a37b');
    const windowColor='#526d6b';
    for(let k=-2;k<=2;k++)for(let floor=1;floor<Math.floor(h);floor++){
      const z=floor+.25, wx=k*1.35;
      box(car,wx,-w*.505,z,.5,.08,.42,windowColor,0,'#6f8780');
      box(car,wx,w*.505,z,.5,.08,.42,windowColor,0,'#71877c');
    }
    // Roof parapet and entrance.
    box(car,0,0,h,l+.12,w+.12,.16,'#b79570',0,'#d4bb8e');
    box(car,l*.49,0,.1,.16,.9,1.5,'#695946',0,'#927b5d');
    const p=project(x,y,h+1);ctx.fillStyle='#eee0b6';ctx.font='bold 7px Rubik, sans-serif';ctx.textAlign='center';ctx.fillText('ДОМ '+(seed+1),p.x,p.y);
  }
  const decorations=[];
  for(let x=-96;x<=96;x+=32)for(let y=-96;y<=96;y+=32){
    const n=Math.abs(Math.floor(x/32)*7+Math.floor(y/32)*11);
    if(n%4!==0){decorations.push({x:x+16,y:y+16,kind:'building',n});}
    decorations.push({x:x+10,y:y+13,kind:'tree',n:n%3});
    decorations.push({x:x+23,y:y+24,kind:'tree',n:(n+1)%3});
  }
  function drawDecor(){
    const visible=decorations.filter(o=>Math.abs(o.x-cam.x)<47&&Math.abs(o.y-cam.y)<47).sort((a,b)=>(a.x+a.y)-(b.x+b.y));
    visible.forEach(o=>o.kind==='building'?drawBuilding(o.x,o.y,o.n):drawTree(o.x,o.y,o.n));
  }
  function drawTokens(t){
    tokens.filter(o=>!o.got).forEach((o,i)=>{
      const p=project(o.x,o.y,1.3+Math.sin(t*.003+i)*.12);
      ctx.save();ctx.shadowColor='#ffd86f';ctx.shadowBlur=17;ctx.fillStyle='#ffd568';ctx.beginPath();ctx.moveTo(p.x,p.y-9);ctx.lineTo(p.x+7,p.y);ctx.lineTo(p.x,p.y+8);ctx.lineTo(p.x-7,p.y);ctx.closePath();ctx.fill();ctx.restore();
      ctx.fillStyle='#fff5b5';ctx.fillRect(p.x-1,p.y-5,2,10);
    });
  }
  function update(dt){
    const c=spec(),forward=keys.has('w')||keys.has('arrowup'),back=keys.has('s')||keys.has('arrowdown'),left=keys.has('a')||keys.has('arrowleft'),right=keys.has('d')||keys.has('arrowright');
    if(forward)player.speed+=24*dt;
    if(back)player.speed-=player.speed>0?42*dt:17*dt;
    if(!forward&&!back)player.speed*=Math.pow(.987,dt*60);
    player.speed=clamp(player.speed,-c.speed*.23,c.speed);
    const steerInput=(right?1:0)-(left?1:0),speedRatio=Math.min(Math.abs(player.speed)/20,1);
    player.steer+=(steerInput-player.steer)*Math.min(1,dt*7);
    if(Math.abs(player.speed)>1)player.angle+=player.steer*(player.speed>=0?1:-1)*dt*(.65+speedRatio*.7)*(1.08-(c.control/100)*.25);
    player.x+=Math.cos(player.angle)*player.speed*dt*.105;
    player.y+=Math.sin(player.angle)*player.speed*dt*.105;
    player.x=clamp(player.x,-110,110);player.y=clamp(player.y,-110,110);
    cam.x+=(player.x-cam.x)*Math.min(1,dt*3.8);cam.y+=(player.y-cam.y)*Math.min(1,dt*3.8);
    tokens.forEach(tok=>{if(!tok.got&&Math.hypot(tok.x-player.x,tok.y-player.y)<2.1){tok.got=true;collected++;cash+=250;document.getElementById('cash').textContent=cash.toLocaleString('ru-RU');document.getElementById('tokenCount').textContent=collected;document.getElementById('missionProgress').style.width=`${collected*20}%`;showToast();if(collected===5)document.getElementById('winBanner').classList.add('show');}});
    updateHud();
  }
  function updateHud(){
    const c=spec(),km=Math.round(Math.abs(player.speed));
    document.getElementById('speedometer').textContent=km;
    document.getElementById('gear').textContent=player.speed>2?Math.min(5,Math.floor(player.speed/18)+1):player.speed< -1?'R':'N';
    document.getElementById('rpmFill').style.width=`${clamp(km/c.speed*100,0,100)}%`;
    document.getElementById('speedVal').textContent=c.speed;document.getElementById('controlVal').textContent=c.control;
    document.getElementById('speedMeter').style.width=`${c.speed}%`;document.getElementById('controlMeter').style.width=`${c.control}%`;
  }
  function showToast(){const el=document.getElementById('toast');el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1300)}
  function render(t){
    ctx.clearRect(0,0,width,height);
    const sky=ctx.createLinearGradient(0,0,0,height);sky.addColorStop(0,'#879896');sky.addColorStop(.5,'#a4ac94');sky.addColorStop(1,'#738364');ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
    // Sunlit hazy horizon and distant rooftops.
    const glow=ctx.createRadialGradient(width*.61,height*.18,4,width*.61,height*.18,Math.max(width,height)*.55);glow.addColorStop(0,'rgba(255,218,158,.34)');glow.addColorStop(1,'rgba(255,218,158,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
    drawGround();drawDecor();drawTokens(t);
    traffic.forEach(o=>drawCar({x:o.x,y:o.y,angle:o.a},cars[o.c],.85,false));
    drawCar(player,spec(),1,true);
    drawMinimap();
  }
  function drawMinimap(){
    const w=minimap.width,h=minimap.height;mctx.clearRect(0,0,w,h);mctx.fillStyle='#657660';mctx.fillRect(0,0,w,h);
    mctx.strokeStyle='#4a5653';mctx.lineWidth=8;
    for(let i=-3;i<=3;i++){const x=w/2+i*38-(player.x%32)*1.15,y=h/2+i*30-(player.y%32)*.9;mctx.beginPath();mctx.moveTo(x,0);mctx.lineTo(x,h);mctx.stroke();mctx.beginPath();mctx.moveTo(0,y);mctx.lineTo(w,y);mctx.stroke()}
    mctx.fillStyle='#a8997e';for(let x=9;x<w;x+=38)for(let y=9;y<h;y+=30)mctx.fillRect(x,y,12,8);
    tokens.filter(o=>!o.got).forEach(o=>{const x=w/2+(o.x-player.x)*1.3,y=h/2+(o.y-player.y)*.9;if(x>0&&y>0&&x<w&&y<h){mctx.fillStyle='#ffd568';mctx.beginPath();mctx.arc(x,y,2.8,0,TAU);mctx.fill()}});
    mctx.save();mctx.translate(w/2,h/2);mctx.rotate(player.angle);mctx.fillStyle='#ff9e46';mctx.beginPath();mctx.moveTo(0,-7);mctx.lineTo(5,6);mctx.lineTo(0,3);mctx.lineTo(-5,6);mctx.closePath();mctx.fill();mctx.restore();
  }
  function setCar(n){selected=(n+cars.length)%cars.length;const c=spec();document.getElementById('carName').textContent=c.name;document.getElementById('carYear').textContent=c.year;document.getElementById('carBadge').textContent=c.badge;document.getElementById('carNumber').textContent=String(selected+1).padStart(2,'0');document.querySelectorAll('.car-dot').forEach((d,i)=>d.classList.toggle('active',i===selected));updateHud()}
  const dots=document.getElementById('carDots');cars.forEach((_,i)=>{const b=document.createElement('i');b.className='car-dot'+(!i?' active':'');b.setAttribute('aria-label',`Машина ${i+1}`);b.onclick=()=>setCar(i);dots.appendChild(b)});
  document.getElementById('prevCar').onclick=()=>setCar(selected-1);document.getElementById('nextCar').onclick=()=>setCar(selected+1);
  window.addEventListener('keydown',e=>{const k=e.key===' '?'space':e.key.toLowerCase();if(['space','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys.add(k);if(k==='q')setCar(selected-1);if(k==='e')setCar(selected+1);if(k==='r'){player.x=2;player.y=2;player.angle=.25;player.speed=0;collected=0;tokens.forEach(x=>x.got=false);document.getElementById('tokenCount').textContent='0';document.getElementById('missionProgress').style.width='0%';document.getElementById('winBanner').classList.remove('show')}});
  window.addEventListener('keyup',e=>keys.delete(e.key===' '?'space':e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
  document.querySelectorAll('.touch').forEach(btn=>{
    const key=btn.dataset.key;
    const down=e=>{e.preventDefault();keys.add(key==='space'?'space':key);btn.classList.add('pressed');try{btn.setPointerCapture(e.pointerId)}catch(_){}};
    const up=e=>{e.preventDefault();keys.delete(key==='space'?'space':key);btn.classList.remove('pressed')};
    btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('lostpointercapture',up);
  });
  document.getElementById('soundBtn').onclick=e=>{muted=!muted;e.currentTarget.style.opacity=muted?'.5':'1'};
  let previous=performance.now();function frame(now){const dt=Math.min((now-previous)/1000,.04);previous=now;update(dt);render(now);requestAnimationFrame(frame)}requestAnimationFrame(frame);
})();
