import xlsx from 'xlsx';
import fs from 'fs';
import path from 'path';

const excelPath =
  'c:\\Users\\João Pedro\\Downloads\\checklist-inteligente (2)\\Catalogo_Checklist_Inteligente_v2_defaults (1).xlsx';
const wb = xlsx.readFile(excelPath);
let sheetName = wb.SheetNames.find((n) => n.toLowerCase().includes('perigo')) || wb.SheetNames[0];
const ws = wb.Sheets[sheetName];
const rows = xlsx.utils.sheet_to_json(ws, { header: 1, blankrows: false });
const headers = Array.isArray(rows[0]) ? rows[0].map((h) => String(h || '').toLowerCase()) : [];
const idxPerigoId = headers.findIndex((h) => h.includes('perigo_id'));
const idxPerigoNome =
  headers.findIndex((h) => h.includes('perigo_nome')) >= 0
    ? headers.findIndex((h) => h.includes('perigo_nome'))
    : headers.findIndex((h) => h.includes('perigo') && h.includes('nome'));
const map = {};
for (let i = 1; i < rows.length; i++) {
  const r = rows[i];
  if (!r) continue;
  const code =
    r[idxPerigoId >= 0 ? idxPerigoId : 0] != null
      ? String(r[idxPerigoId >= 0 ? idxPerigoId : 0]).trim()
      : '';
  const name =
    r[idxPerigoNome >= 0 ? idxPerigoNome : 1] != null
      ? String(r[idxPerigoNome >= 0 ? idxPerigoNome : 1]).trim()
      : '';
  if (!code || !name) continue;
  if (!map[code]) map[code] = name;
}
const outPath = path.resolve(process.cwd(), 'perigos.json');
fs.writeFileSync(outPath, JSON.stringify(map, null, 2), 'utf-8');
console.log(`Perigos salvos em ${outPath} (planilha: ${sheetName})`);
