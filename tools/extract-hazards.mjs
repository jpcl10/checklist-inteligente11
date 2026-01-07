import xlsx from 'xlsx';
import fs from 'fs';
import path from 'path';

const excelPath =
  'c:\\Users\\João Pedro\\Downloads\\checklist-inteligente (2)\\Catalogo_Checklist_Inteligente_v2_defaults (1).xlsx';
const wb = xlsx.readFile(excelPath);
const sheetName =
  wb.SheetNames.find((n) => n.toLowerCase() === 'tabela_4_ramo_perigo_fonte') ||
  wb.SheetNames.find(
    (n) => n.toLowerCase().includes('ramo') && n.toLowerCase().includes('perigo'),
  ) ||
  wb.SheetNames[0];
const ws = wb.Sheets[sheetName];
const rows = xlsx.utils.sheet_to_json(ws, { header: 1, blankrows: false });
const headers = Array.isArray(rows[0]) ? rows[0].map((h) => String(h || '').toLowerCase()) : [];
console.log('Headers:', headers);
const idxRamo = headers.findIndex((h) => h.includes('ramo'));
const idxPerigo = headers.findIndex((h) => h.includes('perigo'));
const idxFonte = headers.findIndex((h) => h.includes('fonte') || h.includes('durante'));
let ramoMap = {};
let perigoMap = {};
try {
  const ramosJson = fs.readFileSync(path.resolve(process.cwd(), 'ramos.json'), 'utf-8');
  const ramosArr = JSON.parse(ramosJson);
  ramoMap = Array.isArray(ramosArr)
    ? ramosArr.reduce((acc, it) => {
        if (it && it.code && it.name) acc[String(it.code).trim()] = String(it.name).trim();
        return acc;
      }, {})
    : {};
} catch {}
try {
  const perigosJson = fs.readFileSync(path.resolve(process.cwd(), 'perigos.json'), 'utf-8');
  perigoMap = JSON.parse(perigosJson);
} catch {}
const map = {};
for (let i = 1; i < rows.length; i++) {
  const r = rows[i];
  if (!r) continue;
  const ramoId =
    r[idxRamo >= 0 ? idxRamo : 0] != null ? String(r[idxRamo >= 0 ? idxRamo : 0]).trim() : '';
  const perigoId =
    r[idxPerigo >= 0 ? idxPerigo : 1] != null
      ? String(r[idxPerigo >= 0 ? idxPerigo : 1]).trim()
      : '';
  const source =
    r[idxFonte >= 0 ? idxFonte : 3] != null ? String(r[idxFonte >= 0 ? idxFonte : 3]).trim() : '';
  const ramoName = ramoMap[ramoId] || ramoId;
  const hazardName = perigoMap[perigoId] || perigoId;
  if (!ramoName || !hazardName) continue;
  if (!map[ramoName]) map[ramoName] = [];
  if (!map[ramoName].some((h) => h.name === hazardName && h.source === source)) {
    map[ramoName].push({ name: hazardName, source });
  }
}
const outPath = path.resolve(process.cwd(), 'hazards.json');
fs.writeFileSync(outPath, JSON.stringify(map, null, 2), 'utf-8');
console.log(`Hazards por ramo salvos em ${outPath} a partir da planilha: ${sheetName}`);
