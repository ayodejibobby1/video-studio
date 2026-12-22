import {planStoryboard} from './director.mjs';
import {localApi,asset,prepareAudio} from './local-api.mjs';
const shapes={
  mark:'<path d="m12 2 8 5v10l-8 5-8-5V7l8-5Z"/><path d="m8 9 7 3-7 3V9Z" fill="currentColor" stroke="none"/>',
  create:'<path d="M13 4H5v16h14v-8M9 15l3-.5L20 6l-2-2-8 8-.5 3Z"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  queue:'<rect x="5" y="5" width="15" height="13" rx="2"/><path d="M2 9v11a2 2 0 0 0 2 2h12"/>',
  lock:'<rect x="6" y="10" width="12" height="10" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  play:'<path d="m9 5 12 7-12 7V5Z" fill="currentColor" stroke="none"/>',
  upload:'<path d="M12 17V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
  monitor:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',
  download:'<path d="M12 4v12m-5-5 5 5 5-5M4 18v3h16v-3"/>',
};
function addIcons(root=document){
  root.querySelectorAll('[data-icon]').forEach(node=>{
    if(!node.firstChild)node.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[node.dataset.icon]+'</svg>';
  });
}
function element(tag,className,text){
  const node=document.createElement(tag);
  node.className=className;
  if(text)node.textContent=text;
  return node;
}

const form=document.querySelector('#project-form');
const status=document.querySelector('#form-status');
const video=document.querySelector('#video');
const catalogFields={category:'categories',style:'styles',aspect:'aspects',engine:'engines'};
let currentProject=null;
let selectedJob=new URLSearchParams(location.search).get('job');
let activeVideo=null;
let loading=false;
let studio={projects:[],jobs:[],captures:[]};
let initialized=false;
let uploadEnabled=true;
let autoSelectLatest=selectedJob===null;

