# Auditoria de Pré-Lançamento — Checklist Inteligente

## Resumo Executivo
- Sistema funcional com frontend React 19/Tailwind 4 e backend Express 5, testes e CI operando.
- Riscos principais: autenticação permissiva e simplista, CORS amplo, logs/catálogos em arquivos locais sem concorrência/rotação, dependências “latest”, limites/observabilidade insuficientes em IA e upload.
- Prioridades imediatas: endurecer controle de acesso, persistir logs/catálogos em banco, configurar segredos fortes e separados, rate limiting/validação, preparar ambiente de produção e revisar pontos de UX críticos.

## Análise Técnica

### Backend
- Autenticação e RBAC
  - Middleware com bypass em `development/test` e confiança em `x-tenant-id` em produção (`server/server.mjs:41–69`).
  - Login usa usuários/senhas em memória, sem hash e `tenantId=username` (`server/server.mjs:71–80`).
  - Risco: credenciais em claro, associação de tenant ao username e bypass acidental em produção.
  - Status: Concluído — bypass removido, JWT obrigatório em rotas protegidas, verificação de `x-tenant-id` contra `tenantId` do token, senhas com hash (PBKDF2) e `tenantId` separado do `username`; HMAC de PDF com `REPORT_HMAC_SECRET`.
- Segurança de API
  - `cors()` sem restrição, sem rate limiting, validação fraca de payloads (`server/server.mjs:16–19`).
  - Extração IA aceita `base64` arbitrário, sem quotas/timeouts (`server/server.mjs:82–145`).
  - HMAC de relatório usa `REPORT_HMAC_SECRET` (segredo separado) (`server/server.mjs:191–193`).
- Persistência
  - Logs (`audit.log.json`, `ops.log.json`) em arquivo com escrita síncrona, sem lock/rotação (`server/server.mjs:167–193`, `server/server.mjs:380–388`).
  - Catálogos por-tenant lidos de arquivo com fallback, sem cache/concorrência (`server/server.mjs:296–326`).
  - Status: Parcialmente melhorado — rotação por número máximo de entradas e fila de escrita para JSON; cache em memória com TTL para catálogos por-tenant; ainda sem banco/ACL duráveis.
- Observabilidade
  - Sentry client/server; métricas operacionais básicas por passo (`server/server.mjs:395–431`, `server/server.mjs:27–33`, `server/server.mjs:435–441`, `server/server.mjs:433–434`).
  - Status: Melhorado — correlação por `request_id` e `report_id`, tags de `tenant`/`role`/`user`, breadcrumbs em extração e PDF; métricas ampliadas com p95/p99 por etapa (`server/server.mjs:18–25`, `server/server.mjs:78–85`, `server/server.mjs:116–123`, `server/server.mjs:150–157`, `server/server.mjs:395–431`).
- Testes/CI
  - Testes cobrem smoke, políticas, rotas e PDF (`src/__tests__/*`, `server/__tests__/pdf.test.ts:5–21`).
  - CI executa typecheck, lint, testes e build (`.github/workflows/ci.yml:21–30`).
  - Status: Concluído — suíte de testes passa após endurecimento de autenticação (login+token exigidos nas rotas); pipeline CI permanece válido.
- Dependências
  - Libs “latest” (`@google/genai`, `jspdf`, `jspdf-autotable`) (`package.json:27`, `package.json:37–38`).
  - Segredos: `JWT_SECRET` default fraco; `.env.local` só com `GEMINI_API_KEY` (`server/server.mjs:21`, `.env.local:1`).

Ate aquiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii

### Frontend
- Proteção de rotas por token e políticas por-tenant (`src/AppRouter.tsx:29–41`, `src/config/policies.ts:27–55`).
- Telemetria de passos/erros com `reportId` do lado servidor (`App.tsx:365–377`, `App.tsx:573–579`, `App.tsx:609–617`).
- Gravação de voz e envio `audio/webm` (compatibilidade Safari limitada) (`App.tsx:215–325`).
- PDFs local/servidor com compressão de imagens (`App.tsx:745–1032`, `App.tsx:1034–1063`).
- Imports mistos (`./src/...`) e alias `@` não utilizado consistentemente (`vite.config.ts:23–27`, `App.tsx`).

## Arquitetura e Organização
- Estrutura simples SPA + API, sem banco; logs/catálogos em arquivos locais por-tenant.
- Proxy de dev para `http://localhost:4000` (`vite.config.ts:12–17`); produção exige CORS/domínios e servidor de SPA (Nginx/CloudFront).
- `App.tsx` concentra toda a jornada; recomenda-se modularizar etapas, utilitários e telemetria.

