### HANDOFF DE RETOMADA - NETOINFO PLATAFORMA
- **Atualizado em:** 2026-12-11 10:45:24 -03:00
- **Repositorio:** C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma
- **Remoto / Branch / Commit:** origin/develop -> develop @ 9b821d9 (9b821d9e344bf3bfa8c8450ad5553a37a797b4ad)
- **Banco de producao:** netoinfo (PROIBIDO alterar/testar destrutivamente; PROD_DB_TOUCHED=False)
- **Banco de testes isolado:** netoinfo_test (PostgreSQL 17.12 local; SHA-256 dump validado: D76B66D6E3836306E2F3D05BD4F91D998E1C553B3996693EF8996310F1E3B146)
- **Ultimos avancos registrados:**
  - Validacao de descricao obrigatoria na abertura de OS em apps/web/src/App.tsx (commit 9b821d9).
  - Restauracao de mensagens UTF-8 em RequestValidation.cs na API (commit 9242c03).
  - Handoff atualizado para o commit 79d1d1d e registro de status em docs/PROJECT-STATUS.md e docs/NEXT-STEPS.md (commits e4f41f3, 79d1d1d).
  - Scripts auxiliares verify-targets.ps1 e status-snapshot.ps1 adicionados em UTF-8 sem BOM (commits 7fb1b0d, fc99b34).
- **Credenciais de teste:** via DPAPI em %LOCALAPPDATA%\NetoInfo (usuario netoinfo_test_app), carregadas apenas em memoria via NETOINFO_TEST_CONNECTION; nunca expor segredos no repositorio.
- **Escopo estrito:** apenas o monorepo NetoInfo_Plataforma (API .NET 10, Web React/Vite, Mobile Expo, Agent C#/.NET 10, docs e testes).

#### Como retomar em outra conta ou IA
1. Garantir branch develop limpa e sincronizada (git status -s, git checkout develop, git pull origin develop).
2. Ler HANDOFF_ATUAL.md, docs/PROJECT-STATUS.md e docs/NEXT-STEPS.md.
3. Se for rodar testes com banco, carregar a senha DPAPI de netoinfo_test_app em memoria e definir NETOINFO_TEST_CONNECTION apontando exclusivamente para Database=netoinfo_test.
4. Continuar a partir do commit 9b821d9 na branch develop.