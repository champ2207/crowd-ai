/* YOLOX-s (Megvii, Apache-2.0), ONNX Runtime Web (MIT).
   Model: https://huggingface.co/skillsafe-ai/yolox-s
   Inference is local. Only public model weights are fetched. */
const CROWD_YOLO=(()=>{
const N=640,MODEL='https://huggingface.co/skillsafe-ai/yolox-s/resolve/main/yolox_s.onnx',CDN='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
let session=null,loading=null;
function iou(a,b){let [x,y,w,h]=a,[X,Y,W,H]=b;let n=Math.max(0,Math.min(x+w,X+W)-Math.max(x,X))*Math.max(0,Math.min(y+h,Y+H)-Math.max(y,Y));return n/(w*h+W*H-n||1)}
function nms(items,threshold=.45){const out=[];for(const p of items.slice().sort((a,b)=>b.score-a.score)){if(!out.some(q=>iou(p.bbox,q.bbox)>threshold))out.push(p);if(out.length>=300)break}return out}
function decode(data,dims,ratio,width,height,confidence=.25){
 if(dims.length!==3||dims[0]!==1||dims[1]!==8400||dims[2]!==85)throw Error('Unexpected YOLOX output shape');
 // Official exported weights return undecoded grid offsets. Also accept decoded center coordinates.
 let mean=0;for(let i=0;i<8400;i+=100)mean+=Math.abs(data[i*85]);const raw=mean/84<20;
 const hits=[];let idx=0;
 for(const stride of [8,16,32])for(let gy=0;gy<N/stride;gy++)for(let gx=0;gx<N/stride;gx++,idx++){
 const j=idx*85,score=data[j+4]*data[j+5];if(!Number.isFinite(score)||score<confidence)continue;
 let max=0;for(let c=6;c<85;c++)max=Math.max(max,data[j+c]);if(max>data[j+5]*1.15)continue;
 const cx=(raw?(data[j]+gx)*stride:data[j])/ratio,cy=(raw?(data[j+1]+gy)*stride:data[j+1])/ratio,w=(raw?Math.exp(data[j+2])*stride:data[j+2])/ratio,h=(raw?Math.exp(data[j+3])*stride:data[j+3])/ratio;
 if(![cx,cy,w,h].every(Number.isFinite)||w<3||h<4||cx<0||cy<0||cx>width||cy>height)continue;
 const x=Math.max(0,cx-w/2),y=Math.max(0,cy-h/2),x2=Math.min(width,cx+w/2),y2=Math.min(height,cy+h/2);
 if(x2-x<3||y2-y<4)continue;hits.push({bbox:[x,y,x2-x,y2-y],score,class:'person'});
 }
 return nms(hits);
}
async function getSession(status){if(session)return session;if(loading)return loading;loading=(async()=>{
 status('YOLOX AI yuklanmoqda (36 MB)…');if(!window.ort)await script(CDN+'ort.min.js');window.ort.env.wasm.wasmPaths=CDN;window.ort.env.wasm.numThreads=1;
 session=await window.ort.InferenceSession.create(MODEL,{executionProviders:['wasm'],graphOptimizationLevel:'all'});
 return session;
})().finally(()=>{loading=null});return loading}
function activeBounds(src,w,h){const c=document.createElement('canvas');c.width=64;c.height=64;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(src,0,0,64,64);const d=ctx.getImageData(0,0,64,64).data;const blackRow=y=>{let dark=0;for(let x=0;x<64;x++){const i=(y*64+x)*4;if(d[i]<12&&d[i+1]<12&&d[i+2]<12)dark++}return dark>=63};let top=0,bottom=64;while(top<12&&blackRow(top))top++;while(bottom>52&&blackRow(bottom-1))bottom--;return [0,Math.max(0,Math.floor(top*h/64)-2),w,Math.min(h,Math.ceil(bottom*h/64)+2)-Math.max(0,Math.floor(top*h/64)-2)]}
async function cropDetect(sess,src,rect,confidence){const [x,y,w,h]=rect,ratio=Math.min(N/w,N/h),canvas=document.createElement('canvas');canvas.width=N;canvas.height=N;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle='rgb(114,114,114)';ctx.fillRect(0,0,N,N);ctx.drawImage(src,x,y,w,h,0,0,Math.round(w*ratio),Math.round(h*ratio));const rgba=ctx.getImageData(0,0,N,N).data,plane=N*N,input=new Float32Array(plane*3);for(let i=0,p=0;i<plane;i++,p+=4){input[i]=rgba[p+2];input[plane+i]=rgba[p+1];input[plane*2+i]=rgba[p]}
 const tensor=new window.ort.Tensor('float32',input,[1,3,N,N]);let results;try{results=await sess.run({[sess.inputNames[0]]:tensor});const t=results[sess.outputNames[0]];return decode(t.data,t.dims,ratio,w,h,confidence).map(p=>({...p,bbox:[p.bbox[0]+x,p.bbox[1]+y,p.bbox[2],p.bbox[3]]}))}finally{tensor.dispose?.();if(results)Object.values(results).forEach(t=>t.dispose?.())}}
async function detect(src,epoch,isCurrent,status,confidence=.25){const w=src.naturalWidth||src.videoWidth,h=src.naturalHeight||src.videoHeight;if(!w||!h)throw Error('Invalid image');const sess=await getSession(status);if(!isCurrent(epoch))return [];
 status('YOLOX: asosiy kadr tahlili…');const bounds=activeBounds(src,w,h);const all=await cropDetect(sess,src,bounds,Math.max(.25,confidence));const fullCount=all.length;if(!isCurrent(epoch))return [];
 // Four overlapping crops improve small-person recall. Keep only boxes not truncated at internal crop edges.
 const [bx,by,bw,bh]=bounds,tw=Math.round(bw*.62),th=Math.round(bh*.62);let ix=0;for(const y of [by,by+bh-th])for(const x of [bx,bx+bw-tw]){
 if(!isCurrent(epoch))return [];status('YOLOX: kichik obyektlar '+(++ix)+'/4');await new Promise(r=>setTimeout(r,15));const part=await cropDetect(sess,src,[x,y,tw,th],Math.max(.35,confidence+.05));
 for(const p of part){const [px,py,pw,ph]=p.bbox;if((x>bx&&px<=x+3)||(y>by&&py<=y+3)||(x+tw<bx+bw&&px+pw>=x+tw-3)||(y+th<by+bh&&py+ph>=y+th-3))continue;
 if(pw*ph>bw*bh*.022)continue;
 const duplicate=all.some(q=>{const [X,Y,W,H]=q.bbox;const inter=Math.max(0,Math.min(px+pw,X+W)-Math.max(px,X))*Math.max(0,Math.min(py+ph,Y+H)-Math.max(py,Y));const cover=inter/(pw*ph||1);return iou(p.bbox,q.bbox)>.28||cover>.48||(Math.abs(px+pw/2-X-W/2)<.24*Math.max(pw,W)&&Math.abs(py+ph/2-Y-H/2)<.24*Math.max(ph,H))});if(!duplicate)all.push(p);
 }}
 const result=nms(all,.42);result.fullCount=fullCount;return result;
}
async function detectFrame(src,status,confidence=.4){const w=src.videoWidth||src.naturalWidth,h=src.videoHeight||src.naturalHeight;if(!w||!h)throw Error("Invalid video frame");const sess=await getSession(status);return cropDetect(sess,src,activeBounds(src,w,h),Math.max(.25,confidence))}
return {detect,detectFrame,decode,nms};
})();
