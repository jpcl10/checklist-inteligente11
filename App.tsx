import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  CheckCircle,
  ChevronRight,
  AlertTriangle,
  Briefcase,
  Download,
  Loader2,
  Share2,
  RefreshCw,
  X,
  Clock,
  Repeat,
  Sun,
  Wind,
  Building,
  Home,
  Check,
  FileText,
  Users,
  Trash2,
} from 'lucide-react';
import { AppState, CompanyData, SectorData, Worker, FunctionData, SelectedHazard, BranchType } from '@/types';
import {
  STRUCTURE_OPTIONS,
  HAZARDS_BY_BRANCH,
  FREQUENCY_OPTIONS,
  EXPOSURE_TIME_OPTIONS,
  getControlsForHazard,
} from '@/constants';
 
import { useAppStore } from '@/store/appStore';
import { POLICIES } from '@/config/policies';
import { SMART_SECTORS } from '@/constants/smart';
import { ToastContainer } from '@/components/Toast';
import { useToastStore } from '@/store/toastStore';
import { useAuthStore } from '@/store/authStore';
import { useNavigate } from 'react-router-dom';
import { useTelemetry } from '@/telemetry/events';

// --- Utility Functions ---

 

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { useTranslation } from 'react-i18next';
import { PhotoUploader } from '@/components/PhotoUploader';
import { VoiceRecorder } from '@/components/VoiceRecorder';
import { compressDataUrl } from '@/utils/images';

 

 

import { SignaturePad } from '@/components/SignaturePad';

// --- Main App Component ---

const INITIAL_STATE: AppState = {
  step: 'UPLOAD',
  company: { name: '', code: '', description: '' },
  sectors: [],
  workers: [],
  currentSectorIdx: 0,
  currentFunctionIdx: 0,
  currentHazardIdx: 0,
  technicianName: '',
  technicianSignature: '',
};

