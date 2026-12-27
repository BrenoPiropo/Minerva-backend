# API de onboarding - Minerva 1.0

GET /onboarding e PUT /onboarding exigem JWT válido. O ID da conta é obtido do JWT; campos extras como id_usuario são rejeitados. GET retorna state, questions (sem gabarito), placement (nulo até teste completo ou quando pulado) e policyVersion.

PUT aceita step (0–2), answers (6 inteiros de -1 a 2; -1 não respondido), skipPlacement (booleano), level (A1_INICIO/A1_REVISAO), goal (geral/viagem/carreira/estudos), minutes (5/10/15/20), days (3/5/7), policyVersion (beta-1), termsAccepted e metricsOptIn (booleanos separados), complete (booleano). Preferências podem ser nulas durante rascunho. A conclusão requer termos aceitos, teste completo ou pulado e todas as preferências escolhidas. O resultado é calculado no servidor e não concede XP ou certificação. O estado JSON e o aceite persistem por conta; em edições simultâneas, vale a última gravação.

Migration 1760000001000-user-onboarding cria tabela usuario_onboarding. Não execute em produção sem revisão e backup. Antes de testar localmente, confirme as variáveis do banco e o estado das migrations. npm run build; npm run migration:show; npm run migration:run (após confirmar banco e baseline). O frontend desta etapa exige o endpoint disponível. Caso o ambiente legado não tenha baseline registrada, reconcile a migration inicial antes de prosseguir, não use synchronize como atalho.

A versão beta-1 do aviso é uma minuta; definir operador, canal real de suporte, retenção e procedimento de exclusão antes da beta. A opção de métricas não inicia coleta. A recuperação automática não existe; o app orienta procurar o responsável pelo convite.
