export interface Worker {
  id: string;
  name: string;
  role: string;
  sectorId: string;
  selected: boolean;
  signature?: string;
}

export interface FunctionData {
  id: string;
  name: string;
  sectorId: string;
  activities: string[];
  hours: string;
  epis: string[];
  machines: string;
  chemicals: string;
  machinePhotos: string[];
  chemicalPhotos: string[];
}

export interface HazardSource {
  name: string;
  source: string;
}

export interface SelectedHazard {
  id: string;
  name: string;
  source: string;
  functionIds: string[];
  controls: string;
  time: string;
  frequency: string;
}

export interface SectorData {
  id: string;
  name: string;
  process: string;
  physicalEnv: string;
  engineeringMeasures: string;
  structure: string[];
  functions: FunctionData[];
  branch: string | null;
  hazards: SelectedHazard[];
  photos: string[];
}

export interface CompanyData {
  name: string;
  code: string;
  description: string;
}

export interface AppState {
  step:
    | 'UPLOAD'
    | 'COMPANY_DESC'
    | 'SECTOR_INTRO'
    | 'SECTOR_CHAR'
    | 'FUNCTION_CHAR'
    | 'HAZARD_IDENT'
    | 'HAZARD_CONTROLS'
    | 'WORKERS'
    | 'REVIEW'
    | 'REPORT';
  company: CompanyData;
  sectors: SectorData[];
  workers: Worker[];
  currentSectorIdx: number;
  currentFunctionIdx: number;
  currentHazardIdx: number;
  technicianName: string;
  technicianSignature?: string;
}

export enum BranchType {
  CONSTRUCTION = 'Construção, obras e afins',
  OFFICE = 'Administrativo / Escritórios',
  KITCHEN = 'Cozinhas, restaurantes, bares e lanchonetes',
  WORKSHOP = 'Oficinas mecânicas, serralherias, tornearias e afins',
  RURAL = 'Atividade rural / Agro / Carvoaria / Roçagem',
  HEALTH = 'Clínicas de saúde / Ambulatórios',
  CLEANING = 'Lavanderias / Lavadeiras e afins',
  RETAIL = 'Comércio varejista / Vendas / Lojas',
  TRANSPORT = 'Transportes e afins',
  LOGISTICS = 'Estocagem e logística',
  OTHER = 'Outros',
}
