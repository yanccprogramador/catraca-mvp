# Proposal

## Why

A Catraca precisa de um MVP de venda de ingressos para eventos pequenos em que as regras do brief (R01 a R13) valham quando as features se encontram, não só quando cada uma é testada sozinha. A primeira tentativa falhou exatamente nesse encontro: evento cancelado ainda fazia check-in, o painel somava estorno como receita e a lotação estourou sob compras simultâneas.

## What Changes

- Criar o produto Catraca do zero: vitrine, contas de participante, área do organizador, compra com gateway simulado, check-in, cancelamento, painel e API de parceiros.
- Subir o ambiente com um único comando a partir de um clone limpo, com seed idempotente, e derrubar tudo com outro comando.
- Entregar o processo SDD do desafio: PRD com features, dependências, waves e critérios (incluindo cross-feature); spec, plano e contrato por feature; relatórios de avaliação feitos por um agente distinto do implementador; arquivo de estado; `AGENTS.md`; e todas as waves cujas features não dependem umas das outras implementadas em paralelo e integradas por PRs.
- Publicar o repositório `catraca` e documentar no README como rodar, endereços, credenciais, mapa dos artefatos e decisões.

## Capabilities

### New Capabilities

- `harness`: subida, derrubada, gates, seed e modo padrão com gateway simulado.
- `identity-access`: papéis visitante, participante e organizador, sessão e isolamento da área do organizador (R13).
- `event-lifecycle`: criação, edição, publicação e página de gestão do evento (R01 a R04).
- `ticket-sales`: vagas, compra pela vitrine, gateway simulado, status e código do ingresso (R05 a R09).
- `partner-api`: contrato fixo das três rotas de parceiro, autenticação por chave e mesmos efeitos de lotação, painel, check-in e cancelamento.
- `check-in`: mensagens de R10 na ordem definida, inclusive ingresso de outro evento.
- `event-cancellation`: cancelamento irreversível e transição de ingressos em até 10 segundos, ignorando resposta tardia do gateway (R11).
- `event-dashboard`: contagens e receita do painel com o preço vigente em cada compra (R12).
- `delivery-process`: PRD, artefatos por feature, avaliação independente, estado do projeto, wave paralela e README de entrega.

### Modified Capabilities

- Nenhuma. O repositório começa vazio e ainda não há specs principais.

## Impact

- API em Node.js, TypeScript e Fastify, organizada em rotas, controllers, serviços e repositories.
- Interface Vue.js com TypeScript para visitante, participante e organizador.
- API de parceiros em `/api/partner/*`, contrato fixo consumido pelo avaliador via curl.
- PostgreSQL e os dois serviços HTTP sobem em container.
- Docker Compose, scripts de harness, testes automatizados e documentação de entrega.
- Repositório público novo; este planejamento não altera o repositório do desafio anterior.
