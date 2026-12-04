/* 드림 아카이브 패치: A/B/C 관계도 · 외부/친구 캐릭터 · 관리자 표시 · 배너 움직임
   index.html 맨 아래 <script src="./agora.js"></script> 다음 줄에 <script src="./patch.js"></script> 추가 */
(()=>{
const st=document.createElement('style');
st.textContent=`.adm{display:inline-block;background:var(--acc);color:var(--oa);font-size:10px;font-weight:700;border-radius:8px;padding:1px 6px;margin-left:4px;vertical-align:middle}
.fx{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:3}
.fx i{position:absolute;top:-10%;font-style:normal;animation:fxf linear infinite}
.fx i.fxc{background:rgba(255,255,255,.85);border-radius:30px;filter:blur(1px);animation-name:fxc}
.fx i.fxt{animation-name:fxt}
@keyframes fxf{to{top:105%;transform:translateX(var(--dx,0)) rotate(var(--rt,0deg))}}
@keyframes fxc{from{left:-40%}to{left:110%}}
@keyframes fxt{0%,100%{opacity:.1}50%{opacity:1}}
.fxs{position:absolute;right:-30px;top:-30px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,#FFE680 0 30%,rgba(255,200,80,.5) 31% 55%,transparent 70%);animation:fxp 3s ease-in-out infinite alternate}
.fxs::before{content:'';position:absolute;inset:-40px;border-radius:50%;background:repeating-conic-gradient(rgba(255,220,100,.35) 0 8deg,transparent 8deg 24deg);-webkit-mask:radial-gradient(circle,#000 30%,transparent 70%);mask:radial-gradient(circle,#000 30%,transparent 70%);animation:fxr 20s linear infinite}
@keyframes fxp{to{transform:scale(1.15)}}@keyframes fxr{to{transform:rotate(360deg)}}
.fxw{position:absolute;left:0;right:0;bottom:0;height:24px;background-repeat:repeat-x;animation:fxwv 6s linear infinite}
@keyframes fxwv{to{background-position-x:100px}}`;
document.head.appendChild(st);

/* ---------- 배너 움직임 ---------- */
const FXL=[['','없음'],['flower','🌸 꽃'],['sea','🌊 바다'],['sun','☀️ 해'],['cloud','☁️ 구름'],['rain','🌧 비'],['snow','❄️ 눈'],['star','⭐ 별']];
const rnd=(a,b)=>a+Math.random()*(b-a);
function fxHtml(k){if(!k)return '';let h='';const n=(c,f)=>{for(let q=0;q<c;q++)h+=f();};
 const d=()=>`left:${rnd(0,95)}%;animation-delay:-${rnd(0,10)}s`;
 if(k==='flower')n(10,()=>`<i style="${d()};font-size:${rnd(12,18)}px;--dx:${rnd(-30,30)}px;--rt:${rnd(180,540)}deg;animation-duration:${rnd(5,9)}s">🌸</i>`);
 if(k==='snow')n(18,()=>{const s=rnd(3,6);return `<i style="${d()};width:${s}px;height:${s}px;border-radius:50%;background:#fff;opacity:.9;--dx:${rnd(-20,20)}px;animation-duration:${rnd(4,8)}s"></i>`;});
 if(k==='rain')n(22,()=>`<i style="${d()};width:1.5px;height:14px;background:rgba(110,160,220,.75);--dx:-10px;animation-duration:${rnd(.6,1.1)}s"></i>`);
 if(k==='cloud')n(3,()=>{const w=rnd(60,100);return `<i class="fxc" style="top:${rnd(5,55)}%;width:${w}px;height:${w*.32}px;animation-duration:${rnd(14,26)}s;animation-delay:-${rnd(0,20)}s"></i>`;});
 if(k==='star')n(20,()=>`<i class="fxt" style="${d()};top:${rnd(0,90)}%;width:3px;height:3px;border-radius:50%;background:#FFF3B0;animation-duration:${rnd(1.5,4)}s"></i>`);
 if(k==='sun')h='<div class="fxs"></div>';
 if(k==='sea'){const w=(c,o)=>`<div class="fxw" style="background-image:${svgBg(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="24" viewBox="0 0 100 24"><path d="M0 12Q25 0 50 12T100 12V24H0Z" fill="${c}"/></svg>`)};animation-duration:${o}s"></div>`;h=w('rgba(120,190,235,.5)',9)+w('rgba(60,140,210,.55)',5);}
 return `<div class="fx">${h}</div>`;}
S.fx=localStorage.getItem('fx')||'';S.fxSel='';
window.pickFx=k=>{S.fxSel=k;document.querySelectorAll('.fxb').forEach(b=>b.classList.toggle('p',b.dataset.k===k));};

/* ---------- 관계도: A/B/C + 외부 · 친구 캐릭터 ---------- */
if(!SEC.dream.some(x=>x[0]==='C'))SEC.dream.splice(2,0,['C',['이름','설정','외모','기타']]);
if(!ALK.includes('C|이름'))ALK.push('C|이름');
const TL={'드림주':'A','드림캐':'B'};
const dNodes2=it=>{const s=(it.data&&it.data.sec)||{},g=(k,f)=>(s[k+'|이름']||'').trim()||f,L=[{id:'main',n:g('드림주','A')},{id:'dc',n:g('드림캐','B')}],c=(s['C|이름']||'').trim();if(c)L.push({id:'c',n:c});return L;};
const extNodes=it=>((it.data||{}).ext||[]).map(e=>({id:e.id,n:e.n,al:[e.n]}));
const nodeOf2=(id,it,pool)=>{const e=((it.data||{}).ext||[]).find(x=>x.id===id);return e?{id,n:e.n,al:[e.n]}:nodeOf(id,it,pool);};
const extBar=it=>{const E=(it.data||{}).ext||[];return `<div class="tabs">${E.map(e=>`<button class="b s" onclick="extDel('${e.id}')">${esc(e.n)}${e.f?' (친구)':''} ✕</button>`).join('')}</div><button class="b" onclick="extModal()">+ 캐릭터 추가 (프로필 없음 · 친구 자캐)</button>`;};
window.extModal=()=>modal('캐릭터 추가',`<div class="t">프로필이 없는 캐릭터는 이름만 적어요</div><input id="xn" class="in" placeholder="캐릭터 이름"><button class="b p" onclick="extAdd()">이름으로 추가</button><div class="t">친구의 공개 드림 · 자캐</div><div class="r" style="flex-wrap:wrap">${S.friends.map(f=>`<button class="b" onclick="extFriend('${f.id}')">${esc(f.nickname)}</button>`).join('')||'<span class="t">친구가 없어요</span>'}</div><div id="xfi" class="g2"></div>`);
window.extFriend=async fid=>{S.xf=(await sb.from('items').select('id,name,kind').eq('owner',fid).eq('is_public',true)).data||[];$('#xfi').innerHTML=S.xf.map(i=>`<button class="b" onclick="extAdd('${i.id}')">${esc(i.name)}</button>`).join('')||'<div class="t">공개한 항목이 없어요</div>';};
async function extSave(d){const it=S.cur,{error}=await sb.from('items').update({data:d}).eq('id',it.id);if(error)return ts('저장하지 못했어요');it.data=d;closeModal();render();}
window.extAdd=id=>{const d=structuredClone(S.cur.data||{});d.ext=d.ext||[];
 if(id){const o=(S.xf||[]).find(x=>x.id===id);if(!o)return;if(d.ext.some(x=>x.id===id))return ts('이미 있어요');d.ext.push({id,n:o.name,f:1});}
 else{const n=$('#xn').value.trim();if(!n)return ts('이름을 입력해 주세요');d.ext.push({id:'x'+Date.now().toString(36),n});}
 extSave(d);};
window.extDel=id=>{const it=S.cur,d=structuredClone(it.data||{});d.ext=(d.ext||[]).filter(e=>e.id!==id);d.rel=(d.rel||[]).filter(r=>(r.a||it.id)!==id&&(r.b||r.to)!==id);extSave(d);};

window.dreamRel=function(it,ro){const N=[...dNodes2(it),...extNodes(it)],ids=N.map(x=>x.id),R=itemRelData(it).filter(r=>ids.includes(r.a)&&ids.includes(r.b)),g=relGraphN(N,R,(it.data||{}).call),op=sel=>N.map((x,i)=>`<option value="${x.id}"${i===sel?' selected':''}>${esc(x.n)}</option>`).join('');
 return g.svg+relTools(N[0].n+' × '+N[1].n+' 관계도')+(R.length?g.rows.map(r=>relRow(r,ro?'':'itemRelDel')).join(''):'<div class="t">'+(ro?'아직 비어 있어요':'아직 관계가 없어요')+'</div>')+(ro?'':extBar(it)+`<div class="c" style="display:flex;flex-direction:column;gap:8px"><select id="ia" class="in" style="background:var(--soft)">${op(0)}</select><select id="ib" class="in" style="background:var(--soft)">${op(1)}</select><input id="il" class="in" style="background:var(--soft)" placeholder="관계 (예: 연인, 친구, 라이벌)">${dirSel('위 칸','아래 칸')}<button class="b p" onclick="itemRelAdd()">+ 관계 추가</button></div><div class="t">A·B는 각 탭의 이름칸에 적은 이름이 나와요. 세 번째 캐릭터는 C 탭에 이름을 적으면 생기고, 프로필 없는 캐릭터나 친구 캐릭터는 위 버튼으로 추가해요.</div>`);};

window.itemRel=function(it){const E=extNodes(it),R=itemRelData(it),nm=id=>id===it.id?it.name:((S.items.find(x=>x.id===id)||{}).name||''),ids=[it.id];
 R.forEach(r=>[r.a,r.b].forEach(x=>{if(x&&!ids.includes(x)&&(nm(x)||E.some(e=>e.id===x)))ids.push(x);}));E.forEach(e=>{if(!ids.includes(e.id))ids.push(e.id);});callIds(it,S.items).forEach(x=>{if(!ids.includes(x))ids.push(x);});
 const g=relGraphN(ids.map(id=>nodeOf2(id,it,S.items)),R,(it.data||{}).call),CD=[...S.items.map(o=>({id:o.id,n:o.name+(o.id===it.id?' (이 항목)':'')})),...E.map(e=>({id:e.id,n:e.n}))],opt=sel=>CD.map(o=>`<option value="${o.id}"${o.id===sel?' selected':''}>${esc(o.n)}</option>`).join('');
 return g.svg+relTools(it.name+' 관계도')+g.rows.map(r=>relRow(r,'itemRelDel')).join('')+extBar(it)+(CD.length>1?`<div class="c" style="display:flex;flex-direction:column;gap:8px"><select id="ia" class="in" style="background:var(--soft)">${opt(it.id)}</select><select id="ib" class="in" style="background:var(--soft)">${opt(CD.find(o=>o.id!==it.id).id)}</select><input id="il" class="in" style="background:var(--soft)" placeholder="관계 (예: 연인, 라이벌, 친구)">${dirSel('위 칸','아래 칸')}<button class="b p" onclick="itemRelAdd()">+ 관계 추가</button></div><div class="t">두 칸에서 누구와 누구의 관계인지 고르고, 단방향을 고르면 한쪽만 이어요 (예: 짝사랑).</div>`:'<div class="t">위 버튼으로 캐릭터를 추가하면 관계를 이을 수 있어요</div>');};

window.roRel=function(it){if(it.kind==='dream')return dreamRel(it,1);const R=itemRelData(it),pool=[...(S.fitems||[]),...S.items],ids=[it.id];extNodes(it).forEach(e=>ids.push(e.id));
 R.forEach(r=>[r.a,r.b].forEach(x=>{if(x&&!ids.includes(x))ids.push(x);}));callIds(it,pool).forEach(x=>{if(!ids.includes(x))ids.push(x);});
 const g=relGraphN(ids.map(id=>nodeOf2(id,it,pool)),R,(it.data||{}).call);return (R.length||ids.length>1)?g.svg+relTools(it.name+' 관계도')+g.rows.map(r=>relRow(r,'')).join(''):'<div class="t">아직 비어 있어요</div>';};

/* ---------- 관리자 표시 + 후처리 ---------- */
const ADMIN='폰소량',BADGE='<span class="adm">관리자</span>';
function decor(root){root.querySelectorAll('b').forEach(b=>{if(b.textContent.trim()===ADMIN&&!(b.nextElementSibling&&b.nextElementSibling.classList.contains('adm')))b.insertAdjacentHTML('afterend',BADGE);});
 root.querySelectorAll('div.t').forEach(d=>{if(d.textContent.trim()==='by '+ADMIN&&!d.querySelector('.adm'))d.insertAdjacentHTML('beforeend',BADGE);});}
function post(){const a=document.getElementById('app');if(!a)return;
 if(S.view==='detail'||S.view==='fitem'){const k=S.view==='detail'?S.cur:S.fi;if(k&&k.kind==='dream')a.querySelectorAll('.tabs .b').forEach(b=>{const t=b.textContent.trim();if(TL[t])b.textContent=TL[t];});}
 if(S.view==='profile'||S.view==='friend'){const im=a.querySelector('.mn .c .im'),fx=S.view==='profile'?S.fx:(S.fr&&S.fr.fx);if(im&&fx&&!im.querySelector('.fx'))im.insertAdjacentHTML('afterbegin',fxHtml(fx));}
 decor(a);}
const R0=window.render;
window.render=function(){R0();post();
 if(S.me&&!S._fxl){S._fxl=1;sb.from('profiles').select('fx').eq('id',S.me.id).single().then(r=>{if(r.data&&r.data.fx!=null&&r.data.fx!==S.fx){S.fx=r.data.fx;localStorage.setItem('fx',S.fx);if(S.view==='profile')window.render();}}).catch(()=>{});}};
new MutationObserver(()=>{const m=document.getElementById('modal');if(m)decor(m);}).observe(document.getElementById('modal'),{childList:true,subtree:true});

/* ---------- 프로필 꾸미기에 배너 움직임 선택 ---------- */
const PM0=window.profModal;
window.profModal=function(){PM0();S.fxSel=S.fx||'';const t=document.getElementById('pbio');
 if(t)t.insertAdjacentHTML('beforebegin',`<div class="c"><b>배너 움직임</b><div class="tabs" style="margin-top:8px">${FXL.map(x=>`<button class="b s fxb ${S.fxSel===x[0]?'p':''}" data-k="${x[0]}" onclick="pickFx('${x[0]}')">${x[1]}</button>`).join('')}</div><div class="t" style="margin-top:6px">프로필 배너 위에 움직이는 효과가 나와요</div></div>`);};
const SP0=window.saveProf;
window.saveProf=async function(){await SP0();if(document.getElementById('modal').innerHTML===''){S.fx=S.fxSel||'';localStorage.setItem('fx',S.fx);sb.from('profiles').update({fx:S.fx}).eq('id',S.me.id).then(()=>{},()=>{});window.render();}};

if(S.me)window.render();
})();
