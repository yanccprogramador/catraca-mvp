# F06 — Contrato

## Pré-requisitos

Organizador dono autenticado. Ingresso confirmado do evento.

## Itens

- F06-I1: código confirmado e ainda não usado exibe `Entrada liberada`; o mesmo código de novo exibe `Ingresso já utilizado`; ingresso não confirmado exibe `Ingresso não confirmado`; código inexistente ou de outro evento exibe `Ingresso inválido para este evento`.
- F06-I2: o formulário de check-in está na página `/organizer/events/:id`.
- F06-I3: o código gerado na compra libera a entrada uma vez.

## Mapeamento

| Critério | Item |
|---|---|
| F06-C1 | F06-I1 |
| F06-X-F03 | F06-I2 |
| F06-X-F04 | F06-I3 |