async function api(url,options={}){return localApi(url,options);}
function post(url,data){
  return api(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
}
function setStatus(text,error=false){
  status.textContent=text;
  status.classList.toggle('error',error);
}
function view(name){
  const labels={create:'Create video',projects:'Projects',queue:'Render queue'};
  for(const key of Object.keys(labels))document.querySelector('#'+key+'-view').hidden=key!==name;
  document.querySelectorAll('.nav-link').forEach(node=>{
    const on=node.dataset.view===name;
    node.classList.toggle('active',on);
    if(on)node.setAttribute('aria-current','page');
    else node.removeAttribute('aria-current');
  });
  document.querySelector('#breadcrumb').textContent=labels[name];
}
function updateAspect(){
  document.querySelector('#preview-aspect').textContent=form.elements.aspect.value||'16:9';
}
function updateCapture(){
  form.elements.captureId.disabled=false;
  document.querySelector('#capture-file').disabled=!uploadEnabled;
  document.querySelector('#capture-hint').textContent='MP4 or WebM up to 35 MB. The recording is shown inside the animated scene.';
}
function syncOptions(list,select){
  if(list.length===select.options.length && list.every(([value,label],index)=>{
    const option=select.options[index];
    return option.value===value && option.text===label;
  }))return;
  const previously=select.value;
  select.replaceChildren(...list.map(([value,label])=>new Option(label,value)));
  if(list.some(([value])=>value===previously))select.value=previously;
}
function newProject(){
  currentProject=null;
  selectedJob=null;
  autoSelectLatest=false;
  form.reset();
  updateAspect();
  updateCapture();
  setStatus('');
  renderPreview();
  view('create');
  form.elements.title.focus();
}
function openProject(project){
  currentProject=project.id;
  for(const key of ['title','brief','script','duration','category','style','aspect','engine','captureId','audioId']){
    form.elements[key].value=project[key]||'';
  }
  selectedJob=studio.jobs.find(job=>job.project.id===project.id)?.id||null;
  updateCapture();
  updateAspect();
  setStatus('');
  view('create');
  renderPreview();
}
let videoURL,srtURL;
function releasePreview(){
  if(videoURL)URL.revokeObjectURL(videoURL);
  if(srtURL)URL.revokeObjectURL(srtURL);
  videoURL=srtURL=null;video.removeAttribute('src');video.load();activeVideo=null;
}
async function renderPreview(){
  const job=studio.jobs.find(item=>item.id===selectedJob);
  const available=job?.status==='complete';
  document.querySelector('#empty-preview').hidden=available;
  video.hidden=!available;
  document.querySelector('#download-links').hidden=!available;
  document.querySelector('#preview-title').textContent=job?.project.title||'No video selected';
  document.querySelector('#preview-detail').textContent=available?job.media.format+' · '+job.media.width+' × '+job.media.height+' · '+job.project.duration+' sec':job?.stage||'MP4 or WebM · device-dependent fps';
  if(job)document.querySelector('#preview-aspect').textContent=job.project.aspect;
  if(available&&activeVideo!==job.id){
    releasePreview();activeVideo=job.id;
    const [blob,srt]=await Promise.all([asset(job.id+':video'),asset(job.id+':srt')]);
    if(selectedJob!==job.id||activeVideo!==job.id)return;
    if(!blob||!srt){setStatus('This export is no longer stored on this device.',true);releasePreview();return;}
    videoURL=URL.createObjectURL(blob);srtURL=URL.createObjectURL(srt);video.src=videoURL;
    const name=job.project.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'studio-video';
    const dl=document.querySelector('#download-link'),sl=document.querySelector('#srt-link');
    dl.href=videoURL;dl.download=name+'.'+job.media.ext;
    sl.href=srtURL;sl.download=name+'.srt';
    document.querySelector('#download-format').textContent=job.media.format;
  }else if(!available&&activeVideo){releasePreview();}
  if(!available&&!job)updateAspect();
}
function jobRow(job){
  const row=element('div','item');
  const symbol=element('span','item-icon');
  symbol.dataset.icon=job.status==='complete'?'play':'queue';
  const body=element('div','item-body');
  body.append(element('strong','',job.project.title),element('small','',job.error||job.stage));
  const bar=element('progress','progress');
  bar.max=100; bar.value=job.progress;
  bar.setAttribute('aria-label','Render progress for '+job.project.title);
  if(job.status==='queued'||job.status==='running')body.append(bar);
  const right=element('button','status '+job.status,job.status==='complete'?'Preview':job.status==='failed'?'Failed':job.progress+'%');
  right.type='button';
  right.addEventListener('click',()=>{
    openProject(studio.projects.find(project=>project.id===job.project.id)||job.project);
    selectedJob=job.id;
    renderPreview();
  });
  row.append(symbol,body,right);
  return row;
}
function projectRow(project){
  const row=element('button','item project-item');
  row.type='button';
  const symbol=element('span','item-icon');
  symbol.dataset.icon='folder';
  const body=element('div','item-body');
  const date=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(new Date(project.updatedAt));
  body.append(element('strong','',project.title),element('small','',project.aspect+' · '+project.duration+' sec · '+date));
  const arrow=element('span','row-arrow');
  arrow.dataset.icon='arrow';
  row.append(symbol,body,arrow);
  row.addEventListener('click',()=>openProject(project));
  return row;
}
function fillList(id,items,make,empty){
  const node=document.querySelector('#'+id);
  node.replaceChildren(...(items.length?items.map(make):[element('div','list-empty',empty)]));
  addIcons(node);
}
async function refresh(){
  if(loading)return;
  loading=true;
  try{
    studio=await api('/api/studio');
    document.querySelector('#connectivity').textContent=studio.format?'Browser ready':'Export unavailable';
    document.querySelector('.live').classList.toggle('offline',!studio.format);
    if(!initialized){
      for(const [key,field] of Object.entries(catalogFields))syncOptions(studio.catalog[field],form.elements[key]);
      initialized=true;
      updateAspect();
    }
    syncOptions([['','No recording'],...studio.captures.map(c=>[c.id,c.name])],form.elements.captureId);
    syncOptions([['','No audio'],...studio.audios.map(c=>[c.id,c.name])],form.elements.audioId);
    updateCapture();
    const working=studio.jobs.filter(job=>['queued','running'].includes(job.status)).length;
    const count=document.querySelector('#queue-count');
    count.textContent=String(working);
    count.hidden=!working;
    fillList('recent-jobs',studio.jobs.slice(0,3),jobRow,'No renders yet.');
    fillList('all-jobs',studio.jobs,jobRow,'No renders yet.');
    fillList('projects',[...studio.projects].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)),projectRow,'Saved projects appear here.');
    if(autoSelectLatest){
      const complete=studio.jobs.find(job=>job.status==='complete');
      if(complete&&!currentProject&&!selectedJob)selectedJob=complete.id;
      autoSelectLatest=false;
    }
    const current=studio.jobs.find(j=>j.id===selectedJob);
    if(status.textContent.startsWith('Rendering on this device.')){
      if(current?.status==='complete')setStatus('Video ready to preview and download.');
      else if(current?.status==='failed')setStatus(current.error||'Video export failed.',true);
    }
    await renderPreview();
  }catch{
    document.querySelector('#connectivity').textContent='Local storage unavailable';
    document.querySelector('.live').classList.add('offline');
  }finally{loading=false;}
}

