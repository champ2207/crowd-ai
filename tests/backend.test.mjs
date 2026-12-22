import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import ts from 'typescript';
const sql=new PGlite();
await sql.exec(readFileSync('supabase/migrations/20261222000000_crowd.sql','utf8'));
const {parameters}=await import('../lib/database.ts');
globalThis.__testEnv={DATABASE_URL:'test',ADMIN_EMAIL:'admin@example.test'};
const identities=new WeakMap();
globalThis.__testAuth={identity:async req=>{
 const user=identities.get(req);return user?{...user,admin:user.email===globalThis.__testEnv.ADMIN_EMAIL}:null;
},authClient:async()=>null};
globalThis.__testQuery={
 databaseUrl:()=>globalThis.__testEnv.DATABASE_URL,
 query:async(text,...values)=>{const result=await sql.query(parameters(text),values);return {rows:result.rows,count:result.affectedRows};},
 batch:async statements=>sql.transaction(async transaction=>{
  for(const [text,values] of statements)await transaction.query(parameters(text),values);
 })
};
const source=readFileSync('app/api/[...path]/route.ts','utf8')
 .replace('import { authClient, identity } from "../../../lib/auth";','const {identity}=globalThis.__testAuth; const authClient=()=>globalThis.__testAuth.authClient();')
 .replace('import { batch, databaseUrl, query, type SqlValue } from "../../../lib/database";','const {batch,databaseUrl,query}=globalThis.__testQuery; type SqlValue=string|number|null;')
 .replace('const E=process.env;','const E=globalThis.__testEnv;');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {GET,POST}=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'));
