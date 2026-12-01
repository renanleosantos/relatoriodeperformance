/*
 * Index Extractor — núcleo reutilizável de extração Clear
 *
 * Dependência opcional para PDFs: PDF.js 3.11+ carregado como globalThis.pdfjsLib.
 * Este arquivo não contém HTML, CSS, DOM, gráficos ou armazenamento local.
 *
 * API principal:
 *   IndexExtractorClear.processarTexto(texto, nomeArquivo, loteId)
 *   IndexExtractorClear.importarArquivos(files, opcoes)
 *   IndexExtractorClear.filtrarOperacoes(operacoes, filtro)
 *   IndexExtractorClear.agruparNotas(operacoes)
 *   IndexExtractorClear.agruparPorAtivo(operacoes)
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(root);
  else root.IndexExtractorClear = factory(root);
})(typeof globalThis !== "undefined" ? globalThis : this, function (globalThis) {
  "use strict";

    function parseNumeroBr(valor) {
      if (valor === null || valor === undefined) return 0;
      let s = String(valor).replace(/R\$/gi, "").replace(/\s+/g, "").trim();
      if (!s || s === "-") return 0;
      let negativoPorParenteses = /^\(.*\)$/.test(s);
      s = s.replace(/[()]/g, "").replace(/[^\d,.-]/g, "");
      if (s.includes(",") && s.includes(".")) {
        s = s.replace(/\./g, "").replace(",", ".");
      } else if (s.includes(",")) {
        s = s.replace(",", ".");
      } else if (/^-?\d{1,3}(?:\.\d{3})+$/.test(s)) {
        s = s.replace(/\./g, "");
      }
      let num = Number(s);
      if (!Number.isFinite(num)) return 0;
      if (negativoPorParenteses) num = -Math.abs(num);
      return Number(num.toFixed(2));
    }

    function parseQuantidadeBr(valor) {
      if (valor === null || valor === undefined) return 0;
      let s = String(valor).replace(/\s+/g, "").trim();
      if (!s || s === "-") return 0;
      if (s.includes(",") && s.includes(".")) {
        s = s.replace(/\./g, "").replace(",", ".");
      } else if (s.includes(",")) {
        s = s.replace(",", ".");
      } else if (/^-?\d{1,3}(?:\.\d{3})+$/.test(s)) {
        s = s.replace(/\./g, "");
      }
      const num = Number(s);
      return Number.isFinite(num) ? num : 0;
    }

    function parseNumeroBrPrecisao(valor) {
      if (valor === null || valor === undefined) return 0;
      let s = String(valor).replace(/R\$/gi, "").replace(/\s+/g, "").trim();
      if (!s || s === "-") return 0;
      const negativoPorParenteses = /^\(.*\)$/.test(s);
      s = s.replace(/[()]/g, "").replace(/[^\d,.-]/g, "");
      if (s.includes(",") && s.includes(".")) s = s.replace(/\./g, "").replace(",", ".");
      else if (s.includes(",")) s = s.replace(",", ".");
      else if (/^-?\d{1,3}(?:\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
      let num = Number(s);
      if (!Number.isFinite(num)) return 0;
      if (negativoPorParenteses) num = -Math.abs(num);
      return num;
    }

    function normalizarCodigoAtivo(rawEspecificacao) {
      let txt = String(rawEspecificacao || "")
        .toUpperCase()
        .replace(/\b(?:FRACION[ÁA]?RIO|ION[ÁA]?RIO|FRAC|VISTA|[ÀA]\s*VISTA|OP[CÇ][ÕO]ES|OP[CÇ][AÃ]O|TERMO|DAY\s*TRADE|DAYTRADE|NORMAL|FUTURO|ON|PN|PNA|PNB|UNT|NM|N1|N2|MB)\b/g, " ")
        .replace(/[^A-Z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      if (!txt) return "";

      if (/^[A-Z]{2,5}\s+[FGHJKMNQUVXZ]\d{2,4}$/.test(txt)) return txt;
      const tickerExplicito = txt.match(/\b([A-Z]{4,8}\d{1,2}F?)\b/);
      if (tickerExplicito) {
        const ticker = tickerExplicito[1];
        return ticker.endsWith("F") && ticker.length > 5 ? ticker.slice(0, -1) : ticker;
      }

      const mapaConhecidos = [
        { re: /\b(?:GRND3?|GRENDENE|GRNDONNM)\b/, ticker: "GRND3" },
        { re: /\b(?:ITUB[134]?|ITAU\s*UNIBANCO|ITA[UÚ])\b/, ticker: "ITUB4" },
        { re: /\b(?:MGLU3?|MAGAZ3?|MAGAZINE\s*LUIZA)\b/, ticker: "MGLU3" },
        { re: /\b(?:WEGE3?|WEG|WEGEONNM)\b/, ticker: "WEGE3" },
        { re: /\b(?:PETR[34]F?|PETROBRAS)\b/, ticker: "PETR4" },
        { re: /\b(?:VALE3?|VALE)\b/, ticker: "VALE3" }
      ];

      for (const item of mapaConhecidos) {
        if (item.re.test(txt)) {
          return item.ticker;
        }
      }

      const tokens = txt.split(" ");
      for (const tk of tokens) {
        if (/^[A-Z]{3,8}\d{1,2}F?$/.test(tk)) {
          return tk.length > 5 && tk.endsWith("F") ? tk.slice(0, -1) : tk;
        }
      }

      const siglaBase = tokens.find((tk) => /^[A-Z]{3,8}$/.test(tk));
      if (siglaBase) {
        if (siglaBase === "GRND") return "GRND3";
        if (siglaBase === "ITUB") return "ITUB4";
        if (siglaBase === "MGLU" || siglaBase === "MAGAZ") return "MGLU3";
        if (siglaBase === "WEGE") return "WEGE3";
        return siglaBase;
      }

      return tokens[0] || "";
    }

    function formatarMoedaBr(valor) {
      const num = Number(valor) || 0;
      const sinal = num < 0 ? "-" : "";
      const absFormatado = Math.abs(num).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
      return `${sinal}R$ ${absFormatado}`;
    }

    function formatarNumeroBr(valor, decimais = 2) {
      const num = Number(valor) || 0;
      return num.toLocaleString("pt-BR", {
        minimumFractionDigits: decimais,
        maximumFractionDigits: decimais
      });
    }

    function formatarQtdBr(qtd) {
      const num = Number(qtd) || 0;
      const temDecimal = Math.abs(num % 1) > 0;
      return num.toLocaleString("pt-BR", {
        minimumFractionDigits: temDecimal ? 2 : 0,
        maximumFractionDigits: 2
      });
    }

    function parseDataBr(dataStr) {
      const m = String(dataStr || "").trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (!m) return null;
      const dia = Number(m[1]);
      const mes = Number(m[2]);
      const ano = Number(m[3]);
      if (dia < 1 || dia > 31 || mes < 1 || mes > 12 || ano < 1900) return null;
      const dataReal = new Date(Date.UTC(ano, mes - 1, dia));
      if (dataReal.getUTCFullYear() !== ano || dataReal.getUTCMonth() !== mes - 1 || dataReal.getUTCDate() !== dia) return null;
      return {
        ano,
        iso: `${String(ano).padStart(4, "0")}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`,
        rank: Number(`${ano}${String(mes).padStart(2, "0")}${String(dia).padStart(2, "0")}`)
      };
    }

    /**
     * Classifica automaticamente o Tipo (DT ou ST) por ativo:
     * - DT: mesma data com compra e venda do mesmo ativo
     * - ST: dias diferentes ou compra/venda sem fechamento no mesmo dia
     */
    function obterTipoNotaClear(op) {
      const ativo = String(op?.ativo || "").trim().toUpperCase();
      const tipo = String(op?.tipo || "").trim().toUpperCase();
      return /^(?:WDO|WIN|BIT)/.test(ativo) && tipo === "DT" ? "NOTA_2" : "NOTA_1";
    }
    function obterMultiplicadorFuturo(ativo) {
      const codigo = String(ativo || "").trim().toUpperCase();
      if (/^WDO/.test(codigo)) return 10;
      if (/^WIN/.test(codigo)) return 0.2;
      if (/^BIT/.test(codigo)) return 0.01;
      return 0;
    }
    function rotuloCompraVenda(op) {
      return op && op.fifoPar ? "C/V" : String(op?.cv || "");
    }

    function classificarEAtualizarOperacoes(listaOps) {
      const porAtivoData = new Map();
      for (const op of listaOps) {
        const ativoKey = String(op.ativo || "").trim().toUpperCase();
        const dt = parseDataBr(op.data);
        if (!ativoKey || !dt) continue;
        const key = `${ativoKey}|${dt.iso}`;
        if (!porAtivoData.has(key)) porAtivoData.set(key, { compra: false, venda: false });
        const grupo = porAtivoData.get(key);
        if (String(op.cv).toUpperCase() === "V") grupo.venda = true;
        else grupo.compra = true;
      }

      return listaOps.map((op) => {
        const tipoAtual = String(op.tipo || "").trim().toUpperCase();
        const dt = parseDataBr(op.data);
        const key = `${String(op.ativo || "").trim().toUpperCase()}|${dt ? dt.iso : ""}`;
        const grupoDia = porAtivoData.get(key);
        const ehFuturoNota2 = /^(?:WDO|WIN|BIT)/i.test(String(op.ativo || ""));
        const tipoCalculado = ehFuturoNota2
          ? "DT"
          : op.tipoManual
          ? (tipoAtual === "DT" ? "DT" : "ST")
          : (grupoDia && grupoDia.compra && grupoDia.venda ? "DT" : "ST");
        const cvRaw = String(op.cv || "C").toUpperCase();
        const cvNorm = cvRaw === "V" ? "V" : cvRaw === "P" ? "P" : "C";
        const qtd = Number(op.qtd) || 0;
        const compra = cvNorm === "V" ? 0 : (Number(op.compra) || 0);
        const venda = cvNorm === "C" ? 0 : (Number(op.venda) || 0);
        let valorOp = Number(op.valorOp);
        if (!Number.isFinite(valorOp) || valorOp === 0) {
          const precoRef = cvNorm === "C" ? compra : venda;
          valorOp = Number((qtd * precoRef).toFixed(2));
        }
        const valorOpOriginal = Number.isFinite(Number(op.valorOpOriginal))
          ? Number(op.valorOpOriginal)
          : valorOp;
        const taxaLiq = -Math.abs(Number(op.taxaLiq) || 0);
        const emol = -Math.abs(Number(op.emol !== undefined ? op.emol : op.taxaBmf) || 0);
        const taxaBmf = -Math.abs(Number(op.taxaBmf) || 0);
        const taxaRegistro = -Math.abs(Number(op.taxaRegistro) || 0);
        const taxaOp = -Math.abs(Number(op.taxaOp) || 0);
        const irrf1 = -Math.abs(Number(op.irrf1) || 0);
        const impostos = -Math.abs(Number(op.impostos) || 0);
        // O IRRF projetado é informativo e não representa débito liquidado.
        // O total efetivo da nota considera somente os custos lançados.
        const totalCustos = Number((taxaLiq + emol + taxaBmf + taxaRegistro + taxaOp + impostos).toFixed(2));
        const dcRaw = String(op.dc || "").toUpperCase();
        const dcNorm = dcRaw === "C" || dcRaw === "D" ? dcRaw : "";
        const multiplicadorFuturo = obterMultiplicadorFuturo(op.ativo);
        const ehParFIFOFuturo = Boolean(op.fifoPar) && multiplicadorFuturo > 0 && Number.isFinite(compra) && Number.isFinite(venda);
        const resultadoFIFOSinalizado = ehParFIFOFuturo
          ? Number(((venda - compra) * multiplicadorFuturo).toFixed(2))
          : null;
        if (ehParFIFOFuturo) {
          valorOp = Math.abs(resultadoFIFOSinalizado);
        }
        const impactoOperacao = ehParFIFOFuturo
          ? resultadoFIFOSinalizado
          : multiplicadorFuturo > 0 && dcNorm
            ? (dcNorm === "D" ? -Math.abs(valorOp) : Math.abs(valorOp))
            : (cvNorm === "V" ? Math.abs(valorOp) : -Math.abs(valorOp));
        const valorNota = Number((impactoOperacao + totalCustos).toFixed(2));
        const valorLiq = valorNota;
        // O resultado apresentado é o líquido final da operação: ações usam
        // Compra/Venda para o sinal; futuros preservam a semântica financeira D/C.
        // Os custos já estão assinados como débitos negativos.
        const resultadoDia = valorLiq;
        const dcFinal = ehParFIFOFuturo ? (impactoOperacao >= 0 ? "C" : "D") : (dcNorm || (impactoOperacao >= 0 ? "C" : "D"));
        return {
          ...op,
          ativo: String(op.ativo || "").trim().toUpperCase(),
          tipo: tipoCalculado,
          cv: cvNorm,
          qtd,
          compra,
          venda,
          valorOp,
          valorOpOriginal,
          multiplicadorFuturo: multiplicadorFuturo || null,
          formulaValorOp: ehParFIFOFuturo ? `(venda - compra) × ${String(multiplicadorFuturo).replace(".", ",")}` : "",
          taxaLiq,
          emol,
          taxaBmf,
          taxaRegistro,
          taxaOp,
          irrf1,
          impostos,
          totalCustos,
          valorNota,
          valorLiq,
          resultadoDia,
          notaFormato: op.notaFormato || (ehFuturoNota2 ? "NOTA_2" : "NOTA_1"),
          camposNota: op.camposNota || {},
          totalLiquidoHash: Number.isFinite(Number(op.totalLiquidoHash)) ? Number(op.totalLiquidoHash) : null,
          totalLiquidoHashDc: op.totalLiquidoHashDc || "",
          totalLiquidoNotaOficial: Number.isFinite(Number(op.totalLiquidoNotaOficial)) ? Number(op.totalLiquidoNotaOficial) : null,
          totalLiquidoNotaDc: op.totalLiquidoNotaDc || "",
          totalCustosOperacionaisOficial: Number.isFinite(Number(op.totalCustosOperacionaisOficial)) ? Number(op.totalCustosOperacionaisOficial) : null,
          totalCustosOperacionaisDc: op.totalCustosOperacionaisDc || "",
          dc: dcFinal,
          tipoNota: obterTipoNotaClear({ ativo: String(op.ativo || "").trim().toUpperCase(), tipo: tipoCalculado })
        };
      });
    }

    function extrairValorResumo(texto, padraoRotulo) {
      const linhas = String(texto || "").split(/\r?\n/);
      const reRotulo = new RegExp(padraoRotulo, "i");
      const reNumero = /-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d+(?:[.,]\d+)?/g;
      for (let i = 0; i < linhas.length; i++) {
        const linha = linhas[i];
        const mRotulo = reRotulo.exec(linha);
        reRotulo.lastIndex = 0;
        if (!mRotulo) continue;
        const colunaRotulo = mRotulo.index;
        const fimRotulo = mRotulo.index + mRotulo[0].length;
        const inicioDepoisRotulo = fimRotulo;
        const mesmaLinha = Array.from(linha.slice(inicioDepoisRotulo).matchAll(reNumero));
        if (mesmaLinha.length) {
          const cand = mesmaLinha[0];
          const trechoAntesValor = linha.slice(inicioDepoisRotulo, inicioDepoisRotulo + cand.index);
          if (!/\b(?:Taxas?|IRRF|Total|Emolumentos|Impostos|Ajuste)\b/i.test(trechoAntesValor)) {
            const fim = linha.slice(inicioDepoisRotulo + cand.index + cand[0].length);
            const dc = fim.match(/^\s*\|?\s*([DC])\b/i);
            return { valor: parseNumeroBr(cand[0]), dc: dc ? dc[1].toUpperCase() : "" };
          }
        }
        // Nos rodapés Clear, vários rótulos ficam numa linha e os valores alinhados logo abaixo.
        for (let j = i + 1; j < Math.min(linhas.length, i + 4); j++) {
          const candidatos = Array.from(linhas[j].matchAll(reNumero));
          if (!candidatos.length) continue;
          const aDireita = candidatos.find((c) => c.index >= fimRotulo - 3);
          const cand = aDireita || candidatos.reduce((best, atual) => Math.abs(atual.index - fimRotulo) < Math.abs(best.index - fimRotulo) ? atual : best);
          const fim = linhas[j].slice(cand.index + cand[0].length);
          const dc = fim.match(/^\s*\|?\s*([DC])\b/i);
          return { valor: parseNumeroBr(cand[0]), dc: dc ? dc[1].toUpperCase() : "" };
        }
      }
      return { valor: 0, dc: "" };
    }

    function extrairEmolumentosResumo(texto) {
      return extrairValorResumo(texto, "Emolumentos");
    }

    function extrairLiquidoOficialDaNota(texto) {
      const conteudo = String(texto || "");
      const mLiquidoPara = conteudo.match(/L[ií]quido\s+para\s+\d{2}\/\d{2}\/\d{4}\s+(-?\d[\d.,]*)\s*([DC])/i);
      if (mLiquidoPara) {
        const valor = Math.abs(parseNumeroBr(mLiquidoPara[1]));
        return mLiquidoPara[2].toUpperCase() === "D" ? -valor : valor;
      }
      const totalNota = extrairValorResumo(conteudo, "Total\\s+l[ií]quido\\s+da\\s+nota");
      if (totalNota.dc === "C" || totalNota.dc === "D") {
        const valor = Math.abs(Number(totalNota.valor) || 0);
        return totalNota.dc === "D" ? -valor : valor;
      }
      return null;
    }

    function valorResumoComSinal(resumo) {
      const valor = Math.abs(Number(resumo?.valor) || 0);
      const dc = String(resumo?.dc || "").toUpperCase();
      return dc === "D" ? -valor : dc === "C" ? valor : valor;
    }

    function resumoFinanceiro(valor, dc = "") {
      const n = Math.abs(Number(valor) || 0);
      const sinal = String(dc || "").toUpperCase();
      return { valor: Number(n.toFixed(2)), dc: sinal === "D" || sinal === "C" ? sinal : "", signed: sinal === "D" ? -n : sinal === "C" ? n : n };
    }

    function parsearTextoPdfParaOperacoes(textoCompleto, nomeArquivo, loteId) {
      const texto = String(textoCompleto || "").replace(/\u00a0/g, " ");
      const textoSemMarcadores = texto.replace(/---\s*P[aá]gina\s+\d+\s*---/gi, " ").replace(/\f/g, "\n");
      const extraidas = [];
      const contagemMarcadores = (texto.match(/---\s*P[aá]gina\s+\d+\s*---/gi) || []).length;
      const diagnostico = {
        arquivo: String(nomeArquivo || "PDF sem nome"),
        caracteres: texto.trim().length,
        paginas: contagemMarcadores || (((texto.replace(/\f+$/g, "").match(/\f/g) || []).length) + (texto.trim() ? 1 : 0)),
        blocosNota: 0,
        blocosSemOperacoes: 0,
        linhasLidas: 0,
        linhasCandidatas: 0,
        linhasReconhecidas: 0,
        linhasNaoReconhecidas: 0,
        operacoes: 0,
        motivo: ""
      };
      if (!textoSemMarcadores.trim()) {
        diagnostico.motivo = "PDF sem texto pesquisável; pode ser digitalizado como imagem e exigir OCR.";
        return { operacoes: extraidas, diagnostico };
      }

      const reCabecalhoNota = /Nr\.?\s*(?:da\s*)?nota|N[º°o]?\s*(?:da\s*)?nota|Nota\s*(?:n[º°o]?\s*)?(?:de\s*)?corretagem/ig;
      const cabecalhos = Array.from(textoSemMarcadores.matchAll(reCabecalhoNota));
      let fontes;
      if (cabecalhos.length) {
        fontes = cabecalhos.map((m, idx) => textoSemMarcadores.slice(m.index, idx + 1 < cabecalhos.length ? cabecalhos[idx + 1].index : textoSemMarcadores.length));
      } else {
        fontes = [textoSemMarcadores];
      }
      diagnostico.blocosNota = fontes.length;

      const extrairNumeroNotaDoBloco = (bloco) => {
        const mPertoRotulo = bloco.match(/Nr\.?\s*(?:da\s*)?nota[\s\S]{0,900}?([1-9]\d{1,9}(?:\.\d{3})*)\s+\d{1,2}\s+\d{2}\/\d{2}\/\d{4}/i);
        if (mPertoRotulo && mPertoRotulo[1]) return mPertoRotulo[1].replace(/[.\s]/g, "");
        const padroesExplicitos = [
          /(?:Nr\.?\s*(?:da\s*)?nota|N[º°o]?\s*(?:da\s*)?nota|Nota\s*n[º°o]?|Nota\s*(?:de\s*)?corretagem)\s*[:#\-\s]*0*([1-9]\d*(?:[.\s]\d{3})*)/i,
          /\bNr\.?\s*[:#\-]?\s*0*([1-9]\d*(?:[.\s]\d{3})*)\b/i
        ];
        for (const re of padroesExplicitos) {
          const m = bloco.match(re);
          if (m && m[1]) {
            const limpo = m[1].replace(/[.\s]/g, "");
            if (/^\d{3,10}$/.test(limpo) && !/^(?:19|20)\d{2}$/.test(limpo)) return limpo;
          }
        }
        return "";
      };

      const extrairDataPregao = (bloco) => {
        const idxRotulo = bloco.search(/Data\s*(?:do\s*)?preg[aã]o/i);
        if (idxRotulo >= 0) {
          const trecho = bloco.slice(idxRotulo, idxRotulo + 260);
          const m = trecho.match(/\b(\d{2}\/\d{2}\/\d{4})\b/);
          if (m && parseDataBr(m[1])) return m[1];
        }
        const primeiraData = bloco.match(/\b(\d{2}\/\d{2}\/\d{4})\b/);
        return primeiraData && parseDataBr(primeiraData[1]) ? primeiraData[1] : "";
      };

      const ratearCentavos = (valor, pesos) => {
        if (!pesos.length) return [];
        const totalCents = Math.round((Number(valor) || 0) * 100);
        const pesosPositivos = pesos.map((p) => Math.max(0, Number(p) || 0));
        const somaPesos = pesosPositivos.reduce((a, b) => a + b, 0);
        const totalPeso = somaPesos || pesos.length;
        let alocado = 0;
        return pesos.map((peso, idx) => {
          if (idx === pesos.length - 1) return (totalCents - alocado) / 100;
          const parcela = Math.round(totalCents * (somaPesos ? peso : 1) / totalPeso);
          alocado += parcela;
          return parcela / 100;
        });
      };

      const extrairValorPorPadrao = (bloco, padrao) => extrairValorResumo(bloco, padrao);
      fontes.forEach((bloco, idxBloco) => {
        const dataPregao = extrairDataPregao(bloco);
        const nrNota = extrairNumeroNotaDoBloco(bloco);
        const liquidoNotaOficial = extrairLiquidoOficialDaNota(bloco);
        const notaGrupoId = `${String(loteId || nomeArquivo || "pdf")}|${idxBloco}|${nrNota || ""}|${dataPregao || ""}`;
        const taxaLiqResumo = extrairValorPorPadrao(bloco, "Taxa\\s*(?:de\\s*)?liquida[cç][aã]o");
        const taxaRegResumo = extrairValorPorPadrao(bloco, "Taxa\\s*(?:de\\s*)?registro");
        const emolResumo = extrairEmolumentosResumo(bloco);
        const taxaBmfResumo = extrairValorPorPadrao(bloco, "Taxas?\\s*BM&F");
        const taxaOpResumo = extrairValorPorPadrao(bloco, "Taxa\\s*operacional");
        const outrosCustosResumo = extrairValorPorPadrao(bloco, "\\+?\\s*Outros\\s*Custos");
        const impostosResumo = extrairValorPorPadrao(bloco, "Impostos");
        const irrfOperacionalResumo = extrairValorPorPadrao(bloco, "IRRF\\s*Operacional");
        const ajustePosicaoResumo = extrairValorPorPadrao(bloco, "Ajuste\\s*de\\s*Posi[cç][aã]o");
        const ajusteDayTradeResumo = extrairValorPorPadrao(bloco, "Ajuste\\s*Day\\s*Trade");
        const totalCustosOperacionaisResumo = extrairValorPorPadrao(bloco, "Total\\s*de\\s*Custos\\s*Operacionais|Total\\s*Custos\\s*/?\\s*Despesas");
        const totalLiquidoHashResumo = extrairValorPorPadrao(bloco, "Total\\s*L[ií]quido\\s*\\(#\\)");
        const totalLiquidoNotaResumo = extrairValorPorPadrao(bloco, "Total\\s*L[ií]quido\\s*da\\s*nota");
        const liquidoD2Resumo = extrairValorPorPadrao(bloco, "L[ií]quido\\s*para");
        let irrfResumo = 0;
        let irrfDayTradeBaseResumo = { valor: 0, dc: "" };
        let irrfDayTradeProjResumo = 0;
        const possuiLinhaIrrfDayTrade = /IRRF\s*Day\s*Trade/i.test(bloco);
        const possuiProjecaoIrrf = /IRRF\s*Day\s*Trade[\s\S]{0,180}(?:proj\.?|proje[cç][aã]o)/i.test(bloco);
        if (possuiLinhaIrrfDayTrade) {
          irrfDayTradeBaseResumo = extrairValorPorPadrao(bloco, "IRRF\\s*Day\\s*Trade\\s*(?:Base)?(?!\\s*\\(?\\s*proj)");
        }
        if (possuiLinhaIrrfDayTrade && /IRRF\s*Day\s*Trade\s*\(?\s*proj\.?\s*\)?/i.test(bloco)) {
          irrfDayTradeProjResumo = extrairValorPorPadrao(bloco, "IRRF\\s*Day\\s*Trade\\s*\\(?\\s*proj\\.?\\s*\\)?").valor;
        } else if (possuiLinhaIrrfDayTrade && possuiProjecaoIrrf) {
          irrfDayTradeProjResumo = extrairValorPorPadrao(bloco, "Proje[cç][aã]o").valor;
        } else {
          irrfResumo = extrairValorPorPadrao(bloco, "IRRF\\s*s\\/?\\s*opera[cç][õo]es").valor;
        }
        // IRRF e Impostos são componentes distintos e permanecem separados para conferência.

        const linhas = bloco.split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
        const opsBloco = [];
        for (const linha of linhas) {
          diagnostico.linhasLidas += 1;
          if (/(?:Valor\s*l[ií]quido|Taxa\s*de\s*liquida[cç][aã]o|Taxa\s*(?:de\s*)?registro|Total\s*CBLC|Emolumentos|Taxas?\s*BM&F|Total\s*Bovespa|Taxa\s*operacional|IRRF|Total\s*custos|L[ií]quido\s*para)/i.test(linha)) continue;
          const linhaNegocio = linha.replace(/^\s*\d+\s*[-–]\s*BOVESPA\s+/i, "");
          if (!/^\s*[CV]\s+/i.test(linhaNegocio) || !/\d/.test(linhaNegocio)) continue;
          diagnostico.linhasCandidatas += 1;
          // Clear antigo: C/V | mercadoria | vencimento | quantidade | preço | tipo | valor | D/C | taxa.
          // Clear ações: 1-BOVESPA | C/V | mercado | ativo | obs. | quantidade | preço | valor | D/C.
          const cauda = linhaNegocio.match(/^(.*?)\s+(-?\d[\d.,]*)\s+([DC])(?:\s+(-?\d[\d.,]*))?\s*$/i);
          if (!cauda) continue;
          const prefixo = cauda[1].trim();
          const valorOp = Math.abs(parseNumeroBr(cauda[2]));
          const dc = cauda[3].toUpperCase();
          const taxaOpLinha = parseNumeroBr(cauda[4] || 0);
          const inicio = prefixo.match(/^([CV])\s+([\s\S]+)$/i);
          if (!inicio) continue;
          const cv = inicio[1].toUpperCase();
          const corpo = inicio[2].trim();
          const tipoNegocioMatch = corpo.match(/\b(DAY\s*TRADE|DAYTRADE|NORMAL|TERMO|OP[CÇ][ÕO]ES?|SWING\s*TRADE)\b/i);
          const tipoNegocio = tipoNegocioMatch ? tipoNegocioMatch[1].toUpperCase().replace(/\s+/g, " ") : "";
          const corpoNumerico = tipoNegocioMatch ? corpo.replace(tipoNegocioMatch[0], " ") : corpo;
          const padraoNumeroLinha = "(?:\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:[.,]\\d+)?)";
          const marcadorDayTrade = new RegExp(`\\bD\\s+${padraoNumeroLinha}\\s+${padraoNumeroLinha}\\s*$`, "i").test(corpoNumerico);
          const reNumero = /-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d+(?:[.,]\d+)?/g;
          const numeros = Array.from(corpoNumerico.matchAll(reNumero));
          if (numeros.length < 2) continue;
          const tokenQtd = numeros[numeros.length - 2];
          const tokenPreco = numeros[numeros.length - 1];
          const vencimento = corpo.match(/@?\s*(\d{2}\/\d{2}\/\d{4})/);
          const ativoBrutoSemObs = vencimento ? corpo.slice(0, vencimento.index) : corpo.slice(0, tokenQtd.index);
          const ativoBruto = ativoBrutoSemObs.replace(/\s+D\s*$/i, "");
          const ativo = normalizarCodigoAtivo(ativoBruto);
          const qtd = parseQuantidadeBr(tokenQtd[0]);
          const preco = parseNumeroBrPrecisao(tokenPreco[0]);
          if (!ativo || !qtd || !Number.isFinite(preco) || !Number.isFinite(valorOp)) continue;
          diagnostico.linhasReconhecidas += 1;
          const ehDt = /DAY\s*TRADE|DAYTRADE/i.test(tipoNegocio) || marcadorDayTrade;
          const ehStExplicito = /NORMAL|SWING\s*TRADE/i.test(tipoNegocio);
          opsBloco.push({
            id: `op_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            loteId,
            loteNome: nomeArquivo,
            data: dataPregao,
            nota: nrNota,
            notaGrupoId,
            liquidoNotaOficial,
            ativo,
            tipo: ehDt ? "DT" : "ST",
            tipoManual: Boolean(ehDt || ehStExplicito),
            cv,
            qtd,
            compra: cv === "C" ? preco : 0,
            venda: cv === "V" ? preco : 0,
            valorOp,
            taxaLiq: 0,
            emol: 0,
            taxaBmf: 0,
            taxaRegistro: 0,
            taxaOp: 0,
            irrf1: 0,
            irrfDayTradeProj: 0,
            impostos: 0,
            dc,
            notaFormato: "NOTA_1",
            camposNota: {}
          });
        }

        if (!opsBloco.length) {
          diagnostico.blocosSemOperacoes += 1;
          return;
        }
        const ehNota2 = opsBloco.some((op) => /^(?:WDO|WIN|BIT)/i.test(String(op.ativo || "")))
          || /(?:Valor\s+dos\s+Neg[oó]cios|Total\s+L[ií]quido\s*\(#\)|Taxa\s*BM&F)/i.test(bloco);
        // Custos comuns da nota são divididos igualmente entre as operações; o sinal D/C não altera o rateio.
        const pesos = opsBloco.map(() => 1);
        const taxasPorLinha = opsBloco.reduce((a, op) => a + (Number(op.taxaOp) || 0), 0);
        const taxaOpAdicional = Math.max(0, Number((taxaOpResumo.valor - taxasPorLinha).toFixed(2)));
        // Taxa Operacional da Nota 2 (futuros) não deve contaminar a Nota 1 (ações).
        // Outros custos permanecem alocados separadamente, se vierem explicitamente na nota.
        const taxaOpEOutros = Number(((ehNota2 ? taxaOpAdicional : 0) + outrosCustosResumo.valor).toFixed(2));
        const encargos = [
          ["taxaLiq", taxaLiqResumo.valor],
          ["emol", emolResumo.valor],
          ["taxaBmf", taxaBmfResumo.valor],
          ["taxaRegistro", taxaRegResumo.valor],
          ["taxaOp", taxaOpEOutros],
          ["irrf1", irrfResumo],
          ["impostos", impostosResumo.valor]
        ];
        for (const [campo, valor] of encargos) {
          const partes = ratearCentavos(valor, pesos);
          opsBloco.forEach((op, idx) => { op[campo] = Number((Number(op[campo] || 0) + (partes[idx] || 0)).toFixed(2)); });
        }
        if (irrfDayTradeProjResumo) {
          const partesProjecao = ratearCentavos(irrfDayTradeProjResumo, pesos);
          opsBloco.forEach((op, idx) => {
            op.irrfDayTradeProj = Number((partesProjecao[idx] || 0).toFixed(2));
          });
        }
        // Na Nota 1 — Ações, a taxa operacional não faz parte do custo
        // operacional usado neste relatório. O texto da nota pode conter
        // referências genéricas a "Taxa operacional" em outras áreas, o que
        // não deve ser rateado entre as operações. Na Nota 2, o campo próprio
        // de futuros continua disponível quando efetivamente informado.
        if (!ehNota2) {
          taxaOpResumo.valor = 0;
          taxaOpResumo.dc = "";
        }
        const valorNegociosResumo = ehNota2
          ? (extrairValorPorPadrao(bloco, "Valor\\s+dos\\s+Neg[oó]cios") || { valor: 0, dc: "" })
          : (extrairValorPorPadrao(bloco, "Valor\\s+L[ií]quido\\s+das\\s+Opera[cç][õo]es") || { valor: 0, dc: "" });
        const totalCustosResumo = totalCustosOperacionaisResumo.valor || (
          taxaLiqResumo.valor + taxaRegResumo.valor + emolResumo.valor + taxaBmfResumo.valor + taxaOpResumo.valor + outrosCustosResumo.valor + impostosResumo.valor + irrfResumo
        );
        const totalCustosDc = totalCustosOperacionaisResumo.dc || "D";
        const totalLiquidoHash = resumoFinanceiro(totalLiquidoHashResumo.valor, totalLiquidoHashResumo.dc);
        const totalLiquidoCalculado = Number((valorResumoComSinal(valorNegociosResumo) + valorResumoComSinal({ valor: totalCustosResumo, dc: totalCustosDc })).toFixed(2));
        const liquidoOficialValido = Number.isFinite(Number(liquidoNotaOficial));
        const totalLiquidoNota = liquidoOficialValido
          ? Math.abs(Number(liquidoNotaOficial))
          : (totalLiquidoNotaResumo.valor || liquidoD2Resumo.valor || Math.abs(totalLiquidoCalculado));
        const totalLiquidoNotaDc = liquidoOficialValido
          ? (Number(liquidoNotaOficial) < 0 ? "D" : "C")
          : (totalLiquidoNotaResumo.dc || liquidoD2Resumo.dc || (totalLiquidoCalculado < 0 ? "D" : "C"));
        const camposNota = {
          notaFormato: ehNota2 ? "NOTA_2" : "NOTA_1",
          vencimento: "",
          valorNegocios: resumoFinanceiro(valorNegociosResumo.valor, valorNegociosResumo.dc),
          valorLiquidoOperacoes: resumoFinanceiro(valorNegociosResumo.valor, valorNegociosResumo.dc),
          irrfDayTradeBase: resumoFinanceiro(irrfDayTradeBaseResumo.valor, irrfDayTradeBaseResumo.dc),
          irrfDayTradeProj: resumoFinanceiro(irrfDayTradeProjResumo, ""),
          taxaLiquidacao: resumoFinanceiro(taxaLiqResumo.valor, taxaLiqResumo.dc),
          taxaRegistro: resumoFinanceiro(taxaRegResumo.valor, taxaRegResumo.dc),
          totalCblc: resumoFinanceiro(0, ""),
          taxaTermoOpcoes: resumoFinanceiro(0, ""),
          taxaAna: resumoFinanceiro(0, ""),
          emolumentos: resumoFinanceiro(emolResumo.valor, emolResumo.dc),
          taxaTransferenciaAtivos: resumoFinanceiro(0, ""),
          totalBovespa: resumoFinanceiro(emolResumo.valor + taxaBmfResumo.valor, emolResumo.dc || taxaBmfResumo.dc),
          taxaOperacional: resumoFinanceiro(taxaOpResumo.valor, taxaOpResumo.dc),
          execucao: resumoFinanceiro(0, ""),
          taxaCustodia: resumoFinanceiro(0, ""),
          impostos: resumoFinanceiro(impostosResumo.valor, impostosResumo.dc),
          irrfOperacoes: resumoFinanceiro(irrfResumo, ""),
          outros: resumoFinanceiro(outrosCustosResumo.valor, outrosCustosResumo.dc),
          totalCustosDespesas: resumoFinanceiro(totalCustosResumo, totalCustosDc),
          ajustePosicao: resumoFinanceiro(ajustePosicaoResumo.valor, ajustePosicaoResumo.dc),
          ajusteDayTrade: resumoFinanceiro(ajusteDayTradeResumo.valor, ajusteDayTradeResumo.dc),
          irrfOperacional: resumoFinanceiro(irrfOperacionalResumo.valor, irrfOperacionalResumo.dc),
          totalLiquidoHash: totalLiquidoHash,
          totalLiquidoNota: resumoFinanceiro(totalLiquidoNota, totalLiquidoNotaDc)
        };
        opsBloco.forEach((op) => {
          op.notaFormato = ehNota2 ? "NOTA_2" : "NOTA_1";
          op.camposNota = JSON.parse(JSON.stringify(camposNota));
          op.irrfDayTradeBase = Number(irrfDayTradeBaseResumo.valor) || 0;
          op.irrfDayTradeBaseDc = irrfDayTradeBaseResumo.dc || "";
          op.totalLiquidoHash = totalLiquidoHash.signed;
          op.totalLiquidoHashDc = totalLiquidoHash.dc;
          op.totalLiquidoNotaOficial = totalLiquidoNotaDc === "D" ? -Math.abs(totalLiquidoNota) : Math.abs(totalLiquidoNota);
          op.totalLiquidoNotaDc = totalLiquidoNotaDc;
          op.totalCustosOperacionaisOficial = totalCustosDc === "D" ? -Math.abs(totalCustosResumo) : Math.abs(totalCustosResumo);
          op.totalCustosOperacionaisDc = totalCustosDc;
        });
        // Preservar cada negócio individual, mesmo quando uma nota contém compras e vendas de vários ativos.
        extraidas.push(...opsBloco);
      });

      // Notas com mais de uma folha geram blocos separados no texto do PDF.
      // A chave correta da nota é lote + número + data, e não o índice da folha.
      // Assim, a folha 1 (operações e CONTINUA...) e a folha 2 (restante e resumo)
      // participam do mesmo FIFO e recebem o mesmo líquido oficial.
      const gruposPorNota = new Map();
      for (const op of extraidas) {
        const chaveNota = `${String(op.loteId || loteId || nomeArquivo || "pdf")}|${String(op.nota || "")}|${String(op.data || "")}`;
        if (!gruposPorNota.has(chaveNota)) gruposPorNota.set(chaveNota, { id: chaveNota, liquido: null });
        const grupo = gruposPorNota.get(chaveNota);
        if (Number.isFinite(Number(op.liquidoNotaOficial))) grupo.liquido = Number(op.liquidoNotaOficial);
      }
      for (const op of extraidas) {
        const chaveNota = `${String(op.loteId || loteId || nomeArquivo || "pdf")}|${String(op.nota || "")}|${String(op.data || "")}`;
        const grupo = gruposPorNota.get(chaveNota);
        if (!grupo) continue;
        op.notaGrupoId = grupo.id;
        if (Number.isFinite(Number(grupo.liquido))) op.liquidoNotaOficial = grupo.liquido;
      }

      diagnostico.operacoes = extraidas.length;
      diagnostico.linhasNaoReconhecidas = Math.max(0, diagnostico.linhasCandidatas - diagnostico.linhasReconhecidas);
      if (!extraidas.length) {
        diagnostico.motivo = diagnostico.caracteres < 20
          ? "PDF sem camada de texto suficiente; pode ser um documento escaneado e exigir OCR."
          : diagnostico.linhasCandidatas
            ? `Nenhuma linha candidata foi validada como operação (${diagnostico.linhasCandidatas} linha(s) C/V com números). Layout não reconhecido.`
            : "Nenhuma linha de operação encontrada no texto extraído; a nota pode não ter negócios.";
      } else if (diagnostico.linhasNaoReconhecidas > 0 || diagnostico.blocosSemOperacoes > 0) {
        diagnostico.motivo = `${diagnostico.blocosSemOperacoes} bloco(s) de nota sem operações e ${diagnostico.linhasNaoReconhecidas} linha(s) candidata(s) não reconhecida(s); confira as notas originais.`;
      }
      return { operacoes: extraidas, diagnostico };
    }

    async function extrairTextoPdfJs(file) {
      const pdfjs = globalThis.pdfjsLib;
      if (!pdfjs || typeof pdfjs.getDocument !== "function") {
        throw new Error("PDF.js não disponível no ambiente. Inclua PDF.js antes deste módulo.");
      }
      const buffer = await file.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
      let doc = null;
      try {
        doc = await loadingTask.promise;
        const paginasTexto = [];
        for (let p = 1; p <= doc.numPages; p++) {
          const page = await doc.getPage(p);
          const content = await page.getTextContent();
          const itens = [];
          for (const item of content.items || []) {
            if (!item || !String(item.str || "").trim()) continue;
            const transform = item.transform || [];
            itens.push({
              x: Number(transform[4]) || 0,
              y: Number(transform[5]) || 0,
              altura: Math.abs(Number(item.height) || Number(transform[3]) || 10),
              width: Math.abs(Number(item.width) || 0),
              str: String(item.str).replace(/\s+/g, " ").trim()
            });
          }
          itens.sort((a, b) => b.y - a.y || a.x - b.x);
          const linhas = [];
          for (const item of itens) {
            let linha = linhas[linhas.length - 1];
            const tolerancia = Math.max(1.7, Math.min(3.0, item.altura * 0.28));
            if (!linha || Math.abs(linha.y - item.y) > tolerancia) {
              linha = { y: item.y, alturas: [item.altura], itens: [] };
              linhas.push(linha);
            } else {
              linha.y = (linha.y * linha.alturas.length + item.y) / (linha.alturas.length + 1);
              linha.alturas.push(item.altura);
            }
            linha.itens.push(item);
          }
          const textoPag = linhas.map((linha) => {
            const itensLinha = linha.itens.sort((a, b) => a.x - b.x);
            let saida = "";
            let fimAnterior = null;
            for (const item of itensLinha) {
              if (fimAnterior !== null) {
                const gap = Math.max(0, item.x - fimAnterior);
                const espacos = Math.max(1, Math.min(80, Math.round(gap / 3.2)));
                saida += " ".repeat(espacos);
              }
              saida += item.str;
              fimAnterior = item.x + (Number(item.width) || Math.max(item.str.length * 3.2, 1));
            }
            return saida.trimEnd();
          }).filter(Boolean).join("\n");
          paginasTexto.push(`--- Página ${p} ---\n${textoPag}`);
          page.cleanup?.();
        }
        return paginasTexto.join("\n\n");
      } finally {
        try {
          if (doc && typeof doc.destroy === "function") await doc.destroy();
          else if (typeof loadingTask.destroy === "function") await loadingTask.destroy();
        } catch (e) {
          console.warn("Não foi possível liberar completamente o PDF:", file.name, e);
        }
      }
    }

    /**
     * Para Day Trade de WDO/WIN/BIT, explode cada quantidade em contratos
     * unitários e pareia compra/venda em FIFO dentro da mesma nota, data e
     * ativo. Ações e operações não-DT não entram nesta rotina.
     */
    function expandirEPariarFuturosFIFO(listaOps) {
      const ehFuturoAlvo = (ativo) => /^(?:WDO|WIN|BIT)/i.test(String(ativo || "").trim());
      const ehDayTrade = (op) => String(op.tipo || "").toUpperCase() === "DT" || /DAY\s*TRADE|DAYTRADE/i.test(String(op.tipoNegocio || ""));
      const camposCustos = ["taxaLiq", "emol", "taxaBmf", "taxaRegistro", "taxaOp", "irrf1", "impostos"];
      const arred = (v) => Number((Number(v) || 0).toFixed(2));
      const signedAdjustment = (op) => {
        const valor = Math.abs(Number(op.valorOp) || 0);
        return String(op.dc || "").toUpperCase() === "D" ? -valor : valor;
      };
      const centsParts = (valor, n) => {
        if (!n) return [];
        const total = Math.round((Number(valor) || 0) * 100);
        const base = Math.trunc(total / n), resto = total - base * n;
        return Array.from({ length: n }, (_, i) => (base + (i < Math.abs(resto) ? Math.sign(resto) : 0)) / 100);
      };
      const porGrupo = new Map();
      const fora = [];

      for (const original of Array.isArray(listaOps) ? listaOps : []) {
        const op = { ...original };
        if (!ehFuturoAlvo(op.ativo) || !ehDayTrade(op)) {
          fora.push(op);
          continue;
        }
        const nota = op.notaGrupoId || `${op.loteId || ""}|${op.data || ""}|${op.nota || ""}`;
        const chave = `${nota}|${String(op.data || "")}|${String(op.ativo || "").trim().toUpperCase()}`;
        if (!porGrupo.has(chave)) porGrupo.set(chave, { base: op, unidades: [], custos: Object.fromEntries(camposCustos.map((c) => [c, 0])) });
        const grupo = porGrupo.get(chave);
        const qtd = Math.max(0, Math.round(Number(op.qtd) || 0));
        const quantidade = qtd || 1;
        const cv = String(op.cv || "C").toUpperCase() === "V" ? "V" : "C";
        const preco = cv === "C" ? Number(op.compra) || 0 : Number(op.venda) || 0;
        const ajusteUnitario = signedAdjustment(op) / quantidade;
        for (let i = 0; i < quantidade; i++) {
          grupo.unidades.push({ op, cv, preco, ajuste: ajusteUnitario, ordem: grupo.unidades.length });
        }
        camposCustos.forEach((campo) => { grupo.custos[campo] += Number(op[campo]) || 0; });
      }

      const pareadas = [];
      for (const grupo of porGrupo.values()) {
        const compras = grupo.unidades.filter((u) => u.cv === "C");
        const vendas = grupo.unidades.filter((u) => u.cv === "V");
        const pares = [];
        const nPares = Math.min(compras.length, vendas.length);
        for (let i = 0; i < nPares; i++) {
          const compra = compras[i], venda = vendas[i];
          const base = grupo.base;
          pares.push({
            ...base,
            id: `${base.id}_fifo_${i}`,
            cv: "P",
            fifoPar: true,
            fifoOrdem: i + 1,
            qtd: 1,
            compra: compra.preco,
            venda: venda.preco,
            valorOp: Math.abs(compra.ajuste + venda.ajuste),
            valorOpOriginal: Number.isFinite(Number(base.valorOpOriginal)) ? Number(base.valorOpOriginal) : Math.abs(compra.ajuste + venda.ajuste),
            dc: compra.ajuste + venda.ajuste < 0 ? "D" : compra.ajuste + venda.ajuste > 0 ? "C" : (base.dc || ""),
            _ajusteFIFO: compra.ajuste + venda.ajuste
          });
        }
        const sobras = compras.slice(nPares).concat(vendas.slice(nPares));
        sobras.forEach((unidade, i) => {
          const base = grupo.base;
          pares.push({
            ...base,
            id: `${base.id}_fifo_sobra_${i}`,
            cv: unidade.cv,
            fifoPar: false,
            fifoOrdem: nPares + i + 1,
            qtd: 1,
            compra: unidade.cv === "C" ? unidade.preco : 0,
            venda: unidade.cv === "V" ? unidade.preco : 0,
            valorOp: Math.abs(unidade.ajuste),
            valorOpOriginal: Number.isFinite(Number(base.valorOpOriginal)) ? Number(base.valorOpOriginal) : Math.abs(unidade.ajuste),
            dc: unidade.ajuste < 0 ? "D" : unidade.ajuste > 0 ? "C" : (base.dc || ""),
            _ajusteFIFO: unidade.ajuste
          });
        });
        const custosFinais = Object.fromEntries(camposCustos.map((campo) => [campo, centsParts(grupo.custos[campo], pares.length)]));
        pares.forEach((op, idx) => {
          camposCustos.forEach((campo) => { op[campo] = custosFinais[campo][idx] || 0; });
          delete op._ajusteFIFO;
          pareadas.push(op);
        });
      }
      return [...fora, ...pareadas];
    }

  function processarTexto(texto, nomeArquivo = "PDF sem nome", loteId = `lote_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`) {
    const parsed = parsearTextoPdfParaOperacoes(texto, nomeArquivo, loteId);
    const fifo = expandirEPariarFuturosFIFO(parsed.operacoes);
    const operacoes = classificarEAtualizarOperacoes(fifo);
    return {
      operacoes,
      diagnostico: { ...parsed.diagnostico, operacoes: operacoes.length },
      lote: { id: loteId, nome: nomeArquivo },
      log: montarLogOperacoes(operacoes)
    };
  }

  async function processarArquivo(file, opcoes = {}) {
    const nome = file?.name || opcoes.nomeArquivo || "PDF sem nome";
    const loteId = opcoes.loteId || `lote_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const texto = opcoes.texto ?? await extrairTextoPdfJs(file);
    return processarTexto(texto, nome, loteId);
  }

  async function importarArquivos(files, opcoes = {}) {
    const lista = Array.from(files || []);
    const operacoes = [];
    const lotes = [];
    const relatorio = [];
    const logs = [];
    let cancelado = false;
    for (let i = 0; i < lista.length; i++) {
      if (typeof opcoes.cancelar === "function" && opcoes.cancelar({ indice: i, total: lista.length })) {
        cancelado = true;
        for (let j = i; j < lista.length; j++) relatorio.push({ arquivo: lista[j]?.name || "", status: "Cancelado", paginas: 0, caracteres: 0, linhasLidas: 0, operacoes: 0, detalhe: "Não iniciado porque a importação foi cancelada." });
        break;
      }
      const file = lista[i];
      try {
        opcoes.onProgress?.({ indice: i, total: lista.length, arquivo: file?.name || "", status: "lendo" });
        const resultado = await processarArquivo(file, opcoes);
        operacoes.push(...resultado.operacoes);
        lotes.push(resultado.lote);
        logs.push(resultado.log);
        const d = resultado.diagnostico;
        relatorio.push({ arquivo: file?.name || "", status: resultado.operacoes.length ? "Extraído" : "Sem operações", paginas: d.paginas, caracteres: d.caracteres, blocosNota: d.blocosNota, linhasLidas: d.linhasLidas, linhasCandidatas: d.linhasCandidatas, linhasNaoReconhecidas: d.linhasNaoReconhecidas, operacoes: resultado.operacoes.length, detalhe: d.motivo || (resultado.operacoes.length ? "Leitura concluída." : "Nenhuma operação encontrada.") });
      } catch (erro) {
        relatorio.push({ arquivo: file?.name || "", status: "Erro", paginas: 0, caracteres: 0, linhasLidas: 0, operacoes: 0, detalhe: String(erro?.message || erro) });
        opcoes.onError?.(erro, file);
      }
      opcoes.onProgress?.({ indice: i + 1, total: lista.length, arquivo: file?.name || "", status: "concluído" });
    }
    return { operacoes, lotes, relatorio, logs, cancelado, totalArquivos: lista.length };
  }

  function filtrarOperacoes(operacoes, filtro = "TODAS") {
    const lista = Array.isArray(operacoes) ? operacoes : [];
    const f = String(filtro || "TODAS").toUpperCase();
    return lista.filter((op) => {
      const tipoNota = op.tipoNota || obterTipoNotaClear(op);
      const ativo = String(op.ativo || "").toUpperCase();
      if (f === "TODAS") return true;
      if (f === "NOTA_1") return tipoNota === "NOTA_1";
      if (f === "NOTA_1_DT") return tipoNota === "NOTA_1" && op.tipo === "DT";
      if (f === "NOTA_1_ST") return tipoNota === "NOTA_1" && op.tipo !== "DT";
      if (f === "NOTA_2") return tipoNota === "NOTA_2";
      if (f === "NOTA_2_BIT") return tipoNota === "NOTA_2" && /^BIT/.test(ativo);
      if (f === "NOTA_2_WDO") return tipoNota === "NOTA_2" && /^WDO/.test(ativo);
      if (f === "NOTA_2_WIN") return tipoNota === "NOTA_2" && /^WIN/.test(ativo);
      return true;
    });
  }

  function agruparNotas(operacoes) {
    const mapa = new Map();
    for (const op of (operacoes || [])) {
      const chave = `${op.nota || "-"}|${op.data || "-"}`;
      if (!mapa.has(chave)) mapa.set(chave, { chave, nota: op.nota || "-", data: op.data || "-", tipo: op.tipoNota || obterTipoNotaClear(op), operacoes: [] });
      mapa.get(chave).operacoes.push(op);
    }
    return Array.from(mapa.values()).sort((a,b) => String(b.data).localeCompare(String(a.data), "pt-BR") || String(a.nota).localeCompare(String(b.nota), "pt-BR"));
  }

  function agruparPorAtivo(operacoes) {
    const mapa = new Map();
    for (const op of (operacoes || [])) {
      const ativo = String(op.ativo || "—").trim();
      if (!mapa.has(ativo)) mapa.set(ativo, []);
      mapa.get(ativo).push(op);
    }
    return Array.from(mapa, ([ativo, lista]) => ({
      ativo,
      operacoes: lista,
      quantidade: lista.reduce((s, o) => s + (Number(o.qtd) || 0), 0),
      valorNegocios: lista.reduce((s, o) => s + (Number(o.resultadoDia) || 0), 0),
      totalCustos: lista.reduce((s, o) => s + (Number(o.totalCustos) || 0), 0),
      totalLiquido: lista.reduce((s, o) => s + (Number(o.valorLiq) || 0), 0)
    }));
  }

  function montarRelatorioImportacao(resultados) {
    const relatorio = Array.isArray(resultados) ? resultados : [];
    return {
      arquivos: relatorio.length,
      extraidos: relatorio.filter(r => r.status === "Extraído").length,
      semOperacoes: relatorio.filter(r => r.status === "Sem operações").length,
      erros: relatorio.filter(r => r.status === "Erro").length,
      cancelados: relatorio.filter(r => r.status === "Cancelado").length,
      operacoes: relatorio.reduce((s, r) => s + (Number(r.operacoes) || 0), 0),
      linhasNaoReconhecidas: relatorio.reduce((s, r) => s + (Number(r.linhasNaoReconhecidas) || 0), 0)
    };
  }

    function montarLogOperacoes(operacoes) {
      const cabecalho = [
        "Data", "N° Nota", "Ativo", "Tipo", "C/V", "Qtd", "Compra", "Venda",
        "Taxa Liq.", "Emol.", "Taxa BM&F", "Taxa Registro", "Taxa Op./Outros",
        "IRRF 1%", "Total Custos", "Valor dos Negócios", "Total líquido da nota", "D/C"
      ];
      const linhas = (operacoes || []).map((op) => [
        op.data, op.nota, op.ativo, op.tipo, op.cv === "P" || op.fifoPar ? "C/V" : op.cv,
        formatarQtdBr(op.qtd), formatarNumeroBr(op.compra, 2), formatarNumeroBr(op.venda, 2),
        formatarNumeroBr(-Math.abs(op.taxaLiq), 2), formatarNumeroBr(-Math.abs(op.emol), 2),
        formatarNumeroBr(-Math.abs(op.taxaBmf), 2), formatarNumeroBr(-Math.abs(op.taxaRegistro), 2),
        formatarNumeroBr(-Math.abs(op.taxaOp), 2), formatarNumeroBr(-Math.abs(op.irrf1), 2),
        formatarNumeroBr(-Math.abs(op.totalCustos), 2),
        formatarNumeroBr(op.dc === "D" ? -Math.abs(op.valorOp) : Math.abs(op.valorOp), 2),
        formatarNumeroBr(op.valorLiq, 2), op.dc
      ]);
      return [cabecalho.join("\t"), ...linhas.map((linha) => linha.join("\t"))].join("\n");
    }

  return {
    parseNumeroBr, parseQuantidadeBr, parseNumeroBrPrecisao, normalizarCodigoAtivo,
    parseDataBr, obterTipoNotaClear, obterMultiplicadorFuturo, rotuloCompraVenda,
    classificarEAtualizarOperacoes, parsearTextoPdfParaOperacoes,
    extrairTextoPdfJs, expandirEPariarFuturosFIFO, processarTexto, processarArquivo,
    importarArquivos, filtrarOperacoes, agruparNotas, agruparPorAtivo,
    montarRelatorioImportacao, montarLogOperacoes,
    formatarMoedaBr, formatarNumeroBr, formatarQtdBr
  };
});