document.querySelectorAll('[data-view]').forEach(node=>node.addEventListener('click',()=>view(node.dataset.view)));
document.querySelector('#new-project').addEventListener('click',newProject);
document.querySelector('[data-new]').addEventListener('click',newProject);
document.querySelector('#use-template').addEventListener('click',()=>{
  newProject();
  form.elements.title.value='Make your business easier to find';
  form.elements.brief.value='Show small business owners how to test their online visibility.';
  form.elements.script.value=planStoryboard({title:form.elements.title.value,brief:form.elements.brief.value,duration:30}).script;
  form.elements.duration.value=30;form.elements.aspect.value='9:16';updateAspect();
  form.elements.category.value='visibility';
});
document.querySelector('#plan-story').addEventListener('click',()=>{
  try{
    if(form.elements.script.value.trim()&&!confirm('Replace your current script?'))return;
    const plan=planStoryboard({title:form.elements.title.value,brief:form.elements.brief.value,duration:Number(form.elements.duration.value)});
    form.elements.script.value=plan.script;setStatus('Storyboard ready: '+plan.topic+'. Edit the script or render.');
  }catch(error){setStatus(error.message,true);}
});
form.elements.aspect.addEventListener('change',updateAspect);
form.elements.engine.addEventListener('change',updateCapture);
form.addEventListener('submit',async(event)=>{
  event.preventDefault();
  if(event.submitter?.value==='render'&&form.elements.audioId.value)prepareAudio();
  const buttons=form.querySelectorAll('button[type=submit]');
  buttons.forEach(button=>button.disabled=true);
  setStatus('Saving project…');
  try{
    const fields=Object.fromEntries(new FormData(form));
    if(event.submitter?.value==='render'&&!fields.script.trim()&&fields.brief.trim()){fields.script=planStoryboard(fields).script;form.elements.script.value=fields.script;}
    fields.id=currentProject;
    const project=await post('/api/projects',fields);
    currentProject=project.id;
    if(event.submitter?.value==='render'){
      const job=await post('/api/jobs',{projectId:project.id});
      selectedJob=job.id;
      setStatus('Rendering on this device. Keep this tab open until the export finishes.');
    }else setStatus('Project saved.');
    await refresh();
  }catch(error){setStatus(error.message,true);}
  finally{buttons.forEach(button=>button.disabled=false);}
});
document.querySelector('#capture-file').addEventListener('change',async(event)=>{
  const [file]=event.target.files;
  if(!file)return;
  uploadEnabled=false;
  updateCapture();
  document.querySelector('#upload-text').textContent='Importing…';
  try{
    const capture=await api('/api/captures?name='+encodeURIComponent(file.name),{
      method:'POST',headers:{'Content-Type':file.type||'application/octet-stream'},body:file,
    });
    const picker=form.elements.captureId;
    if(![...picker.options].some(option=>option.value===capture.id))picker.add(new Option(capture.name,capture.id));
    picker.value=capture.id;
    setStatus('Screen recording imported.');
    await refresh();
  }catch(error){setStatus(error.message,true);}
  finally{
    event.target.value='';
    uploadEnabled=true;
    document.querySelector('#upload-text').textContent='Upload';
    updateCapture();
  }
});
document.querySelector('#audio-file').addEventListener('change',async event=>{
  const [file]=event.target.files;if(!file)return;
  const label=document.querySelector('#audio-upload-text');label.textContent='Importing…';
  try{
    const result=await api('/api/audio?name='+encodeURIComponent(file.name),{method:'POST',body:file});
    await refresh();form.elements.audioId.value=result.id;setStatus('Audio imported.');
  }catch(error){setStatus(error.message,true);}finally{label.textContent='Upload';event.target.value='';}
});
document.querySelector('#open-private').addEventListener('click',()=>{
  const message=document.querySelector('#private-status');
  try{
    const target=new URL(document.querySelector('#private-url').value);
    if(target.protocol!=='https:'||target.username||target.password)throw new Error();
    const link=window.open(target.href,'_blank','noopener,noreferrer');
    message.textContent='Your private studio opens in a new tab. Sign in there.';
  }catch{message.textContent='Enter the HTTPS URL of your authorized private studio.';}
});
addIcons();
await refresh();
setInterval(refresh,750);
