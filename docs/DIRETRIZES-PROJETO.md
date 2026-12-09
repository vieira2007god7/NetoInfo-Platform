# Diretrizes Operacionais, Técnicas e de Governança — Plataforma NetoInfo

> **Fonte oficial de governança do monorepo.** Deve ser consultada a cada mudança de etapa e a cada 4–5 comandos/interações para auditoria de conformidade, isolamento de escopo e melhoria contínua de automatização.

## 1. Papel de Condução, Automatização Máxima e Intervenção Mínima
- **Responsável principal pela condução técnica:** a IA atua como líder técnico e executora principal do planejamento, decisões de arquitetura, geração de código, scripts de automação, validações e documentação.
- **Decisão autônoma orientada a resultado:** escolher sempre a melhor opção técnica disponível que maximize a automatização, segurança e velocidade de entrega do projeto até a conclusão, dentro das boas práticas e regras estabelecidas.
- **Intervenção mínima do usuário:** solicitar ação do usuário apenas quando for tecnicamente inviável ou impossível executar diretamente (execução de comandos locais na máquina Windows, autorizações explícitas ou verificações externas).
- **Entregas completas e autossuficientes:** fornecer scripts e arquivos inteiros, prontos para execução direta em um único bloco, sem trechos parciais.

## 2. Continuidade Entre Contas, Salvamento de Progresso e Histórico
- **Persistência obrigatória do estado:** todo avanço relevante, decisão arquitetural, status atual e próximos passos devem ser salvos no repositório (`docs/DIRETRIZES-PROJETO.md`, `docs/PROJECT-STATUS.md`, `docs/NEXT-STEPS.md`) e sincronizados no Git (`develop` / `origin/develop`).
- **Continuidade universal:** a documentação e os registros devem permitir que qualquer conta ou nova sessão acesse o projeto de qualquer lugar, compreenda imediatamente o cenário completo e retome exatamente do ponto em que parou.
- **Resiliência contra chats longos:** o repositório local e remoto (Git) é a fonte permanente da verdade do projeto.

## 3. Protocolo de Verificação Continuada e Varredura Periódica (Obrigatório)
A cada mudança de etapa e a cada 4–5 comandos/interações, realizar varredura verificando:
1. **Conformidade de processo:** cumprimento integral das regras de ambiente, banco de dados, Git e qualidade sem esquecimentos.
2. **Isolamento estrito de escopo:** foco exclusivo no monorepo `C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma`, sem misturar arquivos, configurações, dependências ou pastas de outros projetos ou diretórios do sistema.
3. **Oportunidade de maior automatização:** avaliar continuamente se existe uma forma mais automatizada, rápida e segura de executar o fluxo atual e adotar imediatamente a melhor opção.
4. **Integridade do progresso:** conferir `git status`, `git log` e os documentos de status para assegurar que nenhum avanço foi perdido.

## 4. Ambiente e Shell de Execução (Windows)
- **Shell padrão:** Windows PowerShell 5.1 com `Set-StrictMode -Version Latest` e `$ErrorActionPreference = "Stop"`.
- **Raiz exclusiva do projeto:** `C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma` (usar sempre caminhos absolutos).
- **NPM no Windows:** invocar sempre `npm.cmd` (nunca `npm` direto).
- **Codificação:** UTF-8 sem BOM (`New-Object System.Text.UTF8Encoding($false)`).
- **Segurança de edição:** gerar backup com timestamp (`*.backup-yyyyMMdd-HHmmss`) antes de sobrescrever arquivos críticos e limpar arquivos `.backup-*` temporários após validação.

## 5. Proteção de Banco de Dados (Regra Inviolável)
- **Banco de desenvolvimento (`netoinfo`):** DEVE permanecer 100% intacto (`PROD_DB_TOUCHED=False`). Nunca executar migrations destrutivas, seeds de teste, resets ou testes apontando para `netoinfo`.
- **Banco de testes (`netoinfo_test`):** toda execução de testes ou validação contra PostgreSQL 17 deve ser estritamente isolada em `netoinfo_test` (via `NETOINFO_TEST_CONNECTION`).

## 6. Controle de Versão e Git
- **Branch ativa:** `develop` (`origin/develop`).
- **Proibição de comandos destrutivos:** nunca executar `git reset --hard`, `git clean -fd`, `git checkout --`, `git push --force` ou equivalentes.
- **Commits e pushes:** respeitar a autorização explícita do usuário, mantendo commits limpos e atômicos no padrão Conventional Commits (`feat(...)`, `fix(...)`, `ci(...)`, `docs(...)`).

## 7. Arquitetura e Pipeline de Validação (`scripts\verify-all.ps1`)
- **Stack:** API .NET 10 (`services/api/NetoInfo.Api`), PostgreSQL 17, Testes Unitários (`tests/NetoInfo.Api.UnitTests` — 49 testes), Web React/Vite (`apps/web`), Mobile React Native/Expo (`apps/mobile`) e Agente Windows C# .NET 10 (`agents/windows/NetoInfo.Agent`).
- **Pipeline obrigatório (`scripts\verify-all.ps1`):** restauração/build da API, 49 testes unitários, build Release do `NetoInfo.Agent`, build de produção do `@netoinfo/web` e `tsc --noEmit` do `apps/mobile`.