## Performance e Escalabilidade
- Limite de JSON `10mb` (`server/server.mjs:16`); sem rate-limit/quota para IA/PDF.
- Geração de PDF em memória pode crescer com evidências; considerar streaming/capping.
- Catálogos lidos a cada requisição sem cache.
- Logs em arquivo causam contenção/risco de corrupção com múltiplos usuários/instâncias.

## Segurança e Controle de Acesso
- 🔴 CORS amplo; bypass de autenticação em dev/test; confiança em `x-tenant-id`.
- 🔴 Senhas em claro; sem hash/salt; `tenantId` igual ao `username`.
- 🔴 `JWT_SECRET` fraco e reutilizado para HMAC; separar segredos.
- 🟡 Rate limiting/quotas por-tenant em `/api/extract` e `/api/pdf`.
- 🟡 Validação de schema e sanitização robusta; quotas e timeouts para IA.
- 🟡 Persistência em banco com ACL por-tenant para logs/catálogos.

## Manutenibilidade e Padrões de Código
- Typecheck, lint e testes passam (localmente executado).
- Componentização: extrair etapas de `App.tsx` e padronizar alias `@`.
- Dependências: evitar “latest”; pin de versões e política de atualização.

## Análise de UX/UI
- Clareza dos fluxos
  - Etapas visíveis na topbar com “Voltar/Avançar” (`App.tsx:2269–2324`).
  - Feedback “Processando…” no upload/voz ok (`App.tsx:1098–1105`); falta skeleton nos catálogos e erros mais contextuais (`App.tsx:427–459`).
- Facilidade de uso
  - Assinaturas e revisão com política de amostragem clara (`App.tsx:2105–2264`).
  - Campo de frequência “Outro” com UI adequada (chips/input) (`App.tsx:1891–1939`).
  - Seleção de ramo dependente de `ramos.json`; adicionar busca/autocomplete (`App.tsx:1629–1651`).
- Consistência visual
  - Tokens Tailwind bem definidos (`tailwind.config.js`). Muito uso de texto branco sobre fundo translúcido; reforçar contraste AA/AAA (`src/components/Card.tsx:10–17`).
  - Estados de foco em botões e chips; padronizar nos grids.
- Acessibilidade
  - Labels, foco e `aria` ainda precisam evolução nos controles de seleção; melhorar alt/texto de ícones.

## Análise de Negócio
- Proposta
  - Automação do levantamento de riscos e geração de laudo com evidências e assinaturas.
- Adequação ao público-alvo
  - Fluxo guiado e checklist inteligente por ramo; voz agiliza coleta; PDF atende exigências corporativas.
- Riscos Operacionais
  - Dependência de IA (extração), microfone/navegador; logs locais não auditáveis em escala; sem quotas/billing.
- Suporte
  - Permissões de microfone/arquivos, compatibilidade `webm`, imagens grandes, entendimento das políticas de assinatura — requer onboarding e FAQs.

## Análise Operacional
- Preparação para produção
  - `helmet`, healthcheck presentes; falta rate-limit, CORS restrito e persistência durável.
  - Variáveis: `JWT_SECRET`, `REPORT_HMAC_SECRET`, `SENTRY_DSN_BACKEND`, `VITE_SENTRY_DSN`, `GEMINI_API_KEY`, origem CORS, `SENTRY_TRACES_SAMPLE_RATE`.
- Logs, monitoramento e erros
  - Sentry client/server; adicionar breadcrumbs e correlação por `reportId` em fluxo completo.
  - Métricas: expandir para latência por etapa, erros de IA, p95/p99.
- Backup e recuperação
  - Definir base durável, retenção e rotação de logs/catálogos; evitar arquivos locais.
- Documentação mínima
  - Runbook: variáveis, deploy, reset de senha, política de assinatura, limites de upload, navegadores suportados, verificação hash/assinatura PDF.

## Problemas Encontrados e Sugestões

### 🔴 Crítico (corrigir antes de lançar)
- CORS amplo (`server/server.mjs:16–19`).
  - Restringir `cors({ origin: ['https://app.seudominio.com'] })`; exigir `Authorization` e `x-tenant-id` coerente.
- Credenciais/tenant:
  - Senhas sem hash e `tenantId=username` (`server/server.mjs:71–80`).
  - Usar DB/IdP, hash com bcrypt/argon2, associação formal de tenant.
