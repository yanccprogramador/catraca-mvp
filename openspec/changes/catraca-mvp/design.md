# Design

## Context

O repositório começa vazio. O brief fixa o comportamento (R01 a R13), o gateway simulado e o contrato da API de parceiros. A máquina do avaliador tem Linux ou macOS, Docker, Git e Node.js LTS; qualquer outro runtime precisa rodar em container. Ver `proposal.md` para a motivação e as specs desta change para o comportamento observável.

## Goals / Non-Goals

**Goals:**

- API em Node.js, TypeScript e Fastify, com rotas, controllers, serviços de domínio e repositories.
- Interface Vue.js com TypeScript, consumindo a API.
- A lotação não estoura sob compras simultâneas, e isso é provado por teste de rajada repetido.
- A compra responde antes do gateway, e uma resposta tardia não altera ingresso de evento cancelado.
- O harness sobe, derruba e valida o projeto sem passo manual.
- Toda wave cujas features não dependem umas das outras roda em paralelo, com avaliação por agente separado.

**Non-Goals:**

- Deploy, gateway real, e-mail, app mobile e qualidade visual.
- Cadastro de organizador, mais de um ingresso por compra, mapa de assentos e cancelamento de ingresso pelo participante.
- Atualização em tempo real da página.
- Microsserviços: compra, check-in, cancelamento e painel compartilham o mesmo banco e a mesma transação de ingresso.

## Decisions

### Stack

Backend em Node.js, TypeScript e Fastify. Frontend em Vue.js com TypeScript. Persistência em PostgreSQL. Os três sobem em Docker Compose, para o clone limpo não depender de instalar dependências no host além de Docker, Git e Node.js LTS.

A API expõe as rotas da interface e o contrato fixo de parceiros. O Vue só renderiza e chama essa API. Fastify foi escolhido no lugar de FastAPI para manter um único runtime de aplicação, TypeScript nas duas pontas e o repository no mesmo processo que segura a transação de R07.

Alternativas consideradas: FastAPI exigiria container Python e dois ecossistemas; HTML servido pelo próprio Fastify misturaria tela e contrato HTTP.

### Dois endereços HTTP

`$WEB` é a interface Vue, por exemplo `http://localhost:5173`. `$API` é o Fastify, por exemplo `http://localhost:3000`. A API de parceiros fica em `$API/api/partner/...`. O README documenta os dois endereços, as credenciais e a chave.

A sessão da interface usa cookie `HttpOnly` com CORS restrito à origem de `$WEB` e `credentials` habilitado. O parceiro não usa cookie: usa `X-Api-Key`.

### Camadas da API

- Rota: método, caminho e autenticação.
- Controller: valida entrada HTTP e escolhe o status.
- Serviço: regra de evento, vaga, compra, check-in, cancelamento e painel.
- Repository: único acesso ao PostgreSQL.

A vitrine e a API de parceiros chamam o mesmo serviço de compra. Check-in, cancelamento e painel leem e escrevem pelos mesmos repositories de evento e ingresso.

### Modelo de dados

- `users`: id, nome, e-mail único, hash de senha, papel `participant` ou `organizer`.
- `events`: id textual (`evt_...`), organizador, nome, início, local, lotação, preço em centavos, estado `draft`, `published` ou `cancelled`.
- `tickets`: id textual (`tkt_...`), evento, canal `storefront` ou `partner`, participante opcional, e-mail do comprador, código único, status, `checked_in`, preço em centavos capturado na compra, instante de criação.

O preço da compra fica no ingresso. Assim a receita de R12 não depende do preço atual do evento (R03).

### R07 sob concorrência

O repository de compra abre uma transação, faz `SELECT ... FOR UPDATE` na linha do evento, reconta ingressos `pending` e `confirmed` e só então insere o ingresso `pending`. Se a contagem já alcançou a lotação, a transação não insere e a compra é recusada.

A prova é o teste de rajada do fluxo do avaliador, repetido em eventos novos: 30 compras simultâneas, lotação 5, exatamente 5 respostas 202 e 25 respostas 409. O gate automatizado inclui essa rajada.

Alternativas consideradas: contador em memória, que perde a corrida entre requisições; coluna desnormalizada de vagas, viável, mas a contagem derivada dos ingressos evita divergência com R05.

### Gateway assíncrono

