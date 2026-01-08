import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { GoogleGenAI } from '@google/genai';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import * as Sentry from '@sentry/node';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Verify env loading
if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  console.warn('⚠️  WARNING: JWT_SECRET not set in environment variables. Using unsafe default.');
}
if (process.env.ADMIN_PASSWORD) {
  console.log('✅ Loaded ADMIN_PASSWORD from environment');
} else {
  console.log('ℹ️  ADMIN_PASSWORD not set in environment (using default)');
}

const app = express();
app.use(express.json({ limit: '10mb' }));
const CORS_ORIGINS =
  process.env.CORS_ORIGINS ||
  (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test' ? 'http://localhost:3000' : '');
const allowedOrigins = CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (allowedOrigins.length === 0) return cb(null, false);
      cb(null, allowedOrigins.includes(origin));
    },
  }),
);
app.use(helmet());
app.use((req, res, next) => {
  req.requestId = crypto.randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  try {
    if (SENTRY_DSN && typeof Sentry.configureScope === 'function') {
      Sentry.configureScope((scope) => {
        scope.setTag('request_id', req.requestId);
      });
    }
  } catch {}
  next();
});

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const REPORT_HMAC_SECRET = process.env.REPORT_HMAC_SECRET || JWT_SECRET;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const DATA_DIR = process.env.STORAGE_DIR || path.join(process.cwd(), 'server');
const AUDIT_LOG_PATH = path.join(DATA_DIR, 'audit.log.json');
const OPS_LOG_PATH = path.join(DATA_DIR, 'ops.log.json');
const SENTRY_DSN = process.env.SENTRY_DSN_BACKEND;
const RATE_LIMIT_WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS || '60000');
const RATE_LIMIT_EXTRACT = Number(process.env.RATE_LIMIT_EXTRACT || '20');
const RATE_LIMIT_PDF = Number(process.env.RATE_LIMIT_PDF || '5');
const AI_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS || '15000');
const EXTRACT_MAX_BYTES = Number(process.env.EXTRACT_MAX_BYTES || String(5 * 1024 * 1024));
const MAX_LOG_ENTRIES = Number(process.env.MAX_LOG_ENTRIES || '5000');
const CATALOG_CACHE_TTL_MS = Number(process.env.CATALOG_CACHE_TTL_MS || '60000');

if (SENTRY_DSN) {
  Sentry.init({
    dsn: SENTRY_DSN,
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE || '0.1'),
  });
  app.use(Sentry.handlers.requestHandler());
}

