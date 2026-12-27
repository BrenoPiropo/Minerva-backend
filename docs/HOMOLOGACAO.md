# Épico 09 - Integração, testes e homologação

## Escopo e resultados
- MN10-066: testes unitários e de componentes disponíveis; suíte HTTP com serviços simulados; validar novamente após tarefas 063-065.
- MN10-067: suíte HTTP com Nest real + MySQL real preparada em test/app.e2e-spec.ts (5 cenários). Não executada sem o opt-in e servidor local. Um esquema com nome aleatório é criado, migrado e removido somente pelo próprio teste. Nenhuma conexão com o banco do projeto é utilizada.
- MN10-068: matriz Android abaixo preparada. Sem emulador conectado, sem execução ponta a ponta. A exportação JS/Hermes não é APK.
- MN10-069: testes de rede, sessão expirada, concorrência de toque, resposta pendente, rejeições e tema; acessibilidade e background no dispositivo ainda necessitam inspeção.
- MN10-070: limite de palavras 1-100; bloqueio de parâmetros inválidos; 10 logins/min e 30 cadastros/min por IP/rota (incluindo rotas legadas); endpoints remotos de notificação desativados até consentimento/local; bloqueio de nome/XP indevido, SQL parametrizado e acesso por JWT. A ordem de lock de conta antes do FK de aprendizagem reduz risco de deadlock. Escaneamento de padrões em arquivos rastreados, não auditoria de todo o histórico Git. Privacidade, exclusão/exportação e sincronização offline completa são bloqueadores ainda abertos.
- MN10-071: cenário com 20 contas concorrentes coleta tempo total, p50/p95 de perfil e heap do processo; sem resultados medidos no banco real. Não extrapolar para produção.
- MN10-072: árvore de dependências instaladas validada (npm ls); Expo check e npm audit offline não substituem validação online. Exportação Android não instala APK; build nativo pendente.
- MN10-073: triagem abaixo; homologação final bloqueada pela infraestrutura e as tarefas pendentes do Épico 08.

## Teste MySQL descartável (PowerShell)
Partir de minerva-backend. Não carregar credenciais do banco habitual. Docker Desktop deve estar iniciado. O arquivo compose.e2e usa porta local 33306 e armazenamento temporário; parar o container perde seus dados sintéticos.

  $env:MINERVA_E2E_DB_PASSWORD = [guid]::NewGuid().ToString('N')
  $env:MINERVA_E2E_DB_USERNAME = 'root'
  $env:MINERVA_E2E_DB_PORT = '33306'
  $env:MINERVA_E2E_MYSQL = '1'
  docker compose -f docker-compose.e2e.yml -p minerva-e2e up -d --wait
  npm run test:e2e
  docker compose -f docker-compose.e2e.yml -p minerva-e2e down

A suíte só usa 127.0.0.1, não usa DB_DATABASE do projeto, não adota esquemas preexistentes. A senha temporária deve ficar apenas na sessão do terminal. Ao terminar, remover as quatro variáveis MINERVA_E2E_* dessa sessão. Se teste falhar, investigar o log sem imprimir segredos. A opção sem MINERVA_E2E_MYSQL ignora explicitamente os cinco cenários, não os aprova.

## Matriz Android (manual, ambiente de teste separado)
Usar um backend de homologação com dados sintéticos e definir EXPO_PUBLIC_API_URL para esse ambiente antes de iniciar o Expo. Não iniciar o app de teste com o fallback remoto. Não usar conta real. O teste local pode usar http://10.0.2.2:3000/ somente em desenvolvimento.

| Fluxo | Critério | Status |
|---|---|---|
| Cadastro, login e logout | Campos inválidos, credenciais erradas, sessão expirada, logout limpa perfil | Pendente dispositivo |
| Onboarding e preferências | Retomar, pular teste, salvar nível e consentimentos | Pendente dispositivo |
| Lição | Responder, ver feedback/XP, próximo item, sair/voltar | Pendente dispositivo |
| Clássicos | Vocabulário, forca, charada e palavras embaralhadas | Pendente dispositivo |
| Jogos | Montagem de frases, lacunas, escuta, memória e Rush | Pendente dispositivo |
| Revisão | Palavra agendada, resposta, próximo horário, estado vazio | Pendente dispositivo |
| Progresso e desafios | Consultar histórico, meta, resgatar uma vez, ranking | Pendente dispositivo |
| Tema | Claro/escuro/sistema, reiniciar aplicativo | Pendente dispositivo |
| Falhas | Rede desligada, 401/429/500, toque repetido, retorno background | Pendente dispositivo |
| Acessibilidade | Tela pequena, escala de fonte, TalkBack, foco/toque, contraste | Pendente dispositivo |
| Privacidade, notificações e offline | MN10-063/064/065 completos antes da homologação | Bloqueado |

## Triagem de gates
P0: finalizar 064 (exportação/exclusão), executar migrações/testes MySQL isolados, validar Android e ausência de bloqueadores de segurança antes da beta. P1: completar 063 e 065, executar medição de carga, validar dependências online e gerar APK de teste. Não houve deploy, envio de notificações, alteração de banco real nem commit/push.

## Evidências executadas
- Backend: 19 suítes, 131 testes aprovados, incluindo autorização e throttling HTTP com serviços simulados; typecheck, ESLint e build NestJS aprovados.
- Frontend: 21 suítes / 53 testes completos e 1 teste adicional de toque repetido (reexecução direcionada aprovada): 54 testes distintos. Typecheck, lint baseline e exportação Hermes Android aprovados.
- Total de 185 testes automatizados aprovados. A suíte MySQL (5 cenários) foi carregada e ignorada sem opt-in: Docker Desktop sem engine ativo; ADB sem dispositivo conectado. Nenhum teste de carga ou homologação do aparelho foi reportado como executado.
- npm ls sem erros exibidos; expo install --check offline retornou sucesso com aviso de baixa confiabilidade; npm audit --offline retornou zero vulnerabilidades na informação disponível localmente, sem garantir cobertura de advisories atuais.
