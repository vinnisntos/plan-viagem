import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validar, mesesAte, resumo, faltaPara } from "./calculos.js";
const base = () => JSON.parse(readFileSync(new URL("./dados.json", import.meta.url)));

test("dados.json publicado é válido", () => assert.deepEqual(validar(base()), []));

test("meses até o prazo", () => {
  assert.equal(mesesAte("2027-07-31", new Date(2027, 0, 1)), 7);
  assert.equal(mesesAte("2027-07-31", new Date(2027, 6, 31, 12)), 1);
  assert.equal(mesesAte("2027-07-31", new Date(2027, 7, 1)), 0);
});

test("gasto sai do saldo, mas não do arrecadado; venda recebida não conta em dobro", () => {
  const d = base();
  d.movimentos = [
    { data: "2027-02-01", tipo: "entrada", valor: 4500, quem: "Eu" },
    { data: "2027-03-01", tipo: "entrada", valor: 500, quem: "Pai" },
    { data: "2027-04-01", tipo: "gasto", valor: 1200, categoria: "hospedagem" },
  ];
  d.aReceber = [{ descricao: "Venda", quem: "Eu", minimo: 4000, maximo: 5000, recebido: true }];
  const r = resumo(d);
  assert.deepEqual([r.arrecadado, r.gasto, r.naMao, r.receberMin], [5000, 1200, 3800, 0]);
  assert.equal(r.porCategoria.hospedagem, 1200);
  assert.deepEqual(faltaPara({ valor: 8000 }, r, 4, 4), { hoje: 3000, aposVenda: 3000, porMes: 750, porPessoa: 188 });
  assert.equal(faltaPara({ valor: 5000 }, r, 4, 4).hoje, 0);
});

test("venda pendente abate só o mínimo", () => {
  const r = resumo({ ...base(), movimentos: [], aReceber: [{ minimo: 4000, maximo: 5000, recebido: false }] });
  assert.deepEqual(faltaPara({ valor: 8000 }, r, 7, 4), { hoje: 8000, aposVenda: 4000, porMes: 572, porPessoa: 143 });
});

test("erros de digitação são apontados", () => {
  const d = base();
  d.movimentos = [{ data: "15/02/2027", tipo: "entrada", valor: "500", quem: "Tio" }];
  assert.equal(validar(d).length, 3);
});
