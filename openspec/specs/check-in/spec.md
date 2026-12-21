# check-in Specification

## Purpose

Define o check-in na página de gestão: o organizador informa o código do ingresso e a primeira condição verdadeira da lista de R10 determina a mensagem exibida.

## Requirements

### Requirement: Mensagens de check-in na ordem de R10
Na página de gestão, o organizador SHALL informar o código de um ingresso. A primeira condição verdadeira de R10, na ordem do brief, MUST definir a mensagem: código inexistente ou de outro evento, evento cancelado, ingresso não confirmado, ingresso já utilizado, ou entrada liberada. Em evento cancelado, `Evento cancelado` MAY aparecer no lugar do campo; se o campo continuar disponível, a mesma ordem MUST valer. (R10)

#### Scenario: Entrada liberada
- **WHEN** o organizador informa o código de um ingresso confirmado, deste evento, que ainda não passou pelo check-in
- **THEN** a página exibe `Entrada liberada` e o ingresso passa a constar como tendo feito check-in

#### Scenario: Ingresso já utilizado
- **WHEN** o organizador informa de novo o código de um ingresso que já passou pelo check-in
- **THEN** a página exibe `Ingresso já utilizado`

#### Scenario: Ingresso não confirmado
- **WHEN** o organizador informa o código de um ingresso deste evento que não está confirmado
- **THEN** a página exibe `Ingresso não confirmado`

#### Scenario: Código inexistente ou de outro evento
- **WHEN** o organizador informa um código que não existe ou que pertence a ingresso de outro evento
- **THEN** a página exibe `Ingresso inválido para este evento`

#### Scenario: Check-in em evento cancelado
- **WHEN** o evento está cancelado e o organizador tenta o check-in de um código deste evento, ou a página substitui o campo pela mensagem de cancelamento
- **THEN** o resultado observável é `Evento cancelado`
