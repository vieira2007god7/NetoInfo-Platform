# HANDOFF DE RETOMADA — NETOINFO PLATAFORMA

- **Atualizado em:** 2026-12-03 11:52:15 -03:00
- **Repositorio:** C:\NetoInfo_Plataforma_Fundacao_v0.1.0\NetoInfo_Plataforma
- **Branch / Commit:** develop @ 86a00bf
- **Banco de testes:** netoinfo_test (PostgreSQL 17.12 local; banco netoinfo intocado)
- **Dump / SHA-256 validado:** D76B66D6E3836306E2F3D05BD4F91D998E1C553B3996693EF8996310F1E3B146
- **Ultima bateria de testes:** NetoInfo.Api.UnitTests -> 46 passed, 0 failed (inclui SecurityIntegrationTests com NetoInfoRealAuthTestFactory)
- **Credenciais de teste:** via DPAPI em %LOCALAPPDATA%\NetoInfo (usuario netoinfo_test_app), sem segredos em texto puro no repo.

## Como retomar sem perder nada (qualquer IA / conta)
1. Abrir o diretorio do repositorio e ler este arquivo (HANDOFF_ATUAL.md).
2. Carregar a senha DPAPI de netoinfo_test_app em memoria, setar NETOINFO_TEST_CONNECTION apontando para Database=netoinfo_test e rodar dotnet test .\tests\NetoInfo.Api.UnitTests\NetoInfo.Api.UnitTests.csproj.
3. Continuar a partir do commit 86a00bf na branch develop.
