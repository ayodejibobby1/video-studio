import {catalog,scenes,renderBrowser,supportedFormat} from './browser-render.mjs';
const DB_NAME='ab-video-studio-local-v1';
const data={projects:[],jobs:[],captures:[],audios:[]};
let db,busy=false,ready, audioContext;
function openDB(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(DB_NAME,1);
    request.onupgradeneeded=()=>{for(const store of ['meta','assets'])request.result.createObjectStore(store);};
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error('Close other Studio tabs and try again.'));
  });
}
function read(store,key){return new Promise((res,rej)=>{const tx=db.transaction(store),r=tx.objectStore(store).get(key);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
function write(store,key,value){return new Promise((res,rej)=>{let tx=db.transaction(store,'readwrite');tx.objectStore(store).put(value,key);tx.oncomplete=res;tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);});}
function save(){return write('meta','state',structuredClone(data));}
async function init(){
  db=await openDB();Object.assign(data,(await read('meta','state'))||{});
  for(const job of data.jobs)if(['queued','running'].includes(job.status)){job.status='failed';job.stage='Interrupted';job.error='Rendering stopped when the page closed.';}
  await save();
}
function ensure(){return ready ||= init();}
export async function asset(key){await ensure();return read('assets',key);}
export function prepareAudio(){
  try{
    if(!audioContext||audioContext.state==='closed'){const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(AC)audioContext=new AC();}
    if(audioContext?.state==='suspended')void audioContext.resume().catch(()=>{});
  }catch{}
}
function normalize(p){
  const clean=(s,n)=>String(s||'').trim().slice(0,n);
  const project={title:clean(p.title,100),brief:clean(p.brief,900),script:clean(p.script,2600),duration:Number(p.duration),category:p.category,style:p.style,aspect:p.aspect,engine:'browser',captureId:p.captureId||'',audioId:p.audioId||'',narration:false};
  if(!project.title||!(project.brief||project.script))throw new Error('Enter a title and a brief or script.');
  for(const [k,key] of [['category','categories'],['style','styles'],['aspect','aspects']])if(!catalog[key].some(([v])=>v===project[k]))throw new Error('Choose a valid '+k+'.');
  if(!Number.isInteger(project.duration)||project.duration<6||project.duration>60)throw new Error('Duration must be between 6 and 60 seconds.');
  const story=scenes(project);
  if(story.length>8)throw new Error('Use up to eight scenes.');
  if(story.some(s=>s.heading.length>100||s.caption.length>240))throw new Error('Use a short heading and a caption of at most 240 characters per scene.');
  if(project.captureId&&!data.captures.some(c=>c.id===project.captureId))throw new Error('Choose a saved screen recording.');
  if(project.audioId&&!data.audios.some(c=>c.id===project.audioId))throw new Error('Choose saved narration audio.');
  const previous=data.projects.find(x=>x.id===p.id);
  return {...project,id:previous?.id||crypto.randomUUID(),updatedAt:new Date().toISOString()};
}
async function importAsset(kind,file,name){
  if(!(file instanceof Blob)||!file.size||file.size>35*1024*1024)throw new Error('Choose a file up to 35 MB.');
  const isAudio=kind==='audios';
  if(isAudio&&!file.type.startsWith('audio/'))throw new Error('Choose an audio file.');
  if(!isAudio&&!['video/mp4','video/webm'].includes(file.type))throw new Error('Choose an MP4 or WebM recording.');
  if(data[kind].length>=20)throw new Error('This device has reached 20 saved '+kind+'.');
  const item={id:crypto.randomUUID(),name:String(name||file.name||'Recording').slice(0,120)};
  await write('assets',item.id,file);data[kind].unshift(item);await save();return item;
}
async function start(job){
  busy=true;job.status='running';job.stage='Recording frames';job.progress=0;
  try{
    await save();
    const captureBlob=job.project.captureId?await asset(job.project.captureId):null,audioBlob=job.project.audioId?await asset(job.project.audioId):null;
    const result=await renderBrowser(job.project,{captureBlob,audioBlob,audioContext,onProgress:p=>{job.progress=p;job.stage='Rendering '+p+'%';}});
    job.stage='Saving export';
    await write('assets',job.id+':video',result.blob);await write('assets',job.id+':srt',result.captions);
    Object.assign(job,{status:'complete',progress:100,stage:'Ready to preview',media:result.media});
  }catch(error){Object.assign(job,{status:'failed',stage:'Render failed',error:error.message||'Export failed.'});}
  finally{
    job.finishedAt=new Date().toISOString();busy=false;
    try{await save();}catch(error){job.status='failed';job.stage='Storage full';job.error='Unable to save history. Free browser storage and try again.';}
  }
}
export async function localApi(url,options={}){
  await ensure();const {pathname,searchParams}=new URL(url,location.origin);
  if(pathname==='/api/studio')return {catalog,...structuredClone(data),format:supportedFormat()};
  if(pathname==='/api/projects'){
    const incoming=JSON.parse(options.body);const p=normalize(incoming);
    if(data.projects.length>=150&&!data.projects.some(x=>x.id===p.id))throw new Error('This device has reached 150 saved projects.');
    data.projects=[p,...data.projects.filter(x=>x.id!==p.id)];await save();return p;
  }
  if(pathname==='/api/captures')return importAsset('captures',options.body,searchParams.get('name'));
  if(pathname==='/api/audio')return importAsset('audios',options.body,searchParams.get('name'));
  if(pathname==='/api/jobs'){
    if(busy||data.jobs.some(j=>['queued','running'].includes(j.status)))throw new Error('Wait for the current video to finish.');
    if(!supportedFormat())throw new Error('Browser video export is not supported on this device.');
    if(data.jobs.length>=100)throw new Error('This device has reached 100 saved renders.');
    const {projectId}=JSON.parse(options.body);
    const project=data.projects.find(x=>x.id===projectId);if(!project)throw new Error('Save your project first.');
    const job={id:crypto.randomUUID(),project:structuredClone(project),status:'queued',stage:'Starting browser recorder',progress:0,createdAt:new Date().toISOString()};
    data.jobs.unshift(job);await save();void start(job);return structuredClone(job);
  }
  throw new Error('Unknown local request.');
}
