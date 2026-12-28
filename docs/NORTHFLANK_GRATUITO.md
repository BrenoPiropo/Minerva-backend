# Minerva 1.0 — implantação isolada com orçamento de R$ 0

Decisão do responsável em 27/12/2026: usar o serviço restante do Northflank Developer Sandbox; não usar nem modificar banco, grupos de segredos ou serviço do Lethe. Não contratar recursos, adicionar cartão, aumentar limites ou iniciar cobrança.

## Recursos candidatos

| Recurso | Provedor | Estado |
|---|---|---|
| API NestJS | Northflank, projeto Default, serviço `minerva-beta-api` | A provisionar após CI e gates de readiness |
| Banco da beta | TiDB Cloud Starter, compatibilidade MySQL, instância `minerva-beta` | Candidato; não homologado |
| Banco descartável | TiDB Cloud Starter, instância `minerva-homologacao` | Integração HTTP remota homologada (7/7); somente dados sintéticos |
| Backups e journal externo | Backblaze B2 Cloud Storage, bucket privado exclusivo | Candidato; ainda sem integração remota |
| Job automatizado | Northflank, job `minerva-backup` | A provisionar somente se não houver cobrança |

O plano Northflank exibido na conta tem 2 serviços, 2 jobs e 1 addon. O addon e um serviço pertencem ao Lethe. Não criar novo addon. TiDB não é o servidor Oracle MySQL 8: usa o protocolo e dialeto MySQL, mas pode ter diferenças nas migrations, concorrência, constraints e ferramentas de backup. O Starter anuncia até 5 GiB de armazenamento em linhas e 50 milhões de RUs/mês por instância gratuita; não elevar o limite. Backblaze anuncia 10 GB de armazenamento gratuito. Não vincular forma de pagamento; se houver cap de armazenamento/disponibilidade, usar alertas e limite operacional conservador (80% da franquia, incluindo todas as versões). Se o provedor exigir cobrança, interromper.

## Etapa 1 — CI e banco descartável

1. Confirmar CI verde dos dois repositórios na branch `minerva-1.0/ciclos-a-d`, inclusive Dockerfiles e auditoria.
2. Criar somente uma instância Starter MySQL-compatible `minerva-homologacao` sem limite pago. Não escolher PostgreSQL, Essential ou Dedicated. Selecionar região próxima à API dentre as gratuitas, conferir condições de transferência de dados antes de dados reais.
3. Criar credencial restrita à instância descartável. Não usar credenciais do aplicativo nem inserir senha em chat, Git ou logs. Usar hostname completo oficial, porta fornecida e TLS com verificação do certificado/hostname.
4. Em PowerShell, com a senha digitada localmente, executar `powershell -ExecutionPolicy Bypass -File .\minerva-backend\scripts\homologar-tidb.ps1` a partir da raiz Minerva, ou seguir o procedimento manual abaixo:

```powershell
cd "$HOME\Minerva\minerva-backend"
$env:MINERVA_E2E_TIDB_HOST = Read-Host 'Hostname da instancia TiDB descartavel'
$env:MINERVA_E2E_DB_PORT = '4000' # confirmar porta indicada pelo provedor
$env:MINERVA_E2E_DB_USERNAME = Read-Host 'Usuario exclusivo da instancia de teste'
$env:MINERVA_E2E_REMOTE_DISPOSABLE = '1'
$env:MINERVA_E2E_MYSQL = '1'
$cred = Read-Host 'Senha de teste' -AsSecureString
$env:MINERVA_E2E_DB_PASSWORD = [System.Net.NetworkCredential]::new('', $cred).Password
try {
  npm.cmd run test:e2e -- --runInBand
  if ($LASTEXITCODE -ne 0) { throw 'Homologacao falhou' }
} finally {
  Remove-Item Env:MINERVA_E2E_DB_PASSWORD,Env:MINERVA_E2E_DB_USERNAME,Env:MINERVA_E2E_TIDB_HOST,Env:MINERVA_E2E_REMOTE_DISPOSABLE,Env:MINERVA_E2E_MYSQL,Env:MINERVA_E2E_DB_PORT -ErrorAction SilentlyContinue
  Remove-Variable cred -ErrorAction SilentlyContinue
}
```

Execute em terminal novo, sem `MINERVA_MYSQL_BIN` nem CA de uma instância local. Se requerido, usar CA oficial por `MINERVA_E2E_DB_CA`. O harness exige host TiDB Cloud e confirmação explícita, usa TLS verificado, cria e remove apenas schema aleatório `minerva_e2e_*`, aplica migrations e testa autenticação, aprendizado, concorrência, privacidade e exclusão. O teste de dump nativo fica desabilitado nesse modo: **não significa aprovação dos backups TiDB**. Se houver falha em migrations, locks, integração ou constraints, corrigir e repetir; não alterar a produção para contornar falhas. Testar também chaves estrangeiras/cascatas, SQL mode, timezone, reconexão e limites de conexão. Manter a instância de teste isolada da beta.

## Etapa 2 — persistência independente (gate P0)

O código atual usa journal HMAC persistente em filesystem compartilhado e snapshots AES-256-GCM em outro diretório. O filesystem efêmero da API não serve de journal nem de backup. **Não basta fazer upload diário de snapshots**: a intenção de exclusão deve estar durável fora do banco antes da confirmação da transação, inclusive se a API reiniciar. Não remover o gate `/ready` nem habilitar sincronização de schema.

