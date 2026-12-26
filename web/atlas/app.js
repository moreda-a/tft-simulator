const data=JSON.parse(document.querySelector('#atlas-data').textContent);
const {boards,units,rules}=data, names=Object.keys(rules).sort(), app=document.querySelector('#app');
const bySlug=new Map(boards.map(b=>[b.slug,b]));
const params=new URLSearchParams(location.search);
const OPEN=new Set(boards.filter(b=>b.listed).map(b=>b.slug));
const extraParents=new Map();
for(const b of boards){
  if(b.tabs.length>1){const root=b.tabs.find(k=>OPEN.has(k))||b.tabs[0];for(const k of b.tabs)if(k!==root)extraParents.set(k,root);}
}
const tierColors={S:'#ff827a',A:'#ffb173',B:'#efd778',C:'#a4d588',X:'#8bc9f3'};
function node(tag,parent,txt='',cls=''){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==''&&txt!=null)n.textContent=txt;if(parent)parent.append(n);return n;}
function link(p,txt,href,cls=''){const n=node('a',p,txt,cls);n.href=href;return n;}
function btn(p,txt,click,active){const b=node('button',p,txt);b.type='button';b.onclick=click;if(active!==undefined)b.setAttribute('aria-pressed',String(active));return b;}
function path(slug,id){const q=new URLSearchParams({comp:slug});if(id)q.set('unit',id);return '?'+q;}
function portrait(p,u,size=48){const n=node('span',p,'','portrait');n.style.setProperty('--size',size+'px');n.style.setProperty('--col',u.icon%10);n.style.setProperty('--row',Math.floor(u.icon/10));n.setAttribute('aria-hidden','true');return n;}
const pretty=i=>emblemTraits[i]?emblemTraits[i]+' Emblem':i==='DA_Heavenscale19_DangerousItem'?'Beast Scroll':i==='DA_ThiefsGloves'?"Thief’s Gloves":i.replace(/^DA_/,'').replace(/([a-z])([A-Z])/g,'$1 $2');
function itemsLine(p,items){
 const div=node('div',p,'','build');
 for(const item of items){const piece=node('span',div,'','piece'),i=names.indexOf(item);
 if(i>=0){const icon=node('i',piece,'','itemicon');icon.style.backgroundPosition=(100*i/(names.length-1))+'% center';icon.setAttribute('aria-hidden','true');}
 piece.append(pretty(item));}return div;
}
function selector(p,title,opts,value,change){const l=node('label',p,'','picklabel');node('span',l,title);const s=node('select',l);
 for(const [v,label] of opts){const a=node('option',s,label);a.value=v;}s.value=value;s.onchange=()=>change(s.value);return s;}
