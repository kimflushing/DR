/* agora.js — 익명 광장 (트친 · 드관 구하기 / 오시 자랑 / 커미션 추천 / 자유)
   index.html 맨 아래 </body> 앞에 이 한 줄을 넣어 주세요 (card.js 줄 아래):
   <script src="./agora.js"></script>                                                   */
(function(){
const BOARDS=[['all','전체'],['free','자유'],['mutual','트친 구해요'],['rel','드관 구해요'],['brag','오시 자랑'],['comm','커미션 추천']];
const BN=Object.fromEntries(BOARDS),WRITE=BOARDS.filter(b=>b[0]!=='all');
const REASONS=['욕설','비방·견제·저격','광고·도배','개인정보 노출','기타'];
const EMO=['❤️','👍','😂','🥹','😮','🎉'];
const C={reacts:[],replyTo:null,pickFor:null,board:'all',posts:[],more:false,view:'list',cur:null,cmts:[],nick:'',nickAt:null,admin:false,rep:[],ok:'',wb:'free'};
let host=null;
/* ---------- 랜덤 닉네임 ---------- */
const PAIRS=[['팬케이크','먹는'],['마카롱','굽는'],['딸기우유','마시는'],['도넛','나눠주는'],['쿠키','숨겨둔'],['푸딩','좋아하는'],['호떡','뒤집는'],['붕어빵','기다리는'],['아이스크림','녹여먹는'],['와플','굽는'],['샌드위치','싸 들고 가는'],['군고구마','품에 안은'],['솜사탕','타고 노는'],['초코우유','마시는'],['별빛','줍는'],['구름','타고 다니는'],['달빛','모으는'],['꽃잎','뿌리는'],['낙엽','쓸어 담는'],['눈송이','받아먹는'],['무지개','그리는'],['커피','내리는'],['책','읽는'],['편지','쓰는'],['리본','묶는'],['풍선','든'],['우산','쓴'],['목도리','두른'],['꿈','꾸는'],['낮잠','자는'],['춤','추는'],['노래','부르는'],['일기','쓰는'],['모래성','쌓는'],['조약돌','줍는'],['귤','까먹는'],['수박','나눠먹는'],['딸기','따는'],['케이크','자르는']];
const AN=['다람쥐','고양이','토끼','햄스터','오리','병아리','곰','수달','펭귄','여우','강아지','고슴도치','판다','알파카','부엉이','너구리','사슴','양','돌고래','라쿤','카피바라','물개','참새','두더지'];
const AD=['졸린','배고픈','신난','수줍은','느긋한','엉뚱한','포근한','심심한','씩씩한','꼼꼼한','새침한','든든한'];
const pick=a=>a[Math.floor(Math.random()*a.length)];
const rand=t=>{const p=pick(PAIRS);return (t>=3?pick(AD)+' ':'')+p[0]+' '+p[1]+' '+pick(AN);};
const relT=t=>{const d=Date.now()-new Date(t).getTime();if(d<60e3)return '방금';if(d<3600e3)return Math.floor(d/60e3)+'분 전';if(d<86400e3)return Math.floor(d/3600e3)+'시간 전';return new Date(t).toLocaleDateString('ko-KR');};
const imgUrl=p=>sb.storage.from('agora').getPublicUrl(p).data.publicUrl;
function agErr(e,soft){const m=(e&&e.message)||'',miss=/does not exist|schema cache|Could not find/i.test(m);
 if(miss)alert('광장 준비가 아직 안 됐어요 (setup4.sql을 실행해 주세요)\n\n실제 오류: '+((e&&e.code)||'')+' '+m);else ts(m||'문제가 생겼어요');
 if(!soft&&host&&(miss||/차단된 계정/.test(m)))agClose();return false;}
/* ---------- 열고 닫기 ---------- */
function ensureHost(){if(host)return;host=document.createElement('div');host.id='agora';host.style.cssText='position:absolute;inset:0;z-index:15;display:none;flex-direction:column';$('#frame').appendChild(host);}
window.agOpen=async function(){if(!S.me)return ts('로그인이 필요해요');ensureHost();
 host.style.background=$('#app').style.background;host.style.backgroundSize=$('#app').style.backgroundSize;host.style.display='flex';
 host.innerHTML='<div class="hd"><b style="font-size:18px">익명 광장</b></div><div class="mn"><div class="t">불러오는 중...</div></div>';
 if(!localStorage.getItem('ag_rules')){C.view='rules';agRender();return;}
 await agStart();};
window.agClose=function(){if(host){host.style.display='none';host.innerHTML='';}};
async function agStart(){if(!(await agNick()))return;await agLoad(true);}
window.agAgree=async function(){localStorage.setItem('ag_rules','1');await agStart();};
window.agRulesShow=function(){C.prevView=C.view;C.view='rules';agRender();};
async function agNick(){const {data,error}=await sb.rpc('ag_my_nick');if(error)return agErr(error);
 let r=data&&data[0];
 if(!r){for(let i=0;i<14;i++){const n=rand(i),res=await sb.rpc('ag_set_nick',{p_nick:n});if(res.error)return agErr(res.error);if(res.data==='ok'){r={nick:n,changed_at:new Date(Date.now()-25*3600e3).toISOString()};break;}}
  if(!r){ts('닉네임을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요');agClose();return false;}}
 C.nick=r.nick;C.nickAt=r.changed_at;const a=await sb.rpc('ag_is_admin');C.admin=a.data===true;return true;}
/* ---------- 목록 ---------- */
window.agLoad=async function(reset){if(reset){C.posts=[];C.more=false;}
 const before=reset||!C.posts.length?null:C.posts[C.posts.length-1].created_at;
 const {data,error}=await sb.rpc('ag_list',{p_board:C.board==='admin'?'all':C.board,p_limit:20,p_before:before});if(error)return agErr(error);
 C.posts=C.posts.concat(data||[]);C.more=(data||[]).length===20;C.view='list';agRender();};
window.agBoard=function(b){C.board=b;if(b==='admin')agAdmin();else agLoad(true);};
window.agBack=function(){C.view=C.board==='admin'?'admin':'list';if(C.view==='list'&&!C.posts.length)agLoad(true);else agRender();};
/* ---------- 글 ---------- */
window.agOpenPost=async function(id){const [a,b]=await Promise.all([sb.rpc('ag_get',{p_id:id}),sb.rpc('ag_comments_of',{p_post:id})]);
 if(a.error)return agErr(a.error,1);if(!a.data||!a.data[0])return ts('글을 불러오지 못했어요');C.cur=a.data[0];C.cmts=b.data||[];C.view='post';C.replyTo=C.pickFor=null;C.reacts=[];clearForm();await loadReacts();agRender();};
async function loadReacts(){const r=await sb.rpc('ag_reacts_of',{p_post:C.cur.post_id});if(r.error)return agErr(r.error,1);C.reacts=r.data||[];}
function clearForm(){const a=$('#agc'),b=$('#agcf');if(a)a.remove();if(b)b.remove();}
window.agWrite=function(){C.wb=['free','mutual','rel','brag','comm'].includes(C.board)?C.board:'free';C.view='write';agRender();};
async function agUpload(f){const small=await shrink(f),blob=small||f,ext=small?'jpg':((f.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg'),path=crypto.randomUUID()+'.'+ext;
 const {error}=await sb.storage.from('agora').upload(path,blob,{contentType:small?'image/jpeg':f.type});if(error)throw error;return path;}
window.agPost=async function(){const t=$('#agt').value.trim(),b=$('#agbd').value.trim(),bd=$('#agb').value;if(!t||!b)return ts('제목과 내용을 적어 주세요');
 let img=null;try{const f=$('#agf').files[0];if(f)img=await agUpload(f);}catch(e){return ts('사진을 올리지 못했어요');}
 const {error}=await sb.rpc('ag_post_create',{p_board:bd,p_title:t,p_body:b,p_image:img});if(error)return agErr(error,1);
 ts('올렸어요');C.board=bd;await agLoad(true);};
window.agReact=async function(k,id,i){const {error}=await sb.rpc('ag_react',{p_kind:k,p_target:id,p_emoji:EMO[i]});if(error)return agErr(error,1);C.pickFor=null;await loadReacts();agRender();};
window.agPickEmo=function(id){C.pickFor=C.pickFor===id?null:id;agRender();};
window.agReply=function(id){C.replyTo=id;clearForm();agRender();if(id){const e=$('#agc');e.focus();e.scrollIntoView({block:'center'});}};
window.agCmtPic=function(i){const e=$('#agcfn');if(e)e.textContent=i.files[0]?'선택한 사진: '+i.files[0].name:'사진 붙이기 (선택)';};
let sending=false;
window.agCmt=async function(){if(sending)return;const v=$('#agc').value.trim(),f=$('#agcf').files[0];if(!v&&!f)return ts('댓글을 적거나 사진을 골라 주세요');
 sending=true;try{let img=null;try{if(f)img=await agUpload(f);}catch(e){return ts('사진을 올리지 못했어요');}
 const {error}=await sb.rpc('ag_comment_add',{p_post:C.cur.post_id,p_body:v,p_image:img,p_parent:C.replyTo});if(error)return agErr(error,1);
 const r=await sb.rpc('ag_comments_of',{p_post:C.cur.post_id});C.cmts=r.data||[];C.replyTo=null;clearForm();agRender();}finally{sending=false;}};
window.agDelPost=async function(){if(!confirm('이 글을 삭제할까요?'))return;const {error}=await sb.rpc('ag_delete_post',{p_id:C.cur.post_id});if(error)return agErr(error,1);ts('삭제했어요');C.view='list';await agLoad(true);};
window.agDelCmt=async function(id){if(!confirm('이 댓글을 삭제할까요? 달린 대댓글도 함께 삭제돼요'))return;const {error}=await sb.rpc('ag_delete_comment',{p_id:id});if(error)return agErr(error,1);
 const r=await sb.rpc('ag_comments_of',{p_post:C.cur.post_id});C.cmts=r.data||[];if(C.replyTo===id){C.replyTo=null;clearForm();}agRender();};
window.agReport=function(kind,id){modal('신고하기','<div class="t">신고가 3번 쌓이면 글이 자동으로 숨겨지고, 운영자가 확인해서 규칙을 어겼으면 바로 유저를 차단해요.</div>'+REASONS.map(r=>`<button class="b" onclick="agReportGo('${kind}','${id}','${r}')">${r}</button>`).join(''));};
window.agReportGo=async function(k,id,r){const {error}=await sb.rpc('ag_report',{p_kind:k,p_target:id,p_reason:r});closeModal();error?agErr(error,1):ts('신고했어요. 확인할게요');};
/* ---------- 관리 ---------- */
async function agAdmin(){const {data,error}=await sb.rpc('ag_admin_reports');if(error)return agErr(error,1);C.rep=data||[];C.board='admin';C.view='admin';agRender();}
window.agAct=async function(k,id,act){if(act==='ban'&&!confirm('이 유저를 차단할까요? 작성한 모든 글과 댓글이 숨겨져요.'))return;
 const {error}=await sb.rpc('ag_admin_act',{p_kind:k,p_target:id,p_action:act});if(error)return agErr(error,1);ts('처리했어요');agAdmin();};
/* ---------- 익명 닉네임 바꾸기 (프로필에서도 열려요) ---------- */
window.agNickModal=async function(){if(!C.nick){const r=await sb.rpc('ag_my_nick');if(r.error)return agErr(r.error,1);
  if(r.data&&r.data[0]){C.nick=r.data[0].nick;C.nickAt=r.data[0].changed_at;}else return ts('광장에 한 번 들어가면 닉네임이 만들어져요');}
 const left=C.nickAt?Math.max(0,24*3600e3-(Date.now()-new Date(C.nickAt).getTime())):0;C.ok='';
 modal('익명 닉네임',`<div class="c"><div class="t">지금 닉네임</div><b>${esc(C.nick)}</b></div>
 <div class="t">${left?'다음 변경까지 약 '+Math.ceil(left/3600e3)+'시간 남았어요':'닉네임은 하루에 한 번 바꿀 수 있어요'}</div>
 <div class="r"><input id="agn" class="in" maxlength="24" placeholder="새 닉네임 (2~24자)" oninput="agNickInput()"><button class="b" style="flex:0 0 auto" onclick="agDice()">무작위</button></div><div id="agnr" class="t"></div>
 <div class="r"><button class="b" onclick="agNickCheck()">중복 확인</button><button class="b p" onclick="agNickSet()">변경하기</button></div>
 <div class="t">한글·영문·숫자·공백·. _ - 만 쓸 수 있고, 운영자나 관리자를 사칭하는 이름은 안 돼요.</div>`);};
window.agNickInput=function(){C.ok='';const r=$('#agnr');if(r)r.textContent='';};
window.agDice=function(){$('#agn').value=rand(Math.floor(Math.random()*3));agNickInput();};
window.agNickCheck=async function(){const v=$('#agn').value.trim(),r=$('#agnr');if(!v)return ts('닉네임을 입력해 주세요');
 if(v===C.nick){r.textContent='지금 쓰는 닉네임이에요';return;}
 const {data,error}=await sb.rpc('ag_nick_free',{p_nick:v});if(error)return agErr(error,1);
 if(data){C.ok=v;r.textContent='사용할 수 있어요!';}else{C.ok='';r.textContent='이미 쓰는 사람이 있거나, 쓸 수 없는 이름이에요';}};
window.agNickSet=async function(){const v=$('#agn').value.trim();if(C.ok!==v||!v)return ts('먼저 중복 확인을 해 주세요');
 const {data,error}=await sb.rpc('ag_set_nick',{p_nick:v});if(error)return agErr(error,1);
 if(data==='ok'){C.nick=v;C.nickAt=new Date().toISOString();closeModal();ts('닉네임을 바꿨어요');const e=$('#agcn');if(e)e.textContent=v;if(host&&host.style.display!=='none')agRender();}
 else ts({taken:'그 사이에 다른 사람이 쓰기 시작했어요',invalid:'쓸 수 없는 닉네임이에요',cooldown:'닉네임은 하루에 한 번만 바꿀 수 있어요',same:'지금 쓰는 닉네임이에요'}[data]||'바꾸지 못했어요');};
/* ---------- 화면 그리기 ---------- */
const head=(t,left)=>`<div class="hd"><div style="display:flex;align-items:center;gap:8px">${left}<b style="font-size:18px">${t}</b></div><button class="b s" style="max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" onclick="agNickModal()">${esc(C.nick||'닉네임')}</button></div>`;
const postCard=p=>`<button class="c cd" style="padding:12px 14px;display:block;width:100%" onclick="agOpenPost('${p.post_id}')"><div class="t">${BN[p.board]||''}${p.hidden?' · 숨김':''}</div><b>${esc(p.title)}</b><div style="font-size:13px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin:4px 0">${esc(p.body)}</div><div class="t">${esc(p.nick)}${p.mine?' (나)':''} · ${relT(p.created_at)} · 반응 ${p.likes} · 댓글 ${p.comments}${p.image_path?' · 사진':''}</div></button>`;
const reactBar=(k,id,all)=>{const get=e=>C.reacts.find(x=>x.target===id&&x.emoji===e);
 const btn=(e,i)=>{const x=get(e);return `<button class="b s ${x&&x.mine?'p':''}" style="flex:0 0 auto" onclick="agReact('${k}','${id}',${i})">${e}${x?' '+x.cnt:''}</button>`;};
 const open=all||C.pickFor===id;
 return `<div style="display:flex;flex-wrap:wrap;gap:6px">${EMO.map((e,i)=>open||get(e)?btn(e,i):'').join('')}${all?'':`<button class="b s" style="flex:0 0 auto" onclick="agPickEmo('${id}')">${open?'닫기':'🙂＋'}</button>`}</div>`;};
const form=()=>`<div class="c" style="display:flex;flex-direction:column;gap:8px">${C.replyTo?'<div class="row"><span class="t">대댓글 쓰는 중</span><button class="b s" onclick="agReply(null)">취소</button></div>':''}<textarea id="agc" class="in" style="background:var(--soft);padding:10px 14px;min-height:60px" maxlength="500" placeholder="${C.replyTo?'대댓글':'댓글'} (욕설·비방·저격은 바로 차단)"></textarea><label class="t pk"><span id="agcfn">사진 붙이기 (선택)</span><input id="agcf" type="file" accept="image/*" hidden onchange="agCmtPic(this)"></label><button class="b p" onclick="agCmt()">${C.replyTo?'대댓글':'댓글'} 달기</button></div>`;
const thread=()=>{const ids=new Set(C.cmts.map(c=>c.comment_id)),tops=[],kids={};
 C.cmts.forEach(c=>{if(!c.parent_id)return tops.push(c);if(!kids[c.parent_id]){kids[c.parent_id]=[];if(!ids.has(c.parent_id))tops.push({gone:true,comment_id:c.parent_id});}kids[c.parent_id].push(c);});
 return tops.map(t=>(t.gone?'<div class="c t">숨겨진 댓글이에요</div>':cmtRow(t))+(kids[t.comment_id]||[]).map(k=>`<div style="margin-left:24px">${cmtRow(k)}</div>`).join('')+(C.replyTo===t.comment_id?`<div style="margin-left:24px">${form()}</div>`:'')).join('');};
const cmtRow=c=>`<div class="c"><div class="row"><b style="font-size:13px">${esc(c.nick)}${c.is_op?' <span class="t">(글쓴이)</span>':''}${c.mine?' <span class="t">(나)</span>':''}</b><span class="t">${relT(c.created_at)}${c.hidden?' · 숨김':''}</span></div><div style="white-space:pre-wrap;font-size:14px;margin:4px 0">${esc(c.body)}</div>${c.image_path?`<img src="${esc(imgUrl(c.image_path))}" alt="" loading="lazy" style="max-width:100%;max-height:320px;border-radius:12px;margin:4px 0;display:block">`:''}${reactBar('comment',c.comment_id)}<div class="r" style="justify-content:flex-end;margin-top:6px"><button class="b s" style="flex:0 0 auto" onclick="agReply('${c.parent_id||c.comment_id}')">답글</button><button class="b s" style="flex:0 0 auto" onclick="agReport('comment','${c.comment_id}')">신고</button>${(c.mine||C.admin)?`<button class="b s" style="flex:0 0 auto" onclick="agDelCmt('${c.comment_id}')">삭제</button>`:''}</div></div>`;
function agRender(){if(!host)return;const v=C.view,oldText=$('#agc'),oldFile=$('#agcf'),oldName=$('#agcfn');let h='';
 if(v==='rules')h=`<div class="hd"><b style="font-size:18px">광장 규칙</b></div><div class="mn"><div class="c" style="border:2px solid #C2456B"><b style="font-size:16px">욕설 · 비방 · 견제 · 저격은 바로 유저 차단이에요.</b><div style="margin-top:6px;font-size:14px">경고 없이 계정이 차단되고, 차단되면 광장을 쓸 수 없어요.</div></div>
 <div class="c" style="font-size:14px;line-height:1.7">1. 다른 이용자에게는 익명이지만, 신고된 글은 운영자가 작성 계정을 확인하고 차단할 수 있어요.<br>2. 특정 사람, 계정, 캐릭터 주인, 커뮤니티를 겨냥해 깎아내리거나 돌려 말하는 글(견제·저격)은 금지예요.<br>3. 남의 실명·연락처·SNS 계정 등 개인정보를 올리면 차단돼요. 내 계정은 내가 원할 때만 올려 주세요(트친 구해요).<br>4. 광고, 도배, 사칭은 금지예요.<br>5. 커미션 추천은 후기와 경험 위주로 적고, 작가를 비방하지 마세요.<br>6. 신고가 3번 쌓이면 글이 자동으로 숨겨지고 운영자가 확인해요.</div>
 ${localStorage.getItem('ag_rules')?'<button class="b p" onclick="agBack()">확인</button>':'<button class="b p" onclick="agAgree()">동의하고 입장</button><button class="b" onclick="agClose()">나가기</button>'}</div>`;
 else if(v==='list'){const tabs=[...BOARDS,['mine','내 글'],...(C.admin?[['admin','관리']]:[])];
  h=head('익명 광장','<button class="b s" onclick="agClose()">← 나가기</button>')+`<div class="mn"><div class="c" style="font-size:12px;border:1.5px solid #C2456B"><b>욕설 · 비방 · 견제 · 저격은 바로 유저 차단</b> <button class="b s" onclick="agRulesShow()">규칙</button></div>
  <div class="tabs">${tabs.map(t=>`<button class="b s ${C.board===t[0]?'p':''}" onclick="agBoard('${t[0]}')">${t[1]}</button>`).join('')}</div>
  ${C.posts.map(postCard).join('')||'<div class="t">아직 글이 없어요. 첫 글을 써 보세요!</div>'}${C.more?'<button class="b" onclick="agLoad(false)">더 보기</button>':''}<button class="b" onclick="agLoad(true)">새로고침</button></div>
  <button class="b p" style="position:absolute;right:16px;bottom:24px;border-radius:24px;min-height:48px;padding:0 20px;z-index:2" onclick="agWrite()">+ 글쓰기</button>`;}
 else if(v==='write')h=head('글쓰기','<button class="b s" onclick="agBack()">← 취소</button>')+`<div class="mn"><select id="agb" class="in" style="background:var(--card)">${WRITE.map(b=>`<option value="${b[0]}"${b[0]===C.wb?' selected':''}>${b[1]}</option>`).join('')}</select><input id="agt" class="in" maxlength="60" placeholder="제목"><div class="c"><textarea id="agbd" class="in" style="min-height:180px" maxlength="2000" placeholder="내용을 적어 주세요 (커미션 추천은 원하는 그림체·예산을 적어 보세요)"></textarea></div><label class="c t pk">사진 올리기 (선택)<input id="agf" type="file" accept="image/*" hidden onchange="prev(this)"></label><div class="t"><b>욕설 · 비방 · 견제 · 저격은 바로 유저 차단이에요.</b> 남의 개인정보는 올리지 마세요.</div><button class="b p" onclick="agPost()">올리기</button></div>`;
 else if(v==='post'){const p=C.cur;h=head('글','<button class="b s" onclick="agBack()">← 목록</button>')+`<div class="mn"><div class="c"><div class="t">${BN[p.board]||''}${p.hidden?' · 숨김 처리됨':''}</div><b style="font-size:18px">${esc(p.title)}</b><div class="t" style="margin:4px 0 10px">${esc(p.nick)}${p.mine?' (나)':''} · ${relT(p.created_at)}</div><div style="white-space:pre-wrap;font-size:14px;line-height:1.6">${esc(p.body)}</div>${p.image_path?`<img src="${esc(imgUrl(p.image_path))}" alt="" loading="lazy" style="width:100%;border-radius:12px;margin-top:10px;display:block">`:''}</div>
  ${reactBar('post',p.post_id,true)}<div class="r"><button class="b" onclick="agReport('post','${p.post_id}')">신고</button>${(p.mine||C.admin)?'<button class="b" onclick="agDelPost()">삭제</button>':''}</div>
  ${C.replyTo?'':form()}
  ${thread()||'<div class="t">첫 댓글을 남겨 보세요</div>'}</div>`;}
 else if(v==='admin')h=head('관리','<button class="b s" onclick="agBoard(\'all\')">← 목록</button>')+`<div class="mn">${C.rep.map(r=>`<div class="c"><div class="t">${r.kind==='post'?'글':'댓글'} · 신고 ${r.cnt}건 · ${esc(r.reasons||'')}${r.hidden?' · 숨김':''}</div><div style="font-size:13px;white-space:pre-wrap;margin:4px 0">${esc((r.content||'').slice(0,300))}</div>${r.image_path?`<img src="${esc(imgUrl(r.image_path))}" alt="" style="max-width:100%;max-height:200px;border-radius:12px;display:block">`:''}<div class="t">작성: ${esc(r.nick||'알 수 없음')}</div><div class="r" style="margin-top:6px"><button class="b s" onclick="agAct('${r.kind}','${r.target}','ban')">차단+삭제</button><button class="b s" onclick="agAct('${r.kind}','${r.target}','delete')">삭제</button><button class="b s" onclick="agAct('${r.kind}','${r.target}','restore')">복구</button><button class="b s" onclick="agAct('${r.kind}','${r.target}','dismiss')">무시</button></div></div>`).join('')||'<div class="t">처리할 신고가 없어요</div>'}</div>`;
 host.innerHTML=h;
 if(v==='post'){if(oldText&&$('#agc'))$('#agc').value=oldText.value;if(oldFile&&$('#agcf')){$('#agcf').replaceWith(oldFile);if(oldName)$('#agcfn').textContent=oldName.textContent;}}}
/* ---------- 홈 · 프로필에 버튼 붙이기 ---------- */
window.agFillNick=async function(){const e=$('#agcn');if(!e)return;if(C.nick){e.textContent=C.nick;return;}
 const r=await sb.rpc('ag_my_nick');const n=r.data&&r.data[0];if(n){C.nick=n.nick;C.nickAt=n.changed_at;}const e2=$('#agcn');if(e2)e2.textContent=n?n.nick:'아직 없어요 (광장에 처음 들어가면 만들어져요)';};
function hook(){
 if(S.view==='home'){const mn=document.querySelector('.mn');
  if(mn&&!mn.querySelector('#agbtn')){const b=mn.querySelector('[onclick="lst(\'char\')"]'),html='<button id="agbtn" class="b" style="height:64px;font-size:16px;text-align:left;padding:0 18px" onclick="agOpen()">익명 광장<div style="font-size:12px;font-weight:400;color:var(--mute)">트친 · 드관 · 오시 자랑 · 커미션 추천</div></button>';
   b?b.insertAdjacentHTML('afterend',html):mn.insertAdjacentHTML('afterbegin',html);}}
 if(S.view==='profile'){const mn=document.querySelector('.mn');
  if(mn&&!mn.querySelector('#agcard')){mn.insertAdjacentHTML('beforeend','<div class="c" id="agcard"><b>익명 닉네임</b><div class="t">광장에서 쓰는 이름이에요. 프로필 닉네임과는 이어지지 않아요.</div><div class="row" style="margin-top:8px"><span id="agcn">불러오는 중...</span><button class="b s" onclick="agNickModal()">바꾸기</button></div></div>');agFillNick();}}
}
const _r=window.render;
if(typeof _r==='function')window.render=function(){_r();try{hook();}catch(e){}};
/* render 교체가 먹히지 않는 경우를 대비해, 화면이 바뀔 때마다 한 번 더 확인해요 */
try{const app=document.getElementById('app');if(app)new MutationObserver(()=>{try{hook();}catch(e){}}).observe(app,{childList:true,subtree:true});}catch(e){}
try{hook();}catch(e){}
})();