function hashPassword(password, saltHex) {
  const hash = crypto.pbkdf2Sync(password, saltHex, 100000, 32, 'sha256');
  return hash.toString('hex');
}
function verifyPassword(password, saltHex, expectedHex) {
  const calc = hashPassword(password, saltHex);
  const a = Buffer.from(calc, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
const users = {
  admin: {
    passwordSalt: 'aa89215b1884542be353581bfd064da3',
    passwordHash: 'da0a0b051a0b7a933be11b06c7c0c347d5ab28baab7b69b4144b8d269d043d72',
    role: 'admin',
    tenantId: 'default',
  },
  tecnico: {
    passwordSalt: 'bf948c89898e5f36d40d665e7ad96242',
    passwordHash: '3d675ba1e0e710a0903fb47bd6b5792962f6f9d7b6fe5be501c4391de292d02b',
    role: 'tecnico',
    tenantId: 'default',
  },
  auditor: {
    passwordSalt: '8d68e9f8e22d41d31481879eb89ed755',
    passwordHash: '763f5bbf3e45f23d0ea752ab036fbc3bb25f102af794b19e5f6cea5fd7ef73c6',
    role: 'auditor',
    tenantId: 'default',
  },
};

if (process.env.ADMIN_PASSWORD) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(process.env.ADMIN_PASSWORD, salt);
  users.admin.passwordSalt = salt;
  users.admin.passwordHash = hash;
  console.log('🔒 Admin password overridden by environment variable');
}

const _rlBuckets = new Map();
function rateLimitFor(key) {
  return (req, res, next) => {
    const tenant = req.tenantId || '';
    const now = Date.now();
    const windowStart = now - RATE_LIMIT_WINDOW_MS;
    const bucketKey = `${tenant}:${key}`;
    let arr = _rlBuckets.get(bucketKey) || [];
    arr = arr.filter((ts) => ts >= windowStart);
    const max = key === 'extract' ? RATE_LIMIT_EXTRACT : RATE_LIMIT_PDF;
    if (arr.length >= max) {
      return res.status(429).json({ error: 'Too many requests' });
    }
    arr.push(now);
    _rlBuckets.set(bucketKey, arr);
    next();
  };
}
const _writeQueue = new Map();
function enqueueJsonArrayWrite(filePath, transformFn) {
  const prev = _writeQueue.get(filePath) || Promise.resolve();
  const next = prev.then(async () => {
    let arr = [];
    if (fs.existsSync(filePath)) {
      try {
        const raw = await fs.promises.readFile(filePath, 'utf-8');
        arr = JSON.parse(raw || '[]');
      } catch {}
    }
    arr = transformFn(arr);
    await fs.promises.writeFile(filePath, JSON.stringify(arr, null, 2));
  });
  _writeQueue.set(filePath, next.catch(() => {}));
  return next;
}
const _catalogCache = new Map();
async function readJsonWithCache(resolvedPath) {
  const now = Date.now();
  const hit = _catalogCache.get(resolvedPath);
  if (hit && hit.expiresAt > now) {
    return hit.data;
  }
  const raw = await fs.promises.readFile(resolvedPath, 'utf-8');
  const json = JSON.parse(raw);
  _catalogCache.set(resolvedPath, { data: json, expiresAt: now + CATALOG_CACHE_TTL_MS });
  return json;
}

const authenticateJWT =
  (roles = []) =>
  (req, res, next) => {
    if (
      JWT_SECRET === 'dev-secret' &&
      process.env.NODE_ENV !== 'development' &&
      process.env.NODE_ENV !== 'test'
    ) {
      return res.status(500).json({ error: 'Server misconfigured' });
    }
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Unauthorized' });
    const token = authHeader.split(' ')[1];
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (roles.length && !roles.includes(payload.role)) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      const tenantHeader = String(req.headers['x-tenant-id'] || '').trim();
      if (!tenantHeader) return res.status(400).json({ error: 'Missing tenant' });
      if (payload.tenantId && payload.tenantId !== tenantHeader) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      req.user = payload;
      req.tenantId = payload.tenantId || tenantHeader;
      try {
        if (SENTRY_DSN && typeof Sentry.configureScope === 'function') {
          Sentry.configureScope((scope) => {
            scope.setUser({ id: String(payload.sub || '') });
            scope.setTag('role', String(payload.role || ''));
            scope.setTag('tenant', String(req.tenantId || ''));
          });
        }
      } catch {}
      next();
    } catch (e) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  };

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = users[username];
  if (!user || !verifyPassword(String(password || ''), user.passwordSalt, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const tenantId = user.tenantId;
  const token = jwt.sign({ sub: username, role: user.role, tenantId }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, role: user.role, tenantId });
});

app.post('/api/extract', authenticateJWT(['admin', 'tecnico']), rateLimitFor('extract'), async (req, res) => {
  try {
    const { mimeType, base64Data } = req.body || {};
    if (!mimeType || !base64Data) return res.status(400).json({ error: 'Invalid payload' });
    const bytes = Buffer.byteLength(String(base64Data), 'base64');
    if (bytes > EXTRACT_MAX_BYTES) return res.status(413).json({ error: 'Payload too large' });
    if (!GEMINI_API_KEY) return res.status(500).json({ error: 'Missing GEMINI_API_KEY' });

    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    const schema = {
      type: 'object',
      properties: {
        companyName: { type: 'string' },
        code: { type: 'string' },
        sectors: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              functions: { type: 'array', items: { type: 'string' } },
            },
            required: ['name', 'functions'],
          },
        },
        workers: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              role: { type: 'string' },
              sector: { type: 'string' },
            },
            required: ['name', 'role', 'sector'],
          },
        },
      },
      required: ['companyName', 'sectors', 'workers'],
    };

    Sentry.addBreadcrumb({ category: 'ai', message: 'extract_start', level: 'info' });
    const response = await Promise.race([
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          parts: [
            { inlineData: { mimeType, data: base64Data } },
            {
              text: 'Extract company name, code, sectors, functions per sector, and list of workers from this document. Return JSON.',
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: schema,
        },
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), AI_TIMEOUT_MS)),
    ]);
    const text = response.text;
    if (!text) return res.status(500).json({ error: 'No response from AI' });
    const data = JSON.parse(text);
    Sentry.addBreadcrumb({ category: 'ai', message: 'extract_success', level: 'info' });
    res.json(data);
  } catch (err) {
    Sentry.captureException(err);
    console.error(err);
    res.status(500).json({ error: 'Extraction failed' });
  }
});

