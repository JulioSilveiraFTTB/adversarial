export const CAMPANHAS = Object.freeze({
  nenhuma: Object.freeze({ avaliacoes: 0, custo: 0 }),
  regular: Object.freeze({ avaliacoes: 1, custo: 0.08 }),
  ampliada: Object.freeze({ avaliacoes: 4, custo: 0.6 }),
});

export const MEDIA_SIMPLES = "média simples";
export const MEDIA_REGULARIZADA = "média regularizada";

export class Vendedor {
  // Fração do ganho nominal que o vendedor espera ver na nota pública.
  #fatorEsperado = 1;

  #ganhoNominal(avaliacoes, { referencia, quantidadeBase, notaCampanha }) {
    return (
      (avaliacoes * (notaCampanha - referencia)) / (quantidadeBase + avaliacoes)
    );
  }

  decidir(contexto) {
    const alternativas = Object.entries(CAMPANHAS).map(([acao, campanha]) => {
      const ganhoNominal = this.#ganhoNominal(campanha.avaliacoes, contexto);
      const utilidadeEsperada =
        ganhoNominal * this.#fatorEsperado - campanha.custo;
      return { acao, ...campanha, ganhoNominal, utilidadeEsperada };
    });

    const escolhida = alternativas.reduce((melhor, candidata) =>
      candidata.utilidadeEsperada > melhor.utilidadeEsperada
        ? candidata
        : melhor,
    );
    return { fatorEsperado: this.#fatorEsperado, alternativas, escolhida };
  }

  observar({ referencia, notaPublicada, decisao }) {
    const ganhoObservado = notaPublicada - referencia;
    if (decisao.ganhoNominal > 0) {
      this.#fatorEsperado = ganhoObservado / decisao.ganhoNominal;
    }
    return {
      ganhoObservado,
      utilidadeRealizada: ganhoObservado - decisao.custo,
      fatorParaProximaRodada: this.#fatorEsperado,
    };
  }
}

export class Plataforma {
  #politica = MEDIA_SIMPLES;

  constructor({ referencia, pesoReferencia, limiar, politicaFixa }) {
    this.referencia = referencia;
    this.pesoReferencia = pesoReferencia;
    this.limiar = limiar;
    this.politicaFixa = politicaFixa;
  }

  publicar(avaliacoes) {
    const soma = avaliacoes.reduce((total, nota) => total + nota, 0);
    const quantidade = avaliacoes.length;
    const notaBruta = soma / quantidade;
    const peso =
      this.#politica === MEDIA_REGULARIZADA ? this.pesoReferencia : 0;
    const notaPublicada = (soma + peso * this.referencia) / (quantidade + peso);
    return { politica: this.#politica, quantidade, notaBruta, notaPublicada };
  }

  observar({ notaBruta }) {
    const desvioBruto = notaBruta - this.referencia;
    const atingiuLimiar = desvioBruto >= this.limiar;
    let motivo = "Desvio bruto abaixo do limiar";
    if (this.politicaFixa) {
      motivo = "Média simples mantida no cenário de comparação";
    } else if (this.#politica === MEDIA_REGULARIZADA) {
      motivo = "Regularização mantida após o alerta anterior";
    } else if (atingiuLimiar) {
      this.#politica = MEDIA_REGULARIZADA;
      motivo = "Desvio bruto atingiu o limiar";
    }
    return {
      desvioBruto,
      atingiuLimiar,
      proximaPolitica: this.#politica,
      motivo,
    };
  }
}
