const soma = (lista, campo) => lista.reduce((t, x) => t + x[campo], 0);
const dinheiro = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;

export function validar(d) {
  const erros = [];
  const ids = d.categorias.map((c) => c.id);
  for (const m of d.metas) {
    const total = ids.reduce((t, id) => t + m.orcamento[id], 0);
    if (total !== m.valor) erros.push(`Meta "${m.nome}": as categorias não somam ${m.valor}.`);
  }
  d.aReceber.forEach((r, i) => {
    if (!dinheiro(r.minimo) || !dinheiro(r.maximo) || r.maximo < r.minimo)
      erros.push(`A receber ${i + 1}: confira "minimo" e "maximo".`);
  });
  d.movimentos.forEach((m, i) => {
    const onde = `Movimento ${i + 1}`;
    if (!dinheiro(m.valor) || m.valor === 0) erros.push(`${onde}: "valor" deve ser um número maior que zero, sem aspas.`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.data) || Number.isNaN(Date.parse(m.data)))
      erros.push(`${onde}: "data" deve ser como 2027-02-15.`);
    if (m.tipo === "entrada") {
      if (!d.participantes.includes(m.quem)) erros.push(`${onde}: "quem" deve ser ${d.participantes.join(", ")}.`);
    } else if (m.tipo === "gasto") {
      if (!ids.includes(m.categoria)) erros.push(`${onde}: "categoria" deve ser ${ids.join(", ")}.`);
    } else erros.push(`${onde}: "tipo" deve ser entrada ou gasto.`);
  });
  return erros;
}

// Conta o mês atual e o mês do prazo.
export function mesesAte(prazo, hoje) {
  const [ano, mes, dia] = prazo.split("-").map(Number);
  if (hoje > new Date(ano, mes - 1, dia, 23, 59, 59)) return 0;
  return (ano - hoje.getFullYear()) * 12 + (mes - 1 - hoje.getMonth()) + 1;
}

export function resumo(d) {
  const entradas = d.movimentos.filter((m) => m.tipo === "entrada");
  const gastos = d.movimentos.filter((m) => m.tipo === "gasto");
  const pendentes = d.aReceber.filter((r) => !r.recebido);
  const arrecadado = soma(entradas, "valor");
  const gasto = soma(gastos, "valor");
  return {
    arrecadado,
    gasto,
    naMao: arrecadado - gasto,
    receberMin: soma(pendentes, "minimo"),
    receberMax: soma(pendentes, "maximo"),
    porPessoa: d.participantes.map((nome) => ({ nome, total: soma(entradas.filter((m) => m.quem === nome), "valor") })),
    porCategoria: Object.fromEntries(d.categorias.map((c) => [c.id, soma(gastos.filter((m) => m.categoria === c.id), "valor")])),
  };
}

// Usa o valor mínimo da venda, para não contar com dinheiro incerto.
export function faltaPara(meta, r, meses, pessoas) {
  const hoje = Math.max(0, meta.valor - r.arrecadado);
  const aposVenda = Math.max(0, hoje - r.receberMin);
  const porMes = meses ? Math.ceil(aposVenda / meses) : null;
  return { hoje, aposVenda, porMes, porPessoa: porMes === null ? null : Math.ceil(aposVenda / meses / pessoas) };
}
