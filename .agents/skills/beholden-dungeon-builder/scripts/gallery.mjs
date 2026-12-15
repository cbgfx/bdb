// Refreshes library/gallery-props.png and gallery-mechanisms.png after the library grows.
import path from'node:path';import fs from'node:fs';import os from'node:os';import{fileURLToPath}from'node:url';import{build}from'./build.mjs';import{launch}from'./browser.mjs';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),lib=path.join(R,'library'),out=path.join(os.tmpdir(),'bdb-build-gallery.html'),d=await launch(build(path.join(R,'examples/gallery'),out).out,{shots:lib});
try{await d.ev(`$('title').remove(),started=true`);await d.sleep(1500);await d.shot('gallery-props');await d.ev(`goTo('mech')`);await d.sleep(5000);await d.shot('gallery-mechanisms')}finally{await d.close();fs.rmSync(out,{force:true})}
if(d.errors.length){console.error(d.errors.join('\n'));process.exit(1)}console.log('Updated library/gallery-props.png and library/gallery-mechanisms.png');process.exit(0);
