### HANDOFF DE RETOMADA - NETOINFO PLATAFORMA
* **Atualizado em:** 2026-12-08 10:51:28 -03:00
* **Repositorio:** C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma
* **Remoto / Branch / Commit:** origin/develop -> develop @ cbc0a11 (cbc0a113c0e808b7115f187a362a6d29092ec022)
* **Banco de producao:** netoinfo (PROIBIDO alterar/testar destrutivamente; PROD_DB_TOUCHED=False)
* **Banco de testes isolado:** netoinfo_test (PostgreSQL 17.12 local; SHA-256 dump validado: D76B66D6E3836306E2F3D05BD4F91D998E1C553B3996693EF8996310F1E3B146)
* **Ultimos avancos validados:**
  - Cobertura de 404 para ID inexistente em GET /api/v1/inventories/{id:guid} (86e904e) e em GET /api/v1/work-orders/{id:guid}/inventories (c4b9e98).
  - Cobertura de acesso sem sessao em GET /api/v1/inventories/{id} (4bce8bd) e cliente ativo nos testes E2E (e2bb64f).
  - Suites verdes em Release: NetoInfo.Api.Tests, NetoInfo.Api.UnitTests (49/49), NetoInfo.Agent (build Release), @netoinfo/web (tsc -b && vite build) e apps\mobile (tsc --noEmit).
* **Credenciais de teste:** via DPAPI em %LOCALAPPDATA%\NetoInfo (usuario netoinfo_test_app), carregadas apenas em memoria via NETOINFO_TEST_CONNECTION; nunca expor segredos no repositorio.
* **Escopo estrito:** apenas o monorepo NetoInfo_Plataforma (API .NET 10, Web React/Vite, Mobile Expo, Agent C#/.NET 10, docs e testes). Ignorar scripts/portas legadas fora do monorepo.

#### Como retomar em outra conta ou IA
1. Garantir branch develop limpa e sincronizada (git status -s, git checkout develop, git pull origin develop).
2. Ler HANDOFF_ATUAL.md, docs/PROJECT-STATUS.md e docs/NEXT-STEPS.md.
3. Se for rodar testes com banco, carregar a senha DPAPI de 
etoinfo_test_app em memoria e definir NETOINFO_TEST_CONNECTION apontando exclusivamente para Database=netoinfo_test.
4. Continuar a partir do commit $headShort na branch develop.