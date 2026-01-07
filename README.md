# Checklist Inteligente

O **Checklist Inteligente** é uma aplicação web moderna desenvolvida para otimizar a criação e gestão de Relatórios de Levantamento de Perigos e Riscos. Utilizando Inteligência Artificial (Google Gemini), o sistema automatiza a extração de dados de documentos, gerencia catálogos de perigos e controles, e gera relatórios em PDF com assinatura digital.

## 🚀 Funcionalidades Principais

- **Autenticação Segura**: Login com JWT e controle de acesso baseado em funções (Admin, Técnico, Auditor).
- **Extração via IA**: Upload de imagens/documentos para extração automática de dados da empresa, setores e funcionários usando Google Gemini 1.5 Flash.
- **Gestão de Catálogos**: Catálogos padronizados de Perigos (Hazards) e Controles (Controls).
- **Geração de Relatórios**: Criação automática de PDFs detalhados com:
  - Dados da empresa e setores.
  - Perigos identificados e controles sugeridos.
  - Assinaturas digitais (Técnico e Trabalhadores).
  - Hash de verificação e logs de auditoria.
- **Auditoria e Logs**: Rastreamento completo de operações e acessos para conformidade.
- **Multi-Tenant**: Suporte a múltiplos inquilinos (tenants) com políticas personalizadas.

## 🛠️ Tecnologias Utilizadas

### Frontend
- **React 18** + **Vite**: Performance e desenvolvimento ágil.
- **TypeScript**: Segurança de tipagem.
- **Tailwind CSS**: Estilização moderna e responsiva.
- **Zustand**: Gerenciamento de estado leve.
- **Lucide React**: Ícones elegantes.
- **React Router**: Navegação SPA.

### Backend
- **Node.js** + **Express**: API robusta e escalável.
- **Google GenAI SDK**: Integração com Gemini 1.5.
- **PDFKit**: Geração programática de PDFs.
- **JWT**: Autenticação segura.
- **Sentry**: Monitoramento de erros (opcional).

## 📦 Instalação e Execução Local

### Pré-requisitos
- Node.js (versão 18 ou superior)
- NPM (Gerenciador de pacotes)

### Passo a Passo

1.  **Clone o repositório**:
    ```bash
    git clone https://github.com/jpcl10/checklist-inteligente1.git
    cd checklist-inteligente
    ```

2.  **Instale as dependências**:
    ```bash
    npm install
    ```

3.  **Configure as Variáveis de Ambiente**:
    Crie um arquivo `.env` na raiz do projeto (copie de `.env.example` se existir) e defina:
    ```env
    # Obrigatório para extração de dados
    GEMINI_API_KEY=sua_chave_aqui
    
    # Segurança (Em produção, use valores longos e aleatórios)
    JWT_SECRET=segredo_desenvolvimento
    
    # Opcional
    PORT=4000
    NODE_ENV=development
    ```

4.  **Execute o Servidor e o Frontend**:
    Em terminais separados:
    
    *Frontend (Vite)*:
    ```bash
    npm run dev
    ```
    
    *Backend (API)*:
    ```bash
    npm run server
    ```
    
    Ou para produção (Build + Server):
    ```bash
    npm run build
    npm start
    ```

5.  **Acesse**:
    Abra `http://localhost:5173` no seu navegador.

## 🚢 Deploy

Consulte o arquivo [DEPLOY.md](./DEPLOY.md) para instruções detalhadas sobre como implantar no **Easypanel**, Docker ou VPS Manual.

### Deploy Rápido (Docker)
O projeto inclui `Dockerfile` e `docker-compose.yml`.
```bash
docker-compose up -d --build
```

## 🔒 Usuários Padrão (Desenvolvimento)

| Usuário | Senha (Padrão) | Função |
| :--- | :--- | :--- |
| `admin` | *(verifique `server.mjs`)* | Admin |
| `tecnico` | *(verifique `server.mjs`)* | Técnico |
| `auditor` | *(verifique `server.mjs`)* | Auditor |

> **Nota**: Em produção, altere as credenciais no arquivo `server/server.mjs` ou configure um banco de dados externo.

## 📄 Licença

Este projeto é privado e proprietário.
