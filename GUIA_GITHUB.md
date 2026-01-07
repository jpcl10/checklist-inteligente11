# Guia: Como Subir seu Projeto para o GitHub

Este guia vai te ajudar a colocar o **Checklist Inteligente** no GitHub, passo a passo, mesmo que você nunca tenha feito isso antes.

## 1. Instalar o Git (Se não tiver)

Como seu terminal mostrou que o comando `git` não foi encontrado, você precisa instalá-lo:

1.  Acesse: [git-scm.com/downloads](https://git-scm.com/downloads)
2.  Baixe a versão para **Windows**.
3.  Instale (pode ir clicando em "Next" em tudo, as opções padrão são ótimas).
4.  **Importante**: Após instalar, feche e abra seu terminal (ou VS Code) novamente para ele reconhecer o comando.

## 2. Configurar o Git (Apenas na primeira vez)

Abra seu terminal (PowerShell ou CMD) e rode esses comandos, trocando pelos seus dados:

```bash
git config --global user.name "Seu Nome"
git config --global user.email "seu.email@exemplo.com"
```

## 3. Criar o Repositório no GitHub

1.  Entre na sua conta no [GitHub](https://github.com).
2.  Clique no **+** (canto superior direito) -> **New repository**.
3.  **Repository name**: Digite `checklist-inteligente` (ou o nome que preferir).
4.  **Public/Private**: Escolha **Private** (Recomendado para projetos da empresa/pessoais) ou Public.
5.  **Não marque** as opções "Add a README", ".gitignore" ou "License" (pois já temos esses arquivos no projeto).
6.  Clique em **Create repository**.

## 4. Enviar o Código (Do seu PC para o GitHub)

Agora, volte para a pasta do seu projeto no seu computador.
Abra o terminal **dentro da pasta do projeto** e rode os comandos abaixo, um por um:

```bash
# 1. Iniciar o repositório local
git init

# 2. Adicionar todos os arquivos
git add .

# 3. Salvar a primeira versão (commit)
git commit -m "Versão inicial: App pronto para deploy"

# 4. Definir a branch principal como 'main'
git branch -M main

# 5. Conectar com o GitHub
# COPIE o comando que o GitHub te mostrou na página do repositório criado.
# Será algo parecido com:
git remote add origin https://github.com/jpcl10/checklist-inteligente1.git
https://github.com/jpcl10/checklist-inteligente.git
https://github.com/jpcl10/checklist-inteligente1.git
# 6. Enviar os arquivos
git push -u origin main
```

> **Atenção no Login**: Ao rodar o último comando (`git push`), uma janela deve abrir pedindo para você fazer login no GitHub. Basta autorizar.

## 5. Próximos Passos (Easypanel)

Agora que o código está no GitHub:

1.  Vá no seu **Easypanel**.
2.  Crie o App.
3.  Em **Source**, coloque o link do repositório (ex: `https://github.com/jpcl10/checklist-inteligente1.git`).
4.  Se o repositório for **Privado**, você precisará gerar um "Token" no GitHub ou conectar sua conta do GitHub ao Easypanel (geralmente ele pede isso na hora).

---

## Dicas Úteis

- **Atualizações**: Sempre que alterar algo no código:
    ```bash
    git add .
    git commit -m "Descreva o que mudou"
    git push
    ```
- **Segurança**: O arquivo `.env` (onde ficam suas senhas) **NÃO** vai para o GitHub (configuramos isso no `.gitignore`). Isso é correto e seguro. Você deve colocar essas senhas direto no painel do Easypanel (Variáveis de Ambiente).
