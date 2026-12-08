### HANDOFF DE RETOMADA - NETOINFO PLATAFORMA
* **Atualizado em:** 2026-12-08 11:02:42 -03:00
* **Repositorio:** C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma
* **Remoto / Branch / Commit:** origin/develop -> develop @ 5a0e5d0 (5a0e5d041514c6ff67741595b60cedb9ae046966)
* **Banco de producao:** netoinfo (PROIBIDO alterar/testar destrutivamente; PROD_DB_TOUCHED=False)
* **Banco de testes isolado:** netoinfo_test (PostgreSQL 17.12 local; SHA-256 dump validado: D76B66D6E3836306E2F3D05BD4F91D998E1C553B3996693EF8996310F1E3B146)
* **Ultimos avancos validados:**
  - Cobertura de 200 OK em GET /api/v1/inventories/{id:guid} para inventario existente criado via POST (5a0e5d0) e em GET /api/v1/equipment/{id:guid}/inventories para equipamento existente (fca1e8d).
  - Cobertura de 200 OK em GET /api/v1/work-orders/{id:guid}/inventories para ordem existente (703feb8) e 404 para IDs inexistentes nos endpoints de inventario/ordem/equipamento (b264d43, 86e904e, c4b9e98).
  - Suites verdes em Release: NetoInfo.Api.Tests, NetoInfo.Api.UnitTests (49/49), NetoInfo.Agent (build Release), @netoinfo/web (tsc -b && vite build) e apps\mobile (tsc --noEmit).
* **Credenciais de teste:** via DPAPI em %LOCALAPPDATA%\NetoInfo (usuario netoinfo_test_app), carregadas apenas em memoria via NETOINFO_TEST_CONNECTION; nunca expor segredos no repositorio.
* **Escopo estrito:** apenas o monorepo NetoInfo_Plataforma (API .NET 10, Web React/Vite, Mobile Expo, Agent C#/.NET 10, docs e testes). Ignorar scripts/portas legadas fora do monorepo.

#### Como retomar em outra conta ou IA
1. Garantir branch develop limpa e sincronizada (git status -s, git checkout develop, git pull origin develop).
2. Ler HANDOFF_ATUAL.md, docs/PROJECT-STATUS.md e docs/NEXT-STEPS.md.
3. Se for rodar testes com banco, carregar a senha DPAPI de 
etoinfo_test_app em memoria e definir NETOINFO_TEST_CONNECTION apontando exclusivamente para Database=netoinfo_test.
4. Continuar a partir do commit $headShort na branch develop.