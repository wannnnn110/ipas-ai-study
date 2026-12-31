'use strict';
const $=s=>document.querySelector(s);
const app=$('#app'), KEY='jess-ipas-study-v1', TOTAL=lessons.length;
const subjects={1:'科目一｜人工智慧基礎概論',2:'科目二｜生成式／代理式 AI 應用與規劃'};
const sourceUrl='https://ipd.nat.gov.tw/ipas/certification/AIAP/learning-resources';
const museUrl='https://muse.ai/share/m/rsQtVksey1lw';
const handbook='https://ipd.nat.gov.tw/ipas/certification/AIAP/news/02bea87fa0d648ee97b3a5df18e6b416';
const guide1='https://www.ipas.org.tw/api/proxy/uploads/certification_resource/bf93f438f7be48d295c1b40a34d79f3d/AI%E6%87%89%E7%94%A8%E8%A6%8F%E5%8A%83%E5%B8%AB(%E5%88%9D%E7%B4%9A)-%E5%AD%B8%E7%BF%92%E6%8C%87%E5%BC%95-%E7%A7%91%E7%9B%AE1_%E4%BA%BA%E5%B7%A5%E6%99%BA%E6%85%A7%E5%9F%BA%E7%A4%8E%E6%A6%82%E8%AB%961141203_20251222172144.pdf';
const guide2='https://www.ipas.org.tw/api/proxy/uploads/certification_resource/bf93f438f7be48d295c1b40a34d79f3d/AI%E6%87%89%E7%94%A8%E8%A6%8F%E5%8A%83%E5%B8%AB(%E5%88%9D%E7%B4%9A)-%E5%AD%B8%E7%BF%92%E6%8C%87%E5%BC%95-%E7%A7%91%E7%9B%AE2_%E7%94%9F%E6%88%90%E5%BC%8FAI%E6%87%89%E7%94%A8%E8%88%87%E8%A6%8F%E5%8A%83114123_20251222172159.pdf';
const byId=Object.fromEntries([...questionBank,...retiredQuestions].map(q=>[q.id,q]));
const activeId=id=>replacementQuestions[id]?id+'v2':id;
const READ_KEY='jess-ipas-reading-size-v1',READ_SIZES=[100,112,125,140,150];
let readingSize=100;
try{const stored=Number(localStorage.getItem(READ_KEY));if(READ_SIZES.includes(stored))readingSize=stored;}catch{}
function applyReadingSize(){document.documentElement.style.setProperty('--read-scale',String(readingSize/100));$('#zoomReset').textContent=readingSize+'%';$('#zoomOut').disabled=readingSize===READ_SIZES[0];$('#zoomIn').disabled=readingSize===READ_SIZES.at(-1);}
function changeReadingSize(delta){let i=READ_SIZES.indexOf(readingSize);readingSize=delta===0?100:READ_SIZES[Math.max(0,Math.min(READ_SIZES.length-1,i+delta))];try{localStorage.setItem(READ_KEY,String(readingSize))}catch{}applyReadingSize();}
$('#zoomOut').addEventListener('click',()=>changeReadingSize(-1));
$('#zoomIn').addEventListener('click',()=>changeReadingSize(1));
$('#zoomReset').addEventListener('click',()=>changeReadingSize(0));
applyReadingSize();
function today(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;}
function addDays(date,days){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
function dateDiff(a,b){return Math.floor((new Date(a+'T00:00:00Z')-new Date(b+'T00:00:00Z'))/86400000);}
function isDate(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s));}
function humanDate(s){return s.replace(/^\d{4}-/,'').replace('-','/');}
function esc(v){return String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));}
const fresh=()=>({version:1,start:today(),completed:{},history:[],queue:{},session:null});
let storageError=false;
function validState(s){return s&&s.version===1&&isDate(s.start)&&s.completed&&typeof s.completed==='object'&&Array.isArray(s.history)&&s.queue&&typeof s.queue==='object';}
function normalize(s){
  const n=fresh();n.start=s.start;
  for(const [day,date] of Object.entries(s.completed||{}))if(Number(day)>=1&&Number(day)<=TOTAL&&isDate(date))n.completed[day]=date;
  n.history=s.history.filter(a=>a&&byId[a.id]&&isDate(a.date)&&typeof a.correct==='boolean'&&byId[a.id].options.includes(a.selected)).map(a=>({id:a.id,date:a.date,correct:a.selected===byId[a.id].correct,selected:a.selected,kind:a.kind==='review'?'review':'daily',at:typeof a.at==='number'?a.at:0}));
  for(const [id,obj] of Object.entries(s.queue||{}))if(byId[id]&&obj&&isDate(obj.due)){const key=activeId(id),prev=n.queue[key];n.queue[key]={due:prev&&prev.due<obj.due?prev.due:obj.due,errors:Math.max(1,Number(obj.errors)||1)+(prev?.errors||0)};}
  const u=s.session;
  if(u&&Array.isArray(u.ids)&&u.ids.length&&u.ids.every(id=>byId[id])&&Number.isInteger(u.index)&&u.index>=0&&u.index<u.ids.length&&Array.isArray(u.responses)&&u.responses.every(a=>a&&byId[a.id]&&byId[a.id].options.includes(a.selected))&&['daily','review','practice'].includes(u.mode)){
    n.session={mode:u.mode,day:Math.min(TOTAL,Math.max(1,Number(u.day)||1)),ids:u.ids,index:u.index,responses:u.responses.map(a=>({id:a.id,selected:a.selected,correct:byId[a.id].correct===a.selected})),reviewIds:Array.isArray(u.reviewIds)?u.reviewIds.filter(id=>byId[id]):[],selected:byId[u.ids[u.index]].options.includes(u.selected)?u.selected:null,started:isDate(u.started)?u.started:today()};
  }
  if(n.session){const u=n.session;const answered=new Set(u.responses.map(a=>a.id));const oldCurrent=u.ids[u.index];u.ids=u.ids.map(id=>answered.has(id)?id:activeId(id));u.reviewIds=u.reviewIds.map(id=>answered.has(id)?id:activeId(id));if(u.ids[u.index]!==oldCurrent)u.selected=null;}
  return n;
}
let state=fresh();
try{const saved=localStorage.getItem(KEY);if(saved){const parsed=JSON.parse(saved);if(validState(parsed))state=normalize(parsed)}localStorage.setItem(KEY,JSON.stringify(state));}catch(e){storageError=true}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));storageError=false}catch(e){storageError=true}updateShell();}
function dueIds(date=today()){return Object.entries(state.queue).filter(([id,o])=>byId[id]&&o.due<=date).sort((a,b)=>a[1].due.localeCompare(b[1].due)).map(([id])=>id);}
function queueLater(){return Object.entries(state.queue).filter(([id,o])=>byId[id]&&o.due>today()).sort((a,b)=>a[1].due.localeCompare(b[1].due));}
function currentDay(){return Math.min(TOTAL,Math.max(1,dateDiff(today(),state.start)+1));}
function countComplete(){return Object.keys(state.completed).length;}
function stats(){let right=state.history.filter(a=>a.correct).length;return {total:state.history.length,right,wrong:state.history.length-right,accuracy:state.history.length?Math.round(right/state.history.length*100):null}}
function updateShell(){const completed=countComplete();const pct=Math.round(completed/TOTAL*100);$('#sidePercent').textContent=pct+'%';$('#sideBar').style.width=pct+'%';$('#sideText').textContent='已完成 '+completed+' / '+TOTAL+' 天';$('#navDue').textContent=dueIds().length;$('#todayDate').textContent=new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'long',day:'numeric',weekday:'short'}).format(new Date());const n=$('#storageNotice');n.hidden=!storageError;n.textContent=storageError?'瀏覽器儲存空間不可用；目前進度可能只保留在本次瀏覽，請由設定匯出備份。':''}
let view='today', selectedDay=currentDay(), planFilter='all',historyFilter='wrong',historySubject='all',session=state.session,results=null;
const labels={today:'今日學習',plan:'學習計畫',review:'錯題複習',history:'作答紀錄',resources:'學習資源',settings:'學習設定',lesson:'每日課程',quiz:'每日測驗',results:'測驗結果',practice:'綜合練習'};
function notify(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>t.classList.remove('show'),2500)}
function nav(v,day){if(v==='today')selectedDay=currentDay();if(day)selectedDay=day;view=v;render();window.scrollTo({top:0,behavior:'instant'});}
function header(title,sub){return '<div class="page-intro"><h1>'+esc(title)+'</h1><p class="muted">'+esc(sub)+'</p></div>'}
function pill(text,cls=''){return '<span class="pill '+cls+'">'+esc(text)+'</span>'}
function button(text,action,cls=''){return '<button class="btn '+cls+'" data-action="'+action+'">'+esc(text)+'</button>'}
function sourceLink(title,description,url){return '<a class="resource" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer"><strong>'+esc(title)+'</strong><small>'+esc(description)+'</small></a>'}
function explanationBody(q){
 const extra=explainedById[q.id];
 const backup=explainedById[activeId(q.id)];
 let content='<div class="explanation-block"><h3>答案判斷</h3>'+studyProse(q.explanation)+'</div>';
 if(extra)content+='<details class="theory-detail" open><summary>延伸詳解：'+esc(extra[0])+'</summary><div class="theory-body"><h3>完整觀念與應用</h3>'+studyProse(extra[1])+'<div class="exam-tip"><h3>考試易混淆重點</h3>'+studyProse(extra[2])+'</div></div></details>';
 else if(backup)content+='<details class="theory-detail" open><summary>新版考點：'+esc(backup[0])+'</summary><div class="theory-body"><p class="muted">此題為舊版歷史題，已由新版觀念題取代。</p>'+studyProse(backup[1])+'<div class="exam-tip"><h3>考試易混淆重點</h3>'+studyProse(backup[2])+'</div></div></details>';
 return content;
}
function detail(id,attempt=null,extra=''){const q=byId[id];if(!q)return '';let outcome=attempt?(attempt.correct?pill('正確','green'):pill('錯誤','red')):pill('待複習','red');return '<details class="list-card"><summary>'+outcome+' <span>'+esc(q.text)+'</span></summary><p class="muted">Day '+q.day+'・'+esc(subjects[q.subject])+(attempt?'・'+esc(attempt.date||'本次測驗'):'')+'</p>'+(extra?'<p>'+esc(extra)+'</p>':'')+(attempt?'<div class="answer"><p>你的答案：'+esc(attempt.selected)+'</p><p><strong>正解：'+esc(q.correct)+'</strong></p>'+explanationBody(q)+'</div>':'<p class="muted">開始複習後才會顯示正解與解析。</p>')+'</details>'}
function termsTable(l){return '<dl class="term-list">'+l.terms.map(t=>'<div class="term-item"><dt><strong>'+esc(t[0])+'</strong><span>'+esc(t[1])+'</span></dt><dd>'+esc(t[2])+'</dd></div>').join('')+'</dl>'}
function chartBars(labels,values,max,unit=''){
 return '<div class="chart-bars">'+values.map((v,i)=>'<div class="chart-bar-row"><span>'+esc(labels[i])+'</span><div class="chart-track"><i style="width:'+v/max*100+'%"></i></div><strong>'+v+esc(unit)+'</strong></div>').join('')+'</div>';
}
function renderGuideDiagram(d){
 if(!d)return '';
 const items=d.items;
 let title='',body='';
 switch(d.type){
 case '嵌套':
 title='AI、ML、DL 包含關係';
 body='<div class="nested outer"><strong>'+esc(items[0])+'</strong><div class="nested middle"><strong>'+esc(items[1])+'</strong><div class="nested inner"><strong>'+esc(items[2])+'</strong></div></div></div><p class="diagram-caption">外框包含內框：DL ⊂ ML ⊂ AI。規則式 AI 不一定屬於 ML。</p>';break;
 case '分支':
 title='觀念關係圖';
 body='<div class="branch-root">'+esc(items[0])+'</div><div class="branch-connector" aria-hidden="true"></div><div class="branch-children">'+items.slice(1).map(x=>'<div>'+esc(x)+'</div>').join('')+'</div>';break;
 case '分群圖':
 title='分群示意：相似樣本靠近';
 body='<div class="cluster-chart" aria-label="三組樣本，各組內的點集中，群組之間分開">'+items.map((x,i)=>'<div class="cluster cluster-'+i+'"><div class="dots" aria-hidden="true">'+Array.from({length:7},()=>'<i></i>').join('')+'</div><strong>'+esc(x)+'</strong></div>').join('')+'</div><p class="diagram-caption">點代表樣本，位置代表特徵相似性；分群名稱需人為詮釋。</p>';break;
 case '矩陣':
 title='混淆矩陣｜100 筆示意資料';
 body='<div class="confusion-matrix"><div></div><strong>預測正</strong><strong>預測負</strong><strong>實際正</strong><div class="cell hit"><b>TP '+esc(items[0])+'</b><span>正確辨識</span></div><div class="cell miss"><b>FN '+esc(items[2])+'</b><span>漏報</span></div><strong>實際負</strong><div class="cell miss"><b>FP '+esc(items[1])+'</b><span>誤報</span></div><div class="cell hit"><b>TN '+esc(items[3])+'</b><span>正確排除</span></div></div>';break;
 case '風險矩陣':
 title='風險矩陣｜可能性 × 影響';
 body='<div class="risk-grid"><div></div><strong>低影響</strong><strong>高影響</strong><strong>高可能</strong><div class="risk-med">中風險<br>降低可能性</div><div class="risk-high">高風險<br>優先控制</div><strong>低可能</strong><div class="risk-low">低風險<br>持續監測</div><div class="risk-med">中風險<br>降低影響</div></div><p class="diagram-caption">概念示意；實際分級依組織標準與情境判斷。</p>';break;
 case '數值長條':
 title='離群值如何拉高平均值';
 body=chartBars(['樣本 A','樣本 B','樣本 C','樣本 D','樣本 E'],items[0].split(',').map(Number),24)+'<p class="diagram-caption">平均 8；中位數 4。教學示意資料。</p>';break;
 case '候選機率':
 title='下一個 Token 的候選機率（示意）';
 body=chartBars(['候選 A','候選 B','候選 C','候選 D'],items[0].split(',').map(Number),100,'%')+'<p class="diagram-caption">前兩個候選累積機率為 75%。</p>';break;
 case '金額長條':
 title='效益、成本與淨效益（萬元）';
 body=chartBars(['效益','成本','淨效益'],items[0].split(',').map(Number),120)+'<p class="diagram-caption">淨效益 40 萬元，ROI = 40 ÷ 80 = 50%。示意數據。</p>';break;
 case '擬合':
 title='不同擬合狀態的訓練與驗證表現';
 body='<div class="fit-chart">'+[[55,53],[88,85],[99,62]].map((v,i)=>'<div class="fit-panel"><strong>'+esc(items[i])+'</strong>'+chartBars(['訓練','驗證'],v,100,'%')+'</div>').join('')+'</div><p class="diagram-caption">示意準確率（越高越好），並非實際模型評估結果。</p>';break;
 default:
 title=d.type==='循環'?'循環運作圖':'運作流程';
 body='<ol class="concept-flow">'+items.map((x,i)=>'<li><div><span class="flow-step">'+(i+1)+'</span><strong>'+esc(x)+'</strong></div></li>').join('')+'</ol>'+(d.type==='循環'?'<div class="loop-end">↻ 回到前段，依回饋持續調整</div>':'');break;
 }
 return '<figure class="lesson-diagram"><figcaption>'+title+'</figcaption>'+body+'</figure>';
}
function renderDeepLesson(day){
 const deep=deepLessons[day-1];
 if(!deep)return '';
 const blocks=deep.concepts.map(([title,body],i)=>'<section class="deep-concept"><h3>'+esc(title)+'</h3>'+studyProse(body)+'</section>').join('');
 const diagram=deep.flows.map(f=>{
  const cards=f.steps.map(x=>'<div class="deep-flow-node">'+esc(x)+'</div>').join('');
  const flow=f.title==='模型對照'?'<div class="deep-flow-compare">'+cards+'</div>':'<ol class="concept-flow">'+f.steps.map((x,i)=>'<li><div><span class="flow-step">'+(i+1)+'</span><strong>'+esc(x)+'</strong></div></li>').join('')+'</ol>';
  return '<figure class="lesson-diagram"><figcaption>'+esc(f.title)+'</figcaption>'+flow+'</figure>';
 }).join('');
 const practice=deep.checks.map(c=>'<article class="study-check"><h3>'+esc(c.title)+'</h3>'+studyProse(c.question)+'<details class="study-answer"><summary>展開參考解答與推導</summary>'+studyProse(c.answer)+'</details></article>').join('');
 return '<section class="deep-study" aria-label="進階考點"><div class="deep-heading"><h2>深入理解與延伸考點</h2><p>讀懂原理、辨別相關概念，並思考在不同情境中如何應用。</p></div>'+blocks+diagram+'<div class="study-practice"><h2>情境演練與自我檢核</h2><p class="muted">先不看答案，嘗試用自己的話解釋，再展開核對。這裡不計入正式作答紀錄。</p>'+practice+'</div></section>';
}
function expandedTerms(l){
 const extra=deepLessons[l.day-1]?.terms||[];
 const used=new Set(l.terms.map(t=>String(t[0]).trim()));
 const additional=extra.filter(t=>!used.has(String(t[0]).trim()));
 return termsTable({...l,terms:[...l.terms,...additional]});
}
function contentCard(l){
 const groups=dailyVisualLessons[l.day-1];
 const original='<ul class="lesson-points">'+l.points.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul>';
 const guide=groups?groups.map(g=>'<div class="guide-sections">'+g.sections.map(([h,p],i)=>'<section class="guide-concept"><h3><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(h)+'</h3>'+studyProse(p)+'</section>').join('')+'</div>'+renderGuideDiagram(g.diagram)+'<section class="concept-compare"><h3>'+esc(g.comparison.title)+'</h3><dl>'+g.comparison.items.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl></section><section class="lesson-case"><h3>實務情境</h3>'+studyProse(g.example)+'</section><section class="lesson-alert"><h3>考試易混淆重點</h3>'+studyProse(g.tip)+'</section>').join('<hr class="lesson-divider">'):original;
 return '<section class="card lesson-reader"><div class="section-heading"><h2>今日必讀重點</h2>'+pill('深度教材','teal')+'</div>'+guide+renderDeepLesson(l.day)+'<details class="quick-recap"><summary>快速複習｜重點摘要</summary>'+original+'</details></section><section class="card deep-terms"><h2>必背術語｜中英對照</h2>'+expandedTerms(l)+'</section>';
}
function lessonSide(l){let due=dueIds().length;const long=l.questions.length>4;const timing=long?[15,8,7]:[17,5,8];return '<section class="card"><div class="section-heading"><h2>30 分鐘學習計畫</h2></div><div class="time-bar" aria-label="閱讀、作答、詳解時間分配"><i style="flex:'+timing[0]+'"></i><i style="flex:'+timing[1]+'"></i><i style="flex:'+timing[2]+'"></i></div><div class="learning-steps"><div class="step"><span class="number">1</span><div><strong>閱讀重點與術語 · '+timing[0]+' 分鐘</strong><p>閱讀核心與延伸觀念、圖表、術語，先自行完成情境演練。</p></div></div><div class="step"><span class="number">2</span><div><strong>每日測驗 · '+timing[1]+' 分鐘</strong><p>'+l.questions.length+' 道新題'+(due?' ＋ '+due+' 道到期錯題':'')+'，先自行判斷再確認答案。</p></div></div><div class="step"><span class="number">3</span><div><strong>閱讀詳解與複習 · '+timing[2]+' 分鐘</strong><p>理解整體理論、比較相近概念、牢記易混淆考點。</p></div></div></div><p class="source-note">以約 30 分鐘為目標；完整深讀、演練或隔日錯題較多時可延長或暫停，未完成的測驗能接續。</p><div class="action-row">'+button(state.completed[l.day]?'重新練習本日':'開始今日測驗','start-daily','primary block')+'</div>'+(state.completed[l.day]?'<p class="source-note">已於 '+esc(state.completed[l.day])+' 完成本日課程。</p>':'')+'</section><section class="card tight"><h3>官方延伸閱讀</h3>'+sourceLink('科目 '+l.subject+' 學習指引','請依本日主題查閱對應章節。',l.subject===1?guide1:guide2)+sourceLink('公告歷屆試題','官方 114／115 年歷屆考題及勘誤',sourceUrl)+'</section>'}
function renderLesson(isToday){const l=lessons[selectedDay-1];const s=stats(),due=dueIds().length;let completed=countComplete();let daysSince=dateDiff(today(),state.start);return '<section class="hero"><div class="hero-content"><p class="eyebrow">'+esc(subjects[l.subject])+'</p><h1>'+(isToday?'今日：':'Day '+l.day+'：')+esc(l.title)+'</h1><p>'+esc(l.focus)+' ・ '+(state.completed[l.day]?'本日已完成':'今日課程尚未完成')+'</p></div><div class="hero-side"><div class="hero-num">'+String(l.day).padStart(2,'0')+'</div><small>DAY / '+TOTAL+'</small></div></section>'+
(isToday?'<div class="stats"><div class="stat"><small>完成進度</small><strong>'+completed+'<span style="font-size:17px;color:#7e8e9e"> / '+TOTAL+'</span></strong><div class="mini">已完成課程</div></div><div class="stat"><small>累計正確率</small><strong class="green">'+(s.accuracy===null?'—':s.accuracy+'%')+'</strong><div class="mini">'+s.right+' / '+s.total+' 次作答</div></div><div class="stat"><small>今日待複習</small><strong class="red">'+due+'</strong><div class="mini">隔日及逾期錯題</div></div></div>':'<div style="height:20px"></div>')+
(session?'<div class="notice row-between"><span>你還有一份未完成的測驗，可接續作答。</span>'+button('繼續測驗','resume','mini-btn')+'</div>':'')+
(isToday&&daysSince>=TOTAL?'<div class="notice">30 天課程日期已走完，可在學習計畫補課或使用綜合練習與錯題複習。'+button('綜合練習','start-practice','mini-btn')+'</div>':'')+
(due?'<div class="notice warn row-between"><span><strong>'+due+' 道錯題已到期</strong>，會自動加入每日測驗，也可先單獨複習。</span>'+button('先複習','go-review','mini-btn')+'</div>':'')+
'<div class="grid-main"><div>'+contentCard(l)+'</div><aside>'+lessonSide(l)+'</aside></div><div class="day-nav"><button class="btn" data-action="previous-day" '+(l.day===1?'disabled':'')+'>上一天</button><button class="btn" data-view="plan">完整學習計畫</button><button class="btn" data-action="next-day" '+(l.day===TOTAL?'disabled':'')+'>下一天</button></div>'}
function renderPlan(){let items=lessons.filter(l=>planFilter==='all'||String(l.subject)===planFilter||(planFilter==='unfinished'&&!state.completed[l.day]));return header('30 天學習計畫','按照科目與主題循序學習。可提前閱讀或補回漏掉的課程。')+'<div class="action-row" style="margin-bottom:18px">'+button('綜合練習（20 題）','start-practice','primary')+'</div><div class="segmented">'+[['all','全部'],['1','科目一'],['2','科目二'],['unfinished','未完成']].map(([v,t])=>'<button data-plan="'+v+'" class="'+(planFilter===v?'selected':'')+'">'+t+'</button>').join('')+'</div><div class="day-grid">'+items.map(l=>'<button class="day-card '+(l.day===currentDay()?'current ':'')+(state.completed[l.day]?'done':'')+'" data-day="'+l.day+'"><span class="day-number">'+String(l.day).padStart(2,'0')+'</span><span class="day-info"><h3>'+esc(l.title)+'</h3><p>科目 '+l.subject+' ・ '+esc(l.focus)+'</p><p>'+humanDate(addDays(state.start,l.day-1))+' ・ '+l.questions.length+' 題</p>'+pill(state.completed[l.day]?'已完成':l.day===currentDay()?'今日課程':'待學習',state.completed[l.day]?'green':l.day===currentDay()?'teal':'gray')+'</span></button>').join('')+(items.length?'':'<div class="empty">目前沒有符合篩選的課程。</div>')+'</div>'}
function renderReview(){const due=dueIds(),later=queueLater(),total=due.length+later.length;return header('錯題複習','答錯的題目會在下一個台灣日曆日再次出現。答對才會移出複習清單；沒複習則順延保留。')+'<div class="stats"><div class="stat"><small>今日到期</small><strong class="red">'+due.length+'</strong><div class="mini">含逾期錯題</div></div><div class="stat"><small>待隔日重測</small><strong>'+later.length+'</strong><div class="mini">尚未到期</div></div><div class="stat"><small>尚待掌握</small><strong>'+total+'</strong><div class="mini">目前錯題佇列</div></div></div><section class="card"><div class="section-heading"><h2>到期題目</h2>'+ (due.length?button('開始複習','start-review','primary'):'')+'</div>'+(due.length?due.map(id=>detail(id,null,'到期日：'+state.queue[id].due+' ・ 累計答錯 '+state.queue[id].errors+' 次')).join(''):'<div class="empty"><strong>今日沒有待複習錯題</strong>答錯的題目將從隔天起出現在這裡。</div>')+'</section><section class="card"><h2>隔日／未到期題目</h2>'+(later.length?later.map(([id,obj])=>detail(id,null,'安排重測：'+obj.due+' ・ 累計答錯 '+obj.errors+' 次')).join(''):'<div class="empty">尚無安排中的隔日錯題。</div>')+'</section>'}
function renderHistory(){let all=state.history.slice().reverse();let filtered=all.filter(a=>(historyFilter==='wrong'?!a.correct:historyFilter==='correct'?a.correct:true)&&(historySubject==='all'||String(byId[a.id].subject)===historySubject));const s=stats();return header('作答紀錄','每次作答即時保存。正確與錯誤紀錄分開，不會因重測答對而刪除先前錯誤。')+'<div class="stats"><div class="stat"><small>累計作答</small><strong>'+s.total+'</strong></div><div class="stat"><small>正確次數</small><strong class="green">'+s.right+'</strong></div><div class="stat"><small>錯誤次數</small><strong class="red">'+s.wrong+'</strong></div></div><div class="row-between" style="flex-wrap:wrap"><div class="segmented">'+[['wrong','錯誤題目 ('+s.wrong+')'],['correct','正確題目 ('+s.right+')'],['all','全部']].map(([v,t])=>'<button data-history="'+v+'" class="'+(historyFilter===v?'selected':'')+'">'+t+'</button>').join('')+'</div><label class="row-wrap" style="font-size:14px">科目 <select id="historySubject" style="border:1px solid var(--line);padding:6px 10px;border-radius:8px;background:white"><option value="all" '+(historySubject==='all'?'selected':'')+'>全部</option><option value="1" '+(historySubject==='1'?'selected':'')+'>科目一</option><option value="2" '+(historySubject==='2'?'selected':'')+'>科目二</option></select></label></div><section class="card">'+(filtered.length?filtered.map(a=>detail(a.id,a,state.queue[activeId(a.id)]?'待複習日期：'+state.queue[activeId(a.id)].due:a.kind==='review'&&a.correct?'已成功複習':'')).join(''):'<div class="empty"><strong>尚無此類作答紀錄</strong>完成每日測驗後會顯示答案與解析。</div>')+'</section>'}
function renderResources(){return header('學習資源','以官方資料為準，本站的課程與練習題為自編，並非直接匯入官方歷屆題庫。')+'<section class="card"><h2>官方考綱、教材、歷屆題</h2>'+sourceLink('iPAS 官方學習資源','兩科學習指引、勘誤表、114／115 年歷屆公告試題',sourceUrl)+sourceLink('116 年度官方簡章公告','2026/12/28 公告；由官方頁下載完整簡章',handbook)+sourceLink('116 年度官方考試資訊','初級兩科、考試日期與獲證條件','https://ipd.nat.gov.tw/ipas/certification/AIAP/exam-info')+sourceLink('科目一｜人工智慧基礎概論','官方學習指引',guide1)+sourceLink('科目二｜生成式 AI 應用與規劃','官方舊版學習指引，搭配新年度考綱補足 Agent、RAG',guide2)+'</section><section class="card"><h2>免費課程與法規</h2>'+sourceLink('製造業 AI 升級引擎','政府 AI 導入與學習專區','https://eii.nat.gov.tw/aimfg/ai_learning')+sourceLink('中小企業網路大學校 AI 專區','免費學習資源，實際課程與註冊要求以平台為準','https://smelearning.sme.gov.tw/classes_zone.php?zid=45')+sourceLink('全國法規資料庫','查詢人工智慧基本法與其他適用法規','https://law.moj.gov.tw/')+'</section><section class="card"><h2>外部刷題（非官方）</h2>'+sourceLink('iPAS 模擬考練習','第三方練習，答案須自行核對','https://yazelin.github.io/ipas-ai-quiz/')+sourceLink('AITerms.tw','術語詞典與備考','https://aiterms.tw/')+sourceLink('iPAS 練功房','第三方題庫，答案須核對','https://ipas-ai.net/')+'<p class="source-note">不保證第三方題目、服務與答案品質；若和官方資料衝突，以官方為準。</p></section><section class="card"><h2>教材來源與編排說明</h2>'+sourceLink('Muse：iPAS AI 應用規劃師備考資源整理','原始資源清單及建議閱讀順序',museUrl)+'<p>以 Muse 建議的官方學習指引與公告試題為主軸，本站依初級兩科主題安排 30 天，每日 4–8 道自編單選題，共 '+questionBank.length+' 道。特別涵蓋 AI Agent、RAG、MCP 與企業導入案例。RAG、MCP 已曾在 115 年公開題出現，勿視為完全陌生的新考點。</p><p>建議讀完每日重點後，搭配官方對應章節與公開試題。116 年官方考試資訊已公告初級兩科；完整評鑑內容仍請以簡章下載檔為準。本站以初級概念、情境單選及指標計算為主，不要求背誦程式語法。</p></section>'}
function renderSettings(){return header('學習設定與備份','進度以台灣日期計算，儲存在目前瀏覽器；不會自動同步其他裝置。')+'<section class="card"><h2>學習起始日</h2><p>每日自起始日推進一課，不限制提前學習；調整起始日不會刪除已完成課程或錯題。</p><div class="field"><label for="startDate">開始日期</label><input type="date" id="startDate" value="'+esc(state.start)+'"></div>'+button('儲存起始日','save-start','primary')+'</section><section class="card"><h2>備份與移轉</h2><p>匯出包含作答紀錄、錯題安排與進度的 JSON 檔。其他裝置可透過匯入接續；匯入會取代目前進度。</p><div class="action-row">'+button('匯出備份','export','primary')+'<label class="btn" for="importFile" tabindex="0">匯入備份</label><input type="file" accept=".json,application/json" id="importFile" hidden></div></section><section class="card"><h2>重設</h2><p>清除本裝置的所有備考紀錄與錯題安排。建議先匯出備份。</p>'+button('清除所有紀錄','reset','danger')+'</section>'}
function shuffleOptions(q){let arr=q.options.slice(),seed=[...q.id].reduce((n,c)=>n*31+c.charCodeAt(0),17)+(state.history.filter(a=>a.id===q.id).length-(session?.responses.some(a=>a.id===q.id)?1:0))*79;for(let i=arr.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[arr[i],arr[j]]=[arr[j],arr[i]]}return arr;}
function startQuiz(mode){if(session){if(!confirm('有一份尚未完成的測驗。要放棄未作答部分並開始新測驗嗎？已完成的作答紀錄會保留。'))return nav('quiz');}
 let daily=lessons[selectedDay-1].questions.map(q=>q.id),reviews=dueIds(),ids=[];
 if(mode==='daily')ids=[...new Set([...reviews,...daily])];
 if(mode==='review')ids=reviews;
 if(mode==='practice'){const pool=questionBank.map(q=>q.id).filter(id=>!reviews.includes(id));for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}ids=[...reviews,...pool.slice(0,Math.max(0,20-reviews.length))];}
 if(!ids.length){notify('目前沒有到期錯題');return}
 session={mode,day:selectedDay,ids,index:0,responses:[],reviewIds:reviews,selected:null,started:today()};state.session=session;save();nav('quiz');}