function source(p,label,url){const a=link(p,label,url);a.target='_blank';a.rel='noopener';}
const sourceGuide=b=>'https://tftacademy.com/tierlist/comps/'+b.slug;
function home(){
 document.title='Comp Atlas · TFT Item Lab';const bar=node('div',app,'','titlebar'),title=node('div',bar);
 node('div',title,'Patch 19.2b · TFT Academy boards','kicker');node('h1',title,'Comp atlas');
 const filters=node('div',bar,'','filters'), label=node('label',filters);node('span',label,'Find a comp or champion');const search=node('input',label);
 search.type='search';search.placeholder='Search name or unit…';
 const tier=selector(filters,'Tier',[['','All tiers'],...Object.keys(tierColors).map(t=>[t,t==='X'?'Situational':t+' tier'])],'',render);
 const check=selector(filters,'Build check',[['','All results'],['close','Within 5% of Academy'],['review','Review first']],'',render);
 const list=node('div',app);
 function qualifies(b){if(!check.value)return true;const e=carryOptions(b,units)[0];const a=data.audit?.[b.slug]?.[e.id];if(!a)return false;const gap=a.scenarios[0].gap;
 return check.value==='close'?gap!==null&&gap<=5:isHero(b,e)||gap>=20||a.same===1||gap===null;}
 
 function tile(p,b){const a=link(p,'',path(b.slug),'tile');portrait(a,units[b.featured],48);const body=node('div',a);
 node('strong',body,b.title);const main=units[carryOptions(b,units)[0].id];node('small',body,(b.grade?b.grade+' · ':'')+main.name+' · '+b.style.replace('4-Cost Fast 8','Fast 8').replace('-Cost Reroll','-cost'));return a;}
 function matches(b,q){return [b.title,b.style,...b.units.map(u=>units[u.id].name),...Object.keys(boardTraits(b,units))].join(' ').toLowerCase().includes(q);}
 function render(){list.replaceChildren();const q=search.value.toLowerCase().trim();let count=0;
 for(const t of Object.keys(tierColors)){
  if(tier.value&&tier.value!==t)continue;
  const pool=boards.filter(b=>b.tier===t && qualifies(b) && matches(b,q) && (q||b.listed));
  if(!pool.length)continue;count+=pool.length;
  const row=node('section',list,'','tier');row.style.setProperty('--accent',tierColors[t]);const h=node('div',row,'','tierhead');node('strong',h,t);node('small',h,t==='X'?'Situational':'Tier');
  const tiles=node('div',row,'','tiles');pool.forEach(b=>tile(tiles,b));
 }
 if(!q){const more=boards.filter(b=>!b.listed&&qualifies(b)&&(!tier.value||b.tier===tier.value));if(more.length){const box=node('details',list);node('summary',box,'Additional guides and variants ('+more.length+')');const tiles=node('div',box,'','tiles');more.forEach(b=>tile(tiles,b));}}
 if(!count&&(q||check.value))node('p',list,'No matching comps.');}
 search.oninput=render;render();const foot=node('footer',app,'','links');source(foot,'TFT Academy tier list','https://tftacademy.com/tierlist/comps');
}
function sideNotes(f){
 const t=f.traits,n=f.unit.name,notes=[boardReview[f.board.slug.replace('set-19-','')],kits[n+(f.hero?':hero':'')]?.note];
 if(t.Illbeats)notes.push('Illbeats defaults to ten decibels in the carry’s offensive channel. Other allies receive half. Switch to utility to remove that bonus.');
 if(t.Manager)notes.push('Manager spotlight bonuses depend on the occupied hex and are excluded.');
 if(t.Heartsteel>=3&&f.unit.traits.includes('Heartsteel'))notes.push('Bias applies only when selected under Fight assumptions.');
 if(t.Rock>=5)notes.push('At seven Rock, the estimate attributes the selected carry’s share of each three-second repeat to the Idol. Its own attacks and other allies’ damage are excluded.');
 if(f.member.includes('Slayer')&&t.Slayer)notes.push('Slayer uses its full-health attack speed throughout.');
 if(t['Beach Pop']>=3&&f.member.includes('Beach Pop'))notes.push('Assumes the carry stays next to an instrument.');
 if(f.member.includes('Hitmaker')&&t.Hitmaker)notes.push('Assumes the selected Hitmaker wins an item-count tie for Big Shot.');
 if(f.hero)notes.push('Hero spells replace the base kit. Animation timing and several mana costs are estimates. Damage uses unit references and Riot’s patch overrides.');
 if(f.unit.role?.includes('Fighter')||f.hero)notes.push('Melee uptime assumes the carry survives and remains in range. Healing, shields and aggro resets are not ranked.');
 return [...new Set(notes.filter(Boolean))];
}
function detail(b){
 const opts=carryOptions(b,units),entry=opts.find(u=>u.id===params.get('unit'))||opts[0],u=units[entry.id],f=preset(b,units,entry);
 const root=extraParents.get(b.slug)||b.slug;
 const variants=boards.filter(g=>g.slug===root||extraParents.get(g.slug)===root);
 document.title=b.title+' · '+u.name+' · TFT Item Lab';
 link(app,'← All comps','?','crumb');const heading=node('div',app,'','detailhead');portrait(heading,u,70);const h=node('div',heading);
 node('div',h,(b.tier==='X'?'Situational · '+b.grade:b.tier+' tier')+' · '+b.style,'kicker');node('h1',h,b.title);
 if(variants.length>1){const tabs=node('nav',app,'','tabs');tabs.setAttribute('aria-label','Board variants');for(const g of variants)link(tabs,g.title,path(g.slug),g===b?'active':'');}
 const grid=node('div',app,'','grid'),left=node('aside',grid,'','left'),right=node('section',grid,'','maincol');
 const info=node('div',left,'','panel boardpanel');node('h2',info,'Board');const team=node('div',info,'','units');
 for(const e of b.units){const v=units[e.id],can=opts.some(x=>x.id===e.id);const box=can?link(team,'',path(b.slug,e.id),'unit'):node('div',team,'','unit');
 box.title=v.name+' · '+e.stars+'★'+(e.items.length?' · '+e.items.map(pretty).join(', '):'');portrait(box,v,42);node('span',box,v.name);if(e.id===entry.id)box.setAttribute('aria-current','true');}
 const traitrow=node('div',info,'','traits');for(const [name,lv] of Object.entries(f.traits).sort((a,b)=>b[1]-a[1]))node('span',traitrow,lv+' '+name);
 const guide=node('div',left,'','panel boardpanel');node('h2',guide,'Academy build');itemsLine(guide,entry.items);const guida=node('div',guide,'','actions');
 const alt=b.alternatives.filter(a=>a.id===entry.id).flatMap(a=>a.items).filter(i=>i!=='TFT_Emblem_CHANGEME');
 if(alt.length){const box=node('details',guide);node('summary',box,'Academy alternatives');node('p',box,alt.map(pretty).join(' · '),'sub');}
 const aStats=node('details',guide);node('summary',aStats,u.name+' · Ability & stats');
 node('h3',aStats,f.hero?b.title:u.ability);node('p',aStats,kits[u.name+(f.hero?':hero':'')].note,'sub');const stats=node('div',aStats,'','statgrid');const formula=node('div',aStats,'','formula');
 const showStats=()=>{stats.replaceChildren();const spec=kits[u.name+(f.hero?':hero':'')];for(const [k,v] of Object.entries({'Role':f.hero?heroRoles[u.name]:u.role,'Mana':(f.hero?0:u.start_mana)+' / '+(spec.cost??u.max_mana),'Base AD':Math.round(u.attack_damage*[1,1.5,2.25][f.stars-1]),'Base AS':u.attack_speed,'Star level':f.stars+'★','Base MR':u.mr})){const l=node('span',stats,k+' ');node('b',l,v);}
   formula.replaceChildren();
   if(!f.hero)for(const [i,row] of (u.scaling||[]).entries()){
     const p=node('div',formula,'','power '+row.type);node('small',p,row.type+' · '+f.stars+'★');
     node('b',p,row.terms.map(([stat,values])=>values[f.stars-1]+' × '+stat).join(' + '));}
   };showStats();
 const sourceLinks=node('div',guide,'','links');source(sourceLinks,'Academy guide',sourceGuide(b));source(sourceLinks,'Unit data','https://tft.tools/info/units/'+entry.id.toLowerCase());
 if(f.hero){const heroSlug={Kennen:'he-s-electric',Annie:'tibbers-i-can-t-see-the-stage',Sett:'punch-line',Lillia:'dancin-n-prancin',Olaf:'axe-crescendo',Elise:'bite-marks',Renekton:'lifeguard-on-duty'}[u.name];source(sourceLinks,'Hero ability','https://www.tftnumbers.com/wiki/augments/'+heroSlug);}
 if(f.traits.Illbeats)source(sourceLinks,'Mixer values','https://www.tftiq.com/en/tables/illbeats-mixer');
 source(sourceLinks,'Patch notes','https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-2/');
 const setup=node('div',right,'','panel');const control=node('div',setup,'','features');
 selector(control,'Carry',opts.map(e=>[e.id,units[e.id].name]),entry.id,id=>location.assign(path(b.slug,id)));
 selector(control,'Target',[['tank','Tank'],['mixed','Tank → backline'],['backline','Backline']],f.target,v=>{f.target=v;rerank();});
 const assumptions=node('details',setup);node('summary',assumptions,'Fight assumptions');const fields=node('div',assumptions,'','features');
 function num(label,key,min,max,scale=1,step=scale===1?'1':'0.1'){const l=node('label',fields);node('span',l,label);const input=node('input',l);input.type='number';input.step=step;input.min=min;input.max=max;input.value=Math.round(f[key]*scale*100)/100;
 input.onchange=()=>{if(!input.value||!input.checkValidity()){input.reportValidity();return;}f[key]=+input.value/scale;rerank();};}
 selector(fields,'Star level',[1,2,3].map(n=>[n,n+'★']),f.stars,v=>{f.stars=+v;showStats();rerank();});
 num('Battle length (s)','seconds',1,120);num('Targets in reach','targets',1,6);num('Switch at (s)','switchAt',0,120);
 num('Tank armor','tankArmor',0,1000);num('Tank MR','tankMR',0,1000);num('Tank HP','tankHP',1,30000);num('Tank durability (%)','tankDR',0,99,100);
 num('Backline armor','backArmor',0,1000);num('Backline MR','backMR',0,1000);num('Backline HP','backHP',1,30000);num('Backline durability (%)','backDR',0,99,100);
 const dedicated=(b.slug==='set-19-ionic-spark'&&u.name==='Jinx')||(b.slug==='set-19-vayne-graves'&&u.name==='Vayne');
 if(!dedicated){
   const kit=kits[u.name+(f.hero?':hero':'')];
   if(!kit.noCast){f.manaCost=kit.cost??u.max_mana;f.castTime=f.hero?.55:kit.castTime??u.cast_seconds??.7;
     f.lockTime=f.hero||kit.castTime!==undefined?f.castTime:u.lock_seconds??f.castTime;
     num('Mana cost','manaCost',1,500);num('Cast time (s)','castTime',0,15,1,'0.01');num('Mana lock (s)','lockTime',0,20,1,'0.01');
   }
 }
 if(f.traits.Illbeats)selector(fields,'Illbeats mix',[['AD','10 AD decibels'],['AP','10 AP decibels'],['Utility','Utility']],f.mixer,v=>{f.mixer=v;rerank();});
 if(b.units.some(e=>e.id==='DA_Malzahar19'))num('Composer instruments','instruments',0,5);
 if(u.name==='Zeri')num('Enemy attack damage','zeriAD',0,300);
 if(u.name==='Sona')selector(fields,'Featured band',[['K/DA','K/DA (mana discount)'],['','None modeled']],f.band,v=>{f.band=v;rerank();});
 num('Incoming hits / sec','incoming',0,8);
 if(u.range<=2||f.hero){num('Enemy mana per cast','enemyMana',0,240);num('Enemy cast interval (s)','enemyCast',1,30);}
 if(f.traits['Ionic Spark']>=5&&f.member.includes('Ionic Spark'))num('Gift time (s)','gift',0,120);
 if(['Viego','Kennen'].includes(u.name))num('Prior takedowns','prior',0,200);
 if(['Kayn','Renekton'].includes(u.name))num('Health trigger (s)','engage',0,120);
 if(u.name==='Lulu'){const l=node('label',fields,'Allied attacks/s');const input=node('input',l);input.type='number';input.min=.1;input.max=5;input.step=.1;input.value=f.allyAS;input.onchange=()=>{if(input.checkValidity()&&input.value){f.allyAS=+input.value;rerank();}};}
 const flags=node('div',assumptions,'','actions');
 function flag(label,key){const l=node('label',flags,'','flag'),i=node('input',l);i.type='checkbox';i.checked=f[key];l.append(label);i.onchange=()=>{f[key]=i.checked;rerank();};}
 if(b.slug==='set-19-malzahar-prodigy')flag('Extra Prodigy from ally emblem','extraProdigy');
 if(f.traits.Hitmaker&&f.member.includes('Hitmaker'))flag('Big Shot','bigShot');
 if(f.traits.Rock>=7&&f.member.includes('Rock'))flag('Rock Idol repeats','idol');
 flag('Allied Burn','alliedBurn');flag('Allied Sunder','sunder');flag('Allied Shred','shred');flag('Unique unlocked items','unique');
 if(f.member.includes('Heartsteel')&&f.traits.Heartsteel>=3)flag('Heartsteel Bias','bias');if(f.traits['True Damage'])flag('True Damage A-side','sideA');
 node('p',assumptions,'Nearby enemies use the current primary target’s defenses. Team debuffs selected here assume full uptime.','sub');
 const required=entry.items.filter(i=>emblemTraits[i]),locks=[...required];let size=3;
 const picks=node('div',setup,'','itemline'), select=selector(picks,'Lock an item',[['','Choose item…'],...names.map(n=>[n,n])],'',v=>{if(v&&locks.length<3){locks.push(v);size=Math.max(size,locks.length);rerank();}select.value='';});
 const locked=node('div',setup,'','actions');
 const canGuide=entry.items.length>0 && entry.items.every(i=>names.includes(i)||emblemTraits[i]);
 if(canGuide)btn(guida,'Lock Academy build',()=>{locks.splice(0,locks.length,...entry.items);size=entry.items.length;rerank();});
 else node('small',guida,'Special guide item has no damage model.');
 const result=node('section',right,'','panel hero');const top=node('div',result,'','hline');node('h2',top,'Item rankings');
 const sizes=node('div',result,'','actions slotbar');const output=node('div',result);output.setAttribute('aria-live','polite');
 const snapshot=data.audit?.[b.slug]?.[entry.id];
 if(snapshot){
  const box=node('details',right);node('summary',box,'Fight comparison · '+snapshot.same+'/4 same winner');
  node('p',box,'Preset checks with three items and no optional locks.','sub');
  for(const row of snapshot.scenarios){const line=node('div',box,'','checkrow');node('strong',line,row.seconds+'s · '+row.targets+' '+row.target+(row.targets===1?' target':' targets'));itemsLine(line,row.items);node('small',line,row.dps.toFixed(1)+' DPS');}
 }
 const audit=node('details',right);audit.open=true;node('summary',audit,'Mechanics to review');const notes=sideNotes(f);
 if(snapshot){const g=snapshot.scenarios[0].gap;const message=g===null?'Academy lists a partial or special-item build.':g<=.1?'Academy’s trio also wins the default DPS test.':('Academy’s trio scores '+g.toFixed(1)+'% below the default pure-DPS winner.');
 node('p',audit,message+' '+(snapshot.same===1?'The winner changes in all three alternate fights.':('The same trio wins '+snapshot.same+' of four test fights.')),'sub');}
 node('p',audit,notes.shift(),'review');for(const note of notes)node('p',audit,note,'sub');
 const deep=(b.slug==='set-19-vayne-graves'&&u.name==='Vayne')||(b.slug==='set-19-ionic-spark'&&u.name==='Jinx');
 if(deep)link(audit,'Open detailed '+u.name+' calculator','?carry='+u.name.toLowerCase(),'btn');
 const cache=new Map();let worker=null,serial=0;
 function display(r){
 output.replaceChildren();const win=r.top[0];const header=node('div',output,'','herohead');const desc=node('div',header);node('p',desc,'Best '+size+'-item build','kicker');itemsLine(desc,win.items);
 const score=node('div',header,'','value');node('strong',score,win.dps.toFixed(1),'big');node('small',score,f.targets>1?'combined DPS':'single-target DPS');
 const split=node('div',output,'','summary');for(const [key,label] of [['physical','physical'],['magic','magic'],['trueDPS','true'],['bounce','bounce'],['idol','Idol'],['burn','Burn']])if(win[key]>.04)node('span',split,win[key].toFixed(1)+' '+label);
 if(r.guide&&size===entry.items.length)node('p',output,'Academy build '+r.guide.dps.toFixed(1)+' DPS'+(r.guideRank?' · #'+r.guideRank+' of '+r.total:'')+'.','sub');
 for(let i=1;i<r.top.length;i++){const row=node('div',output,'','resultrow');node('span',row,'#'+(i+1),'rank');itemsLine(row,r.top[i].items);node('b',row,r.top[i].dps.toFixed(1),'value');}
 }
 function rerank(){
   select.disabled=locks.length>=3;locked.replaceChildren();locks.forEach((name,i)=>{const fixed=required.includes(name);const button=btn(locked,pretty(name)+(fixed?' · board':' ×'),()=>{locks.splice(i,1);rerank();});button.disabled=fixed;});
   sizes.replaceChildren();for(const n of [1,2,3]){const button=btn(sizes,n+(n===1?' item':' items'),()=>{size=n;rerank();},size===n);button.disabled=n<locks.length;}
   const key=JSON.stringify([f,locks,size]);const request=++serial;
   if(worker){worker.terminate();worker=null;}
   if(cache.has(key)){display(cache.get(key));return;}
   output.replaceChildren();node('p',output,'Comparing builds…','pending');
   worker=new Worker(workerURL);worker.onmessage=e=>{if(request!==serial)return;worker.terminate();worker=null;
    if(e.data.error){output.textContent=e.data.error;return;}cache.set(key,e.data);display(e.data);};
   worker.onerror=()=>{if(request===serial){output.textContent='Could not calculate this build. Reload to retry.';}};
   worker.postMessage({f,size,locks,guide:canGuide?entry.items:[],rules,expert:{rules,jinx:data.jinx,vayne:data.vayne}});
 }
 rerank();
}
const workerURL=location.protocol==='file:' ? URL.createObjectURL(new Blob([document.querySelector('#worker-code').textContent],{type:'text/javascript'})) : 'rank-worker.js';
if(params.has('comp')&&bySlug.has(params.get('comp')))detail(bySlug.get(params.get('comp')));
else if(params.has('carry')&&['jinx','vayne'].includes(params.get('carry')))location.replace('carry.html'+location.search);
else home();
