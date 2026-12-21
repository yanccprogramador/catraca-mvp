# F03 — Contrato

## Pré-requisitos

`./scripts/up.sh` executado. Sessão de organizador da seed.

## Itens

- F03-I1: criar ou editar com data passada, lotação menor que 1 ou preço menor ou igual a zero é rejeitado e o evento não fica com esses valores.
- F03-I2: evento recém-criado não aparece em `GET /api/events`. Depois de publicar, aparece.
- F03-I3: com vagas ocupadas, reduzir a lotação abaixo delas é rejeitado; aumentar a lotação e mudar o preço é aceito.
- F03-I4: o dono abre `/organizer/events/:id` e a página oferece editar, publicar, cancelar, check-in e painel.
- F03-I5: com o ambiente no ar, `GET /api/events` responde 200.
- F03-I6: organizador B não vê o evento de A na lista; B, participante e visitante que abrem a gestão do evento de A não recebem nome, números nem ingressos.

## Mapeamento

| Critério | Item |
|---|---|
| F03-C1 | F03-I1 |
| F03-C2 | F03-I2 |
| F03-C3 | F03-I3 |
| F03-C4 | F03-I4 |
| F03-X-F01 | F03-I5 |
| F03-X-F02 | F03-I6 |