function currentQuestion(){return byId[session.ids[session.index]]}
function checked(){return session?.responses.find(a=>a.id===currentQuestion().id)}
function renderQuiz(){if(!session){return header('每日測驗','目前沒有進行中的測驗。')+button('回到今日','go-today','primary')};const q=currentQuestion(),rec=checked(),count=session.ids.length,i=session.index,kind=session.reviewIds.includes(q.id),opts=shuffleOptions(q);return '<div class="quiz-wrap"><div class="row-between" style="margin-bottom:14px"><button class="btn mini-btn" data-action="pause">暫停測驗</button>'+pill(session.mode==='review'?'錯題複習':session.mode==='practice'?'綜合練習':'Day '+session.day+' 測驗','teal')+'</div><section class="quiz-progress"><div class="row-between"><strong>第 '+(i+1)+' / '+count+' 題</strong><span class="muted">已作答 '+session.responses.length+' 題</span></div><div class="track"><i style="width:'+Math.round(session.responses.length/count*100)+'%"></i></div></section><section class="card question-card"><div class="row-wrap">'+pill('科目 '+q.subject,'blue')+pill(kind?'隔日錯題':'自編模擬題',kind?'red':'gray')+'</div><h2>'+esc(q.text)+'</h2><div role="group" aria-label="單選答案">'+opts.map((opt,j)=>{let cls=rec?(opt===q.correct?'correct':opt===rec.selected?'wrong':''):(session.selected===opt?'selected':'');return '<button class="option '+cls+'" data-option="'+j+'" '+(rec?'disabled':'')+' aria-pressed="'+(session.selected===opt)+'"><span class="letter">'+String.fromCharCode(65+j)+'</span><span>'+esc(opt)+'</span></button>'}).join('')+'</div>'+(rec?'<div class="explanation"><strong style="color:'+(rec.correct?'var(--green)':'var(--red)')+'">'+(rec.correct?'✓ 正確！':'✕ 答錯了・已安排 '+humanDate(state.queue[activeId(q.id)]?.due||addDays(today(),1))+' 複習')+'</strong><p><b>正解：</b>'+esc(q.correct)+'</p>'+explanationBody(q)+(rec.correct&&state.queue[activeId(q.id)]?'<p class="source-note">這題仍保留原定隔日複習，待到期後答對才移出。</p>':'')+'</div>':'')+'<div class="quiz-footer"><span class="muted" style="font-size:14px">'+(rec?'作答已記錄':'選擇一個答案後確認')+'</span>'+(rec?button(i===count-1?'查看測驗結果':'下一題','next-question','primary'):'<button class="btn primary" data-action="check-answer" '+(!session.selected?'disabled':'')+'>確認答案</button>')+'</div></section></div>'}
function checkAnswer(){if(!session||!session.selected||checked())return;const q=currentQuestion(),correct=session.selected===q.correct,date=today(),rec={id:q.id,selected:session.selected,correct};
 session.responses.push(rec);state.history.push({...rec,date,kind:session.reviewIds.includes(q.id)?'review':'daily',at:Date.now()});
 if(!correct){const key=activeId(q.id),old=state.queue[key];state.queue[key]={due:addDays(date,1),errors:(old?.errors||0)+1};}
 else if(state.queue[activeId(q.id)]&&state.queue[activeId(q.id)].due<=date){delete state.queue[activeId(q.id)];}
 state.session=session;save();render();const el=$('.explanation');if(el&&typeof el.scrollIntoView==='function')el.scrollIntoView({block:'start',behavior:'instant'});}
