/* Body-first anonymous counting. A face is supplementary evidence, not identity.
   A face is matched at most once to a body. Human review handles scene semantics. */
const CROWD_HYBRID=(()=>{
const center=b=>[b[0]+b[2]/2,b[1]+b[3]/2];
function overlap(a,b){const [x,y,w,h]=a,[X,Y,W,H]=b;const v=Math.max(0,Math.min(x+w,X+W)-Math.max(x,X))*Math.max(0,Math.min(y+h,Y+H)-Math.max(y,Y));return {iou:v/(w*h+W*H-v||1),cover:v/Math.min(w*h,W*H)}}
function unique(items,kind){const out=[];for(const p of items.filter(p=>p?.bbox?.length===4&&p.bbox.every(Number.isFinite)&&p.bbox[2]>0&&p.bbox[3]>0).sort((a,b)=>(b.score||0)-(a.score||0))){if(!out.some(q=>{const a=p.bbox,b=q.bbox,o=overlap(a,b),[x,y]=center(a),[X,Y]=center(b);return o.iou>(kind==='face'?.3:.58)||(o.cover>.72&&Math.abs(x-X)<.25*Math.min(a[2],b[2])&&Math.abs(y-Y)<.27*Math.min(a[3],b[3]))}))out.push(p)}return out}
function matchCost(b,f){const [x,y,w,h]=b.bbox,[fx,fy]=center(f.bbox),fw=f.bbox[2],fh=f.bbox[3];if(fx<x-w*.10||fx>x+w*1.10||fy<y-h*.18||fy>y+h*.60||fw>w*1.18||fh>h*.75)return Infinity;return Math.abs(fx-(x+w/2))/Math.max(w,1)+Math.abs(fy-(y+h*.17))/Math.max(h,1)*1.6}
function location(box,w,h){const [x,y]=center(box),a=x<w/3?'chap':x>w*2/3?'o‘ng':'markaz',b=y<h/3?'yuqori':y>h*2/3?'pastki':'o‘rta';return b+' '+a+' qism'}
function fuse(bodyHits,faceHits,w,h,opts={}){
const bodies=unique(bodyHits,'body'),faces=unique(faceHits,'face'),notes=[],candidates=[],pairs=[],matchedBodies=new Set,matchedFaces=new Set;
for(let bi=0;bi<bodies.length;bi++)for(let fi=0;fi<faces.length;fi++){const cost=matchCost(bodies[bi],faces[fi]);if(Number.isFinite(cost))pairs.push({bi,fi,cost})}
pairs.sort((a,b)=>a.cost-b.cost);
for(const {bi,fi} of pairs){if(matchedBodies.has(bi)||matchedFaces.has(fi))continue;matchedBodies.add(bi);matchedFaces.add(fi)}
if(matchedFaces.size)notes.push(matchedFaces.size+' ta yuz tana bilan moslashtirildi va qayta sanalmadi.');
if(opts.faceFailed)notes.push('Yuz detektori mavjud emas: faqat tana natijasi ko‘rsatilmoqda.');
if(opts.bodyFallback)notes.push('Tana hisobida tezkor zaxira detektor ishlatildi.');
for(let i=0;i<bodies.length;i++){const p=bodies[i],b=p.bbox;const tiny=b[3]<Math.max(9,h*.018)||b[2]<Math.max(5,w*.007);candidates.push({...p,method:'body',face:false,state:tiny?'uncertain':'counted',reason:tiny?'Juda kichik yoki uzoqdagi tana':''})}
for(let i=0;i<faces.length;i++){if(matchedFaces.has(i))continue;const p=faces[i],b=p.bbox;const tiny=Math.min(b[2],b[3])<Math.max(8,Math.min(w,h)*.012);const ambiguous=pairs.some(q=>q.fi===i&&q.cost<.42);candidates.push({...p,method:'face',face:true,state:tiny||ambiguous?'uncertain':'counted',reason:tiny?'Juda kichik yuz':ambiguous?'Tana bilan mosligi noaniq':''})}
candidates.sort((a,b)=>{const [x,y]=center(a.bbox),[X,Y]=center(b.bbox);return Math.floor(y/Math.max(h*.12,1))-Math.floor(Y/Math.max(h*.12,1))||x-X});
return {candidates:candidates.map((p,i)=>({...p,candidateId:i+1,location:location(p.bbox,w,h)})),notes,opts}
}
function json(result){const counted=result.candidates.filter(p=>p.state==='counted'),uncertain=result.candidates.filter(p=>p.state==='uncertain'),excluded=result.candidates.filter(p=>p.state==='excluded');return {total_people:counted.length,counted_by_body:counted.filter(p=>p.method==='body').length,counted_by_face:counted.filter(p=>p.method==='face').length,people:counted.map((p,i)=>({id:i+1,method:p.method,location:p.location})),uncertain:uncertain.map(p=>p.location+' — '+(p.reason||'Operator tekshiruvi kerak')),duplicates_or_notes:[...result.notes,...(result.operatorNote?.trim()?['Operator izohi: '+result.operatorNote.trim()]:[]),...excluded.map(p=>p.location+' — '+(p.reason||'Operator hisobdan chiqardi')),'Ko‘zgu, plakat, ekran, haykal, maneken va kollaj avtomatik ishonchli ajratilmaydi; operator tekshirishi kerak.'],confidence:result.opts?.faceFailed||result.opts?.bodyFallback||uncertain.length?'low':'medium'}}
return {fuse,json,matchCost,unique};
})();
