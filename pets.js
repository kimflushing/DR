/* pets.js — 키우는 펫: 시간이 지나면 배고파지고, 자라고, 가끔 선물을 가져와요
   index.html 맨 아래, 다른 script 줄들 아래에 이 한 줄을 넣어 주세요:
   <script src="./pets.js"></script>                                                   */
(function(){
const SP=[{k:'dog',n:'개',e:['🐶','🐕'],snd:'멍멍!'},{k:'cat',n:'고양이',e:['🐱','🐈'],snd:'냐옹~'},{k:'chick',n:'병아리',e:['🥚','🐣','🐥','🐔'],snd:'삐약!'},{k:'rabbit',n:'토끼',e:['🐰','🐇'],snd:'킁킁!'}];
const GG=[['acorn','🌰','도토리','c'],['leaf','🍃','나뭇잎','c'],['shell','🐚','조개껍데기','c'],['petal','🌸','꽃잎','c'],['apple','🍎','빨간 사과','c'],
 ['clover','🍀','네잎클로버','r'],['star','⭐','별 조각','r'],['letter','💌','작은 편지','r'],['orb','🔮','반짝이 구슬','r'],['rainbow','🌈','무지개 조각','s'],['crown','👑','작은 왕관','s']];
const SG={dog:[['bone','🦴','뼈다귀','c'],['ball','🎾','테니스공','c']],cat:[['fish','🐟','작은 생선','c'],['yarn','🧶','털실 뭉치','c']],chick:[['seed','🌱','새싹','c'],['egg','🥚','반짝 알','r']],rabbit:[['carrot','🥕','당근','c'],['berry','🍓','딸기','c']]};
const HOUR=3600e3;
let SAY='',NOMETA=false,TM=0,lastPat=0;
const xpFor=l=>l*(l-1)*10,lvl=xp=>{let l=1;while(l<10&&xp>=xpFor(l+1))l++;return l;};
const clamp=v=>Math.max(0,Math.min(100,v));
function meta(p){if(p._m)return p._m;let m=p.meta;
 if(!m||typeof m!=='object'){try{m=JSON.parse(localStorage.getItem('pm_'+S.me.id+'_'+p.kind)||'null');}catch(e){m=null;}}
 if(!m||typeof m!=='object')m={t:Date.now(),xp:0,slp:0,gr:Date.now()+2*HOUR,gifts:{}};
 m.gifts=m.gifts||{};m.xp=+m.xp||0;m.t=+m.t||Date.now();m.gr=+m.gr||Date.now()+2*HOUR;m.slp=+m.slp||0;p._m=m;return m;}
/* 시간이 지난 만큼 배고파지고 졸려져요 */
function tick(p){const m=meta(p),now=Date.now(),h=Math.min(48,Math.max(0,(now-m.t)/HOUR));if(h<=0)return;
 if(m.slp>0){p.energy=Math.min(100,p.energy+18*h);p.food=p.food-2.5*h;if(p.energy>=100)m.slp=0;}
 else{p.food=p.food-5*h;p.energy=p.energy-3*h;}
 p.love=p.love-(p.food<=0?3:p.food<25?1:.3)*h;p.food=clamp(p.food);p.energy=clamp(p.energy);p.love=clamp(p.love);m.t=now;}
function PET(k){let p=S.pets[k];if(!p)p=S.pets[k]={user_id:S.me.id,kind:k,name:'',love:30,food:60,energy:70};
 p.love=+p.love;p.food=+p.food;p.energy=+p.energy;tick(p);return p;}
async function save(p){const m=meta(p),row={user_id:S.me.id,kind:p.kind,name:p.name||'',love:Math.round(p.love),food:Math.round(p.food),energy:Math.round(p.energy)};
 try{localStorage.setItem('pm_'+S.me.id+'_'+p.kind,JSON.stringify(m));}catch(e){}
 let r;if(!NOMETA){r=await sb.from('pets').upsert({...row,meta:m},{onConflict:'user_id,kind'});if(r.error&&/meta/i.test(r.error.message)){NOMETA=true;r=await sb.from('pets').upsert(row,{onConflict:'user_id,kind'});}}
 else r=await sb.from('pets').upsert(row,{onConflict:'user_id,kind'});
 if(r&&r.error)ts('펫을 저장하지 못했어요');}
const giftReady=p=>{const m=meta(p);return !(m.slp>0)&&Date.now()>=m.gr&&p.love>=40&&p.food>=25;};
function stage(sp,lv){const nm=lv<3?'아기':lv<6?'어린이':lv<9?'청소년':'어른';
 const e=sp.k==='chick'?(lv<2?sp.e[0]:lv<3?sp.e[1]:lv<8?sp.e[2]:sp.e[3]):(lv<6?sp.e[0]:sp.e[1]);return {nm:sp.k==='chick'&&lv<2?'알':nm,e};}
function mood(sp,p,m){if(m.slp>0)return 'zZz… 쿨쿨 자고 있어요';if(p.food<20)return '배고파요… 밥 주세요';if(p.energy<20)return '너무 졸려요';if(p.love<25)return '외로워요… 놀아 주세요';return sp.snd;}
const bar=(l,v)=>`<div class="t" style="display:flex;justify-content:space-between"><span>${l}</span><span>${Math.round(v)}</span></div><div style="height:9px;border-radius:5px;background:var(--soft);margin-bottom:6px"><div style="height:9px;border-radius:5px;background:${v<25?'#E5484D':'var(--acc)'};width:${Math.round(v)}%;transition:width .5s"></div></div>`;
function box(){const sp=SP[S.pk],p=PET(sp.k),m=meta(p),lv=lvl(m.xp),st=stage(sp,lv),sl=m.slp>0,nx=lv<10?xpFor(lv+1):0,cur=xpFor(lv),pr=lv>=10?100:Math.round((m.xp-cur)/(nx-cur)*100);
 const all=[...GG,...(SG[sp.k]||[])],got=all.filter(g=>m.gifts[g[0]]),ready=giftReady(p);
 return `<div style="text-align:center"><style>@keyframes pbob{50%{transform:translateY(-8px)}}@keyframes ppulse{50%{transform:scale(1.04)}}</style>
 <div style="font-size:${52+lv*5}px;line-height:1.1;${sl?'opacity:.6;':'animation:pbob 2.2s ease-in-out infinite;'}">${sl?'😴':st.e}</div>
 <div style="margin-top:4px"><b>${esc(p.name||'이름 없음')}</b> <span class="t">Lv ${lv} · ${st.nm}</span></div>
 <div class="c t" style="display:inline-block;margin-top:6px">${esc(SAY||mood(sp,p,m))}</div></div>
 <div class="t" style="display:flex;justify-content:space-between"><span>성장</span><span>${lv>=10?'최고 레벨':pr+'%'}</span></div><div style="height:6px;border-radius:3px;background:var(--soft);margin-bottom:8px"><div style="height:6px;border-radius:3px;background:var(--acc);width:${pr}%"></div></div>
 ${bar('배부름',p.food)}${bar('기력',p.energy)}${bar('애정',p.love)}
 <div class="r"><button class="b p" onclick="petAct('feed')">밥주기</button><button class="b p" onclick="petAct('play')">놀아주기</button></div>
 <div class="r"><button class="b p" onclick="petAct('sleep')">${sl?'깨우기':'재우기'}</button><button class="b p" onclick="petAct('pat')">쓰다듬기</button></div>
 ${ready?'<button class="b p" style="animation:ppulse 1.2s ease-in-out infinite" onclick="petGift()">🎁 선물이 도착했어요! 받기</button>':`<div class="t" style="text-align:center">${Date.now()>=m.gr&&!sl?'기분이 좋아지면(밥을 먹고 애정이 높으면) 선물을 가져다줘요':'가끔 선물을 가져다줘요. 잘 돌봐 주세요'}</div>`}
 <div class="c"><div class="t" style="margin-bottom:6px">받은 선물 ${got.length}/${all.length}</div><div style="display:flex;flex-wrap:wrap;gap:6px">${got.map(g=>`<span class="c" style="padding:4px 10px;font-size:13px;background:var(--soft)">${g[1]} ${g[2]}${m.gifts[g[0]]>1?' ×'+m.gifts[g[0]]:''}</span>`).join('')||'<span class="t">아직 없어요</span>'}</div></div>`;}
function repaint(){const b=$('#petbox');if(!b){clearInterval(TM);return;}b.innerHTML=box();}
window.petModal=function(){clearInterval(TM);
 modal('펫',`<div class="r">${SP.map((x,i)=>`<button class="b ${S.pk===i?'p':''}" onclick="petSel(${i})">${x.e[x.k==='chick'?2:0]} ${x.n}</button>`).join('')}</div><div id="petbox" style="display:flex;flex-direction:column;gap:8px">${box()}</div>
 <div class="r"><input id="pn" class="in" placeholder="이름 지어주기"><button class="b" style="flex:0 0 auto" onclick="nameIt()">이름 짓기</button></div>`);
 TM=setInterval(repaint,15000);hook();};
window.petSel=function(i){S.pk=i;SAY='';petModal();};
window.petAct=function(a){const sp=SP[S.pk],p=PET(sp.k),m=meta(p),sl=m.slp>0,now=Date.now(),old=lvl(m.xp);
 const gain=n=>{m.xp+=n;const nl=lvl(m.xp);if(nl>old)ts((p.name||sp.n)+' 레벨 '+nl+'! 쑥쑥 자라고 있어요');};
 if(a==='feed'){if(sl)SAY='쿨쿨… 자는 중이에요';else if(p.food>=95)SAY='배불러요!';else{p.food=clamp(p.food+28);p.love=clamp(p.love+2);gain(4);SAY=sp.snd+' 냠냠!';}}
 else if(a==='play'){if(sl)SAY='쿨쿨… 자는 중이에요';else if(p.energy<15)SAY='너무 피곤해요… 조금 재워 주세요';else{p.love=clamp(p.love+10);p.energy=clamp(p.energy-12);p.food=clamp(p.food-6);gain(8);SAY=sp.snd+' 신나요!';}}
 else if(a==='sleep'){if(sl){m.slp=0;SAY='잘 잤어요!';}else if(p.energy>=90)SAY='아직 안 졸려요';else{m.slp=now;SAY='새근새근… 자는 동안 기력이 차올라요';}}
 else if(a==='pat'){if(sl)SAY='쿨쿨…';else{p.love=clamp(p.love+4);if(now-lastPat>8000)gain(2);lastPat=now;SAY=sp.snd+' ♡';}}
 save(p);repaint();hook();};
window.petGift=function(){const sp=SP[S.pk],p=PET(sp.k),m=meta(p);if(!giftReady(p))return ts('아직 선물이 준비되지 않았어요');
 const r=Math.random(),tier=r<.72?'c':r<.95?'r':'s',pool=[...GG,...(SG[sp.k]||[])].filter(g=>g[3]===tier),g=pool[Math.floor(Math.random()*pool.length)];
 m.gifts[g[0]]=(m.gifts[g[0]]||0)+1;const old=lvl(m.xp);m.xp+=5;if(lvl(m.xp)>old)ts((p.name||sp.n)+' 레벨 '+lvl(m.xp)+'!');
 m.gr=Date.now()+(3+Math.random()*5)*HOUR;SAY='선물을 가져왔어요: '+g[1]+' '+g[2]+(tier==='s'?' ✨ 아주 특별해요!':tier==='r'?' (희귀!)':'');
 if(tier==='s')ts('우와! 아주 특별한 선물이에요');save(p);repaint();hook();};
window.nameIt=function(){const v=$('#pn').value.trim();if(!v)return ts('이름을 입력해 주세요');const p=PET(SP[S.pk].k);p.name=v;SAY=v+'! 좋아요';save(p);repaint();ts('이름을 지어줬어요');};
window.savePet=save;
/* 돌봐야 할 때 🐾 버튼에 빨간 점 */
function need(){return SP.some(s=>{const p=S.pets&&S.pets[s.k];if(!p||!S.me)return false;PET(s.k);return p.food<25||giftReady(p);});}
function hook(){const b=document.querySelector('button[aria-label="펫"]');if(!b)return;let d=b.querySelector('i[data-pd]');const n=need();
 if(n&&!d)b.insertAdjacentHTML('beforeend','<i class="dot on" data-pd="1" style="top:4px;right:4px"></i>');else if(!n&&d)d.remove();}
const _r=window.render;
if(typeof _r==='function')window.render=function(){_r();try{hook();}catch(e){}};
try{const app=document.getElementById('app');if(app)new MutationObserver(()=>{try{hook();}catch(e){}}).observe(app,{childList:true,subtree:true});}catch(e){}
setInterval(()=>{try{hook();}catch(e){}},60000);
window.__pets={tick,PET,lvl,xpFor,giftReady};
})();
