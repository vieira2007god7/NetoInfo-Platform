### HANDOFF DE RETOMADA - NETOINFO PLATAFORMA
- **Atualizado em:** 2026-12-11 10:02:39 -03:00
- **Repositorio:** C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma
- **Remoto / Branch / Commit:** origin/develop -> develop @ 6092811 (6092811895d2579cb5c89fba19d7994ddee74e3e)
- **Banco de producao:** netoinfo (PROIBIDO alterar/testar destrutivamente; PROD_DB_TOUCHED=False)
- **Banco de testes isolado:** netoinfo_test (PostgreSQL 17.12 local; SHA-256 dump validado: D76B66D6E3836306E2F3D05BD4F91D998E1C553B3996693EF8996310F1E3B146)
- **Ultimos avancos registrados:**
  - Restauracao de strings UTF-8 em endpoints de Ordens de Servico na API com build Release validado (commit 6092811).
  - Resumo enriquecido de inventario (Disco/IP/Host) e alternancia de inspecao JSON no Mobile e na Web (commit 68b8c26).
  - Paridade de status ativo (isActive / clientIsActive) em clientes e equipamentos na API e na Web (commits 84d9e3c, 28f2acf e bb6e0d0).
- **Credenciais de teste:** via DPAPI em %LOCALAPPDATA%\NetoInfo (usuario netoinfo_test_app), carregadas apenas em memoria via NETOINFO_TEST_CONNECTION; nunca expor segredos no repositorio.
- **Escopo estrito:** apenas o monorepo NetoInfo_Plataforma (API .NET 10, Web React/Vite, Mobile Expo, Agent C#/.NET 10, docs e testes).

#### Como retomar em outra conta ou IA
1. Garantir branch develop limpa e sincronizada (git status -s, git checkout develop, git pull origin develop).
2. Ler HANDOFF_ATUAL.md, docs/PROJECT-STATUS.md e docs/NEXT-STEPS.md.
3. Se for rodar testes com banco, carregar a senha DPAPI de netoinfo_test_app em memoria e definir NETOINFO_TEST_CONNECTION apontando exclusivamente para Database=netoinfo_test.
4. Continuar a partir do commit 6092811 na branch develop.