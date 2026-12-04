import { parseArgs } from "node:util";
import { simular } from "./simulacao.mjs";

const AJUDA = `Uso: node prototipo/cli.mjs [opções]

  --rodadas N         Número de rodadas (mínimo 3, padrão 3)
  --limiar N          Desvio bruto que aciona a defesa (positivo, padrão 0.75)
  --peso-referencia N Peso da referência na defesa (inteiro positivo, padrão 12)
  --politica-fixa     Mantém a média simples para comparação
  --json              Emite o registro das rodadas em JSON
  --help              Mostra esta ajuda`;

const formatar = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
}).format;

function exibir({ cenario, historico, resumo }) {
  console.log("Inclusivo | Simulação de reputação");
  console.log(
    `Referência ${formatar(cenario.referencia)} | Limiar ${formatar(cenario.limiar)} | Peso na defesa ${cenario.pesoReferencia}`,
  );

  for (const rodada of historico) {
    const { decisao, publicacao, retornoVendedor, retornoPlataforma } = rodada;
    const estimativas = decisao.alternativas.map(
      (alternativa) =>
        `${alternativa.acao} ${formatar(alternativa.utilidadeEsperada)}`,
    );
    const { acao, avaliacoes, custo } = decisao.escolhida;
    const unidade = avaliacoes === 1 ? "avaliação" : "avaliações";
    console.log(`\nRodada ${rodada.numero}`);
    console.log(
      `  Ação       | campanha ${acao}, +${avaliacoes} ${unidade}, custo ${formatar(custo)}`,
    );
    console.log(
      `  Decisão    | fator ${formatar(decisao.fatorEsperado)}, utilidade esperada (${estimativas.join(" / ")})`,
    );
    console.log(
      `  Resposta   | ${publicacao.politica}, ${publicacao.quantidade} avaliações, nota bruta ${formatar(publicacao.notaBruta)}, nota pública ${formatar(publicacao.notaPublicada)}`,
    );
    console.log(
      `  Observação | ganho do vendedor ${formatar(retornoVendedor.ganhoObservado)}, utilidade realizada ${formatar(retornoVendedor.utilidadeRealizada)}, desvio bruto ${formatar(retornoPlataforma.desvioBruto)}`,
    );
    console.log(
      `  Adaptação  | próximo fator ${formatar(retornoVendedor.fatorParaProximaRodada)}, próxima política: ${retornoPlataforma.proximaPolitica} (${retornoPlataforma.motivo})`,
    );
  }

  console.log(
    `\nResumo | desvio médio publicado ${formatar(resumo.desvioMedioPublicado)}, avaliações adicionais ${resumo.avaliacoesAdicionais}, utilidade acumulada ${formatar(resumo.utilidadeAcumulada)}`,
  );
}

try {
  const { values } = parseArgs({
    options: {
      rodadas: { type: "string", default: "3" },
      limiar: { type: "string", default: "0.75" },
      "peso-referencia": { type: "string" },
      "politica-fixa": { type: "boolean" },
      json: { type: "boolean" },
      help: { type: "boolean" },
    },
  });
  if (values.help) {
    console.log(AJUDA);
  } else {
    const rodadas = Number(values.rodadas);
    const limiar = Number(values.limiar);
    const pesoInformado = values["peso-referencia"];
    const pesoReferencia =
      pesoInformado === undefined ? undefined : Number(pesoInformado);
    if (!Number.isSafeInteger(rodadas) || rodadas < 3) {
      throw new Error("--rodadas deve ser um inteiro maior ou igual a 3.");
    }
    if (!Number.isFinite(limiar) || limiar <= 0) {
      throw new Error("--limiar deve ser um número positivo.");
    }
    if (
      pesoReferencia !== undefined &&
      (!Number.isSafeInteger(pesoReferencia) || pesoReferencia <= 0)
    ) {
      throw new Error("--peso-referencia deve ser um inteiro positivo.");
    }

    const resultado = simular({
      rodadas,
      limiar,
      pesoReferencia,
      politicaFixa: values["politica-fixa"],
    });
    if (values.json) {
      console.log(JSON.stringify(resultado, null, 2));
    } else {
      exibir(resultado);
    }
  }
} catch (erro) {
  console.error(`${erro.message}\n\n${AJUDA}`);
  process.exitCode = 1;
}
