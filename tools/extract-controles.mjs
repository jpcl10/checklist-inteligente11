import xlsx from 'xlsx';
import fs from 'fs';
import path from 'path';

const excelPath =
  'c:\\Users\\João Pedro\\Downloads\\checklist-inteligente (2)\\Catalogo_Checklist_Inteligente_v2_defaults (1).xlsx';
const wb = xlsx.readFile(excelPath);
const sheetName =
  wb.SheetNames.find((n) => n.toLowerCase() === 'tabela_2_controles') ||
  wb.SheetNames.find((n) => n.toLowerCase().includes('controle')) ||
  wb.SheetNames[0];
const ws = wb.Sheets[sheetName];
const rows = xlsx.utils.sheet_to_json(ws, { header: 1, blankrows: false });
const headers = Array.isArray(rows[0]) ? rows[0].map((h) => String(h || '').toLowerCase()) : [];
console.log('Headers:', headers);
const idxPerigo = headers.findIndex((h) => h.includes('perigo'));
const idxControleId = headers.findIndex((h) => h.includes('controle_id'));
const idxControleNome =
  headers.findIndex((h) => h.includes('controle_nome')) >= 0
    ? headers.findIndex((h) => h.includes('controle_nome'))
    : headers.findIndex(
        (h) =>
          (h.includes('controle') && h.includes('nome')) ||
          h.includes('descricao') ||
          h.includes('template') ||
          h.includes('sugest'),
      );
let perigoMap = {};
try {
  const perigosJson = fs.readFileSync(path.resolve(process.cwd(), 'perigos.json'), 'utf-8');
  perigoMap = JSON.parse(perigosJson);
} catch {}
const map = {};
for (let i = 1; i < rows.length; i++) {
  const r = rows[i];
  if (!r) continue;
  const perigoId =
    r[idxPerigo >= 0 ? idxPerigo : 0] != null
      ? String(r[idxPerigo >= 0 ? idxPerigo : 0]).trim()
      : '';
  const controleVal =
    idxControleNome >= 0 ? r[idxControleNome] : idxControleId >= 0 ? r[idxControleId] : r[1];
  const controle = controleVal != null ? String(controleVal).trim() : '';
  const hazardName = perigoMap[perigoId] || perigoId;
  if (!hazardName || !controle) continue;
  if (!map[hazardName]) map[hazardName] = [];
  if (!map[hazardName].includes(controle)) {
    map[hazardName].push(controle);
  }
}
const outPath = path.resolve(process.cwd(), 'controls.json');
fs.writeFileSync(outPath, JSON.stringify(map, null, 2), 'utf-8');
console.log(`Controles por perigo salvos em ${outPath} a partir da planilha: ${sheetName}`);
