# Trilha e catálogo Minerva 1.0 (MN10-025 a MN10-033)

## Catálogo a1-v1
O backend mantém um catálogo pedagógico estático versionado em src/learning/catalog.ts. Os IDs das unidades, lições e questões são estáveis. Quatro unidades (Primeiros encontros; Pessoas e objetos; Minha rotina; Pelo mundo), três lições por unidade, quatro questões por lição. As 48 perguntas têm três alternativas, uma resposta, explicação em português e exemplo de áudio em inglês. Competências: vocabulário, gramática e leitura. Dificuldades: introdução/consolidação. Produção e revisão textual nesta etapa, sem revisão independente por professor.

## API autenticada
- GET /learning/catalog: versão, nível A1, unidades/lições, progresso por unidade/totais e próxima lição real.
- GET /learning/lessons/:id: resumo e questão atual sem gabarito. Lição bloqueada retorna 403, ID inexistente 404.
- POST /learning/lessons/:id/answer: body {questionId, option} (índice 0–2). Retorna resumo atualizado, próxima questão e feedback (resposta correta, explicação e exemplo de áudio). Repetição da mesma resposta é idempotente; mudança de resposta já registrada ou salto de questão retorna 409.
- Conta determinada pelo JWT. O progresso JSON é armazenado em usuario_learning, com FK e chave primária de usuário; a transação MySQL cria o registro sem sobrescrever e utiliza bloqueio pessimista para ler e gravar respostas. Nenhum resultado gera XP nesta etapa.
- Desbloqueio: concluir todas as perguntas, independentemente do número de acertos, libera a próxima lição. Reabrir retoma a primeira pergunta não respondida ou o resultado da lição concluída. Não reinicia tentativa nem gera duplicidade. A opção A1_REVISAO do onboarding segue o mesmo catálogo, sem pular requisitos.

## Migrations
1760000002000-user-learning cria somente a tabela de progresso. 1760000003000-vocabulary-corrections aplica três ajustes pontuais de tradução quando nome, tradução anterior e exemplo correspondem exatamente à seed, preservando os IDs. Nenhuma exclusão/merge de palavras ou alteração de XP. A listagem para nova prática suprime duplicatas exatas (mesmo nome, tradução, dificuldade, categoria e exemplo), sem modificar a fila de revisão existente. A seed contém 60 nomes distintos; o banco real não foi inspecionado nem modificado.

Antes de homologar: confirmar banco LOCAL de desenvolvimento e backup/baseline; npm run build; npm run migration:show; npm run migration:run somente após confirmar o destino. Não usar synchronize ou executar em produção por engano. Frontend exige API atualizada, mas a falha de catálogo é informada e prática livre permanece acessível.

## Expansão futura
A2/B1/B2 são planejados, não ofertados como trilhas disponíveis. Ao adicionar conteúdo, criar versão e IDs estáveis de nível/unidade/lição/questão; manter IDs e ordem das respostas já publicados. Validar unicidade, referências, quantidade e alternativas, revisão pedagógica e mapeamento explícito do progresso anterior antes de alterar CATALOG_VERSION. A API impede misturar progresso de versões incompatíveis. Importação futura: preparar catálogo no formato tipado de catalog.ts e executar validações/testes antes da publicação, não sobrescrever questões respondidas em uma versão publicada.

Pronúncia convencional en-US via Expo Speech, de velocidade normal/lenta e controle de parada; apenas texto em inglês, áudio não gravado, sem reconhecimento de fala. Depende de voz disponível no dispositivo. Não há IA.
