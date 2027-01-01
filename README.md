# Viagem para Balneário Camboriú

Painel da família: https://vinnisntos.github.io/plan-viagem/

O repositório e o site são públicos. Não registre sobrenomes, dados bancários, endereço nem as datas exatas da viagem.

## Atualizar os valores

Abra [`dados.json`](https://github.com/vinnisntos/plan-viagem/edit/main/dados.json), edite e salve com **Commit changes**. O site atualiza em alguns minutos.

Os registros ficam em `movimentos`, separados por vírgula:

```json
"movimentos": [
  { "data": "2027-02-05", "tipo": "entrada", "valor": 200, "quem": "Pai", "descricao": "Contribuição de fevereiro" },
  { "data": "2027-04-10", "tipo": "gasto", "valor": 800, "categoria": "hospedagem", "descricao": "Sinal do apartamento" }
]
```

- `valor`: número sem aspas, com ponto nos centavos (`150.50`)
- `quem`: Eu, Irmã, Pai ou Mãe
- `categoria`: transporte, hospedagem, alimentacao, passeios ou reserva
- Atualize também `atualizadoEm`

**Quando o item for vendido:** registre a entrada com o valor real e mude `"recebido"` para `true` em `aReceber`.

## Testar no computador

`node --test` confere os cálculos e o `dados.json`. Para abrir o site: `npx serve`.
