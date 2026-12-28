# Operação de backups — Minerva 1.0 (beta-3)

## Controles implementados
- Backup lógico consistente via mysqldump (até 64 MiB de SQL por operação, limite conservador para beta). SQL mantido em memória; arquivo cifrado AES-256-GCM, metadados autenticados, nonce aleatório e SHA-256 em registro técnico. Não transportar a senha no argumento de processo. Usar somente ambiente de execução privado e conta de mínimo privilégio.
- Identidade de backup imutável UUID na nona migration. Registro separado e autenticado HMAC-SHA256: intenção durable ANTES da exclusão; confirmação após commit. Falha ou intenção não resolvida impede backup/restauração; não contornar no sistema. Se o commit falhar, o atendimento deve reconciliar com banco autoritativo; não apagar registros manualmente. A geração de snapshots só ocorre com journal válido. No ambiente production a API exige journal já inicializado.
- Restauração verificável somente em servidor MySQL local descartável com porta não padrão; sempre cria schema aleatório novo. Remove exclusões confirmadas, invalida sessões/códigos e limpa push tokens. CLI é exclusivamente ensaio (descarta schema após verificação). Promoção de uma recuperação real precisa de procedimento operacional separado, segredo JWT novo, credenciais rotacionadas, revisão de integridade e autorização. Nunca sobrescrever banco atual.
- Manutenção elimina backups autenticados ao atingir 336h, registros confirmados aos 15 dias, e logs técnicos aos 90 dias. Retorna código diferente de zero se a última cópia válida tiver 24h ou mais, se arquivos forem corrompidos ou se houver journal pendente. Conectar esse status a alerta do responsável.
- A assinatura protege integridade de registros existentes, não substitui armazenamento externo protegido contra exclusão de arquivos inteiros. Usar controles de acesso, persistência independente, auditabilidade e monitoramento da integridade/continuidade. A configuração de storage, regras de versões/replicação, ACL, chaves fora de arquivos Git e scheduler do provedor são pré-requisitos de produção.

## Variáveis de operação (fornecer via gerenciador de segredos, não no repositório)
MINERVA_BACKUP_DIR (diretório privado e absoluto), MINERVA_BACKUP_KEY (32 bytes aleatórios hex), MINERVA_JOURNAL_DIR (diretório privado independente, absoluto), MINERVA_JOURNAL_KEY (32 bytes aleatórios hex, diferente da chave AES), MINERVA_MYSQL_BIN (caminho de ferramentas MySQL opcionais), MINERVA_BACKUP_DB_HOST, MINERVA_BACKUP_DB_PORT, MINERVA_BACKUP_DB_USER, MINERVA_BACKUP_DB_PASSWORD, MINERVA_BACKUP_DB_NAME, MINERVA_BACKUP_DB_CA (CA TLS para backup real). Não usar MINERVA_BACKUP_DB_LOCAL_FIXTURE em ambiente real. A API necessita apenas MINERVA_JOURNAL_DIR/KEY, não a chave AES nem as credenciais de backup. O caminho do journal deve ter ACL de escrita somente da identidade de serviço autorizada e persistência externa ao banco.

Criar os diretórios privados uma vez, checar vazios e executar em minerva-backend após build:
```powershell
npm run backup:ops -- init-journal
npm run backup:ops -- create
npm run backup:ops -- maintain
# Se houver intenção pendente, verificar banco autoritativo e executar:
npm run backup:ops -- reconcile
```

Programar create diariamente 03:00 BRT e antes de migration; maintain pelo menos diariamente (idealmente horário a cada hora para observar prazo exato) com alerta em código não zero. O agendamento e expiração do provedor devem assegurar prazo máximo efetivo mesmo se aplicação indisponível. Sem infraestrutura definitiva não há configuração automática de cron/task scheduler nem armazenamento de dados reais.

Para ensaio, configurar MINERVA_RESTORE_DB_HOST=127.0.0.1, MINERVA_RESTORE_DB_PORT (porta dedicada != 3306), MINERVA_RESTORE_DB_USER/PASSWORD, MINERVA_RESTORE_DB_LOCAL_FIXTURE=1, MINERVA_RESTORE_DB_CA (arquivo PEM da CA da instância isolada). Executar:
```powershell
npm run backup:ops -- restore <backup-id>
```
O ensaio cria/valida/remove apenas schema minerva_restore_<12-hex>. Para homologação real com fixtures, o script homologar-mysql-local.ps1 inicializa MySQL descartável, roda os testes e descarta a instância. Não usa .env do aplicativo.

## Incidentes e publicação
Não publicar beta se houver falha de backup, journal pendente/corrompido, chave não disponível, cópia vencida, ausência de alerta ou dúvida sobre a relação entre snapshot e exclusões. Resolução de intenções deve ser registrada e validada com banco autoritativo e revisão humana, nunca assumida de um snapshot antigo. Para cumprir 24h/8h de RPO/RTO, medir no ambiente escolhido. Não armazenar ou publicar dumps reais; nem a versão 1.0 nem esta política autorizam processamento de contas externas antes dos gates.
