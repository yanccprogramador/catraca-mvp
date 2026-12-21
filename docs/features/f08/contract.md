# F08 — Contrato

## Pré-requisitos

Organizador dono. Evento publicado. Gateway no modo padrão ou com atraso encurtado apenas nos testes automatizados; o fluxo do avaliador usa o modo padrão.

## Itens

- F08-I1: o painel mostra confirmados, pendentes, check-ins, vagas disponíveis, receita e estornados.
- F08-I2: duas compras confirmadas a R$ 100,00 e uma a R$ 150,00, depois de mudança de preço, produzem receita R$ 350,00.
- F08-I3: compra confirmada pela API incrementa confirmados e receita.
- F08-I4: check-in de ingresso confirmado incrementa check-ins e mantém confirmados.
- F08-I5: depois do cancelamento, confirmados e receita ficam zero e estornados conta os ingressos estornados.

## Mapeamento

| Critério | Item |
|---|---|
| F08-C1 | F08-I1 |
| F08-X-F04 | F08-I2 |
| F08-X-F05 | F08-I3 |
| F08-X-F06 | F08-I4 |
| F08-X-F07 | F08-I5 |