export default function App({ initialStep }: { initialStep?: AppState['step'] }) {
  const state = useAppStore((s) => s.state);
  const setState = useAppStore((s) => s.setState);
  const setStep = useAppStore((s) => s.setStep);
  const validateWorkerSignatures = useAppStore((s) => s.validateWorkerSignatures);
  const updateWorkerSignature = useAppStore((s) => s.updateWorkerSignature);
  const updateTechnicianSignature = useAppStore((s) => s.updateTechnicianSignature);
  const addToast = useToastStore((s) => s.add);
  const token = useAuthStore((s) => s.token);
  const tenantId = useAuthStore((s) => s.tenantId);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const tr = (key: string, fallback: string) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [lastStepStart, setLastStepStart] = useState<number>(Date.now());
  const { trackEvent } = useTelemetry();

  useEffect(() => {
    if (initialStep && initialStep !== state.step) {
      setStep(initialStep);
    }
  }, [initialStep]);
  const stepPaths: Record<AppState['step'], string> = {
    UPLOAD: '/upload',
    COMPANY_DESC: '/company',
    SECTOR_INTRO: '/sector-intro',
    SECTOR_CHAR: '/sector-char',
    FUNCTION_CHAR: '/function-char',
    HAZARD_IDENT: '/hazard-ident',
    HAZARD_CONTROLS: '/hazard-controls',
    WORKERS: '/workers',
    REVIEW: '/review',
    REPORT: '/report',
  };
  useEffect(() => {
    navigate(stepPaths[state.step]);
  }, [state.step]);
  const [manualCompanyName, setManualCompanyName] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [manualSectors, setManualSectors] = useState<{ name: string; functions: string[] }[]>([]);
  const [manualFunctionInputs, setManualFunctionInputs] = useState<string[]>([]);
  const [branchOptions, setBranchOptions] = useState<{ code: string; name: string }[]>([]);
  const [hazardsByRamo, setHazardsByRamo] = useState<
    Record<string, { name: string; source: string }[]>
  >({});
  const [controlsByHazard, setControlsByHazard] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [state.step, state.currentSectorIdx, state.currentFunctionIdx, state.currentHazardIdx]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/ramos.json');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) setBranchOptions(data);
        }
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/catalogs/hazards', {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(tenantId ? { 'X-Tenant-Id': tenantId } : {}),
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data === 'object') setHazardsByRamo(data);
        }
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/catalogs/controls', {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(tenantId ? { 'X-Tenant-Id': tenantId } : {}),
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data === 'object') setControlsByHazard(data);
        }
      } catch {}
    })();
  }, []);
  // --- Handlers ---

  const resetApp = () => {
    setState(() => INITIAL_STATE);
    setIsAnalyzing(false);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem('appState_v1');
      }
    } catch {}
  };

  const processStructuredData = (data: any) => {
    // 1. Create Sectors with IDs
    const rawSectors = Array.isArray(data.sectors) ? data.sectors : [];
    const sectors: SectorData[] = rawSectors
      .filter((s: any) => s && typeof s === 'object')
      .map((s: any, idx: number) => ({
        id: `sec_${idx}_${Date.now()}`,
        name: s.name || 'Setor sem nome',
        process: '',
        physicalEnv: '',
        engineeringMeasures: '',
        structure: [],
        functions: Array.isArray(s.functions) 
          ? s.functions.map((fn: string, fIdx: number) => ({
              id: `func_${idx}_${fIdx}`,
              name: fn || 'Função sem nome',
              sectorId: `sec_${idx}_${Date.now()}`, // Temporary
              activities: [],
              hours: '',
              epis: [],
              machines: '',
              chemicals: '',
              machinePhotos: [], // Initialize empty arrays for photos
              chemicalPhotos: [],
            }))
          : [],
        branch: null,
        hazards: [],
        photos: [], // Initialize sector photos
      }));

    // Fix IDs inside functions
    sectors.forEach((s) => {
      s.functions.forEach((f) => {
        f.sectorId = s.id;
      });
    });

    // 2. Map Workers (if available from PDF, usually empty for voice but handling just in case)
    const rawWorkers = Array.isArray(data.workers) ? data.workers : [];
    const workers: Worker[] = rawWorkers
      .filter((w: any) => w && typeof w === 'object')
      .map((w: any, idx: number) => {
          const wName = w.name || '';
          const wSector = w.sector || '';
          const matchedSector = sectors.find(
            (s) =>
              s.name.toLowerCase().includes(wSector.toLowerCase()) ||
              wSector.toLowerCase().includes(s.name.toLowerCase()),
          );
          return {
            id: `worker_${idx}`,
            name: wName,
            role: w.role || '',
            sectorId: matchedSector ? matchedSector.id : sectors[0]?.id || '',
            selected: false,
          };
        });

    setState((prev) => ({
      ...prev,
      company: { ...prev.company, name: data.companyName || prev.company.name, code: data.code || '' },
      sectors,
      workers,
    }));
  };

  const handleVoiceData = (data: any) => {
    processStructuredData(data);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);

    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          const base64 = result.split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(tenantId ? { 'X-Tenant-Id': tenantId } : {}),
        },
        body: JSON.stringify({ mimeType: file.type, base64Data }),
      });
      if (!res.ok) throw new Error('Falha na extração via servidor');
      const data = await res.json();
      processStructuredData(data);
    } catch (error) {
      console.error('Error processing file:', error);
      addToast({ type: 'error', message: 'Erro ao processar o arquivo.' });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const startAssessment = () => {
    const now = Date.now();
    trackEvent('step_duration', { step: state.step, durationMs: now - lastStepStart });
    setLastStepStart(now);
    setState((prev) => ({ ...prev, step: 'COMPANY_DESC' }));
    trackEvent('step_enter', { step: 'COMPANY_DESC' });
  };

  const updateCompany = (field: keyof CompanyData, value: string) => {
    setState((prev) => ({ ...prev, company: { ...prev.company, [field]: value } }));
  };

  const updateCurrentSector = (field: keyof SectorData, value: any) => {
    setState((prev) => {
      const newSectors = [...prev.sectors];
      newSectors[prev.currentSectorIdx] = { ...newSectors[prev.currentSectorIdx], [field]: value };
      return { ...prev, sectors: newSectors };
    });
  };

  const updateCurrentFunction = (field: keyof FunctionData, value: any) => {
    setState((prev) => {
      const newSectors = [...prev.sectors];
      const sector = newSectors[prev.currentSectorIdx];
      sector.functions[prev.currentFunctionIdx] = {
        ...sector.functions[prev.currentFunctionIdx],
        [field]: value,
      };
      return { ...prev, sectors: newSectors };
    });
  };

  const nextStep = () => {
    const { step, currentSectorIdx, currentFunctionIdx, sectors, currentHazardIdx } = state;
    const currentSector = sectors[currentSectorIdx];
    const now = Date.now();
    trackEvent('step_duration', { step, durationMs: now - lastStepStart });
    setLastStepStart(now);

    if (step === 'COMPANY_DESC') {
      setState((prev) => ({ ...prev, step: 'SECTOR_INTRO' }));
      trackEvent('step_enter', { step: 'SECTOR_INTRO' });
      return;
    }

    if (step === 'SECTOR_INTRO') {
      setState((prev) => ({ ...prev, step: 'SECTOR_CHAR' }));
      trackEvent('step_enter', { step: 'SECTOR_CHAR' });
      return;
    }

    if (step === 'SECTOR_CHAR') {
      setState((prev) => ({ ...prev, step: 'FUNCTION_CHAR', currentFunctionIdx: 0 }));
      trackEvent('step_enter', { step: 'FUNCTION_CHAR' });
      return;
    }

    if (step === 'FUNCTION_CHAR') {
      if (currentFunctionIdx < currentSector.functions.length - 1) {
        setState((prev) => ({ ...prev, currentFunctionIdx: prev.currentFunctionIdx + 1 }));
      } else {
        setState((prev) => ({ ...prev, step: 'HAZARD_IDENT' }));
        trackEvent('step_enter', { step: 'HAZARD_IDENT' });
      }
      return;
    }

    if (step === 'HAZARD_IDENT') {
      if (currentSector.hazards.length === 0) {
        addToast({ type: 'warning', message: 'Selecione pelo menos um perigo.' });
        return;
      }
      setState((prev) => ({ ...prev, step: 'HAZARD_CONTROLS', currentHazardIdx: 0 }));
      trackEvent('step_enter', { step: 'HAZARD_CONTROLS' });
      return;
    }

    if (step === 'HAZARD_CONTROLS') {
      if (currentHazardIdx < currentSector.hazards.length - 1) {
        setState((prev) => ({ ...prev, currentHazardIdx: prev.currentHazardIdx + 1 }));
      } else {
        if (currentSectorIdx < sectors.length - 1) {
          setState((prev) => ({
            ...prev,
            step: 'SECTOR_INTRO',
            currentSectorIdx: prev.currentSectorIdx + 1,
            currentFunctionIdx: 0,
            currentHazardIdx: 0,
          }));
          trackEvent('step_enter', { step: 'SECTOR_INTRO' });
        } else {
          setState((prev) => ({ ...prev, step: 'WORKERS' }));
          trackEvent('step_enter', { step: 'WORKERS' });
        }
      }
      return;
    }

    if (step === 'WORKERS') {
      const res = validateWorkerSignatures();
      if (res.ok) {
        setState((prev) => ({ ...prev, step: 'REVIEW' }));
        trackEvent('step_enter', { step: 'REVIEW' });
      } else {
        if (res.message) addToast({ type: 'error', message: res.message });
        trackEvent('error', { meta: { reason: 'workers_signatures_invalid' } });
      }
      return;
    }
  };
  const prevStep = () => {
    const { step, currentFunctionIdx, currentHazardIdx } = state;
    const now = Date.now();
    trackEvent('step_duration', { step, durationMs: now - lastStepStart });
    setLastStepStart(now);
    if (step === 'COMPANY_DESC') {
      setState((prev) => ({ ...prev, step: 'UPLOAD' }));
      trackEvent('step_enter', { step: 'UPLOAD' });
      return;
    }
    if (step === 'SECTOR_INTRO') {
      setState((prev) => ({ ...prev, step: 'COMPANY_DESC' }));
      trackEvent('step_enter', { step: 'COMPANY_DESC' });
      return;
    }
    if (step === 'SECTOR_CHAR') {
      setState((prev) => ({ ...prev, step: 'SECTOR_INTRO' }));
      trackEvent('step_enter', { step: 'SECTOR_INTRO' });
      return;
    }
    if (step === 'FUNCTION_CHAR') {
      if (currentFunctionIdx > 0) {
        setState((prev) => ({ ...prev, currentFunctionIdx: prev.currentFunctionIdx - 1 }));
      } else {
        setState((prev) => ({ ...prev, step: 'SECTOR_CHAR' }));
        trackEvent('step_enter', { step: 'SECTOR_CHAR' });
      }
      return;
    }
    if (step === 'HAZARD_IDENT') {
      setState((prev) => ({ ...prev, step: 'FUNCTION_CHAR' }));
      trackEvent('step_enter', { step: 'FUNCTION_CHAR' });
      return;
    }
    if (step === 'HAZARD_CONTROLS') {
      if (currentHazardIdx > 0) {
        setState((prev) => ({ ...prev, currentHazardIdx: prev.currentHazardIdx - 1 }));
      } else {
        setState((prev) => ({ ...prev, step: 'HAZARD_IDENT' }));
        trackEvent('step_enter', { step: 'HAZARD_IDENT' });
      }
      return;
    }
    if (step === 'WORKERS') {
      setState((prev) => ({ ...prev, step: 'HAZARD_IDENT' }));
      trackEvent('step_enter', { step: 'HAZARD_IDENT' });
      return;
    }
    if (step === 'REVIEW') {
      setState((prev) => ({ ...prev, step: 'WORKERS' }));
      trackEvent('step_enter', { step: 'WORKERS' });
      return;
    }
    if (step === 'REPORT') {
      setState((prev) => ({ ...prev, step: 'REVIEW' }));
      trackEvent('step_enter', { step: 'REVIEW' });
      return;
    }
  };

  // --- PDF Generation ---

  const generatePDF = async () => {
    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default as any;
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // --- Header ---
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, pageWidth, 20, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('RELATÓRIO DE LEVANTAMENTO DE PERIGOS', 14, 13);

    let yPos = 30;

    // --- Company Info ---
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('DADOS DA EMPRESA', 14, yPos);
    yPos += 8;

    autoTable(doc, {
      startY: yPos,
      head: [['Campo', 'Informação']],
      body: [
        ['Razão Social', state.company.name],
        ['Código', state.company.code],
        ['Descrição', state.company.description],
      ],
      theme: 'grid',
      headStyles: { fillColor: [30, 64, 175] },
      styles: { fontSize: 10 },
    });

    yPos = (doc as any).lastAutoTable.finalY + 15;

    // --- Sectors ---
    for (let index = 0; index < state.sectors.length; index++) {
      const sector = state.sectors[index];
      if (yPos > 250) {
        doc.addPage();
        yPos = 20;
      }

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(37, 99, 235);
      doc.text(`SETOR ${index + 1}: ${sector.name.toUpperCase()}`, 14, yPos);
      yPos += 8;

      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');

      const sectorDetails = [
        ['Processo', sector.process],
        ['Estrutura', sector.structure.join(', ')],
        ['Medidas Eng.', sector.engineeringMeasures],
      ];

      autoTable(doc, {
        startY: yPos,
        body: sectorDetails,
        theme: 'plain',
        styles: { fontSize: 9, cellPadding: 1 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 40 } },
      });
      yPos = (doc as any).lastAutoTable.finalY + 8;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Funções', 14, yPos);
      yPos += 5;

      const funcBody = sector.functions.map((f) => [
        f.name,
        f.activities.join('\n• '),
        f.hours,
        f.epis.join(', '),
        f.chemicals,
      ]);

      autoTable(doc, {
        startY: yPos,
        head: [['Função', 'Atividades', 'Jornada', 'EPIs', 'Químicos']],
        body: funcBody,
        theme: 'grid',
        headStyles: { fillColor: [59, 130, 246] },
        styles: { fontSize: 8 },
      });
      yPos = (doc as any).lastAutoTable.finalY + 10;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Matriz de Riscos', 14, yPos);
      yPos += 5;

      const hazardBody = sector.hazards.map((h) => {
        const exposedNames = sector.functions
          .filter((f) => h.functionIds.includes(f.id))
          .map((f) => f.name)
          .join(', ');
        return [h.name, h.source, exposedNames, h.controls, `${h.time} / ${h.frequency}`];
      });

      autoTable(doc, {
        startY: yPos,
        head: [['Perigo', 'Fonte', 'Expostos', 'Controles', 'Tempo/Freq']],
        body: hazardBody,
        theme: 'grid',
        headStyles: { fillColor: [180, 50, 50] },
        styles: { fontSize: 8 },
      });
      yPos = (doc as any).lastAutoTable.finalY + 15;

      // --- Evidence Photos for Sector ---
      const hasSectorPhotos = sector.photos && sector.photos.length > 0;
      const hasFunctionPhotos = sector.functions.some(
        (f) =>
          (f.machinePhotos && f.machinePhotos.length > 0) ||
          (f.chemicalPhotos && f.chemicalPhotos.length > 0),
      );

      if (hasSectorPhotos || hasFunctionPhotos) {
        if (yPos > 220) {
          doc.addPage();
          yPos = 20;
        }

        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 64, 175); // Dark blue
        doc.text('EVIDÊNCIAS FOTOGRÁFICAS', 14, yPos);
        yPos += 10;

        // Sector Photos
        if (hasSectorPhotos) {
          doc.setFontSize(10);
          doc.setTextColor(0, 0, 0);
          doc.setFont('helvetica', 'bold');
          doc.text(`Fotos do Setor: ${sector.name}`, 14, yPos);
          yPos += 7;

          for (const photo of sector.photos) {
            if (yPos > 220) {
              doc.addPage();
              yPos = 20;
            }
            const compressed = await compressDataUrl(photo, 800, 0.8, 'image/jpeg');
            doc.addImage(compressed, 'JPEG', 14, yPos, 80, 60);
            yPos += 65;
          }
          yPos += 5;
        }

        // Function Photos
        for (const func of sector.functions) {
          if (func.machinePhotos?.length > 0 || func.chemicalPhotos?.length > 0) {
            if (yPos > 240) {
              doc.addPage();
              yPos = 20;
            }

            doc.setFontSize(10);
            doc.setTextColor(0, 0, 0);
            doc.setFont('helvetica', 'bold');
            doc.text(`Função: ${func.name}`, 14, yPos);
            yPos += 7;

            // Machine Photos
            if (func.machinePhotos?.length > 0) {
              if (yPos > 240) {
                doc.addPage();
                yPos = 20;
              }
              doc.setFontSize(9);
              doc.setFont('helvetica', 'italic');
              doc.text('Máquinas e Equipamentos:', 14, yPos);
              yPos += 5;

              for (const photo of func.machinePhotos) {
                if (yPos > 220) {
                  doc.addPage();
                  yPos = 20;
                }
                const compressed = await compressDataUrl(photo, 800, 0.8, 'image/jpeg');
                doc.addImage(compressed, 'JPEG', 14, yPos, 80, 60);
                yPos += 65;
              }
            }

            // Chemical Photos
            if (func.chemicalPhotos?.length > 0) {
              if (yPos > 240) {
                doc.addPage();
                yPos = 20;
              }
              doc.setFontSize(9);
              doc.setFont('helvetica', 'italic');
              doc.text('Produtos Químicos:', 14, yPos);
              yPos += 5;

              for (const photo of func.chemicalPhotos) {
                if (yPos > 220) {
                  doc.addPage();
                  yPos = 20;
                }
                const compressed = await compressDataUrl(photo, 800, 0.8, 'image/jpeg');
                doc.addImage(compressed, 'JPEG', 14, yPos, 80, 60);
                yPos += 65;
              }
            }
            yPos += 5;
          }
        }
      }
    }

    if (yPos > 240) {
      doc.addPage();
      yPos = 20;
    }

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('TRABALHADORES PARTICIPANTES', 14, yPos);
    yPos += 10;

    const selectedWorkers = state.workers.filter((w) => w.selected);

    if (selectedWorkers.length > 0) {
      for (const w of selectedWorkers) {
        if (yPos > 250) {
          doc.addPage();
          yPos = 20;
        }
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text(`${w.name}`, 14, yPos);
        doc.setFont('helvetica', 'normal');
        doc.text(
          `Função: ${w.role} - Setor: ${state.sectors.find((s) => s.id === w.sectorId)?.name}`,
          14,
          yPos + 4,
        );

        if (w.signature) {
          const sig = await compressDataUrl(w.signature, 400, 0.8, 'image/png');
          doc.addImage(sig, 'PNG', 14, yPos + 6, 40, 15);
          yPos += 25;
        } else {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(8);
          doc.text('(Não assinado)', 14, yPos + 10);
          yPos += 15;
        }
        doc.setDrawColor(220, 220, 220);
        doc.line(14, yPos, 190, yPos);
        yPos += 8;
      }
    } else {
      doc.setFontSize(10);
      doc.setFont('helvetica', 'italic');
      doc.text('Nenhum trabalhador selecionado.', 14, yPos);
      yPos += 20;
    }

    if (yPos > 250) {
      doc.addPage();
      yPos = 20;
    }
    doc.setDrawColor(0);
    if (state.technicianSignature) {
      const tsig = await compressDataUrl(state.technicianSignature, 400, 0.8, 'image/png');
      doc.addImage(tsig, 'PNG', 14, yPos, 40, 15);
      yPos += 20;
    }
    doc.line(14, yPos + 10, 100, yPos + 10);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Responsável Técnico: ${state.technicianName}`, 14, yPos + 17);
    doc.text(`Data: ${new Date().toLocaleDateString('pt-BR')}`, 14, yPos + 22);

    doc.save(`Checklist_${state.company.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf`);
  };

  const generatePDFServer = async () => {
    try {
      const res = await fetch('/api/pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(tenantId ? { 'X-Tenant-Id': tenantId } : {}),
        },
        body: JSON.stringify({
          company: state.company,
          sectors: state.sectors,
          workers: state.workers.filter((w) => w.selected),
          technicianName: state.technicianName,
          technicianSignature: state.technicianSignature,
        }),
      });
      if (!res.ok) throw new Error('Falha na geração de PDF no servidor');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Checklist_${state.company.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_server.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      addToast({ type: 'error', message: 'Erro ao gerar PDF no servidor.' });
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Relatório Checklist',
          text: `Levantamento de riscos da empresa ${state.company.name}`,
          url: window.location.href,
        });
      } catch (err) {
        console.log('Error sharing', err);
      }
    } else {
      addToast({
        type: 'info',
        message: 'Compartilhamento não suportado neste dispositivo. Use a opção Baixar PDF.',
      });
    }
  };

  // --- Render Steps ---

  const renderUpload = () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
      <div className="w-20 h-20 bg-brand-100 text-brand-600 rounded-full flex items-center justify-center mb-6">
        <Upload size={40} />
      </div>
      <h2 className="text-2xl font-bold mb-2">Checklist Inteligente</h2>
      <p className="text-gray-500 mb-8 max-w-xs mx-auto">
        Faça upload da lista ou dite os dados (Empresa, Setores, Funções) para preencher
        automaticamente.
      </p>

      {isAnalyzing && (
        <Card>
          <div className="flex flex-col items-center py-8 px-10">
            <Loader2 className="animate-spin text-brand-500 mb-4" size={32} />
            <p className="font-semibold text-gray-800">Processando...</p>
            <p className="text-sm text-gray-500 mt-2">Extraindo informações.</p>
          </div>
        </Card>
      )}

      {!isAnalyzing && state.company.name && (
        <Card>
          <div className="text-left space-y-2">
            <p className="font-bold text-lg text-brand-600">{state.company.name}</p>
            <p className="text-sm text-gray-500">Código: {state.company.code}</p>
            <div className="my-4 border-t pt-4">
              <p className="font-semibold mb-2">Setores Identificados:</p>
              <ul className="list-disc pl-5 text-sm space-y-1">
                {state.sectors.map((s) => (
                  <li key={s.id}>
                    {s.name} ({s.functions.length} funções)
                  </li>
                ))}
              </ul>
            </div>
            <Button onClick={startAssessment} className="w-full">
              Iniciar Levantamento <ChevronRight size={20} />
            </Button>
            <Button onClick={resetApp} variant="outline" className="w-full mt-2 text-sm py-2">
              Voltar / Corrigir
            </Button>
          </div>
        </Card>
      )}

      {!isAnalyzing && !state.company.name && (
        <div className="flex flex-col gap-4 w-full max-w-xs">
          <div className="relative">
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileUpload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Button variant="outline" className="w-full">
              <FileText size={20} /> Selecionar PDF
            </Button>
          </div>

          <div className="relative flex items-center justify-center">
            <span className="bg-gray-50 px-2 text-sm text-gray-500">OU</span>
          </div>

          <div className="flex flex-col items-center">
            <VoiceRecorder
              onTranscription={handleVoiceData}
              mode="json"
              label="Ditar Dados (Voz)"
            />
            <p className="text-sm text-gray-400 mt-3 text-center px-4 leading-relaxed">
              Dite: Código ou nome da empresa, setores, funções de cada setor e nomes dos
              funcionários.
            </p>
          </div>

          <div className="relative flex items-center justify-center">
            <span className="bg-gray-50 px-2 text-sm text-gray-400">OU</span>
          </div>

          <Card title="Preencher Manualmente">
            <div className="space-y-3">
              <Input
                label="Nome da Empresa"
                value={manualCompanyName}
                onChange={setManualCompanyName}
                placeholder="Ex: Construtora Exemplo Ltda"
              />
              <Input
                label="Código"
                value={manualCode}
                onChange={setManualCode}
                placeholder="Ex: C-2024-001"
              />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">Setores</label>
                  <Button
                    type="button"
                    variant="outline"
                    className="px-3 py-2 text-sm rounded-lg"
                    onClick={() => {
                      setManualSectors((prev) => [...prev, { name: '', functions: [] }]);
                      setManualFunctionInputs((prev) => [...prev, '']);
                    }}
                  >
                    Adicionar Setor
                  </Button>
                </div>

                <div className="space-y-3">
                  {manualSectors.map((sec, i) => (
                    <div key={i} className="border rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          type="text"
                          value={sec.name}
                          onChange={(e) => {
                            const arr = [...manualSectors];
                            arr[i].name = e.target.value;
                            setManualSectors(arr);
                          }}
                          placeholder="Nome do Setor"
                          className="flex-1 p-2 border border-gray-300 rounded-lg"
                        />
                        <button
                          onClick={() => {
                            const arr = [...manualSectors];
                            arr.splice(i, 1);
                            setManualSectors(arr);
                            const f = [...manualFunctionInputs];
                            f.splice(i, 1);
                            setManualFunctionInputs(f);
                          }}
                          type="button"
                          className="px-2 py-2 bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={manualFunctionInputs[i] || ''}
                          onChange={(e) => {
                            const arr = [...manualFunctionInputs];
                            arr[i] = e.target.value;
                            setManualFunctionInputs(arr);
                          }}
                          placeholder="Adicionar função"
                          className="flex-1 p-2 border border-gray-300 rounded-lg"
                        />
                        <button
                          onClick={() => {
                            const fn = (manualFunctionInputs[i] || '').trim();
                            if (!fn) return;
                            const s = [...manualSectors];
                            s[i].functions = [...s[i].functions, fn];
                            setManualSectors(s);
                            const arr = [...manualFunctionInputs];
                            arr[i] = '';
                            setManualFunctionInputs(arr);
                          }}
                          type="button"
                          className="px-4 py-2 rounded-lg border border-brand-300 text-brand-700 hover:bg-brand-50 text-sm"
                        >
                          Adicionar
                        </button>
                      </div>

                      {sec.functions.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {sec.functions.map((fn, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-2 px-3 py-1.5 border rounded text-sm"
                            >
                              <span>{fn}</span>
                              <button
                                onClick={() => {
                                  const s = [...manualSectors];
                                  s[i].functions = s[i].functions.filter((_, j) => j !== idx);
                                  setManualSectors(s);
                                }}
                                type="button"
                                className="text-red-600"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-3">
                  <label className="text-sm font-bold text-gray-600 uppercase mb-2 block">
                    Sugestões Inteligentes
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {SMART_SECTORS.map((tpl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setManualSectors((prev) => [
                            ...prev,
                            { name: tpl.name, functions: tpl.functions },
                          ]);
                          setManualFunctionInputs((prev) => [...prev, '']);
                        }}
                        className="px-3 py-1.5 text-sm rounded-full border border-brand-300 text-brand-700 hover:bg-brand-50"
                      >
                        {tpl.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <Button
                onClick={() => {
                  if (!manualCompanyName.trim()) return;
                  if (manualSectors.length === 0) return;
                  if (!manualSectors.every((s) => s.name.trim() && s.functions.length > 0)) return;
                  processStructuredData({
                    companyName: manualCompanyName.trim(),
                    code: manualCode.trim(),
                    sectors: manualSectors.map((s) => ({
                      name: s.name.trim(),
                      functions: s.functions,
                    })),
                  });
                  startAssessment();
                }}
                className="w-full mt-2"
              >
                Usar dados manuais
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );

  const renderCompanyDesc = () => {
    return (
    <Card title={tr('company.title', 'Descrição do Estabelecimento')}>
      <p className="text-sm text-gray-500 mb-4">
        {tr(
          'company.descriptionPlaceholder',
          'Ex: Empresa de construção civil focada em obras residenciais...',
        )}
      </p>
      <Input
        label={tr('company.descriptionLabel', 'Descrição Geral')}
        multiline
        value={state.company.description}
        onChange={(v) => updateCompany('description', v)}
        placeholder={tr(
          'company.descriptionPlaceholder',
          'Ex: Empresa de construção civil focada em obras residenciais...',
        )}
        rightElement={
          <VoiceRecorder
            onTranscription={(text) => updateCompany('description', text)}
            promptContext="Descrição geral de uma empresa para laudo técnico"
          />
        }
      />
      <Button onClick={nextStep} className="w-full mt-4">
        {tr('company.next', 'Próximo')}
      </Button>
    </Card>
  );};

  const renderSectorIntro = () => (
    <div className="text-center py-10">
      <h2 className="text-2xl font-bold mb-4">
        Setor: {state.sectors[state.currentSectorIdx].name}
      </h2>
      <p className="text-gray-500 mb-8">Vamos iniciar o levantamento de riscos deste setor.</p>
      <Button onClick={nextStep}>Iniciar Setor</Button>
    </div>
  );

  const renderSectorChar = () => {
    const sector = state.sectors[state.currentSectorIdx];
    if (!sector) return <div className="p-4 text-white">Setor não encontrado. Volte ao início.</div>;
    const structure = Array.isArray(sector.structure) ? sector.structure : [];
    return (
      <Card title={`Caracterização: ${sector.name}`}>
        <div className="space-y-4">
          <Input
            label="Processo do Setor (Atividade Principal)"
            multiline
            value={sector.process}
            onChange={(v) => updateCurrentSector('process', v)}
            rightElement={
              <VoiceRecorder
                onTranscription={(text) => updateCurrentSector('process', text)}
                promptContext={`Descrição do processo produtivo do setor ${sector.name}`}
              />
            }
          />

          <PhotoUploader
            photos={sector.photos || []}
            onPhotosChange={(photos) => updateCurrentSector('photos', photos)}
            label="Fotos do Setor"
          />

          <Input
            label="Medidas de Engenharia Existentes"
            multiline
            value={sector.engineeringMeasures}
            onChange={(v) => updateCurrentSector('engineeringMeasures', v)}
            placeholder="Ex: Exaustão, enclausuramento..."
          />

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-white flex items-center gap-2">
                <Briefcase size={16} /> Estrutura
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="text-sm px-3 py-1.5 rounded-md border border-white/30 text-white bg-white/10 hover:bg-white/15"
                  onClick={() => updateCurrentSector('structure', STRUCTURE_OPTIONS)}
                >
                  Selecionar todos
                </button>
                <button
                  type="button"
                  className="text-sm px-3 py-1.5 rounded-md border border-white/30 text-white bg-white/10 hover:bg-white/15"
                  onClick={() => updateCurrentSector('structure', [])}
                >
                  Limpar
                </button>
              </div>
            </div>
            <p className="text-sm text-white/80 mb-3">
              Toque para selecionar. Toque novamente para remover.
            </p>
            {(() => {
              const opts = STRUCTURE_OPTIONS;
              const gEstrutura = opts.filter(
                (o) => o.includes('Alvenaria') || o.toLowerCase().includes('estrutura'),
              );
              const gCobertura = opts.filter((o) => o.toLowerCase().includes('cobertura'));
              const gIluminacao = opts.filter((o) => o.toLowerCase().includes('iluminação'));
              const gVentilacao = opts.filter((o) => o.toLowerCase().includes('ventilação'));
              const used = new Set([...gEstrutura, ...gCobertura, ...gIluminacao, ...gVentilacao]);
              const gOutros = opts.filter((o) => !used.has(o));
              const groups: { title: string; icon: any; items: string[] }[] = [
                { title: 'Estrutura', icon: Building, items: gEstrutura },
                { title: 'Cobertura', icon: Home, items: gCobertura },
                { title: 'Iluminação', icon: Sun, items: gIluminacao },
                { title: 'Ventilação', icon: Wind, items: gVentilacao },
                { title: 'Outros', icon: Briefcase, items: gOutros },
              ];
              return (
                <div className="space-y-4">
                  {groups
                    .filter((g) => g.items.length > 0)
                    .map((g, gi) => (
                      <div key={gi}>
                        <p className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                          <g.icon size={14} /> {g.title}
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {g.items.map((opt) => {
                            const checked = structure.includes(opt);
                            const toggle = () => {
                              const exists = structure.includes(opt);
                              const newStruct = exists
                                ? structure.filter((s) => s !== opt)
                                : [...structure, opt];
                              updateCurrentSector('structure', newStruct);
                            };
                            return (
                              <button
                                key={opt}
                                type="button"
                                className={`text-sm p-4 rounded-md border-2 text-left w-full transition-colors active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-brand-500 outline-none ${
                                  checked
                                    ? 'bg-brand-600 text-white border-brand-600 shadow-lg shadow-brand-500/30'
                                    : 'bg-white/10 text-white border-white/30 hover:bg-white/15'
                                }`}
                                aria-pressed={checked}
                                onClick={toggle}
                              >
                                <span className="flex items-center justify-between">
                                  <span>{opt}</span>
                                  {checked && <Check size={14} className="opacity-90" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                </div>
              );
            })()}
          </div>

          <Button onClick={nextStep} className="w-full mt-6">
            Próximo: Funções
          </Button>
        </div>
      </Card>
    );
  };

  const renderFunctionChar = () => {
    const sector = state.sectors[state.currentSectorIdx];
    if (!sector) return <div className="p-4 text-white">Setor não encontrado.</div>;
    const func = sector.functions[state.currentFunctionIdx];
    if (!func) return <div className="p-4 text-white">Função não encontrada.</div>;

    return (
      <Card title={`Função: ${func.name}`}>
        <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
          <span className="bg-gray-100 px-2 py-1 rounded">Setor: {sector.name}</span>
          <span className="bg-brand-100 px-2 py-1 rounded text-brand-800">
            {state.currentFunctionIdx + 1} de {sector.functions.length}
          </span>
        </div>
        <div className="space-y-4 mt-4">
          <Input
            label="Atividades (Uma por linha)"
            multiline
            value={func.activities.join('\n')}
            onChange={(v) => updateCurrentFunction('activities', v.split('\n'))}
            placeholder="- Realizar alvenaria..."
            rightElement={
              <VoiceRecorder
                onTranscription={(text) => {
                  updateCurrentFunction('activities', text.split('\n'));
                }}
                promptContext={`Lista de atividades detalhadas para a função de ${func.name}`}
              />
            }
          />
          <Input
            label="Jornada de Trabalho"
            value={func.hours}
            onChange={(v) => updateCurrentFunction('hours', v)}
            placeholder="Ex: 08:00 as 17:00"
          />
          <Input
            label="EPIs Utilizados"
            value={func.epis.join(', ')}
            onChange={(v) => updateCurrentFunction('epis', v.split(','))}
            placeholder="Capacete, Luvas..."
          />

          {/* Machines + Photos */}
          <div className="space-y-2">
            <Input
              label="Máquinas Operadas"
              value={func.machines}
              onChange={(v) => updateCurrentFunction('machines', v)}
              placeholder="Se não houver, 'Não opera'"
            />
            <PhotoUploader
              photos={func.machinePhotos || []}
              onPhotosChange={(photos) => updateCurrentFunction('machinePhotos', photos)}
              label="Foto Máquina"
            />
          </div>

          {/* Chemicals + Photos */}
          <div className="space-y-2">
            <Input
              label="Produtos Químicos"
              value={func.chemicals}
              onChange={(v) => updateCurrentFunction('chemicals', v)}
              placeholder="Se não houver, 'Não utiliza'"
            />
            <PhotoUploader
              photos={func.chemicalPhotos || []}
              onPhotosChange={(photos) => updateCurrentFunction('chemicalPhotos', photos)}
              label="Foto Químico"
            />
          </div>

          <Button onClick={nextStep} className="w-full mt-6">
            {state.currentFunctionIdx < sector.functions.length - 1
              ? 'Próxima Função'
              : 'Finalizar Funções'}
          </Button>
        </div>
      </Card>
    );
  };

  const renderHazardIdent = () => {
    const sector = state.sectors[state.currentSectorIdx];
    if (!sector) return <div className="p-4 text-white">Setor não encontrado.</div>;

    const mapToBranchType = (name: string): BranchType => {
      const n = (name || '').toLowerCase();
      if (n.includes('constru') || n.includes('gesse')) return BranchType.CONSTRUCTION;
      if (n.includes('admin')) return BranchType.OFFICE;
      if (n.includes('cozinha') || n.includes('restaur') || n.includes('padaria'))
        return BranchType.KITCHEN;
      if (
        n.includes('oficina') ||
        n.includes('serralher') ||
        n.includes('tornearia') ||
        n.includes('marcenaria') ||
        n.includes('marmoraria')
      )
        return BranchType.WORKSHOP;
      if (n.includes('fazenda') || n.includes('sítio') || n.includes('rural'))
        return BranchType.RURAL;
      if (
        n.includes('clínic') ||
        n.includes('hospital') ||
        n.includes('saúde') ||
        n.includes('odontolog') ||
        n.includes('farmácia') ||
        n.includes('laboratório')
      )
        return BranchType.HEALTH;
      if (n.includes('lavander')) return BranchType.CLEANING;
      if (n.includes('loja') || n.includes('supermerc')) return BranchType.RETAIL;
      if (n.includes('transport')) return BranchType.TRANSPORT;
      if (n.includes('logíst')) return BranchType.LOGISTICS;
      return BranchType.OTHER;
    };

    const excelHazards = sector.branch ? hazardsByRamo[sector.branch] || [] : [];
    const branchKey = sector.branch ? mapToBranchType(sector.branch) : null;
    const fallbackHazards = branchKey ? HAZARDS_BY_BRANCH[branchKey] || [] : [];
    const availableHazards = excelHazards.length > 0 ? excelHazards : fallbackHazards;

    return (
      <Card title={`Perigos: ${sector.name}`}>
        <div className="mb-4">
          <label className="block text-sm font-medium text-white mb-1">
            Selecione o Ramo de Atividade
          </label>
          <select
            className="w-full p-3 border border-gray-300 rounded-lg bg-white"
            value={sector.branch || ''}
            onChange={(e) => {
              const val = e.target.value;
              updateCurrentSector('branch', val);
              trackEvent('sector_select', { sector: sector.name, meta: { branch: val } });
            }}
          >
            <option value="">Selecione...</option>
            {(branchOptions.length > 0
              ? branchOptions.map((b) => b.name)
              : Object.values(BranchType)
            ).map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        {sector.branch && (
          <div className="space-y-3 mt-6">
            <h4 className="font-semibold text-white">Selecione os Perigos Existentes:</h4>
            {availableHazards.map((h, idx) => {
              const isSelected = sector.hazards.some((sh) => sh.name === h.name);
              return (
                <div
                  key={idx}
                  className={`border p-3 rounded-lg transition-colors ${isSelected ? 'border-brand-500 bg-brand-50' : 'border-gray-200 bg-white'}`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {
                        let newHazards = [...sector.hazards];
                        if (isSelected) {
                          newHazards = newHazards.filter((x) => x.name !== h.name);
                        } else {
                          newHazards.push({
                            id: Date.now().toString() + idx,
                            name: h.name,
                            source: h.source,
                            functionIds: [], // User needs to select this next
                            controls: '',
                            time: '',
                            frequency: '',
                          });
                        }
                        updateCurrentSector('hazards', newHazards);
                      }}
                      className="mt-1 w-5 h-5 text-brand-600 rounded focus:ring-brand-500"
                    />
                    <div>
                      <p className="font-bold text-sm text-gray-900">{h.name}</p>
                      <p className="text-sm text-gray-700">{h.source}</p>

                      {isSelected && (
                        <div className="mt-2 pl-2 border-l-2 border-brand-200">
                          <p className="text-sm font-semibold mb-1 flex items-center gap-1">
                            <Users size={14} /> Quem está exposto?
                          </p>
                          <p className="text-sm text-white/80">
                            Toque nos nomes para marcar/desmarcar.
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {sector.functions.map((fn) => {
                              const hazard = sector.hazards.find((x) => x.name === h.name);
                              const isExposed = hazard?.functionIds.includes(fn.id);
                              const toggle = () => {
                                const updatedHazards = sector.hazards.map((hz) => {
                                  if (hz.name !== h.name) return hz;
                                  const newFuncIds = isExposed
                                    ? hz.functionIds.filter((fid) => fid !== fn.id)
                                    : [...hz.functionIds, fn.id];
                                  return { ...hz, functionIds: newFuncIds };
                                });
                                updateCurrentSector('hazards', updatedHazards);
                              };
                              return (
                                <button
                                  key={fn.id}
                                  type="button"
                                  className={`text-sm px-4 py-2 rounded-md border transition-colors active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-brand-500 outline-none ${
                                    isExposed
                                      ? 'bg-brand-600 text-white border-brand-600 shadow-lg shadow-brand-500/30'
                                      : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50 hover:shadow-brand-500/20'
                                  }`}
                                  aria-pressed={isExposed}
                                  onClick={toggle}
                                >
                                  <span className="flex items-center justify-between gap-2">
                                    <span>{fn.name}</span>
                                    {isExposed && <Check size={12} className="opacity-90" />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {sector.branch && (
          <Button onClick={nextStep} className="w-full mt-6">
            Confirmar Perigos
          </Button>
        )}
      </Card>
    );
  };

  const renderHazardControls = () => {
    const sector = state.sectors[state.currentSectorIdx];
    if (!sector) return <div className="p-4 text-white">Setor não encontrado.</div>;
    const hazard = sector.hazards[state.currentHazardIdx];
    if (!hazard) return <div className="p-4 text-white">Perigo não encontrado.</div>;

    const total = sector.hazards.length;
    const excelSuggestions = controlsByHazard[hazard.name] || [];
    const suggestions =
      excelSuggestions.length > 0 ? excelSuggestions : getControlsForHazard(hazard.name);
    const branch = sector.branch || '';
    const variants = (hazardsByRamo[branch] || []).filter((x) => x.name === hazard.name);
    const sourceOptions = Array.from(new Set(variants.map((v) => v.source).filter((s) => s)));

    const updateHazard = (field: keyof SelectedHazard, val: string) => {
      const newHazards = [...sector.hazards];
      newHazards[state.currentHazardIdx] = { ...newHazards[state.currentHazardIdx], [field]: val };
      updateCurrentSector('hazards', newHazards);
    };

    const toggleControl = (ctrl: string) => {
      const currentControls = hazard.controls
        .split(',')
        .map((c) => c.trim())
        .filter((c) => c);
      let newControls;
      if (currentControls.includes(ctrl)) {
        newControls = currentControls.filter((c) => c !== ctrl);
      } else {
        newControls = [...currentControls, ctrl];
      }
      updateHazard('controls', newControls.join(', '));
    };

    const isStandardFrequency =
      FREQUENCY_OPTIONS.includes(hazard.frequency) && hazard.frequency !== 'Outro';

    return (
      <Card title={`Controles: ${hazard.name}`}>
        <div className="mb-4 text-sm text-gray-500">
          Perigo {state.currentHazardIdx + 1} de {total}
        </div>

        {/* Editable Source */}
        <div className="mb-6">
          {sourceOptions.length > 0 && (
            <div className="mb-3">
              <label className="block text-sm font-medium text-white mb-1">
                Fonte/Circunstância (planilha)
              </label>
              <select
                className="w-full p-3 border border-gray-300 rounded-lg bg-white"
                value={hazard.source || ''}
                onChange={(e) => updateHazard('source', e.target.value)}
              >
                <option value="">Selecione...</option>
                {sourceOptions.map((opt, i) => (
                  <option key={i} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          )}
          <Input
            label="Fonte/Circunstância"
            multiline
            value={hazard.source}
            onChange={(v) => updateHazard('source', v)}
          />
        </div>

        {/* Intelligent Controls Checklist */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-white mb-2">
            Sugestões de Controle (Checklist)
          </label>
          <div className="grid grid-cols-1 gap-2 mb-3">
            {suggestions.map((s, i) => {
              const isChecked = hazard.controls.includes(s);
              return (
                <button
                  key={i}
                  onClick={() => toggleControl(s)}
                  className={`text-left text-sm p-3 rounded border flex items-center gap-2 ${isChecked ? 'bg-brand-50 border-brand-500 text-brand-800' : 'bg-gray-50 border-gray-200 text-gray-600'}`}
                >
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center ${isChecked ? 'bg-brand-500 border-brand-500' : 'bg-white border-gray-300'}`}
                  >
                    {isChecked && <CheckCircle size={10} className="text-white" />}
                  </div>
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <Input
            label="Controles (Edição Manual)"
            multiline
            value={hazard.controls}
            onChange={(v) => updateHazard('controls', v)}
            placeholder="Selecione acima ou digite aqui..."
          />

          {/* Exposure Time - Chips */}
          <div>
            <label className="block text-sm font-medium text-white mb-2 flex items-center gap-2">
              <Clock size={14} /> Tempo de Exposição (Diário)
            </label>
            <p className="text-sm text-white/80 mb-2">
              Escolha uma opção que representa o tempo diário.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {EXPOSURE_TIME_OPTIONS.map((opt) => {
                const active = hazard.time === opt;
                const toggle = () => updateHazard('time', opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    className={`p-4 text-sm rounded-md border-2 text-center transition-colors active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-brand-500 outline-none w-full ${
                      active
                        ? 'bg-brand-600 text-white border-brand-600 shadow-lg shadow-brand-500/30'
                        : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50 hover:shadow-brand-500/20'
                    }`}
                    aria-pressed={active}
                    onClick={toggle}
                  >
                    <span className="flex items-center justify-center gap-2">
                      {opt}
                      {active && <Check size={12} className="opacity-90" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Frequency - Chips */}
          <div>
            <label className="block text-sm font-medium text-white mb-2 flex items-center gap-2">
              <Repeat size={14} /> Frequência
            </label>
            <p className="text-sm text-white/80 mb-2">
              Selecione a frequência. Em “Outro”, digite a descrição.
            </p>
            <div className="grid grid-cols-3 gap-2 mb-2">
              {FREQUENCY_OPTIONS.map((opt) => {
                const active =
                  hazard.frequency === opt ||
                  (opt === 'Outro' && !isStandardFrequency && hazard.frequency !== '');
                const toggle = () => {
                  if (opt === 'Outro') {
                    updateHazard('frequency', ' ');
                  } else {
                    updateHazard('frequency', opt);
                  }
                };
                return (
                  <button
                    key={opt}
                    type="button"
                    className={`p-4 text-sm rounded-md border-2 text-center transition-colors active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-brand-500 outline-none w-full ${
                      active
                        ? 'bg-brand-600 text-white border-brand-600 shadow-lg shadow-brand-500/30'
                        : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50 hover:shadow-brand-500/20'
                    }`}
                    aria-pressed={active}
                    onClick={toggle}
                  >
                    <span className="flex items-center justify-center gap-2">
                      {opt}
                      {active && <Check size={12} className="opacity-90" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {!isStandardFrequency && hazard.frequency !== '' && (
              <input
                type="text"
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none animate-fade-in"
                placeholder="Digite a frequência (Ex: Quinzenal)"
                value={hazard.frequency === ' ' ? '' : hazard.frequency}
                onChange={(e) => updateHazard('frequency', e.target.value)}
              />
            )}
          </div>
        </div>

        <Button onClick={nextStep} className="w-full mt-6">
          {state.currentHazardIdx < total - 1 ? 'Próximo Perigo' : 'Concluir Setor'}
        </Button>
      </Card>
    );
  };

  const renderWorkers = () => (
    <Card title="Trabalhadores Ouvidos">
      <p className="text-gray-500 mb-4 text-sm">
        Selecione os trabalhadores que participaram do levantamento. Se desejar, colete a assinatura
        digital.
      </p>
      <div className="space-y-4 max-h-[60vh] overflow-y-auto">
        {state.sectors.map((sector) => (
          <div key={sector.id} className="mb-4">
            <h4 className="font-bold text-gray-700 text-sm mb-2 uppercase">{sector.name}</h4>
            {state.workers
              .filter((w) => w.sectorId === sector.id)
              .map((worker) => (
                <div key={worker.id} className="border border-gray-100 bg-gray-50 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-medium text-gray-800">{worker.name}</p>
                      <p className="text-sm text-gray-600">{worker.role}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={worker.selected}
                      onChange={() => {
                        const newWorkers = state.workers.map((w) =>
                          w.id === worker.id ? { ...w, selected: !w.selected } : w,
                        );
                        setState((prev) => ({ ...prev, workers: newWorkers }));
                      }}
                      className="w-6 h-6 text-brand-500 rounded focus:ring-brand-500"
                    />
                  </div>

                  {/* Signature Area */}
                  {worker.selected && (
                    <div className="mt-3 border-t border-gray-200 pt-3 animate-fade-in">
                      {worker.signature ? (
                        <div className="bg-white p-2 rounded border border-gray-200">
                          <p className="text-sm text-green-600 font-bold mb-1 flex items-center gap-1">
                            <CheckCircle size={12} /> Assinado
                          </p>
                          <img
                            src={worker.signature}
                            alt="Assinatura"
                            className="h-12 object-contain"
                          />
                          <button
                            onClick={() => updateWorkerSignature(worker.id, '')}
                            className="text-sm text-red-500 underline mt-2"
                          >
                            Refazer Assinatura
                          </button>
                        </div>
                      ) : (
                        <SignaturePad onSave={(data) => updateWorkerSignature(worker.id, data)} />
                      )}
                    </div>
                  )}
                </div>
              ))}
          </div>
        ))}
      </div>
      <Input
        label="Nome do Técnico Responsável"
        value={state.technicianName}
        onChange={(v) => setState((prev) => ({ ...prev, technicianName: v }))}
        placeholder="Seu nome"
      />
      <div className="mt-3 border-t border-gray-200 pt-3">
        {state.technicianSignature ? (
          <div className="bg-white p-2 rounded border border-gray-200">
            <p className="text-sm text-green-600 font-bold mb-1 flex items-center gap-1">
              <CheckCircle size={12} /> Assinado pelo técnico
            </p>
            <img
              src={state.technicianSignature}
              alt="Assinatura Técnico"
              className="h-12 object-contain"
            />
            <button
              onClick={() => updateTechnicianSignature('')}
              className="text-sm text-red-500 underline mt-2"
            >
              Refazer Assinatura
            </button>
          </div>
        ) : (
          <SignaturePad onSave={(data) => updateTechnicianSignature(data)} />
        )}
      </div>
      <Button onClick={nextStep} className="w-full mt-4" disabled={!state.technicianName}>
        Concluir
      </Button>
    </Card>
  );

  const renderReport = () => {
    return (
      <Card>
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
            <CheckCircle size={48} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Levantamento Concluído!</h2>
          <p className="text-gray-500 max-w-xs mb-8">
            Os dados foram registrados com sucesso. Baixe o relatório PDF formatado abaixo.
          </p>

          <div className="w-full mt-2 border-t border-gray-200 pt-4 text-left">
            <h4 className="font-bold text-gray-700 text-sm mb-3 uppercase">
              Assinatura do Responsável Técnico
            </h4>
            {state.technicianSignature ? (
              <div className="bg-white p-2 rounded border border-gray-200">
                <p className="text-sm text-green-600 font-bold mb-1 flex items-center gap-1">
                  <CheckCircle size={12} /> Assinado pelo técnico
                </p>
                <img
                  src={state.technicianSignature}
                  alt="Assinatura Técnico"
                  className="h-12 object-contain"
                />
                <button
                  onClick={() => updateTechnicianSignature('')}
                  className="text-sm text-red-500 underline mt-2"
                >
                  Refazer Assinatura
                </button>
              </div>
            ) : (
              <SignaturePad onSave={(data) => updateTechnicianSignature(data)} />
            )}
          </div>

          <div className="w-full space-y-3">
            <Button onClick={generatePDF} className="w-full">
              <Download size={20} /> Baixar Relatório PDF
            </Button>

            <Button onClick={generatePDFServer} variant="secondary" className="w-full">
              <Download size={20} /> Baixar PDF (Servidor)
            </Button>

            <Button onClick={handleShare} variant="secondary" className="w-full">
              <Share2 size={20} /> Compartilhar
            </Button>

            <Button onClick={resetApp} variant="outline" className="w-full mt-4">
              <RefreshCw size={20} /> Iniciar Novo
            </Button>
          </div>
        </div>
      </Card>
    );
  };

  const renderReview = () => {
    const companyOk = !!state.company.name.trim();
    const hasSectors = state.sectors.length > 0;
    const firstSectorIdx = state.sectors.findIndex(
      (s) => !s.branch || s.functions.length === 0 || s.hazards.length === 0,
    );
    const sectorBranchOk = state.sectors.every((s) => !!s.branch);
    const sectorFunctionsOk = state.sectors.every((s) => s.functions.length > 0);
    const sectorHazardsOk = state.sectors.every((s) => s.hazards.length > 0);
    let hazardsExposureOk = true;
    let hazardsTimeOk = true;
    let hazardsFreqOk = true;
    let firstHazSectorIdx = -1;
    let firstHazIdx = -1;
    state.sectors.forEach((s, si) => {
      s.hazards.forEach((h, hi) => {
        if (hazardsExposureOk && h.functionIds.length === 0) {
          hazardsExposureOk = false;
          firstHazSectorIdx = si;
          firstHazIdx = hi;
        }
        if (hazardsTimeOk && !h.time) {
          hazardsTimeOk = false;
          firstHazSectorIdx = si;
          firstHazIdx = hi;
        }
        if (hazardsFreqOk && !h.frequency) {
          hazardsFreqOk = false;
          firstHazSectorIdx = si;
          firstHazIdx = hi;
        }
      });
    });
    const selectedWorkers = state.workers.filter((w) => w.selected);
    const signedWorkers = selectedWorkers.filter((w) => !!w.signature);
    const workersOk = POLICIES.signatures.validate(selectedWorkers.length, signedWorkers.length);
    const techNameOk = !!state.technicianName.trim();
    const techSignOk = !!state.technicianSignature;
    const items = [
      { label: 'Dados da empresa preenchidos', ok: companyOk, goto: () => setStep('COMPANY_DESC') },
      { label: 'Setores cadastrados', ok: hasSectors, goto: () => setStep('SECTOR_INTRO') },
      {
        label: 'Ramo de atividade por setor selecionado',
        ok: sectorBranchOk,
        goto: () => {
          setState((p) => ({
            ...p,
            currentSectorIdx: firstSectorIdx >= 0 ? firstSectorIdx : 0,
            step: 'SECTOR_CHAR',
          }));
        },
      },
      {
        label: 'Funções por setor informadas',
        ok: sectorFunctionsOk,
        goto: () => {
          setState((p) => ({
            ...p,
            currentSectorIdx: firstSectorIdx >= 0 ? firstSectorIdx : 0,
            step: 'FUNCTION_CHAR',
            currentFunctionIdx: 0,
          }));
        },
      },
      {
        label: 'Perigos por setor selecionados',
        ok: sectorHazardsOk,
        goto: () => {
          setState((p) => ({
            ...p,
            currentSectorIdx: firstSectorIdx >= 0 ? firstSectorIdx : 0,
            step: 'HAZARD_IDENT',
          }));
        },
      },
      {
        label: 'Expostos marcados para cada perigo',
        ok: hazardsExposureOk,
        goto: () => {
          setState((p) => ({
            ...p,
            currentSectorIdx: firstHazSectorIdx >= 0 ? firstHazSectorIdx : 0,
            step: 'HAZARD_IDENT',
          }));
        },
      },
      {
        label: 'Tempo de exposição definido',
        ok: hazardsTimeOk,
        goto: () => {
          setState((p) => ({
            ...p,
            currentSectorIdx: firstHazSectorIdx >= 0 ? firstHazSectorIdx : 0,
            currentHazardIdx: firstHazIdx >= 0 ? firstHazIdx : 0,
            step: 'HAZARD_CONTROLS',
          }));
        },
      },
      {
        label: 'Frequência definida',
        ok: hazardsFreqOk,
        goto: () => {
          setState((p) => ({
            ...p,
            currentSectorIdx: firstHazSectorIdx >= 0 ? firstHazSectorIdx : 0,
            currentHazardIdx: firstHazIdx >= 0 ? firstHazIdx : 0,
            step: 'HAZARD_CONTROLS',
          }));
        },
      },
      {
        label: 'Assinaturas de trabalhadores conforme política',
        ok: workersOk,
        goto: () => setStep('WORKERS'),
      },
      { label: 'Nome do técnico preenchido', ok: techNameOk, goto: () => setStep('WORKERS') },
      { label: 'Assinatura do técnico coletada', ok: techSignOk, goto: () => setStep('WORKERS') },
    ];
    const allOk = items.every((i) => i.ok);
    return (
      <Card title="Revisão e Pendências">
        <div className="space-y-3">
          <p className="text-white/80">Verifique os itens abaixo antes de gerar o PDF.</p>
          <div className="space-y-2">
            {items.map((it, idx) => (
              <div
                key={idx}
                className={`flex items-center justify-between rounded-lg border p-3 ${it.ok ? 'border-green-600 bg-green-500/10' : 'border-yellow-600 bg-yellow-500/10'}`}
              >
                <div className="flex items-center gap-2">
                  {it.ok ? (
                    <CheckCircle className="text-green-500" size={18} />
                  ) : (
                    <AlertTriangle className="text-yellow-500" size={18} />
                  )}
                  <span className="text-sm">{it.label}</span>
                </div>
                {!it.ok && (
                  <Button variant="outline" className="px-3 py-1.5 text-sm" onClick={it.goto}>
                    Corrigir
                  </Button>
                )}
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2">
            <Button
              className="w-full"
              onClick={() => (allOk ? setStep('REPORT') : null)}
              disabled={!allOk}
            >
              Concluir revisão e gerar PDF
            </Button>
            <Button variant="secondary" className="w-full" onClick={() => setStep('WORKERS')}>
              Voltar
            </Button>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="min-h-screen font-sans pb-10" ref={scrollRef}>
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-center px-4 py-4 md:px-12 gap-4">
        <h1 className="text-xl md:text-2xl font-semibold text-app-text text-center md:text-left">
          Checklist Inteligente{' '}
          <span className="text-sm font-normal text-app-muted ml-1.5 inline-block">
            IA Assistida
          </span>
        </h1>
        <div className="flex items-center gap-2 nav w-full md:w-auto justify-center">
          <button className="btn-secondary flex-1 md:flex-none flex justify-center" onClick={prevStep}>
            Voltar
          </button>
          <button className="btn-secondary flex-1 md:flex-none flex justify-center" onClick={nextStep}>
            Avançar
          </button>
        </div>
      </header>

      {/* Steps - Scrollable on mobile */}
      <div className="flex gap-2 px-4 pb-4 md:px-12 overflow-x-auto no-scrollbar">
        {[
          { key: 'UPLOAD', label: 'Upload' },
          { key: 'COMPANY_DESC', label: 'Empresa' },
          { key: 'SECTOR_INTRO', label: 'Setores' },
          { key: 'SECTOR_CHAR', label: 'Caracterização' },
          { key: 'FUNCTION_CHAR', label: 'Funções' },
          { key: 'HAZARD_IDENT', label: 'Perigos' },
          { key: 'HAZARD_CONTROLS', label: 'Controles' },
          { key: 'WORKERS', label: 'Trabalhadores' },
          { key: 'REVIEW', label: 'Revisão' },
          { key: 'REPORT', label: 'Relatório' },
        ].map((s) => (
          <div
            key={s.key}
            className={`step-item cursor-pointer ${state.step === s.key ? 'active' : ''}`}
            onClick={() => setStep(s.key as AppState['step'])}
          >
            {s.label}
          </div>
        ))}
      </div>

      {/* Content */}
      <main
        id="main-content"
        className="max-w-[1100px] mx-auto px-4 md:px-6 pb-16 grid gap-7"
        tabIndex={-1}
      >
        {state.step === 'UPLOAD' && renderUpload()}
        {state.step === 'COMPANY_DESC' && renderCompanyDesc()}
        {state.step === 'SECTOR_INTRO' && renderSectorIntro()}
        {state.step === 'SECTOR_CHAR' && renderSectorChar()}
        {state.step === 'FUNCTION_CHAR' && renderFunctionChar()}
        {state.step === 'HAZARD_IDENT' && renderHazardIdent()}
        {state.step === 'HAZARD_CONTROLS' && renderHazardControls()}
        {state.step === 'WORKERS' && renderWorkers()}
        {state.step === 'REVIEW' && renderReview()}
        {state.step === 'REPORT' && renderReport()}
      </main>

      <footer className="text-center text-xs text-slate-400 p-6">
        © 2025 Checklist Inteligente • Automação e IA aplicada à segurança do trabalho
      </footer>
      <ToastContainer />
    </div>
  );
}
