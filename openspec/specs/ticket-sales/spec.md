# ticket-sales Specification

## Purpose

Define vagas, compra de um ingresso pela vitrine, resposta assíncrona do gateway simulado, status do ingresso e o código usado depois no check-in.

## Requirements

### Requirement: Contagem de vagas
Vagas ocupadas SHALL ser a soma dos ingressos pendentes e confirmados. Vagas disponíveis MUST ser a lotação menos as vagas ocupadas e MUST ser zero em evento cancelado. (R05)

#### Scenario: Pendente ocupa vaga
- **WHEN** uma compra é criada e o ingresso fica pendente
- **THEN** as vagas disponíveis diminuem em 1 enquanto o ingresso permanecer pendente ou confirmado

#### Scenario: Evento cancelado zera vagas
- **WHEN** o evento está cancelado
- **THEN** as vagas disponíveis desse evento são zero

### Requirement: Compra nasce pendente e não espera o gateway
Cada compra SHALL ser de um único ingresso, feita pelo participante na vitrine ou pelo parceiro na API. A compra MUST nascer pendente, MUST ocupar vaga imediatamente e MUST ser respondida sem esperar o gateway. (R06)

#### Scenario: Compra na vitrine
- **WHEN** um participante autenticado compra um ingresso na vitrine com cartão de 16 dígitos
- **THEN** o ingresso é criado com status pendente, a vaga é ocupada e a resposta chega antes da decisão do gateway

#### Scenario: Cartão inválido não cria ingresso
- **WHEN** a compra informa um número de cartão que não tem exatamente 16 dígitos
- **THEN** o sistema rejeita a compra antes de criar o ingresso

### Requirement: Lotação sob compras simultâneas
Sem vaga disponível, a compra SHALL ser recusada: a vitrine MUST exibir `Ingressos esgotados` e a API MUST responder `sold_out`. As vagas ocupadas MUST NOT passar da lotação, nem com compras simultâneas. (R07)

#### Scenario: Vitrine esgotada
- **WHEN** um participante tenta comprar em um evento sem vaga disponível
- **THEN** a vitrine exibe `Ingressos esgotados`

#### Scenario: Trinta compras simultâneas
- **WHEN** 30 compras simultâneas são feitas pela API em um evento publicado com lotação 5
- **THEN** exatamente 5 compras respondem sucesso de criação e 25 respondem falta de vaga, e as vagas ocupadas ficam iguais a 5

### Requirement: Decisão do gateway
Quando o gateway aprova, o ingresso SHALL ficar confirmado. Quando recusa, o ingresso SHALL ficar recusado e a vaga MUST ser liberada. (R08)

#### Scenario: Aprovação rápida
- **WHEN** o gateway aprova uma compra feita com cartão de final 0001
- **THEN** o ingresso passa de pendente para confirmado

#### Scenario: Recusa libera a vaga
- **WHEN** o gateway recusa uma compra
- **THEN** o ingresso fica recusado e a vaga volta a ficar disponível

### Requirement: Código único e meus ingressos
Cada ingresso SHALL ter um código único usado no check-in. Em Meus ingressos, o participante MUST ver o evento, o status e o código de cada ingresso que comprou. Ter passado pelo check-in MUST NOT ser um status; é a informação à parte `checkedIn`. (R09)

#### Scenario: Lista do participante
- **WHEN** o participante abre Meus ingressos depois de comprar
- **THEN** cada ingresso comprado por ele mostra o evento, o status e o código

### Requirement: Comportamento do gateway simulado
No modo padrão, o gateway simulado SHALL responder conforme o final do cartão: 0001 aprova entre 2 e 5 segundos; 0002 recusa entre 2 e 5 segundos; 0003 aprova entre 30 e 40 segundos; 0004 recusa entre 30 e 40 segundos; qualquer outro final recusa entre 2 e 5 segundos.

#### Scenario: Recusa lenta mantém a vaga ocupada até a resposta
- **WHEN** uma compra usa cartão de final 0004 e ainda não se passaram 30 segundos
- **THEN** o ingresso continua pendente e a vaga continua ocupada
