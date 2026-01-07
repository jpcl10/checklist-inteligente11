# Guia de Implantação (Deployment)

Este guia cobre as opções de deployment do **Checklist Inteligente**, incluindo Easypanel (Docker) e VPS Manual.

## Opção 1: Easypanel (Recomendado)

O Easypanel é um painel de controle moderno para VPS que simplifica o uso de Docker.

### 1. Pré-requisitos
- Uma VPS com Easypanel instalado.
  > Se ainda não instalou, rode na VPS: `curl -sSL https://get.easypanel.io | sh`
- Acesso ao painel do Easypanel.

### 2. Criar o Projeto
1. No Easypanel, crie um novo **Project** (ex: `Checklist`).
2. Dentro do projeto, clique em **Add Service** -> **App**.

### 3. Configurar a Fonte (Source)
- **Source**: Github (ou outro Git).
- **Repository**: Insira a URL do seu repositório (ex: `usuario/checklist-inteligente`).
- **Branch**: `main` (ou a branch que deseja usar).
- **Build Method**: `Dockerfile` (O Easypanel detectará automaticamente o `Dockerfile` na raiz).

### 4. Environment Variables (Variáveis de Ambiente)
Na aba **Environment**, adicione:

```env
NODE_ENV=production
PORT=4000
JWT_SECRET=sua_chave_secreta_super_segura_aqui
GEMINI_API_KEY=sua_api_key_do_google_gemini
STORAGE_DIR=/app/storage
```
> **Nota**: Gere uma `JWT_SECRET` longa e aleatória.

### 5. Persistência de Dados (Volumes)
Para não perder os logs e dados ao atualizar o app, configure um volume.
Na aba **Mounts** (ou Volumes):

- **Type**: Volume (ou Bind Mount)
- **Mount Path**: `/app/storage`
- **Name**: `checklist-data` (ou qualquer nome para o volume)

Isso garantirá que os arquivos em `/app/storage` (logs, catálogos personalizados) sejam mantidos.

### 6. Domínios
Na aba **Domains**, configure seu domínio (ex: `app.seudominio.com`). O Easypanel cuidará do SSL (HTTPS) automaticamente.

### 7. Deploy
Clique em **Deploy**. O Easypanel irá construir a imagem Docker e iniciar o serviço.

---

## Opção 2: VPS Manual (Ubuntu/Debian)

### 1. Pré-requisitos
- **Node.js** (v18+)
- **NPM**
- **PM2**
- **Nginx**

### 2. Instalação
```bash
# Clone o repo
git clone <seu-repo>
cd checklist-inteligente

# Instale dependências
npm install

# Build
npm run build
```

### 3. Configuração (.env)
Crie o arquivo `.env`:
```bash
cp .env.example .env
nano .env
```
Defina `NODE_ENV=production` e suas chaves secretas.

### 4. Execução (PM2)
```bash
pm2 start server/server.mjs --name checklist
pm2 save
pm2 startup
```

### 5. Proxy Reverso (Nginx)
Configure o Nginx para redirecionar o tráfego da porta 80/443 para `localhost:4000`.

---

## Observações Importantes

- **Segurança**: Altere as senhas dos usuários `admin`, `tecnico`, `auditor` no arquivo `server/server.mjs` ou implemente um banco de dados real.
- **Backups**: Faça backups regulares da pasta de dados (`/app/storage` no Docker ou `server/` no manual).