function nextQuestion(){if(!checked())return;if(session.index===session.ids.length-1){results={responses:session.responses.slice(),day:session.day,mode:session.mode};if(session.mode==='daily'&&lessons[session.day-1].questions.every(q=>session.responses.some(a=>activeId(a.id)===q.id)))state.completed[session.day]=today();session=null;state.session=null;save();nav('results');}else{session.index++;session.selected=null;state.session=session;save();nav('quiz')}}
function renderResults(){if(!results)return header('測驗結果','目前沒有本次測驗結果。')+button('查看作答紀錄','go-history','primary');const arr=results.responses,right=arr.filter(a=>a.correct),wrong=arr.filter(a=>!a.correct),pct=Math.round(right.length/arr.length*100);return '<div class="quiz-wrap"><div class="result-hero"><p class="eyebrow">本次測驗完成</p><div class="score-num">'+pct+'%</div><p>答對 '+right.length+' / '+arr.length+' 題</p><p class="result-note">展開下方每題，回顧答案判斷、完整觀念與易混淆考點。</p><div class="row-wrap" style="justify-content:center">'+pill('正確 '+right.length,'green')+pill('錯誤 '+wrong.length,'red')+'</div><p style="margin-top:14px">'+(wrong.length?'錯題已安排 '+humanDate(addDays(today(),1))+' 重測。':'太好了，本次測驗沒有新增錯題。')+'</p></div><div class="cols"><section class="card"><h2>正確題目（'+right.length+'）</h2>'+(right.map(a=>detail(a.id,a)).join('')||'<div class="empty">本次無答對題目</div>')+'</section><section class="card"><h2>錯誤題目（'+wrong.length+'）</h2>'+(wrong.map(a=>detail(a.id,a,'複習日期：'+state.queue[activeId(a.id)]?.due)).join('')||'<div class="empty">本次沒有錯題</div>')+'</section></div><div class="action-row">'+button('回到今日學習','go-today','primary')+button('查看錯題複習','go-review')+button('查看學習計畫','go-plan')+'</div></div>'}
function render(){updateShell();$('#crumb').innerHTML='學習室 <span>/</span> '+esc(labels[view]);const navView=view==='lesson'||view==='quiz'||view==='results'?'today':view;document.querySelectorAll('.nav,.settings').forEach(b=>b.classList.toggle('active',b.dataset.view===navView));let html;switch(view){case'today':html=renderLesson(true);break;case'lesson':html=renderLesson(false);break;case'plan':html=renderPlan();break;case'review':html=renderReview();break;case'history':html=renderHistory();break;case'resources':html=renderResources();break;case'settings':html=renderSettings();break;case'quiz':html=renderQuiz();break;case'results':html=renderResults();break;default:html=renderLesson(true)}app.innerHTML=html}
function doAction(a){switch(a){case'go-today':nav('today');break;case'go-review':nav('review');break;case'go-history':nav('history');break;case'go-plan':nav('plan');break;case'previous-day':nav('lesson',Math.max(1,selectedDay-1));break;case'next-day':nav('lesson',Math.min(TOTAL,selectedDay+1));break;case'start-daily':startQuiz('daily');break;case'start-review':startQuiz('review');break;case'start-practice':startQuiz('practice');break;case'resume':nav('quiz');break;case'pause':nav('today');break;case'check-answer':checkAnswer();break;case'next-question':nextQuestion();break;
 case'save-start':{const d=$('#startDate').value;if(!isDate(d)){notify('請輸入有效日期');return}state.start=d;save();notify('起始日已儲存');nav('today');break}
 case'export':{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='iPAS-學習進度-'+today()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('備份已匯出');break}
 case'reset':if(confirm('確定要永久清除目前瀏覽器的全部作答、課程與錯題紀錄？')){state=fresh();session=null;results=null;save();nav('today');notify('紀錄已清除')}break;
}}
document.addEventListener('click',e=>{const el=e.target.closest('button[data-view],button[data-action],button[data-day],button[data-plan],button[data-history],button[data-option],a.brand');if(!el)return;if(el.matches('a.brand')){e.preventDefault();nav('today');return}if(el.dataset.view){nav(el.dataset.view);return}if(el.dataset.day){nav('lesson',Number(el.dataset.day));return}if(el.dataset.plan){planFilter=el.dataset.plan;render();return}if(el.dataset.history){historyFilter=el.dataset.history;render();return}if(el.dataset.option!==undefined){if(!session||checked())return;session.selected=shuffleOptions(currentQuestion())[Number(el.dataset.option)];state.session=session;save();render();return}if(el.dataset.action)doAction(el.dataset.action)});
document.addEventListener('change',async e=>{if(e.target.id==='historySubject'){historySubject=e.target.value;render()}if(e.target.id==='importFile'&&e.target.files[0]){try{const data=JSON.parse(await e.target.files[0].text());if(!validState(data))throw Error('invalid');if(confirm('匯入會取代目前的所有學習進度。確定繼續？')){state=normalize(data);session=state.session;results=null;save();nav('today');notify('學習進度已匯入')}}catch(err){notify('無法匯入：請選擇本站匯出的有效 JSON 備份。')}e.target.value='';}});
document.addEventListener('keydown',e=>{if(e.target.matches('label[for="importFile"]')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();$('#importFile').click()}});
let lastDate=today();setInterval(()=>{if(today()!==lastDate){lastDate=today();if(view==='today')selectedDay=currentDay();render()}},30000);
render();
