# Minerva 1.0 — Ciclo D: homologação (primeira execução)

> **Atualização de segurança — 27/12/2026:** a etapa de remediação de dependências de MF-22/MF-27 foi concluída: npm audit completo retorna 0 alertas em ambos os repositórios. MF-29 ampliou o gate de CI a todas as dependências; execução remota e proteção de branches ainda pendentes. MF-08/MF-23/MF-24: política implementada e restauração com criptografia e reconciliação homologada localmente em MySQL real com nove migrations, oito cenários sintéticos; operação de backups e homologação na infraestrutura definitiva pendentes. MF-25, MF-26 e gate final MF-30 permanecem abertos. Consulte SEGURANCA_BACKUPS.md para o estado atualizado. As tabelas abaixo registram a execução histórica anterior.


Data: 27/12/2026. Complementa EXECUCAO_CICLOS_A_C.md e EXECUCAO_CICLOS_A_D.md. Não implica lançamento.

## MF-08 / MF-35 — Política de backups

POLITICA_BACKUPS.md documenta retenção máxima de 14 dias, cópia diária e pré-migration, criptografia e segregação, expiração, metas RPO 24h/RTO 8h, registro mínimo independente de exclusões por 15 dias, logs técnicos sem dados de alunos por 90 dias e procedimento de restauração sem reintrodução. A versão do aviso subiu para beta-3: o cliente requer nova confirmação se a versão anterior estiver salva; o backend rejeita submissões de versão antiga com HTTP 409 (validado na suíte real). Política proposta, aguardando aprovação e implantação dos controles. Não se alega LGPD integralmente homologada nem backup real implantado. Beta continua bloqueada.

## Evidências por tarefa

| ID | Situação | Resultado e pendência |
|---|---|---|
| MF-22 | Em andamento | npm ls --depth=0 aprovado nos dois projetos. Expo check offline retornou dependências alinhadas com ressalva. npm ci limpo em diretório temporário, offline e sem scripts, falhou ENOTCACHED (não alterou node_modules reais). Lint baseline frontend e lint backend passaram. Auditoria npm revelou alertas; revisar versões e dependências não utilizadas, atualizar sem --force e retestar. ESLint completo frontend pendente. |
| MF-23 | Parcial validado | 8 migrations aplicadas em uma instância MySQL 8 Windows isolada, sem pending migrations. Sem ler .env ou tocar no banco habitual. Script dedicado destrói apenas o diretório temporário criado. Ainda validar upgrade de cópia de schema legado, backup/restore e rollback. |
| MF-24 | Validado em ambiente descartável | 7 cenários reais Nest/MySQL, incluindo autorização, isolamento, XP deduplicado, todos os jogos, retomada, revisão, exportação/exclusão, nova política, recuperação/rotação de senha, revogação, uso único e rate limit. |
| MF-25 | Iniciado | ADB detectou emulator-5554 em estado device, boot concluído, Expo Go instalado. Backend 3000 e Metro 8081 existentes foram preservados. Não foi executado fluxo com conta real nem limpo armazenamento. Próximo: sessão de teste segregada com conta sintética e matriz Android. |
| MF-26 | Parcial | Testes unitários existentes de 401/rede/cache/fila, testes reais de 400/401/403/409/429, reenvio e concorrência. Modo avião, erro 500 no dispositivo, background/reinício e virada de dia pendentes. |
| MF-27 | Bloqueador | Auditoria dependências online detectou críticos/altos (ver abaixo). Guards e propriedade verificados nos E2E. Não aprovar segurança até remediação, auditoria do ambiente final e revisão de histórico/credenciais. |
| MF-28 | Medição inicial aprovada funcionalmente | 20 contas sintéticas criadas e estudaram concorrencialmente, todas receberam XP correto. p50/p95 e heap registrados; repetir em ambiente representativo com carga sustentada e critérios. |
| MF-29 | Configuração local | CI existente + permissão contents: read + npm audit --audit-level=high e relatório de auditoria como artefato. Os workflows não foram enviados/executados no GitHub; gate está intencionalmente configurado para falhar com alertas altos/críticos. Proteção de branch/merge ainda não configurada. |
| MF-30 | Não aprovado | 209 testes aprovados nesta execução (202 unitários/componentes + 7 integração real). Alertas críticos/altos, ambiente beta e teste Android impedem aceite. |

## Medição de carga

