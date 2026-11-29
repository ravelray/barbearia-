# YP Barber — integração com o banco Neon existente

Aplicação web da Yago Pikachu Barber, mantendo o layout premium escuro com detalhes dourados.

## Banco de dados

O projeto utiliza o banco Neon existente `yago_barber`. **Não recrie o banco, não execute migrações antigas e não rode scripts de limpeza.** O código foi ajustado para a estrutura que já está implantada:

- `agendamentos`: `codigo_confirmacao`, `confirmado_em`, `cancelado_em`, `dia_agendado`.
- Índices únicos `ux_agendamento_cliente_dia` e `ux_agendamento_codigo_dia`.
- `fila`: `agendamento_id` e `prioridade_horario`, com índice único para uma entrada ativa por cliente.
- `promocoes`: `titulo`, `tipo`, `valor`, `codigo`, `servico_ids`, `inicio_em`, `fim_em`, `limite_uso`, `usos`, `ativo`.
- `atendimentos` e `barbeiros`: comissão calculada com `comissao_percentual`.

A aplicação preserva o banco existente. Para esta atualização de segurança e auditoria, foram adicionadas colunas idempotentes de PIN em `clientes` (`pin_hash`, `pin_tentativas`, `pin_bloqueado_ate`, `pin_atualizado_em`) e a tabela `repasses_pagamentos`, sem recriar tabelas operacionais ou executar migrações antigas. As rotas de agendamento usam `dia_agendado`; o cancelamento atualiza `status='cancelado'` e `cancelado_em`, preservando o histórico.

## Funcionalidades desta versão

- Cliente: PIN pessoal de 4 dígitos, armazenado somente como hash scrypt; bloqueio temporário de 15 minutos após 5 PINs incorretos; nome existente não é sobrescrito; cookie restaura a sessão quando o PIN já foi configurado; clientes antigos sem PIN são direcionados a criá-lo no próximo acesso.
- Fila digital: posição e tempo estimado atualizados periodicamente; cliente que já está na fila não recebe um segundo formulário.
- Recepção: aba recolhível **Agendamentos do dia**; ao validar o código, a API preenche `confirmado_em` e cria a entrada em `fila` com `agendamento_id` e `prioridade_horario`.
- Ordenação da fila: `prioridade_horario ASC NULLS LAST`, depois `entrou_em ASC`.
- Promoções e cupons: cadastro, consulta e desativação usando a tabela `promocoes`; validação de validade, serviços e limite de uso. O desconto é aplicado ao atendimento quando o barbeiro inicia o serviço.
- Segurança: endpoints `admin-*` exigem perfil administrador no servidor; endpoints `barber-*` exigem perfil de barbeiro e restringem a consulta à própria agenda/fila.
- Financeiro: dados vindos do banco, CSV, Excel compatível (.xls), impressão/PDF, gráficos, repasse calculado, baixas parciais ou totais com `pago_por`, `pago_em` e `valor`, e saldo pago/pendente por barbeiro.
- Menu lateral recolhível por ícone ou aproximação da borda; no celular, painel deslizante.
- Dados de demonstração e persistência local de protótipo removidos. A sessão do cliente permanece em armazenamento local apenas para restaurar a identificação; os registros operacionais vêm do Neon.

## Variáveis de ambiente

Configure no Vercel, sem colocar segredos no código:

- `DATABASE_URL`
- `TOTP_ENCRYPTION_KEY`
- `ADMIN_SETUP_KEY`

## Arquivos alterados

- `api/app.js` — autenticação do cliente por PIN, bloqueio de tentativas, agendamentos, cancelamentos, fila priorizada, chegada por código, promoções, proteção de rotas e apuração/baixa de repasses.
- `api/health.js` — verificação de disponibilidade do banco e das tabelas/colunas necessárias.
- `js/app.js` — telas de cliente, histórico, fila, promoções, menu, atualização periódica e relatórios.
- `js/dados.js` — remove persistência de dados fictícios no navegador.
- `js/tempo-real.js` — remove sincronização antiga baseada na chave de demonstração.
- `index.html` — remove números e textos fictícios, ajusta abas e indicadores para dados reais.
- `css/estilo.css` — acabamento da aba de agendamentos e menu lateral.
- `LEIA-ME.md` — documentação e roteiro de teste.

## Roteiro de testes

1. **PIN e agendamento novo:** em um telefone ainda não cadastrado, escolha um PIN de 4 dígitos, agende e confira dados, valor e código de seis dígitos. Verifique no banco que só existe `pin_hash`, nunca o PIN em texto.
2. **Duplicidade e PIN:** tente outro agendamento no mesmo dia; deve aparecer “Você já tem um agendamento hoje”. Encerre a sessão, volte com o mesmo telefone e teste PIN correto e incorreto.
3. **Cancelamento:** cancele o agendamento. Confira `status='cancelado'`, `cancelado_em` preenchido e o registro ainda visível no histórico.
4. **Histórico e troca de conta:** reabra o agendamento com o PIN, confira o histórico e use “Sair / Trocar de conta”; entre com outro telefone. Confirme que um nome novo não altera o cadastro existente do mesmo telefone.
5. **Fila já existente:** entre na fila com um cliente e abra novamente a tela. Deve aparecer posição, tempo estimado e status, sem formulário duplicado.
6. **Chegada agendada:** no painel administrativo, abra “Agendamentos do dia”, informe o código. Confira `confirmado_em`, a criação em `fila`, `agendamento_id` e `prioridade_horario` igual ao horário marcado.
7. **Prioridade:** compare um agendamento confirmado com entradas sem horário. A fila deve ordenar pelo horário marcado e, em seguida, por `entrou_em`.
8. **Promoções:** cadastre uma oferta e um cupom, confira a aparição na tela de agendamento e na fila, aplique o cupom e finalize um atendimento. Confira o desconto no atendimento.
9. **Acesso do barbeiro:** entre como barbeiro, consulte sua agenda e fila. Tente chamar uma rota `admin-*` diretamente; a API deve responder HTTP 403.
10. **Cancelados e liberados:** confira agendamentos cancelados/faltas na agenda administrativa e na agenda do barbeiro.
11. **Financeiro e baixa:** selecione um período, confira receita, despesas, repasse calculado, pago e pendente por barbeiro; registre pagamento parcial ou total e confira `pago_por`, `pago_em` e `valor`. Teste CSV, Excel e PDF.
12. **Atualização e saúde:** deixe a fila aberta em dois aparelhos e confirme atualização automática; acesse `/api/health` e confirme `status: ok`.

## Auditoria de repasses

A tabela `repasses_pagamentos` registra cada baixa com barbeiro, período, valor, percentual aplicado, faturamento-base, usuário que registrou (`pago_por`), data/hora (`pago_em`) e observações. O sistema permite baixas parciais, calcula o saldo pendente e impede pagar acima do saldo apurado para o período.
