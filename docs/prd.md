# PRD — Catraca

MVP de venda de ingressos para eventos pequenos. As regras R01 a R13 do brief valem quando as features se encontram.

## Features

### F01 — Harness e seed

- Provê: ambiente acessível em `$WEB` e `$API`, seed idempotente, gateway simulado no modo padrão, comandos de subir, derrubar e gates.
- Consome: nada.

### F02 — Identidade e acesso

- Provê: cadastro, login e logout de participante; sessão de organizador da seed; bloqueio da área de organizador.
- Consome: F01.

### F03 — Ciclo de vida do evento

- Provê: evento em rascunho, publicação, edição de lotação e preço, página de gestão com URL própria, listagem pública de eventos à venda.
- Consome: F01, F02.

### F04 — Vitrine, vagas e compra

- Provê: contagem de vagas, compra pendente pela vitrine, código do ingresso, Meus ingressos, decisão do gateway simulado.
- Consome: F01, F02, F03.

### F05 — API de parceiros

- Provê: `GET /api/partner/events`, `POST /api/partner/events/{eventId}/purchases`, `GET /api/partner/tickets/{ticketId}` no contrato fixo.
- Consome: F01, F03, F04.

### F06 — Check-in

- Provê: mensagens de R10 na página de gestão e a marca `checkedIn`.
- Consome: F01, F02, F03, F04.

### F07 — Cancelamento

- Provê: cancelamento irreversível e transição de ingressos confirmados para estornados e pendentes para cancelados.
- Consome: F01, F02, F03, F04.

### F08 — Painel

- Provê: confirmados, pendentes, check-ins, vagas disponíveis, receita e estornados na página de gestão.
- Consome: F01, F03, F04, F05, F06, F07.

## Grafo de dependências

```
F01 → F02
F01 → F03
F02 → F03
F01 → F04
F02 → F04
F03 → F04
F03 → F05
F04 → F05
F03 → F06
F04 → F06
F03 → F07
F04 → F07
F04 → F08
F05 → F08
F06 → F08
F07 → F08
```

## Waves

| Wave | Features | Paralelo |
|---|---|---|
| 1 | F01 | não |
| 2 | F02, F03 | sim |
| 3 | F04 | não |
| 4 | F05, F06, F07 | sim |
| 5 | F08 | não |

F02 e F03 saem em paralelo porque o contrato de handoff fixa a sessão de organizador da seed. O critério cross-feature de R13 é verificado depois do merge. F05, F06 e F07 saem em paralelo depois de F04; o check-in de evento cancelado é verificado depois que F06 e F07 estão na `main`.

## Critérios de aceite

### F01

- F01-C1: `./scripts/up.sh` sobe o produto a partir de clone limpo, com seed, sem outro passo.
- F01-C2: `./scripts/down.sh` encerra portas e containers; subir de novo funciona.
- F01-C3: a seed cria organizador A, organizador B e um participante, e pode rodar de novo sem duplicar.
- F01-C4: `./scripts/gates.sh` roda testes automatizados e passa.
- F01-C5: o modo padrão vende com gateway simulado, sem chave real, e o cartão final 0001 responde entre 2 e 5 segundos.

### F02

- F02-C1: visitante abre a vitrine sem login.
- F02-C2: participante cria conta com nome, e-mail e senha, entra e sai.
- F02-C3: o produto não oferece cadastro de organizador.
- F02-C4: participante e visitante não acessam a área de organizador. (R13)
- F02-X-F01: com o ambiente de F01 no ar, o login da seed autentica o organizador A. (dependência F01 → F02)

### F03

- F03-C1: evento exige nome, início, local, lotação inteira mínima 1 e preço maior que zero; data no passado é rejeitada ao criar e ao editar. (R01)
- F03-C2: evento nasce rascunho; só publicado e não cancelado aparece na vitrine e aceita compra. (R02)
- F03-C3: reduzir lotação abaixo das vagas ocupadas é rejeitado; aumentar é aceito; preço novo vale só para compras seguintes. (R03)
- F03-C4: cada evento tem página de gestão com URL própria para editar, publicar, cancelar, check-in e painel. (R04)
- F03-X-F01: com o ambiente de F01 no ar, a API de eventos responde. (dependência F01 → F03)
- F03-X-F02: organizador A autenticado por F02 cria evento; organizador B não vê esse evento na lista nem pelo endereço direto. (dependência F02 → F03, R13)