A compra valida o cartão, grava o ingresso pendente e responde na hora. Em seguida agenda a decisão do gateway simulado com o atraso do final do cartão. Quando a resposta chega, a atualização só ocorre se o ingresso ainda estiver `pending` e o evento não estiver cancelado. Caso contrário, o status permanece o definido pelo cancelamento.

No modo padrão os atrasos são os do brief. Uma variável de ambiente, ausente no modo padrão, pode encurtar esses atrasos nos testes locais.

### Cancelamento

Cancelar marca o evento como `cancelled` e passa ingressos `confirmed` para `refunded` e `pending` para `cancelled`. A resposta tardia do gateway não reabre o ingresso porque a escrita exige status `pending` e evento não cancelado.

### Sessão e R13

Rotas de gestão exigem papel `organizer` e posse do evento. Acesso de outro organizador, participante ou visitante não devolve nome, painel nem ingressos. A resposta pode ser 404 ou 403, desde que nenhum dado do evento apareça. O Vue não renderiza esses dados quando a API recusa.

### Organização da entrega

| ID | Feature | Wave |
|---|---|---|
| F01 | Harness, seed, esqueleto Fastify e Vue | 1 |
| F02 | Identidade e acesso | 2, em paralelo com F03 |
| F03 | Ciclo de vida do evento | 2, em paralelo com F02 |
| F04 | Vitrine, vagas e compra | 3 |
| F05 | API de parceiros | 4, em paralelo com F06 e F07 |
| F06 | Check-in | 4, em paralelo com F05 e F07 |
| F07 | Cancelamento | 4, em paralelo com F05 e F06 |
| F08 | Painel | 5 |

F02 e F03 não dependem uma da outra. F04 depende das duas, porque a compra exige participante autenticado e evento publicado. F05, F06 e F07 dependem de F04 e não umas das outras: cada uma tem contrato próprio sobre o ingresso já existente. O check-in de evento cancelado é critério cross-feature verificado depois que F06 e F07 estão na `main`. F08 fica por último porque o painel lê compra, check-in e cancelamento.

Cada feature paralela sai em branch e worktree próprios e entra na `main` por PR. O primeiro commit de cada PR da wave precisa ser anterior ao último commit dos outros PRs da mesma wave.

Cada feature ganha `docs/features/<id>/spec.md`, `plan.md`, `contract.md` e relatórios `evaluation-YYYYMMDD-HHMM.md`. O estado fica em `docs/project-state.json`. Quem implementa não avalia: a avaliação roda em subagente novo, sem o contexto da implementação.

### Harness

- Subir: `./scripts/up.sh` — constrói e sobe API, frontend e PostgreSQL, espera saúde, aplica schema e seed.
- Derrubar: `./scripts/down.sh` — para e remove os containers do projeto.
- Gates: `./scripts/gates.sh` — testes automatizados da API e do frontend, incluindo a rajada de R07.

`AGENTS.md` na raiz aponta esses comandos e o mapa dos artefatos. `CLAUDE.md` apenas aponta para `AGENTS.md`.

## Risks / Trade-offs

- [A rajada passa uma vez e falha depois] → Repetir o passo de 30 compras em eventos novos e incluir a rajada nos gates.
- [Resposta lenta do gateway atrasa os testes] → Atraso encurtado só fora do modo padrão; o fluxo do avaliador usa o modo padrão.
- [Features paralelas editam o mesmo repository de ingresso] → O contrato de handoff fixa status, preço capturado e escrita condicional; conflito de merge é resolvido na integração sem mudar a regra da outra feature.
- [Cookie entre `$WEB` e `$API`] → CORS com origem explícita e `credentials`; os gates exercitam login e uma chamada autenticada.
- [Relatório alterado depois do commit] → Cada avaliação grava um arquivo novo; correção gera outro relatório.
- [Preço do evento muda e a receita usa o preço novo] → O ingresso guarda `price_cents` no momento da compra; o painel soma esse valor só para ingressos `confirmed`.

## Migration Plan

Não há sistema anterior. A primeira subida cria o schema e a seed. Rollback local é `./scripts/down.sh` seguido de nova subida. Não há deploy.

## Open Questions

- Nenhuma que altere spec, abordagem ou tarefas. Portas, formato exato dos ids e textos de erro da interface, fora as mensagens fixadas pelo brief, podem ser escolhidos na implementação desde que o contrato da API de parceiros e as mensagens de R07 e R10 sejam preservados.
