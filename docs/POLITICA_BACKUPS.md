# Minerva 1.0 — Política de retenção e recuperação de backups

> Homologação técnica local (27/12/2026): implementação e ensaio de restauração com dados sintéticos aprovados. O uso em beta permanece bloqueado até implantar e testar storage independente, chaves, expiração e alertas na infraestrutura definitiva. Ver SEGURANCA_BACKUPS.md.

**Versão:** beta-3 | **Data:** 27/12/2026 | **Responsável:** Breno Gonçalves Piropo | **Contato:** brenopiropodev@gmail.com

## 1. Finalidade e escopo
Cópias de segurança do banco MySQL da beta fechada (até 20 participantes) servem exclusivamente para recuperar o serviço após perda ou corrupção de dados. Não são arquivo histórico, fonte de métricas, treinamento de IA ou ambiente de desenvolvimento. Esta política é a proposta operacional do projeto; sua vigência depende da aprovação do responsável, da implantação dos controles e do teste de restauração antes dos convites.

## 2. Retenção
| Tipo | Frequência | Retenção máxima |
|---|---|---|
| Backup completo do banco beta | Diária, preferencialmente 03h BRT | 14 dias desde a criação (336 h) |
| Cópia pré-migration/alteração crítica | Antes de alterações planejadas | Mesmo limite de 14 dias; não estende a retenção |
| Cópia temporária de restauração | Quando necessária | Apagar após validação, no máximo 24 h e nunca além do vencimento da origem |
| Registro técnico de execução/descarte | Cada operação | 90 dias, sem dados de alunos, credenciais, conteúdo ou identificadores de contas |
| Registro mínimo de exclusões para impedir reintrodução | Cada exclusão confirmada | 15 dias desde a exclusão; acesso restrito; não é cópia de perfil |

RPO (objetivo máximo de perda de dados): 24 h. RTO (objetivo de recuperação): 8 h. Metas de operação a testar, não garantias contratuais.

## 3. Criação e proteção
- Backup consistente do MySQL, com dados e esquema necessários; não incluir .env, chaves JWT, senhas de infraestrutura, arquivos de desenvolvimento nem tokens em texto claro. Um dump pode conter hashes de senha e outros dados pessoais: tratá-lo como confidencial.
- Criptografar em trânsito (TLS) e em repouso (AES-256 ou equivalente), com chaves separadas e acesso mínimo. Armazenar em local separado do banco principal, sem link público, Git, chat ou compartilhamento por e-mail.
- Registrar data UTC, ID da cópia, hash de integridade, tamanho, resultado, prazo, operador e comprovante de descarte, sem dados pessoais no log.
- Automatizar expiração na origem, réplica e storage. Verificar diariamente a execução e o vencimento. Se backup falhar ou superar 24h desde a última cópia válida, alertar o responsável, investigar e suspender mudanças destrutivas.
- Cópias criptografadas protegidas contra alterações acidentais; não criar gerações sem prazo, nem deixar dumps desprotegidos na máquina de operação.

## 4. Exclusão de conta e restauração sem reintrodução
- Ao confirmar exclusão, remover dados ativos pela transação do aplicativo e revogar a sessão. Backups anteriores podem ainda conter dados do aluno até vencerem (máximo 14 dias desde a criação). Não utilizar esses dados para qualquer finalidade além da recuperação.
- Antes da abertura da beta, implantar registro de exclusão fora do domínio de restauração: identificador imutável da conta, data/hora UTC, e identificador mínimo adicional pseudonimizado se necessário para distinguir contas recriadas; sem nome, e-mail em texto claro, senha ou progresso. Registrar a exclusão de modo durável e reconciliar falhas antes de confirmar sucesso.
- Restauração somente em ambiente isolado, sem tráfego externo. Validar integridade e migrations; confrontar com registro independente de exclusões, remover as contas excluídas e dependências, invalidar sessões e códigos de recuperação anteriores e conferir os resultados. Não reaproveitar credenciais do ambiente antigo. Se não for possível reconciliar, bloquear a restauração para uso público.
- Apagar cópias vencidas de todos os locais, inclusive versões e réplicas, conforme ciclo do provedor. Prazos excepcionais por obrigação formal ou preservação de evidência devem ter fundamento/documentação específicos, escopo mínimo, acesso restrito e revisão; não são extensão padrão.
- Solicitações de titular: canal indicado acima; não pedir senha. Explicar que a exclusão ativa não implica reescrever imediatamente todas as cópias isoladas; o descarte segue o limite fixado.

## 5. Operação, testes e gate da beta
Testar restauração mensalmente e antes de alterações relevantes: arquivo válido, restore em ambiente descartável, migrations, saúde, contagem e integridade de dados, remoção de contas anteriormente excluídas, revogação de sessões, tempo de recuperação, eliminação da cópia temporária. Manter evidência técnica sem dados pessoais.
A beta segue bloqueada até: (1) responsável aprovar esta política; (2) storage, criptografia, expiração, registro independente de exclusões e alertas implementados; (3) teste de restauração e descarte registrado; (4) revisão de privacidade e demais gates de homologação aprovados. Revisar a política trimestralmente e quando mudar provedor/escopo. Alterações materiais exigem nova versão do aviso e confirmação no aplicativo.

Referência técnica: ANPD, Guia Orientativo sobre Segurança da Informação para Agentes de Tratamento de Pequeno Porte (2021), https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia_seguranca_da_informacao_para_atpps___defeso_eleitoral.pdf . Os prazos de 14/15/90 dias e metas RPO/RTO são decisões propostas para Minerva, não exigências legais universais. A política não afirma conformidade integral ou substitui revisão adequada.
