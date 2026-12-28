# Recuperação manual de conta — Minerva 1.0

Suporte confirmado: brenopiropodev@gmail.com. Responsável: Breno Gonçalves Piropo. Não há serviço de envio automático configurado.

1. O aluno solicita recuperação pelo e-mail de suporte. O atendimento confirma o controle do endereço cadastrado; não pedir senha, JWT nem documentos desnecessários. Não fornecer informação sobre a existência da conta a terceiros.
2. Somente um operador autenticado com ID explicitamente autorizado em ADMIN_USER_IDS pode chamar POST /auth/admin/password-reset com o corpo JSON contendo email (endereço cadastrado). O servidor devolve código de uso único e expiresAt. A resposta tem Cache-Control: no-store. Nunca registrar o código em logs, tickets, screenshots ou repositório.
3. Enviar somente ao endereço cadastrado e verificado, em canal privado. Não enviar a endereço alternativo informado por terceiro. O código contém 64 caracteres hexadecimais e expira após 30 minutos. Emitir outro código invalida o anterior.
4. No aplicativo, o aluno toca em Esqueci minha senha e fornece código e nova senha; POST /auth/password-reset recebe code e senha. O código não é armazenado localmente nem deve ser compartilhado com outras pessoas. Servidor guarda apenas hash do código, invalida o código usado e revoga sessões anteriores.
5. Se o titular não puder demonstrar controle do e-mail, não emitir código. Escalar ao responsável e não alterar o endereço informalmente.

Limites por rota e por conta/IP para login/cadastro; redefinição e emissão têm limite por rota. Rate limit em memória não é distribuído. Operador deve trabalhar em ambiente HTTPS aprovado antes de atender participantes.

A beta permanece bloqueada até aprovação e implantação da política POLITICA_BACKUPS.md e homologação. A migration 1760000007000-password-reset deve ser aplicada em ambiente local seguindo o script de atualização, não reset.
