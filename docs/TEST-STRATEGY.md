# ESTRATEGIA DE TESTES - NETOINFO

Atualizado em: 01/12/2026

## Camadas
1. Compilacao: API, agente Windows e Web.
2. Testes unitarios: regras de dominio, validacao, contratos e autorizacao.
3. Testes de integracao: API HTTP, Identity, CSRF, autorizacao e persistencia em PostgreSQL isolado.
4. Testes de interface: fluxos Web e Mobile, estados de carregamento/erro/vazio e acessibilidade.
5. Testes do agente: inventario somente leitura, argumentos invalidos, timeout, cancelamento e ausencia de efeitos colaterais.
6. Seguranca: dependencias vulneraveis, secrets, permissoes, input validation e regressao.
7. Homologacao: Windows 10/11 em ambientes suportados, com e sem Internet quando aplicavel.

## Regras de banco
- Testes unitarios nao devem depender do banco local.
- Testes de integracao devem provisionar banco exclusivo, com nome e credenciais de teste.
- Preferir servico efemero de PostgreSQL no CI.
- Nunca executar migrations de teste contra `netoinfo` local.
- Nao copiar dados reais para testes.

## Portoes de qualidade
- API: `dotnet build` e `dotnet test`.
- Agente: `dotnet build`; testes dedicados serao obrigatorios quando o projeto de testes for criado.
- Web: `npm ci` e `npm run build`.
- Mobile: `npm ci`, Expo Doctor e exportacao Expo.
- Git: `git diff --check`.
- Seguranca: auditoria NuGet/npm e verificacao de secrets antes de releases.

## Estado inicial conhecido
- API: 40 testes unitarios aprovados em 30/11/2026.
- Agente Windows: build Release aprovado em 01/12/2026; projeto de testes especifico ainda nao identificado.
- Web: build de producao aprovado em 30/11/2026.
- Mobile: exportacao Android Expo aprovada em 01/12/2026; teste em dispositivo/emulador pendente.
- PostgreSQL: migration inicial aplicada no banco local; integracao funcional autenticada/CRUD ainda pendente.

## Relatorios
O runner `scripts/quality/Invoke-NetoInfoQuality.ps1` grava relatorios Markdown, JSON e logs em `%LOCALAPPDATA%\NetoInfo\quality-reports`, fora do repositorio.
