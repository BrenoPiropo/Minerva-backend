# Minerva 1.0 — Épico 07 (MN10-050 a MN10-057)

## Regra de XP v1

| Atividade | XP por acerto confirmado | Bônus de conclusão |
| --- | ---: | ---: |
| Vocabulário, revisão, forca, charada, letras embaralhadas | 10 | 0 |
| Sentence Builder, Fill the Gap, Listening Challenge, English Rush | 10 | 10 |
| Memory Match (por par) | 5 | 10 |
| Lição A1 | 10 | 20 |

Bônus de minigame: concluir a rodada inteira respondendo todas as questões (sem pular) ou encontrar todos os pares. Rush expirado/encerrado antecipadamente não recebe bônus. Uma tentativa errada registrada conta como estudo, mas não rende XP de acerto. Respostas válidas já confirmadas antes de cancelar continuam registradas; cancelar não cria XP adicional. A forca conta cada letra válida como uma tentativa e um acerto apenas ao descobrir toda a palavra. O resgate de desafios usa recompensas fixas do catálogo. Não há endpoint para o cliente escolher XP.

## Persistência e integridade

- learning_event tem PK composta (id_usuario,event_key), FK de conta, tipo, atividade, origem, dia UTC, instante, tentativas, acertos e XP. Chaves determinísticas: rodada/seq, rodada/complete, versão/lição/questão, versão/lição/complete e reward/id_usuario_desafio.
- Escrita de respostas, evento, XP, nível e ofensiva é transacional; bloqueio pessimista da conta serializa os fluxos concorrentes. Rodadas e lições também têm seus próprios bloqueios. A repetição não incrementa o saldo.
- Nível = floor(XP total/100)+1; progresso = XP total mod 100. XP anterior é preservado e não são criados eventos retroativos, porque o histórico anterior não tem evidência temporal suficiente.
- GET /gamification/me: dia UTC, meta pessoal, totais diários, XP, nível, ofensiva e datas de estudo (até 30 dias).
- PATCH /gamification/goal {goalXp: 30 | 50 | 100 | 150}: meta pessoal persistida, padrão 50 XP. XP de recompensa de desafio não conta para esta meta. Virada às 00:00 UTC (21h no fuso de Brasília em UTC-3).
- Ofensiva: primeira tentativa válida por dia UTC; dia consecutivo incrementa, intervalo maior reinicia. Ao ler, após lacuna maior que um dia a ofensiva exibida é zero. O endpoint legado POST /usuarios/ofensiva retorna 410. Premiação e rodada vazia nunca mantêm ofensiva.
- Desafios: cinco acertos (+30 XP), dez tentativas (+40 XP), três revisões corretas (+30 XP). GET /desafios/diarios calcula progresso a partir dos eventos do dia; POST /desafios/resgatar/:id confirma elegibilidade, propriedade, crédito e marca de resgate na mesma transação. Reenvio retorna alreadyClaimed=true e saldo confirmado, sem novo crédito. Catálogo legado permanece para histórico e resgate dos registros já elegíveis pelo ID; apenas novos desafios versionados são listados na central.
- Ranking usa XP confirmado na tabela de usuário, ordenação estável pelo ID em empate e apenas campos públicos. Sem usuários fictícios.

## Offline

O app guarda comandos de resposta de rodada/lição e resgate, sem token, em AsyncStorage vinculada ao ID da conta. A identidade é confirmada pelo JWT no servidor; o ID local só separa a fila. A mesma chave aceita apenas o mesmo payload até confirmação/rejeição. A tela mantém a tentativa pendente, e Início/Progresso tentam sincronizar ao focar ou atualizar. Resposta rejeitada definitivamente ou comando com mais de 7 dias é retirado da fila na sincronização; erros de rede ficam pendentes. Não há cache offline completo de conteúdo nem criação de rodadas offline. A edição de meta requer confirmação online. Dados de resposta permanecem no armazenamento local até sincronizar/expirar (expiração avaliada ao abrir a conta; não é purge em background). O JWT não é persistido pela fila.

## Operação e auditoria

Migration 1760000005000-gamification acrescenta meta, catálogo versionado e ledger. Mantém XP, ofensivas, lições e rodadas anteriores. Antes da execução local, fazer backup, conferir migrations anteriores e rodar npm run build e npm run migration:show; executar npm run migration:run somente no ambiente autorizado. Não rodar rollback sem restauração/reconciliação do saldo: a reversão descarta ledger e novos desafios, mas não desfaz XP histórico já concedido.

Consulta de auditoria somente leitura:

    SELECT id_usuario,event_key,COUNT(*) AS ocorrencias
    FROM learning_event GROUP BY id_usuario,event_key HAVING COUNT(*)>1;
    SELECT id_usuario, day, activity,kind,SUM(xp) AS xp,
           SUM(attempts) AS tentativas,SUM(correct) AS acertos
    FROM learning_event GROUP BY id_usuario,day,activity,kind;

O primeiro resultado deve ser vazio pela PK composta. O saldo histórico pode incluir XP anterior ao ledger; não comparar o saldo total diretamente com a soma dos novos eventos sem conhecer o saldo de origem. Não houve integração com MySQL real nem aplicação de migration neste ciclo.