# Tasks

## 1. Especificação de entrega

- [x] 1.1 Escrever `docs/prd.md` com as features F01 a F08, provides/consumes, grafo, waves, critérios por feature, um critério cross-feature por dependência, citação de R01 a R13 e fora de escopo; verificar que cada regra e cada aresta do grafo aparecem no PRD
- [x] 1.2 Escrever spec, plano e contrato de F01 a F08 em `docs/features/<id>/` e verificar que cada critério do PRD, inclusive os cross-feature, mapeia para pelo menos um item de contrato
- [x] 1.3 Criar `docs/project-state.json` com todas as features em estado inicial e verificar que o arquivo lista F01 a F08
- [x] 1.4 Escrever `AGENTS.md` com comandos de subir, derrubar e gates, regras do projeto e mapa dos artefatos, e fazer `CLAUDE.md` apontar para ele; verificar que os dois arquivos existem e que `CLAUDE.md` referencia `AGENTS.md`

## 2. Wave 1 — F01 Harness e seed

- [x] 2.1 Criar o esqueleto Fastify em TypeScript, o frontend Vue com TypeScript, Docker Compose com PostgreSQL e scripts `up.sh`, `down.sh` e `gates.sh`; verificar que os três scripts existem e são executáveis
- [x] 2.2 Implementar schema inicial e seed idempotente com organizador A, organizador B e participante; verificar que rodar a seed duas vezes não falha e não duplica as contas
- [x] 2.3 Fazer `./scripts/up.sh` subir o processo e responder em `$WEB`/`$API`, e `./scripts/down.sh` encerrar portas e containers; verificar subida, derrubada e nova subida a partir de clone limpo
- [x] 2.4 Incluir nos gates um teste automatizado mínimo do harness e verificar que `./scripts/gates.sh` passa

## 3. Wave 2 — F02 e F03 em paralelo

- [x] 3.1 Implementar F02 em branch e worktree próprios: cadastro, login e logout de participante, sessão e bloqueio da área de organizador; verificar os cenários de `identity-access` que não dependem de evento alheio
- [x] 3.2 Implementar F03 em branch e worktree próprios, ao mesmo tempo que F02: criar, editar, publicar e página de gestão; verificar data passada rejeitada, rascunho oculto e publicação
- [ ] 3.3 Abrir PRs de F02 e F03 e verificar no GitHub que o primeiro commit de cada PR é anterior ao último commit do outro. _Decisão registrada: não abrir PRs retroativos; F02 e F03 foram integrados por merge local na `main` com o histórico das branches preservado (`809c8d0`, `4392450`) e publicados direto na `main`. A main não foi reescrita._
- [x] 3.4 Integrar os dois PRs na `main`, resolver conflito se houver, e verificar o critério cross-feature de R13: organizador B, participante e visitante não veem dados do evento de A _(integração feita por merge local na `main`, sem PR; ver decisão em 3.3)_
- [x] 3.5 Avaliar F02 e F03 com agentes de contexto separado, gravar um relatório novo por avaliação e verificar que o relatório mais recente de cada feature aprova o contrato
- [x] 3.6 Atualizar `docs/project-state.json` com status e caminho do relatório mais recente de F02 e F03 e verificar que os caminhos existem

## 4. Wave 3 — F04 Vitrine, vagas e compra

- [x] 4.1 Implementar vitrine, compra do participante, ingresso pendente, código único, Meus ingressos e gateway simulado com atualização condicional; verificar compra com final 0001 confirmada em até 5 segundos no modo padrão
- [x] 4.2 Garantir R07 com transação e lock da linha do evento; verificar que 30 compras simultâneas em evento de lotação 5 produzem exatamente 5 sucessos e 25 recusas, em duas rodadas
- [x] 4.3 Cobrir recusa do gateway liberando vaga e cartão sem 16 dígitos sem criar ingresso; verificar os dois comportamentos por teste automatizado
- [x] 4.4 Avaliar F04 com agente separado, gravar relatório novo e atualizar o estado; verificar que o relatório mais recente aprova o contrato

