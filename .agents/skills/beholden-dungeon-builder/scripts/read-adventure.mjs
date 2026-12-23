// Adventure import: reads a Beholden adventure export (*.adventure.json) into an authoring record for a dungeon.
//   node read-adventure.mjs <file.adventure.json> [--out folder]
// Writes adventure.json and adventure.md to the folder (default: beside the export):
//   general   the notes that are not about one area (premise, rules of the place, events), title and text
//   areas     per area id ("1", "11A", "24C"): its title and overlay title, its note text, and the names of its
//             encounters and treasure. Encounter and treasure details (combatants, statistics, initiative, values,
//             spells, the compendium) are left out: they belong to Beholden, which runs them at the table.
//   groups    encounters named for a numbered area that the notes split into lettered parts ("Area 11" for 11A-11C).
//   unmatched encounter names that name no area in the notes, so nothing is silently dropped.
// Only what the export says is recorded. Mechanics it leaves to another book are listed as such, never filled in.
import fs from'node:fs';import path from'node:path';
const file=process.argv[2];if(!file)throw Error('Usage: node read-adventure.mjs <file.adventure.json> [--out folder]');
const i=process.argv.indexOf('--out'),out=i>0?process.argv[i+1]:path.dirname(file),J=JSON.parse(fs.readFileSync(file,'utf8')),A=J.adventure;
if(J.format!=='beholden.adventure'||!A)throw Error('Not a Beholden adventure export');
const areas={},general=[],norm=s=>s.toUpperCase(),line=/^Area (\d+[A-Za-z]?)\s*-\s*(.+?)(?:\s*\/\s*(.+?))?:\s*([\s\S]*)$/;
for(const n of[...A.notes].sort((a,b)=>a.sort-b.sort)){
 const paras=n.text.split(/\n+/).map(s=>s.trim()).filter(Boolean);let intro=[],found=false;
 for(const p of paras){const m=p.match(line);if(m){found=true;const id=norm(m[1]);areas[id]={id,title:m[2].trim(),overlay:(m[3]||'').trim(),text:m[4].trim(),group:n.title,encounters:[],treasure:[]}}else if(!found)intro.push(p);else{const last=Object.values(areas).at(-1);last.text+='\n'+p}}
 if(found&&intro.length)general.push({title:n.title,text:intro.join('\n')});else if(!found)general.push({title:n.title,text:n.text.trim()});
}
const unmatched=[],groups={};
// An encounter named for a numbered area that the notes split into lettered parts ("Area 11" with 11A-11C) belongs to
// the group, not to one part: it is recorded under groups, with the parts it covers.
A.encounters.forEach((e,k)=>{const m=e.name.match(/^Area (\d+[A-Za-z]?)/),id=m&&norm(m[1]),parts=id&&!areas[id]?Object.keys(areas).filter(x=>x.replace(/[A-Z]$/,'')===id):[];
 const a=areas[id]||(parts.length&&(groups[id]??={areas:parts,encounters:[],treasure:[]}));
 if(a)a.encounters.push(e.name);else unmatched.push(e.name);
 for(const t of A.treasure.filter(t=>t.encounterIndex===k))(a?a.treasure:unmatched).push(t.name+(t.qty>1?' x'+t.qty:''))});
const rec={source:path.basename(file),name:A.name,general,areas,groups,unmatched,noEncounterRecord:Object.values(areas).filter(a=>!a.encounters.length&&!Object.values(groups).some(g=>g.areas.includes(a.id))).map(a=>a.id)};
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'adventure.json'),JSON.stringify(rec,null,1));
const md=[`# ${A.name}`,`From ${rec.source}. Authoring record only: none of this text is shown to players.`,'',...general.flatMap(g=>[`## ${g.title}`,g.text,'']),'## Areas',
 ...Object.values(areas).flatMap(a=>[`### ${a.id}. ${a.title}${a.overlay?' / '+a.overlay:''}`,a.text,a.encounters.length?`Encounters (Beholden): ${a.encounters.join('; ')}`:'No encounter record.',...(a.treasure.length?[`Treasure (Beholden): ${a.treasure.join('; ')}`]:[]),'']),
 ...Object.entries(groups).flatMap(([id,g])=>[`### Area ${id} (${g.areas.join(', ')})`,`Encounters (Beholden): ${g.encounters.join('; ')}`,...(g.treasure.length?[`Treasure (Beholden): ${g.treasure.join('; ')}`]:[]),'']),
 ...(unmatched.length?['## Encounters or treasure naming no area',...unmatched.map(u=>'- '+u)]:[])].join('\n');
fs.writeFileSync(path.join(out,'adventure.md'),md);
console.log(`${A.name}: ${Object.keys(areas).length} areas, ${general.length} general notes, ${A.encounters.length} encounters (${Object.keys(groups).length} for a group of areas, ${unmatched.length} naming no area). Areas without an encounter record: ${rec.noEncounterRecord.join(', ')||'none'}.\nWritten to ${out}`);
