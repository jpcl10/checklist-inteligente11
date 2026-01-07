import xlsx from 'xlsx';
import fs from 'fs';
import path from 'path';

const excelPath =
  'c:\\Users\\João Pedro\\Downloads\\checklist-inteligente (2)\\Catalogo_Checklist_Inteligente_v2_defaults (1).xlsx';
const wb = xlsx.readFile(excelPath);
const targetSheet =
  wb.SheetNames.find((n) => n.toLowerCase() === 'ramos') ||
  wb.SheetNames.find((n) => n.toLowerCase().includes('ramos')) ||
  wb.SheetNames[0];
const ws = wb.Sheets[targetSheet];
const rows = xlsx.utils.sheet_to_json(ws, { header: 1, blankrows: false });
const values = Array.isArray(rows) ? rows : [];
const options = [];
for (let i = 1; i < values.length; i++) {
  const r = values[i];
  if (!r) continue;
  const code = r[0] != null ? String(r[0]).trim() : '';
  const name = r[1] != null ? String(r[1]).trim() : code;
  if (!name) continue;
  if (!options.some((x) => x.name === name)) {
    options.push({ code, name });
  }
}
const outPath = path.resolve(process.cwd(), 'ramos.json');
fs.writeFileSync(outPath, JSON.stringify(options, null, 2), 'utf-8');
console.log(`Ramos: ${options.length} opções salvas em ${outPath} (planilha: ${targetSheet})`);
