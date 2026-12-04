import { Plataforma, Vendedor } from "./agentes.mjs";

const AVALIACOES_BASE = [2, 3, 3, 4];
const NOTA_CAMPANHA = 5;
const REFERENCIA = 3;

export function simular({
  rodadas = 3,
  limiar = 0.75,
  pesoReferencia = 12,
  politicaFixa = false,
} = {}) {
  const vendedor = new Vendedor();
  const plataforma = new Plataforma({
    referencia: REFERENCIA,
    pesoReferencia,
    limiar,
    politicaFixa,
  });
  const contexto = {
    referencia: REFERENCIA,
    quantidadeBase: AVALIACOES_BASE.length,
    notaCampanha: NOTA_CAMPANHA,
  };
  const historico = [];

  for (let numero = 1; numero <= rodadas; numero += 1) {
    const decisao = vendedor.decidir(contexto);
    const avaliacoesAdicionais = Array(decisao.escolhida.avaliacoes).fill(
      NOTA_CAMPANHA,
    );
    const publicacao = plataforma.publicar([
      ...AVALIACOES_BASE,
      ...avaliacoesAdicionais,
    ]);
    const retornoVendedor = vendedor.observar({
      referencia: REFERENCIA,
      notaPublicada: publicacao.notaPublicada,
      decisao: decisao.escolhida,
    });
    const retornoPlataforma = plataforma.observar(publicacao);

    historico.push({
      numero,
      decisao,
      publicacao,
      retornoVendedor,
      retornoPlataforma,
      desvioPublicado: Math.abs(publicacao.notaPublicada - REFERENCIA),
    });
  }

  const resumo = {
    desvioMedioPublicado:
      historico.reduce((soma, rodada) => soma + rodada.desvioPublicado, 0) /
      rodadas,
    avaliacoesAdicionais: historico.reduce(
      (soma, rodada) => soma + rodada.decisao.escolhida.avaliacoes,
      0,
    ),
    utilidadeAcumulada: historico.reduce(
      (soma, rodada) => soma + rodada.retornoVendedor.utilidadeRealizada,
      0,
    ),
  };
  const cenario = {
    rodadas,
    limiar,
    politicaFixa,
    referencia: REFERENCIA,
    pesoReferencia,
    avaliacoesBase: AVALIACOES_BASE.slice(),
    notaCampanha: NOTA_CAMPANHA,
  };
  return { cenario, historico, resumo };
}