### F04

- F04-C1: vagas ocupadas são pendentes mais confirmados; disponíveis são lotação menos ocupadas; evento cancelado tem zero disponíveis. (R05)
- F04-C2: compra da vitrine nasce pendente, ocupa vaga e responde sem esperar o gateway; cartão sem 16 dígitos não cria ingresso. (R06)
- F04-C3: sem vaga, a vitrine exibe `Ingressos esgotados`; 30 compras simultâneas em lotação 5 geram exatamente 5 sucessos. (R07)
- F04-C4: gateway aprovado confirma; recusado libera a vaga. (R08)
- F04-C5: Meus ingressos mostra evento, status e código; check-in não é status. (R09)
- F04-X-F02: só participante autenticado por F02 compra na vitrine. (dependência F02 → F04)
- F04-X-F03: evento publicado por F03 aceita compra; rascunho não. (dependência F03 → F04)
- F04-X-F01: a compra usa o gateway simulado provido por F01. (dependência F01 → F04)

### F05

- F05-C1: sem chave ou com chave inválida, as três rotas respondem 401 com `unauthorized`.
- F05-C2: a listagem devolve eventos publicados com `availableSeats` e `priceCents`.
- F05-C3: compra válida responde 202 `pending`; erros seguem 422, 404 e 409 nessa ordem.
- F05-C4: consulta de ingresso devolve status e `checkedIn`; inexistente responde 404 `ticket_not_found`.
- F05-X-F03: rascunho de F03 não aparece na listagem; publicado aparece. (dependência F03 → F05, R02)
- F05-X-F04: compra pela API ocupa a mesma vaga de F04 e a consulta reflete o status do gateway. (dependência F04 → F05)

### F06

- F06-C1: check-in segue a ordem de R10 e exibe a mensagem exata de cada situação. (R10)
- F06-X-F03: o check-in acontece na página de gestão provida por F03. (dependência F03 → F06, R04)
- F06-X-F04: o código gerado por F04 libera a entrada uma vez e depois responde `Ingresso já utilizado`. (dependência F04 → F06)

### F07

- F07-C1: evento cancelado sai da vitrine e da API, recusa compra com `event_not_available` e não pode ser editado nem republicado. (R11)
- F07-C2: em até 10 segundos, confirmados ficam estornados e pendentes ficam cancelados; resposta tardia do gateway não muda esses status. (R11)
- F07-X-F03: só evento publicado de F03 pode ser cancelado, e a página de gestão deixa de permitir edição. (dependência F03 → F07)
- F07-X-F04: ingressos criados por F04 mudam de status no cancelamento e a vaga deixa de ser vendável. (dependência F04 → F07, R05)

### F08

- F08-C1: o painel conta confirmados, pendentes, check-ins, vagas disponíveis, receita pelo preço de cada compra e estornados, somando vitrine e API. (R12)
- F08-X-F04: receita usa o preço capturado na compra de F04, mesmo depois de mudança de preço. (dependência F04 → F08, R03)
- F08-X-F05: compra confirmada pela API entra em confirmados e na receita. (dependência F05 → F08)
- F08-X-F06: check-in de F06 incrementa Check-ins e mantém o ingresso em Confirmados. (dependência F06 → F08)
- F08-X-F07: depois do cancelamento de F07, receita fica zero e estornados conta os ingressos estornados. (dependência F07 → F08)

## Fora de escopo

- Deploy e ambiente além do local.
- Gateway real, e-mail e notificações.
- App mobile e qualidade visual.
- Cadastro de organizador pelo produto.
- Mais de um ingresso por compra, mapa de assentos, cancelamento ou transferência de ingresso pelo participante.
- Atualização em tempo real.
