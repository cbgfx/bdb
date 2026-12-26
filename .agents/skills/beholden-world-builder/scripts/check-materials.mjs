// Validates the canonical physical material registry and asset assignments against library/manifest.json.
//   node scripts/check-materials.mjs [skill-dir]
// Reads only. Exit status 1 on any problem.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.resolve(process.argv[2] || path.join(HERE, '..'));
const LIB = path.join(SKILL, 'library');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const registry = read(path.join(LIB, 'materials.json'));
const assignments = read(path.join(LIB, 'asset-materials.json')).assets;
const manifest = read(path.join(LIB, 'manifest.json'));

const problems = [];
const families = new Set(), required = ['wood', 'stone', 'metal', 'glass', 'cloth', 'paper', 'leather', 'vegetation', 'water', 'ice', 'earth', 'crystal', 'magical'];
const GRAPHICAL = ['height', 'shine', 'glow', 'colour', 'relief', 'roughness', 'albedo'];
for (const [id, m] of Object.entries(registry.materials)) {
 families.add(m.family);
 for (const k of ['flammability', 'durability']) if (!Number.isInteger(m[k]) || m[k] < 0 || m[k] >= registry.scales[k].length) problems.push(`${id}.${k} out of range`);
 if (!m.conductivity || !Number.isInteger(m.conductivity.electric) || !Number.isInteger(m.conductivity.heat)) problems.push(`${id}.conductivity incomplete`);
 if (!Object.hasOwn(registry.breakability, m.breakability)) problems.push(`${id}.breakability unknown: ${m.breakability}`);
 if (!Array.isArray(m.damage?.immune)) problems.push(`${id}.damage.immune missing`);
 for (const g of GRAPHICAL) if (Object.hasOwn(m, g)) problems.push(`${id} carries a graphical property (${g}); keep physical and graphical materials apart`);
}
for (const f of required) if (!families.has(f)) problems.push(`no material in required family ${f}`);

const ids = new Set(manifest.assets.map(a => a.id));
const comps = v => typeof v === 'string' ? [[v, 1]] : v;
for (const id of ids) if (!Object.hasOwn(assignments, id)) problems.push(`asset ${id} has no material assignment`);
for (const [id, v] of Object.entries(assignments)) {
 if (!ids.has(id)) problems.push(`assignment for unknown asset ${id}`);
 const list = comps(v);
 if (!Array.isArray(list) || !list.length) { problems.push(`${id}: empty assignment`); continue; }
 let sum = 0;
 for (const [mat, share] of list) {
  if (!Object.hasOwn(registry.materials, mat)) problems.push(`${id}: unknown material ${mat}`);
  if (!(share > 0 && share <= 1)) problems.push(`${id}: share ${share} out of range`);
  sum += share;
 }
 if (Math.abs(sum - 1) > 0.011) problems.push(`${id}: shares sum to ${sum.toFixed(3)}`);
}

const famCount = {};
for (const v of Object.values(assignments)) for (const [mat] of comps(v)) { const f = registry.materials[mat]?.family; famCount[f] = (famCount[f] || 0) + 1; }
const composite = Object.values(assignments).filter(v => typeof v !== 'string').length;
console.log(`Materials: ${Object.keys(registry.materials).length} in ${families.size} families (${[...families].join(', ')})`);
console.log(`Assets: ${ids.size} in manifest, ${Object.keys(assignments).length} assigned, ${composite} composite`);
console.log(`Components by family: ${JSON.stringify(famCount)}`);
if (problems.length) { console.log(`\n${problems.length} PROBLEM(S)\n` + problems.join('\n')); process.exit(1); }
console.log('\nPASS material registry and assignments');
