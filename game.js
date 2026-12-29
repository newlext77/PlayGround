const cv=document.getElementById('c'),X=cv.getContext('2d');
X.imageSmoothingEnabled=false;
const W=960,H=540,key={};let scaleX=1,scaleY=1;
const rooms={start:{name:'КРАЙ ПЕРВОГО ПУТИ',bg:'#15182a',walls:[[0,0,960,80],[0,460,960,80],[0,80,80,380],[880,80,80,380]],portals:{down:'cross'}},cross:{name:'ПРИХОД ТИХИХ СТРАХОВ',bg:'#11152a',walls:[[0,0,960,80],[0,460,960,80],[0,80,80,380],[880,80,80,380]],portals:{left:'archive',right:'foundry',up:'start'}},archive:{name:'АРХИВ ПЫЛИ',bg:'#1b1825',walls:[[0,0,960,80],[0,460,960,80],[0,80,80,380],[880,80,80,380]],portals:{right:'cross'}},foundry:{name:'ПЕЧЬ ЗАБЫТЫХ ИМЁН',bg:'#25181b',walls:[[0,0,960,80],[0,460,960,80],[0,80,80,380],[880,80,80,380]],portals:{left:'cross'}}};
let player={x:480,y:300,r:10,hp:20,max:20};let room='start',mode='explore',dialog=null,battle=null,step=0,mercy=0,resolve=0,flags={lamp:false,helmet:false,vesna:false};
function load(){try{let s=JSON.parse(localStorage.getItem('underlayer-save'));if(s){room=s.room||room;player.x=s.x||480;player.y=s.y||300;mercy=s.mercy||0;resolve=s.resolve||0;flags=s.flags||flags}}catch(e){}}load();
function save(){localStorage.setItem('underlayer-save',JSON.stringify({room,x:player.x,y:player.y,mercy,resolve,flags}))}
function rectHit(a,b){return a.x-a.r<b.x+b.w&&a.x+a.r>b.x&&a.y-a.r<b.y+b.h&&a.y+a.r>b.y}
function blocked(x,y){let r=rooms[room];for(let w of r.walls)if(x+player.r>w[0]&&x-player.r<w[0]+w[2]&&y+player.r>w[1]&&y-player.r<w[1]+w[3])return true;return false}
let npcs={start:[{x:480,y:210,n:'ТАЙН',c:'#62d6d0',txt:['«Падший не хочет умирать. Он хочет, чтобы его вспомнили.»','«За этой дверью все носят маски. Но маски тоже могут говорить.»','У ТАЙНА за спиной мерцает разбитая звезда.']},{x:300,y:350,n:'ЛАМПИОН',c:'#f0d789',txt:['«Я сторож первой песчинки. Ты не путник — ты трещина.»','[Лампион протягивает лампу из тёмного стекла.]'],gift:'lamp'}],cross:[{x:330,y:260,n:'ВЕСНА',c:'#b6e89a',txt:['«Мой голос здесь слабый. Я прошу не за себя — за печь.»','«Возьми мою клятву: люди могут быть теплом, а не пожаром.»'],gift:'vesna'},{x:660,y:330,n:'СКОРОЛОМ',c:'#ef8c75',txt:['«ЕСТЬ ТОЛЬКО ДВА ПУТИ: ВЗЛОМАТЬ ИЛИ ПОЛОМАТЬСЯ!»'],enemy:true}],archive:[{x:480,y:260,n:'ШЁПЕТ',c:'#9ba8ff',txt:['«Всё живое оставляет копию. Воспоминания — просто копии с ошибками.»','ШЁПЕТ показывает запись: на ней твоя рука, но не твое лицо.'],gift:'helmet'}],foundry:[{x:480,y:260,n:'КУЗО',c:'#ffb45c',txt:['«Я знаю, что из тебя сделали. Не знаю, почему ты вернулся.»','Сердце печи отзывается тихим ударом.'],boss:true}]};
function startDialog(n){dialog={npc:n,at:0};}
function interact(){if(mode==='battle')return;
let list=npcs[room]||[];for(let n of list)if(Math.hypot(player.x-n.x,player.y-n.y)<78){startDialog(n);return}
if(room==='cross'&&player.x>430&&player.x<530&&player.y<150){doorText()}
}
function doorText(){dialog={npc:{n:'ПЕЧАТЬ ПОДСЛОЯ',c:'#ddd',txt:['«Чтобы открыть сердце Подслоя, нужен не ключ. Нужно решение.»','Перед печатью лежат три нити: память, милосердие, решимость.']},at:0}}
const ds=['WASD / СТРЕЛКИ — ходить','ENTER / Z — выбрать','X — назад','ESC — сбросить сохранение'];
function drawText(t,x,y,size=22,color='#fff',align='left'){X.font=size+'px monospace';X.textAlign=align;X.fillStyle=color;X.fillText(t,x,y)}
function talkBox(){let d=dialog,n=d.npc;X.fillStyle='#f7f7f7';X.fillRect(110,390,740,110);X.fillStyle='#111';X.fillRect(118,398,724,94);X.fillStyle=n.c||'#fff';drawText(n.n,140,424,20,n.c);X.fillStyle='#fff';drawText(d.npc.txt[d.at]||'',140,456,19,'#fff');drawText('Z',815,486,16,'#999')}
function updateExplore(){let dx=0,dy=0;if(key.ArrowLeft||key.a)dx--;if(key.ArrowRight||key.d)dx++;if(key.ArrowUp||key.w)dy--;if(key.ArrowDown||key.s)dy++;
if(dx||dy){let s=3.2,nx=player.x+dx*s,ny=player.y+dy*s;if(!blocked(nx,player.y))player.x=nx;if(!blocked(player.x,ny))player.y=ny}
let r=rooms[room];for(let [dir,next] of Object.entries(r.portals)){let go=(dir==='up'&&player.y<95)||(dir==='down'&&player.y>445)||(dir==='left'&&player.x<95)||(dir==='right'&&player.x>865);if(go){room=next;player.x=dir==='left'?820:dir==='right'?140:480;player.y=dir==='up'?430:dir==='down'?105:player.y;save();break}}
}
function drawWorld(){let r=rooms[room];X.fillStyle=r.bg;X.fillRect(0,0,W,H);X.fillStyle='#20243a';for(let i=0;i<30;i++)X.fillRect((i*137+step*0.2)%960,75+(i*73)%380,3,3);
X.fillStyle='#303552';for(let w of r.walls)X.fillRect(w[0],w[1],w[2],w[3]);
// floor details
X.strokeStyle='#2a2e48';X.lineWidth=2;for(let i=80;i<880;i+=80){X.beginPath();X.moveTo(i,80);X.lineTo(i,460);X.stroke()}for(let i=80;i<460;i+=76){X.beginPath();X.moveTo(80,i);X.lineTo(880,i);X.stroke()}
X.fillStyle='#505679';X.fillRect(438,78,84,12);drawText(r.name,480,55,18,'#aeb4d1','center');
for(let n of npcs[room]||[]){X.fillStyle=n.c;X.fillRect(n.x-10,n.y-15,20,30);X.fillStyle='#fff';X.fillRect(n.x-5,n.y-10,3,3);X.fillRect(n.x+4,n.y-10,3,3);drawText(n.n,n.x,n.y+34,13,n.c,'center')}
// hero
X.fillStyle='#6f95ff';X.fillRect(player.x-10,player.y-12,20,24);X.fillStyle='#b9caff';X.fillRect(player.x-7,player.y-9,14,8);X.fillStyle='#101527';X.fillRect(player.x-5,player.y-6,3,3);X.fillRect(player.x+3,player.y-6,3,3);
}
function startBattle(n){mode='battle';battle={name:n.n,enemyHP:n.boss?48:28,max:n.boss?48:28,enemy:n,turn:0,menu:0,text:n.boss?'КУЗО блокирует путь к сердцу.':'Схватка началась.',bullets:[],t:0};player.hp=player.max}
function drawBattle(){X.fillStyle='#080910';X.fillRect(0,0,W,H);drawText('ВСТРЕЧА: '+battle.name,480,55,20,'#fff','center');X.fillStyle='#7de3cf';X.fillRect(70,86,820,4);X.fillStyle='#222740';X.fillRect(70,112,820,250);X.strokeStyle='#f3f3f3';X.lineWidth=5;X.strokeRect(70,112,820,250);
// enemy
let c=battle.enemy.c||'#ff9c69';X.fillStyle=c;X.fillRect(440,145,80,70);X.fillStyle='#191a24';X.fillRect(458,165,12,8);X.fillRect(491,165,12,8);X.fillStyle='#fff';X.fillRect(470,195,20,5);drawText(battle.name,480,238,20,c,'center');
// player
X.fillStyle='#76a1ff';X.fillRect(player.x-10,310-player.y*0.01,20,24);
// box bullets
for(let b of battle.bullets){X.fillStyle=b.c||'#ff5e78';X.fillRect(b.x,b.y,b.s,b.s)}
X.fillStyle='#111';X.fillRect(105,375,750,95);X.strokeStyle='#eee';X.strokeRect(105,375,750,95);drawText(battle.text,125,408,17,'#fff');
let opts=[['ПОГОВОРИТЬ',100],['УТЕШИТЬ',330],['ПОЩАДИТЬ',560],['БЕЖАТЬ',790]];opts.forEach((o,i)=>{drawText(o[0],o[1],490,18,i===battle.menu?'#ffe66d':'#fff','center')});drawText('HP '+player.hp+' / '+player.max,480,525,16,'#75e56f','center')}
function battleAction(){let i=battle.menu;if(i===0){battle.text='Ты говоришь о том, кто помогал тебе по дороге.';resolve++;if(battle.enemy.boss){battle.text='КУЗО слушает и опускает щит.';battle.enemyHP-=8}else battle.enemyHP-=2}
if(i===1){battle.text='Ты протягиваешь маску, под которой видно не лицо, а глаза.';mercy++;battle.enemyHP-=battle.enemy.boss?5:10}
if(i===2){battle.text='Ты прекращаешь бой и оставляешь врагу выход.';mercy+=2;battle.enemyHP=0}
if(i===3){battle.text='Ты разбегаешься из-под огня и находишь шрам на стене.';resolve++}
if(battle.enemyHP<=0){winBattle()}else enemyTurn()}
function winBattle(){mode='explore';dialog={npc:{n:battle.enemy.n,c:battle.enemy.c,txt:[battle.enemy.boss?(resolve>mercy?'КУЗО уступает: «Решимость прошла проверку. Вперёд.»':'КУЗО кивает: «Память сильнее пламени. Вперёд.»'):'Противник отступает. В Подслое становится немного спокойнее.']},at:0};if(battle.enemy.boss)flags.helmet=true;save()}
function enemyTurn(){battle.turn++;battle.text='Время опасности: увернись!';battle.phase=400;battle.bullets=[];for(let i=0;i<12;i++)battle.bullets.push({x:180+i*55,y:120+(i%3)*62,s:12,c:i%2?'#ff6b78':'#76c4ff'});}
function updateBattle(){if(!battle.phase)return;battle.phase--;for(let b of battle.bullets){b.y+=2.4;if(b.y>365)b.y=120}
let bx=480,by=300;for(let b of battle.bullets)if(player.x>=(b.x-10)&&player.x<=b.x+b.s+10&&player.y>=b.y&&player.y<=b.y+b.s){player.hp-=1;b.y=120}
if(player.hp<=0){battle.phase=0;player.hp=player.max;battle.text='Ты выпадаешь из поля боя, но Подслой даёт ещё шанс.'}
if(battle.phase===0){battle.bullets=[];battle.text='Твой ход.'}}
function menuInput(){if(!dialog)return;if(key.Enter||key.enter){dialog.at++;if(dialog.at>=dialog.npc.txt.length){let n=dialog.npc;if(n.gift&&!flags[n.gift]){flags[n.gift]=true;mercy++;save()}dialog=null}else{};key.Enter=false;key.enter=false}}
addEventListener('keydown',e=>{key[e.key]=true;if(e.key==='Enter'||e.key==='z'||e.key==='Z')key.enter=true;if(e.key==='Escape'){localStorage.removeItem('underlayer-save');location.reload()}});addEventListener('keyup',e=>{key[e.key]=false});
for(let b of document.querySelectorAll('[data-key]')){let k=b.dataset.key;function on(e){e.preventEvent;key[k]=true;if(k==='Enter')key.enter=true;if(k==='x')dialog=null}b.addEventListener('pointerdown',on);b.addEventListener('pointerup',()=>key[k]=false)}
let pressX=false;addEventListener('keydown',e=>{if(e.key==='x'||e.key==='X')dialog=null});
function loop(){step++;if(dialog){menuInput()}else if(mode==='explore'){updateExplore();if(key.enter){interact();key.enter=false}}else{if(key.enter){battleAction();key.enter=false}else if(key.ArrowLeft||key.a){battle.menu=(battle.menu+3)%4;key.ArrowLeft=false;key.a=false}else if(key.ArrowRight||key.d){battle.menu=(battle.menu+1)%4;key.ArrowRight=false;key.d=false}else if(key.ArrowUp||key.w){battle.menu=(battle.menu+3)%4}else if(key.ArrowDown||key.s){battle.menu=(battle.menu+1)%4}updateBattle();let n=0;if(key.ArrowLeft||key.a)player.x-=3;if(key.ArrowRight||key.d)player.x+=3;if(key.ArrowUp||key.w)player.y-=3;if(key.ArrowDown||key.s)player.y+=3}
X.clearRect(0,0,W,H);if(mode==='explore')drawWorld();else drawBattle();if(dialog)talkBox();if(mode==='explore')drawText(ds.join('   '),480,514,12,'#8d93ad','center');requestAnimationFrame(loop)}loop();
// start encounter on proximity
setInterval(()=>{if(mode==='explore'&&!dialog){for(let n of npcs[room]||[])if(n.enemy&&Math.hypot(player.x-n.x,player.y-n.y)<55)startBattle(n);if(npcs[room]&&npcs[room].some(n=>n.boss)&&room==='foundry'&&Math.hypot(player.x-480,player.y-260)<55){let boss=npcs.foundry[0];startBattle(boss)}}},150);
