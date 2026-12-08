let all=[],kalent=[],feedback=[],kalentRuns=[];const $=x=>document.getElementById(x);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const stages={ready_to_contact:'Ready to contact',contacted:'Contacted',hired:'Hired',surfaced:'For review',on_hold:'On hold',researched:'Research',passed:'Passed',screened_out:'Passed',pass:'Passed',unavailable:'Unavailable'};
function kalentProfile(x){try{return typeof x.profile==='string'?JSON.parse(x.profile):x.profile||{}}catch{return {}}}
function source(c){const match=kalent.some(x=>{const p=kalentProfile(x);const name=(c.canonical_name||'').toLowerCase().trim();const text=JSON.stringify(p).toLowerCase();const link=(c.linkedin_url||'').toLowerCase().split('linkedin.com').pop().split('?')[0].replaceAll('/','');return (name.length>5&&text.includes(name))||(link.length>5&&text.replaceAll('/','').includes(link))});const explicit=JSON.stringify([c.source_urls,c.key_evidence,c.rationale]).toLowerCase().includes('kalent');return match||explicit?'Kalent + web':'Web / unverified'}

function stage(c){if(['passed','screened_out','pass'].includes(c.status)||/^(pass|screen_out|do not surface)/i.test(c.recommendation||''))return 'passed';return c.status}
function isCX(c){return /(?:cx[-_ ]|customer experience|support (?:&|and) community)/i.test(c.role_mission||'')}
function roleName(c){return isCX(c)?'CX & Community':'Growth Lead'}
function linkedinDraft(c){if(isCX(c)){const first=(c.canonical_name||'there').split(' ')[0];return ('Hi '+first+', I co-founded Reveri, an AI-guided self-hypnosis app. We are looking for an AI-savvy part-time Customer Experience & Community Associate to help with support, community and QA. Your background caught my attention. Open to a quick conversation?').slice(0,300)}const first=(c.canonical_name||'there').split(' ')[0];const loc=/barcelona/i.test(c.location||'')?' here in Barcelona':' with our Barcelona-based team';const company=c.current_company?(' Your work at '+c.current_company+' caught my attention.'):' Your consumer growth background caught my attention.';const base='Hi '+first+', I co-founded Reveri with Stanford\'s Associate Chair of Psychiatry Dr. David Spiegel. We are building an AI-guided self-hypnosis app and hiring a hands-on Growth Lead'+loc+'.'+company+' Would you be open to connecting and a brief chat?';if(base.length<=300)return base;const shorter=base.replace("Stanford's Associate Chair of Psychiatry Dr. David Spiegel","Stanford's Dr. David Spiegel");if(shorter.length<=300)return shorter;const withoutCompany=shorter.replace(company,'');return withoutCompany.length<=300?withoutCompany:withoutCompany.slice(0,300)}
function subject(c){if(isCX(c))return `Reveri customer experience & community opportunity — ${(c.canonical_name||'').split(' ')[0]||'quick introduction'}`;return `Reveri growth opportunity — ${(c.canonical_name||'').split(' ')[0]||'quick introduction'}`}
function draft(c){if(isCX(c)){const first=(c.canonical_name||'there').split(' ')[0];return `Hi ${first},\n\nI co-founded Reveri with Dr. David Spiegel. We build an AI-guided self-hypnosis app for sleep, stress and wellbeing. We're looking for a thoughtful, AI-native part-time Customer Experience & Community Associate (initially 10–15 hours per week) to oversee automated support, help build our community, and contribute to product QA. Your background looks relevant. Would you be open to a 20-minute chat?\n\nBest,\nAriel`;}const first=(c.canonical_name||'there').split(' ')[0];const raw=String(c.outreach_draft||'');const emailPart=raw.split(/(?:^|\n)\s*(?:LinkedIn(?: connection request| message| outreach)?|Connection request|Short version)\s*:/i)[0].replace(/(?:^|\n)\s*(?:Email(?: draft| version| outreach)?|Long version)\s*:/gi,'').replace(/https?:\/\/(?:www\.)?linkedin\.com\/[^\s)]+/gi,'').trim();if(emailPart.length>180&&!/LinkedIn connection request|300 characters|connect on LinkedIn/i.test(emailPart))return emailPart.replace(/Stanford psychiatrist David Spiegel/g,'Dr. David Spiegel, Associate Chair of Psychiatry at Stanford University');return ['Hi '+first+',','','I co-founded Reveri with Dr. David Spiegel, Associate Chair of Psychiatry at Stanford University. We are building AI-guided self-hypnosis for sleep, stress and habits. Your experience growing consumer products caught my attention. We are looking for a hands-on Growth Lead to build scalable acquisition channels with our Barcelona team. Would you be open to a brief conversation?','','Best,','Ariel'].join('\n');}
let refreshInFlight=false, lastLoadedAt=null;
function updateRefreshStatus(message, isError=false){
 const status=$('refresh-status');
 status.textContent=message;
 status.setAttribute('role',isError?'alert':'status');
 $('refresh').disabled=refreshInFlight;
 $('refresh').textContent=refreshInFlight?'Refreshing…':'Refresh';
}
async function load(){
 if(refreshInFlight)return;
 refreshInFlight=true;
 $('error').textContent='';
 updateRefreshStatus('Refreshing candidate data…');
 let lastError;
 try{
  for(let attempt=0;attempt<3;attempt++){
   try{
    if(attempt)updateRefreshStatus('Retrying data refresh ('+(attempt+1)+'/3)…');
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),10000);
    let r;
    try{r=await fetch('/api/candidates',{cache:'no-store',signal:controller.signal});}
    finally{clearTimeout(timeout)}
    if(!r.ok){
     let detail='';
     try{detail=(await r.json()).error||''}catch{}
     throw Error('HTTP '+r.status+(detail?': '+detail:''));
    }
    const data=await r.json();
    feedback=data.feedback||[];
    all=data.candidates||[];
    kalent=data.kalent||[];
    kalentRuns=data.kalentRuns||[];
    lastLoadedAt=new Date();
    lastError=null;
    render();
    return;
   }catch(e){
    lastError=e;
    if(attempt<2)await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)));
   }
  }
  $('error').textContent='Could not refresh. Existing candidate data is still available. '+(lastError?.message||'Unknown error');
 }finally{
  refreshInFlight=false;
  updateRefreshStatus(lastLoadedAt
   ?(lastError && $('error').textContent?'Refresh failed · Last updated ':'Last updated ')+lastLoadedAt.toLocaleTimeString()
   :(lastError?'Refresh failed · Try again':'No data loaded'),Boolean(lastError&&$('error').textContent));
 }
}
function renderKalentMetrics(){if($('role').value==='cx'){$('kalent-panel').style.display='none';return} $('kalent-panel').style.display='block';
 const linked=all.filter(c=>source(c).includes('Kalent'));
 const positive=linked.filter(c=>['ready_to_contact','contacted','hired'].includes(stage(c)));
 const contacted=linked.filter(c=>['contacted','hired'].includes(stage(c)));
 const spent=kalentRuns.reduce((n,r)=>n+(Number(r.credits_charged)||0),0);
 const remaining=kalentRuns.length?kalentRuns[0].credits_remaining:null;
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'});
 const day=x=>new Date(x).toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'});
 const todayCount=kalent.filter(x=>x.first_seen_at&&day(x.first_seen_at)===today).length;
 const pct=(n,d)=>d?Math.round(n/d*100)+'%':'—';
 const items=[['Profiles staged',kalent.length],['New today',todayCount],['Worth contacting',pct(positive.length,linked.length)],['Contacted / hired',pct(contacted.length,linked.length)],['Credits spent',spent],['Credits remaining',remaining??'—']];
 $('kalent-metrics').innerHTML=items.map(([name,value])=>'<div class="kalent-metric"><b>'+esc(value)+'</b>'+esc(name)+'</div>').join('');
 $('kalent-note').textContent='Rates use '+linked.length+' candidate records attributed to Kalent, not all staged profiles. Worth contacting = ready, contacted or hired; contacted / hired is a proxy for acceptance, not interview success. Daily count uses Pacific time. Credits reflect recorded search runs only.';
}
function render(options={}){renderKalentMetrics();const role=$('role').value;const scoped=all.filter(c=>(role==='cx')===isCX(c));$('role-description').textContent=role==='cx'?'Part-time · Support, community & QA · Barcelona preferred':'Full-time · Acquisition & growth · Barcelona preferred';let rows=all.filter(c=>{const q=$('search').value.toLowerCase();return (($('role').value==='cx')===isCX(c))&&(!q||JSON.stringify([c.canonical_name,c.current_company,c.rationale,c.location,c.key_evidence]).toLowerCase().includes(q))&&($('stage').value==='all'||stage(c)===$('stage').value)&&($('source').value==='all'||source(c).includes($('source').value))});rows.sort((a,b)=>$('sort').value==='name'?(a.canonical_name||'').localeCompare(b.canonical_name||''):$('sort').value==='recent'?new Date(b.last_researched_at)-new Date(a.last_researched_at):(b.score||0)-(a.score||0));const keys=['ready_to_contact','contacted','hired','surfaced','on_hold','researched','passed'];$('stats').innerHTML=keys.map(s=>`<div class="stat" data-stage="${s}"><b>${scoped.filter(c=>stage(c)===s).length}</b>${stages[s]}</div>`).join('');document.querySelectorAll('.stat').forEach(el=>el.onclick=()=>{$('stage').value=el.dataset.stage;render()});$('list').innerHTML=rows.map(c=>{const s=stage(c);return `<article class="candidate" data-id="${esc(c.id)}"><div class="top"><div><span class="name">${esc(c.canonical_name)}</span><div class="tags">${esc(c.location||'Location unverified')} · Source: ${esc(source(c))} · ${esc(stages[s]||s)}</div></div><div><span class="score">${esc(c.score??'—')}</span> <button class="expand">Details</button></div></div><div class="details"><p>${esc(c.rationale)}</p><p><strong>Concerns:</strong> ${esc(JSON.stringify(c.concerns||[]))}</p>${c.linkedin_url?`<p><a href="${esc(c.linkedin_url)}" target="_blank" rel="noopener noreferrer">LinkedIn profile</a></p>`:'<p>LinkedIn not verified</p>'}<label>Stage <select class="setstage">${['ready_to_contact','surfaced','contacted','hired','on_hold','researched','passed','unavailable'].map(x=>`<option value="${x}" ${s===x?'selected':''}>${stages[x]||x}</option>`).join('')}</select></label><h3>Recommended contact</h3><p>${c.contact_email_verified&&c.contact_email?`Email (verified): <strong>${esc(c.contact_email)}</strong>`:'Email preferred — check LinkedIn contact info for an address'}</p><a target="_blank" rel="noopener noreferrer" href="${esc('https://mail.google.com/mail/?view=cm&fs=1&su='+encodeURIComponent(subject(c))+'&body='+encodeURIComponent(draft(c)))}">Create Gmail draft (enter recipient)</a><h3>Suggested subject</h3><p><strong>${esc(subject(c))}</strong></p><h3>Outreach draft</h3><div class="message">${esc(draft(c))}</div><button class="copy">Copy message</button><h3>LinkedIn connection request</h3><div class="message">${esc(linkedinDraft(c))}</div><button class="copy-linkedin">Copy LinkedIn message</button><h3>Candidate feedback</h3><div class="feedback-history">${feedback.filter(f=>f.candidate_id===c.id).map(f=>`<p><small>${esc(new Date(f.created_at).toLocaleString())}</small> ${esc(f.feedback)}</p>`).join('')||'<p class="muted">No feedback yet.</p>'}</div><textarea class="feedback-input" maxlength="4000" rows="3" placeholder="Your assessment, follow-up questions, or reasons to pass"></textarea><button class="save-feedback">Save feedback</button><small class="feedback-status"></small></div></article>`}).join('')||'<p>No matching candidates.</p>';document.querySelectorAll('.candidate').forEach(el=>{const c=all.find(x=>x.id===el.dataset.id);el.querySelector('.expand').onclick=()=>el.classList.toggle('open');el.querySelector('.save-feedback').onclick=async()=>{const input=el.querySelector('.feedback-input'),status=el.querySelector('.feedback-status'),value=input.value.trim();if(!value)return;status.textContent='Saving…';try{const r=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({candidate_id:c.id,feedback:value})});if(!r.ok)throw Error('Save failed');const item=await r.json();feedback.unshift(item);render();const target=document.querySelector('[data-id="'+c.id+'"]');if(target)target.classList.add('open')}catch(e){status.textContent=e.message}};el.querySelector('.copy').onclick=()=>navigator.clipboard.writeText(draft(c));el.querySelector('.copy-linkedin').onclick=()=>navigator.clipboard.writeText(linkedinDraft(c));el.querySelector('.setstage').onchange=async e=>{const status=e.target.value;const r=await fetch('/api/stage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:c.id,status})});if(r.ok){c.status=status;render()}else alert('Could not save stage')}})}
let searchTimer;
for(const id of ['role','stage','sort','source'])$(id).addEventListener('change',()=>render());
$('search').addEventListener('input',()=>{
 $('clear-search').hidden=!$('search').value;
 clearTimeout(searchTimer);
 searchTimer=setTimeout(()=>render(),180);
});
$('clear-search').addEventListener('click',()=>{
 $('search').value='';
 $('clear-search').hidden=true;
 clearTimeout(searchTimer);
 render();
 $('search').focus();
});
$('refresh').onclick=load;
load();