- Logs/catálogos em arquivos locais:
  - Migrar para banco (Postgres/Mongo), rotação, concorrência e auditoria por-tenant.
- Segredos:
  - `JWT_SECRET` forte e separado de `REPORT_HMAC_SECRET` (`server/server.mjs:164–165`).

### 🟡 Importante (recomendado antes ou logo após)
- Rate limiting e quotas por-tenant em `/api/extract` e `/api/pdf`.
- Pin de versões estáveis; evitar “latest” (`package.json:27`, `package.json:37–38`).
- Cache de catálogos por-tenant; validação e limitação de imagens/evidências.
- Modularizar `App.tsx`; padronizar alias/imports.
- Onboarding, skeletons e mensagens de erro contextual em catálogos e voz.

### 🟢 Evolutivo (pós-lançamento)
- Internacionalização completa e acessibilidade AA/AAA (chips, grids, ícones).
- OpenTelemetry/Prometheus; dashboards de latência/erros.
- PDF streaming e seções opcionais de evidências.

## Checklist de Pré-Lançamento

### Pronto
- Proteção de rotas e políticas dinâmicas (`src/AppRouter.tsx:29–41`, `src/config/policies.ts:27–55`).
- Telemetria de passos/erros (`App.tsx:365–377`, `App.tsx:573–579`, `App.tsx:609–617`).
- Geração de PDF local/servidor com auditoria (`App.tsx:745–1063`, `server/server.mjs:158–207`).
- Testes e CI operando (`src/__tests__/*`, `.github/workflows/ci.yml:21–30`).
- Autenticação/RBAC endurecidos (JWT obrigatório; tenant verificado; senhas hash; HMAC separado).

### Ajustar antes do launch
- 🔴 CORS; segredos fortes (definir valores de produção).
- 🔴 Persistência durável de logs/catálogos com rotação/ACL.
- 🟡 Rate limit, validação de schema e quotas IA/PDF.
- 🟡 Pin de versões e imports padronizados.
- 🟡 Variáveis de ambiente, pipeline de deploy e observabilidade.

### Pós-lançamento
- 🟢 UX: autocomplete de ramos, skeletons, empty states e onboarding voz.
- 🟢 A11y e i18n completa.
- 🟢 Modularização do frontend e cache/CDN de catálogos.

## Ações Práticas Recomendadas
- Segurança
  - Configurar `JWT_SECRET`, `REPORT_HMAC_SECRET`, `SENTRY_DSN_BACKEND`, `VITE_SENTRY_DSN`; restringir CORS; `NODE_ENV=production`.
  - Rate limit (`express-rate-limit`), validação forte (Zod/Yup), timeouts e quotas por-tenant.
- Persistência
  - Introduzir banco e modelos: `audit_logs`, `ops_events`, `catalogs_{tenant}`; cache LRU e rotação.
- Observabilidade
  - Logs estruturados (`pino`), correlação por `reportId`, dashboards de `errorsCount` e `avgTimePerStep` (`server/server.mjs:395–431`).
- UX/UI
  - Contraste/foco; autocomplete de ramo; skeletons durante `fetch`; mensagens de erro contextual.
- Operação
  - Runbook com limites de upload, navegadores suportados (MediaRecorder/WebM), plano de backup e verificação hash/assinatura PDF.

## Referências de Código
- Autenticação (middleware): `server/server.mjs:41–69`
- Login/token: `server/server.mjs:71–80`
- Extração IA: `server/server.mjs:82–145`
- PDF e auditoria: `server/server.mjs:147–207`
- Catálogos: `server/server.mjs:296–326`
- Métricas operacionais: `server/server.mjs:395–431`
- Proteção de rotas/políticas: `src/AppRouter.tsx:29–41`, `src/config/policies.ts:27–55`
- Telemetria frontend: `App.tsx:365–377`, `App.tsx:573–579`, `App.tsx:609–617`

## Validação Técnica
- Execuções locais bem-sucedidas:
  - `npm run typecheck`, `npm run lint`, `npm test` com sucesso.
  - Dev servers ativos em `http://localhost:3000` (proxy) e `http://localhost:4000` (backend).

## Próximos Passos
- Endurecer segurança (CORS, auth, segredos) e mover persistência para DB antes do lançamento.
- Preparar configuração de ambiente e pipeline de deploy com observabilidade e limites.
- Planejar melhorias UX/UI e acessibilidade para pós‑lançamento com backlog claro.
