# REGISTRO DE DECISOES TECNICAS - NETOINFO

## DEC-001 - Desenvolvimento orientado por automacao
- Data: 01/12/2026
- Decisao: padronizar um ciclo repetivel de inspecao, planejamento, implementacao, testes, correcao e documentacao.
- Motivo: reduzir execucao manual repetitiva e aumentar rastreabilidade.
- Salvaguarda: operacoes sensiveis e publicacao continuam exigindo autorizacao explicita.

## DEC-002 - GitHub Actions como CI principal
- Data: 01/12/2026
- Decisao: reutilizar o workflow existente e amplia-lo para executar testes automatizados, sem duplicar pipelines.
- Motivo: a CI atual ja compila API, agente, Web e Mobile.
- Pendencia: incluir testes da API no job correspondente e criar testes especificos do agente.

## DEC-003 - Relatorios locais fora do repositorio
- Data: 01/12/2026
- Decisao: armazenar logs e relatorios do runner em `%LOCALAPPDATA%\NetoInfo\quality-reports`.
- Motivo: evitar poluir o repositorio com artefatos e reduzir risco de publicar dados locais.

## DEC-004 - Banco isolado para testes de integracao
- Data: 01/12/2026
- Decisao: testes de integracao devem usar banco descartavel e nunca o banco local `netoinfo`.
- Motivo: proteger dados e evitar efeitos colaterais.
