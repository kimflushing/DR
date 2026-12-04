/* multi.js — 드림 상세에서 드림캐를 + 버튼으로 계속 추가 (3인관 이상)
   index.html 맨 아래, 다른 script 줄들 아래에 이 한 줄을 넣어 주세요:
   <script src="./multi.js"></script>                                                  */
(function(){
const SLOTS=['이름','설정','외모','기타'],MAXX=6;
const xc=it=>Math.min(MAXX,((it&&it.data&&it.data.nc)|0));
/* 드림 탭 목록: 드림주 · 드림캐 · (추가한 드림캐2, 드림캐3 …) · AU … */
function dTabs(it){const t=[['드림주',SLOTS],['드림캐',SLOTS]];for(let k=2;k<=xc(it)+1;k++)t.push(['드림캐'+k,SLOTS]);
 t.push(['AU'],['타임라인'],['관계도'],['호칭표'],['테마곡'],['커미션'],['댓글']);return t;}
Object.defineProperty(SEC,'dream',{configurable:true,enumerable:true,get(){
 const it=(S.view==='fitem'&&S.fi&&S.fi.kind==='dream')?S.fi:(S.cur&&S.cur.kind==='dream'?S.cur:null);return dTabs(it);}});
/* 관계도에 들어갈 사람들 */
function dNodesN(it){const s=(it.data&&it.data.sec)||{},g=(k,f)=>(s[k+'|이름']||'').trim()||f,N=[{id:'main',n:g('드림주','드림주')},{id:'dc',n:g('드림캐','드림캐')}];
 for(let k=2;k<=xc(it)+1;k++)N.push({id:'dc'+k,n:g('드림캐'+k,'드림캐'+k)});return N.map(x=>({...x,al:[x.n]}));}
window.dreamRel=function(it,ro){const N=dNodesN(it),ids=N.map(x=>x.id),R=itemRelData(it).filter(r=>ids.includes(r.a)&&ids.includes(r.b)),g=relGraphN(N,R,(it.data||{}).call);
 const opt=sel=>N.map(x=>`<option value="${x.id}"${x.id===sel?' selected':''}>${esc(x.n)}</option>`).join('');
 return g.svg+relTools(N.map(x=>x.n).join(' × ')+' 관계도')+(R.length?g.rows.map(r=>relRow(r,ro?'':'itemRelDel')).join(''):'<div class="t">'+(ro?'아직 비어 있어요':'아직 관계가 없어요')+'</div>')+
 (ro?'':`<div class="c" style="display:flex;flex-direction:column;gap:8px"><select id="ia" class="in" style="background:var(--soft)">${opt('main')}</select><select id="ib" class="in" style="background:var(--soft)">${opt('dc')}</select><input id="il" class="in" style="background:var(--soft)" placeholder="관계 (예: 연인, 소꿉친구, 라이벌)">${dirSel('위 칸','아래 칸')}<button class="b p" onclick="itemRelAdd()">+ 관계 추가</button></div><div class="t">누구와 누구의 관계인지 두 칸에서 고르면 돼요. 드림캐를 + 로 더 추가하면 3인관도 그릴 수 있어요. 단방향을 고르면 한쪽 마음만 이어요.</div>`);};
/* + 버튼 */
window.addDc=async function(){const it=S.cur;if(!it||it.kind!=='dream')return;if(xc(it)>=MAXX)return ts('드림캐는 최대 '+(MAXX+1)+'명까지 만들 수 있어요');
 await saveData(true);const d=structuredClone(it.data||{});d.nc=xc(it)+1;
 const {error}=await sb.from('items').update({data:d}).eq('id',it.id);if(error)return ts('추가하지 못했어요');
 it.data=d;S.tab=d.nc+1;render();ts('드림캐'+(d.nc+1)+'를 추가했어요. 이름과 설정을 적어 보세요');};
window.delDc=async function(){const it=S.cur,nc=xc(it);if(!nc)return;const nm='드림캐'+(nc+1),id='dc'+(nc+1);
 if(!confirm(nm+' 정보를 삭제할까요? 이 드림캐가 들어간 관계도 함께 지워져요.'))return;
 const d=structuredClone(it.data||{});d.nc=nc-1;if(d.sec)Object.keys(d.sec).forEach(k=>{if(k.startsWith(nm+'|'))delete d.sec[k];});
 d.rel=(d.rel||[]).filter(r=>r.a!==id&&r.b!==id);
 const {error}=await sb.from('items').update({data:d}).eq('id',it.id);if(error)return ts('삭제하지 못했어요');
 it.data=d;S.tab=Math.min(S.tab,d.nc+1);render();ts('삭제했어요');};
function hook(){if(S.view!=='detail'||!S.cur||S.cur.kind!=='dream')return;const mn=document.querySelector('#app .mn');if(!mn)return;
 const tabs=mn.querySelector('.tabs');if(!tabs)return;
 if(!tabs.querySelector('#add-dc')&&xc(S.cur)<MAXX){const L=[...tabs.children].filter(b=>/^드림캐\d*$/.test(b.textContent.trim())),last=L[L.length-1];
  if(last)last.insertAdjacentHTML('afterend','<button id="add-dc" class="b" aria-label="드림캐 추가" style="flex:0 0 auto;padding:0 14px;font-weight:700" onclick="addDc()">+</button>');}
 const nc=xc(S.cur),cur=SEC.dream[S.tab];
 if(nc&&cur&&cur[0]==='드림캐'+(nc+1)&&!mn.querySelector('#del-dc'))mn.insertAdjacentHTML('beforeend','<button id="del-dc" class="b" onclick="delDc()">이 드림캐 삭제</button>');}
const _r=window.render;
if(typeof _r==='function')window.render=function(){_r();try{hook();}catch(e){}};
try{const app=document.getElementById('app');if(app)new MutationObserver(()=>{try{hook();}catch(e){}}).observe(app,{childList:true,subtree:true});}catch(e){}
try{hook();}catch(e){}
})();
