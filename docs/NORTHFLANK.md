# Northflank — implantação Minerva 1.0 (beta fechada)
**Status:** configuração preparada; recursos ainda não provisionados, não liberados para participantes.

**Decisão de 27/12/2026:** manter custo zero e preservar o Lethe. A arquitetura de projeto/addon/volumes dedicados abaixo fica como alternativa de plano pago, não autorizada. O caminho atual é o segundo serviço do projeto Default com banco e armazenamento externos, descrito em [NORTHFLANK_GRATUITO.md](NORTHFLANK_GRATUITO.md). Não executar o provisionamento abaixo sem resolver os gates desse plano.

## Recursos
- Projeto dedicado minerva-beta; uma réplica da API (limites de abuso locais ao processo); porta HTTP 3000 exposta pelo proxy HTTPS gerenciado, nunca expor MySQL.
- MySQL addon 8.0, TLS habilitado na criação (não desativar), database minerva_db, acesso privado. Criar usuários separados para migrations (DDL), API (DML e SELECT migrations) e backup (mínimo para dump consistente e leitura das identidades).
- Serviço combinado GitHub BrenoPiropo/Minerva-backend, branch minerva-1.0/ciclos-a-d, Dockerfile, contexto raiz. Desativar CD automático inicialmente até CI verde e preparação do banco. Dockerfile usa Node 22 e usuário sem privilégios.
- Readiness HTTP /ready (banco, migrations e journal), liveness /health (processo); ambos não retornam dados pessoais. O proxy pode agregar IPs; manter uma réplica e validar rate limit real antes de confiar no ambiente. Não confiar indiscriminadamente em X-Forwarded-For.
- Volume Multi Read/Write exclusivo para journal independente da base; montar /var/minerva/journal na API e job de backup. Volume separado para snapshots /var/minerva/backups somente no job. Ambos privados, com permissões restritas a UID de serviço 1000; validar persistência, fsync e acesso entre workloads. Replicar para destino externo protegido, com expiração em todas as cópias. Se RWX/armazenamento externo não estiver disponível no plano escolhido, não liberar beta.
- A API NÃO recebe a chave AES nem credenciais do job; job NÃO recebe JWT_SECRET. Chaves de journal e AES são independentes. Nunca registrar ou versionar segredos.

## Variáveis da API (runtime / secret group)
NODE_ENV=production
PORT=3000
DB_HOST=<hostname interno TLS fornecido pelo addon>
DB_PORT=<porta fornecida pelo addon>
DB_DATABASE=minerva_db
DB_USERNAME=<usuário API>
DB_PASSWORD=<segredo>
DB_SSL=true
DB_SSL_CA_FILE=/etc/ssl/certs/ca-certificates.crt
DB_SYNCHRONIZE=false
JWT_SECRET=<32 bytes aleatórios ou mais>
JWT_EXPIRES_IN=7d
ADMIN_USER_IDS=< IDs de operadores autorizados, inicialmente vazio >
CORS_ORIGIN=<lista explícita de origens web; vazio para aplicativo nativo>
MINERVA_JOURNAL_DIR=/var/minerva/journal
MINERVA_JOURNAL_KEY=<32 bytes aleatórios em hex>

## Inicialização
1. Criar recursos e secret groups sem compartilhar valores em Git/chat. Usar usuários separados e TLS; verificar identidade do host.
2. Job manual com imagem Dockerfile.backup-worker (validar build em CI); montar journal vazio e configurar chave/diretório. Executar CMD override init-journal; nunca repetir em journal com registros.
3. Job de migrations com imagem API, comando node node_modules/typeorm/cli.js migration:run -d dist/data-source.js, credencial DDL separada. Rodar apenas em novo addon identificado. Em upgrade, backup primeiro; nunca usar synchronize.
4. Antes de expor a API, verificar /ready e /health via ambiente privado; depois ativar HTTPS público apenas para equipe de homologação e testar conta sintética. Nunca direcionar release para localhost.
5. Backup worker: imagem Dockerfile.backup-worker, CMD tick, cron */30 * * * * (UTC), concorrência Forbid, limite 600s, retry limitado, alerta para falhas. O tick mantém a retenção, cria snapshot se não houver cópia recente ou tiver 23h e verifica frescor; não executar jobs manuais simultâneos. Uma primeira execução deve ocorrer imediatamente. O horário preferencial 03h BRT pode ser obtido iniciando às 06h UTC, mas a prioridade é não ultrapassar RPO de 24h.
6. Variáveis do job: MINERVA_BACKUP_DIR, MINERVA_BACKUP_KEY, MINERVA_JOURNAL_DIR, MINERVA_JOURNAL_KEY, MINERVA_BACKUP_DB_HOST/PORT/USER/PASSWORD/NAME, MINERVA_BACKUP_DB_CA=/etc/ssl/certs/ca-certificates.crt (ou arquivo CA específico do addon). Não definir LOCAL_FIXTURE para fonte real.
7. Armazenamento independente: comprovar criptografia, ACL, retenção de 14 dias das cópias e versões/réplicas, 15 dias de registros confirmados e 90 dias logs; expiração no destino mesmo se job ficar fora do ar. Backup nativo adicional Northflank só se cumprir a mesma política e reconciliação. Nunca restaurar diretamente sobre o addon em uso.
8. Testar restore em MySQL descartável, reconciliação das exclusões, revogação de sessões e RPO/RTO; registrar tempo e evidências sem dados pessoais. Verificar alertas e falha de job. Só então aprovar MF-08/35 e gate beta.
9. Configurar EXPO_PUBLIC_API_URL=https://<host público validado>/ para EAS preview release. Não publicar APK sem endpoint real e validação de dispositivo.

## Referências oficiais
- https://northflank.com/docs/v1/application/databases-and-persistence/deploy-databases-on-northflank/deploy-mysql-on-northflank
- https://northflank.com/docs/v1/application/databases-and-persistence/access-a-database
- https://northflank.com/docs/v1/application/databases-and-persistence/add-a-volume
- https://northflank.com/docs/v1/application/run/run-an-image-once-or-on-a-schedule
- https://northflank.com/docs/v1/application/getting-started/build-and-deploy-your-code

O Docker Compose legado não é a configuração de produção; use esta arquitetura. A execução remota depende da conta Northflank, acesso ao repositório e aprovação do plano/custos. Não pressupor que volumes, addons e jobs sejam gratuitos.

## Verificação da conta existente
A equipe Piropo possui plano Developer Sandbox ativo: 2 serviços, 2 jobs e 1 addon; a criação de segundo projeto PaaS gratuito foi bloqueada pela plataforma. O projeto Default já contém lethe-beta-api e lethe-beta-mysql em funcionamento. Nenhuma mudança foi feita no Lethe, nenhuma contratação ou criação de recurso Minerva foi efetivada. O Minerva necessita de uma decisão de infraestrutura separada (custo estimado e aprovação prévia ou backend no segundo serviço com MySQL/backup externos). Não reutilizar silenciosamente banco, credenciais ou journal do Lethe.
