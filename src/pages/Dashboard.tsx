import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { Card } from '../components/Card';
import { useNavigate } from 'react-router-dom';

type Metrics = {
  usageByStep: Record<string, number>;
  errorsCount: number;
  sectorsFreq: Record<string, number>;
  avgTimePerStep: Record<string, number>;
};

export default function Dashboard() {
  const token = useAuthStore((s) => s.token);
  const tenantId = useAuthStore((s) => s.tenantId);
  const logout = useAuthStore((s) => s.logout);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/ops/metrics', {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(tenantId ? { 'X-Tenant-Id': tenantId } : {}),
          },
        });
        if (res.ok) {
          const data = await res.json();
          setMetrics(data);
        }
      } catch {}
    })();
  }, [token, tenantId]);

  return (
    <div className="min-h-screen font-sans pb-10">
      <header className="flex justify-between items-center px-6 py-6 md:px-12">
        <h1 className="text-[1.3rem] font-semibold text-app-text">
          Checklist Inteligente <span className="text-[0.85rem] font-normal text-app-muted ml-1.5">IA Assistida</span>
        </h1>
        <div className="flex items-center gap-2 nav">
          <button 
            className="btn-secondary" 
            onClick={() => navigate('/upload')}
          >
            Novo Levantamento
          </button>
          <button 
            className="btn-secondary" 
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            Sair
          </button>
        </div>
      </header>

      <main className="max-w-[1100px] mx-auto px-6 pb-16 grid gap-7">
        <h2 className="text-app-text text-xl font-bold mb-4">Dashboards Operacionais</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card title="Uso por Etapa">
            <div className="grid grid-cols-2 gap-2">
              {metrics &&
                Object.entries(metrics.usageByStep).map(([step, count]) => (
                  <div key={step} className="flex justify-between border-b border-app-border/30 pb-1 mb-1 last:border-0">
                    <span className="text-app-muted text-sm">{step}</span>
                    <span className="text-app-text font-semibold">{count}</span>
                  </div>
                ))}
              {!metrics && <div className="text-app-muted">Carregando...</div>}
            </div>
          </Card>

          <Card title="Erros">
            <div className="text-app-text text-4xl font-bold text-center py-4">{metrics ? metrics.errorsCount : '-'}</div>
          </Card>

          <Card title="Setores Mais Frequentes">
            <div className="grid grid-cols-1 gap-2">
              {metrics &&
                Object.entries(metrics.sectorsFreq)
                  .sort((a, b) => b[1] - a[1])
                  .map(([sector, count]) => (
                    <div key={sector} className="flex justify-between items-center border-b border-app-border/30 pb-2 mb-2 last:border-0">
                      <span className="text-app-muted">{sector}</span>
                      <span className="text-app-text font-bold bg-app-primary/20 px-2 py-1 rounded text-xs">{count}</span>
                    </div>
                  ))}
              {!metrics && <div className="text-app-muted">Carregando...</div>}
            </div>
          </Card>

          <Card title="Tempo médio por etapa (ms)">
            <div className="grid grid-cols-1 gap-2">
              {metrics &&
                Object.entries(metrics.avgTimePerStep).map(([step, ms]) => (
                  <div key={step} className="flex justify-between border-b border-app-border/30 pb-1 mb-1 last:border-0">
                    <span className="text-app-muted text-sm">{step}</span>
                    <span className="text-app-text">{ms}</span>
                  </div>
                ))}
              {!metrics && <div className="text-app-muted">Carregando...</div>}
            </div>
          </Card>
        </div>
      </main>

      <footer className="text-center text-xs text-app-muted p-6">
        © 2025 Checklist Inteligente • Automação e IA aplicada à segurança do trabalho
      </footer>
    </div>
  );
}
