import { useState, useEffect } from 'react';
import { useToastStore } from '../store/toastStore';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const addToast = useToastStore((s) => s.add);
  const token = useAuthStore((s) => s.token);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  useEffect(() => {
    if (token) {
      navigate('/upload');
    }
  }, [token, navigate]);

  const submit = async () => {
    if (!username || !password) {
      addToast({ type: 'warning', message: 'Informe usuário e senha.' });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) throw new Error('Credenciais inválidas');
      const data = await res.json();
      setAuth(data.token, data.role, data.tenantId);
      addToast({ type: 'success', message: 'Login realizado com sucesso.' });
      navigate('/upload');
    } catch {
      addToast({ type: 'error', message: 'Usuário ou senha incorretos.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="clone-login">
      <style>
        {`
        .clone-login {
          --bg-start: #0f172a;
          --bg-end: #1e1b4b;
          --primary: #6366f1;
          --primary-hover: #818cf8;
          --accent: #22d3ee;
          --card-bg: rgba(255, 255, 255, 0.08);
          --border: rgba(255, 255, 255, 0.15);
          --text-main: #f8fafc;
          --text-muted: #c7d2fe;
          --radius: 16px;
          --transition: 0.25s ease;
          min-height: 100vh;
          color: var(--text-main);
          display: flex;
          flex-direction: column;
          background: radial-gradient(circle at top, #1e1b4b 0%, var(--bg-start) 45%, #020617 100%);
        }
        .clone-login * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Inter', system-ui, sans-serif; }
        .clone-login header { padding: 28px 48px; display: flex; align-items: center; justify-content: space-between; }
        .clone-login header h1 { font-size: 1.4rem; font-weight: 600; letter-spacing: -0.02em; }
        .clone-login header h1 span { font-weight: 400; font-size: 0.85rem; color: var(--text-muted); margin-left: 6px; }
        .clone-login header a { color: var(--text-muted); font-size: 0.9rem; text-decoration: none; transition: var(--transition); }
        .clone-login header a:hover { color: var(--text-main); }
        .clone-login main { flex: 1; display: grid; grid-template-columns: 1.1fr 0.9fr; align-items: center; padding: 0 64px; gap: 64px; }
        .clone-login .intro h2 { font-size: 2.6rem; font-weight: 700; line-height: 1.15; margin-bottom: 16px; }
        .clone-login .intro p { font-size: 1rem; color: var(--text-muted); max-width: 520px; margin-bottom: 28px; }
        .clone-login .intro ul { list-style: none; display: grid; gap: 12px; }
        .clone-login .intro li { font-size: 0.95rem; color: var(--text-main); position: relative; padding-left: 22px; }
        .clone-login .intro li::before { content: '✔'; position: absolute; left: 0; color: var(--accent); }
        .clone-login .card { background: var(--card-bg); border: 1px solid var(--border); backdrop-filter: blur(18px); border-radius: var(--radius); padding: 36px; box-shadow: 0 20px 50px rgba(0,0,0,0.45); animation: fadeUp 0.6s ease; }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .clone-login .card h3 { font-size: 1.4rem; font-weight: 600; margin-bottom: 6px; }
        .clone-login .card span { font-size: 0.9rem; color: var(--text-muted); display: block; margin-bottom: 24px; }
        .clone-login form { display: grid; gap: 16px; }
        .clone-login label { font-size: 0.85rem; color: var(--text-muted); }
        .clone-login input { width: 100%; padding: 14px 16px; border-radius: 12px; border: 1px solid var(--border); background: rgba(2, 6, 23, 0.6); color: var(--text-main); font-size: 0.95rem; transition: var(--transition); }
        .clone-login input::placeholder { color: #94a3b8; }
        .clone-login input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px rgba(99,102,241,0.25); }
        .clone-login .actions { display: flex; justify-content: space-between; align-items: center; margin-top: 4px; }
        .clone-login .actions a { font-size: 0.85rem; color: var(--text-muted); text-decoration: none; }
        .clone-login .actions a:hover { text-decoration: underline; }
        .clone-login button { margin-top: 12px; padding: 14px; border-radius: 12px; border: none; background: linear-gradient(135deg, var(--primary), var(--accent)); color: #020617; font-weight: 600; font-size: 0.95rem; cursor: pointer; transition: var(--transition); box-shadow: 0 10px 30px rgba(99,102,241,0.35); }
        .clone-login button:hover { transform: translateY(-1px); box-shadow: 0 16px 40px rgba(99,102,241,0.45); }
        .clone-login footer { padding: 20px; text-align: center; font-size: 0.75rem; color: #94a3b8; }
        @media (max-width: 980px) {
          .clone-login main { grid-template-columns: 1fr; padding: 0 28px; }
          .clone-login .intro { display: none; }
        }
        @media (max-width: 480px) {
          .clone-login header { padding: 20px 24px; flex-direction: column; gap: 16px; align-items: flex-start; }
          .clone-login main { padding: 0 20px; gap: 32px; }
          .clone-login .card { padding: 24px; }
          .clone-login header h1 { font-size: 1.2rem; }
          .clone-login header h1 span { display: block; margin-left: 0; margin-top: 4px; font-size: 0.8rem; }
        }
        `}
      </style>
      <header>
        <h1>
          Checklist Inteligente <span>SaaS • IA Assistida</span>
        </h1>
        <a href="#">Acesso</a>
      </header>

      <main id="main-content" tabIndex={-1}>
        <section className="intro" aria-label="Apresentação">
          <h2>Automação inteligente para seus checklists</h2>
          <p>Centralize inspeções, relatórios e conformidade com apoio de inteligência artificial, sem fricção.</p>
          <ul>
            <li>Checklists inteligentes por setor</li>
            <li>Relatórios com assinatura e rastreabilidade</li>
            <li>Painel de acompanhamento e não conformidades</li>
          </ul>
        </section>

        <section className="card" aria-label="Acesso">
          <h3>Entrar</h3>
          <span>Use suas credenciais para acessar o sistema</span>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div>
              <label htmlFor="username">Usuário</label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="seu.usuario@empresa.com"
                autoComplete="username"
              />
            </div>

            <div>
              <label htmlFor="password">Senha</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <div className="actions">
              <a href="#">Esqueci minha senha</a>
            </div>

            <button type="submit" disabled={loading}>
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
        </section>

        <footer>
          © 2025 Checklist Inteligente • Automação e IA aplicada à segurança do trabalho
        </footer>
      </main>
    </div>
  );
}
