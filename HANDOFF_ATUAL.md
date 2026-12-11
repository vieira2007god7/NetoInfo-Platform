### HANDOFF DE RETOMADA - NETOINFO PLATAFORMA
- **Atualizado em:** 2026-12-11 11:36:31 -03:00
- **Repositorio:** C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma
- **Remoto / Branch / Commit:** origin/develop -> develop @ 92a4801 (92a48018b6fc11224d02ef87e95a08860494fdbd)
- **Banco de producao:** netoinfo (PROIBIDO alterar/testar destrutivamente; PROD_DB_TOUCHED=False)
- **Banco de testes isolado:** netoinfo_test (PostgreSQL 17.12 local; SHA-256 dump validado: D76B66D6E3836306E2F3D05BD4F91D998E1C553B3996693EF8996310F1E3B146)
- **Ultimos avancos registrados:**
  - Consolidacao documental do bloco em docs/PROJECT-STATUS.md e docs/NEXT-STEPS.md (commit 92a4801).
  - Resumo de inventario e alternancia Ocultar/Inspecionar JSON no painel de OS da Web (commit b82b439).
  - Tratamento de JsonException e normalizacao UTC de collectedAtUtc no Agente Windows (commit 3716238).
  - Reset de quantidade ("1") e valor unitario ("0") apos adicionar item na OS no Mobile (commit 1fab550).
- **Credenciais de teste:** via DPAPI em %LOCALAPPDATA%\NetoInfo (usuario netoinfo_test_app), carregadas apenas em memoria via NETOINFO_TEST_CONNECTION; nunca expor segredos no repositorio.
- **Escopo estrito:** apenas o monorepo NetoInfo_Plataforma (API .NET 10, Web React/Vite, Mobile Expo, Agent C#/.NET 10, docs e testes).

#### Como retomar em outra conta ou IA
1. Garantir branch develop limpa e sincronizada (git status -s, git checkout develop, git pull origin develop).
2. Ler HANDOFF_ATUAL.md, docs/PROJECT-STATUS.md e docs/NEXT-STEPS.md.
3. Se for rodar testes com banco, carregar a senha DPAPI de netoinfo_test_app em memoria e definir NETOINFO_TEST_CONNECTION apontando exclusivamente para Database=netoinfo_test.
4. Continuar a partir do commit 92a4801 na branch develop.