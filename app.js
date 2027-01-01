import { validar, mesesAte, resumo, faltaPara } from "./calculos.js";

const $ = (id) => document.getElementById(id);
const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: Number.isInteger(v) ? 0 : 2 });
const data = (s) => s.split("-").reverse().join("/");
// Textos entram como nó de texto, nunca como HTML.
function el(tag, props, ...filhos) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...filhos);
  return n;
}

function mostrarErro(titulo, erros = []) {
  $("painel").hidden = true;
  $("erro").replaceChildren(el("p", {}, el("b", {}, titulo)), el("ul", {}, ...erros.map((e) => el("li", {}, e))));
  $("erro").hidden = false;
}

function montar(d) {
  const r = resumo(d);
  const meses = mesesAte(d.viagem.prazo, new Date());
  const teto = Math.max(...d.metas.map((m) => m.valor));
  const pct = (v) => `${Math.min(100, (v / teto) * 100)}%`;

  $("destino").textContent = d.viagem.destino;
  $("resumo").textContent = d.viagem.resumo;
  $("na-mao").textContent = brl(r.naMao);

  const numeros = [["Arrecadado", brl(r.arrecadado)], ["Já gasto", brl(r.gasto)]];
  if (r.receberMax) numeros.push(["A receber, ainda não conta no saldo", r.receberMin === r.receberMax ? brl(r.receberMax) : `${brl(r.receberMin)} a ${brl(r.receberMax)}`]);
  $("numeros").replaceChildren(...numeros.map(([t, v]) => el("div", {}, el("dt", {}, t), el("dd", {}, v))));

  $("regua").querySelector(".feito").style.width = pct(r.arrecadado);
  $("regua").querySelector(".previsto").style.width = pct(r.arrecadado + r.receberMin);
  $("regua").setAttribute("aria-label", `Arrecadado ${brl(r.arrecadado)} de ${brl(teto)}. Com a venda prevista, ${brl(r.arrecadado + r.receberMin)}.`);
  $("leg-previsto").hidden = !r.receberMin;
  $("marcas").replaceChildren(...d.metas.map((m) => {
    const s = el("span", {}, m.nome, el("b", {}, brl(m.valor)));
    s.style.left = pct(m.valor);
    return s;
  }));

  function escolher(meta) {
    const f = faltaPara(meta, r, meses, d.participantes.length);
    let conta;
    if (!f.hoje) conta = "Meta alcançada!";
    else if (!f.aposVenda) conta = `Faltam ${brl(f.hoje)}. A venda prevista cobre esse valor.`;
    else {
      conta = `Faltam ${brl(f.hoje)}${r.receberMin ? `, ou ${brl(f.aposVenda)} depois da venda pelo valor mínimo` : ""}. `;
      conta += meses
        ? `Guardando ${brl(f.porMes)} por mês até ${data(d.viagem.prazo)}, dá ${brl(f.porPessoa)} por pessoa.`
        : "O prazo para juntar o dinheiro já passou.";
    }
    $("plano").replaceChildren(el("p", { className: "conta" }, conta), el("p", { className: "nota" }, meta.descricao));
    $("nota-orc").textContent = `Gasto até agora e valor previsto na meta ${meta.nome.toLowerCase()}.`;
    $("orcamento").replaceChildren(...d.categorias.map((c) => {
      const gasto = r.porCategoria[c.id], previsto = meta.orcamento[c.id];
      const barra = el("i");
      barra.style.width = `${previsto ? Math.min(100, (gasto / previsto) * 100) : gasto ? 100 : 0}%`;
      const passou = gasto > previsto;
      return el("li", {},
        el("div", { className: "topo" }, el("span", {}, c.nome), el("span", {}, `${brl(gasto)} de ${brl(previsto)}`)),
        ...(passou ? [el("p", { className: "passou" }, `Passou ${brl(gasto - previsto)} do previsto`)] : []),
        el("div", { className: "barra", ariaHidden: "true" }, barra));
    }));
  }

  const inicial = d.metas.find((m) => m.id === "confortavel") ?? d.metas[0];
  $("metas").replaceChildren(...d.metas.map((m) =>
    el("label", {},
      el("input", { type: "radio", name: "meta", value: m.id, checked: m === inicial, onchange: () => escolher(m) }),
      el("small", {}, m.nome), el("b", {}, brl(m.valor)))));
  escolher(inicial);

  $("pessoas").replaceChildren(...r.porPessoa.map((p) => el("li", {}, p.nome, el("b", {}, brl(p.total)))));
  $("checklist").replaceChildren(...d.checklist.map((c) =>
    el("li", { className: c.feito ? "ok" : "" },
      el("span", { ariaHidden: "true" }, c.feito ? "✓" : "○"),
      el("span", {}, c.texto, el("span", { className: "so-leitor" }, c.feito ? " (feito)" : " (pendente)")))));
  $("roteiro").replaceChildren(...d.roteiro.map((x, i) =>
    el("li", {}, el("span", {}, `Dia ${i + 1}`), el("div", {}, el("h3", {}, x.titulo), el("p", {}, x.texto)))));

  const nomes = Object.fromEntries(d.categorias.map((c) => [c.id, c.nome]));
  const movs = [...d.movimentos].sort((a, b) => b.data.localeCompare(a.data));
  $("movimentos").replaceChildren(movs.length
    ? el("table", {},
        el("thead", {}, el("tr", {}, ...["Data", "Descrição", "Valor"].map((t) => el("th", { scope: "col" }, t)))),
        el("tbody", {}, ...movs.map((m) => el("tr", {},
          el("td", {}, data(m.data)),
          el("td", {}, m.descricao || "Sem descrição", el("small", {}, m.tipo === "entrada" ? m.quem : nomes[m.categoria])),
          el("td", {}, `${m.tipo === "entrada" ? "+" : "−"} ${brl(m.valor)}`)))))
    : el("p", { className: "nota" }, "Nada registrado ainda. A primeira contribuição aparece aqui."));

  $("atualizado").textContent = `Valores atualizados em ${data(d.atualizadoEm)}.`;
  $("painel").hidden = false;
}

try {
  const resposta = await fetch(`dados.json?t=${Date.now()}`, { cache: "no-store" });
  if (!resposta.ok) throw new Error(`Resposta ${resposta.status} ao buscar dados.json.`);
  const d = JSON.parse(await resposta.text());
  const erros = validar(d);
  if (erros.length) mostrarErro("Há valores a corrigir no dados.json:", erros);
  else montar(d);
} catch (e) {
  mostrarErro("Não foi possível ler os valores da viagem. Se o dados.json foi editado agora, confira vírgulas e aspas.", [e.message]);
}
