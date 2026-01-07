import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

function read(p) {
  return fs.readFileSync(path.resolve(process.cwd(), p));
}

function hash(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function countHazards(hazardsObj) {
  const names = new Set();
  for (const list of Object.values(hazardsObj)) {
    if (!Array.isArray(list)) continue;
    for (const h of list) {
      const name = h && typeof h.name === 'string' ? h.name.trim() : '';
      if (name) names.add(name);
    }
  }
  return names.size;
}

function countControls(controlsObj) {
  return Object.keys(controlsObj).length;
}

function main() {
  const hazardsBuf = read('hazards.json');
  const controlsBuf = read('controls.json');
  const hazards = JSON.parse(hazardsBuf.toString('utf-8'));
  const controls = JSON.parse(controlsBuf.toString('utf-8'));
  const out = {
    version: new Date().toISOString(),
    hazardsHash: hash(hazardsBuf),
    controlsHash: hash(controlsBuf),
    hazardsCount: countHazards(hazards),
    controlsCount: countControls(controls),
  };
  fs.writeFileSync(
    path.resolve(process.cwd(), '.catalogs.version.json'),
    JSON.stringify(out, null, 2),
    'utf-8',
  );
  console.log(JSON.stringify(out, null, 2));
}

main();