Resultados da última rodada (27/12/2026, banco dedicado, API via loopback, uma única instância, concorrência de 20 contas sintéticas):
- duração total: 564 ms;
- perfil: p50 41 ms, p95 43 ms;
- estudo (resposta + consulta gamificação): p50 163 ms, p95 175 ms;
- heap do processo de teste: 528.064.192 bytes (~504 MiB), inclui Jest/Nest e não é RAM em produção;
- CPU do processo durante cenário: 1.328.000 µs de usuário, 171.000 µs de sistema.
- duas rodadas anteriores também completaram a carga; p95 perfil 158/86 ms e estudo 710/286 ms. Primeira execução apresentou ECONNRESET devido à corrida de abertura de servidor temporário no harness; executar app.listen antes de testes concorrentes corrigiu a falha. Não inferir capacidade produtiva.
- Objetivos propostos para próximas rodadas: 20 contas com zero erro inesperado/duplicação, p95 perfil <= 1 s e estudo <= 2 s em cenário sustentado; avaliar CPU/memória/cold start e ajustar conforme infraestrutura.

## Auditoria de dependências

npm audit --omit=dev, retorno do registro 27/12/2026. Contagem de pacotes afetados por severidade, não de explorações confirmadas. Inclui ferramentas transitivas de build. Nenhum upgrade forçado foi realizado.

| Projeto | Baixo | Moderado | Alto | Crítico | Total |
|---|---:|---:|---:|---:|---:|
| Frontend | 3 | 20 | 30 | 5 | 58 |
| Backend | 1 | 10 | 12 | 3 | 26 |

Prioridade:
1. Backend: atualizar mysql2 dentro da versão compatível, verificar TLS/SQL mode; revisar proxy-addr, cross-spawn e tar, bcrypt 6 e dependências de instalação; tratar Nest/config/platform-express, express, body-parser, multer, lodash e path-to-regexp em atualização controlada. O audit sugeriu upgrades major para algumas cadeias.
2. Frontend: revisar axios, navegação, CLI React Native, cross-spawn, shell-quote, tar, node-forge e dependências do Expo; mover/remover ferramentas não necessárias após verificar uso. Algumas cadeias dependem de upgrade de SDK Expo. Validar SDK, React Native, engine JS e compatibilidade de módulos nativos antes de alterar versão.
3. Fazer instalação limpa de verdade, repetir audit (incluindo dependências de desenvolvimento quando aplicável), typecheck, lint, testes, build e testes Android/MySQL. Não usar npm audit fix --force. Não liberar com críticos/altos não tratados.

## Reprodução local

Backend isolado sem Docker (MySQL Server 8 instalado em Windows; porta 33307):
```powershell
cd "$HOME\Minerva"
powershell -ExecutionPolicy Bypass -File .\minerva-backend\scripts\homologar-mysql-local.ps1
```
Usa datadir temporário independente, acesso apenas loopback, senha sintética aleatória, aplica migrations e remove somente a instância de teste. A alternativa Docker anterior continua disponível em Homologar-Minerva.ps1. Nunca passar credenciais do aplicativo nos testes.

Regressão: backend 22 suítes/143 testes e build; frontend 23 suítes/59 testes, typecheck, baseline lint e export Hermes Android (3,47 MB; URL fictícia https://example.invalid/). E2E real 1 suíte/7 testes. Não é APK nem homologação de distribuição.

Nada foi publicado, enviado novamente ao GitHub, migrado no banco do aplicativo ou resetado. A próxima etapa é corrigir os alertas de dependências e homologar Android em ambiente de teste segregado.

## Atualização — prosseguimento do Ciclo D
- MF-27: revisão histórico Git local (frontend 11 commits, backend 5): um único segredo Google/Gemini antigo encontrado (revogação confirmada pelo responsável); nenhum padrão Google/GitHub/AWS/chave privada detectado nos arquivos atuais. Novo gate de padrões de segredos no CI. A auditoria não é garantia absoluta nem abrange remotos não buscados.
- MF-26: 4 novos testes de regressão para indisponibilidade 500, resposta 401 atrasada de outra conta, reenvio de operação e descarte de pendências vencidas/corrompidas. Data UTC de estudo já coberta no backend. Modo avião/retorno do background/TalkBack ainda exigem dispositivo.
- MF-24: 8 cenários reais; readiness de migrations e tick automatizado de backup (cria quando necessário e não duplica snapshot fresco) integrados à suíte.
- MF-25: prebuild Android concluído com identificador isolado br.com.brenopiropo.minerva.homologacao; Gradle 9.4.1 não pôde ser baixado por restrição de rede, AVD não iniciou por acesso negado ao diretório .android. Não existe APK nativo gerado/homologado nesta rodada.
- Northflank selecionado pelo responsável. Dockerfile de API/worker, gate de TLS e documento de implantação preparados. Login/provisionamento, custo/plano, URL HTTPS, execução de jobs, storage independente e teste real de restauração em infraestrutura definitiva permanecem necessários. CI remoto deve verificar builds de imagens.
