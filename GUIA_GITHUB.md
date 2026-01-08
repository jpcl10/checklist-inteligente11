# Guia de Publicação no GitHub

Este guia passo a passo ajudará você a enviar seu projeto "Checklist Inteligente" para o GitHub.

## Pré-requisitos

1.  Ter o **Git** instalado no seu computador.
2.  Ter uma conta no **GitHub**.

## Passo 1: Criar um Repositório no GitHub

1.  Acesse [github.com/new](https://github.com/new).
2.  No campo **Repository name**, digite um nome para o projeto (ex: `checklist-inteligente-ia`).
3.  Escolha se o repositório será **Public** (público) ou **Private** (privado).
4.  **Não** marque as opções de "Initialize this repository with..." (README, .gitignore, etc), pois já temos isso localmente.
5.  Clique em **Create repository**.

## Passo 2: Inicializar o Git no Projeto (Se ainda não fez)

Abra o terminal na pasta do projeto (`c:\Users\João Pedro\Downloads\checklist-inteligente (2)`) e execute os comandos abaixo, um por um:

```bash
# Inicializa o repositório git local
git init

# Adiciona todos os arquivos ao controle de versão
git add .

# Cria o primeiro commit (salva o estado atual)
git commit -m "Primeiro commit: Estrutura inicial e layout responsivo"
```

## Passo 3: Conectar com o GitHub

Copie o link do repositório que você criou no Passo 1 (algo como `https://github.com/SEU_USUARIO/checklist-inteligente-ia.git`) e use no comando abaixo:

```bash
# Renomeia a branch principal para 'main' (padrão atual)
git branch -M main

# Adiciona o repositório remoto (SUBSTITUA A URL PELA SUA)
git remote add origin https://github.com/SEU_USUARIO/checklist-inteligente-ia.git

# Envia os arquivos para o GitHub
git push -u origin main
```

## Passo 4: Atualizações Futuras

Sempre que você fizer alterações no código e quiser salvar no GitHub:

```bash
git add .
git commit -m "Descrição do que você mudou"
git push
```

## Resolução de Problemas Comuns

-   **Erro de Permissão:** Se pedir senha, use seu **Token de Acesso Pessoal** (Settings -> Developer settings -> Personal access tokens) em vez da senha da conta, se estiver usando HTTPS.
-   **Erro "remote origin already exists":** Significa que já existe um link remoto. Use `git remote set-url origin NOVA_URL` para corrigir se necessário.

---

**Dica:** O arquivo `.gitignore` já está configurado para não enviar pastas pesadas como `node_modules` ou arquivos sensíveis como `.env`.
