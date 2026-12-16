// Packs a dungeon folder into one offline HTML file.
//   node build.mjs <dungeon-folder> [output.html]
// Folder: dungeon.js (required), dungeon.css, library.js (extra drawing code), assets/ (images),
//   data/ (JSON made by tools such as trace-map.mjs: data/geometry.json becomes DATA.geometry)
// The engine and library are COPIED INTO the output, so later changes here never affect finished dungeons.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import{fileURLToPath,pathToFileURL}from'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const rd=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n').replace(/^﻿/,'');
const MIME={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
// Only the files in data/ are included; nothing in the folder is shown to players unless dungeon.js draws it.
const dataJs=dir=>{const d=path.join(dir,'data');if(!fs.existsSync(d))return'';const o={};for(const f of fs.readdirSync(d))if(f.endsWith('.json'))o[path.basename(f,'.json')]=JSON.parse(rd(path.join(d,f)));return`const DATA=${JSON.stringify(o)};`};
export function build(dir,out,{write=true}={}){
 dir=path.resolve(dir);const src=path.join(dir,'dungeon.js');if(!fs.existsSync(src))throw Error('No dungeon.js in '+dir);
 const code=rd(src),title=(code.match(/title\s*:\s*(['"`])(.*?)\1/)||[])[2]||path.basename(dir),opt=f=>fs.existsSync(path.join(dir,f))?rd(path.join(dir,f)):'';
 const assets={},ad=path.join(dir,'assets');
 if(fs.existsSync(ad)){for(const f of fs.readdirSync(ad)){const e=path.extname(f).toLowerCase();if(MIME[e])assets[path.basename(f,path.extname(f))]=`data:${MIME[e]};base64,`+fs.readFileSync(path.join(ad,f)).toString('base64')}
  if(Object.keys(assets).length&&!fs.existsSync(path.join(ad,'CREDITS.md')))console.warn('WARNING: assets/ has no CREDITS.md. Record the source and licence of each image.')}
 const lib=fs.readdirSync(path.join(ROOT,'library')).filter(f=>f.endsWith('.js')).sort().map(f=>rd(path.join(ROOT,'library',f)));
 const e=f=>rd(path.join(ROOT,'engine',f)),version=rd(path.join(ROOT,'VERSION')).trim();
 const js=[`/* Built with Beholden Dungeon Builder ${version} */`,e('paint.js'),e('reuse.js'),e('art.js'),...lib,e('light.js'),e('fx.js'),e('sight.js'),e('sky.js'),e('tiles.js'),e('core.js'),`const ASSETS=${JSON.stringify(assets)};`,...[dataJs(dir)].filter(Boolean),opt('library.js'),code].join('\n').replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
 const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
 const html=e('shell.html').replace('{{TITLE}}',()=>esc(title)).replace('{{CSS}}',()=>opt('dungeon.css')).replace('{{JS}}',()=>js)
  .replace('{{DM_CSS}}',()=>e('dm.css').replace(/^\uFEFF/,''))
  .replace('{{DM_MARK}}',()=>'data:image/png;base64,'+fs.readFileSync(path.join(ROOT,'engine','dm-mark.png')).toString('base64'));
 const bad=html.match(/(?:src|href)\s*=\s*["']https?:|url\(\s*["']?https?:|\bfetch\(|\bimport\(/g);if(bad)throw Error('Output would need the internet: '+bad.join(', '));
 const id=(code.match(/\bDungeon\(\s*\{\s*id\s*:\s*['"`]([\w-]+)/)||code.match(/\bid\s*:\s*['"`]([\w-]+)/)||[])[1]||path.basename(dir);   // the dungeon's id, not a room's
 out=path.resolve(out||path.join(dir,id+'.html'));if(write)fs.writeFileSync(out,html);
 const hash=crypto.createHash('sha256').update(html).digest('hex');
 return{out,bytes:Buffer.byteLength(html),sha:hash.slice(0,12),hash,version};
}
export function testDigest(dir,buildHash){
 const hash=crypto.createHash('sha256').update(buildHash);
 for(const file of [path.join(ROOT,'scripts','test.mjs'),path.join(ROOT,'scripts','browser.mjs'),path.join(dir,'test.mjs')]){
  const bytes=fs.readFileSync(file);
  hash.update(String(bytes.length)+':').update(bytes);
 }
 return hash.digest('hex');
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){if(!process.argv[2]){console.error('Usage: node build.mjs <dungeon-folder> [output.html]');process.exit(2)}const r=build(process.argv[2],process.argv[3]);console.log(`${r.out}\n${(r.bytes/1024).toFixed(0)} KB, engine ${r.version}, ${r.sha}`)}
