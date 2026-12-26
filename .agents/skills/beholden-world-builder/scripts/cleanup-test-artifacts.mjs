import fs from 'node:fs';
import path from 'node:path';
import {evidenceRoot,expiredArtifacts} from './test-artifacts.mjs';

const args=process.argv.slice(2);
if(args.some(arg=>arg!=='--apply'))throw Error('Usage: node cleanup-test-artifacts.mjs [--apply]');
const apply=args.includes('--apply'),root=path.resolve(evidenceRoot);
const paths=expiredArtifacts(root);
for(const dir of paths){
 if(path.dirname(dir)!==root||!fs.lstatSync(dir).isDirectory())throw Error('Unexpected test artifact path '+dir);
 if(apply)fs.rmSync(dir,{recursive:true});
 console.log((apply?'Removed ':'Would remove ')+dir);
}
console.log(paths.length?paths.length+' expired completed run(s).':'No expired completed runs.');
if(!apply&&paths.length)console.log('Pass --apply to remove the listed runs.');

