// Offline storyboard planner. No API calls or hidden model charges.
export const visuals=['search','results','website','workflow','funnel','content','analytics','identity','cta','abstract'];
const topics=[
  {pattern:/seo|google|search|visibility|discoverab|online presence|find you/i, name:'Search visibility', scenes:[
    ['What do people find?','Think about what a customer sees when they search for your name.','search'],
    ['A missing opportunity','If your services are hard to find, potential customers may look elsewhere.','results'],
    ['Give your business a home','A useful website puts your services, credentials and contact details together.','website'],
    ['Make discovery easier','Clear page titles, relevant content and consistent details help people discover you.','results'],
    ['Start with your visibility','Search for your business today. We can help improve what people find.','cta']]},
  {pattern:/website|web design|landing page|web development/i,name:'Web development',scenes:[
    ['Your digital storefront','Customers need a place to understand what your business offers.','website'],
    ['Remove the friction','A confusing website makes it harder to take the next step.','funnel'],
    ['Design around the customer','Organize the services, make navigation clear and show how to get in touch.','website'],
    ['Turn interest into enquiries','A clear website gives visitors a direct path to your business.','cta']]},
  {pattern:/automat|workflow|software|app development|manual/i,name:'Business automation',scenes:[
    ['Still doing everything by hand?','Repetitive tasks take time away from serving your customers.','workflow'],
    ['Connect the steps','Capture an enquiry, organize the information and notify the right person.','workflow'],
    ['Keep work visible','A clear dashboard helps your team see what is happening.','analytics'],
    ['Spend time where it matters','Start with a repeatable task and build an automation around it.','cta']]},
  {pattern:/marketing|sales|lead|funnel|conversion|advertis/i,name:'Digital marketing',scenes:[
    ['Get seen by the right people','Start by understanding your audience and what they need.','content'],
    ['Create a path to action','Useful content can lead people to a relevant service page or enquiry form.','funnel'],
    ['Measure what works','Track visits, enquiries and the steps people take before contacting you.','analytics'],
    ['Improve the next campaign','Keep what works and refine the parts that cause people to leave.','cta']]},
  {pattern:/content|ugc|video|social media/i,name:'Content creation',scenes:[
    ['Give people a reason to watch','Start with a real question your customers ask.','content'],
    ['Show the value','Demonstrate how the service solves that problem.','website'],
    ['Keep the message clear','Use short scenes, readable captions and one practical next step.','content'],
    ['Make it useful','Create a piece of content your audience can learn from and share.','cta']]},
  {pattern:/executive|brand|professional|reputation|identity|profile/i,name:'Digital identity',scenes:[
    ['Your reputation deserves a home','A professional profile helps people understand your experience.','identity'],
    ['What happens when they search?','People may find disconnected profiles instead of a complete story.','search'],
    ['Bring the details together','Show your work, experience and how people can reach you.','website'],
    ['Be easier to discover','Build a credible independent presence alongside your existing profiles.','cta']]}
];
export function visualFor(heading,voice=''){
  const text=heading+' '+voice;
  if(/\b(search|google|find|discover)/i.test(text))return 'search';
  if(/website|landing page|web design/i.test(text))return 'website';
  if(/automat|workflow|software|process/i.test(text))return 'workflow';
  if(/sales|lead|enquir|conversion|funnel/i.test(text))return 'funnel';
  if(/metric|dashboard|track|measure|analytics/i.test(text))return 'analytics';
  if(/content|video|social/i.test(text))return 'content';
  if(/profile|personal brand|identity|reputation/i.test(text))return 'identity';
  return 'abstract';
}
export function planStoryboard({title='',brief='',duration=30}={}){
  title=String(title).trim().slice(0,100);
  brief=String(brief).trim().slice(0,900);
  duration=Number(duration);
  if(!title||!brief)throw new Error('Enter both a title and a brief to plan a storyboard.');
  if(!Number.isInteger(duration)||duration<6||duration>60)throw new Error('Duration must be 6–60 seconds.');
  const topic=topics.find(t=>t.pattern.test(title+' '+brief));
  const count=duration<12?2:duration<22?3:duration<32?4:5;
  let scenes;
  if(topic){
    const original=topic.scenes;
    scenes=count>=original.length?original:[...original.slice(0,count-1),original.at(-1)];
    if(duration<12)scenes=[[scenes[0][0],scenes[0][1].split(/\s+/).slice(0,6).join(' ')+'.',scenes[0][2]],['Take the next step','Make it easier to take action.','cta']];
  }else{
    // Do not fabricate facts about an arbitrary subject: narrate the user's text.
    const chunks=brief.split(/(?<=[.!?])\s+|\n+/).filter(Boolean).slice(0,count);
    const limit=Math.max(5,Math.floor(duration*1.7/chunks.length));
    scenes=chunks.map((line,i)=>[i===0?title:line.split(/\s+/).slice(0,5).join(' '),line.split(/\s+/).slice(0,limit).join(' '),visualFor(title,line)]);
  }
  if(duration>=12&&duration<22){
    const per=Math.max(5,Math.floor(duration*1.55/scenes.length));
    scenes=scenes.map(([h,v,k])=>[h,v.split(/\s+/).length>per?h.replace(/[?.!]+$/,'')+'.':v,k]);
  }
  return {topic:topic?.name||'Custom topic',mode:'offline-template',script:scenes.map(([h,v,k])=>h.replaceAll('|',' ' )+' | '+v.replaceAll('|',' ')+' | '+k).join('\n')};
}

