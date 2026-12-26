// The first-pass engine advances in 0.1-second steps. Spell release, attack
// locks, independent DoT windows and target switches live on the same clock.
function compileFight(f){
  const unit=f.unit,name=unit.name,level={...f.traits},member=new Set(f.member);
  if(f.extraProdigy)level.Prodigy=Math.min(5,(level.Prodigy||1)+1);
  if(f.band && name==='Sona')member.add(f.band);
  const mixScale=(member.has('Illbeats')?1:.5)*(level.Illbeats===4?1.5:1);
  const mix=(level.Illbeats && f.mixer!=='Utility')?mixScale:0;
  const kit=kits[name+(f.hero?':hero':'')];
  if(!kit)throw new Error('No damage profile for '+name);
  const role=f.hero?heroRoles[name]:unit.role;
  const has=t=>member.has(t);
  const personal=t=>has(t)?level[t]||0:0;
  const teamIds=new Set(f.board.units.map(e=>e.id));
  const hs=(level.Heartsteel===7 && has('Heartsteel'))?2.4:1;
  const teamHS=(id,value)=>teamIds.has('DA_'+id+'19')?value*hs:0;
  const ren=personal('Renegade'),kda=personal('K/DA') || (name==='Sona'&&f.band==='K/DA'?3:0),ill=personal('Illbeats');
  const jazzCount=Object.keys(level).filter(k=>k!=='Collab').length;
  const jazz=level.Jazz?(level.Jazz===2?.01:.015)*jazzCount*(personal('Jazz')&&level.Jazz===4?1.5:1)*(personal('Jazz')&&f.board.slug==='set-19-dig-on-this-jazz'?3.2:1):0;
  const arc=level.Arcanist,pen=personal('Pentakill');
  const gu=personal('Gu Feng')>=2?.02*new Set(f.board.units.filter(e=>e.id.startsWith('DA_')).map(e=>e.id)).size:0;
  const pent=({3:.15,5:.35,7:.40})[pen]||0;
  const trick=personal('Trickshot');
  return {unit,name,kit,role,level,has,kda,ill,teamIds,
    cost:(f.manaCost??kit.cost??unit.max_mana)*(kda>=3?(kda>=10?.90:.92):1),
    initial:f.hero?0:unit.start_mana,
    ad:gu+pent+(f.mixer==='AD'?.28*mix:0)+teamHS('Kayn',.07)+(personal('Hitmaker')?(.12+(f.bigShot?(level.Hitmaker===4?.45:.2):0)):0),
    ap:gu+pent+(f.mixer==='AP'?.26*mix:0)+(teamIds.has('DA_Malzahar19')?.03*f.instruments*(name==='Malzahar'?2:1):0)+teamHS('Alune',.07)+(arc?((personal('Arcanist')?{2:.25,4:.5,6:.8}:{2:.12,4:.18,6:.35})[arc]):0),
    speed:teamHS('Aphelios',.06)+(role.includes('Fighter')?.20:0)+(level.Swiftstriker?.10:0)+
      (({2:.1,3:.15,4:.2,5:.33})[personal('Hyperpop')]||0)+(({2:.2,4:.35,6:.55})[personal('Slayer')]||0)+
      (({3:.25,5:.45,7:.45})[personal('Beach Pop')]||0),
    crit:teamHS('Ezreal',.1)+(({2:.15,3:.2,4:.25,5:.35})[ren]||0),
    precision:!!ren,critDmg:({2:.12,3:.16,4:.2,5:.22})[ren]||0,
    regen:(role.includes('Caster')?2:0)+(name==='Nunu & Willump'?10:0)+(level.Prodigy?(personal('Prodigy')?({2:2,3:3,4:5,5:6})[level.Prodigy]:1):0),
    manaHit:role.includes('Caster')?7:role.includes('Tank')?5:10,
    amp:jazz+((f.entry.pos>=14 && level.Choreographer)?({2:.06,3:.09,4:.13,5:.18})[level.Choreographer]*(has('Choreographer')?2:1):0)+(({2:.08,4:.2,6:.38})[personal('Classical')]||0),
    bounce:f.targets<=1?0:trick>=4?.3+(f.targets>2?.09:0):trick===3?.30:trick===2?.22:0,
    encore:personal('Encore')>=4?.50:personal('Encore')?.25:0,
    td:f.sideA?(({3:.18,5:.30})[personal('True Damage')]||0):0,
    swift:({2:.05,3:.08,4:.15,5:.22})[personal('Swiftstriker')]||0,
    ionic:personal('Ionic Spark'), beach:personal('Beach Pop'),
    classical:personal('Classical'), rock:personal('Rock'), heart:level.Heartsteel};
}
function scoreAtlas(names, rules, f, b=compileFight(f)){
  const items={ad:0,ap:0,crit:0,speed:0,amp:0,regen:0}, count={};
  for(const name of names){count[name]=(count[name]||0)+1;for(const [key,val] of Object.entries(rules[name]||{}))items[key]=(items[key]||0)+val;}
  const copies=n=>count[n]||0;
  const rage=copies("Guinsoo's Rageblade"), kraken=copies("Kraken's Fury"), shojin=copies('Spear of Shojin'), nashor=copies("Nashor's Tooth"),flail=copies("Striker's Flail"),titan=copies("Titan's Resolve");
  const dbl=copies('Deathblade'), cap=copies("Rabadon's Deathcap"), adaptive=copies('Adaptive Helm'), adapt=1+adaptive*.15;
  const prec=copies('Infinity Edge')+copies('Jeweled Gauntlet')+Number(b.precision);
  const baseCrit=.25+items.crit+b.crit,adaptiveOffense=b.role.includes('Fighter')||b.role.includes('Tank')?0:.10*adaptive,baseAD=1+b.ad+items.ad+.36*copies('Hand Of Justice')+adaptiveOffense;
  const baseAP=1+b.ap+items.ap/100+.36*copies('Hand Of Justice')+adaptiveOffense, baseSpeed=b.speed+items.speed;
  const arch=copies("Archangel's Staff"), quick=copies('Quicksilver'),gs=copies('Giant Slayer');
  const sunder=!!copies('Last Whisper'), voidStaff=!!copies('Void Staff'),aura=!!copies('Ionic Spark') && (f.hero?b.role.includes('Fighter')||b.role.includes('Assassin'):b.unit.range<=2);
  const burn=!f.alliedBurn&&(copies('Morellonomicon')?10:copies('Red Buff')?5:0);
  const baseAttack=b.unit.attack_damage*[1,1.5,2.25][f.stars-1], kt=b.kit;
  const melee=f.hero ? b.role.includes('Fighter')||b.role.includes('Assassin') : b.unit.range<=2;
  const evenshroud=melee&&copies('Evenshroud');
  const sunfire=melee&&!f.alliedBurn&&copies('Sunfire Cape');
  const debuffDuration=3,regen=(items.regen+b.regen)*adapt, c=b.name;
  const s={f,unit:b.unit,traits:f.traits,n:f.targets,t:0,hp:f.tankHP,tank:true,ad:1,ap:1,speed:0,
    mana:b.initial+10*copies('Blue Buff')+20*copies("Protector's Vow"),attacks:0,casts:0,charges:0,asRamp:0,ampRamp:0,buffEnd:0,swords:0,
    discs:0,discDamage:0,mrLoss:0,armorLoss:0,shredEnd:0,mark:false,blues:[0,0,0],strings:0,beats:0,bonusMana:0,
    physical:0,magicDamage:0,trueDamage:0,burnDamage:0,bounce:0,idol:0,
    val(a){return a[f.stars-1];},adHit(a){return this.ad*this.val(a);},apHit(a){return this.ap*this.val(a);},dual(a,p){return this.adHit(a)+this.apHit(p);}};
  let armor,mr,dr,amp,crit,spellCrit,busy=0,locked=0,castDue=Infinity,progress=.84,sunderEnd=0,burnEnd=0,nextBurn=Infinity;
  let attackPacket=false, release=false,afterAttack=0,everHit=false;
  const dots=[];
  function record(raw,type,n=1,ignore=0){
    if(!n||!raw)return;
    const defense=type==='physical'?Math.max(0,armor-s.armorLoss)*(f.sunder||evenshroud||s.t<sunderEnd?.7:1):Math.max(0,mr-s.mrLoss)*(f.shred||aura||s.t<s.shredEnd?.7:1);
    const extra=release?1+b.encore:1;
    const rawSum=raw*n*extra*(attackPacket?crit:spellCrit);
    const value=rawSum*amp*(1-dr)*100/(100+defense*(1-ignore));
    if(type==='physical')s.physical+=value;else s.magicDamage+=value;
    const trueBonus=rawSum*b.td;
    s.trueDamage+=trueBonus;
    if(c==='Kayn'&&f.bias&&s.t>=f.engage&&type==='physical')s.magicDamage+=rawSum*.35*amp*(1-dr)*100/(100+mr);
    s.bounce+=(value+trueBonus)*b.bounce;
    if(sunder)sunderEnd=s.t+debuffDuration;
    if(voidStaff)s.shredEnd=Math.max(s.shredEnd,s.t+5);
    if(burn){if(s.t>burnEnd||!everHit)nextBurn=s.t+1;burnEnd=s.t+burn;}everHit=true;
  }
  s.phys=(v,n=1,pen=0)=>record(v,'physical',n,pen);
  s.magic=(v,n=1,pen=0)=>record(v,'magic',n,pen);
  s.trueHit=v=>{s.trueDamage+=v;s.bounce+=v*b.bounce;};
  s.dot=(type,total,duration,delay=0)=>dots.push({type,dps:total/duration*(release?1+b.encore:1),start:s.t+delay,end:s.t+delay+duration});
  function landCast(){release=true;kt.cast(s);release=false;}
  const heroRene=f.hero&&c==='Renekton',teamup=f.board.slug==='set-19-kda-eve-kaisa'&&["Kai'Sa","Evelynn"].includes(c);
  let rockTotal=0, stolen=0;
  const step=.1;
  for(let i=0;i<=Math.round(f.seconds/step);i++){
    s.t=i*step;const t=s.t,sec=Math.floor(t+1e-8),prev=s.t-step;
    if(f.target==='mixed'&&t>=f.switchAt&&prev<f.switchAt){s.mark=false;s.armorLoss=s.mrLoss=s.discs=s.discDamage=0;s.blues.fill(0);sunderEnd=s.shredEnd=burnEnd=0;nextBurn=Infinity;}
    s.tank=f.target==='tank'||(f.target==='mixed'&&t<f.switchAt);
    armor=s.tank?f.tankArmor:f.backArmor;mr=s.tank?f.tankMR:f.backMR;dr=s.tank?f.tankDR:f.backDR;s.hp=s.tank?f.tankHP:f.backHP;
    const ionicAS=b.ionic>=3?.07*Math.floor(t/4):0,gift=b.ionic>=5&&t>=f.gift?.25:0;
    const kdaSpeed=b.kda>=7&&t<16?.45*(b.kda>=10?1.25:1)*(1-(t%8)/8):0;
    const speedBonus=baseSpeed+rage*.07*sec+quick*.03*sec+.15*kraken*(s.attacks>=15)+b.swift*Math.min(5,Math.floor(t/2))+ionicAS+kdaSpeed+s.asRamp;
    const stacks=Math.min(25,s.attacks+Math.floor(t*f.incoming))*.02*titan;
    s.ad=(baseAD+stacks+stolen/Math.max(1,baseAttack)+.035*kraken*Math.min(15,s.attacks)+(c==='Jhin'?.8*speedBonus:0)+(b.role.startsWith('Attack')?gift:0)+(heroRene?.12*f.engage:0)+(c==='Aphelios'&&Math.floor(s.attacks/4)+(f.bias?5:0)>=15?.30:0))*(1+.15*dbl);
    s.ap=(baseAP+stacks+.2*arch*Math.floor(t/5)+(!b.role.startsWith('Attack')?gift:0)+(c==='Annie'&&f.hero?.04*sec:0)+(c==='Sona'?speedBonus+baseAD-1:0))*(1+.15*cap);
    s.speed=c==='Jhin'?b.unit.attack_speed:Math.min(5,b.unit.attack_speed*(1+speedBonus+(kt.speed?kt.speed(s):0)));
    const chance=baseCrit+(teamup?.03*(c==="Kai'Sa"?s.attacks:Math.floor(t*1.2)):0), capped=Math.min(1,chance);
    crit=1+capped*(.4+b.critDmg+.1*Math.max(0,prec-1)+Math.max(0,chance-1));spellCrit=prec?crit:1;
    amp=1+b.amp+items.amp+s.ampRamp+(s.tank?.15*gs:0)+.05*flail*Math.min(4,Math.min(s.attacks,s.speed*5)*capped)+(b.classical?.01*Math.floor(t/6):0);
    if(heroRene && t+1e-8<f.engage)continue;
    if(heroRene && prev<f.engage)s.phys(s.adHit([120,180,270]),s.n);
    if(c==='Zeri'&&everHit)stolen=.08*f.zeriAD*(s.casts?f.targets:1);
    if(aura&&i&&i%Math.round(10*f.enemyCast)===0){
      s.magicDamage+=1.5*f.enemyMana*s.n*amp*(1-dr)*100/(100+mr*.7);
    }
    if(sunfire&&i>=20&&i%10===0&&!burn)s.burnDamage+=.01*s.hp*Math.min(s.n,Math.floor(t/2),5);
    if(b.rock>=7&&f.idol&&i&&i%30===0){
      const total=s.physical+s.magicDamage+s.trueDamage+s.bounce;
      s.idol+=(total-rockTotal)*.18*Math.min(2,s.n)*(1-dr)*100/(100+mr*(f.shred||aura||t<s.shredEnd?.7:1));rockTotal=total;
    }
    if(c==='Yuumi'&&i%10===0)s.mrLoss+=s.discs;
    if(s.t+1e-8>=nextBurn&&t<=burnEnd+1e-8){s.burnDamage+=s.hp*.01;nextBurn+=1;}
    const phaseLock=(kt.lockCharges&&s.charges>0)||(kt.lockBuff&&t<s.buffEnd);
    if(i && !phaseLock && t>locked+1e-8)s.mana+=regen*step;
    if(i&&i%30===0&&b.beach>=3&&!phaseLock&&t>=locked)s.mana+=b.beach>=5?9:5;
    s.bonusMana=5*shojin+(2+2*capped)*nashor;
    s.manaLocked=t<locked||phaseLock;s.manaMultiplier=adapt;
    if(kt.tick)kt.tick(s);
    if(t+1e-8>=castDue){landCast();castDue=Infinity;}
    if(kt.period && i>0 && i%(kt.period*10)===0){kt.pulse(s);}
    for(let j=dots.length-1;j>=0;j--){const d=dots[j],elapsed=Math.min(t,d.end)-Math.max(prev,d.start);if(elapsed>0)record(d.dps*elapsed,d.type);if(t>=d.end)dots.splice(j,1);}
    if(!kt.noAttack&&i&&t>=busy){progress+=s.speed*step;if(progress>=1){
      progress-=1;s.attacks++;
      if(!phaseLock && t>=locked)s.mana+=(b.manaHit+s.bonusMana)*adapt;
      if(!kt.attack||!kt.attack(s)){attackPacket=true;s.phys(baseAttack*s.ad);attackPacket=false;}
      afterAttack=t+.24/s.speed;
    }}
    if(!kt.noCast&&!(kt.once&&s.casts)&&b.cost>0&&s.mana>=b.cost-1e-8&&t>=Math.max(busy,locked,afterAttack)&&!phaseLock){
      s.mana-=b.cost;s.casts++;
      const duration=f.castTime??(f.hero?.55:kt.castTime??b.unit.cast_seconds??.7);
      busy=t+duration;locked=t+Math.max(0,f.lockTime??(f.hero||kt.castTime!==undefined?duration:b.unit.lock_seconds??duration));
      progress=.84;
      if(kt.castAtStart)landCast();else castDue=busy;
    }
  }
  const damage=s.physical+s.magicDamage+s.trueDamage+s.burnDamage+s.bounce+s.idol;
  return {dps:damage/f.seconds,physical:s.physical/f.seconds,magic:s.magicDamage/f.seconds,trueDPS:s.trueDamage/f.seconds,bounce:s.bounce/f.seconds,idol:s.idol/f.seconds,burn:s.burnDamage/f.seconds,casts:s.casts,attacks:s.attacks};
}
