/* EBDA lesson explanation panel.
 * Renders the explanation that now opens every lesson: a short video (when one is
 * published), the core idea, the concept flow, how it works, a worked example and a
 * think-about-it question, before the experiment, the check and the 50 questions.
 *
 * Content comes from ai-explain.js, generated from the NTSS-AI content repository.
 * Lessons outside the first three units of each grade have no explanation yet; they
 * show the same "under preparation" notice instead of an empty box.
 */
window.NTSS_EXPLAIN_PANEL=(function(){
 "use strict";
 /* English interface mode. "full" shows the complete English explanation (idea, flow,
  * how it works, worked example, key point and the think question in English) whenever
  * the lesson has one in the content source, and falls back to the short English
  * summary blocks when it does not. "summary" forces the summary blocks. "arabic"
  * shows the Arabic explanation under both interface languages. */
 const EN_MODE="full";

 /* Visual explanation renderer: draws the concept figure and the worked-example
  * table and chart from data in ai-explain.js. Inline here so the lesson page needs
  * no extra file and no extra network request. */
 const VZ=(function(){
 
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const langOf=()=>{try{return window.EBDA_I18N?.current?.()||"en"}catch(_){return "en"}};
 const pick=(value,lang)=>value?(value[lang]??value.en??""):"";
 const num=(value,lang)=>lang==="ar"?String(value).replace(/[0-9]/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]):String(value);

 function flow(cfg,lang){
  const items=(cfg.items||[]).map((item,i)=>{
   const arrow=i?'<span class="vz-arrow" aria-hidden="true">'+(lang==="ar"?"←":"→")+'</span>':"";
   const sub=item.sub?'<small>'+esc(pick(item.sub,lang))+'</small>':"";
   return arrow+'<div class="vz-step"><span class="vz-num">'+num(i+1,lang)+'</span><b>'+esc(pick(item,lang))+'</b>'+sub+'</div>';
  }).join("");
  return '<div class="vz-flow">'+items+'</div>';
 }

 function compare(cfg,lang){
  const items=(cfg.items||[]).map(item=>'<div class="vz-option"><b>'+esc(pick(item,lang))+'</b>'+
   (item.sub?'<small>'+esc(pick(item.sub,lang))+'</small>':'')+'</div>').join("");
  return '<div class="vz-compare">'+items+'</div>';
 }

 function layers(cfg,lang){
  const items=(cfg.items||[]).slice().reverse().map((item,i)=>'<div class="vz-layer"><b>'+esc(pick(item,lang))+'</b>'+
   (item.sub?'<small>'+esc(pick(item.sub,lang))+'</small>':'')+'</div>').join("");
  return '<div class="vz-layers">'+items+'</div>';
 }

 function concept(cfg,lang){
  if(!cfg)return "";
  const body=cfg.kind==="compare"?compare(cfg,lang):cfg.kind==="layers"?layers(cfg,lang):flow(cfg,lang);
  const title=cfg.title?'<p class="vz-figure-title">'+esc(pick(cfg.title,lang))+'</p>':"";
  const caption=cfg.caption?'<figcaption>'+esc(pick(cfg.caption,lang))+'</figcaption>':"";
  return '<figure class="vz vz-concept">'+title+body+caption+'</figure>';
 }

 function table(cfg,lang){
  if(!cfg)return "";
  const head=(cfg.headers?(cfg.headers[lang]||cfg.headers.en||[]):[]).map(h=>'<th scope="col">'+esc(h)+'</th>').join("");
  const rows=(cfg.rows||[]).map(row=>'<tr>'+row.map((cell,i)=>i===0?'<th scope="row">'+esc(pick(cell,lang))+'</th>':'<td>'+esc(pick(cell,lang))+'</td>').join("")+'</tr>').join("");
  return '<div class="vz-table-wrap"><table class="vz-table"><thead><tr>'+head+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
 }

 /* Bar or line chart. Geometry is computed here so the same numbers that appear in
  * the table are the ones drawn, and the highlight line names what to look at. */
 function chart(cfg,lang){
  if(!cfg||!Array.isArray(cfg.values)||!cfg.values.length)return "";
  const hasHighlightLabel=!!(cfg.highlight&&cfg.highlight.label);
  const W=320,padL=30,padR=hasHighlightLabel?82:10,padT=20,padB=30;
  const H=cfg.kind==="line"?148:152;
  const values=cfg.values.map(Number);
  const max=Number(cfg.max)||Math.ceil((Math.max(...values)*1.15)/10)*10||10;
  const plotW=W-padL-padR,plotH=H-padT-padB;
  const y=value=>padT+plotH-(Number(value)/max)*plotH;
  const step=plotW/values.length;
  const grid=[0,0.5,1].map(f=>{
   const value=max*f,py=y(value);
   return '<line x1="'+padL+'" y1="'+py+'" x2="'+(W-padR)+'" y2="'+py+'" class="vz-grid"/>'+
    '<text x="'+(padL-6)+'" y="'+(py+4)+'" class="vz-axis" text-anchor="end">'+esc(num(Math.round(value),lang))+'</text>';
  }).join("");
  let marks="";
  if(cfg.kind==="line"){
   const points=values.map((v,i)=>[padL+step*(i+0.5),y(v)]);
   marks='<polyline class="vz-line" points="'+points.map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ")+'"/>'+
    points.map((p,i)=>'<circle class="vz-dot" cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="3.5"/>').join("");
  }else{
   const bw=Math.min(step*0.6,34);
   /* Value labels sit above their bar and never on the reference line. A bar that
    * reaches the line puts its label above the line; a bar just below it puts the
    * label under the line, inside the bar, so the number stays next to its own bar. */
   const lineY=(cfg.highlight&&cfg.highlight.value!==undefined)?y(cfg.highlight.value):null;
   marks=values.map((v,i)=>{
    const x=padL+step*(i+0.5)-bw/2,top=y(v);
    let labelY=top-7;
    if(lineY!==null&&Math.abs(labelY-lineY)<11)labelY=top<=lineY+1?Math.min(lineY-9,top-7):lineY+12;
    return '<rect class="vz-bar" x="'+x.toFixed(1)+'" y="'+top.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+(padT+plotH-top).toFixed(1)+'" rx="4"/>'+
     '<text x="'+(x+bw/2).toFixed(1)+'" y="'+labelY.toFixed(1)+'" class="vz-value" text-anchor="middle">'+esc(num(v,lang))+'</text>';
   }).join("");
  }
  const labels=(cfg.labels||[]).map((label,i)=>'<text x="'+(padL+step*(i+0.5)).toFixed(1)+'" y="'+(H-10)+'" class="vz-axis" text-anchor="middle">'+esc(pick(label,lang))+'</text>').join("");
  let highlight="";
  if(cfg.highlight&&cfg.highlight.value!==undefined){
   const py=y(cfg.highlight.value);
   const text=pick(cfg.highlight.label,lang);
   highlight='<line x1="'+padL+'" y1="'+py.toFixed(1)+'" x2="'+(W-padR)+'" y2="'+py.toFixed(1)+'" class="vz-highlight"/>'+
    (text?'<text x="'+(W-4)+'" y="'+(py+3.5).toFixed(1)+'" class="vz-highlight-label" text-anchor="end">'+esc(text)+'</text>':'');
  }
  const axisLabel=cfg.axisLabel?'<text x="'+padL+'" y="11" class="vz-axis-title">'+esc(pick(cfg.axisLabel,lang))+'</text>':"";
  return '<figure class="vz vz-chart"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(pick(cfg.axisLabel||{en:"Chart of the worked example"},lang))+'">'+
   axisLabel+grid+highlight+marks+labels+'</svg></figure>';
 }

 function example(cfg,lang){
  if(!cfg)return "";
  const note=cfg.note?'<p class="vz-note">'+esc(pick(cfg.note,lang))+'</p>':"";
  return '<div class="vz-example">'+table(cfg.table,lang)+chart(cfg.chart,lang)+note+'</div>';
 }

 return {concept,example,chart,table,lang:langOf};

 return {concept,example,chart,table};
 })();

 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const lang=()=>{try{return window.EBDA_I18N?.current?.()||"ar"}catch(_){return "ar"}};
 const str={
  ar:{
   eyebrow:"الشرح · قبل التجربة والأسئلة",
   title:"الفكرة الأساسية",
   how:"كيف يعمل المفهوم؟",
   example:"مثال تطبيقي",
   think:"سؤال للتفكير",
   reveal:"اكشف الإجابة",
   video:"شرح الدرس بالفيديو",
   videoSoon:"الفيديو قيد الإعداد",
   videoSoonNote:"شرح الدرس بالفيديو لسه بيتجهز. الشرح المكتوب جاهز تحت.",
   lessonSoon:"الشرح قيد الإعداد",
   lessonSoonNote:"شرح الدرس ده وفيديوه لسه بيتجهزوا. تقدر تبدأ بالمعمل أو بأسئلة الدرس دلوقتي، وهنضيف الشرح هنا أول ما يخلص.",
   englishOnly:"ملخص إنجليزي",
   arabicNote:"سؤال التفكير بالعربي.",
   play:"شغّل الفيديو",
   minutes:(m,s)=>m+":"+(s<10?"0"+s:s)
  },
  en:{
   eyebrow:"EXPLANATION · BEFORE THE LAB AND THE QUESTIONS",
   title:"The core idea",
   how:"How it works",
   example:"Worked example",
   think:"Think about it",
   reveal:"Reveal the answer",
   video:"Lesson video",
   videoSoon:"Video in preparation",
   videoSoonNote:"The lesson video is still being produced. The written explanation below is ready.",
   lessonSoon:"Explanation in preparation",
   lessonSoonNote:"This lesson's explanation and video are still being produced. You can start with the lab or the lesson questions now; they will appear here as soon as they are ready.",
   englishOnly:"English summary",
   arabicNote:"The think question is in Arabic.",
   play:"Play the video",
   minutes:(m,s)=>m+":"+(s<10?"0"+s:s)
  }
 };
 function text(){return str[lang()]||str.ar}

 function get(g,u0,i0){
  const table=window.NTSS_EXPLAIN;
  if(!table)return null;
  return table[g+":"+u0+":"+i0]||null;
 }
 function has(g,u0,i0){return !!get(g,u0,i0)}

 function duration(seconds){
  if(!seconds&&seconds!==0)return "";
  const m=Math.floor(seconds/60),s=Math.floor(seconds%60);
  return (str[lang()]||str.ar).minutes(m,s);
 }

 function play(button){
  const id=button?.dataset?.videoId;
  if(!id)return;
  const frame=document.createElement("iframe");
  frame.className="explain-frame";
  frame.src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id)+"?autoplay=1&rel=0&modestbranding=1";
  frame.title=button.getAttribute("aria-label")||"Lesson video";
  frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
  frame.allowFullscreen=true;
  frame.setAttribute("loading","lazy");
  const host=button.parentElement;
  if(host){host.innerHTML="";host.appendChild(frame)}
}

 function videoCard(record){
  const s=text();
  const video=record&&record.video||{};
  if(video.youtubeId){
   const dur=duration(video.durationSeconds);
   const bind=(window.NTSS_EVENTS&&window.NTSS_EVENTS.bind)
    ?window.NTSS_EVENTS.bind("click",function(){play(this)},"NTSS_EXPLAIN_PANEL.play")
    :"";
   return '<section class="explain-video"><div class="eyebrow">'+esc(s.video)+'</div>'+
    '<button type="button" class="explain-poster" data-video-id="'+esc(video.youtubeId)+'" '+bind+' aria-label="'+esc(s.play)+'">'+
    '<img src="https://i.ytimg.com/vi/'+encodeURIComponent(video.youtubeId)+'/hqdefault.jpg" alt="" loading="lazy">'+
    '<span class="explain-play" aria-hidden="true"></span>'+
    (dur?'<span class="explain-duration">'+esc(dur)+'</span>':'')+
    '</button></section>';
  }
  return '<section class="explain-video is-soon"><div class="eyebrow">'+esc(s.video)+'</div>'+
   '<p class="explain-soon-title">'+esc(s.videoSoon)+'</p><p class="explain-soon-note">'+esc(s.videoSoonNote)+'</p></section>';
 }

 function exampleBlock(example){
  if(Array.isArray(example))return '<div class="explain-steps" dir="ltr">'+example.map(line=>'<p>'+esc(line)+'</p>').join("")+'</div>';
  return '<div dir="ltr">'+esc(example)+'</div>';
 }

 function visuals(record,lang){
  if(!record||!record.visual)return {concept:"",example:""};
  const cfg=record.visual;
  /* A lesson carries one or more concept figures: the second one exists when the
   * lesson has a second core idea (chart types, storage layers, and so on). */
  const figures=Array.isArray(cfg.figures)?cfg.figures:(cfg.concept?[cfg.concept]:[]);
  return {concept:figures.map(figure=>VZ.concept(figure,lang)).join(""),example:VZ.example(cfg.example,lang)};
 }

 function fullEnCard(record){
  const s=str.en,f=record.en.full;
  const vz=visuals(record,"en");
  /* The concept figure already draws the flow, so a chip row would repeat it. */
  const flow=(f.flow||[]).length&&!vz.concept?('<div class="explain-flow" dir="ltr">'+f.flow.map((chip,i)=>(i?'<span class="explain-arrow" aria-hidden="true">→</span>':'')+'<span class="explain-chip">'+esc(chip)+'</span>').join("")+'</div>'):'';
  const how=Array.isArray(f.how)
   ?'<ul class="explain-points" dir="ltr">'+f.how.map(line=>'<li>'+esc(line)+'</li>').join("")+'</ul>'
   :'<p class="explain-how" dir="ltr">'+esc(f.how)+'</p>';
  return '<section class="explain-card" dir="ltr"><div class="eyebrow">'+esc(s.eyebrow)+'</div><h2>'+esc(s.title)+'</h2>'+
   '<p class="explain-lead" dir="ltr">'+esc(f.idea)+'</p>'+flow+vz.concept+
   '<h3 dir="ltr">'+esc(s.how)+'</h3>'+how+
   '<div class="explain-example"><small>'+esc(s.example)+'</small>'+exampleBlock(f.example)+vz.example+'</div>'+
   (f.remember?'<p class="explain-key" dir="ltr">'+esc(f.remember)+'</p>':'')+
   (f.think?'<details class="explain-think" dir="ltr"><summary>'+esc(s.think)+': '+esc(f.think)+'</summary><p class="explain-think-answer" dir="ltr">'+esc(f.thinkAnswer)+'</p></details>':'')+
   '</section>';
 }

 function body(record){
  const s=text(),ar=record.ar||{},en=record.en||{};
  if(lang()==="en"&&EN_MODE!=="arabic"&&en.full)return fullEnCard(record);
  if(lang()==="en"&&EN_MODE==="summary"){
   const rows=[];
   if(en.summary)rows.push('<p class="explain-lead" dir="ltr">'+esc(en.summary)+'</p>');
   if(en.concept)rows.push('<h3 dir="ltr">'+esc(s.how)+'</h3><p class="explain-how" dir="ltr">'+esc(en.concept)+'</p>');
   if(en.example)rows.push('<div class="explain-example"><small>'+esc(s.example)+'</small><div dir="ltr">'+esc(en.example)+'</div></div>');
   if(en.key)rows.push('<p class="explain-key" dir="ltr">'+esc(en.key)+'</p>');
   if(ar.think)rows.push('<details class="explain-think" dir="ltr"><summary>'+esc(s.think)+'</summary><div dir="rtl"><p>'+esc(ar.think)+'</p><p class="explain-think-answer">'+esc(ar.thinkAnswer)+'</p></div><small>'+esc(s.arabicNote)+'</small></details>');
   return '<section class="explain-card" dir="ltr"><div class="eyebrow">'+esc(s.eyebrow)+'</div><h2>'+esc(s.title)+'</h2>'+rows.join("")+'</section>';
  }
  const vz=visuals(record,"ar");
  /* The concept figure already draws the flow, so a chip row would repeat it. */
  const flow=(ar.flow||[]).length&&!vz.concept?('<div class="explain-flow" dir="ltr">'+ar.flow.map((chip,i)=>(i?'<span class="explain-arrow" aria-hidden="true">→</span>':'')+'<span class="explain-chip">'+esc(chip)+'</span>').join("")+'</div>'):'';
  return '<section class="explain-card" dir="rtl"><div class="eyebrow">'+esc(s.eyebrow)+'</div><h2>'+esc(s.title)+'</h2>'+
   '<p class="explain-lead">'+esc(ar.idea)+'</p>'+flow+vz.concept+
   '<h3>'+esc(s.how)+'</h3><p class="explain-how">'+esc(ar.how)+'</p>'+
   '<div class="explain-example"><small>'+esc(s.example)+'</small><div dir="auto">'+esc(ar.example)+'</div>'+vz.example+'</div>'+
   (ar.think?'<details class="explain-think"><summary>'+esc(s.think)+': '+esc(ar.think)+'</summary><p>'+esc(ar.thinkAnswer)+'</p></details>':'')+
   '</section>';
 }

 function soonNotice(){
  const s=text();
  return '<section class="explain-card explain-card--soon" dir="rtl"><div class="eyebrow">'+esc(s.eyebrow)+'</div>'+
   '<p class="explain-soon-title">'+esc(s.lessonSoon)+'</p>'+
   '<p class="explain-soon-note">'+esc(s.lessonSoonNote)+'</p></section>';
 }

 /* Render the explanation block for a lesson. Always returns markup: covered lessons
  * get the content, the rest get the "under preparation" notice. */
 const scenes=new Map();
 let loadPromise=null,utterance=null;
 function stopAudio(){if(utterance){window.speechSynthesis?.cancel();utterance=null}}
 function loadScience(){if(window.NTSS_SCIENCE_VISUAL)return Promise.resolve();if(!loadPromise)loadPromise=new Promise((resolve,reject)=>{const script=document.createElement("script");script.src="science-visuals.js?v=20261210-visual2";script.onload=resolve;script.onerror=()=>{loadPromise=null;script.remove();reject(Error("Visual load failed"))};document.head.append(script)});return loadPromise}
 /* The explanation data file downloads only when a lesson opens, not with the
  * landing page. Until it arrives the panel reserves its place, then fills in. */
 const pendingExplains=new Set();
 function fillPendingExplains(){
  if(!window.NTSS_EXPLAIN)return;
  for(const node of document.querySelectorAll("[data-explain-pending]")){
   const bits=String(node.dataset.explainPending||"").split(":");
   if(bits.length!==3)continue;
   const holder=document.createElement("div");
   holder.innerHTML=render(Number(bits[0]),Number(bits[1]),Number(bits[2]));
   const next=holder.firstElementChild;
   if(next)node.replaceWith(next);else node.removeAttribute("data-explain-pending");
  }
  mount(document);
 }
 function render(g,u0,i0){
  const record=get(g,u0,i0);
  if(!record){
   const key=g+":"+u0+":"+i0;
   const lazy=window.NTSS_LAZY;
   if(!window.NTSS_EXPLAIN&&lazy&&lazy.ensureExplain){
    if(!pendingExplains.has(key)){
     pendingExplains.add(key);
     const settle=()=>{pendingExplains.delete(key);fillPendingExplains()};
     lazy.ensureExplain().then(settle,settle);
    }
    return '<section class="explain-card" data-explain-pending="'+esc(key)+'" aria-busy="true" dir="rtl"></section>';
   }
   return soonNotice();
  }
  const key=g+":"+u0+":"+i0;
  return '<section class="ntss-visual-studio" data-studio-key="'+esc(key)+'" dir="'+(lang()==="ar"?"rtl":"ltr")+'"></section>';
 }
 function studio(host){
  if(host.dataset.ready)return;host.dataset.ready="1";
  const key=host.dataset.studioKey,r=window.NTSS_EXPLAIN[key];if(!r)return;
  const ar=lang()==="ar",tr=(a,e)=>ar?a:e,locale=ar?"ar":"en",f=ar?r.ar:(r.en.full||r.en);
  const v=visuals(r,locale),list=[tr("الفكرة","Idea"),tr("كيف يعمل؟","How it works"),tr("مثال","Example"),tr("استكشف","Explore"),tr("تذكّر","Remember")];
  let scene=Math.max(0,Math.min(4,scenes.get(key)||0));
  const arr=x=>Array.isArray(x)?x:[x||""];
  function show(){
   stopAudio();scenes.set(key,scene);
   const lines=[arr(f.idea||f.summary),arr(f.how||f.concept),arr(f.example),[tr("غيّر المدخلات أو تتبع الشكل، ثم انتقل إلى التطبيق.","Change the inputs or trace the diagram, then continue to practice.")],arr(f.remember||f.key||f.thinkAnswer)][scene];
   const figure=scene===2?v.example:v.concept;
   host.innerHTML='<header class="nvs-header"><span class="eyebrow">'+tr("التعلّم البصري","VISUAL LEARNING")+'</span><span class="nvs-count">'+(scene+1)+' / 5</span></header><nav class="nvs-steps" aria-label="'+tr("مشاهد الشرح","Explanation scenes")+'">'+list.map((x,i)=>'<button type="button" data-scene="'+i+'" '+(i===scene?'aria-current="step"':'')+'>'+esc(x)+'</button>').join("")+'</nav><div class="nvs-grid"><div class="nvs-visual">'+figure+'</div><div class="nvs-copy"><h2>'+esc(list[scene])+'</h2>'+lines.map(x=>'<p dir="auto">'+esc(x)+'</p>').join("")+'<button type="button" class="btn light nvs-audio">'+tr("استمع للشرح","Listen")+'</button></div></div><footer class="nvs-footer"><button type="button" class="btn light nvs-prev" '+(scene===0?'disabled':'')+'>'+tr("السابق","Previous")+'</button><button type="button" class="btn teal nvs-next" '+(scene===4?'disabled':'')+'>'+tr("التالي","Next")+'</button></footer><details class="nvs-resources"><summary>'+tr("الشرح الكامل والمراجع","Full explanation and resources")+'</summary></details>';
   const visual=host.querySelector(".nvs-visual"),sceneAtLoad=scene;
   if(scene===0||scene===1||scene===3)loadScience().then(()=>{if(!host.isConnected||scene!==sceneAtLoad||!visual.isConnected)return;const target=document.createElement("div");if(window.NTSS_SCIENCE_VISUAL?.mount(key,target,locale))visual.replaceChildren(target)}).catch(()=>{});
   host.querySelectorAll("[data-scene]").forEach(b=>b.addEventListener("click",()=>{scene=Number(b.dataset.scene);show()}));
   host.querySelector(".nvs-prev").addEventListener("click",()=>{if(scene>0){scene--;show()}});
   host.querySelector(".nvs-next").addEventListener("click",()=>{if(scene<4){scene++;show()}});
   const audio=host.querySelector(".nvs-audio");if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)audio.disabled=true;
   audio.addEventListener("click",()=>{if(utterance){stopAudio();audio.textContent=tr("استمع للشرح","Listen");return}const u=new SpeechSynthesisUtterance(lines.join(" "));utterance=u;u.lang=ar?"ar-EG":"en-US";u.onend=u.onerror=()=>{if(utterance===u){utterance=null;audio.textContent=tr("استمع للشرح","Listen")}};audio.textContent=tr("إيقاف","Stop");window.speechSynthesis.speak(u)});
   const extra=host.querySelector(".nvs-resources");extra.addEventListener("toggle",()=>{if(extra.open&&!extra.dataset.loaded){extra.dataset.loaded="1";extra.insertAdjacentHTML("beforeend",body(r)+(r.video?.youtubeId?videoCard(r):""));window.NTSS_EVENTS?.mount(extra)}});
  }
  show();
 }
 window.addEventListener("pagehide",stopAudio);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stopAudio()});
 const observer=new MutationObserver(()=>{if(utterance&&!document.querySelector(".ntss-visual-studio"))stopAudio();document.querySelectorAll(".ntss-visual-studio:not([data-ready])").forEach(studio)});
 observer.observe(document.documentElement,{childList:true,subtree:true});

 function mount(root){
  const nodes=root?root.querySelectorAll("[data-video-id]"):[];
  for(const node of nodes){
   if(node.dataset.explainBound)continue;
   node.dataset.explainBound="1";
   node.addEventListener("click",()=>play(node));
  }
 }

 return {render,get,has,play,mount,count:()=>Object.keys(window.NTSS_EXPLAIN||{}).length};
})();
