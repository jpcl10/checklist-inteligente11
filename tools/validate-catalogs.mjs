import fs from 'fs';
import path from 'path';

function readJson(p) {
  const raw = fs.readFileSync(path.resolve(process.cwd(), p), 'utf-8');
  return JSON.parse(raw);
}

function validateHazards(hazards) {
  const errors = [];
  if (typeof hazards !== 'object' || Array.isArray(hazards)) {
    errors.push('hazards.json deve ser um objeto { ramo: Hazard[] }');
    return { errors, hazardNames: new Set() };
  }
  const hazardNames = new Set();
  for (const [branch, list] of Object.entries(hazards)) {
    if (!Array.isArray(list)) {
      errors.push(`Ramo ${branch} deve conter uma lista de hazards`);
      continue;
    }
    const seen = new Set();
    for (const h of list) {
      if (!h || typeof h !== 'object') {
        errors.push(`Entrada inválida em ${branch}: não é um objeto`);
        continue;
      }
      const name = typeof h.name === 'string' ? h.name.trim() : '';
      const source = typeof h.source === 'string' ? h.source.trim() : '';
      if (!name) errors.push(`Hazard sem nome em ${branch}`);
      if (!source) errors.push(`Hazard ${name} sem fonte em ${branch}`);
      const key = `${name}||${source}`;
      if (seen.has(key)) errors.push(`Duplicado em ${branch}: ${name} / ${source}`);
      seen.add(key);
      if (name) hazardNames.add(name);
    }
  }
  return { errors, hazardNames };
}

function validateControls(controls) {
  const errors = [];
  if (typeof controls !== 'object' || Array.isArray(controls)) {
    errors.push('controls.json deve ser um objeto { hazardName: string[] }');
    return { errors, controlHazards: new Set() };
  }
  const controlHazards = new Set();
  for (const [hazardName, list] of Object.entries(controls)) {
    if (!Array.isArray(list)) {
      errors.push(`Perigo ${hazardName} deve conter uma lista de controles`);
      continue;
    }
    const seen = new Set();
    for (const c of list) {
      const val = typeof c === 'string' ? c.trim() : '';
      if (!val) errors.push(`Controle vazio em ${hazardName}`);
      if (seen.has(val)) errors.push(`Controle duplicado em ${hazardName}: ${val}`);
      seen.add(val);
    }
    if (list.length === 0) errors.push(`Perigo sem controles: ${hazardName}`);
    controlHazards.add(hazardName);
  }
  return { errors, controlHazards };
}

function main() {
  const hazards = readJson('hazards.json');
  const controls = readJson('controls.json');
  const { errors: hazardErrors, hazardNames } = validateHazards(hazards);
  const { errors: controlErrors, controlHazards } = validateControls(controls);
  const missingControls = [...hazardNames].filter((n) => !controlHazards.has(n));
  const errors = [...hazardErrors, ...controlErrors];
  if (missingControls.length > 0) {
    errors.push(`Perigos sem controles: ${missingControls.join(' | ')}`);
  }
  const summary = {
    hazardBranches: Object.keys(hazards).length,
    uniqueHazards: hazardNames.size,
    hazardsWithControls: controlHazards.size,
    missingControls: missingControls.length,
    errorsCount: errors.length,
  };
  console.log(JSON.stringify(summary, null, 2));
  if (errors.length > 0) {
    for (const e of errors) console.error(e);
    process.exit(1);
  }
}

main();