const alice={id:'alice',email:'alice@example.test'},bob={id:'bob',email:'bob@example.test'},admin={id:'admin',email:'admin@example.test'};
let count=0;
async function call(path,user=null,body,expected=200){
 const headers={};
 if(body!==undefined)headers['content-type']='application/json';
 const req=new Request('https://example.test/api/'+path,{method:body===undefined?'GET':'POST',headers,...(body===undefined?{}:{body:JSON.stringify(body)})});
 if(user)identities.set(req,user);
 const res=await (body===undefined?GET:POST)(req),json=await res.json();
 assert.equal(res.status,expected,path+' '+JSON.stringify(json));count++;
 return json;
}
assert.equal((await call('health')).database,'PostgreSQL');
assert.equal((await call('me')).signed_in,false);await call('admin',null,undefined,401);await call('register',null,{display_name:'Guest'},401);
await call('auth/request',null,{email:'alice@example.test'},503);
let requestedEmail;
globalThis.__testAuth.authClient=async()=>({auth:{
 signInWithOtp:async({email})=>{requestedEmail=email;return {error:null};},
 verifyOtp:async({email,token,type})=>({error:email===requestedEmail&&token==='123456'&&type==='email'?null:{status:400}}),
 signOut:async({scope})=>({error:scope==='local'?null:{status:400}})
}});
await call('auth/request',null,{email:'bad email'},400);
await call('auth/request',null,{email:'Alice@EXAMPLE.test'});
assert.equal(requestedEmail,'alice@example.test');
await call('auth/verify',null,{email:requestedEmail,token:'000000'},400);
await call('auth/verify',null,{email:requestedEmail,token:'123456'});
await call('auth/signout',null,{});
for(const [u,name] of [[alice,'Alice'],[bob,'Bob'],[admin,'Test Admin']])await call('register',u,{display_name:name});
await call('admin',alice,undefined,403);
let org=(await call('organizations',alice,{name:'Synthetic test organization'},201)).id;
await call('subscriptions',alice,{organization_id:org,plan_id:'municipal'},403);
await call('admin/decision',admin,{id:org,kind:'organization',status:'approved'});
let loc=(await call('locations',alice,{organization_id:org,name:'Synthetic test park',kind:'Park'},201)).id;
await call('analytics',bob,{count:2,area:25,sample:true,organization_id:org,location_id:loc},403);
await call('analytics',alice,{count:14,area:25,sample:true,organization_id:org,location_id:loc},201);
assert.equal((await call('analytics',alice)).rows[0].density,0.56);assert.equal((await call('analytics',bob)).rows.length,0);
await call('analytics',alice,{count:-1,area:25,sample:true},400);
let sub=(await call('subscriptions',alice,{organization_id:org,plan_id:'municipal'},201)).id;
await call('subscriptions',alice,{organization_id:org,plan_id:'municipal'},409);
await call('admin/decision',admin,{id:sub,kind:'subscription',status:'approved'});
assert.equal((await call('subscriptions',alice)).rows[0].status,'approved');
await call('partnerships',alice,{organization_id:org,organization_name:'Test',venue_kind:'Park',sources:12,goal:'Anonymous test'},201);
await call('admin/catalog',admin,{init:true});
assert.equal((await sql.query('SELECT COUNT(*)::int n FROM crowd.plans')).rows[0].n,3);
assert.equal((await sql.query('SELECT COUNT(*)::int n FROM crowd.statistics')).rows[0].n,5);
await call('admin/catalog',admin,{id:'municipal',monthly_uzs:12300000});assert.equal((await call('public')).plans.find(p=>p.id==='municipal').monthly_uzs,12300000);
await call('ai',alice,{question:'Summarize',language:'uz',organization_id:org},503);
globalThis.__testEnv.OPENAI_API_KEY='TEST_ONLY_MOCK';
const old=globalThis.fetch;globalThis.fetch=async(url,opts)=>{assert.equal(url,'https://api.openai.com/v1/responses');const payload=JSON.parse(opts.body);assert.equal(payload.store,false);assert.ok(payload.input.includes('14'));return new Response(JSON.stringify({output:[{content:[{type:'output_text',text:'MOCK AI report on synthetic data'}]}]}),{status:200})};
try{let ai=await call('ai',alice,{question:'Summarize',language:'uz',organization_id:org});assert.equal(ai.source_count,1);assert.match(ai.answer,/MOCK/);await call('ai',bob,{question:'Summarize'},403)}finally{globalThis.fetch=old}
await call('reports',alice,{title:'Mock report',body:'Synthetic test'},201);assert.equal((await call('reports',bob)).rows.length,0);assert.equal((await call('reports',alice)).rows.length,1);
assert.equal((await call('admin',admin)).counts.analytics,1);
console.log(count+' API contract checks passed. OpenAI mocked; no paid calls, no real identities.');
for(const headers of [{'origin':'https://evil.example','content-type':'application/json'},{'sec-fetch-site':'cross-site','content-type':'application/json'}]){
 const res=await POST(new Request('https://example.test/api/register',{method:'POST',headers,body:'{"display_name":"Test"}'}));assert.equal(res.status,403);
}
const {runInNewContext}=await import('node:vm');
const app=readFileSync('public/app.js','utf8');
const upload=app.slice(app.indexOf('const uploadTypes='),app.indexOf('const zones='));
const check=runInNewContext(upload+';fileError');
assert.equal(check({type:'image/jpeg',size:4000}),'');assert.equal(check({type:'image/png',size:4000}),'');assert.equal(check({type:'image/webp',size:4000}),'');assert.notEqual(check({type:'image/svg+xml',size:4000}),'');assert.notEqual(check({type:'image/png',size:21*1024*1024}),'');assert.notEqual(check({type:'video/mp4',size:4000},false),'');assert.notEqual(check({type:'image/jpeg',size:0}),'');
console.log('2 cross-origin rejection and 7 upload validation checks passed.');
const geom=app.slice(app.indexOf('function overlap('),app.indexOf('async function detectFaces('));
const g=runInNewContext(geom+';({bodyDuplicate,faceDuplicate,joinPeople,filterPeople})',{vision:{confidence:.35}});
const B=(x,y,w,h)=>({bbox:[x,y,w,h],score:.9,class:'person'});
assert.equal(g.filterPeople([B(0,0,100,100)],120,120).length,1);
assert.equal(g.bodyDuplicate([0,0,80,110],[5,5,75,100]),true);
assert.equal(g.bodyDuplicate([0,0,80,100],[40,20,70,100]),false);
assert.equal(g.faceDuplicate([0,0,20,20],[2,1,19,20]),true);
assert.equal(g.joinPeople([B(0,0,60,100)],[B(15,3,20,20)]).length,1);
assert.equal(g.joinPeople([B(0,0,60,100)],[B(15,3,20,20),B(31,28,15,15)]).length,2);
console.log('6 geometry and overlapping-person regression checks passed.');
const yolox=runInNewContext(readFileSync('public/yolox.js','utf8')+';CROWD_YOLO');
const scores=new Float32Array(8400*85);let i=80*20+30,j=i*85;
scores.set([.5,.5,Math.log(8),Math.log(12),.9,.9],j);
let boxes=yolox.decode(scores,[1,8400,85],1,640,640,.4);
assert.equal(boxes.length,1);assert.ok(Math.abs(boxes[0].bbox[0]-212)<.01);assert.ok(Math.abs(boxes[0].bbox[1]-116)<.01);
assert.equal(yolox.decode(scores,[1,8400,85],1,640,640,.9).length,0);
assert.equal(yolox.nms([B(0,0,40,40),B(2,2,40,40),B(60,0,40,40)]).length,2);
assert.throws(()=>yolox.decode(scores,[1,8400,84],1,640,640,.4));
console.log('6 YOLOX decoding, threshold and duplicate suppression regression checks passed.');
const product=readFileSync('public/product.js','utf8');const replyCode=product.slice(product.indexOf('function assistantReply('),product.indexOf('function paintChat('));
const assistant=runInNewContext(replyCode+';assistantReply',{uiLang:'uz',dual:(a,b)=>a,backendPublic:null,reportRows:[]});
assert.match(assistant('14 odam 25 m² maydon zichligi qancha?'),/0[.,]56/);
assert.match(assistant('5 obyekt va har birida 12 kamera narxi qancha?'),/12/);
assert.match(assistant('12 kamera, 6 tekshiruv, 3 daqiqa qo‘lda, 1 daqiqa AI — qancha vaqt tejaladi?'),/144/);
assert.match(assistant('Hisobot xulosasini tuz'),/0 saqlangan/);
console.log('4 assistant calculations / prepared-question checks passed.');
// YuNet decoder, score threshold and overlap handling: independent synthetic tensors.
const yu=runInNewContext(readFileSync('public/yunet.js','utf8')+';CROWD_FACE');
const heads={};for(const stride of [8,16,32]){let n=(640/stride)**2;heads['cls_'+stride]={data:new Float32Array(n)};heads['obj_'+stride]={data:new Float32Array(n)};heads['bbox_'+stride]={data:new Float32Array(n*4)}}
let cell=80*20+30;heads.cls_8.data[cell]=.9;heads.obj_8.data[cell]=.9;heads.bbox_8.data.set([.5,.5,Math.log(5),Math.log(6)],cell*4);
let y=yu.decode(heads,1,640,640,.72);assert.equal(y.length,1);assert.equal(y[0].face,true);assert.ok(Math.abs(y[0].bbox[0]-224)<.01);assert.ok(Math.abs(y[0].bbox[1]-140)<.01);
assert.equal(yu.decode(heads,1,640,640,.95).length,0);assert.equal(yu.decode(heads,1,100,100,.72).length,0);assert.equal(yu.nms([B(0,0,20,20),B(1,1,20,20),B(28,0,20,20)]).length,2);assert.throws(()=>yu.decode({},1,640,640));assert.equal(g.faceDuplicate([1,2,20,20],[1,2,19,19]),true);assert.equal(g.faceDuplicate([1,2,20,20],[24,2,19,19]),false);
const validateStream=runInNewContext(app.slice(app.indexOf('function validStreamAddress('),app.indexOf('function bindLiveCamera('))+';validStreamAddress',{URL});
assert.equal(validateStream('https://example.test/live.m3u8'),'https://example.test/live.m3u8');
for(const url of ['http://example.test/live','rtsp://example.test/live','https://u:p@example.test/live','https://example.test/live?token=x','https://example.test/live#x'])assert.throws(()=>validateStream(url));
console.log('10 YuNet decoder / face geometry and 6 stream-address checks passed.');
await call('analytics',alice,{count:8,area:20,method:'face',sample:false},201);
assert.match((await call('analytics',alice)).rows.find(r=>r.people===8).source,/yuzlar/);
console.log('Face-based SQL analytics source persisted and distinguished.');
const hy=runInNewContext(readFileSync('public/hybrid.js','utf8')+';CROWD_HYBRID');
const body=[B(30,30,70,180),B(160,32,65,180),B(280,40,70,180)];
const faces=[B(52,35,22,25),B(54,36,22,25),B(430,50,28,30)];
let combined=hy.fuse(body,faces,640,480),hyJson=hy.json(combined);
assert.equal(hyJson.total_people,4);assert.equal(hyJson.counted_by_body,3);assert.equal(hyJson.counted_by_face,1);assert.equal(hyJson.people.length,4);assert.match(hyJson.duplicates_or_notes[0],/1 ta yuz/);
assert.equal(hy.json(hy.fuse([B(1,2,3,4)],[],640,480)).total_people,0);
assert.equal(hy.json(hy.fuse([B(1,2,3,4)],[],640,480)).uncertain.length,1);
assert.equal(hy.json(hy.fuse([],[],640,480)).total_people,0);
assert.equal(hy.json(hy.fuse(body,[],640,480,{faceFailed:true})).total_people,3);
assert.equal(hy.json(hy.fuse(body,[],640,480,{faceFailed:true})).confidence,'low');
combined.candidates[0].state='excluded';hyJson=hy.json(combined);assert.equal(hyJson.total_people,3);assert.equal(hyJson.counted_by_body+hyJson.counted_by_face,hyJson.total_people);
assert.equal((await call('public')).plans.find(p=>p.id==='pilot').monthly_uzs,490000);
await call('analytics',alice,{count:4,area:20,method:'hybrid',sample:true},201);assert.match((await call('analytics',alice)).rows.find(r=>r.people===4).source,/tana \+ yuz/);
console.log('Hybrid count, rear-facing body, face-only, duplicate, low confidence, human review, and plan tests passed.');
const cv=runInNewContext(readFileSync('public/video-counter.js','utf8')+';CROWD_VIDEO');
assert.equal(cv.schedule(1).length,3);assert.equal(cv.schedule(500).length,120);
assert.equal(cv.schedule(.01).length,1);assert.equal(cv.schedule(3)[0],0);
assert.ok(cv.schedule(3).at(-1)<3);assert.throws(()=>cv.schedule(Infinity));
let vs=cv.summary([{time:0,count:3},{time:1,count:3},{time:2,count:5},{time:3,count:1}]);
assert.equal(vs.frames,4);assert.equal(vs.min,1);assert.equal(vs.max,5);assert.equal(vs.average,3);assert.equal(vs.peak_time,2);assert.equal(cv.summary([]).max,null);
console.log('Video: chronological sample schedule and occupancy summary checks passed.');

await sql.close();