Antes de ativar o serviço, implementar/testar armazenamento remoto de journal com registros imutáveis, escrita confirmada antes da transação e falha fechada; reconciliar intenções pendentes antes de restore. Para B2, usar bucket privado, chaves restritas por prefixo e privilégios separados API/job, sem ACL pública. Não conceder chave de backup AES à API; não conceder JWT ao job. Manter expiração de versões e cópias dentro dos limites da política (14 dias backups, 15 dias journal confirmado e 90 dias logs). Não expirar uma intenção pendente sem resolução. Regras de lifecycle são assíncronas: definir margens, verificar versões e comprovar expiração efetiva; sem isso a política não está homologada. O marcador de journal não expira. Não usar GitHub Actions artifacts para armazenar dados pessoais.

O worker atual usa `mysqldump`/`mysql` com TLS e proteção contra restauração no banco fonte. Verificar compatibilidade real do export/import no TiDB e, se necessário, usar ferramenta oficial Dumpling/importação compatível preservando criptografia autenticada e reconciliação. Não trocar ferramentas nem afirmar que a restauração funciona sem teste completo em outra instância descartável. Medir RPO, RTO, integridade, alertas, retirada de acessos e exclusão após restauração. Verificar também retenção de backups automáticos do próprio fornecedor; não liberar se incompatível com a política.

## Etapa 3 — deploy e APK

Somente depois da compatibilidade e armazenamento comprovados: criar instância beta separada, usuários DDL/DML/backup mínimos, secret group novo `minerva-beta-runtime`, API com Dockerfile da branch aprovada e uma réplica, porta 3000 e proxy HTTPS. Nunca vincular secrets `lethe-*`. Job separado com configuração de backups e retenção; verificar se a segunda vaga de job permanece disponível para migrations/restauração. Se Northflank exigir volume ou recurso pago, parar e reavaliar. Validar readiness, TLS, rate limiting, cold start e falha de storage. Configurar Expo com URL HTTPS verdadeira, executar homologação Android e então gerar APK preview.

## Referências oficiais

- https://docs.pingcap.com/tidbcloud/serverless-limitations/
- https://docs.pingcap.com/tidbcloud/manage-serverless-spend-limit/
- https://www.backblaze.com/cloud-storage/pricing
- https://www.backblaze.com/docs/cloud-storage-data-caps-and-alerts
- https://www.backblaze.com/docs/cloud-storage-lifecycle-rules
- https://northflank.com/pricing

Status: decisão registrada; instância de homologação `minerva-homologacao` criada no TiDB Cloud Starter (MySQL Compatible, v8.5.3, AWS São Paulo, limite mensal US$ 0, estado Active). A conexão pública requer TLS, e o painel indicava IP atual permitido. A senha inicial deve ser gerada no painel pelo responsável e utilizada no prompt local, nunca em chat ou Git. A instância beta e o armazenamento B2 ainda não foram provisionados nem homologados. Nenhuma mudança no Lethe; a beta permanece bloqueada.

Evidência CI anterior à adição do harness remoto: frontend `9bb21e6` (run `52210847458`) e backend `2e10b5a` (run `52210862289`) concluídos com sucesso em 27/12/2026, incluindo build das imagens API/worker e auditoria no backend. Reexecutar para os commits posteriores.

Primeira rodada remota: autenticação e conexão TLS ocorreram; a migration Gamification parou com `column does not exist: code` ao adicionar coluna e índice dependente na mesma instrução. A correção separa os comandos DDL nas migrations Gamification, PasswordReset e AccountIdentity, preservando nomes, restrições únicas e schema final; instalações que já aplicaram essas migrations não devem reaplicá-las. A suíte usa novo schema descartável em cada execução e agora verifica índices únicos no catálogo real. Não tentar retomar um schema parcialmente migrado sem revisão; repetir apenas na instância de homologação.

Segunda rodada remota (resultado relatado pelo responsável): 7 testes HTTP passaram, 1 teste de backup foi ignorado, duração 47,797 s. Migrations, unicidade, autenticação, estudo, práticas, carga de 20 contas, privacidade/exclusão e rate limit aprovados nessa instância descartável. O modo de práticas durou 26,888 s no conjunto de operações, não confundir com latência de uma requisição. A integração remota foi homologada; desempenho de produção, backup e restauração continuam pendentes.

Próxima prova de backup: `powershell -ExecutionPolicy Bypass -File .\minerva-backend\scripts\homologar-tidb.ps1 -ValidateBackup` (a partir da raiz Minerva; MySQL 8 local instalado). O script inicia uma instância MySQL exclusiva em loopback na porta 33307 com datadir temporário e credencial aleatória; usa TiDB exclusivamente como fonte sintética com TLS verificado. Gera snapshot AES-256-GCM, testa adulteração, reconciliação de exclusão, revogação de sessões e restauração no MySQL descartável. Não overwritar banco real. Usa ISRG Root X1 da lista de CAs confiáveis do Node ou `-CaFile` oficial. Essa prova não aprova B2, job remoto, retention efetiva ou restauração em TiDB; esses gates permanecem bloqueados.
