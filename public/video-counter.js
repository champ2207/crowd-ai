/* Deterministic, bounded sampling of a local video. Counts are per frame, not unique visitors. */
const CROWD_VIDEO=(()=>{
 function schedule(duration,maxFrames=120){
  if(!Number.isFinite(duration)||duration<=0)throw Error('Invalid video duration');
  const end=Math.max(0,duration-.04),n=Math.min(maxFrames,Math.max(1,Math.ceil(end/.5)+1));
  return Array.from({length:n},(_,i)=>n===1?0:end*i/(n-1));
 }
 function summary(rows){
  if(!rows.length)return {frames:0,min:null,max:null,average:null,peak_time:null};
  let peak=rows[0],min=peak.count,sum=0;
  for(const r of rows){if(r.count>peak.count)peak=r;min=Math.min(min,r.count);sum+=r.count}
  return {frames:rows.length,min,max:peak.count,average:Math.round(sum/rows.length*10)/10,peak_time:peak.time};
 }
 function time(s){const sec=Math.max(0,Math.floor(s));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
 return {schedule,summary,time};
})();

/* Decode sampled media frames in chronological order. The media stays in the browser. */
function seekVideoFrame(v,t){return new Promise((resolve,reject)=>{
 if(Math.abs(v.currentTime-t)<.005&&v.readyState>=2){resolve();return}
 let timer;const done=err=>{clearTimeout(timer);v.removeEventListener('seeked',ok);v.removeEventListener('error',fail);err?reject(err):resolve()};const ok=()=>done(),fail=()=>done(Error('Video kadri ochilmadi'));
 v.addEventListener('seeked',ok,{once:true});v.addEventListener('error',fail,{once:true});timer=setTimeout(()=>done(Error('Video kadrini ochish vaqti tugadi')),12000);try{v.currentTime=t}catch(e){done(e)}
})}
function paintVideoProgress(){
 const el=document.getElementById('videoProgressPanel');if(!el)return;
 const job=vision.videoJob;el.classList.toggle('hidden',!job);if(!job){el.innerHTML='';return}
 const s=CROWD_VIDEO.summary(job.rows),last=job.rows.at(-1),pct=Math.round(100*s.frames/job.times.length),finished=job.status==='done',paused=job.status==='paused',error=job.status==='error';
 const t=(uz,ru)=>L(uz,ru),val=x=>x===null?'—':x;
 el.innerHTML=`<div class="video-progress-head"><div><strong>${t('Video tahlili','Анализ видео')}</strong><small>${finished?t('Yakunlandi','Завершено'):paused?t('Pauza','Пауза'):error?t('Tahlil to‘xtadi','Анализ остановлен'):t('Kadrlar ketma-ket tahlil qilinmoqda','Последовательный анализ кадров')}</small></div><span class="tag blue">${pct}%</span></div>
 <progress value="${s.frames}" max="${job.times.length}" aria-label="${t('Tahlil jarayoni','Ход анализа')}"></progress><div class="video-progress-meta"><span>${s.frames} / ${job.times.length} ${t('kadr','кадров')}</span><span>${CROWD_VIDEO.time(last?.time||0)} / ${CROWD_VIDEO.time(job.duration)}</span></div>
 <div class="video-metrics"><div><small>${t('Oxirgi kadr','Последний кадр')}</small><strong>${last?.count??'—'}</strong></div><div><small>${t('Eng yuqori','Максимум')}</small><strong>${val(s.max)}</strong></div><div><small>${t('O‘rtacha','Среднее')}</small><strong>${val(s.average)}</strong></div></div>
 <p class="muted tiny">${t('Tanlangan kadrlar orasidagi vaqt:','Интервал между выбранными кадрами:')} ${job.times.length>1?(job.times[1]-job.times[0]).toFixed(2):'—'} s. ${t('Bir odam turli kadrlarda qayta ko‘rinishi mumkin. Kadr sonlari qo‘shilmaydi; bu noyob tashrifchilar hisobi emas.','Один человек может появляться в нескольких кадрах. Числа не суммируются и не означают уникальных посетителей.')}</p>
 <div class="controlbar">${!finished?'<button class="secondary" id="videoPause">'+(paused||error?t('Davom ettirish','Продолжить'):t('Pauza','Пауза'))+'</button>':''}<button class="secondary" id="videoCSV" ${s.frames?'':'disabled'}>CSV · ${t('vaqt kesimi','по времени')}</button><button class="secondary" id="videoJSON" ${s.frames?'':'disabled'}>JSON</button></div>`;
 document.getElementById('videoPause')?.addEventListener('click',()=>{if(job.status==='paused'||job.status==='error'){job.status='running';paintVideoProgress();runVideoFrames(job)}else{job.status='paused';paintVideoProgress()}});
 document.getElementById('videoCSV').onclick=()=>downloadRows([['time_seconds','people','body','face','uncertain','model'],...job.rows.map(r=>[r.time,r.count,r.body,r.face,r.uncertain,r.model])],'crowd-ai-video.csv');
 document.getElementById('videoJSON').onclick=()=>{const data={duration_seconds:job.duration,complete:job.status==='done',planned_frames:job.times.length,...CROWD_VIDEO.summary(job.rows),analyzed_frames:job.rows.length,frames:job.rows,notes:['Sampled frame occupancy, not unique people across time.']};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='crowd-ai-video.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
}
async function startVideoFile(v,epoch,kind='FOYDALANUVCHI VIDEOSI'){
 if(epoch!==vision.epoch)return;
 let times;try{times=CROWD_VIDEO.schedule(v.duration)}catch{stopVision(true);message('Video davomiyligi aniqlanmadi. MP4 yoki WEBM faylini tanlang.');return}
 v.pause();vision.source=v;vision.kind=kind;vision.running=false;
 const job={epoch,source:v,duration:v.duration,times,rows:[],status:'running',working:false,preferYOLO:true};
 vision.videoJob=job;$('#feedStatus').textContent=vision.kind;$('#visionCount').textContent='…';drawInput();paintVideoProgress();message('Video kadrlarini tahlil qilish uchun model yuklanmoqda…');
 runVideoFrames(job);
}
async function runVideoFrames(job){
 if(job.working||job.status!=='running'||job!==vision.videoJob)return;job.working=true;
 const active=()=>job===vision.videoJob&&job.epoch===vision.epoch&&!!$('#visionCanvas');
 try{
  while(active()&&job.status==='running'&&job.rows.length<job.times.length){
   while(active()&&(vision.busy||benchState.busy))await new Promise(r=>setTimeout(r,100));
   if(!active()||job.status!=='running')break;
   const index=job.rows.length,seconds=job.times[index],v=job.source;vision.busy=true;
   document.body.classList.add('analysis-running');
   try{
    await seekVideoFrame(v,seconds);if(!active())break;
    const w=v.videoWidth,h=v.videoHeight;let bodies,faces=[],faceFailed=false,model='YOLOX-s';
    const status=s=>{if(active())setVStatus(s)};
    if(job.preferYOLO){try{bodies=await CROWD_YOLO.detectFrame(v,status,vision.confidence)}catch(e){job.preferYOLO=false;console.warn('YOLOX video fallback',e?.message)}}
    if(!active())break;
    if(!job.preferYOLO){model='COCO-SSD';const m=await getModel();if(!active())break;bodies=filterPeople(await m.detect(v,100,vision.confidence),w,h)}
    if(!active())break;
    try{faces=await detectFaces(v,w,h,job.epoch,active,true)}catch{faceFailed=true}
    if(!active())break;
    const result=CROWD_HYBRID.fuse(bodies,faces,w,h,{faceFailed,bodyFallback:!job.preferYOLO}),j=CROWD_HYBRID.json(result);
    vision.hybridResult=result;vision.detectorLabel=model+(faceFailed?' · faqat tana':' + YuNet');vision.lastFallback=!job.preferYOLO;
    job.rows.push({time:Number(seconds.toFixed(3)),count:j.total_people,body:j.counted_by_body,face:j.counted_by_face,uncertain:j.uncertain.length,model:vision.detectorLabel,confidence:j.confidence});
    vision.history.push({t:seconds*1000,n:j.total_people});vision.history=vision.history.slice(-8);
    applyHybridResult();$('#feedStatus').textContent='VIDEO · '+CROWD_VIDEO.time(seconds);$('#countUnit').textContent=L('Oxirgi tahlil qilingan kadr','Последний обработанный кадр');setVStatus('Model tayyor');paintVideoProgress();
    message(L('Video: '+job.rows.length+' / '+job.times.length+' kadr tahlil qilindi.','Видео: '+job.rows.length+' / '+job.times.length+' кадров обработано.'));
   }finally{vision.busy=false;document.body.classList.remove('analysis-running')}
   await new Promise(r=>setTimeout(r,25));
  }
  if(active()&&job.rows.length===job.times.length){job.status='done';message(L('Video tahlili yakunlandi. CSV yoki JSON hisobotini yuklab oling.','Анализ видео завершён. Скачайте CSV или JSON.'))}
 }catch(e){if(active()){job.status='error';message(L('Video tahlili to‘xtadi. Qayta urinib ko‘ring yoki boshqa format tanlang.','Анализ видео остановлен. Повторите или выберите другой формат.'));console.warn(e?.message)}}
 finally{job.working=false;if(active()){paintVideoProgress();syncQuick();if(job.status==='running'&&job.rows.length<job.times.length)runVideoFrames(job)}}
}

function loadSampleVideo(){
 stopVision(true);quickSample=null;vision.area=0;if($('#area'))$('#area').value='';const epoch=vision.epoch;
 const v=document.createElement('video');v.preload='auto';v.muted=true;v.playsInline=true;vision.pendingVideo=v;
 v.onloadeddata=()=>{if(epoch!==vision.epoch)return;v.onloadeddata=null;vision.pendingVideo=null;startVideoFile(v,epoch,'SINTETIK DEMO VIDEO')};
 v.onerror=()=>{if(epoch===vision.epoch){stopVision();message('Demo video ochilmadi. O‘z videongizni yuklang.')}};
 message('Sintetik demo video ochilmoqda…');v.src='./sample-video.mp4';
}
