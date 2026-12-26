// Board membership and breakpoints use unique champions. K/DA counts their stars.
const thresholds = {
  "Arcanist":[2,4,6], "Beach Pop":[3,5,7], "Bodyguard":[2,4,6], "Choreographer":[2,3,4,5],
  "Classical":[2,4,6], "Collab":[3,5], "EDM":[2], "Encore":[2,4], "Frontman":[2,4,6],
  "Gu Feng":[2,3,4], "Heartsteel":[1,3,5,7], "Hitmaker":[2,4], "Hyperpop":[2,3,4,5],
  "Illbeats":[2,3,4], "Ionic Spark":[3,5,7,10], "Jazz":[2,3,4], "Juggernaut":[2,4,6],
  "K/DA":[3,5,7,10,13,15,21], "Manager":[2,3,4], "Pentakill":[3,5,7],
  "Prodigy":[2,3,4,5], "R&B":[1,2], "Renegade":[2,3,4,5], "Rock":[3,4,5,7],
  "Slayer":[2,4,6], "Swiftstriker":[2,3,4,5], "Trickshot":[2,3,4], "True Damage":[3,5]
};
const emblemTraits = {DA_Oceansong19_Emblem:'Beach Pop',DA_KDA19_Emblem:'K/DA',DA_Bodyguard19_Emblem:'Bodyguard',DA_Swiftstriker19_Emblem:'Swiftstriker',DA_Pentakill19_Emblem:'Pentakill'};
function memberships(unit, entry) {
  return new Set([...(unit.traits || []),...entry.items.map(i=>emblemTraits[i]).filter(Boolean)]);
}
function boardTraits(board, units) {
  const byTrait = {};
  for (const entry of board.units) {
    for (const trait of memberships(units[entry.id],entry)) {
      const counts = byTrait[trait] ||= {};
      counts[entry.id] = Math.max(counts[entry.id] || 0, trait === 'K/DA' ? entry.stars : 1);
    }
  }
  const levels = {};
  for (const [name,members] of Object.entries(byTrait)) {
    const count=Object.values(members).reduce((a,b)=>a+b,0);
    const level=(thresholds[name]||[]).filter(n=>n<=count).pop();
    if(level) levels[name]=level;
  }
  return levels;
}
const preferred = {
 'set-19-ap-juggs-kayle':'Kayle','set-19-rock-idol':'Vayne','set-19-dig-on-this-jazz':'Bard'
};
const heroRoles = {'Elise':'Magic Assassin','Kennen':'Magic Assassin','Lillia':'Magic Fighter','Olaf':'Attack Marksman','Sett':'Attack Fighter','Annie':'Magic Caster','Renekton':'Attack Fighter'};
function carryOptions(board, units) {
  const primary=preferred[board.slug] || units[board.featured].name;
  const entries=board.units.filter(e=>units[e.id].name===primary || (e.items.length>=2 && units[e.id].role && !units[e.id].role.includes('Tank')));
  const unique=entries.filter((e,i)=>entries.findIndex(v=>v.id===e.id)===i);
  return unique.sort((a,b)=>Number(units[b.id].name===primary)-Number(units[a.id].name===primary));
}
function isHero(board, entry) {return board.featured === entry.id && /HeroAugment/i.test(board.augment||'');}
function preset(board, units, entry) {
  const u=units[entry.id], traits=boardTraits(board,units);
  const other=board.units.filter(e=>e.id!==entry.id);
  return {unit:u, board, entry, traits, member:[...memberships(u,entry)],hero:isHero(board,entry),
    stars:entry.stars,seconds:20,target:'tank',tankArmor:150,tankMR:110,tankHP:3450,tankDR:.19,
    backArmor:40,backMR:40,backHP:1530,backDR:0,switchAt:10,targets:2,
    sunder:other.some(e=>e.items.some(i=>['Last Whisper','Evenshroud'].includes(i))),
    shred:other.some(e=>e.id==='DA_Malzahar19'||e.items.some(i=>['Void Staff','Ionic Spark'].includes(i))),
    alliedBurn:true,unique:true,bias:(traits.Heartsteel||0)>=3 && u.traits.includes('Heartsteel'),
    sideA:true, mixer:u.role.startsWith('Attack')?'AD':'AP', instruments:2,
    incoming:u.range<=2?1:0, zeriAD:80, enemyMana:60, enemyCast:6, bigShot:true, idol:true,
    band:u.name==='Sona'?'K/DA':'',gift:12, prior:0, engage:4, allyAS:1.5};
}
