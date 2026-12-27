# Prática clássica — MN10-034 a MN10-041

## Contrato autenticado

- POST /practice/rounds: { activity: vocabulary | review | hangman | charade | scramble, difficulty?: Beginner | Intermediate | Advanced }. Retorna { round: objeto | null }; null significa que não há conteúdo elegível.
- POST /practice/rounds/:id/actions: { seq: inteiro >= 0, action: answer | guess | skip | cancel, value?: string }. A rodada tem UUID e a conta é obtida do JWT, nunca do corpo.
- answer: tradução ou charada em texto; para scramble, IDs numéricos de todos os tiles na ordem escolhida, separados por vírgulas. guess: uma letra A–Z. skip/cancel não concedem XP nem modificam a agenda.
- A sequência inicial é 0; cada ação aceita incrementa a sequência. Uma repetição idêntica da última ação retorna o estado já persistido. Respostas fora de ordem ou operação em rodada encerrada retornam 409.
- Resultados incluem tentativas válidas, acerto 0/1, XP efetivamente concedido, status e resposta após encerramento (exceto cancelamento). A resposta não aparece durante a atividade. Não é um sistema antifraude de alto risco: o catálogo de palavras continua consultável.
- O resultado, agenda de vocabulário/revisão, XP, ofensiva e progresso dos desafios de vocabulário/revisão são atualizados na mesma transação. Bloqueios de linha protegem a rodada e a conta. Atribuição de XP dos jogos clássicos será definida na gamificação; por enquanto XP = 0 nesses jogos.
- GET /status/revisao retorna palavras vencidas por conta. Erros legados sem agenda são elegíveis imediatamente; erros novos agendam 10 minutos e acertos 1, 3, 7 e 14 dias. Agenda é exclusiva de vocabulário nesta versão.
- POST /status/registrar retorna 410 para impedir registro sem validação da resposta.

## Migração e operação

A migration 1760000004000 acrescenta next_review_at, review_stage e practice_round (FK para usuario). Não elimina palavras, status nem XP existentes. A reversão descarta histórico das novas rodadas e agenda: fazer backup e revisar antes de qualquer rollback.

Em ambiente local configurado, executar npm run build, npm run migration:show e, após conferência das migrations anteriores e backup, npm run migration:run. Atualizar frontend e backend juntos. Não foi executada migration nem acessado banco real nesta etapa.

Limites: rodadas abandonadas continuam armazenadas ativas sem recompensa; retenção/expiração e retomada são futuras melhorias. Um reenvio do POST inicial pode criar outra rodada sem recompensa. Os desafios diários e o resgate de XP legados ainda precisam de auditoria de concorrência no épico de gamificação. Testes simulados não substituem integração MySQL nem execução em dispositivo.
## Novos minigames (Épico 06)

O POST /practice/rounds aceita também sentence, gap, listening, memory e rush. Para rush, untimed: true desativa o limite; omitido ou false usa um prazo absoluto de 60 segundos no servidor. A projeção game expõe somente a questão atual e o feedback anterior, cartas visíveis e pares concluídos; não expõe os IDs secretos dos pares nem o gabarito separado. Para listening, audioText é necessário à síntese de voz no cliente; o jogo não constitui prova antifraude de escuta.

- sentence: 10 questões por sessão; answer com os IDs de todas as peças, separados por vírgula; correção considera ordem normalizada e alternativas explícitas.
- gap/listening/rush: 10/8/10 questões por sessão, respectivamente; answer com o ID numérico de uma única opção.
- sentence/gap/listening: skip avança a questão, sem tentativa nem acerto, e devolve correção; feedback é apresentado antes da próxima pergunta.
- memory: 6 pares sorteados do catálogo de 10; flip com o ID da carta; após duas cartas incorretas, o próximo flip fecha o par, enquanto um par correto fica bloqueado. Tentativas contam pares avaliados, não flips individuais.
- rush: finish encerra com contagem parcial; se uma nova ação chegar no prazo expirado, o servidor encerra por tempo e não conta a resposta tardia. Retry idêntico da última ação é reconhecido antes da verificação do prazo.
- Os jogos usam os mesmos IDs de rodada, autenticação, locks e persistência; status won/lost só quando finalizado, cancel não concede recompensa. XP dos cinco novos jogos é 0 provisoriamente, a consolidar no Épico 07. Catálogos em src/practice/game-catalog.ts.

Não exige alteração no schema além da migration practice_round já prevista no Épico 05. O relógio local é informativo; a decisão oficial depende do prazo persistido. Saída abrupta deixa uma rodada abandonada, sem nova recompensa. Apoio escrito é recurso acessível, não avaliação auditiva independente.
