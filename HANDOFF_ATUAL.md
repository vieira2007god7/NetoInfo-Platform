### HANDOFF DE RETOMADA - NETOINFO PLATAFORMA
- **Atualizado em:** 2026-12-11 10:37:07 -03:00
- **Repositorio:** C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma
- **Remoto / Branch / Commit:** origin/develop -> develop @ 79d1d1d (79d1d1d8c6030b125cc4fe686825873edbf145dc)
- **Banco de producao:** netoinfo (PROIBIDO alterar/testar destrutivamente; PROD_DB_TOUCHED=False)
- **Banco de testes isolado:** netoinfo_test (PostgreSQL 17.12 local; SHA-256 dump validado: D76B66D6E3836306E2F3D05BD4F91D998E1C553B3996693EF8996310F1E3B146)
- **Ultimos avancos registrados:**
  - Registro de status e proximos passos para verify-targets, status-snapshot e handoff f551d30 (commit 79d1d1d).
  - Handoff atualizado em HANDOFF_ATUAL.md e validado com scripts/verify-targets.ps1 (commit f551d30).
  - Script de snapshot de status (scripts/status-snapshot.ps1) na branch develop (commit fc99b34).
  - Script direcionado de verificacao de builds (scripts/verify-targets.ps1) na branch develop (commit 7fb1b0d).
- **Credenciais de teste:** via DPAPI em %LOCALAPPDATA%\NetoInfo (usuario netoinfo_test_app), carregadas apenas em memoria via NETOINFO_TEST_CONNECTION; nunca expor segredos no repositorio.
- **Escopo estrito:** apenas o monorepo NetoInfo_Plataforma (API .NET 10, Web React/Vite, Mobile Expo, Agent C#/.NET 10, docs e testes).

#### Como retomar em outra conta ou IA
1. Garantir branch develop limpa e sincronizada (git status -s, git checkout develop, git pull origin develop).
2. Ler HANDOFF_ATUAL.md, docs/PROJECT-STATUS.md e docs/NEXT-STEPS.md.
3. Se for rodar testes com banco, carregar a senha DPAPI de netoinfo_test_app em memoria e definir NETOINFO_TEST_CONNECTION apontando exclusivamente para Database=netoinfo_test.
4. Continuar a partir do commit 79d1d1d na branch develop.