app.post('/api/pdf', authenticateJWT(['admin', 'tecnico']), rateLimitFor('pdf'), async (req, res) => {
  try {
    const {
      company,
      sectors = [],
      workers = [],
      technicianName,
      technicianSignature,
    } = req.body || {};
    const reportId = crypto.randomUUID();
    const issuedAt = new Date().toISOString();
    Sentry.configureScope((scope) => {
      scope.setTag('report_id', reportId);
    });
    Sentry.addBreadcrumb({ category: 'pdf', message: 'pdf_start', level: 'info' });
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const chunks = [];
    doc.on('data', (d) => chunks.push(d));
    doc.on('end', () => {
      const buf = Buffer.concat(chunks);
      const hash = crypto.createHash('sha256').update(buf).digest('hex');
      const signature = crypto.createHmac('sha256', REPORT_HMAC_SECRET).update(hash).digest('hex');
      const user = req.user || { sub: 'anonymous', role: 'unknown' };

      try {
        const entry = {
          reportId,
          companyName: company?.name || '',
          companyCode: company?.code || '',
          sectorsCount: Array.isArray(sectors) ? sectors.length : 0,
          workersCount: Array.isArray(workers) ? workers.length : 0,
          technicianName: technicianName || '',
          timestamp: issuedAt,
          requestedBy: user.sub,
          role: user.role,
          tenantId: req.tenantId || user.tenantId || '',
          hash,
          signature,
          requestId: req.requestId || '',
        };
        enqueueJsonArrayWrite(AUDIT_LOG_PATH, (arr) => {
          arr.push(entry);
          return arr.slice(-MAX_LOG_ENTRIES);
        });
      } catch (e) {
        console.error('Failed to write audit log', e);
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="Checklist_${(company?.name || 'empresa').replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf"`,
      );
      res.setHeader('X-Report-Id', reportId);
      res.setHeader('X-Report-Hash', hash);
      res.setHeader('X-Report-Signature', signature);
      res.setHeader('X-Report-Timestamp', issuedAt);
      res.setHeader('X-Tenant-Id', req.tenantId || (req.user && req.user.tenantId) || '');
      Sentry.addBreadcrumb({ category: 'pdf', message: 'pdf_success', level: 'info' });
      res.send(buf);
    });

    doc.rect(0, 0, doc.page.width, 40).fill('#2563eb');
    doc
      .fillColor('#ffffff')
      .fontSize(16)
      .font('Helvetica-Bold')
      .text('RELATÓRIO DE LEVANTAMENTO DE PERIGOS', 40, 14);
    doc.moveDown();

    doc.fillColor('#000000').font('Helvetica-Bold').fontSize(12).text('DADOS DA EMPRESA');
    doc.moveDown(0.5);
    doc.font('Helvetica').fontSize(10);
    doc.text(`Razão Social: ${company?.name || ''}`);
    doc.text(`Código: ${company?.code || ''}`);
    doc.text(`Descrição: ${company?.description || ''}`);
    doc.moveDown();

    sectors.forEach((s, idx) => {
      doc
        .fillColor('#2563eb')
        .font('Helvetica-Bold')
        .fontSize(12)
        .text(`SETOR ${idx + 1}: ${String(s.name).toUpperCase()}`);
      doc.fillColor('#000000').font('Helvetica').fontSize(10);
      if (Array.isArray(s.functions)) {
        doc.text(`Funções: ${s.functions.map((f) => f.name || f).join(', ')}`);
      }
      const heardWorkers = Array.isArray(workers)
        ? workers.filter((w) => w.sectorId === s.id)
        : [];
      if (heardWorkers.length > 0) {
        doc.text(`Trabalhadores ouvidos: ${heardWorkers.map((w) => w.name).join(', ')}`);
      }
      doc.moveDown(0.5);
    });

    if (workers.length) {
      doc.fillColor('#000000').font('Helvetica-Bold').fontSize(12).text('TRABALHADORES OUVIDOS');
      workers.forEach((w) => {
        doc.font('Helvetica').fontSize(10).text(`${w.name} — Função: ${w.role}`);
        if (w.signature) {
          const img = Buffer.from(w.signature.split(',')[1], 'base64');
          try {
            doc.image(img, { width: 120 });
          } catch {}
        }
        doc.moveDown(0.5);
      });
    }

    doc.moveDown();
    doc.font('Helvetica-Bold').fontSize(12).text('RESPONSÁVEL TÉCNICO');
    if (technicianSignature) {
      const img = Buffer.from(technicianSignature.split(',')[1], 'base64');
      try {
        doc.image(img, { width: 120 });
      } catch {}
    }
    doc
      .font('Helvetica')
      .fontSize(10)
      .text(`Nome: ${technicianName || ''}`);
    doc.text(`Data: ${new Date().toLocaleDateString('pt-BR')}`);

    doc.addPage();
    doc.fillColor('#000000').font('Helvetica-Bold').fontSize(12).text('AUDITORIA');
    doc.moveDown(0.5);
    doc.font('Helvetica').fontSize(10).fillColor('#000000');
    doc.text(`ID do Relatório: ${reportId}`);
    doc.text(`Gerado em: ${new Date(issuedAt).toLocaleString('pt-BR')}`);
    doc.text(`Solicitante: ${(req.user && req.user.sub) || 'desenvolvimento'}`);
    doc.text(`Perfil: ${(req.user && req.user.role) || 'admin'}`);
    doc.text(`Tenant: ${req.tenantId || (req.user && req.user.tenantId) || ''}`);
    doc.moveDown(0.5);
    doc
      .fillColor('#555555')
      .fontSize(9)
      .text(
        'Observação: O hash e a assinatura digital do arquivo são fornecidos nas cabeçalhos da resposta e armazenados em log para verificação externa.',
      );

    doc.end();
  } catch (err) {
    Sentry.captureException(err);
    console.error(err);
    res.status(500).json({ error: 'PDF generation failed' });
  }
});

app.get('/api/catalogs/hazards', authenticateJWT(['admin', 'tecnico', 'auditor']), async (req, res) => {
    try {
      const tenant = req.tenantId || (req.user && req.user.tenantId) || '';
      const tenantPath = path.join(DATA_DIR, 'catalogs', tenant, 'hazards.json');
      const fallbackPath = path.join(process.cwd(), 'hazards.json');
    const resolved = fs.existsSync(tenantPath) ? tenantPath : fallbackPath;
    if (!fs.existsSync(resolved)) return res.status(404).json({ error: 'Not found' });
    const json = await readJsonWithCache(resolved);
    res.json(json);
  } catch (e) {
    Sentry.captureException(e);
    res.status(500).json({ error: 'Failed to read hazards' });
  }
});

app.get('/api/catalogs/controls', authenticateJWT(['admin', 'tecnico', 'auditor']), async (req, res) => {
    try {
      const tenant = req.tenantId || (req.user && req.user.tenantId) || '';
      const tenantPath = path.join(DATA_DIR, 'catalogs', tenant, 'controls.json');
      const fallbackPath = path.join(process.cwd(), 'controls.json');
    const resolved = fs.existsSync(tenantPath) ? tenantPath : fallbackPath;
    if (!fs.existsSync(resolved)) return res.status(404).json({ error: 'Not found' });
    const json = await readJsonWithCache(resolved);
    res.json(json);
  } catch (e) {
    Sentry.captureException(e);
    res.status(500).json({ error: 'Failed to read controls' });
  }
});

app.get('/api/policies', authenticateJWT(['admin', 'tecnico', 'auditor']), (req, res) => {
    try {
      const tenant = req.tenantId || (req.user && req.user.tenantId) || '';
      const tenantPath = path.join(DATA_DIR, 'policies', `${tenant}.json`);
      let policies = {
      signatures: {
        minForSampling: 3,
      },
    };
    if (fs.existsSync(tenantPath)) {
      try {
        const raw = fs.readFileSync(tenantPath, 'utf-8');
        const json = JSON.parse(raw);
        policies = json;
      } catch {}
    }
    res.json(policies);
  } catch (e) {
    Sentry.captureException(e);
    res.status(500).json({ error: 'Failed to read policies' });
  }
});

app.get('/api/audit', authenticateJWT(['admin', 'auditor']), (req, res) => {
  try {
    const limit = Math.max(0, Math.min(500, Number(req.query.limit) || 50));
    if (!fs.existsSync(AUDIT_LOG_PATH)) return res.json([]);
    const raw = fs.readFileSync(AUDIT_LOG_PATH, 'utf-8');
    const arr = JSON.parse(raw || '[]');
    res.json(arr.slice(-limit).reverse());
  } catch (e) {
    Sentry.captureException(e);
    console.error('Failed to read audit log', e);
    res.status(500).json({ error: 'Audit read failed' });
  }
});

app.post('/api/ops/event', authenticateJWT(['admin', 'tecnico', 'auditor']), async (req, res) => {
  try {
    const tenant = req.tenantId || (req.user && req.user.tenantId) || '';
    const now = new Date().toISOString();
    const payload = {
      tenantId: tenant,
      user: (req.user && req.user.sub) || '',
      role: (req.user && req.user.role) || '',
      timestamp: now,
      type: String(req.body?.type || ''),
      step: String(req.body?.step || ''),
      durationMs: Number(req.body?.durationMs || 0),
      sector: String(req.body?.sector || ''),
      meta: req.body?.meta || {},
      requestId: req.requestId || '',
    };
    await enqueueJsonArrayWrite(OPS_LOG_PATH, (arr) => {
      arr.push(payload);
      return arr.slice(-MAX_LOG_ENTRIES);
    });
    res.json({ ok: true });
  } catch (e) {
    Sentry.captureException(e);
    res.status(500).json({ error: 'Failed to write ops event' });
  }
});

app.get('/api/ops/metrics', authenticateJWT(['admin', 'tecnico', 'auditor']), (req, res) => {
  try {
    const tenant = req.tenantId || (req.user && req.user.tenantId) || '';
    let arr = [];
    if (fs.existsSync(OPS_LOG_PATH)) {
      try {
        arr = JSON.parse(fs.readFileSync(OPS_LOG_PATH, 'utf-8') || '[]');
      } catch {}
    }
    const events = arr.filter((e) => e.tenantId === tenant);
    const usageByStep = {};
    const errorsCount = events.filter((e) => e.type === 'error').length;
    const sectorsFreq = {};
    const durations = {};
    const lists = {};
    for (const e of events) {
      if (e.type === 'step_enter' && e.step) {
        usageByStep[e.step] = (usageByStep[e.step] || 0) + 1;
      }
      if (e.type === 'sector_select' && e.sector) {
        sectorsFreq[e.sector] = (sectorsFreq[e.sector] || 0) + 1;
      }
      if (e.type === 'step_duration' && e.step && e.durationMs > 0) {
        if (!durations[e.step]) durations[e.step] = { sum: 0, count: 0 };
        durations[e.step].sum += e.durationMs;
        durations[e.step].count += 1;
        if (!lists[e.step]) lists[e.step] = [];
        lists[e.step].push(e.durationMs);
      }
    }
    const avgTimePerStep = {};
    for (const k in durations) {
      avgTimePerStep[k] = Math.round(durations[k].sum / Math.max(1, durations[k].count));
    }
    const p95TimePerStep = {};
    const p99TimePerStep = {};
    for (const k in lists) {
      const l = lists[k].slice().sort((a, b) => a - b);
      const p95Idx = Math.max(0, Math.floor(0.95 * (l.length - 1)));
      const p99Idx = Math.max(0, Math.floor(0.99 * (l.length - 1)));
      p95TimePerStep[k] = l[p95Idx] || 0;
      p99TimePerStep[k] = l[p99Idx] || 0;
    }
    res.json({ usageByStep, errorsCount, sectorsFreq, avgTimePerStep, p95TimePerStep, p99TimePerStep });
  } catch (e) {
    Sentry.captureException(e);
    res.status(500).json({ error: 'Failed to read ops metrics' });
  }
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '../dist');
  if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.use((req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
}

if (SENTRY_DSN) {
  app.use(Sentry.handlers.errorHandler());
}
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    if (process.env.NODE_ENV === 'production' && users.admin.passwordHash === 'da0a0b051a0b7a933be11b06c7c0c347d5ab28baab7b69b4144b8d269d043d72') {
      console.warn('⚠️  WARNING: You are using default hardcoded credentials in production. Please change them immediately.');
    }
  });
}

export default app;