## 5. Wave 4 — F05, F06 e F07 em paralelo

- [x] 5.1 Implementar F05 em branch e worktree próprios, ao mesmo tempo que F06 e F07: as três rotas da API de parceiros com o contrato fixo, 401, 422, 404 e 409 na ordem definida; verificar os curls do contrato
- [x] 5.2 Implementar F06 em branch e worktree próprios, ao mesmo tempo que F05 e F07: check-in na página de gestão com as mensagens de R10; verificar ingresso liberado, já utilizado, não confirmado e código inválido
- [x] 5.3 Implementar F07 em branch e worktree próprios, ao mesmo tempo que F05 e F06: cancelamento irreversível, saída da vitrine e da API, recusa com `event_not_available` e bloqueio de edição; verificar esses efeitos
- [x] 5.4 Em F07, transicionar confirmados para estornados e pendentes para cancelados em até 10 segundos e ignorar resposta tardia do gateway; verificar com cartão de final 0003 e cancelamento antes de 30 segundos
- [ ] 5.5 Abrir PRs de F05, F06 e F07 e verificar no GitHub que o primeiro commit de cada PR é anterior ao último commit dos outros dois _Decisão registrada: não abrir PRs retroativos; o GitHub recusa PR sem commits novos (`No commits between main and feat/...`) porque as três branches já estão contidas na `main`. As branches foram publicadas (`feat/f05-partner-api`, `feat/f06-checkin`, `feat/f07-cancellation`) e integradas por merge com histórico preservado (`1ba3a39`, `a4f9618`, `6593cea`). A main não foi reescrita._
- [ ] 5.6 Integrar os três PRs na `main` e verificar os critérios cross-feature: compra pela API ocupa vaga e serve ao check-in; check-in de evento cancelado exibe `Evento cancelado` _(integração feita por merge local na `main`, sem PR; ver decisão em 5.5. Critérios cross-feature cobertos pelos testes de `partner.test.ts`, `checkin.test.ts` e `cancellation.test.ts`)_
- [x] 5.7 Avaliar F05, F06 e F07 com agentes separados, gravar relatórios novos e atualizar o estado; verificar que cada relatório mais recente aprova o contrato

## 6. Wave 5 — F08 Painel

- [x] 6.1 Implementar o painel com confirmados, pendentes, check-ins, vagas disponíveis, receita pelo preço da compra e estornados, somando vitrine e API; verificar o cenário de receita R$ 350,00 após mudança de preço e o painel zerado após cancelamento
- [x] 6.2 Avaliar F08 com agente separado, gravar relatório novo e atualizar o estado; verificar que o relatório mais recente aprova o contrato

## 7. Integração e publicação

- [x] 7.1 Escrever o README com como rodar, endereços, credenciais, mapa dos artefatos, links dos PRs das waves paralelas e decisões; verificar que todas as seções do entregável estão presentes
- [x] 7.2 Rodar o fluxo do avaliador contra a `main` a partir de clone limpo, incluindo as duas rajadas de R07, e verificar que os passos 1 a 17 passam _(clone do GitHub em pasta vazia, gateway no modo padrão: passos 2 a 16 com 55 verificações HTTP sem falhas, telas conferidas no navegador; o passo 17 revelou que `gates.sh` não instalava dependências em clone limpo, corrigido em `b2a2086` e verificado de novo)_
- [x] 7.3 Rodar `./scripts/gates.sh` na `main` e verificar que passa; conferir que cada relatório de avaliação aparece em um único commit
- [x] 7.4 Publicar o repositório `catraca` no GitHub e verificar que a `main` remota contém produto, artefatos e PRs mergeados das waves paralelas _(publicado em `yanccprogramador/catraca-mvp` com `main` e branches das waves paralelas; merges locais sem PRs retroativos conforme decisão registrada em 3.3 e 5.5)_

## Workflow follow-up

- Arquivar a change `catraca-mvp` depois que a implementação e a revisão do desafio estiverem concluídas.
- Conferir que as specs principais em `openspec/specs/` refletem o comportamento entregue.
