# MF-27 — Remediação das dependências Minerva 1.0
Data: 27/12/2026. Branch de trabalho: minerva-1.0/ciclos-a-d.

## Evidências de auditoria
Comando: npm audit --json (inclui produção e desenvolvimento). Resultado em ambos os repositórios: info=0, low=0, moderate=0, high=0, critical=0, total=0. Resultado restrito aos advisories conhecidos no registro consultado nesta data, não certificação de segurança integral.

Auditoria anterior (somente produção): frontend 58 (5 críticas, 30 altas, 20 moderadas, 3 baixas); backend 26 (3 críticas, 12 altas, 10 moderadas, 1 baixa). Após atualizações principais, as auditorias completas ainda apontavam ferramentas antigas e dependências transitivas. Remediação adicional: CLI Nest antiga removida (build via TypeScript e desenvolvimento via Node watch + ts-node), Jest frontend 30, JSDOM e tipos atualizados por overrides específicos, glob 15 e minimatch 11 para intervalos modernos afetados. Sem audit fix --force; nenhum downgrade forçado.

## Atualizações relevantes
- Frontend: Expo 58.1.5, React 19.3, RN 0.88.2, Expo Router 58, bibliotecas nativas alinhadas ao SDK, Axios atualizado; ajustes de tipos, rotas e mocks de componentes. Expo Go antigo não é compatível: testar em versão correspondente ou development build.
- Backend: Nest 12.7.6, mysql2 3.27.0, bcrypt 6, módulos Nest alinhados, TypeORM 0.3.31. Autenticação MySQL moderna exige canal TLS confiável ou configuração de chave do servidor; não habilitar recuperação pública insegura da chave. Para desenvolvimento local configurar DB_SSL=true e DB_SSL_CA_FILE com PEM confiável do servidor MySQL quando necessário. Produção remota usa verificação TLS de identidade.
- Guardar package-lock.json versionado, executar npm ci nas máquinas/CI e revisar overrides quando as bibliotecas principais forem atualizadas. CI agora audita também as dependências de desenvolvimento e falha a partir da severidade baixa, com relatório JSON retido por 14 dias.

## Política de backups (MF-08)
Implementação e ensaio técnico local: AES-256-GCM, autenticação de dados e metadados, journal independente HMAC-SHA256, intenção antes da exclusão/confirmada após commit, reconciliação contra banco autoritativo, UUID imutável (migration 9), rejeição de adulteração, restauração exclusiva em schema novo descartável e revogação de sessões/códigos/push tokens. Retenção 14 dias (backups), 15 dias (registro de exclusão confirmado), 90 dias (logs). RPO 24h/RTO 8h são objetivos. O banco ativo e dados reais não foram alterados neste ensaio.
Homologação em infraestrutura definitiva continua bloqueada até configurar armazenamento externo protegido e independente, chaves/ACL, expiração de cópias/réplicas, agendamento diário e alertas, além de comprovar tempo de recuperação representativo. Não realizar convites beta antes dos gates.

## Regressão final das versões instaladas
- Backend: typecheck, ESLint, build; 23 suítes/145 testes unitários; 8 integrações reais MySQL isolado. Todos passaram.
- Frontend: rotas tipadas/typecheck, lint baseline, 23 suítes/59 testes, exportação Hermes Android (3,8 MB). Todos passaram. A exportação não equivale a APK nem teste em dispositivo.
- Total: 212 testes aprovados (204 unitários/componentes + 8 integração). Teste Android nativo, CI remoto e ambiente de beta ainda pendentes.
- Última carga local: 20 contas sintéticas; perfil p50/p95 57/60 ms, estudo 232/249 ms, total 744 ms; não representa capacidade de produção.
- Alterações locais nos dois repositórios; nada enviado ao GitHub e nenhuma migration executada no banco real do usuário.
