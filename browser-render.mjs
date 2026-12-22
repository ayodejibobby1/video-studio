import {visuals,visualFor} from './director.mjs';
export const catalog = {
  categories: [['education','Education'],['demonstration','Demonstration'],['visibility','Business visibility']],
  styles: [['editorial','Midnight editorial'],['signal','Signal green'],['warm','Warm studio']],
  aspects: [['16:9','Landscape · 16:9'],['9:16','Vertical · 9:16'],['1:1','Square · 1:1']],
  engines: [['browser','Browser · animated scenes']]
};
const surfaces={'16:9':[1280,720],'9:16':[720,1280],'1:1':[900,900]};
const palettes={
  editorial:{bg:'#111323',light:'#f3f1ff',accent:'#b9a5ff',deep:'#33305c'},
  signal:{bg:'#0e2020',light:'#eaf8f2',accent:'#93f5c8',deep:'#21574c'},
  warm:{bg:'#231810',light:'#fff2dd',accent:'#f6af78',deep:'#6f4233'}
};
const formats=['video/mp4;codecs=avc1.42001f,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'];
export function supportedFormat(){
  if(!globalThis.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)return null;
  return formats.find(t=>MediaRecorder.isTypeSupported(t))||null;
}
export function scenes(p){
  return (p.script.trim()?p.script.trim().split(/\n+/).filter(s=>s.trim()):[p.title+' | '+p.brief]).map(line=>{
    const [first,...rest]=line.split('|');
    const visual=rest.length>1&&visuals.includes(rest.at(-1).trim())?rest.pop().trim():null;
    const caption=rest.length?rest.join('|').trim():first.trim();
    return {heading:(rest.length?first.trim():first.trim().split(/\s+/).slice(0,6).join(' '))||p.title,caption:caption||p.title,visual:visual||visualFor(first,caption)};
  });
}
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const ease=t=>1-Math.pow(1-clamp(t,0,1),3);
function lines(ctx,text,max){
  const words=text.split(/\s+/),out=[];let line='';
  for(const word of words){
    if(ctx.measureText((line?line+' ':'')+word).width>max&&line){out.push(line);line='';}
    // Break long unspaced content instead of clipping.
    for(const ch of word){
      if(ctx.measureText(line+ch).width>max&&line){out.push(line);line='';}
      line+=ch;
    }
    line+=' ';
  }
  if(line.trim())out.push(line.trim());return out;
}
function textBlock(ctx,text,x,y,width,height,start,min,weight,color){
  let size=start,L;
  do{ctx.font=weight+' '+size+'px Arial, sans-serif';L=lines(ctx,text,width);if(L.length*size*1.21<=height)break;size-=2;}while(size>=min);
  ctx.fillStyle=color;ctx.textBaseline='top';
  L.forEach((line,i)=>ctx.fillText(line.trim(),x,y+i*size*1.21,width));
}
function round(ctx,x,y,w,h,r,fill,stroke){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}
}
function illustration(ctx,s,local,x,y,w,h,pal){
  const panel='#202337',dark='#111520',muted='#bcbccb',white='#f7f5ff';
  const rect=(a,b,c,d,fill=panel,stroke)=>round(ctx,x+a*w,y+b*h,c*w,d*h,Math.min(w,h)*.026,fill,stroke);
  const label=(a,b,value,size=.039,bold=false,color=white)=>{
    ctx.fillStyle=color;ctx.font=(bold?'700 ':'500 ')+Math.max(10,w*size)+'px Arial, sans-serif';ctx.textBaseline='top';ctx.fillText(value,x+a*w,y+b*h,w*(.94-a));
  };
  rect(0,0,1,1,dark,pal.accent+'55');rect(.018,.025,.964,.105,panel);
  for(let i=0;i<3;i++){ctx.fillStyle=i===0?pal.accent:muted;ctx.beginPath();ctx.arc(x+w*(.04+i*.04),y+h*.075,w*.009,0,Math.PI*2);ctx.fill();}
  label(.2,.052,'ILLUSTRATIVE DEMO',.029,true,muted);
  const show=(i,fn)=>{const e=ease((local-.14-i*.18)/.45);if(e>0){ctx.save();ctx.globalAlpha=e;ctx.translate(0,(1-e)*h*.03);fn();ctx.restore();}};
  if(['search','results'].includes(s.visual)){
    rect(.07,.18,.86,.13,panel,pal.accent);
    const q=s.visual==='search'?'Your business name':'Your service near me';
    label(.12,.213,q.slice(0,Math.ceil(ease(local/.8)*q.length)),.047,true);
    const entries=s.visual==='search'?[['Unrelated result','Someone with a similar name'],['Social profile','Limited business information'],['Your website','Not yet shown in this example']]:[['Business profile','Services and opening hours'],['Website','About, portfolio and contact'],['Contact details','A clear way to reach you']];
    entries.forEach(([a,b],i)=>show(i,()=>{const z=.36+i*.19;rect(.07,z,.86,.15);rect(.08,z+.02,.016,.11,pal.accent);label(.14,z+.016,a,.045,true);label(.14,z+.08,b,.032,false,muted);}));
  }else if(['website','identity'].includes(s.visual)){
    rect(.05,.17,.90,.76,'#f4f5fa');rect(.075,.19,.85,.09,'#dfe2ef');label(.1,.213,'YOUR BUSINESS',.039,true,'#242a42');
    show(0,()=>{rect(.08,.31,.84,.28,'#242a42');label(.13,.34,'Make a strong',.058,true);label(.13,.42,'first impression.',.058,true);rect(.13,.51,.30,.055,pal.accent);label(.16,.514,'Get in touch',.031,true,'#242a42');});
    ['Services','Our work','Contact'].forEach((v,i)=>show(i+1,()=>{const a=.09+.28*i;rect(a,.64,.26,.22,'#e0e3f0');label(a+.025,.68,v,.038,true,'#242a42');rect(a+.028,.76,.19,.025,'#a0a7c2');rect(a+.028,.80,.13,.02,'#a0a7c2');}));
  }else if(['workflow','funnel'].includes(s.visual)){
    const items=s.visual==='workflow'?['Receive enquiry','Organize information','Follow up']:['Useful content','Service page','Customer enquiry'];
    items.forEach((v,i)=>show(i,()=>{const z=.20+i*.24,a=s.visual==='funnel'?.10+i*.055:.12;rect(a,z,1-2*a,.16,panel,pal.accent);label(a+.055,z+.042,v,.045,true);if(i<2){ctx.strokeStyle=pal.accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+w*.5,y+h*(z+.16));ctx.lineTo(x+w*.5,y+h*(z+.24));ctx.stroke();}}));
  }else if(s.visual==='analytics'){
    label(.08,.2,'Performance overview',.05,true);[.35,.59,.47,.76,.88].forEach((n,i)=>{const bh=.5*n*ease((local-i*.09)/.7);if(bh>.001)rect(.13+i*.16,.81-bh,.10,bh,pal.accent);});label(.08,.87,'Example data — not actual results',.032,false,muted);
  }else if(s.visual==='content'){
    ['Educate','Demonstrate','Invite action'].forEach((v,i)=>show(i,()=>{const a=.07+i*.30;rect(a,.22,.26,.54,panel,pal.accent);ctx.fillStyle=pal.accent;ctx.beginPath();ctx.moveTo(x+w*(a+.10),y+h*.38);ctx.lineTo(x+w*(a+.10),y+h*.53);ctx.lineTo(x+w*(a+.18),y+h*.455);ctx.fill();label(a+.015,.65,v,.032,true);}));
    label(.08,.84,'Answer real customer questions.',.036,false,muted);
  }else if(s.visual==='cta'){
    rect(.09,.22,.82,.60,panel,pal.accent);label(.15,.30,'Ready to take',.068,true);label(.15,.41,'the next step?',.068,true);rect(.15,.60,.70,.12,pal.accent);label(.21,.635,'ayodejibobby.dpdns.org',.045,true,'#242a42');
  }else{
    for(let i=0;i<3;i++){const r=w*(.29-i*.065);ctx.strokeStyle=pal.accent;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x+w*.5,y+h*.56,r,r*.6,0,0,Math.PI*2);ctx.stroke();const a=local*1.3+i*2.1;ctx.fillStyle=pal.accent;ctx.beginPath();ctx.arc(x+w*.5+r*Math.cos(a),y+h*.56+r*.6*Math.sin(a),w*.014,0,Math.PI*2);ctx.fill();}
  }
}
export function draw(canvas,p,story,t,capture){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,small=Math.min(w,h),pad=small*.07;
  const pal=palettes[p.style],gradient=ctx.createLinearGradient(0,0,w,h);gradient.addColorStop(0,pal.bg);gradient.addColorStop(1,pal.deep);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  const glow=ctx.createRadialGradient(w*.77+Math.sin(t*.55)*small*.1,h*.24,0,w*.77,h*.24,small*.8);
  glow.addColorStop(0,pal.accent+'30');glow.addColorStop(1,pal.accent+'00');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  ctx.save();ctx.translate(w*.86,h*.17);ctx.rotate(t*.1);ctx.lineWidth=1.4;ctx.strokeStyle=pal.accent+'36';for(let i=1;i<=4;i++){ctx.beginPath();ctx.ellipse(0,0,small*(.16+i*.05),small*(.13+i*.025),i*.52,0,Math.PI*2);ctx.stroke();}ctx.restore();
  const each=p.duration/story.length,i=Math.min(story.length-1,Math.floor(t/each)),s=story[i],local=t-i*each,enter=ease(local/.55);
  ctx.fillStyle=pal.accent;ctx.fillRect(pad,pad,small*.075,4);
  ctx.font='600 '+Math.max(15,small*.024)+'px Arial, sans-serif';ctx.textBaseline='top';ctx.fillStyle=pal.accent;
  ctx.fillText(catalog.categories.find(a=>a[0]===p.category)[1].toUpperCase(),pad,pad+small*.022);
  ctx.save();ctx.globalAlpha=.18+.82*enter;ctx.translate(0,(1-enter)*small*.055);
  const videoOn=capture&&capture.readyState>=2;
  if(videoOn){
    textBlock(ctx,s.heading,pad,h*.15,w-2*pad,h*.16,Math.floor(small*.068),24,'700',pal.light);
    const bx=pad,by=h*.34,bw=w-2*pad,bh=h*.40;
    round(ctx,bx,by,bw,bh,small*.02,'#080b13',pal.accent+'80');
    const scale=Math.min((bw-16)/capture.videoWidth,(bh-16)/capture.videoHeight);
    const vw=capture.videoWidth*scale,vh=capture.videoHeight*scale;
    ctx.drawImage(capture,bx+(bw-vw)/2,by+(bh-vh)/2,vw,vh);
  }else{
    if(h>=w){
      textBlock(ctx,s.heading,pad,h*.16,w-2*pad,h*.20,Math.floor(small*.075),24,'700',pal.light);
      illustration(ctx,s,local,pad,h*.39,w-2*pad,h*.34,pal);
    }else{
      textBlock(ctx,s.heading,pad,h*.26,w*.42,h*.42,Math.floor(small*.074),24,'700',pal.light);
      illustration(ctx,s,local,w*.50,h*.17,w*.44,h*.55,pal);
    }
  }
  ctx.restore();
  // Visible subtitle region: full supplied scene caption, not simulated speech.
  round(ctx,pad,h*.77,w-2*pad,h*.17,small*.025,'#080b13c8',pal.accent+'44');
  textBlock(ctx,s.caption,pad+small*.025,h*.79,w-2*pad-small*.05,h*.13,Math.floor(small*.035),11,'500',pal.light);
  ctx.fillStyle=pal.accent+'40';ctx.fillRect(pad,h*.965,w-2*pad,3);ctx.fillStyle=pal.accent;ctx.fillRect(pad,h*.965,(w-2*pad)*t/p.duration,3);
}
function timecode(seconds){
  const ms=Math.round(seconds*1000),n=v=>String(v).padStart(2,'0');
  return n(Math.floor(ms/3600000))+':'+n(Math.floor(ms/60000)%60)+':'+n(Math.floor(ms/1000)%60)+','+String(ms%1000).padStart(3,'0');
}
function captions(story,duration){
  return story.map((s,i)=>[i+1,timecode(i*duration/story.length)+' --> '+timecode((i+1)*duration/story.length),s.caption].join('\n')).join('\n\n')+'\n';
}
export async function renderBrowser(p,{captureBlob,audioBlob,audioContext,onProgress}){
  const format=supportedFormat();
  if(!format)throw new Error('This browser cannot record canvas video. Try a current Chrome, Edge, or Safari.');
  const story=scenes(p);
  const [width,height]=surfaces[p.aspect],canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  let capture,source,stream,recorder,url,frame,timeout,hiddenHandler;
  const tracks=[];
  try{
    if(captureBlob){
      url=URL.createObjectURL(captureBlob);capture=document.createElement('video');
      capture.src=url;capture.muted=true;capture.loop=true;capture.playsInline=true;
      await new Promise((res,rej)=>{capture.onloadeddata=res;capture.onerror=()=>rej(new Error('This screen recording cannot be decoded.'));setTimeout(()=>rej(new Error('Recording load timed out.')),10000);});
    }
    draw(canvas,p,story,0,capture);
    stream=canvas.captureStream(30);tracks.push(...stream.getTracks());
    if(audioBlob){
      if(!audioContext)throw new Error('Audio cannot start. Tap Render again.');
      await audioContext.resume();
      const audio=await audioContext.decodeAudioData(await audioBlob.arrayBuffer());
      if(audio.duration>p.duration+.25)throw new Error('Narration is longer than the selected video duration. Increase duration or trim the audio.');
      const destination=audioContext.createMediaStreamDestination();
      source=audioContext.createBufferSource();source.buffer=audio;source.connect(destination);
      const audioTracks=destination.stream.getAudioTracks();tracks.push(...audioTracks);audioTracks.forEach(t=>stream.addTrack(t));
    }
    if(capture)await capture.play();
    recorder=new MediaRecorder(stream,{mimeType:format,videoBitsPerSecond:2500000});
    const chunks=[];
    const done=new Promise((resolve,reject)=>{
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onerror=()=>reject(new Error('Recording failed. Try a shorter video or a different browser.'));
      recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType||format}));
    });
    let interrupted=false;
    hiddenHandler=()=>{if(document.hidden&&recorder.state==='recording'){interrupted=true;recorder.stop();}};
    document.addEventListener('visibilitychange',hiddenHandler);
    recorder.start(500);if(source)source.start();
    const start=performance.now();let last=0;
    function tick(now){
      if(recorder.state!=='recording')return;
      const elapsed=clamp((now-start)/1000,0,p.duration);
      draw(canvas,p,story,elapsed,capture);
      const progress=Math.min(98,Math.floor(elapsed/p.duration*100));
      if(progress!==last){last=progress;onProgress(progress);}
      if(elapsed>=p.duration)recorder.stop();else frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    timeout=setTimeout(()=>{if(recorder.state==='recording'){interrupted=true;recorder.stop();}},(p.duration+5)*1000);
    const blob=await done;
    if(interrupted)throw new Error('Export interrupted because the tab became inactive. Keep the studio open while rendering.');
    if(blob.size<1024)throw new Error('The browser produced an empty video.');
    const ext=blob.type.includes('mp4')?'mp4':'webm';
    return {blob,captions:new Blob([captions(story,p.duration)],{type:'text/plain;charset=utf-8'}),media:{width,height,format:ext.toUpperCase(),ext,bytes:blob.size}};
  }finally{
    clearTimeout(timeout);cancelAnimationFrame(frame);if(hiddenHandler)document.removeEventListener('visibilitychange',hiddenHandler);
    if(recorder?.state==='recording')recorder.stop();
    tracks.forEach(t=>t.stop());if(capture){capture.pause();capture.removeAttribute('src');capture.load();}if(url)URL.revokeObjectURL(url);
    if(source){try{source.stop();}catch{}source.disconnect();}
  }
}
