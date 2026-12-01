    (() => {
      const KEY_ROWS = "balanco_pessoal_rows_v1";
      const KEY_META = "balanco_pessoal_meta_v1";
      const KEY_PREF = "balanco_pessoal_pref_v1";
      const KEY_HIST = "balanco_pessoal_hist_v1";
      const KEY_REGISTRY = "balanco_pessoal_registry_v1";
      const KEY_COL_WIDTHS = "balanco_pessoal_col_widths_v1";

      const STATUSES = ["Recebido", "a Receber", "Pago", "a Pagar"];
      const MONTHS = {
        "01": "Janeiro", "02": "Fevereiro", "03": "Março", "04": "Abril",
        "05": "Maio", "06": "Junho", "07": "Julho", "08": "Agosto",
        "09": "Setembro", "10": "Outubro", "11": "Novembro", "12": "Dezembro"
      };
      const SHORT_MONTHS = {
        "01": "Jan", "02": "Fev", "03": "Mar", "04": "Abr",
        "05": "Mai", "06": "Jun", "07": "Jul", "08": "Ago",
        "09": "Set", "10": "Out", "11": "Nov", "12": "Dez"
      };

      const CF_META = {
        balanco: {
          overline: "02 · CONTROLE FINANCEIRO",
          title: "Balanço Patrimonial",
          sub: "Visão consolidada do fluxo de caixa, ativos, passivos e riqueza líquida."
        },
        lancamentos: {
          overline: "02 · CONTROLE FINANCEIRO",
          title: "Lançamentos",
          sub: "Cadastre entradas e saídas, importe lotes, edite, duplique ou exclua registros."
        },
        fluxo: {
          overline: "02 · CONTROLE FINANCEIRO",
          title: "Fluxo de Caixa",
          sub: "Entradas realizadas, saídas pagas, saldo acumulado e comparativo mensal."
        },
        apagar: {
          overline: "02 · CONTROLE FINANCEIRO",
          title: "A pagar",
          sub: "Dívidas futuras, prazos, pendências e confirmação de pagamentos."
        },
        areceber: {
          overline: "02 · CONTROLE FINANCEIRO",
          title: "A receber",
          sub: "Valores previstos a receber, prazos e confirmação de recebimentos."
        },
        destinos: {
          overline: "02 · CONTROLE FINANCEIRO",
          title: "Destinos e orçamentos",
          sub: "Distribuição das saídas por destino e detalhamento dos lançamentos."
        },
        relatorios: {
          overline: "02 · CONTROLE FINANCEIRO",
          title: "Relatório · Extrato, exportação e encerramento",
          sub: "Gere PDF/impressão, exporte CSV, encerre períodos e reverta alterações."
        }
      };

      const USER_DATA_REGISTRY = {
        lancamentosCount: 759,
        apagarReceberCount: 74,
        operacoesCount: 4
      };

      const state = {
        route: "controle-financeiro",
        cfSection: "balanco",
        perfSection: "resumo",
        month: "ALL",
        customStart: "",
        customEnd: "",
        patFinMode: "mensal",
        status: "ALL",
        apagarPrazo: "ALL",
        searchTerm: "",
        selectedDestino: "",
        dashFocus: "",
        sortField: "data",
        asc: true,
        masked: false,
        light: false,
        rows: [],
        realExampleRows: [],
        customDestinos: [],
        history: [],
        colWidths: {},
        registry: { ...USER_DATA_REGISTRY },
        seq: 1
      };

      try {
        const savedMeta = JSON.parse(localStorage.getItem(KEY_META) || "{}");
        if (Array.isArray(savedMeta.customDestinos)) state.customDestinos = savedMeta.customDestinos;
      } catch {}

      try {
        const savedPref = JSON.parse(localStorage.getItem(KEY_PREF) || "{}");
        if (typeof savedPref.light === "boolean") state.light = savedPref.light;
      } catch {}

      try {
        const savedHist = JSON.parse(localStorage.getItem(KEY_HIST) || "[]");
        if (Array.isArray(savedHist)) state.history = savedHist;
      } catch {}

      try {
        const savedEx = JSON.parse(localStorage.getItem("balanco_pessoal_real_example_v1") || "[]");
        if (Array.isArray(savedEx)) state.realExampleRows = savedEx;
      } catch {}

      try {
        const savedReg = JSON.parse(localStorage.getItem(KEY_REGISTRY) || "null");
        if (savedReg && typeof savedReg === "object") {
          state.registry = { ...USER_DATA_REGISTRY, ...savedReg };
        }
      } catch {}

      const FIXED_LAUNCHES_RAW = String.raw`24/02/2025	Recebimento / Depósito - Cleilson 	Entrada	Operacional	R$10,00		Recebido	Empréstimo Cleilson
24/02/2025	Recebimento / Depósito - Cleilson 	Entrada	Operacional	R$1.000,00		Recebido	Empréstimo Cleilson
24/02/2025	Recebimento / Depósito - Cleilson 	Entrada	Operacional	R$11.149,00		Recebido	Depósito Cleilson
15/04/2025	Recebimento / Depósito - Cleilson 	Entrada	Operacional	R$8.600,00		Recebido	Empréstimo Cleilson
24/04/2025	Empréstimo Vitória	Entrada	Geral	R$15.536,51		Recebido	Saldo inicial R$ 15.536,51 -
24/04/2025	Pagamento Cleilson - Devolução parcial	Saída	Operacional		-R$5.222,49	Pago	Pagamento Parcial Empréstimo Cleilson
24/04/2025	Pagamento Cleilson - Quitação saldo restante	Saída	Operacional		-R$15.536,51	Pago	Pagamento final ao Cleilson
28/04/2025	Emprestimo Pai	Entrada	Geral	R$8.000,00		Recebido	Saldo inicial R$ 8.000,00 -
20/06/2025	Parcela empréstimo Vitória	Saída	Geral		-R$600,00	Pago	3ª parcela -
23/06/2025	Parcela empréstimo Vitória	Saída	Geral		-R$600,00	Pago	1ª parcela -
28/07/2025	Parcela empréstimo Vitória	Saída	Geral		-R$700,00	Pago	2ª parcela -
28/07/2025	Pagamento empréstimo Pai	Saída	Geral		-R$1.000,00	Pago	1ª parcela -
28/08/2025	Pagamento empréstimo Pai	Saída	Geral		-R$1.000,00	Pago	2ª parcela -
22/12/2025	Parcela empréstimo Vitória	Saída	Geral		-R$150,00	Pago	4ª parcela -
05/01/2026	Depósito de empréstimo	Entrada	Operacional	R$2.000,00		Recebido	Talita Nubank - Nubank Talita
05/01/2026	Pix - BRADESCO	Saída	Geral		-R$2.000,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Talita
05/01/2026	Pix - BRADESCO	Entrada	Geral	R$2.000,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Talita
05/01/2026	Pix - BRADESCO	Entrada	Geral	R$34,51		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Talita
05/01/2026	Resgate de empréstimo	Saída	Operacional		-R$2.045,67	Pago	Talita Nubank - Nubank Talita
05/01/2026	Pix - BRADESCO	Entrada	Geral	R$49,64		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Talita
05/01/2026	Pagamento de fatura	Saída	Operacional		-R$49,64	Pago	Talita Nubank - Nubank Talita
05/01/2026	Pix - BRADESCO	Entrada	Geral	R$29,15		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Talita
05/01/2026	Pagamento de fatura	Saída	Operacional		-R$26,75	Pago	Talita Nubank - Nubank Talita
05/01/2026	TED-TRANSF ELET DISPON (Doc. 6999385)	Entrada	Geral	R$12.000,00		Recebido	TED / Transferência Eletrônica - Bradesco Renan
05/01/2026	PIX RECEBIDO (Doc. 847104)	Entrada	Geral	R$2.000,00		Recebido	Movimentação Pix - Bradesco Renan
05/01/2026	PIX RECEBIDO (Doc. 850447)	Entrada	Geral	R$10.000,00		Recebido	Movimentação Pix - Bradesco Renan
05/01/2026	PIX RECEBIDO (Doc. 1156288)	Entrada	Geral	R$300,00		Recebido	Movimentação Pix - Bradesco Renan
05/01/2026	TED D CC HBANK* (Doc. 6896216)	Saída	Geral		-R$12.000,00	Pago	Bradesco Renan - Bradesco Renan
05/01/2026	PIX ENVIADO (Doc. 1050446)	Saída	Geral		-R$2.000,00	Pago	Bradesco Renan - Bradesco Renan
05/01/2026	PIX ENVIADO (Doc. 1053137)	Saída	Geral		-R$5.000,00	Pago	Bradesco Renan - Bradesco Renan
05/01/2026	PIX ENVIADO (Doc. 1057417)	Saída	Geral		-R$2.500,00	Pago	Bradesco Renan - Bradesco Renan
05/01/2026	PIX ENVIADO (Doc. 1058351)	Saída	Geral		-R$2.500,00	Pago	Bradesco Renan - Bradesco Renan
05/01/2026	PIX ENVIADO (Doc. 1332431)	Saída	Geral		-R$35,00	Pago	Bradesco Renan - Bradesco Renan
05/01/2026	PIX ENVIADO (Doc. 1338026)	Saída	Geral		-R$34,51	Pago	Bradesco Renan - Bradesco Renan
05/01/2026	PIX ENVIADO (Doc. 1339229)	Saída	Geral		-R$49,64	Pago	Bradesco Renan - Bradesco Renan
05/01/2026	PIX ENVIADO (Doc. 1341481)	Saída	Geral		-R$29,15	Pago	Bradesco Renan - Bradesco Renan
06/01/2026	Reajuste Monetário - Bacen	Entrada	Investimentos	R$0,01		Recebido	Reajuste Monetário - Bacen - BB Poupança Renan
06/01/2026	Juros	Entrada	Investimentos	R$0,02		Recebido	Juros - BB Poupança Renan
08/01/2026	Pix - CAIXA ECONOMICA FEDERAL	Entrada	Geral	R$300,00		Recebido	TALITA OLIVEIRA LEONARDO DOS SANTOS - Nubank Talita
08/01/2026	Pix - BRADESCO	Saída	Geral		-R$252,40	Pago	RENAN LEONARDO DOS SANTOS - Nubank Talita
08/01/2026	Maes De Pernambuco - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$300,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
08/01/2026	Pix Enviado - Talita Oliveira Leonardo dos Santos	Saída	Geral		-R$300,00	Pago	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
08/01/2026	PIX RECEBIDO (Doc. 1836506)	Entrada	Geral	R$252,40		Recebido	Movimentação Pix - Bradesco Renan
12/01/2026	Pix - BRADESCO	Saída	Geral		-R$45,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Talita
12/01/2026	PIX RECEBIDO (Doc. 857432)	Entrada	Geral	R$10.000,00		Recebido	Movimentação Pix - Bradesco Renan
12/01/2026	PIX RECEBIDO (Doc. 1620448)	Entrada	Geral	R$300,00		Recebido	Movimentação Pix - Bradesco Renan
12/01/2026	PIX RECEBIDO (Doc. 1804003)	Entrada	Geral	R$45,00		Recebido	Movimentação Pix - Bradesco Renan
12/01/2026	TED D CC HBANK* (Doc. 2299449)	Saída	Geral		-R$300,00	Pago	Bradesco Renan - Bradesco Renan
12/01/2026	TED D CC HBANK* (Doc. 2303391)	Saída	Geral		-R$10.000,00	Pago	Bradesco Renan - Bradesco Renan
12/01/2026	PIX ENVIADO (Doc. 1911099)	Saída	Geral		-R$35,00	Pago	Bradesco Renan - Bradesco Renan
12/01/2026	PIX QR CODE ESTATICO (Doc. 1806529)	Saída	Geral		-R$331,86	Pago	Movimentação Pix - Bradesco Renan
12/01/2026	PIX QR CODE DINAMICO (Doc. 1156188)	Saída	Geral		-R$61,91	Pago	Movimentação Pix - Bradesco Renan
12/01/2026	PIX QR CODE DINAMICO (Doc. 1200038)	Saída	Geral		-R$13,49	Pago	Movimentação Pix - Bradesco Renan
14/01/2026	TED-TRANSF ELET DISPON (Doc. 3584810)	Entrada	Geral	R$10.000,00		Recebido	TED / Transferência Eletrônica - Bradesco Renan
14/01/2026	PIX ENVIADO (Doc. 1304194)	Saída	Geral		-R$10.000,00	Pago	Bradesco Renan - Bradesco Renan
15/01/2026	Pix no Crédito	Entrada	Operacional	R$137,79		Recebido	Talita Nubank - Nubank Talita
15/01/2026	Pix - DIRETORIA GERAL DE FINANCAS - BCO DO BRASIL	Saída	Operacional		-R$137,79	Pago	Talita Nubank - Nubank Talita
15/01/2026	Pix no Crédito	Entrada	Operacional	R$90,00		Recebido	Talita Nubank - Nubank Talita
15/01/2026	Pix - NU PAGAMENTOS	Saída	Geral		-R$90,00	Pago	Márcia Botter Muzeka Pereira - Nubank Talita
16/01/2026	Pix - Banco XP	Saída	Geral		-R$5,00	Pago	CASSIA BARRETO DE SOUZA HARO SILVA - Nubank Talita
19/01/2026	PIX RECEBIDO (Doc. 1916258)	Entrada	Geral	R$300,00		Recebido	Movimentação Pix - Bradesco Renan
20/01/2026	PIX QR CODE ESTATICO (Doc. 703315)	Saída	Geral		-R$150,00	Pago	Movimentação Pix - Bradesco Renan
20/01/2026	PIX QR CODE DINAMICO (Doc. 547084)	Saída	Geral		-R$38,00	Pago	Movimentação Pix - Bradesco Renan
21/01/2026	PAGUE FACIL BRADESCO (Doc. 40045)	Saída	Geral		-R$20,00	Pago	Bradesco Renan - Bradesco Renan
21/01/2026	PIX QR CODE DINAMICO (Doc. 1226283)	Saída	Geral		-R$56,79	Pago	Movimentação Pix - Bradesco Renan
21/01/2026	PIX QR CODE DINAMICO (Doc. 1306421)	Saída	Geral		-R$17,00	Pago	Movimentação Pix - Bradesco Renan
22/01/2026	Pix - CAIXA ECONOMICA FEDERAL	Entrada	Geral	R$960,00		Recebido	TALITA OLIVEIRA LEONARDO DOS SANTOS - Nubank Talita
22/01/2026	Programa Bolsa Familia - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$960,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
22/01/2026	Pix Enviado - Talita Oliveira Leonardo dos Santos	Saída	Geral		-R$960,00	Pago	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
23/01/2026	Pix - BRADESCO	Saída	Geral		-R$200,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Talita
23/01/2026	PIX RECEBIDO (Doc. 1322109)	Entrada	Geral	R$200,00		Recebido	Movimentação Pix - Bradesco Renan
23/01/2026	PIX ENVIADO (Doc. 1322561)	Saída	Geral		-R$200,00	Pago	Bradesco Renan - Bradesco Renan
23/01/2026	PIX QR CODE ESTATICO (Doc. 930401)	Saída	Geral		-R$5,00	Pago	Movimentação Pix - Bradesco Renan
26/01/2026	Pix - NEON PAGAMENTOS	Saída	Geral		-R$100,00	Pago	Fábio Marques de Oliveira - Nubank Talita
26/01/2026	PIX RECEBIDO (Doc. 1547029)	Entrada	Geral	R$300,00		Recebido	Movimentação Pix - Bradesco Renan
26/01/2026	PIX ENVIADO (Doc. 1751371)	Saída	Geral		-R$230,00	Pago	Bradesco Renan - Bradesco Renan
26/01/2026	PIX QR CODE ESTATICO (Doc. 901308)	Saída	Geral		-R$20,00	Pago	Movimentação Pix - Bradesco Renan
27/01/2026	Pix - NU PAGAMENTOS	Saída	Operacional		-R$200,00	Pago	Evanilda Maria da Silva Santos Siqueira - Nubank Talita
27/01/2026	Pix - PICPAY	Saída	Geral		-R$40,00	Pago	Natanael Kayc De Brito - Nubank Talita
27/01/2026	Pix - NU PAGAMENTOS	Saída	Geral		-R$100,00	Pago	Leandro Siqueira Cavalcante - Nubank Talita
27/01/2026	Pix - STONE	Saída	Geral		-R$34,00	Pago	Geovanio Severo Da Silva - Nubank Talita
27/01/2026	Pix - BCO BRADESCO	Saída	Operacional		-R$80,00	Pago	Clayton Rolim Peixoto - Nubank Talita
27/01/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$123,20	Pago	Mercado Lan Saraiva - Nubank Talita
27/01/2026	Pix - MERCADO PAGO	Saída	Geral		-R$7,00	Pago	Janeana Otavio da Silva - Nubank Talita
27/01/2026	PIX RECEBIDO (Doc. 913201)	Entrada	Geral	R$210,00		Recebido	Movimentação Pix - Bradesco Renan
27/01/2026	PIX ENVIADO (Doc. 937348)	Saída	Geral		-R$280,00	Pago	Bradesco Renan - Bradesco Renan
28/01/2026	Pix - PICPAY	Saída	Geral		-R$35,00	Pago	Natanael Kayc De Brito - Nubank Talita
30/01/2026	PIX RECEBIDO (Doc. 802043)	Entrada	Geral	R$13.000,00		Recebido	Movimentação Pix - Bradesco Renan
30/01/2026	TED D CC HBANK* (Doc. 6482686)	Saída	Geral		-R$13.000,00	Pago	Bradesco Renan - Bradesco Renan
02/02/2026	Pix - BRADESCO	Entrada	Geral	R$1.200,05		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Talita
02/02/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$434,82	Pago	Supermercado Pechincha - Nubank Talita
02/02/2026	Pix - NU PAGAMENTOS	Saída	Geral		-R$6,50	Pago	Maria de Fatima Cavalcante de Oliveira - Nubank Talita
02/02/2026	Pix - NNET TELECOM	Saída	Operacional		-R$71,98	Pago	NNET TELECOM - Nubank Talita
02/02/2026	TED-TRANSF ELET DISPON (Doc. 8024610)	Entrada	Geral	R$1.200,00		Recebido	TED / Transferência Eletrônica - Bradesco Renan
02/02/2026	PIX ENVIADO (Doc. 1116050)	Saída	Geral		-R$1.200,05	Pago	Bradesco Renan - Bradesco Renan
03/02/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$73,00	Pago	Mercado Lan Saraiva - Nubank Talita
03/02/2026	Pix - NU PAGAMENTOS	Saída	Geral		-R$90,00	Pago	Ana Cláudia Ribeiro de Castro - Nubank Talita
05/02/2026	Pagamento de boleto efetuado - RECEITA FED-DARF NUM	Saída	Operacional		-R$25,00	Pago	Talita Nubank - Nubank Talita
06/02/2026	Pix - BRADESCO	Saída	Geral		-R$150,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Talita
06/02/2026	Maes De Pernambuco - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$300,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
06/02/2026	Reajuste Monetário - Bacen	Entrada	Investimentos	R$0,01		Recebido	Reajuste Monetário - Bacen - BB Poupança Renan
06/02/2026	Juros	Entrada	Investimentos	R$0,02		Recebido	Juros - BB Poupança Renan
06/02/2026	TED-TRANSF ELET DISPON (Doc. 3250530)	Entrada	Geral	R$150,00		Recebido	TED / Transferência Eletrônica - Bradesco Renan
06/02/2026	PIX RECEBIDO (Doc. 1142291)	Entrada	Geral	R$150,00		Recebido	Movimentação Pix - Bradesco Renan
06/02/2026	TED D CC HBANK* (Doc. 3096948)	Saída	Geral		-R$150,00	Pago	Bradesco Renan - Bradesco Renan
09/02/2026	Pix Enviado - RENAN LEONARDO DOS SANTOS	Saída	Geral		-R$300,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
09/02/2026	PIX RECEBIDO (Doc. 956089)	Entrada	Geral	R$300,00		Recebido	Movimentação Pix - Bradesco Renan
09/02/2026	TED D CC HBANK* (Doc. 4041956)	Saída	Geral		-R$450,00	Pago	Bradesco Renan - Bradesco Renan
11/02/2026	Pix - BRADESCO	Entrada	Geral	R$229,55		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Talita
11/02/2026	Pagamento de fatura	Saída	Operacional		-R$619,10	Pago	Talita Nubank - Nubank Talita
11/02/2026	Pix - BRADESCO	Entrada	Geral	R$134,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Talita
11/02/2026	Aplicação RDB	Saída	Investimentos		-R$44,00	Pago	Talita Nubank - Nubank Talita
11/02/2026	Aplicação RDB	Saída	Investimentos		-R$90,00	Pago	Talita Nubank - Nubank Talita
11/02/2026	Pix no Crédito	Entrada	Operacional	R$151,45		Recebido	Talita Nubank - Nubank Talita
11/02/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$151,45	Pago	Mercado Lan Saraiva - Nubank Talita
11/02/2026	Pix - BRADESCO	Entrada	Geral	R$150,54		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Talita
11/02/2026	Pagamento de fatura	Saída	Operacional		-R$150,54	Pago	Talita Nubank - Nubank Talita
11/02/2026	TED-TRANSF ELET DISPON (Doc. 5711468)	Entrada	Geral	R$450,00		Recebido	TED / Transferência Eletrônica - Bradesco Renan
11/02/2026	PIX RECEBIDO (Doc. 1324527)	Entrada	Geral	R$64,09		Recebido	Movimentação Pix - Bradesco Renan
11/02/2026	PIX ENVIADO (Doc. 1336111)	Saída	Geral		-R$229,55	Pago	Bradesco Renan - Bradesco Renan
11/02/2026	PIX ENVIADO (Doc. 1340564)	Saída	Geral		-R$134,00	Pago	Bradesco Renan - Bradesco Renan
11/02/2026	PIX ENVIADO (Doc. 1421515)	Saída	Geral		-R$150,54	Pago	Bradesco Renan - Bradesco Renan
12/02/2026	Pix - BRADESCO	Entrada	Geral	R$10,62		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Talita
12/02/2026	Pagamento de fatura	Saída	Operacional		-R$10,62	Pago	Talita Nubank - Nubank Talita
12/02/2026	TED-TRANSF ELET DISPON (Doc. 6467982)	Entrada	Geral	R$50,00		Recebido	TED / Transferência Eletrônica - Bradesco Renan
12/02/2026	PIX RECEBIDO (Doc. 1635065)	Entrada	Geral	R$52,30		Recebido	Movimentação Pix - Bradesco Renan
12/02/2026	PIX ENVIADO (Doc. 1659577)	Saída	Geral		-R$10,62	Pago	Bradesco Renan - Bradesco Renan
13/02/2026	PIX QR CODE DINAMICO (Doc. 1026472)	Saída	Geral		-R$7,68	Pago	Movimentação Pix - Bradesco Renan
19/02/2026	Programa Bolsa Familia - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$960,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
19/02/2026	Pix Enviado - RENAN LEONARDO DOS SANTOS	Saída	Geral		-R$960,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
19/02/2026	PIX RECEBIDO (Doc. 922095)	Entrada	Geral	R$960,00		Recebido	Movimentação Pix - Bradesco Renan
19/02/2026	TED D CC HBANK* (Doc. 8567147)	Saída	Geral		-R$140,00	Pago	Bradesco Renan - Bradesco Renan
20/02/2026	Pix - Enviado	Saída	Geral		-R$3,20	Pago	Pix - Enviado - BB Poupança Renan
20/02/2026	Pix - Recebido	Entrada	Geral	R$96,00		Recebido	Pix - Recebido - BB Poupança Renan
20/02/2026	TED D CC HBANK* (Doc. 9461868)	Saída	Geral		-R$250,00	Pago	Bradesco Renan - Bradesco Renan
20/02/2026	PIX ENVIADO (Doc. 1523385)	Saída	Geral		-R$96,00	Pago	Bradesco Renan - Bradesco Renan
20/02/2026	PIX QR CODE DINAMICO (Doc. 1100431)	Saída	Geral		-R$38,76	Pago	Movimentação Pix - Bradesco Renan
20/02/2026	PIX QR CODE DINAMICO (Doc. 1544239)	Saída	Geral		-R$117,75	Pago	Movimentação Pix - Bradesco Renan
23/02/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$69,90		Recebido	Renan Leonardo dos Santos - Clear Renan
23/02/2026	Pix enviado para Nnet Telecomunicacao Limitada	Saída	Investimentos		-R$69,90	Pago	Nnet Telecomunicacao - Clear Renan
23/02/2026	Pix - Enviado	Saída	Geral		-R$9,60	Pago	Pix - Enviado - BB Poupança Renan
27/02/2026	Pix no Crédito	Entrada	Operacional	R$400,00		Recebido	Talita Nubank - Nubank Talita
27/02/2026	Pix - NU PAGAMENTOS	Saída	Operacional		-R$400,00	Pago	Evanilda Maria da Silva Santos Siqueira - Nubank Talita
27/02/2026	Depósito de empréstimo	Entrada	Operacional	R$2.000,00		Recebido	Talita Nubank - Nubank Talita
27/02/2026	Pix - BRADESCO	Saída	Geral		-R$2.000,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Talita
27/02/2026	Resgate RDB	Entrada	Investimentos	R$90,21		Recebido	Talita Nubank - Nubank Talita
27/02/2026	Resgate RDB	Entrada	Investimentos	R$44,11		Recebido	Talita Nubank - Nubank Talita
27/02/2026	Pix - BCO BRADESCO	Saída	Operacional		-R$100,00	Pago	Clayton Rolim Peixoto - Nubank Talita
27/02/2026	Pix - NU PAGAMENTOS	Saída	Geral		-R$23,00	Pago	Luzimar Osmar Castro Silva - Nubank Talita
27/02/2026	Pix - Banco XP	Entrada	Geral	R$386,22		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Talita
27/02/2026	Pagamento de fatura	Saída	Operacional		-R$397,54	Pago	Talita Nubank - Nubank Talita
27/02/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$208,39		Recebido	Renan Leonardo dos Santos - Clear Renan
27/02/2026	Amazon	Saída	Geral		-R$208,39	Pago	Amazon - Clear Renan
27/02/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$386,22		Recebido	Renan Leonardo dos Santos - Clear Renan
27/02/2026	Pix enviado para Talita Oliveira Leonardo dos Santos	Saída	Investimentos		-R$386,22	Pago	Talita Oliveira Leonardo dos Santos - Clear Renan
27/02/2026	PIX RECEBIDO (Doc. 852064)	Entrada	Geral	R$2.000,00		Recebido	Movimentação Pix - Bradesco Renan
27/02/2026	TED D CC HBANK* (Doc. 4262356)	Saída	Geral		-R$2.400,00	Pago	Bradesco Renan - Bradesco Renan
02/03/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$50,00		Recebido	Renan Leonardo dos Santos - Clear Renan
02/03/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$50,00	Pago	Renan Leonardo dos Santos - Clear Renan
02/03/2026	PIX RECEBIDO (Doc. 1613381)	Entrada	Geral	R$50,00		Recebido	Movimentação Pix - Bradesco Renan
02/03/2026	PIX QR CODE DINAMICO (Doc. 1614303)	Saída	Geral		-R$50,60	Pago	Movimentação Pix - Bradesco Renan
04/03/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$400,00		Recebido	Renan Leonardo dos Santos - Clear Renan
04/03/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$400,00	Pago	Renan Leonardo dos Santos - Clear Renan
04/03/2026	PIX RECEBIDO (Doc. 1456503)	Entrada	Geral	R$400,00		Recebido	Movimentação Pix - Bradesco Renan
04/03/2026	PIX QR CODE ESTATICO (Doc. 1527561)	Saída	Geral		-R$70,00	Pago	Movimentação Pix - Bradesco Renan
04/03/2026	PIX QR CODE ESTATICO (Doc. 1632262)	Saída	Geral		-R$40,00	Pago	Movimentação Pix - Bradesco Renan
04/03/2026	PIX QR CODE DINAMICO (Doc. 1554039)	Saída	Geral		-R$149,50	Pago	Movimentação Pix - Bradesco Renan
04/03/2026	PIX QR CODE DINAMICO (Doc. 1613461)	Saída	Geral		-R$89,19	Pago	Movimentação Pix - Bradesco Renan
06/03/2026	Juros	Entrada	Investimentos	R$0,02		Recebido	Juros - BB Poupança Renan
07/03/2026	Pix - BRADESCO	Entrada	Geral	R$30,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Talita
07/03/2026	Pix - CCB	Saída	Geral		-R$3,00	Pago	Congregacao Crista No Brasil - Nubank Talita
07/03/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Talita Nubank - Nubank Talita
07/03/2026	Pix - BRADESCO	Saída	Geral		-R$18,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Talita
07/03/2026	Maes De Pernambuco - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$300,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
07/03/2026	Pix Enviado - RENAN LEONARDO DOS SANTOS	Saída	Geral		-R$300,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
07/03/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Talita Nubank - Nubank Talita
07/03/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Talita Nubank - Nubank Talita
09/03/2026	Pix - Recebido	Entrada	Geral	R$11,75		Recebido	Pix - Recebido - BB Poupança Renan
09/03/2026	Pix - Recebido	Entrada	Geral	R$1,00		Recebido	Pix - Recebido - BB Poupança Renan
09/03/2026	PIX RECEBIDO (Doc. 1309334)	Entrada	Geral	R$300,00		Recebido	Movimentação Pix - Bradesco Renan
09/03/2026	PIX RECEBIDO (Doc. 1453298)	Entrada	Geral	R$18,00		Recebido	Movimentação Pix - Bradesco Renan
09/03/2026	TED D CC HBANK* (Doc. 1804690)	Saída	Geral		-R$200,00	Pago	Bradesco Renan - Bradesco Renan
09/03/2026	PIX ENVIADO (Doc. 1312159)	Saída	Geral		-R$30,00	Pago	Bradesco Renan - Bradesco Renan
09/03/2026	PIX ENVIADO (Doc. 1337320)	Saída	Geral		-R$11,75	Pago	Bradesco Renan - Bradesco Renan
09/03/2026	PIX ENVIADO (Doc. 1338334)	Saída	Geral		-R$1,00	Pago	Bradesco Renan - Bradesco Renan
09/03/2026	PIX QR CODE DINAMICO (Doc. 1459558)	Saída	Geral		-R$119,56	Pago	Movimentação Pix - Bradesco Renan
10/03/2026	Pix - Enviado	Saída	Geral		-R$100,00	Pago	Pix - Enviado - BB Poupança Renan
10/03/2026	PIX RECEBIDO (Doc. 1146494)	Entrada	Geral	R$100,00		Recebido	Movimentação Pix - Bradesco Renan
10/03/2026	TED D CC HBANK* (Doc. 2517318)	Saída	Geral		-R$107,89	Pago	Bradesco Renan - Bradesco Renan
11/03/2026	EMPRESTIMO PESSOAL (Doc. 7661655)	Entrada	Geral	R$300,00		Recebido	Bradesco Renan - Bradesco Renan
11/03/2026	TED D CC HBANK* (Doc. 3338652)	Saída	Geral		-R$150,00	Pago	Bradesco Renan - Bradesco Renan
13/03/2026	Pix - Banco XP	Entrada	Geral	R$120,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Talita
13/03/2026	Resgate de empréstimo	Saída	Operacional		-R$100,65	Pago	Talita Nubank - Nubank Talita
13/03/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$120,00		Recebido	Renan Leonardo dos Santos - Clear Renan
13/03/2026	Pix enviado para Talita Oliveira Leonardo dos Santos	Saída	Investimentos		-R$120,00	Pago	Talita Oliveira Leonardo dos Santos - Clear Renan
17/03/2026	Pix - BRADESCO	Saída	Geral		-R$5,80	Pago	RENAN LEONARDO DOS SANTOS - Nubank Talita
17/03/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$13,20	Pago	Mercado Lan Saraiva - Nubank Talita
17/03/2026	PIX RECEBIDO (Doc. 1235402)	Entrada	Geral	R$5,80		Recebido	Movimentação Pix - Bradesco Renan
17/03/2026	TED D CC HBANK* (Doc. 5903906)	Saída	Geral		-R$5,80	Pago	Bradesco Renan - Bradesco Renan
18/03/2026	TED D CC HBANK* (Doc. 6266156)	Saída	Geral		-R$150,00	Pago	Bradesco Renan - Bradesco Renan
22/03/2026	Pix - BRADESCO	Saída	Geral		-R$0,10	Pago	RENAN LEONARDO DOS SANTOS - Nubank Talita
22/03/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$0,25	Pago	RENAN LEONARDO DOS SANTOS - Nubank Talita
23/03/2026	Pix - Recebido	Entrada	Geral	R$0,25		Recebido	Pix - Recebido - BB Poupança Renan
23/03/2026	PIX RECEBIDO (Doc. 1431275)	Entrada	Geral	R$0,10		Recebido	Movimentação Pix - Bradesco Renan
31/03/2026	Pix - BRADESCO	Entrada	Geral	R$25,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
31/03/2026	PIX RECEBIDO (Doc. 1610268)	Entrada	Geral	R$180,00		Recebido	Movimentação Pix - Bradesco Renan
31/03/2026	PIX RECEBIDO (Doc. 1627004)	Entrada	Geral	R$180,00		Recebido	Movimentação Pix - Bradesco Renan
31/03/2026	TED D CC HBANK* (Doc. 4237585)	Saída	Geral		-R$155,00	Pago	Bradesco Renan - Bradesco Renan
31/03/2026	PIX ENVIADO (Doc. 1618095)	Saída	Geral		-R$25,00	Pago	Bradesco Renan - Bradesco Renan
31/03/2026	PIX ENVIADO (Doc. 1632011)	Saída	Geral		-R$180,00	Pago	Bradesco Renan - Bradesco Renan
01/04/2026	Pix no Crédito	Entrada	Operacional	R$71,00		Recebido	Renan Nubank - Nubank Renan
01/04/2026	Pix - Banco XP	Saída	Geral		-R$71,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
01/04/2026	Pix no Crédito	Entrada	Operacional	R$100,00		Recebido	Renan Nubank - Nubank Renan
01/04/2026	Pix - Banco XP	Saída	Geral		-R$100,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
01/04/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$71,00		Recebido	Renan Leonardo dos Santos - Clear Renan
01/04/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$71,00	Pago	a conta investimento - Clear Renan
01/04/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$100,00		Recebido	Renan Leonardo dos Santos - Clear Renan
01/04/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$100,00	Pago	a conta investimento - Clear Renan
01/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$75,00		Recebido	Renan Leonardo dos Santos - Clear Renan
01/04/2026	Pix enviado para Nnet Telecomunicacao Limitada	Saída	Investimentos		-R$71,75	Pago	Nnet Telecomunicacao - Clear Renan
02/04/2026	Pix - NU PAGAMENTOS	Saída	Operacional		-R$23,00	Pago	Mailson de Sousa Silva - Nubank Renan
02/04/2026	Pix via Open Banking - BCO BRADESCO	Entrada	Geral	R$115,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
02/04/2026	Pagamento de fatura	Saída	Operacional		-R$104,04	Pago	Renan Nubank - Nubank Renan
02/04/2026	Pix - Banco XP	Saída	Geral		-R$10,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
02/04/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$10,00		Recebido	Renan Leonardo dos Santos - Clear Renan
02/04/2026	PIX RECEBIDO (Doc. 1123324)	Entrada	Geral	R$115,00		Recebido	Movimentação Pix - Bradesco Renan
02/04/2026	PIX ENVIADO (Doc. 2055097)	Saída	Geral		-R$115,00	Pago	Bradesco Renan - Bradesco Renan
06/04/2026	Pix - BRADESCO	Entrada	Geral	R$27,04		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
06/04/2026	Aplicação RDB	Saída	Investimentos		-R$30,00	Pago	Renan Nubank - Nubank Renan
06/04/2026	Pix via Open Banking - BCO BRADESCO	Entrada	Geral	R$30,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
06/04/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$17,21		Recebido	Renan Leonardo dos Santos - Clear Renan
06/04/2026	PIX RECEBIDO (Doc. 908075)	Entrada	Geral	R$50,00		Recebido	Movimentação Pix - Bradesco Renan
06/04/2026	PIX ENVIADO (Doc. 1749577)	Saída	Geral		-R$17,21	Pago	Bradesco Renan - Bradesco Renan
06/04/2026	PIX ENVIADO (Doc. 1759574)	Saída	Geral		-R$27,04	Pago	Bradesco Renan - Bradesco Renan
06/04/2026	PIX ENVIADO (Doc. 1935016)	Saída	Geral		-R$30,00	Pago	Bradesco Renan - Bradesco Renan
06/04/2026	PIX ENVIADO (Doc. 1936167)	Saída	Geral		-R$30,00	Pago	Bradesco Renan - Bradesco Renan
06/04/2026	PIX ENVIADO (Doc. 1937492)	Saída	Geral		-R$30,00	Pago	Bradesco Renan - Bradesco Renan
06/04/2026	Pix via Open Banking - BCO BRADESCO	Entrada	Geral	R$30,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
06/04/2026	Pix via Open Banking - BCO BRADESCO	Entrada	Geral	R$30,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
07/04/2026	Pix - BRADESCO	Entrada	Geral	R$850,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
07/04/2026	Pix - Banco XP	Saída	Geral		-R$90,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
07/04/2026	Pix - Banco XP	Saída	Geral		-R$810,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
07/04/2026	Resgate RDB	Entrada	Investimentos	R$30,01		Recebido	Renan Nubank - Nubank Renan
07/04/2026	Pix - Banco XP	Entrada	Geral	R$10,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
07/04/2026	Pagamento de fatura	Saída	Operacional		-R$79,57	Pago	Renan Nubank - Nubank Renan
07/04/2026	Pix - CCB	Saída	Geral		-R$0,44	Pago	CONGREGACAO CRISTA NO BRASIL - Nubank Renan
07/04/2026	Transferência enviada para conta investimento	Saída	Investimentos		-R$30,46	Pago	Renan Clear - conta investimento - Clear Renan
07/04/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$90,00		Recebido	Renan Leonardo dos Santos - Clear Renan
07/04/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$810,00		Recebido	Renan Leonardo dos Santos - Clear Renan
07/04/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$900,00	Pago	a conta investimento - Clear Renan
07/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$100,00		Recebido	Renan Leonardo dos Santos - Clear Renan
07/04/2026	Pix enviado para Nnet Telecomunicacao Limitada	Saída	Investimentos		-R$69,90	Pago	Nnet Telecomunicacao - Clear Renan
07/04/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$10,00	Pago	Renan Leonardo dos Santos - Clear Renan
07/04/2026	PIX ENVIADO (Doc. 1334383)	Saída	Geral		-R$850,00	Pago	Bradesco Renan - Bradesco Renan
08/04/2026	Pix - Banco XP	Entrada	Geral	R$30,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
08/04/2026	Maes De Pernambuco - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$300,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
08/04/2026	Transferência enviada para conta investimento	Saída	Investimentos		-R$10,00	Pago	Renan Clear - conta investimento - Clear Renan
08/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$19,90		Recebido	Renan Leonardo dos Santos - Clear Renan
08/04/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$30,00	Pago	Renan Leonardo dos Santos - Clear Renan
08/04/2026	PIX RECEBIDO (Doc. 1613505)	Entrada	Geral	R$20,00		Recebido	Movimentação Pix - Bradesco Renan
09/04/2026	Pix - CCB	Saída	Geral		-R$3,00	Pago	CONGREGACAO CRISTA NO BRASIL - Nubank Renan
09/04/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
09/04/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
09/04/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
10/04/2026	Pix - Banco XP	Entrada	Geral	R$18,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
10/04/2026	Pix - Banco XP	Entrada	Geral	R$1,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
10/04/2026	Pagamento de fatura	Saída	Operacional		-R$37,00	Pago	Renan Nubank - Nubank Renan
10/04/2026	Pix - CAIXA ECONOMICA FEDERAL	Entrada	Geral	R$300,00		Recebido	TALITA OLIVEIRA L. D. SANTOS - Nubank Renan
10/04/2026	Pix Enviado - Renan Leonardo dos Santos	Saída	Geral		-R$300,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
10/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$18,00		Recebido	Renan Leonardo dos Santos - Clear Renan
10/04/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$18,00	Pago	Renan Leonardo dos Santos - Clear Renan
10/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$30,00		Recebido	Renan Leonardo dos Santos - Clear Renan
10/04/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$1,00	Pago	Renan Leonardo dos Santos - Clear Renan
10/04/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$14,15	Pago	Renan Leonardo dos Santos - Clear Renan
10/04/2026	PIX RECEBIDO (Doc. 919479)	Entrada	Geral	R$14,15		Recebido	Movimentação Pix - Bradesco Renan
13/04/2026	Pagamento de fatura	Saída	Operacional		-R$21,10	Pago	Renan Nubank - Nubank Renan
13/04/2026	Pix - BRADESCO	Saída	Geral		-R$278,90	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
13/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$600,00		Recebido	Renan Leonardo dos Santos - Clear Renan
13/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$21,10		Recebido	Renan Leonardo dos Santos - Clear Renan
13/04/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$621,10	Pago	Renan Leonardo dos Santos - Clear Renan
13/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$44,80		Recebido	Renan Leonardo dos Santos - Clear Renan
13/04/2026	Amazon	Saída	Geral		-R$44,80	Pago	Amazon - Clear Renan
13/04/2026	PIX RECEBIDO (Doc. 1358452)	Entrada	Geral	R$278,90		Recebido	Movimentação Pix - Bradesco Renan
13/04/2026	PIX RECEBIDO (Doc. 1410464)	Entrada	Geral	R$621,10		Recebido	Movimentação Pix - Bradesco Renan
15/04/2026	Pix - Banco XP	Entrada	Geral	R$50,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
15/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$50,00		Recebido	Renan Leonardo dos Santos - Clear Renan
15/04/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$50,00	Pago	Renan Leonardo dos Santos - Clear Renan
16/04/2026	Depósito de empréstimo	Entrada	Operacional	R$500,00		Recebido	Renan Nubank - Nubank Renan
16/04/2026	Pix - Banco XP	Saída	Geral		-R$500,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
16/04/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$1.000,00		Recebido	Renan Leonardo dos Santos - Clear Renan
16/04/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$500,00		Recebido	Renan Leonardo dos Santos - Clear Renan
16/04/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$1.500,00	Pago	a conta investimento - Clear Renan
16/04/2026	PIX ENVIADO (Doc. 1134013)	Saída	Geral		-R$1.000,00	Pago	Bradesco Renan - Bradesco Renan
24/04/2026	Pix - Banco XP	Entrada	Geral	R$50,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
24/04/2026	Pix - Banco XP	Entrada	Geral	R$15,45		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
24/04/2026	Pagamento de fatura	Saída	Operacional		-R$115,45	Pago	Renan Nubank - Nubank Renan
24/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$400,15		Recebido	Renan Leonardo dos Santos - Clear Renan
24/04/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$400,00	Pago	Renan Leonardo dos Santos - Clear Renan
24/04/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$4,00	Pago	Renan Leonardo dos Santos - Clear Renan
24/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$4,00		Recebido	Renan Leonardo dos Santos - Clear Renan
24/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$50,00		Recebido	Renan Leonardo dos Santos - Clear Renan
24/04/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$50,00	Pago	Renan Leonardo dos Santos - Clear Renan
24/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$15,45		Recebido	Renan Leonardo dos Santos - Clear Renan
24/04/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$15,45	Pago	Renan Leonardo dos Santos - Clear Renan
24/04/2026	Pix - Recebido	Entrada	Geral	R$400,00		Recebido	Pix - Recebido - BB Poupança Renan
24/04/2026	Pix - Recebido	Entrada	Geral	R$4,00		Recebido	Pix - Recebido - BB Poupança Renan
27/04/2026	Pix - Enviado	Saída	Geral		-R$4,00	Pago	Pix - Enviado - BB Poupança Renan
27/04/2026	Pix - Enviado	Saída	Geral		-R$400,00	Pago	Pix - Enviado - BB Poupança Renan
29/04/2026	Pix - Banco XP	Entrada	Geral	R$23,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
29/04/2026	Pagamento de fatura	Saída	Operacional		-R$23,00	Pago	Renan Nubank - Nubank Renan
29/04/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$23,00		Recebido	Renan Leonardo dos Santos - Clear Renan
29/04/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$23,00	Pago	Renan Leonardo dos Santos - Clear Renan
03/05/2026	Crédito em conta	Entrada	Geral	R$24,00		Recebido	Renan Nubank - Nubank Renan
03/05/2026	Pix - CAIXA INSTANTANEA S.A.	Saída	Geral		-R$24,00	Pago	Renan Nubank - CAIXA INSTANTANEA S.A. - Nubank Renan
04/05/2026	Pix - Banco XP	Entrada	Geral	R$24,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
04/05/2026	Compra no débito - MercadinhoLan	Saída	Geral		-R$21,70	Pago	Mercado Lan Saraiva - Nubank Renan
04/05/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$88,00		Recebido	Renan Leonardo dos Santos - Clear Renan
04/05/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$103,00	Pago	a conta investimento - Clear Renan
04/05/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$122,06		Recebido	Renan Leonardo dos Santos - Clear Renan
04/05/2026	Pix enviado para Picpay Instituicao de Pagamento S/A	Saída	Investimentos		-R$107,06	Pago	Picpay - Clear Renan
04/05/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$15,00		Recebido	Renan Leonardo dos Santos - Clear Renan
04/05/2026	Pix enviado para Caixa Loterias S.A	Saída	Investimentos		-R$6,00	Pago	Caixa Loterias S.A - Clear Renan
04/05/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$24,00	Pago	Renan Leonardo dos Santos - Clear Renan
04/05/2026	Pix - Enviado	Saída	Geral		-R$100,00	Pago	Pix - Enviado - BB Poupança Renan
04/05/2026	Pix - Enviado	Saída	Geral		-R$88,00	Pago	Pix - Enviado - BB Poupança Renan
04/05/2026	Pix - Recebido	Entrada	Geral	R$100,00		Recebido	Pix - Recebido - BB Poupança Renan
04/05/2026	Pix - Recebido	Entrada	Geral	R$93,53		Recebido	Pix - Recebido - BB Poupança Renan
05/05/2026	Pix - CCB	Saída	Geral		-R$2,30	Pago	CONGREGACAO CRISTA NO BRASIL - Nubank Renan
07/05/2026	Pix - Banco XP	Entrada	Geral	R$114,51		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
07/05/2026	Pagamento de fatura	Saída	Operacional		-R$41,71	Pago	Renan Nubank - Nubank Renan
07/05/2026	Resgate de empréstimo	Saída	Operacional		-R$72,80	Pago	Renan Nubank - Nubank Renan
07/05/2026	Pix recebido - Maria Eliane B Silva Reis	Entrada	Geral	R$300,00		Recebido	Maria Eliane B Silva Reis - Inter Talita
07/05/2026	Pix enviado - Ipubi Gabinete Prefeito	Saída	Geral		-R$115,00	Pago	Ipubi Gabinete Prefeito - Inter Talita
07/05/2026	Pix enviado - Renan Leonardo Dos Santos	Saída	Geral		-R$70,00	Pago	Renan Leonardo Dos Santos - Inter Talita
07/05/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$114,51		Recebido	Renan Leonardo dos Santos - Clear Renan
07/05/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$114,51	Pago	Renan Leonardo dos Santos - Clear Renan
07/05/2026	Pix recebido de Talita Oliveira Leonardo dos Santos	Entrada	Investimentos	R$70,00		Recebido	Talita Oliveira Leonardo dos Santos - Clear Renan
07/05/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$15,32		Recebido	Renan Leonardo dos Santos - Clear Renan
07/05/2026	Pagamento para VIVO PE	Saída	Investimentos		-R$81,05	Pago	Renan Clear - VIVO PE - Clear Renan
07/05/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$10,73		Recebido	Renan Leonardo dos Santos - Clear Renan
07/05/2026	Pix enviado - Ipubi Gabinete Prefeito	Saída	Geral		-R$115,00	Pago	Ipubi Gabinete Prefeito - Inter Talita
08/05/2026	Maes De Pernambuco - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$300,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
09/05/2026	Pix - CAIXA ECONOMICA FEDERAL	Entrada	Geral	R$300,00		Recebido	TALITA OLIVEIRA L. D. SANTOS - Nubank Renan
09/05/2026	Pix - CCB	Saída	Geral		-R$3,00	Pago	CONGREGACAO CRISTA NO BRASIL - Nubank Renan
09/05/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
09/05/2026	Pix Enviado - Renan Leonardo dos Santos	Saída	Geral		-R$300,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
09/05/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
09/05/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
11/05/2026	Pix - Banco XP	Saída	Geral		-R$150,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
11/05/2026	Pix - Banco XP	Saída	Geral		-R$18,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
11/05/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$15,00	Pago	a conta investimento - Clear Renan
11/05/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$150,00		Recebido	Renan Leonardo dos Santos - Clear Renan
11/05/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$135,00	Pago	a conta investimento - Clear Renan
11/05/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$18,00		Recebido	Renan Leonardo dos Santos - Clear Renan
11/05/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$18,00	Pago	a conta investimento - Clear Renan
12/05/2026	Pix - Banco XP	Saída	Geral		-R$80,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
12/05/2026	Pix - Banco XP	Entrada	Geral	R$30,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
12/05/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$68,24	Pago	Supermercado Pechincha - Nubank Renan
12/05/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$80,00		Recebido	Renan Leonardo dos Santos - Clear Renan
12/05/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$80,00	Pago	a conta investimento - Clear Renan
12/05/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$80,00		Recebido	Renan Leonardo dos Santos - Clear Renan
12/05/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$30,00	Pago	Renan Leonardo dos Santos - Clear Renan
13/05/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$31,81	Pago	a conta investimento - Clear Renan
15/05/2026	Pix - Banco XP	Entrada	Geral	R$18,19		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
15/05/2026	Compra no débito - MercadinhoLan	Saída	Geral		-R$10,00	Pago	Mercado Lan Saraiva - Nubank Renan
15/05/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$18,19	Pago	Renan Leonardo dos Santos - Clear Renan
21/05/2026	Pix - Banco XP	Entrada	Geral	R$500,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
21/05/2026	Programa Bolsa Familia - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$960,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
21/05/2026	Pix Enviado - RENAN LEONARDO DOS SANTOS	Saída	Geral		-R$960,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
21/05/2026	Pix recebido de Talita Oliveira L. D. Santos	Entrada	Investimentos	R$960,00		Recebido	Talita Oliveira L. D. Santos - Clear Renan
21/05/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$975,00	Pago	a conta investimento - Clear Renan
21/05/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$500,00		Recebido	Renan Leonardo dos Santos - Clear Renan
21/05/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$500,00	Pago	Renan Leonardo dos Santos - Clear Renan
22/05/2026	Compra no débito - MercadinhoLan	Saída	Geral		-R$21,95	Pago	Mercado Lan Saraiva - Nubank Renan
22/05/2026	Compra no débito - MercadinhoLan	Saída	Geral		-R$14,75	Pago	Mercado Lan Saraiva - Nubank Renan
25/05/2026	Pix devolvido de Amazon Serviços de Varejo do Brasil Ltda.	Entrada	Geral	R$44,80		Recebido	Amazon - Clear Renan
27/05/2026	Pix - NU PAGAMENTOS	Saída	Operacional		-R$400,00	Pago	Evanilda Maria da Silva Santos Siqueira - Nubank Renan
27/05/2026	Pix - Recebido	Entrada	Geral	R$30,00		Recebido	Pix - Recebido - BB Poupança Renan
29/05/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$12,20	Pago	a conta investimento - Clear Renan
29/05/2026	Pix enviado para Mailson de Sousa Silva	Saída	Operacional		-R$26,00	Pago	Renan Clear - Mailson de Sousa Silva - Clear Renan
31/05/2026	Pix - NNET TELECOM	Saída	Operacional		-R$69,90	Pago	NNET TELECOM - Nubank Renan
03/06/2026	Pix - BCO DO BRASIL	Entrada	Geral	R$30,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
03/06/2026	Compra no débito - MercadinhoLan	Saída	Geral		-R$18,55	Pago	Mercado Lan Saraiva - Nubank Renan
03/06/2026	Reajuste Monetário - Bacen	Entrada	Investimentos	R$0,01		Recebido	Reajuste Monetário - Bacen - BB Poupança Renan
03/06/2026	Juros	Entrada	Investimentos	R$0,03		Recebido	Juros - BB Poupança Renan
03/06/2026	Pix - Recebido	Entrada	Geral	R$100,00		Recebido	Pix - Recebido - BB Poupança Renan
03/06/2026	Pix - Enviado	Saída	Geral		-R$42,64	Pago	Pix - Enviado - BB Poupança Renan
03/06/2026	Pix - Enviado	Saída	Geral		-R$30,00	Pago	Pix - Enviado - BB Poupança Renan
05/06/2026	Pix - BCO DO BRASIL	Entrada	Geral	R$2,10		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
05/06/2026	Pagamento de fatura	Saída	Operacional		-R$16,90	Pago	Renan Nubank - Nubank Renan
05/06/2026	Pix - Banco XP	Entrada	Geral	R$6,60		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
05/06/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$3,40	Pago	Mercado Lan Saraiva - Nubank Renan
05/06/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$6,60	Pago	Renan Leonardo dos Santos - Clear Renan
05/06/2026	Pix - Enviado	Saída	Geral		-R$2,10	Pago	Pix - Enviado - BB Poupança Renan
06/06/2026	Pix - CAIXA ECONOMICA FEDERAL	Entrada	Geral	R$300,00		Recebido	TALITA OLIVEIRA L. D. SANTOS - Nubank Renan
06/06/2026	Resgate de empréstimo	Saída	Operacional		-R$72,64	Pago	Renan Nubank - Nubank Renan
06/06/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$82,50	Pago	Supermercado Pechincha - Nubank Renan
06/06/2026	Pix - BANCO INTER	Entrada	Geral	R$200,00		Recebido	TALITA OLIVEIRA LEONARDO DOS SANTOS - Nubank Renan
06/06/2026	Pix recebido - Maria Eliane B Silva Reis	Entrada	Geral	R$200,00		Recebido	Maria Eliane B Silva Reis - Inter Talita
06/06/2026	Pix enviado - Renan Leonardo Dos Santos	Saída	Geral		-R$200,00	Pago	Renan Leonardo Dos Santos - Inter Talita
06/06/2026	Maes De Pernambuco - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$300,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
06/06/2026	Pix Enviado - Renan Leonardo dos Santos	Saída	Geral		-R$300,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
07/06/2026	Pix - PICPAY	Saída	Geral		-R$60,00	Pago	Reinaldo Pereira Machado - Nubank Renan
07/06/2026	Pix - BANCO INTER	Saída	Geral		-R$32,00	Pago	DANIEL RODRIGUES DE LIMA NETO - Nubank Renan
07/06/2026	Pix - CCB	Saída	Geral		-R$3,00	Pago	CONGREGACAO CRISTA NO BRASIL - Nubank Renan
07/06/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
07/06/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
07/06/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
08/06/2026	Pix - BCO DO BRASIL	Entrada	Geral	R$60,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
08/06/2026	Compra no débito - MercadinhoLan	Saída	Geral		-R$15,20	Pago	Mercado Lan Saraiva - Nubank Renan
08/06/2026	Pix - BCO BRADESCO	Saída	Operacional		-R$100,00	Pago	Clayton Rolim Peixoto - Nubank Renan
08/06/2026	Pix - Enviado	Saída	Geral		-R$60,00	Pago	Pix - Enviado - BB Poupança Renan
10/06/2026	Compra no débito - MercadinhoLan	Saída	Geral		-R$5,00	Pago	Mercado Lan Saraiva - Nubank Renan
10/06/2026	ENCARGOS LIMITE CREDITO (Doc. 687394)	Entrada	Operacional	R$1.000,00		Recebido	Bradesco Renan - Bradesco Renan
11/06/2026	Compra no débito - VALDENY B. DA COSTA S	Saída	Geral		-R$126,15	Pago	Supermercado Pechincha - Nubank Renan
19/06/2026	Compra no débito - VALDENY B. DA COSTA S	Saída	Geral		-R$25,39	Pago	Supermercado Pechincha - Nubank Renan
19/06/2026	Compra no débito - MercadinhoLan	Saída	Geral		-R$23,45	Pago	Mercado Lan Saraiva - Nubank Renan
20/06/2026	Programa Bolsa Familia - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$960,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
22/06/2026	Pix - CAIXA ECONOMICA FEDERAL	Entrada	Geral	R$960,00		Recebido	TALITA OLIVEIRA L. D. SANTOS - Nubank Renan
22/06/2026	Pix - NEOENERGIA	Saída	Operacional		-R$14,29	Pago	Neoenergia - Nubank Renan
22/06/2026	Pix - NEOENERGIA	Saída	Operacional		-R$106,25	Pago	Neoenergia - Nubank Renan
22/06/2026	Pix - NNET TELECOM	Saída	Operacional		-R$69,90	Pago	NNET TELECOM - Nubank Renan
22/06/2026	Pagamento de boleto efetuado - VIVO-PE	Saída	Operacional		-R$85,77	Pago	Vivo PE - Nubank Renan
22/06/2026	Resgate de empréstimo	Saída	Operacional		-R$69,43	Pago	Renan Nubank - Nubank Renan
22/06/2026	Resgate de empréstimo	Saída	Operacional		-R$29,56	Pago	Renan Nubank - Nubank Renan
22/06/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$125,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
22/06/2026	Pix Enviado - Renan Leonardo dos Santos	Saída	Geral		-R$960,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
22/06/2026	Pix - Recebido	Entrada	Geral	R$125,00		Recebido	Pix - Recebido - BB Poupança Renan
24/06/2026	Pix - WILSON PIZZAS TRINDADE	Saída	Geral		-R$74,00	Pago	Wilson Pizzas Trindade - Nubank Renan
25/06/2026	Pix recebido - Vanusa Rodrigues Ramos	Entrada	Geral	R$160,00		Recebido	Vanusa Rodrigues Ramos - Inter Talita
25/06/2026	Pix - Enviado	Saída	Geral		-R$26,00	Pago	Pix - Enviado - BB Poupança Renan
27/06/2026	Pix - BCO DO BRASIL	Entrada	Geral	R$5,33		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
27/06/2026	Pix - NU PAGAMENTOS	Saída	Operacional		-R$400,00	Pago	Evanilda Maria da Silva Santos Siqueira - Nubank Renan
29/06/2026	Pix - BCO DO BRASIL	Entrada	Geral	R$70,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
29/06/2026	Pix - BCO DO BRASIL	Entrada	Geral	R$5,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
29/06/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$70,71	Pago	Supermercado Pechincha - Nubank Renan
29/06/2026	Pix - Enviado	Saída	Geral		-R$70,00	Pago	Pix - Enviado - BB Poupança Renan
29/06/2026	Pix - Enviado	Saída	Geral		-R$5,33	Pago	Pix - Enviado - BB Poupança Renan
29/06/2026	Pix - Enviado	Saída	Geral		-R$5,00	Pago	Pix - Enviado - BB Poupança Renan
04/07/2026	Pix enviado - Rita Alves Figueiredo	Saída	Geral		-R$80,00	Pago	Rita Alves Figueiredo - Inter Talita
07/07/2026	Pix - CAIXA ECONOMICA FEDERAL	Entrada	Geral	R$300,00		Recebido	TALITA OLIVEIRA L. D. SANTOS - Nubank Renan
07/07/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$101,82	Pago	Supermercado Pechincha - Nubank Renan
07/07/2026	Maes De Pernambuco - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$300,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
07/07/2026	Pix Enviado - Renan Leonardo dos Santos	Saída	Geral		-R$300,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
08/07/2026	Compra no débito - MercadinhoLan	Saída	Geral		-R$15,95	Pago	Mercado Lan Saraiva - Nubank Renan
10/07/2026	Pix - CCB	Saída	Geral		-R$3,00	Pago	CONGREGACAO CRISTA NO BRASIL - Nubank Renan
10/07/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
10/07/2026	Pagamento de fatura	Saída	Operacional		-R$16,90	Pago	Renan Nubank - Nubank Renan
10/07/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
10/07/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
11/07/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$69,76	Pago	Supermercado Pechincha - Nubank Renan
11/07/2026	Pix	Saída	Geral		-R$4,70	Pago	Renan Nubank - TIAGO GOMES NUNES - Nubank Renan
11/07/2026	Pix	Saída	Geral		-R$16,00	Pago	Joao Paulo Da Silva - Nubank Renan
11/07/2026	Pix - BCO BRADESCO	Saída	Operacional		-R$50,00	Pago	Clayton Rolim Peixoto - Nubank Renan
21/07/2026	Reajuste Monetário - Bacen	Entrada	Investimentos	R$0,03		Recebido	Reajuste Monetário - Bacen - BB Poupança Renan
21/07/2026	Juros	Entrada	Investimentos	R$0,10		Recebido	Juros - BB Poupança Renan
22/07/2026	Pix - NU PAGAMENTOS	Saída	Operacional		-R$16,00	Pago	Mailson de Sousa Silva - Nubank Renan
23/07/2026	Pix - CAIXA ECONOMICA FEDERAL	Entrada	Geral	R$960,00		Recebido	TALITA OLIVEIRA L. D. SANTOS - Nubank Renan
23/07/2026	Pix - NNET TELECOM	Saída	Operacional		-R$69,90	Pago	NNET TELECOM - Nubank Renan
23/07/2026	Pix - NEOENERGIA	Saída	Operacional		-R$39,85	Pago	Neoenergia - Nubank Renan
23/07/2026	Pagamento de fatura	Saída	Operacional		-R$16,90	Pago	Renan Nubank - Nubank Renan
23/07/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$72,84	Pago	Supermercado Pechincha - Nubank Renan
23/07/2026	Pix	Saída	Geral		-R$20,00	Pago	RITA ALVES FIGUEIREDO - Nubank Renan
23/07/2026	Pix	Saída	Geral		-R$16,00	Pago	Joao Paulo Da Silva - Nubank Renan
23/07/2026	Programa Bolsa Familia - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$960,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
23/07/2026	Pix Enviado - Renan Leonardo dos Santos	Saída	Geral		-R$960,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
24/07/2026	Pix	Saída	Geral		-R$70,00	Pago	Ane Vitória Lima Galdino - Nubank Renan
24/07/2026	Pix	Saída	Geral		-R$50,00	Pago	PJ IMPORTS CELL - Nubank Renan
24/07/2026	Pix	Saída	Geral		-R$18,00	Pago	Medical Farma - Nubank Renan
24/07/2026	Pix enviado - Mercadinho Lan Saraiva	Saída	Geral		-R$76,00	Pago	Mercadinho Lan Saraiva - Inter Talita
25/07/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$50,72	Pago	Supermercado Pechincha - Nubank Renan
25/07/2026	Pix	Saída	Geral		-R$17,70	Pago	TIAGO GOMES NUNES - Nubank Renan
25/07/2026	Pix	Saída	Geral		-R$20,00	Pago	Rian Pierre de Sousa Lima - Nubank Renan
27/07/2026	Pix - NU PAGAMENTOS	Saída	Operacional		-R$400,00	Pago	Evanilda Maria da Silva Santos Siqueira - Nubank Renan
27/07/2026	Pix - BANCO INTER	Entrada	Geral	R$4,00		Recebido	TALITA OLIVEIRA LEONARDO DOS SANTOS - Nubank Renan
27/07/2026	Pix - BCO BRADESCO	Saída	Operacional		-R$100,00	Pago	Clayton Rolim Peixoto - Nubank Renan
27/07/2026	Pix enviado - Renan Leonardo Dos Santos	Saída	Geral		-R$4,00	Pago	Renan Leonardo Dos Santos - Inter Talita
07/08/2026	Pix - CAIXA ECONOMICA FEDERAL	Entrada	Geral	R$300,00		Recebido	TALITA OLIVEIRA L. D. SANTOS - Nubank Renan
07/08/2026	Maes De Pernambuco - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$300,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
07/08/2026	Deb Pix Chave - Renan Leonardo dos Santos	Saída	Geral		-R$300,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
08/08/2026	Resgate de empréstimo	Saída	Operacional		-R$73,08	Pago	Renan Nubank - Nubank Renan
08/08/2026	Pix - CCB	Saída	Geral		-R$3,00	Pago	CONGREGACAO CRISTA NO BRASIL - Nubank Renan
08/08/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
08/08/2026	Compra no débito - VALDENY B. DA COSTA S	Saída	Geral		-R$59,72	Pago	Supermercado Pechincha - Nubank Renan
08/08/2026	Pix	Saída	Geral		-R$10,00	Pago	HUMBERTO AURELIANO DA SILVA - Nubank Renan
08/08/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
08/08/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
12/08/2026	Pix - NU PAGAMENTOS	Saída	Operacional		-R$26,00	Pago	Mailson de Sousa Silva - Nubank Renan
21/08/2026	Pix - CAIXA ECONOMICA FEDERAL	Entrada	Geral	R$960,00		Recebido	TALITA OLIVEIRA L. D. SANTOS - Nubank Renan
21/08/2026	Pix - Banco XP	Saída	Geral		-R$660,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
21/08/2026	Pix - Banco XP	Entrada	Geral	R$50,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
21/08/2026	Compra no débito - MercadinhoLan	Saída	Geral		-R$64,00	Pago	Mercado Lan Saraiva - Nubank Renan
21/08/2026	Programa Bolsa Familia - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$960,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
21/08/2026	Deb Pix Chave - Renan Leonardo dos Santos	Saída	Geral		-R$960,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
21/08/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$660,00		Recebido	Renan Leonardo dos Santos - Clear Renan
21/08/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$660,00	Pago	a conta investimento - Clear Renan
21/08/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$50,00		Recebido	Renan Leonardo dos Santos - Clear Renan
21/08/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$50,00	Pago	Renan Leonardo dos Santos - Clear Renan
21/08/2026	Reajuste Monetário - Bacen	Entrada	Investimentos	R$0,03		Recebido	Reajuste Monetário - Bacen - BB Poupança Renan
21/08/2026	Juros	Entrada	Investimentos	R$0,10		Recebido	Juros - BB Poupança Renan
22/08/2026	Pix	Saída	Geral		-R$10,99	Pago	Renan Nubank - CAKTO PAY LTDA - Nubank Renan
24/08/2026	Resgate de empréstimo	Saída	Operacional		-R$374,26	Pago	Renan Nubank - Nubank Renan
24/08/2026	Pix - Banco XP	Entrada	Geral	R$650,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
24/08/2026	Pagamento de fatura	Saída	Operacional		-R$99,31	Pago	Renan Nubank - Nubank Renan
24/08/2026	Pagamento - VIVO-PE	Saída	Operacional		-R$85,84	Pago	Vivo PE - Nubank Renan
24/08/2026	Compra no débito - VALDENY B. DA COSTA S	Saída	Geral		-R$41,85	Pago	Supermercado Pechincha - Nubank Renan
24/08/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$650,00		Recebido	Renan Leonardo dos Santos - Clear Renan
24/08/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$650,00	Pago	Renan Leonardo dos Santos - Clear Renan
25/08/2026	Pix - Banco XP	Entrada	Geral	R$27,21		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
25/08/2026	Pix - CCB	Saída	Geral		-R$5,00	Pago	CONGREGACAO CRISTA NO BRASIL - Nubank Renan
25/08/2026	Aplicação RDB	Saída	Investimentos		-R$13,33	Pago	Renan Nubank - Nubank Renan
25/08/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$27,21		Recebido	Renan Leonardo dos Santos - Clear Renan
25/08/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$27,21	Pago	Renan Leonardo dos Santos - Clear Renan
25/08/2026	Aplicação RDB	Saída	Investimentos		-R$13,33	Pago	Renan Nubank - Nubank Renan
25/08/2026	Aplicação RDB	Saída	Investimentos		-R$13,33	Pago	Renan Nubank - Nubank Renan
27/08/2026	Pix - NU PAGAMENTOS	Saída	Operacional		-R$400,00	Pago	Evanilda Maria da Silva Santos Siqueira - Nubank Renan
31/08/2026	Crédito em conta	Entrada	Geral	R$2.000,00		Recebido	Renan Nubank - Nubank Renan
01/09/2026	Pix - Banco XP	Saída	Geral		-R$1.860,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
01/09/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$1.860,00		Recebido	Renan Leonardo dos Santos - Clear Renan
01/09/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$1.860,00	Pago	a conta investimento - Clear Renan
03/09/2026	Pix - Banco XP	Saída	Geral		-R$168,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
03/09/2026	Pix no Crédito	Entrada	Operacional	R$450,00		Recebido	Renan Nubank - Nubank Renan
03/09/2026	Pix - Banco XP	Saída	Geral		-R$450,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
03/09/2026	Pix - Banco XP	Entrada	Geral	R$618,64		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
03/09/2026	Pagamento de fatura	Saída	Operacional		-R$619,06	Pago	Renan Nubank - Nubank Renan
03/09/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$168,00		Recebido	Renan Leonardo dos Santos - Clear Renan
03/09/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$168,00	Pago	a conta investimento - Clear Renan
03/09/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$450,00		Recebido	Renan Leonardo dos Santos - Clear Renan
03/09/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$450,00	Pago	a conta investimento - Clear Renan
03/09/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$618,64		Recebido	Renan Leonardo dos Santos - Clear Renan
03/09/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$618,64	Pago	Renan Leonardo dos Santos - Clear Renan
05/09/2026	Maes De Pernambuco - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$300,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
06/09/2026	Pix - BCO DO BRASIL	Entrada	Geral	R$100,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
06/09/2026	Pix - CCB	Saída	Geral		-R$10,00	Pago	CONGREGACAO CRISTA NO BRASIL - Nubank Renan
06/09/2026	Aplicação RDB	Saída	Investimentos		-R$26,66	Pago	Renan Nubank - Nubank Renan
06/09/2026	Pix - CAIXA ECONOMICA FEDERAL	Entrada	Geral	R$300,00		Recebido	TALITA OLIVEIRA L. D. SANTOS - Nubank Renan
06/09/2026	Deb Pix Chave - Renan Leonardo dos Santos	Saída	Geral		-R$300,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
06/09/2026	Aplicação RDB	Saída	Investimentos		-R$26,66	Pago	Renan Nubank - Nubank Renan
06/09/2026	Aplicação RDB	Saída	Investimentos		-R$26,66	Pago	Renan Nubank - Nubank Renan
07/09/2026	Pix - CCB	Saída	Geral		-R$3,00	Pago	CONGREGACAO CRISTA NO BRASIL - Nubank Renan
07/09/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
07/09/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
07/09/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
08/09/2026	Pix - Banco XP	Saída	Geral		-R$250,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
08/09/2026	Pagamento de fatura	Saída	Operacional		-R$48,02	Pago	Renan Nubank - Nubank Renan
08/09/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$250,00		Recebido	Renan Leonardo dos Santos - Clear Renan
08/09/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$250,00	Pago	a conta investimento - Clear Renan
08/09/2026	Pix - Enviado	Saída	Geral		-R$100,00	Pago	Pix - Enviado - BB Poupança Renan
08/09/2026	Pix - Recebido	Entrada	Geral	R$100,00		Recebido	Pix - Recebido - BB Poupança Renan
09/09/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$337,00		Recebido	Renan Leonardo dos Santos - Clear Renan
09/09/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$674,00	Pago	a conta investimento - Clear Renan
09/09/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$337,00		Recebido	Renan Leonardo dos Santos - Clear Renan
09/09/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$337,00		Recebido	Renan Leonardo dos Santos - Clear Renan
10/09/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$337,00	Pago	a conta investimento - Clear Renan
10/09/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$256,00		Recebido	Renan Leonardo dos Santos - Clear Renan
10/09/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$256,00	Pago	a conta investimento - Clear Renan
10/09/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$38,89		Recebido	Renan Leonardo dos Santos - Clear Renan
10/09/2026	Amazon	Saída	Geral		-R$38,89	Pago	Amazon - Clear Renan
11/09/2026	Pix no Crédito	Entrada	Operacional	R$200,00		Recebido	Renan Nubank - Nubank Renan
11/09/2026	Pix - Banco XP	Saída	Geral		-R$200,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
11/09/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$200,00		Recebido	Renan Leonardo dos Santos - Clear Renan
11/09/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$200,00	Pago	a conta investimento - Clear Renan
14/09/2026	Resgate RDB	Entrada	Investimentos	R$50,00		Recebido	Renan Nubank - Nubank Renan
14/09/2026	Pix - Banco XP	Saída	Geral		-R$150,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
14/09/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$150,00		Recebido	Renan Leonardo dos Santos - Clear Renan
14/09/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$150,00	Pago	a conta investimento - Clear Renan
14/09/2026	Resgate RDB	Entrada	Investimentos	R$50,00		Recebido	Renan Nubank - Nubank Renan
14/09/2026	Resgate RDB	Entrada	Investimentos	R$50,00		Recebido	Renan Nubank - Nubank Renan
16/09/2026	Pix - Banco XP	Entrada	Geral	R$15,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
16/09/2026	Pix - CCB	Saída	Geral		-R$1,50	Pago	CONGREGACAO CRISTA NO BRASIL - Nubank Renan
16/09/2026	Pix - Banco XP	Saída	Geral		-R$1,50	Pago	ENZO LEONARDO DOS SANTOS - Nubank Renan
16/09/2026	Pix - Banco XP	Saída	Geral		-R$1,50	Pago	ESTER HADASSA LEONARDO DOS SANTOS - Nubank Renan
16/09/2026	Pix - Banco XP	Saída	Geral		-R$1,50	Pago	ESTELA NAYELI LEONARDO DOS SANTOS - Nubank Renan
16/09/2026	Resgate RDB	Entrada	Investimentos	R$8,52		Recebido	Renan Nubank - Nubank Renan
16/09/2026	Pix - Banco XP	Saída	Geral		-R$8,52	Pago	ENZO LEONARDO DOS SANTOS - Nubank Renan
16/09/2026	Pix - Banco XP	Saída	Geral		-R$8,52	Pago	ESTER HADASSA LEONARDO DOS SANTOS - Nubank Renan
16/09/2026	Pix - Banco XP	Saída	Geral		-R$8,52	Pago	ESTELA NAYELI LEONARDO DOS SANTOS - Nubank Renan
16/09/2026	Pix recebido de Renan Leonardo dos Santos	Entrada	Investimentos	R$19,00		Recebido	Renan Leonardo dos Santos - Clear Renan
16/09/2026	Transferência enviada para a conta investimento	Saída	Investimentos		-R$19,00	Pago	a conta investimento - Clear Renan
16/09/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$15,00		Recebido	Renan Leonardo dos Santos - Clear Renan
16/09/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$15,00	Pago	Renan Leonardo dos Santos - Clear Renan
16/09/2026	Pix - Enviado	Saída	Geral		-R$19,00	Pago	Pix - Enviado - BB Poupança Renan
16/09/2026	Resgate RDB	Entrada	Investimentos	R$8,52		Recebido	Renan Nubank - Nubank Renan
16/09/2026	Resgate RDB	Entrada	Investimentos	R$8,52		Recebido	Renan Nubank - Nubank Renan
18/09/2026	Pix - Banco XP	Entrada	Geral	R$7,84		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
18/09/2026	Pix recebido de Enzo Leonardo dos Santos	Entrada	Investimentos	R$10,02		Recebido	Enzo Leonardo dos Santos - Clear Renan
18/09/2026	Pix recebido de Ester Hadassa Leonardo dos Santos	Entrada	Investimentos	R$10,02		Recebido	Ester Hadassa Leonardo dos Santos - Clear Renan
18/09/2026	Pix recebido de Estela Nayeli Leonardo dos Santos	Entrada	Investimentos	R$10,02		Recebido	Estela Nayeli Leonardo dos Santos - Clear Renan
18/09/2026	TED recebida de RENAN LEONARDO DOS SANTOS	Entrada	Investimentos	R$7,84		Recebido	Renan Leonardo dos Santos - Clear Renan
18/09/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$7,84	Pago	Renan Leonardo dos Santos - Clear Renan
19/09/2026	Transferência Recebida - NU PAGAMENTOS	Entrada	Geral	R$9,54		Recebido	Renan Nubank - Nubank Renan
19/09/2026	Pix - Banco XP	Entrada	Geral	R$30,06		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
19/09/2026	Resgate RDB	Entrada	Investimentos	R$3,18		Recebido	Talita Nubank - Nubank Talita
19/09/2026	Pix - NU PAGAMENTOS	Saída	Geral		-R$9,54	Pago	RENAN LEONARDO DOS SANTOS - Nubank Talita
19/09/2026	Pix enviado para Renan Leonardo dos Santos	Saída	Investimentos		-R$30,06	Pago	Renan Leonardo dos Santos - Clear Renan
19/09/2026	Resgate RDB	Entrada	Investimentos	R$3,18		Recebido	Talita Nubank - Nubank Talita
19/09/2026	Resgate RDB	Entrada	Investimentos	R$3,18		Recebido	Talita Nubank - Nubank Talita
21/09/2026	Juros	Entrada	Investimentos	R$0,01		Recebido	Juros - BB Poupança Renan
21/09/2026	Pix - Recebido	Entrada	Geral	R$25,00		Recebido	Pix - Recebido - BB Poupança Renan
22/09/2026	Pix - CAIXA ECONOMICA FEDERAL	Entrada	Geral	R$960,00		Recebido	TALITA OLIVEIRA L. D. SANTOS - Nubank Renan
22/09/2026	Pagamento de fatura	Saída	Operacional		-R$255,67	Pago	Renan Nubank - Nubank Renan
22/09/2026	Pix - CCB	Saída	Geral		-R$12,60	Pago	CONGREGACAO CRISTA NO BRASIL - Nubank Renan
22/09/2026	Resgate de empréstimo	Saída	Operacional		-R$202,42	Pago	Renan Nubank - Nubank Renan
22/09/2026	Resgate de empréstimo	Saída	Operacional		-R$106,38	Pago	Renan Nubank - Nubank Renan
22/09/2026	Programa Bolsa Familia - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$960,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
22/09/2026	Deb Pix Chave - Renan Leonardo dos Santos	Saída	Geral		-R$960,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
23/09/2026	Pix - BCO DO BRASIL	Entrada	Geral	R$25,00		Recebido	RENAN LEONARDO DOS SANTOS - Nubank Renan
23/09/2026	Pix - Enviado	Saída	Geral		-R$25,00	Pago	Pix - Enviado - BB Poupança Renan
24/09/2026	Compra no débito - MercadinhoLan	Saída	Geral		-R$17,55	Pago	Mercado Lan Saraiva - Nubank Renan
24/09/2026	Pix - Servnet Instituição de Pagamento Ltda	Saída	Geral		-R$36,00	Pago	Servnet Instituição de Pagamento Ltda - Nubank Renan
24/09/2026	Pagamento de fatura	Saída	Operacional		-R$10,82	Pago	Renan Nubank - Nubank Renan
29/09/2026	Pix - NU PAGAMENTOS	Saída	Operacional		-R$400,00	Pago	Evanilda Maria da Silva Santos Siqueira - Nubank Renan
30/09/2026	Pix - BANCO INTER	Entrada	Geral	R$300,00		Recebido	TALITA OLIVEIRA LEONARDO DOS SANTOS - Nubank Renan
30/09/2026	Pagamento de fatura	Saída	Operacional		-R$73,26	Pago	Renan Nubank - Nubank Renan
30/09/2026	Resgate de empréstimo	Saída	Operacional		-R$125,51	Pago	Renan Nubank - Nubank Renan
30/09/2026	Pix recebido - Maria Eliane B Silva Reis	Entrada	Geral	R$300,00		Recebido	Maria Eliane B Silva Reis - Inter Talita
30/09/2026	Pix enviado - Renan Leonardo Dos Santos	Saída	Geral		-R$300,00	Pago	Renan Leonardo Dos Santos - Inter Talita
01/10/2026	Pix - NU PAGAMENTOS	Saída	Operacional		-R$26,00	Pago	Mailson de Sousa Silva - Nubank Renan
01/10/2026	Pagamento de fatura	Saída	Operacional		-R$10,80	Pago	Renan Nubank - Nubank Renan
02/10/2026	Pix - CCB	Saída	Geral		-R$3,00	Pago	CONGREGACAO CRISTA NO BRASIL - Nubank Renan
02/10/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
02/10/2026	Maes De Pernambuco - Talita Oliveira Leonardo Dos Santos	Entrada	Geral	R$300,00		Recebido	Talita Oliveira Leonardo Dos Santos - Caixa Tem Talita
02/10/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
02/10/2026	Aplicação RDB	Saída	Investimentos		-R$3,00	Pago	Renan Nubank - Nubank Renan
03/10/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$50,73	Pago	Supermercado Pechincha - Nubank Renan
05/10/2026	Pix - Enviado	Saída	Geral		-R$210,00	Pago	Pix - Enviado - BB Poupança Renan
05/10/2026	Pix - Recebido	Entrada	Geral	R$210,00		Recebido	Pix - Recebido - BB Poupança Renan
07/10/2026	Pix - CAIXA ECONOMICA FEDERAL	Entrada	Geral	R$300,00		Recebido	TALITA OLIVEIRA L. D. SANTOS - Nubank Renan
07/10/2026	Pix no Crédito	Entrada	Operacional	R$150,00		Recebido	Renan Nubank - Nubank Renan
07/10/2026	Pix - PREFEITURA MUNICIPAL DE TRINDADE	Saída	Operacional		-R$150,00	Pago	PREFEITURA MUNICIPAL DE TRINDADE - Nubank Renan
07/10/2026	Pix - BCO DO BRASIL	Saída	Geral		-R$150,00	Pago	RENAN LEONARDO DOS SANTOS - Nubank Renan
07/10/2026	Resgate de empréstimo	Saída	Operacional		-R$122,03	Pago	Renan Nubank - Nubank Renan
07/10/2026	Deb Pix Chave - Renan Leonardo dos Santos	Saída	Geral		-R$300,00	Pago	RENAN LEONARDO DOS SANTOS - Caixa Tem Talita
07/10/2026	Pix - Recebido	Entrada	Geral	R$150,00		Recebido	Pix - Recebido - BB Poupança Renan
07/08/2026	Pix - Enviado	Saída	Geral		-R$150,00	Pago	Pix - Enviado - BB Poupança Renan
08/10/2026	Débito em conta	Saída	Geral		-R$20,00	Pago	Renan Nubank - Nubank Renan
08/10/2026	Estorno - Débito em conta	Entrada	Geral	R$20,00		Recebido	Renan Nubank - Nubank Renan
08/10/2026	Pix - Recebido	Entrada	Geral	R$30,00		Recebido	Pix - Recebido - BB Poupança Renan
17/10/2026	Compra no débito - MP *NOSSASENHORAAPARE	Saída	Geral		-R$7,00	Pago	Nossa Senhora Aparecida - Nubank Renan
17/10/2026	Compra no débito - MercadinhoLan	Saída	Geral		-R$22,00	Pago	Mercado Lan Saraiva - Nubank Renan`;

      let toastTimer = null;
      let ovEvolutionChart = null;
      let patFinChart = null;
      let patYearsChart = null;
      let loadedPdfFiles = [];

      const $ = (id) => document.getElementById(id);
      const rnd = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
      const brl = (v) => rnd(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
      const today = () => {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, "0");
        const d = String(now.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
      };
      const fmtDate = (d) => (d && d.split("-").length === 3 ? d.split("-").reverse().join("/") : (d || ""));
      const ym = (d) => (d || "").slice(0, 7);
      const yr = (d) => (d || "").slice(0, 4);

      window.PwaHelper = {
        init() {
          // Hook reservado para recursos offline/instaláveis
        }
      };

      function shiftIsoDays(isoStr, deltaDays) {
        const base = parseAnyDate(isoStr) || today();
        const parts = base.split("-").map(Number);
        const dt = new Date(parts[0], (parts[1] || 1) - 1, (parts[2] || 1) + Number(deltaDays || 0));
        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      }

      function getPeriodRange(periodMode = state.month) {
        const refToday = today();
        const [ty, tm, td] = refToday.split("-").map(Number);
        const mode = periodMode || "ALL";

        if (mode === "ALL" || mode === "CONSOLIDADO") {
          return { mode, start: "", end: "", isBounded: false };
        }
        if (mode === "HOJE") {
          return { mode, start: refToday, end: refToday, isBounded: true };
        }
        if (mode === "ONTEM") {
          const yest = shiftIsoDays(refToday, -1);
          return { mode, start: yest, end: yest, isBounded: true };
        }
        if (mode === "SEMANAL") {
          const start = shiftIsoDays(refToday, -6);
          return { mode, start, end: refToday, isBounded: true };
        }
        if (mode === "30_DIAS") {
          const start = shiftIsoDays(refToday, -29);
          return { mode, start, end: refToday, isBounded: true };
        }
        if (mode === "MENSAL") {
          const start = `${ty}-${String(tm).padStart(2, "0")}-01`;
          return { mode, start, end: refToday, isBounded: true };
        }
        if (mode === "TRIMESTRAL") {
          const start = shiftIsoDays(refToday, -89);
          return { mode, start, end: refToday, isBounded: true };
        }
        if (mode === "SEMESTRAL") {
          const start = shiftIsoDays(refToday, -179);
          return { mode, start, end: refToday, isBounded: true };
        }
        if (mode === "ANO") {
          const start = shiftIsoDays(refToday, -364);
          return { mode, start, end: refToday, isBounded: true };
        }
        if (mode === "ANUAL") {
          const start = `${ty}-01-01`;
          return { mode, start, end: refToday, isBounded: true };
        }
        if (mode === "PERSONALIZADO") {
          const s = state.customStart || refToday;
          const e = state.customEnd || s;
          return s <= e
            ? { mode, start: s, end: e, isBounded: true }
            : { mode, start: e, end: s, isBounded: true };
        }
        if (String(mode).startsWith("YEAR:")) {
          const y = mode.slice(5);
          return { mode, start: `${y}-01-01`, end: `${y}-12-31`, isBounded: true };
        }
        if (/^\d{4}-\d{2}$/.test(String(mode))) {
          const [py, pm] = String(mode).split("-").map(Number);
          const lastDay = new Date(py, pm, 0).getDate();
          return {
            mode,
            start: `${py}-${String(pm).padStart(2, "0")}-01`,
            end: `${py}-${String(pm).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`,
            isBounded: true
          };
        }
        return { mode: "ALL", start: "", end: "", isBounded: false };
      }

      function monthLabel(m) {
        if (!m || m === "ALL" || m === "CONSOLIDADO") return "Geral";
        if (m === "HOJE") return `Hoje (${fmtDate(today())})`;
        if (m === "ONTEM") return `Ontem (${fmtDate(shiftIsoDays(today(), -1))})`;
        if (m === "SEMANAL") return `Semanal (${fmtDate(shiftIsoDays(today(), -6))} a ${fmtDate(today())})`;
        if (m === "30_DIAS") return `30 dias (${fmtDate(shiftIsoDays(today(), -29))} a ${fmtDate(today())})`;
        if (m === "MENSAL") {
          const [y, mm] = today().split("-");
          return `Mensal · 01/${mm}/${y} a ${fmtDate(today())}`;
        }
        if (m === "TRIMESTRAL") return `Trimestral (${fmtDate(shiftIsoDays(today(), -89))} a ${fmtDate(today())})`;
        if (m === "SEMESTRAL") return `Semestral (${fmtDate(shiftIsoDays(today(), -179))} a ${fmtDate(today())})`;
        if (m === "ANO") return `Ano (${fmtDate(shiftIsoDays(today(), -364))} a ${fmtDate(today())})`;
        if (m === "ANUAL") {
          const [y] = today().split("-");
          return `Anual · 01/01/${y} a ${fmtDate(today())}`;
        }
        if (m === "PERSONALIZADO") {
          const rng = getPeriodRange("PERSONALIZADO");
          return `Personalizado (${fmtDate(rng.start)} a ${fmtDate(rng.end)})`;
        }
        if (String(m).startsWith("YEAR:")) return `Ano ${m.slice(5)} (Jan–Dez)`;
        const [y, mm] = String(m).split("-");
        return `${MONTHS[mm] || mm} de ${y}`;
      }

      function shortMonthYearLabel(m) {
        if (!m || m === "ALL") return "Atual";
        if (String(m).startsWith("YEAR:")) return String(m).slice(5);
        const [y, mm] = String(m).split("-");
        const abbr = SHORT_MONTHS[mm] || mm || "";
        const yy = String(y || "").slice(-2);
        return `${abbr}${yy}`;
      }

      function esc(s) {
        return String(s ?? "").replace(/[&<>"']/g, (c) => ({
          "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        }[c]));
      }

      function normText(s) {
        return String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
      }

      function parseVal(v) {
        if (typeof v === "number") return Number.isFinite(v) ? rnd(v) : NaN;
        const s = String(v || "").trim().replace(/R\$/gi, "").replace(/\s+/g, "");
        if (!s) return NaN;
        const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
        return Number.isFinite(n) ? rnd(n) : NaN;
      }

      function parseAnyDate(raw) {
        const s = String(raw || "").trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
        const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        if (br) return `${br[3]}-${br[2]}-${br[1]}`;
        return "";
      }

      function toast(msg) {
        $("toast").textContent = msg;
        $("toast").style.display = "block";
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { $("toast").style.display = "none"; }, 2800);
      }

      function applyPrivacyMask() {
        document.querySelectorAll(".money").forEach((el) => {
          const rawText = el.dataset.realVal !== undefined ? el.dataset.realVal : el.textContent;
          const numeric = parseVal(rawText);
          const isNeg = (!Number.isNaN(numeric) && numeric < 0) || /^\s*-/.test(String(rawText || ""));
          el.classList.toggle("neg-val", isNeg);

          if (state.masked) {
            if (!el.dataset.realVal) el.dataset.realVal = el.textContent;
            el.textContent = "••••••••";
          } else if (el.dataset.realVal !== undefined) {
            el.textContent = el.dataset.realVal;
            delete el.dataset.realVal;
          }
        });
        $("privacy").textContent = state.masked ? "◌" : "◉";
      }

      function save() {
        try {
          localStorage.setItem(KEY_ROWS, JSON.stringify(state.rows));
          if (Array.isArray(state.realExampleRows) && state.realExampleRows.length) {
            localStorage.setItem("balanco_pessoal_real_example_v1", JSON.stringify(state.realExampleRows));
          }
          localStorage.setItem(KEY_META, JSON.stringify({ customDestinos: state.customDestinos }));
          localStorage.setItem(KEY_PREF, JSON.stringify({ light: state.light }));
          localStorage.setItem(KEY_HIST, JSON.stringify(state.history));
          localStorage.setItem(KEY_REGISTRY, JSON.stringify(state.registry));
          localStorage.setItem(KEY_COL_WIDTHS, JSON.stringify(state.colWidths || {}));
        } catch {}
        // Lançamentos destinados à Clear também alimentam o extrato da Performance.
        // Durante a inicialização o módulo ainda pode não existir.
        if (window.PerfModule && typeof window.PerfModule.syncFinanceRows === "function") {
          window.PerfModule.syncFinanceRows(state.rows);
        }
      }

      function saveHistoryOnly() {
        try {
          localStorage.setItem(KEY_HIST, JSON.stringify(state.history));
        } catch {}
      }

      function recordHistory(tipo, resumo, snapshotRows, extra = {}) {
        state.history.unshift({
          id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          tipo,
          resumo,
          snapshotRows,
          reverted: false,
          ...extra
        });
        if (state.history.length > 50) state.history.length = 50;
      }

      function sortRows() {
        const dir = state.asc ? 1 : -1;
        const f = state.sortField || "data";
        state.rows.sort((a, b) => {
          let va = a[f] ?? "";
          let vb = b[f] ?? "";
          if (f === "entrada" || f === "saida") {
            va = Math.abs(Number(va) || 0);
            vb = Math.abs(Number(vb) || 0);
            return (va - vb) * dir;
          }
          const cmp = String(va).localeCompare(String(vb), "pt-BR", { numeric: true });
          return cmp !== 0 ? cmp * dir : (a.seq - b.seq) * dir;
        });
      }

      function syncSortHeaders() {
        const lbl = $("orderLbl");
        if (lbl) lbl.textContent = state.asc ? "Crescente (↑)" : "Decrescente (↓)";
        document.querySelectorAll("#lancThead th[data-sort]").forEach((th) => {
          const isCur = th.dataset.sort === state.sortField;
          th.classList.toggle("sort-active", isCur);
          const ind = th.querySelector(".sort-ind");
          if (ind) ind.textContent = isCur ? (state.asc ? " ↑" : " ↓") : "";
        });
      }

      function setRouteAndSection(route, cfSection, customTitle, perfSection) {
        state.route = route || "controle-financeiro";
        if (cfSection) state.cfSection = cfSection;
        if (perfSection) state.perfSection = perfSection;

        document.querySelectorAll(".view-panel").forEach((panel) => {
          panel.classList.toggle("active", panel.id === `view-${state.route}`);
        });

        document.querySelectorAll(".cf-section").forEach((sec) => {
          sec.classList.toggle("active", sec.id === `cf-sec-${state.cfSection}`);
        });

        const kpiCards = $("dashKpiCards");
        if (kpiCards) {
          kpiCards.style.display =
            state.route === "controle-financeiro" &&
            ["lancamentos", "fluxo", "apagar", "areceber", "destinos", "relatorios"].includes(state.cfSection)
              ? "none"
              : "";
        }

        document.querySelectorAll(".perf-subtab").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.perfTab === state.perfSection);
        });

        document.querySelectorAll(".perf-section").forEach((sec) => {
          sec.classList.toggle("active", sec.id === `perf-sec-${state.perfSection}`);
        });

        document.querySelectorAll(".nav-item").forEach((item) => {
          const isMatch = item.dataset.route === state.route &&
            (!item.dataset.cfSection || item.dataset.cfSection === state.cfSection) &&
            (!item.dataset.perfSection || item.dataset.perfSection === state.perfSection);
          item.classList.toggle("active", isMatch);
        });

        let activeOverline = "02 · CONTROLE FINANCEIRO";
        let activeTitle = "Balanço Patrimonial";
        let activeSub = "Visão consolidada do fluxo de caixa, ativos, passivos e riqueza líquida.";

        if (state.route === "controle-financeiro") {
          const meta = CF_META[state.cfSection] || CF_META.balanco;
          activeOverline = meta.overline;
          activeTitle = customTitle || meta.title;
          activeSub = meta.sub;
        } else if (state.route === "overview") {
          activeOverline = "01 · PÁGINA INICIAL";
          activeTitle = customTitle || "Visão Geral";
          activeSub = "Resumo executivo integrado ao Controle Financeiro.";
        } else if (state.route === "performance") {
          const perfTitles = {
            resumo: ["Resumo", "Saldo líquido, lucro bruto, fator de lucro, payoff, ERA e métricas operacionais."],
            operacoes: ["Operações", "Agrupamento de notas com vários ativos e lançamento rápido em linha."],
            extrato: ["Extrato", "Movimentações, TEDs, liquidações e saldo acumulado sincronizados."],
            graficos: ["Gráficos", "Gráfico de Patrimônio e Gráfico de Eficiência."],
            lancamentos: ["Importação / Lote", "Importação em lote, CSV e DESCRIÇÃO TOTAL."]
          };
          const info = perfTitles[state.perfSection] || perfTitles.resumo;
          activeOverline = "03 · PERFORMANCE";
          activeTitle = customTitle || info[0];
          activeSub = info[1];
        } else if (state.route === "patrimonio") {
          activeOverline = "04 · PATRIMÔNIO";
          activeTitle = customTitle || "Capital e patrimônio";
          activeSub = "Consolidado patrimonial e riqueza líquida.";
        } else if (state.route === "dados") {
          activeOverline = "05 · DADOS";
          activeTitle = customTitle || "Extrator de Nota de Corretagem";
          activeSub = "Extração local de notas Clear, diagnóstico e preparação das operações.";
        }

        $("topPageTitle") && ($("topPageTitle").textContent = activeTitle);
        $("topPageSub") && ($("topPageSub").textContent = activeSub);
        if ($("topContextTitle")) $("topContextTitle").textContent = activeTitle;
        if ($("topContextSub")) $("topContextSub").innerHTML = activeSub;

        closeMobileDrawer();
        render();
        if (state.route === "performance" && window.PerfModule) {
          window.PerfModule.render();
        }
      }

      function getAllDestinos() {
        const base = ["Geral", "Operacional", "Caixa", "Investimentos", "Clear"];
        return [...new Set([...base, ...(state.customDestinos || []), ...state.rows.map((r) => r.grupo).filter(Boolean)])];
      }

      function normalizeDestinoName(raw) {
        const clean = String(raw || "").trim();
        if (!clean) return "Geral";
        const lower = normText(clean);
        if (lower === "geral") return "Geral";
        if (lower === "operacional" || lower.startsWith("operacion")) return "Operacional";
        if (lower === "investimento" || lower === "investimentos" || lower.startsWith("investim")) return "Investimentos";
        if (lower === "caixa" || lower.startsWith("caixa")) return "Caixa";
        if (lower === "clear" || lower.startsWith("clear")) return "Clear";
        const known = getAllDestinos().find((d) => normText(d) === lower);
        return known || clean;
      }

      function load() {
        try {
          const rawStr = localStorage.getItem(KEY_ROWS);
          if (rawStr !== null) {
            const parsed = JSON.parse(rawStr || "[]");
            state.rows = Array.isArray(parsed) ? parsed : [];
          }
        } catch {
          state.rows = [];
        }

        // Garante que os lançamentos fixos desde 2025 estejam sempre incluídos sem duplicar
        const fixedItems = parseBatchLines(FIXED_LAUNCHES_RAW);
        if (fixedItems.length) {
          const existingKeys = new Set(state.rows.map(rowDupKey));
          let addedFixed = 0;
          fixedItems.forEach((item, idx) => {
            const mag = Math.abs(Number(item.valor) || 0);
            const probe = {
              data: item.data,
              descricao: item.descricao,
              categoria: item.categoria,
              grupo: item.grupo || "Geral",
              entrada: item.categoria === "Entrada" ? mag : 0,
              saida: item.categoria === "Saída" ? -mag : 0,
              observacao: item.observacao || ""
            };
            const k = rowDupKey(probe);
            if (!existingKeys.has(k)) {
              existingKeys.add(k);
              if (!getAllDestinos().some((d) => d.toLowerCase() === String(item.grupo || "Geral").toLowerCase())) {
                state.customDestinos.push(item.grupo || "Geral");
              }
              state.rows.push({
                id: `fix2025-${idx + 1}-${item.data}`,
                seq: idx + 1,
                data: item.data,
                descricao: item.descricao,
                categoria: item.categoria,
                grupo: normalizeDestinoName(item.grupo || "Geral"),
                entrada: item.categoria === "Entrada" ? mag : 0,
                saida: item.categoria === "Saída" ? -mag : 0,
                status: item.status,
                observacao: item.observacao || ""
              });
              addedFixed += 1;
            }
          });
          if (addedFixed > 0) {
            try {
              localStorage.setItem(KEY_ROWS, JSON.stringify(state.rows));
            } catch {}
          }
        }

        try {
          const savedCols = JSON.parse(localStorage.getItem(KEY_COL_WIDTHS) || "{}");
          if (savedCols && typeof savedCols === "object") {
            state.colWidths = savedCols;
          }
        } catch {
          state.colWidths = {};
        }

        let maxSeq = 0;
        state.rows.forEach((r, idx) => {
          r.seq = Number(r.seq) || idx + 1;
          r.grupo = normalizeDestinoName(r.grupo || "Geral");
          if (r.seq > maxSeq) maxSeq = r.seq;
        });
        state.realExampleRows.forEach((r, idx) => {
          r.seq = Number(r.seq) || idx + 1;
          r.grupo = normalizeDestinoName(r.grupo || "Geral");
          if (r.seq > maxSeq) maxSeq = r.seq;
        });
        state.seq = maxSeq + 1;

        try {
          localStorage.setItem(KEY_REGISTRY, JSON.stringify(state.registry));
        } catch {}

        applyTheme();
        sortRows();
      }

      function applyTheme() {
        document.body.classList.toggle("light-theme", state.light);
        $("btnTheme").textContent = state.light ? "☾" : "☀";
      }

      function calcSubset(list) {
        let rec = 0, aRec = 0, pag = 0, aPag = 0;
        for (const r of list) {
          const e = Number(r.entrada) || 0;
          const s = Math.abs(Number(r.saida) || 0);
          if (r.status === "Recebido") rec = rnd(rec + e);
          else if (r.status === "a Receber") aRec = rnd(aRec + e);
          else if (r.status === "Pago") pag = rnd(pag + s);
          else if (r.status === "a Pagar") aPag = rnd(aPag + s);
        }
        return { rec, aRec, pag, aPag, caixa: rnd(rec - pag) };
      }

      function calcBalance() {
        let priorRows = [];
        let activeRows = state.rows;
        const rng = getPeriodRange(state.month);

        if (rng.isBounded && rng.start) {
          priorRows = state.rows.filter((r) => r.data && r.data < rng.start);
          activeRows = state.rows.filter((r) => r.data && r.data >= rng.start && (!rng.end || r.data <= rng.end));
        }

        const prior = calcSubset(priorRows);
        const cur = calcSubset(activeRows);
        const anterior = prior.caixa;
        const ativo = rnd(anterior + cur.caixa + cur.aRec);
        const riqueza = rnd(ativo - Math.abs(cur.aPag));
        const passivo = rnd(Math.abs(cur.aPag) + riqueza);

        return {
          anterior, rec: cur.rec, aRec: cur.aRec, pag: cur.pag, aPag: cur.aPag,
          caixaRecorte: cur.caixa, ativo, riqueza, passivo, activeRows
        };
      }

      function syncPurgePeriods() {
        const yearSel = $("purgeYear");
        const targetSel = $("purgeTarget");
        if (!yearSel || !targetSel) return;

        const baseYears = [];
        for (let y = 2035; y >= 2020; y--) baseYears.push(String(y));
        const rowYears = state.rows.map((r) => yr(r.data)).filter((y) => /^\d{4}$/.test(y));
        const allYears = [...new Set([...baseYears, ...rowYears])].sort((a, b) => b.localeCompare(a));

        const prevYear = yearSel.value;
        yearSel.innerHTML = allYears.map((y) => `<option value="${esc(y)}">${esc(y)}</option>`).join("");
        const activeYear = allYears.includes(prevYear) ? prevYear : (allYears.includes("2026") ? "2026" : allYears[0]);
        yearSel.value = activeYear;

        const prevTarget = targetSel.value;
        let opts = `<option value="YEAR:${esc(activeYear)}">Ano inteiro</option>`;
        for (let i = 1; i <= 12; i++) {
          const mm = String(i).padStart(2, "0");
          opts += `<option value="${esc(activeYear)}-${mm}">${MONTHS[mm]}</option>`;
        }
        opts += `<option value="CUSTOM">Personalizado</option>`;
        targetSel.innerHTML = opts;
        targetSel.value = [...targetSel.options].some((o) => o.value === prevTarget) ? prevTarget : `YEAR:${activeYear}`;

        const customBox = $("purgeCustomRange");
        if (customBox) {
          const isCustom = targetSel.value === "CUSTOM";
          customBox.style.display = isCustom ? "flex" : "none";
          if (isCustom) {
            if ($("purgeStartDate") && !$("purgeStartDate").value) {
              $("purgeStartDate").value = `${activeYear}-01-01`;
            }
            if ($("purgeEndDate") && !$("purgeEndDate").value) {
              $("purgeEndDate").value = today();
            }
          }
        }
      }

      function syncPeriods() {
        const months = [...new Set(state.rows.map((r) => ym(r.data)).filter(Boolean))].sort();
        const years = [...new Set(state.rows.map((r) => yr(r.data)).filter(Boolean))].sort();
        const presetModes = [
          ["ALL", "Geral"],
          ["HOJE", "Hoje"],
          ["ONTEM", "Ontem"],
          ["SEMANAL", "Semanal"],
          ["30_DIAS", "30 dias"],
          ["MENSAL", "Mensal"],
          ["TRIMESTRAL", "Trimestral"],
          ["SEMESTRAL", "Semestral"],
          ["ANO", "Ano"],
          ["ANUAL", "Anual"],
          ["PERSONALIZADO", "Personalizado"]
        ];
        const validValues = [
          ...presetModes.map(([v]) => v),
          ...years.map((y) => `YEAR:${y}`),
          ...months
        ];
        if (!validValues.includes(state.month)) state.month = "ALL";

        let html = presetModes.map(([val, lbl]) => `<option value="${esc(val)}">${esc(lbl)}</option>`).join("");
        for (const y of years) html += `<option value="YEAR:${esc(y)}">Ano ${esc(y)} (Jan–Dez)</option>`;
        for (const m of months) html += `<option value="${esc(m)}">${esc(monthLabel(m))}</option>`;
        $("globalMonth").innerHTML = html;
        $("globalMonth").value = state.month;

        const customWrap = $("customPeriodRange");
        if (customWrap) {
          const isCustom = state.month === "PERSONALIZADO";
          customWrap.style.display = isCustom ? "inline-flex" : "none";
          if (isCustom) {
            if (!state.customStart) state.customStart = today();
            if (!state.customEnd) state.customEnd = today();
            if ($("customStartDate") && $("customStartDate").value !== state.customStart) {
              $("customStartDate").value = state.customStart;
            }
            if ($("customEndDate") && $("customEndDate").value !== state.customEnd) {
              $("customEndDate").value = state.customEnd;
            }
          }
        }

        const badgeMap = {
          ALL: "Geral",
          HOJE: "Hoje",
          ONTEM: "Ontem",
          SEMANAL: "Semanal",
          "30_DIAS": "30 dias",
          MENSAL: "Mensal",
          TRIMESTRAL: "Trimestral",
          SEMESTRAL: "Semestral",
          ANO: "Ano",
          ANUAL: "Anual",
          PERSONALIZADO: "Personalizado"
        };
        $("periodBadge").textContent = badgeMap[state.month]
          || (String(state.month).startsWith("YEAR:") ? state.month.slice(5) : state.month);
        syncPurgePeriods();
      }

      function closeMobileDrawer() {
        $("sidebar").classList.remove("drawer-open");
        $("drawerBackdrop").classList.remove("open");
      }

      function syncDestinoSelects() {
        const list = getAllDestinos();
        const cur = $("fGrupo").value || "Geral";
        $("fGrupo").innerHTML = list.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join("");
        $("fGrupo").value = list.includes(cur) ? cur : "Geral";
      }

      function renderDestinos() {
        syncDestinoSelects();
        const b = calcBalance();
        const saidas = b.activeRows.filter((r) => r.categoria === "Saída");
        const totalSaidas = saidas.reduce((acc, r) => rnd(acc + Math.abs(Number(r.saida) || 0)), 0);

        const byGrupo = new Map();
        for (const d of getAllDestinos()) byGrupo.set(normalizeDestinoName(d), 0);
        for (const r of saidas) {
          const g = normalizeDestinoName(r.grupo || "Geral");
          byGrupo.set(g, rnd((byGrupo.get(g) || 0) + Math.abs(Number(r.saida) || 0)));
        }

        $("metasBars").innerHTML = [...byGrupo.entries()].map(([label, val]) => {
          const active = state.selectedDestino.toLowerCase() === label.toLowerCase();
          const pct = totalSaidas > 0 ? Math.min(100, Math.round((val / totalSaidas) * 100)) : 0;
          return `
            <button type="button" class="box dest-card ${active ? "active" : ""}" data-destino-card="${esc(label)}">
              <div class="row"><strong>${esc(label)}</strong><span class="money">${esc(brl(val))}</span></div>
              <div class="muted" style="margin-top:4px">${pct}% das saídas no recorte</div>
              <div class="prog-wrap"><div class="prog-bar" style="width:${pct}%"></div></div>
            </button>
          `;
        }).join("");

        const list = state.selectedDestino
          ? b.activeRows.filter((r) => (r.grupo || "Geral").toLowerCase() === state.selectedDestino.toLowerCase())
          : b.activeRows;

        $("btnLimparDestinoFiltro").style.display = state.selectedDestino ? "inline-block" : "none";
        $("destinoDetalheTitulo").textContent = state.selectedDestino
          ? `Lançamentos de ${state.selectedDestino}`
          : `Lançamentos por Destino — ${monthLabel(state.month)}`;

        if (!list.length) {
          $("tbodyDestinoDetalhe").innerHTML = `<tr><td colspan="8" style="text-align:center;padding:18px;color:var(--muted)">Nenhum lançamento neste destino.</td></tr>`;
          $("tfootDestinoDetalhe").innerHTML = "";
        } else {
          let sumE = 0, sumS = 0;
          $("tbodyDestinoDetalhe").innerHTML = list.map((r) => {
            const e = Number(r.entrada) || 0;
            const s = Number(r.saida) || 0;
            sumE = rnd(sumE + e);
            sumS = rnd(sumS + s);
            return `
              <tr>
                <td style="white-space:nowrap">${esc(fmtDate(r.data))}</td>
                <td><strong>${esc(r.descricao)}</strong></td>
                <td>${esc(r.categoria)}</td>
                <td>${esc(r.grupo || "Geral")}</td>
                <td class="num money pos">${e > 0 ? esc(brl(e)) : ""}</td>
                <td class="num money neg">${s !== 0 ? esc(brl(s)) : ""}</td>
                <td><span class="badge st-${esc(r.status)}">${esc(r.status)}</span></td>
                <td>${esc(r.observacao || "")}</td>
              </tr>
            `;
          }).join("");
          $("tfootDestinoDetalhe").innerHTML = `
            <tr>
              <td colspan="4">Total (${list.length})</td>
              <td class="num money pos">${esc(brl(sumE))}</td>
              <td class="num money neg">${esc(brl(sumS))}</td>
              <td colspan="2"></td>
            </tr>
          `;
        }
      }

      function renderHistorico() {
        const list = Array.isArray(state.history) ? state.history : [];
        if (!list.length) {
          $("historicoList").innerHTML = `<div class="muted">Nenhuma alteração registrada ainda.</div>`;
          return;
        }
        $("historicoList").innerHTML = list.slice(0, 30).map((h) => `
          <div class="hist-item">
            <div>
              <div><strong>${esc(h.tipo)}</strong> — ${esc(h.resumo)}</div>
              <div class="muted">${h.reverted ? "Revertido" : "Registrado"}</div>
            </div>
            <div>
              ${h.reverted
                ? `<span class="badge st-Pago">Revertido</span>`
                : `<button type="button" class="btn-mini btn-accent" data-revert-hist="${esc(h.id)}">Reverter</button>`}
            </div>
          </div>
        `).join("");
      }

      function render() {
        sortRows();
        syncPeriods();
        const b = calcBalance();

        const setSignedMoney = (id, val, neutralWhenZero = false) => {
          const el = $(id);
          if (!el) return;
          const n = Number(val) || 0;
          el.textContent = brl(n);
          el.classList.remove("pos", "neg", "warn-txt", "neg-val");
          if (n < 0) {
            el.classList.add("neg", "neg-val");
          } else if (n > 0 && !neutralWhenZero) {
            el.classList.add("pos");
          }
        };

        $("cntLanc").textContent = String(state.rows.length);
        const pendentes = state.rows.filter((r) => r.status === "a Pagar");
        const aReceberList = state.rows.filter((r) => r.status === "a Receber");
        $("cntAPagar").textContent = String(pendentes.length);
        if ($("cntAReceber")) $("cntAReceber").textContent = String(aReceberList.length);

        const reg = state.registry || USER_DATA_REGISTRY;
        if ($("registrySummaryText")) {
          $("registrySummaryText").textContent = `Registrado: ${reg.lancamentosCount} lançamentos · ${reg.apagarReceberCount} a pagar/receber · ${reg.operacoesCount} operações (preservados em atualizações).`;
        }

        setSignedMoney("kRec", b.rec, true);
        $("kARec").textContent = `Recebido • A receber: ${brl(b.aRec)}`;
        setSignedMoney("kPag", b.pag > 0 ? -Math.abs(b.pag) : 0, true);
        $("kAPag").textContent = `Pago • A pagar: ${brl(b.aPag)}`;
        setSignedMoney("kAtivo", b.ativo, true);
        $("kSaldoAnterior").textContent = `Caixa Realizado: ${brl(b.caixaRecorte)}`;
        setSignedMoney("kRiqueza", b.riqueza, true);
        $("kDeltaRiqueza").textContent = `Ativo (${brl(b.ativo)}) − Passivo (${brl(b.aPag)})`;

        $("balTitulo").textContent = `Balanço Patrimonial — ${monthLabel(state.month)}`;
        setSignedMoney("bCaixaRecorte", b.caixaRecorte, true);
        setSignedMoney("bReceber", b.aRec, true);
        setSignedMoney("bAnterior", b.anterior, true);
        setSignedMoney("bTotalAtivo", b.ativo, true);
        setSignedMoney("bPagar", b.aPag > 0 ? -Math.abs(b.aPag) : 0, true);
        setSignedMoney("bRiqueza", b.riqueza, true);
        setSignedMoney("bTotalPassivo", b.passivo, true);
        $("balBadge").textContent = Math.abs(b.ativo - b.passivo) < 0.005 ? "Balanço Fechado" : "Revisar Balanço";

        // Tabela de Lançamentos (02 · Lançamentos)
        const qNorm = normText(state.searchTerm);
        const banner = $("dashFilterBanner");
        let filteredLanc = b.activeRows.filter((r) => {
          if (state.status !== "ALL" && r.status !== state.status) return false;
          if (state.dashFocus === "entradas" && r.categoria !== "Entrada") return false;
          if (state.dashFocus === "saidas" && r.categoria !== "Saída") return false;
          if (state.dashFocus === "ativo" && !(r.status === "Recebido" || r.status === "Pago" || r.status === "a Receber")) return false;
          if (state.dashFocus === "riqueza" && !(r.status === "Recebido" || r.status === "Pago" || r.status === "a Receber" || r.status === "a Pagar")) return false;
          if (qNorm) {
            const hay = normText(`${fmtDate(r.data)} ${r.descricao} ${r.categoria} ${r.grupo} ${r.status} ${r.observacao}`);
            if (!hay.includes(qNorm)) return false;
          }
          return true;
        });

        if (banner) {
          banner.classList.toggle("open", Boolean(state.dashFocus));
          if (state.dashFocus && $("dashFilterTitle")) {
            const labels = {
              entradas: "Exibindo apenas Entradas",
              saidas: "Exibindo apenas Saídas",
              ativo: "Exibindo composições do Ativo",
              riqueza: "Exibindo composições da Riqueza Líquida"
            };
            $("dashFilterTitle").textContent = labels[state.dashFocus] || "Filtro ativo";
            if ($("dashFilterDetail")) $("dashFilterDetail").textContent = `${filteredLanc.length} lançamento(s) no recorte atual`;
          }
        }

        // O saldo da linha acompanha exatamente a ordem atual da tabela.
        // Entradas recebidas somam; saídas pagas subtraem; pendências mantêm
        // o saldo sem movimentá-lo. A ordenação e os filtros acionam novo render.
        const realizedBalanceById = new Map();
        let financeRunningBalance = 0;
        state.rows.forEach((r) => {
          if (r.status === "Recebido" || r.status === "Pago") {
            financeRunningBalance = rnd(financeRunningBalance + (Number(r.entrada) || 0) + (Number(r.saida) || 0));
          }
          realizedBalanceById.set(String(r.id), financeRunningBalance);
        });

        if ($("tbody")) {
          if (!filteredLanc.length) {
            $("tbody").innerHTML = `<tr><td colspan="10" style="text-align:center;padding:18px;color:var(--muted)">Nenhum lançamento encontrado para os filtros selecionados.</td></tr>`;
            if ($("tfoot")) $("tfoot").innerHTML = "";
          } else {
            let sumEnt = 0, sumSai = 0;
            $("tbody").innerHTML = filteredLanc.map((r) => {
              const e = Number(r.entrada) || 0;
              const s = Number(r.saida) || 0;
              const runningBalance = realizedBalanceById.get(String(r.id));
              sumEnt = rnd(sumEnt + e);
              sumSai = rnd(sumSai + s);
              return `
                <tr>
                  <td style="white-space:nowrap">${esc(fmtDate(r.data))}</td>
                  <td>${esc(r.descricao)}</td>
                  <td>${esc(r.categoria || "")}</td>
                  <td>${esc(normalizeDestinoName(r.grupo || "Geral"))}</td>
                  <td class="num money ${e > 0 ? "pos" : ""}">${e > 0 ? esc(brl(e)) : "—"}</td>
                  <td class="num money ${s < 0 ? "neg" : ""}">${s !== 0 ? esc(brl(s)) : "—"}</td>
                  <td class="num money ${Number(runningBalance) < 0 ? "neg" : "pos"}">${Number.isFinite(Number(runningBalance)) ? esc(brl(runningBalance)) : "—"}</td>
                  <td><button type="button" class="badge st-${esc(r.status)}" data-id="${esc(r.id)}" data-act="st" title="Clique para alternar status">${esc(r.status)}</button></td>
                  <td>${esc(r.observacao || "")}</td>
                  <td style="text-align:center">
                    <div class="act-menu-wrap">
                      <button type="button" class="act-dots-btn" data-id="${esc(r.id)}" data-act="menu" aria-label="Ações">•••</button>
                      <div class="act-menu-popover" data-menu-id="${esc(r.id)}">
                        <button type="button" class="act-menu-item" data-id="${esc(r.id)}" data-act="ed">Editar</button>
                        <button type="button" class="act-menu-item" data-id="${esc(r.id)}" data-act="dup">Duplicar</button>
                        <button type="button" class="act-menu-item danger" data-id="${esc(r.id)}" data-act="dl">Excluir</button>
                      </div>
                    </div>
                  </td>
                </tr>
              `;
            }).join("");

            if ($("tfoot")) {
              const lastVisibleRow = filteredLanc[filteredLanc.length - 1];
              const closingBalance = lastVisibleRow ? realizedBalanceById.get(String(lastVisibleRow.id)) : undefined;
              $("tfoot").innerHTML = `
                <tr>
                  <td colspan="4">Total (${filteredLanc.length} lançamento(s))</td>
                  <td class="num money pos">${esc(brl(sumEnt))}</td>
                  <td class="num money neg">${esc(brl(sumSai))}</td>
                  <td class="num money ${Number(closingBalance) < 0 ? "neg" : "pos"}">${Number.isFinite(Number(closingBalance)) ? esc(brl(closingBalance)) : "—"}</td>
                  <td colspan="3"></td>
                </tr>
              `;
            }
          }
        }

        // Fluxo de Caixa (02 · Fluxo de Caixa)
        const diffPeriodo = rnd(b.rec - b.pag);
        const saldoAcumulado = rnd(b.anterior + diffPeriodo);
        setSignedMoney("fcEntradasRealizadas", b.rec, true);
        setSignedMoney("fcSaidasPagas", b.pag > 0 ? -Math.abs(b.pag) : 0, true);
        setSignedMoney("fcDiferencaPeriodo", diffPeriodo, true);
        setSignedMoney("fcSaldoAcumulado", saldoAcumulado, true);
        if ($("fcSaldoAcumuladoFormula")) {
          $("fcSaldoAcumuladoFormula").textContent = `Anterior (${brl(b.anterior)}) + Diferença (${brl(diffPeriodo)})`;
        }
        setSignedMoney("fcPrevAReceber", b.aRec, true);
        setSignedMoney("fcPrevAPagar", b.aPag > 0 ? -Math.abs(b.aPag) : 0, true);

        if ($("tbodyFluxoMensal")) {
          const mKeys = [...new Set(b.activeRows.map((r) => ym(r.data)).filter(Boolean))].sort();
          if (!mKeys.length) {
            $("tbodyFluxoMensal").innerHTML = `<tr><td colspan="4" style="text-align:center;padding:16px;color:var(--muted)">Sem movimentações realizadas no recorte.</td></tr>`;
            if ($("tfootFluxoMensal")) $("tfootFluxoMensal").innerHTML = "";
          } else {
            let totE = 0, totS = 0, totSal = 0;
            $("tbodyFluxoMensal").innerHTML = mKeys.map((mk) => {
              const sub = calcSubset(b.activeRows.filter((r) => ym(r.data) === mk));
              const sal = rnd(sub.rec - sub.pag);
              totE = rnd(totE + sub.rec);
              totS = rnd(totS + sub.pag);
              totSal = rnd(totSal + sal);
              return `
                <tr>
                  <td>${esc(monthLabel(mk))}</td>
                  <td class="num money pos">${esc(brl(sub.rec))}</td>
                  <td class="num money neg">${esc(brl(sub.pag > 0 ? -Math.abs(sub.pag) : 0))}</td>
                  <td class="num money ${sal < 0 ? "neg" : (sal > 0 ? "pos" : "")}">${esc(brl(sal))}</td>
                </tr>
              `;
            }).join("");

            if ($("tfootFluxoMensal")) {
              $("tfootFluxoMensal").innerHTML = `
                <tr>
                  <td>Total</td>
                  <td class="num money pos">${esc(brl(totE))}</td>
                  <td class="num money neg">${esc(brl(totS > 0 ? -Math.abs(totS) : 0))}</td>
                  <td class="num money ${totSal < 0 ? "neg" : (totSal > 0 ? "pos" : "")}">${esc(brl(totSal))}</td>
                </tr>
              `;
            }
          }
        }

        // Contas a Pagar e a Receber (02 · A pagar / A receber)
        const refToday = today();
        const soonLimit = shiftIsoDays(refToday, 7);
        const prazoFilter = state.apagarPrazo || "ALL";
        const pagarRows = pendentes.filter((r) => {
          const d = r.data || "";
          if (prazoFilter === "FUTURE") return d > refToday;
          if (prazoFilter === "OVERDUE") return d && d < refToday;
          if (prazoFilter === "SOON") return d && d >= refToday && d <= soonLimit;
          return true;
        });

        const sumPagar = pagarRows.reduce((acc, r) => rnd(acc + Math.abs(Number(r.saida) || Number(r.entrada) || 0)), 0);
        setSignedMoney("totalPendencias", sumPagar > 0 ? -Math.abs(sumPagar) : 0, true);

        if ($("tbodyAPagar")) {
          if (!pagarRows.length) {
            $("tbodyAPagar").innerHTML = `<tr><td colspan="7" style="text-align:center;padding:16px;color:var(--muted)">Nenhuma conta a pagar pendente neste filtro.</td></tr>`;
          } else {
            $("tbodyAPagar").innerHTML = pagarRows.map((r) => {
              const mag = Math.abs(Number(r.saida) || Number(r.entrada) || 0);
              const d = r.data || "";
              let sitBadge = `<span class="badge st-a\\ Pagar">Em aberto</span>`;
              if (d && d < refToday) sitBadge = `<span class="badge neg" style="background:rgba(220,119,119,0.16);border-color:rgba(220,119,119,0.35)">Vencida</span>`;
              else if (d > refToday) sitBadge = `<span class="badge" style="color:var(--blue)">Futura</span>`;
              return `
                <tr>
                  <td style="white-space:nowrap">${esc(fmtDate(r.data))}</td>
                  <td>${sitBadge}</td>
                  <td>${esc(r.descricao)}</td>
                  <td>${esc(normalizeDestinoName(r.grupo || "Geral"))}</td>
                  <td class="num money neg">${esc(brl(-mag))}</td>
                  <td>${esc(r.observacao || "")}</td>
                  <td style="text-align:center"><button type="button" class="btn-accent btn-mini" data-baixa="${esc(r.id)}">Confirmar Pago</button></td>
                </tr>
              `;
            }).join("");
          }
        }

        const sumReceber = aReceberList.reduce((acc, r) => rnd(acc + Math.abs(Number(r.entrada) || Number(r.saida) || 0)), 0);
        setSignedMoney("totalAReceberAber", sumReceber, true);

        if ($("tbodyAReceberAber")) {
          if (!aReceberList.length) {
            $("tbodyAReceberAber").innerHTML = `<tr><td colspan="7" style="text-align:center;padding:16px;color:var(--muted)">Nenhuma conta a receber pendente.</td></tr>`;
          } else {
            $("tbodyAReceberAber").innerHTML = aReceberList.map((r) => {
              const mag = Math.abs(Number(r.entrada) || Number(r.saida) || 0);
              const d = r.data || "";
              let sitBadge = `<span class="badge st-a\\ Receber">A receber</span>`;
              if (d && d < refToday) sitBadge = `<span class="badge warn-txt">Atrasada</span>`;
              else if (d > refToday) sitBadge = `<span class="badge pos">Prevista</span>`;
              return `
                <tr>
                  <td style="white-space:nowrap">${esc(fmtDate(r.data))}</td>
                  <td>${sitBadge}</td>
                  <td>${esc(r.descricao)}</td>
                  <td>${esc(normalizeDestinoName(r.grupo || "Geral"))}</td>
                  <td class="num money pos">${esc(brl(mag))}</td>
                  <td>${esc(r.observacao || "")}</td>
                  <td style="text-align:center"><button type="button" class="btn-accent btn-mini" data-receber="${esc(r.id)}">Confirmar Recebido</button></td>
                </tr>
              `;
            }).join("");
          }
        }

        renderDestinos();
        renderHistorico();
        syncSortHeaders();

        if ($("ovCaixa")) setSignedMoney("ovCaixa", b.caixaRecorte, true);
        if ($("ovRiqueza")) setSignedMoney("ovRiqueza", b.riqueza, true);
        const perfSaldo = window.PerfModule && typeof window.PerfModule.getAccountBalance === "function"
          ? window.PerfModule.getAccountBalance()
          : 0;
        const perfMetrics = window.PerfModule && typeof window.PerfModule.getMetrics === "function"
          ? window.PerfModule.getMetrics()
          : null;
        const resultadoOperacoes = perfMetrics ? rnd(perfMetrics.netTotal) : 0;
        const investSaidas_CF = rnd(
          b.activeRows
            .filter((r) => normalizeDestinoName(r.grupo || "Geral") === "Investimentos" && r.categoria === "Saída")
            .reduce((acc, r) => rnd(acc + Math.abs(Number(r.saida) || 0)), 0)
        );
        const capitalInvestido = rnd(investSaidas_CF + Math.max(0, perfSaldo));
        const balancoRecDesp = rnd(b.rec - b.pag);

        const patrimonioConsolidado = rnd(b.riqueza + perfSaldo);
        const saldoDisponivel = rnd(b.caixaRecorte + perfSaldo);
        if ($("ovPatrimonioConsolidado")) setSignedMoney("ovPatrimonioConsolidado", patrimonioConsolidado, true);
        if ($("ovPatrimonioDetalhe")) {
          $("ovPatrimonioDetalhe").textContent = `Riqueza (${brl(b.riqueza)}) + Conta Perf. (${brl(perfSaldo)})`;
        }
        if ($("ovSaldoDisponivel")) setSignedMoney("ovSaldoDisponivel", saldoDisponivel, true);
        if ($("ovSaldoDisponivelDetalhe")) {
          $("ovSaldoDisponivelDetalhe").textContent = `Caixa (${brl(b.caixaRecorte)}) + Conta Perf. (${brl(perfSaldo)})`;
        }
        if ($("ovReceitasDespesas")) setSignedMoney("ovReceitasDespesas", balancoRecDesp, true);
        if ($("ovReceitasDespesasDetalhe")) {
          $("ovReceitasDespesasDetalhe").textContent = `Receitas: ${brl(b.rec)} · Despesas: ${brl(b.pag)}`;
        }
        if ($("ovResultadoOperacoes")) setSignedMoney("ovResultadoOperacoes", resultadoOperacoes, true);
        if ($("ovResultadoOperacoesDetalhe")) {
          $("ovResultadoOperacoesDetalhe").textContent = `${perfMetrics ? perfMetrics.totalOps : 0} operação(ões) · Custos: ${brl(perfMetrics ? -perfMetrics.costsTotal : 0)}`;
        }
        if ($("ovCapitalInvestido")) setSignedMoney("ovCapitalInvestido", capitalInvestido, true);
        if ($("ovCapitalInvestidoDetalhe")) {
          $("ovCapitalInvestidoDetalhe").textContent = `Investimentos CF: ${brl(investSaidas_CF)} + max(0, Conta Perf.: ${brl(perfSaldo)})`;
        }
        if ($("ovAPagar")) setSignedMoney("ovAPagar", b.aPag > 0 ? -Math.abs(b.aPag) : 0, true);
        if ($("ovAReceber")) setSignedMoney("ovAReceber", b.aRec, true);
        if ($("patSummaryText")) {
          $("patSummaryText").textContent = `Patrimônio acumulado: ${brl(patrimonioConsolidado)} (Riqueza ${brl(b.riqueza)} + Conta Perf. ${brl(perfSaldo)}) · Capital investido: ${brl(capitalInvestido)} (Investimentos CF ${brl(investSaidas_CF)} + max(0, Conta Perf. ${brl(perfSaldo)})).`;
        }

        // 04 · PATRIMÔNIO (Conexão, Capital Investido, Patrimônio Acumulado, Evolução Mensal/Anual, Distribuição, Reserva e Anos)
        const reservaFinanceira = rnd(Math.max(0, b.caixaRecorte) + Math.max(0, perfSaldo));
        const gastosBase = b.activeRows.filter((r) => r.categoria === "Saída");
        const mesesGastos = new Set(gastosBase.map((r) => ym(r.data)).filter(Boolean)).size || 1;
        const gastoMedioMensal = rnd(b.pag / mesesGastos);
        const mesesReserva = gastoMedioMensal > 0 ? (reservaFinanceira / gastoMedioMensal) : 0;
        const taxaConstrucao = b.rec > 0 ? Math.round((balancoRecDesp / b.rec) * 100) : 0;

        if ($("patAcumuladoVal")) setSignedMoney("patAcumuladoVal", patrimonioConsolidado, true);
        if ($("patAcumuladoDetalhe")) {
          $("patAcumuladoDetalhe").textContent = `Riqueza (${brl(b.riqueza)}) + Conta Perf. (${brl(perfSaldo)})`;
        }
        if ($("patCapitalInvestidoVal")) setSignedMoney("patCapitalInvestidoVal", capitalInvestido, true);
        if ($("patCapitalInvestidoDetalhe")) {
          $("patCapitalInvestidoDetalhe").textContent = `Investimentos CF (${brl(investSaidas_CF)}) + max(0, Conta Perf. (${brl(perfSaldo)}))`;
        }
        if ($("patReservaVal")) setSignedMoney("patReservaVal", reservaFinanceira, true);
        if ($("patReservaDetalhe")) {
          $("patReservaDetalhe").textContent = gastoMedioMensal > 0
            ? `${mesesReserva.toFixed(1).replace(".", ",")} mês(es) de cobertura (média ${brl(gastoMedioMensal)}/mês)`
            : "Disponibilidade imediata em caixa e conta";
        }
        if ($("patReservaBoxVal")) setSignedMoney("patReservaBoxVal", reservaFinanceira, true);
        if ($("patGastoMedioMensalVal")) {
          setSignedMoney("patGastoMedioMensalVal", gastoMedioMensal > 0 ? -Math.abs(gastoMedioMensal) : 0, true);
        }
        if ($("patCoberturaMesesVal")) {
          $("patCoberturaMesesVal").textContent = `${mesesReserva.toFixed(1).replace(".", ",")} mês(es)`;
        }
        if ($("patConstrucaoVal")) setSignedMoney("patConstrucaoVal", balancoRecDesp, true);
        if ($("patConstrucaoDetalhe")) {
          $("patConstrucaoDetalhe").textContent = `Entradas (${brl(b.rec)}) − Saídas (${brl(b.pag)})`;
        }
        if ($("patGanhoVal")) setSignedMoney("patGanhoVal", b.rec, true);
        if ($("patGastoVal")) setSignedMoney("patGastoVal", b.pag > 0 ? -Math.abs(b.pag) : 0, true);
        if ($("patConstruidoLinhaVal")) setSignedMoney("patConstruidoLinhaVal", balancoRecDesp, true);
        if ($("patConversaoLiquidaVal")) setSignedMoney("patConversaoLiquidaVal", balancoRecDesp, true);
        if ($("patConexaoInvestidoVal")) setSignedMoney("patConexaoInvestidoVal", capitalInvestido, true);
        if ($("patConexaoAcumuladoVal")) setSignedMoney("patConexaoAcumuladoVal", patrimonioConsolidado, true);
        if ($("patConstrucaoFormula")) {
          $("patConstrucaoFormula").textContent = `Ganho (${brl(b.rec)}) − Gasto (${brl(b.pag)})`;
        }
        if ($("patTaxaConstrucaoBadge")) {
          $("patTaxaConstrucaoBadge").textContent = `${taxaConstrucao >= 0 ? "+" : ""}${taxaConstrucao}% de margem`;
        }

        const patDistItems = [
          { label: "Capital Investido (Investimentos CF + max(0, Conta Perf.))", val: capitalInvestido, color: "var(--cyan)" },
          { label: "Reserva / Caixa Realizado", val: reservaFinanceira, color: "var(--positive)" },
          { label: "Contas a Receber", val: b.aRec, color: "var(--blue)" },
          { label: "Contas a Pagar", val: b.aPag > 0 ? -Math.abs(b.aPag) : 0, color: "var(--orange)" }
        ];
        const patAbsTotal = patDistItems.reduce((acc, it) => acc + Math.abs(Number(it.val) || 0), 0);
        if ($("patDistTotalVal")) setSignedMoney("patDistTotalVal", patrimonioConsolidado, true);
        if ($("patDistribuicaoList")) {
          $("patDistribuicaoList").innerHTML = patDistItems.map((it) => {
            const n = Number(it.val) || 0;
            const pct = patAbsTotal > 0 ? Math.round((Math.abs(n) / patAbsTotal) * 100) : 0;
            const cls = n < 0 ? "neg" : (n > 0 ? "pos" : "");
            return `
              <div class="ov-alloc-row">
                <div style="flex:1;min-width:0">
                  <div class="row" style="gap:8px">
                    <strong>${esc(it.label)}</strong>
                    <span class="muted">${pct}%</span>
                  </div>
                  <div class="prog-wrap" style="margin-top:5px">
                    <div class="prog-bar" style="width:${Math.min(100, pct)}%;background:${it.color}"></div>
                  </div>
                </div>
                <strong class="money ${cls}">${esc(brl(n))}</strong>
              </div>
            `;
          }).join("");
        }

        const yearKeys = [...new Set(state.rows.map((r) => yr(r.data)).filter((y) => /^\d{4}$/.test(y)))].sort();
        const perfSnap = window.PerfModule && typeof window.PerfModule.getSnapshot === "function"
          ? window.PerfModule.getSnapshot()
          : { trades: [], ledger: [] };

        let cumRiquezaAno = 0;
        let cumPerfAno = 0;
        let cumInvCfAno = 0;
        const annualRows = yearKeys.map((yStr) => {
          const yRows = state.rows.filter((r) => yr(r.data) === yStr);
          const sub = calcSubset(yRows);
          const consAno = rnd(sub.rec - sub.pag);
          const invCfAno = rnd(
            yRows
              .filter((r) => normalizeDestinoName(r.grupo || "Geral") === "Investimentos" && r.categoria === "Saída")
              .reduce((acc, r) => rnd(acc + Math.abs(Number(r.saida) || 0)), 0)
          );
          const perfAno = rnd(
            (perfSnap.ledger || [])
              .filter((l) => yr(l.dateKey) === yStr)
              .reduce((acc, l) => rnd(acc + (Number(l.amount) || 0)), 0)
          );
          cumRiquezaAno = rnd(cumRiquezaAno + sub.caixa + sub.aRec - sub.aPag);
          cumPerfAno = rnd(cumPerfAno + perfAno);
          cumInvCfAno = rnd(cumInvCfAno + invCfAno);
          const patAcumAno = rnd(cumRiquezaAno + cumPerfAno);
          const capInvAno = rnd(cumInvCfAno + Math.max(0, cumPerfAno));
          return {
            year: yStr,
            entradas: sub.rec,
            saidas: sub.pag,
            construcao: consAno,
            capitalInvestido: capInvAno,
            patrimonioAcumulado: patAcumAno
          };
        });

        if ($("patAnosCountBadge")) {
          $("patAnosCountBadge").textContent = `${annualRows.length} ano(s)`;
        }

        if ($("tbodyPatrimonioAnual")) {
          $("tbodyPatrimonioAnual").innerHTML = annualRows.length
            ? annualRows.map((ar) => `
                <tr>
                  <td><strong>${esc(ar.year)}</strong></td>
                  <td class="num money pos">${esc(brl(ar.entradas))}</td>
                  <td class="num money neg">${esc(brl(ar.saidas > 0 ? -Math.abs(ar.saidas) : 0))}</td>
                  <td class="num money ${ar.construcao < 0 ? "neg" : (ar.construcao > 0 ? "pos" : "")}">${esc(brl(ar.construcao))}</td>
                  <td class="num money pos">${esc(brl(ar.capitalInvestido))}</td>
                  <td class="num money ${ar.patrimonioAcumulado < 0 ? "neg" : "pos"}">${esc(brl(ar.patrimonioAcumulado))}</td>
                </tr>
              `).join("")
            : `<tr><td colspan="6" style="text-align:center;padding:16px;color:var(--muted)">Cadastre lançamentos para visualizar a evolução anual.</td></tr>`;
        }

        if (typeof Chart !== "undefined") {
          const isLight = document.body.classList.contains("light-theme");
          const gridColor = isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.08)";
          const tickColor = isLight ? "#475569" : "#929ba2";
          const greenColor = isLight ? "#059669" : "#16d66b";
          const redColor = isLight ? "#dc2626" : "#dc7777";
          const blueColor = isLight ? "#2563eb" : "#5b9bd5";

          if ($("ovEvolutionCanvas") && $("ovEvolutionCanvas").offsetParent !== null) {
            if (ovEvolutionChart) ovEvolutionChart.destroy();

            const rng = getPeriodRange(state.month);
            const priorRows = rng.isBounded && rng.start
              ? state.rows.filter((r) => r.data && r.data < rng.start)
              : [];
            const priorSub = calcSubset(priorRows);
            let cumPat = rnd(priorSub.caixa + priorSub.aRec - priorSub.aPag);

            const sortedPeriodRows = [...b.activeRows]
              .filter((r) => Boolean(r.data))
              .sort((a, bRow) => String(a.data).localeCompare(String(bRow.data)) || ((a.seq || 0) - (bRow.seq || 0)));

            const useDailyBuckets = ["HOJE", "ONTEM", "SEMANAL", "30_DIAS", "MENSAL", "PERSONALIZADO"].includes(state.month);
            const bucketMap = new Map();

            for (const r of sortedPeriodRows) {
              const key = useDailyBuckets ? r.data : ym(r.data);
              if (!key) continue;
              const e = Number(r.entrada) || 0;
              const s = Math.abs(Number(r.saida) || 0);
              let delta = 0;
              if (r.status === "Recebido") delta = e;
              else if (r.status === "Pago") delta = -s;
              else if (r.status === "a Receber") delta = e;
              else if (r.status === "a Pagar") delta = -s;

              cumPat = rnd(cumPat + delta);
              const label = useDailyBuckets ? fmtDate(r.data) : shortMonthYearLabel(key);
              bucketMap.set(key, { label, val: cumPat });
            }

            const evoLabels = bucketMap.size
              ? [...bucketMap.values()].map((pt) => pt.label)
              : [monthLabel(state.month)];
            const evoValues = bucketMap.size
              ? [...bucketMap.values()].map((pt) => pt.val)
              : [patrimonioConsolidado];

            if ($("ovEvolucaoBadge")) {
              $("ovEvolucaoBadge").textContent = monthLabel(state.month);
            }

            const posLine = isLight ? "#059669" : "#16d66b";
            const negLine = isLight ? "#dc2626" : "#dc7777";
            const posFill = isLight ? "rgba(5, 150, 105, 0.16)" : "rgba(22, 214, 107, 0.16)";
            const negFill = isLight ? "rgba(220, 38, 38, 0.16)" : "rgba(220, 119, 119, 0.16)";

            const pointColors = evoValues.map((v) => (Number(v) > 0 ? posLine : negLine));
            const pointHoverColors = evoValues.map((v) => (Number(v) > 0 ? posLine : negLine));
            const lastVal = evoValues.length ? Number(evoValues[evoValues.length - 1]) : 0;

            ovEvolutionChart = new Chart($("ovEvolutionCanvas"), {
              type: "line",
              data: {
                labels: evoLabels,
                datasets: [{
                  label: "Patrimônio Acumulado",
                  data: evoValues,
                  borderColor: lastVal > 0 ? posLine : negLine,
                  backgroundColor: lastVal > 0 ? posFill : negFill,
                  pointRadius: 2.5,
                  pointHoverRadius: 4,
                  pointBackgroundColor: pointColors,
                  pointBorderColor: pointColors,
                  pointHoverBackgroundColor: pointHoverColors,
                  pointHoverBorderColor: pointHoverColors,
                  segment: {
                    borderColor: (ctx) => {
                      const y0 = Number(ctx.p0?.parsed?.y ?? 0);
                      const y1 = Number(ctx.p1?.parsed?.y ?? 0);
                      return y0 > 0 && y1 > 0 ? posLine : negLine;
                    },
                    backgroundColor: (ctx) => {
                      const y0 = Number(ctx.p0?.parsed?.y ?? 0);
                      const y1 = Number(ctx.p1?.parsed?.y ?? 0);
                      return y0 > 0 && y1 > 0 ? posFill : negFill;
                    }
                  },
                  fill: true,
                  tension: 0.25,
                  borderWidth: 2
                }]
              },
              options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  x: { grid: { color: gridColor }, ticks: { color: tickColor } },
                  y: { grid: { color: gridColor }, ticks: { color: tickColor } }
                }
              }
            });
          }

          if ($("patEvolucaoFinCanvas") && $("patEvolucaoFinCanvas").offsetParent !== null) {
            if (patFinChart) patFinChart.destroy();
            const isAnnualMode = state.patFinMode === "anual";
            if ($("patEvolucaoFinTitle")) {
              $("patEvolucaoFinTitle").textContent = isAnnualMode
                ? "Evolução Financeira Anual"
                : "Evolução Financeira Mensal";
            }
            if ($("patEvolucaoFinSub")) {
              $("patEvolucaoFinSub").textContent = isAnnualMode
                ? "Entradas, saídas pagas e construção líquida por ano"
                : "Entradas, saídas pagas e construção líquida por mês";
            }

            let finLabels = [];
            let finEntradas = [];
            let finSaidas = [];
            let finSaldo = [];

            if (isAnnualMode) {
              finLabels = annualRows.map((a) => a.year);
              finEntradas = annualRows.map((a) => a.entradas);
              finSaidas = annualRows.map((a) => -Math.abs(a.saidas));
              finSaldo = annualRows.map((a) => a.construcao);
            } else {
              const mKeys = [...new Set(b.activeRows.map((r) => ym(r.data)).filter(Boolean))].sort();
              finLabels = mKeys.map((mk) => shortMonthYearLabel(mk));
              mKeys.forEach((mk) => {
                const sub = calcSubset(b.activeRows.filter((r) => ym(r.data) === mk));
                finEntradas.push(sub.rec);
                finSaidas.push(-Math.abs(sub.pag));
                finSaldo.push(rnd(sub.rec - sub.pag));
              });
            }

            patFinChart = new Chart($("patEvolucaoFinCanvas"), {
              type: "bar",
              data: {
                labels: finLabels.length ? finLabels : ["Atual"],
                datasets: [
                  {
                    label: "Entradas",
                    data: finEntradas.length ? finEntradas : [0],
                    backgroundColor: greenColor,
                    borderRadius: 4
                  },
                  {
                    label: "Saídas",
                    data: finSaidas.length ? finSaidas : [0],
                    backgroundColor: redColor,
                    borderRadius: 4
                  },
                  {
                    label: "Saldo Líquido",
                    data: finSaldo.length ? finSaldo : [0],
                    type: "line",
                    borderColor: blueColor,
                    backgroundColor: blueColor,
                    borderWidth: 2,
                    tension: 0.25
                  }
                ]
              },
              options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { labels: { color: tickColor } } },
                scales: {
                  x: { grid: { color: gridColor }, ticks: { color: tickColor } },
                  y: { grid: { color: gridColor }, ticks: { color: tickColor } }
                }
              }
            });
          }

          if ($("patEvolucaoAnosCanvas") && $("patEvolucaoAnosCanvas").offsetParent !== null) {
            if (patYearsChart) patYearsChart.destroy();
            patYearsChart = new Chart($("patEvolucaoAnosCanvas"), {
              type: "line",
              data: {
                labels: annualRows.length ? annualRows.map((a) => a.year) : ["Atual"],
                datasets: [
                  {
                    label: "Patrimônio Acumulado",
                    data: annualRows.length ? annualRows.map((a) => a.patrimonioAcumulado) : [patrimonioConsolidado],
                    borderColor: greenColor,
                    backgroundColor: isLight ? "rgba(5, 150, 105, 0.14)" : "rgba(22, 214, 107, 0.14)",
                    fill: true,
                    tension: 0.25
                  },
                  {
                    label: "Capital Investido",
                    data: annualRows.length ? annualRows.map((a) => a.capitalInvestido) : [capitalInvestido],
                    borderColor: blueColor,
                    backgroundColor: "transparent",
                    borderWidth: 2,
                    tension: 0.25
                  }
                ]
              },
              options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { labels: { color: tickColor } } },
                scales: {
                  x: { grid: { color: gridColor }, ticks: { color: tickColor } },
                  y: { grid: { color: gridColor }, ticks: { color: tickColor } }
                }
              }
            });
          }
        }

        // Distribuição dos Recursos na Visão Geral (01 · Visão Geral)
        if ($("ovDistribuicaoList")) {
          const distItems = [
            { label: "Caixa Realizado (Período)", val: b.caixaRecorte, color: "var(--positive)" },
            { label: "A Receber em Aberto", val: b.aRec, color: "var(--blue)" },
            { label: "Capital Investido", val: capitalInvestido, color: "var(--cyan)" },
            { label: "A Pagar em Aberto", val: b.aPag > 0 ? -Math.abs(b.aPag) : 0, color: "var(--orange)" }
          ];
          const absSum = distItems.reduce((acc, it) => acc + Math.abs(Number(it.val) || 0), 0);
          if ($("ovDistTotal")) setSignedMoney("ovDistTotal", patrimonioConsolidado, true);
          $("ovDistribuicaoList").innerHTML = distItems.map((it) => {
            const n = Number(it.val) || 0;
            const pct = absSum > 0 ? Math.round((Math.abs(n) / absSum) * 100) : 0;
            return `
              <div class="ov-alloc-row">
                <div style="flex:1;min-width:0">
                  <div class="row" style="gap:8px">
                    <strong>${esc(it.label)}</strong>
                    <span class="muted">${pct}%</span>
                  </div>
                  <div class="prog-wrap" style="margin-top:5px">
                    <div class="prog-bar" style="width:${Math.min(100, pct)}%;background:${it.color}"></div>
                  </div>
                </div>
                <strong class="money ${n < 0 ? "neg" : (n > 0 ? "pos" : "")}">${esc(brl(n))}</strong>
              </div>
            `;
          }).join("");
        }

        if (typeof window.__applyAllTableColumnWidths === "function") {
          window.__applyAllTableColumnWidths();
        }

        applyPrivacyMask();
      }

      function resetForm() {
        $("editId").value = "";
        $("btnSave").textContent = "Adicionar";
        $("btnCancel").style.display = "none";
        $("fData").value = today();
        $("fDesc").value = "";
        $("fCat").value = "Entrada";
        syncDestinoSelects();
        $("fGrupo").value = "Geral";
        $("fVal").value = "";
        $("fStatus").value = "Recebido";
        $("fObs").value = "";
      }

      function setNewLancExpanded(open) {
        const body = $("newLancBody");
        const btn = $("btnToggleNewLanc");
        const sign = $("newLancSign");
        const header = $("newLancHeader");
        if (!body || !btn) return;
        const isOpen = Boolean(open);
        body.style.display = isOpen ? "block" : "none";
        btn.setAttribute("aria-expanded", String(isOpen));
        if (sign) sign.textContent = isOpen ? "−" : "+";
        if (header) header.style.marginBottom = isOpen ? "10px" : "0";
      }

      function generateFinanceExampleDataset() {
        return Array.isArray(state.realExampleRows) ? JSON.parse(JSON.stringify(state.realExampleRows)) : [];
      }

      function openExampleModal() {
        const modal = $("examplePasteModal");
        const ta = $("examplePasteTextarea");
        if (ta && !ta.value.trim() && Array.isArray(state.realExampleRows) && state.realExampleRows.length > 0) {
          ta.value = state.realExampleRows.map((r) => {
            const mag = Math.abs(Number(r.categoria === "Entrada" ? r.entrada : r.saida) || 0);
            const valStr = mag.toFixed(2).replace(".", ",");
            return [
              fmtDate(r.data),
              r.descricao || "",
              r.categoria || "Entrada",
              r.grupo || "Geral",
              valStr,
              r.status || "Recebido",
              r.observacao || ""
            ].join(" | ");
          }).join("\n");
        }
        if (modal) modal.classList.add("open");
        setTimeout(() => ta?.focus(), 40);
      }

      function closeExampleModal() {
        $("examplePasteModal")?.classList.remove("open");
      }

      function rowDupKey(r) {
        const mag = Math.abs(r.categoria === "Entrada" ? (Number(r.entrada) || 0) : (Number(r.saida) || 0));
        return [
          String(r.data || "").trim(), normText(r.descricao || ""), String(r.categoria || "").trim(),
          normText(r.grupo || "Geral"), mag.toFixed(2), normText(r.observacao || "")
        ].join("||");
      }

      function addRowObj({ data, descricao, categoria, grupo, valor, status, observacao }) {
        const mag = Math.abs(valor);
        state.rows.push({
          id: `e-${state.seq}-${Date.now()}`,
          seq: state.seq++,
          data,
          descricao,
          categoria,
          grupo: grupo || "Geral",
          entrada: categoria === "Entrada" ? mag : 0,
          saida: categoria === "Saída" ? -mag : 0,
          status,
          observacao: observacao || ""
        });
      }

      let pendingDupQueue = [];
      let pendingDupOnDone = null;
      let pendingDupKept = 0;

      function renderDupModal() {
        $("dupModalTitle").textContent = `${pendingDupQueue.length} possível(is) duplicidade(s)`;
        $("dupModalList").innerHTML = pendingDupQueue.map((item, idx) => {
          const d = item.candidate;
          return `
            <div class="dup-item-card">
              <div>
                <div><strong>${esc(d.descricao)}</strong> · ${esc(fmtDate(d.data))} · <strong>${esc(brl(d.valor))}</strong></div>
                <div class="muted">Destino: ${esc(d.grupo || "Geral")} · Status: ${esc(d.status)}${d.observacao ? ` · Obs: ${esc(d.observacao)}` : ""}</div>
              </div>
              <div class="row" style="gap:6px">
                <button type="button" class="btn-accent btn-mini" data-dup-idx="${idx}" data-dup-act="ok">OK</button>
                <button type="button" class="btn-danger" data-dup-idx="${idx}" data-dup-act="skip">Excluir</button>
              </div>
            </div>
          `;
        }).join("");
      }

      function openDupReview(candidates, onDone) {
        const existingKeys = new Set(state.rows.map(rowDupKey));
        const seenBatch = new Set();
        const safe = [];
        const conflicts = [];

        for (const c of candidates) {
          const mag = Math.abs(Number(c.valor) || 0);
          const probe = {
            data: c.data, descricao: c.descricao, categoria: c.categoria,
            grupo: c.grupo || "Geral", entrada: c.categoria === "Entrada" ? mag : 0,
            saida: c.categoria === "Saída" ? -mag : 0, observacao: c.observacao || ""
          };
          const k = rowDupKey(probe);
          if (existingKeys.has(k) || seenBatch.has(k)) conflicts.push({ candidate: c, decided: "ok" });
          else { seenBatch.add(k); safe.push(c); }
        }

        for (const s of safe) {
          if (!getAllDestinos().some((d) => d.toLowerCase() === s.grupo.toLowerCase())) state.customDestinos.push(s.grupo);
          addRowObj(s);
        }

        if (!conflicts.length) {
          if (typeof onDone === "function") onDone(safe.length);
          return;
        }

        pendingDupQueue = conflicts;
        pendingDupKept = 0;
        pendingDupOnDone = (keptConflicts) => {
          if (typeof onDone === "function") onDone(safe.length + keptConflicts);
        };
        renderDupModal();
        $("dupModal").classList.add("open");
      }

      function closeDupModal(keptFromQueue) {
        const cb = pendingDupOnDone;
        const total = pendingDupKept + keptFromQueue;
        pendingDupQueue = [];
        pendingDupOnDone = null;
        pendingDupKept = 0;
        $("dupModal").classList.remove("open");
        save();
        render();
        if (typeof cb === "function") cb(total);
      }

      $("dupModalList").addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-dup-act]");
        if (!btn) return;
        const idx = Number(btn.dataset.dupIdx);
        const item = pendingDupQueue[idx];
        if (!item) return;
        if (btn.dataset.dupAct === "ok") {
          const c = item.candidate;
          if (!getAllDestinos().some((d) => d.toLowerCase() === c.grupo.toLowerCase())) state.customDestinos.push(c.grupo);
          addRowObj(c);
          pendingDupKept += 1;
        }
        pendingDupQueue.splice(idx, 1);
        if (!pendingDupQueue.length) closeDupModal(0);
        else renderDupModal();
      });

      $("btnDupOkAll").addEventListener("click", () => {
        let kept = 0;
        for (const item of pendingDupQueue) {
          if (item.decided !== "skip") {
            const c = item.candidate;
            if (!getAllDestinos().some((d) => d.toLowerCase() === c.grupo.toLowerCase())) state.customDestinos.push(c.grupo);
            addRowObj(c);
            kept += 1;
          }
        }
        closeDupModal(kept);
      });

      $("btnDupExcludeAll").addEventListener("click", () => closeDupModal(0));
      $("btnCloseDupModal").addEventListener("click", () => closeDupModal(0));

      function parseBatchLines(rawText) {
        const lines = String(rawText || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const out = [];
        for (const line of lines.slice(0, 1000)) {
          if (/^data[;|,\t]/i.test(line.toLowerCase())) continue;
          const sep = line.includes(";") ? ";" : (line.includes("|") ? "|" : (line.includes("\t") ? "\t" : ","));
          const parts = line.split(sep).map((p) => p.trim().replace(/^"|"$/g, ""));
          if (parts.length < 3) continue;

          const data = parseAnyDate(parts[0]);
          if (!data) continue;

          const descricao = parts[1] || "Lançamento importado";
          const rest = parts.slice(2);

          let valIdx = -1, valor = NaN;
          for (let i = 0; i < rest.length; i++) {
            const candidate = parseVal(rest[i]);
            if (!Number.isNaN(candidate) && candidate !== 0) {
              valIdx = i;
              valor = candidate;
              break;
            }
          }
          if (valIdx === -1 || Number.isNaN(valor) || valor === 0) continue;

          const beforeVal = rest.slice(0, valIdx);
          const afterVal = rest.slice(valIdx + 1);

          let rawCat = "", rawDest = "";
          for (const token of beforeVal) {
            if (/^(entrada|saída|saida|receita|despesa|pagamento|recebimento)$/i.test(token)) rawCat = token;
            else if (!rawDest && token) rawDest = token;
          }

          let rawStatus = "";
          const obsTokens = [];
          for (const token of afterVal) {
            if (!rawStatus && STATUSES.some((st) => normText(st) === normText(token))) rawStatus = token;
            else if (!rawDest && /^(geral|operacional|investimentos?|caixa|clear)$/i.test(token)) rawDest = token;
            else if (token) obsTokens.push(token);
          }

          let categoria = "Entrada";
          if (/^(entrada|receita|recebimento)$/i.test(rawCat)) categoria = "Entrada";
          else if (/^(saída|saida|despesa|pagamento)$/i.test(rawCat)) categoria = "Saída";

          const statusMatch = STATUSES.find((st) => normText(st) === normText(rawStatus));
          const status = statusMatch || (categoria === "Entrada" ? "Recebido" : "Pago");
          const grupo = normalizeDestinoName(rawDest);

          out.push({ data, descricao, categoria, grupo, valor: Math.abs(valor), status, observacao: obsTokens.join(" · ") });
        }
        return out;
      }

      $("btnToggleMenu").addEventListener("click", () => {
        if (window.innerWidth <= 820) {
          const willOpen = !$("sidebar").classList.contains("drawer-open");
          $("sidebar").classList.toggle("drawer-open", willOpen);
          $("drawerBackdrop").classList.toggle("open", willOpen);
        } else {
          $("appShell").classList.toggle("side-collapsed");
        }
      });

      $("drawerBackdrop").addEventListener("click", closeMobileDrawer);

      function expandAllNavGroups() {
        document.querySelectorAll(".nav-group").forEach((group) => {
          group.classList.remove("collapsed");
          const btn = group.querySelector(".nav-label");
          if (btn) btn.setAttribute("aria-expanded", "true");
        });
      }

      expandAllNavGroups();

      document.querySelectorAll(".nav-label").forEach((btn) => {
        btn.addEventListener("click", () => {
          const group = btn.closest(".nav-group");
          if (!group) return;
          const isCollapsed = group.classList.toggle("collapsed");
          btn.setAttribute("aria-expanded", String(!isCollapsed));
        });
      });

      document.querySelectorAll(".nav-item[data-route]").forEach((btn) => {
        btn.addEventListener("click", () => {
          setRouteAndSection(btn.dataset.route, btn.dataset.cfSection, btn.dataset.title, btn.dataset.perfSection);
          const subnav = $("perfOpsNavSubnav");
          if (subnav) subnav.style.display = btn.dataset.perfSection === "operacoes" ? "grid" : "none";
          if (btn.dataset.route === "performance" && btn.dataset.perfSection === "operacoes") {
            window.PerfModule?.setNoteView("ALL", "ALL");
          }
        });
      });

      document.querySelectorAll(".perf-nav-subitem[data-perf-note-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          setRouteAndSection("performance", undefined, "Operações", "operacoes");
          window.PerfModule?.setNoteView(btn.dataset.perfNoteTab, btn.dataset.perfSubfilter || "ALL");
          const subnav = $("perfOpsNavSubnav");
          if (subnav) subnav.style.display = "grid";
        });
      });

      $("btnOpenBatchDirect")?.addEventListener("click", () => {
        const det = $("batchDetails");
        if (det) {
          det.open = true;
          det.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });

      $("btnLoadFinanceExample")?.addEventListener("click", () => {
        openExampleModal();
      });

      $("btnCloseExampleModal")?.addEventListener("click", () => {
        closeExampleModal();
      });

      $("examplePasteModal")?.addEventListener("click", (e) => {
        if (e.target === $("examplePasteModal")) closeExampleModal();
      });

      $("btnClearExampleTextarea")?.addEventListener("click", () => {
        if ($("examplePasteTextarea")) $("examplePasteTextarea").value = "";
        $("examplePasteTextarea")?.focus();
      });

      $("btnConfirmExamplePaste")?.addEventListener("click", () => {
        const rawText = $("examplePasteTextarea")?.value || "";
        const items = parseBatchLines(rawText);
        if (!items.length) {
          return toast("Cole ao menos uma linha válida de lançamento para cadastrar.");
        }

        const snap = JSON.parse(JSON.stringify(state.rows));
        const idsBefore = new Set(state.rows.map((r) => r.id));

        openDupReview(items, (totalImported) => {
          const newlyAdded = state.rows.filter((r) => !idsBefore.has(r.id));
          if (newlyAdded.length > 0) {
            state.realExampleRows = JSON.parse(JSON.stringify(newlyAdded));
          } else if (totalImported > 0) {
            state.realExampleRows = items.map((it, i) => {
              const mag = Math.abs(Number(it.valor) || 0);
              return {
                id: `ex-paste-${Date.now()}-${i}`,
                seq: state.seq + i,
                data: it.data,
                descricao: it.descricao,
                categoria: it.categoria,
                grupo: it.grupo || "Geral",
                entrada: it.categoria === "Entrada" ? mag : 0,
                saida: it.categoria === "Saída" ? -mag : 0,
                status: it.status,
                observacao: it.observacao || ""
              };
            });
          }

          if (totalImported > 0) {
            const addedIds = newlyAdded.map((r) => r.id);
            recordHistory("Exemplo Colado", `${totalImported} lançamento(s) cadastrado(s)`, snap, { addedIds });
          }
          save();
          render();
          closeExampleModal();
          toast(`${totalImported} lançamento(s) cadastrado(s) e salvo(s).`);
        });
      });

      document.querySelectorAll(".perf-subtab[data-perf-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          setRouteAndSection("performance", undefined, undefined, btn.dataset.perfTab);
        });
      });

      $("btnGoCfFromOverview")?.addEventListener("click", () => {
        setRouteAndSection("controle-financeiro", "balanco");
      });

      $("btnPatModeMensal")?.addEventListener("click", () => {
        state.patFinMode = "mensal";
        $("btnPatModeMensal")?.classList.add("btn-accent");
        $("btnPatModeAnual")?.classList.remove("btn-accent");
        render();
      });

      $("btnPatModeAnual")?.addEventListener("click", () => {
        state.patFinMode = "anual";
        $("btnPatModeAnual")?.classList.add("btn-accent");
        $("btnPatModeMensal")?.classList.remove("btn-accent");
        render();
      });

      $("privacy").addEventListener("click", () => {
        state.masked = !state.masked;
        applyPrivacyMask();
      });

      $("btnTheme").addEventListener("click", () => {
        state.light = !state.light;
        applyTheme();
        save();
        if (state.route === "performance" && window.PerfModule) window.PerfModule.render();
      });

      $("globalMonth").addEventListener("change", (e) => {
        state.month = e.target.value;
        if (state.month === "PERSONALIZADO") {
          if (!state.customStart) state.customStart = today();
          if (!state.customEnd) state.customEnd = today();
        }
        render();
      });

      $("customStartDate")?.addEventListener("change", (e) => {
        state.customStart = e.target.value || today();
        if (state.customEnd && state.customEnd < state.customStart) {
          state.customEnd = state.customStart;
        }
        render();
      });

      $("customEndDate")?.addEventListener("change", (e) => {
        state.customEnd = e.target.value || state.customStart || today();
        render();
      });

      $("dashKpiCards").addEventListener("click", (e) => {
        const card = e.target.closest("button[data-dash-kpi]");
        if (!card) return;
        state.dashFocus = card.dataset.dashKpi;
        state.status = "ALL";
        $("fltStatus").value = "ALL";
        setRouteAndSection("controle-financeiro", "lancamentos");
      });

      $("btnClearDashFilter").addEventListener("click", () => {
        state.dashFocus = "";
        render();
      });

      $("fCat").addEventListener("change", () => {
        if (!$("editId").value) $("fStatus").value = $("fCat").value === "Saída" ? "Pago" : "Recebido";
      });

      $("btnToggleNewLanc")?.addEventListener("click", () => {
        const body = $("newLancBody");
        const willOpen = body ? body.style.display === "none" : true;
        setNewLancExpanded(willOpen);
        if (willOpen) $("fDesc")?.focus();
      });

      $("btnDeleteAllFinanceRows")?.addEventListener("click", () => {
        const total = state.rows.length;
        if (!total) {
          toast("Não há lançamentos cadastrados para excluir.");
          return;
        }
        const ok = window.confirm(`Excluir todos os ${total} lançamentos do Controle Financeiro?\n\nEssa ação limpará a lista inteira de Lançamentos. O histórico permitirá desfazer a exclusão.`);
        if (!ok) return;
        const snap = JSON.parse(JSON.stringify(state.rows));
        state.rows = [];
        recordHistory("Exclusão total", `${total} lançamento(s) removido(s) do Controle Financeiro`, snap);
        resetForm();
        setNewLancExpanded(false);
        save();
        render();
        toast(`${total} lançamento(s) excluído(s).`);
      });

      $("btnCancel").addEventListener("click", () => {
        resetForm();
        setNewLancExpanded(false);
      });

      $("form").addEventListener("submit", (e) => {
        e.preventDefault();
        const data = $("fData").value;
        const descricao = $("fDesc").value.trim();
        const categoria = $("fCat").value;
        const grupo = normalizeDestinoName($("fGrupo").value || "Geral");
        const valor = parseVal($("fVal").value);
        const status = $("fStatus").value;
        const observacao = $("fObs").value.trim();

        if (!data || !descricao || Number.isNaN(valor) || valor <= 0) {
          return toast("Preencha data, descrição e um valor maior que zero.");
        }

        if (!getAllDestinos().some((d) => d.toLowerCase() === grupo.toLowerCase())) {
          state.customDestinos.push(grupo);
        }

        const editId = $("editId").value;
        const snap = JSON.parse(JSON.stringify(state.rows));

        if (editId) {
          const i = state.rows.findIndex((r) => r.id === editId);
          if (i >= 0) {
            const mag = Math.abs(valor);
            state.rows[i] = {
              ...state.rows[i],
              data,
              descricao,
              categoria,
              grupo,
              entrada: categoria === "Entrada" ? mag : 0,
              saida: categoria === "Saída" ? -mag : 0,
              status,
              observacao
            };
            recordHistory("Edição", `${descricao} (${fmtDate(data)})`, snap);
            toast("Lançamento atualizado.");
          }
          resetForm();
          save();
          render();
          return;
        }

        const mag = Math.abs(valor);
        const probe = {
          data,
          descricao,
          categoria,
          grupo,
          entrada: categoria === "Entrada" ? mag : 0,
          saida: categoria === "Saída" ? -mag : 0,
          observacao
        };
        const dupKey = rowDupKey(probe);
        if (state.rows.some((r) => rowDupKey(r) === dupKey)) {
          openDupReview([{ data, descricao, categoria, grupo, valor: mag, status, observacao }], (kept) => {
            if (kept > 0) {
              recordHistory("Novo", `${descricao} (${fmtDate(data)})`, snap);
              toast("Lançamento adicionado.");
            } else {
              toast("Lançamento duplicado ignorado.");
            }
          });
          return;
        }

        addRowObj({ data, descricao, categoria, grupo, valor: mag, status, observacao });
        recordHistory("Novo", `${descricao} (${fmtDate(data)})`, snap);
        resetForm();
        save();
        render();
        toast("Lançamento adicionado.");
      });

      $("batchFile").addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          $("batchText").value = String(reader.result || "");
          toast(`Arquivo "${file.name}" carregado.`);
        };
        reader.readAsText(file, "utf-8");
      });

      $("btnClearBatch").addEventListener("click", () => {
        $("batchText").value = "";
        $("batchFile").value = "";
      });

      $("btnImportBatch").addEventListener("click", () => {
        const items = parseBatchLines($("batchText").value);
        if (!items.length) return toast("Nenhuma linha válida encontrada para importar.");
        const snap = JSON.parse(JSON.stringify(state.rows));
        const idsBefore = new Set(state.rows.map((r) => r.id));
        openDupReview(items, (totalImported) => {
          if (totalImported > 0) {
            const addedIds = state.rows.filter((r) => !idsBefore.has(r.id)).map((r) => r.id);
            recordHistory("Lote", `${totalImported} lançamento(s) importado(s)`, snap, { addedIds });
          }
          save();
          render();
          toast(`${totalImported} lançamento(s) importado(s).`);
        });
      });

      $("searchQuery").addEventListener("input", (e) => {
        state.searchTerm = e.target.value;
        render();
      });

      $("btnOrder").addEventListener("click", () => {
        state.asc = !state.asc;
        render();
      });

      $("lancThead").addEventListener("click", (e) => {
        if (e.target.closest(".col-resizer")) return;
        const th = e.target.closest("th[data-sort]");
        if (!th) return;
        const field = th.dataset.sort;
        if (state.sortField === field) state.asc = !state.asc;
        else { state.sortField = field; state.asc = true; }
        render();
      });

      function getTableKey(table, tIdx) {
        if (table.id) return table.id;
        return `tbl_${tIdx}`;
      }

      function getColKey(th, cIdx) {
        return th.dataset.colKey || th.dataset.sort || th.dataset.perfSort || `col_${cIdx}`;
      }

      function applySingleTableWidths(table, tIdx) {
        const thead = table.querySelector("thead");
        if (!thead) return;
        const ths = [...thead.querySelectorAll("th")];
        if (!ths.length) return;

        const tKey = getTableKey(table, tIdx);
        const tableMap = (state.colWidths && state.colWidths[tKey]) || {};
        const hasCustom = Object.keys(tableMap).some((k) => Number(tableMap[k]) > 0);

        table.classList.toggle("custom-col-widths", hasCustom);

        let totalTableWidth = 0;
        ths.forEach((th, cIdx) => {
          const cKey = getColKey(th, cIdx);
          if (hasCustom && tableMap[cKey]) {
            const px = Math.max(48, Math.round(Number(tableMap[cKey])));
            const w = `${px}px`;
            th.style.width = w;
            th.style.minWidth = w;
            th.style.maxWidth = w;
            totalTableWidth += px;
          } else {
            th.style.width = "";
            th.style.minWidth = "";
            th.style.maxWidth = "";
          }
        });

        if (hasCustom && totalTableWidth > 0) {
          table.style.width = `${totalTableWidth}px`;
          table.style.minWidth = "100%";
        } else {
          table.style.width = "";
          table.style.minWidth = "";
        }

        [...table.querySelectorAll("tbody tr, tfoot tr")].forEach((tr) => {
          [...tr.children].forEach((cell, cIdx) => {
            const cKey = ths[cIdx] ? getColKey(ths[cIdx], cIdx) : `col_${cIdx}`;
            if (hasCustom && tableMap[cKey]) {
              const w = `${Math.max(48, Math.round(Number(tableMap[cKey])))}px`;
              cell.style.width = w;
              cell.style.minWidth = w;
              cell.style.maxWidth = w;
            } else {
              cell.style.width = "";
              cell.style.minWidth = "";
              cell.style.maxWidth = "";
            }
          });
        });
      }

      function applyAllTableColumnWidths() {
        const tables = [...document.querySelectorAll("main table")];
        let anyCustom = false;
        tables.forEach((table, tIdx) => {
          applySingleTableWidths(table, tIdx);
          const tKey = getTableKey(table, tIdx);
          const map = (state.colWidths && state.colWidths[tKey]) || {};
          if (Object.keys(map).some((k) => Number(map[k]) > 0)) anyCustom = true;
        });

        const resetBtn = $("btnResetLancCols");
        if (resetBtn) resetBtn.style.display = anyCustom ? "inline-block" : "none";
      }

      function initAllTableColumnResize() {
        const tables = [...document.querySelectorAll("main table")];
        tables.forEach((table, tIdx) => {
          const thead = table.querySelector("thead");
          if (!thead) return;
          const ths = [...thead.querySelectorAll("th")];
          const tKey = getTableKey(table, tIdx);

          ths.forEach((th, cIdx) => {
            if (cIdx === ths.length - 1 || th.querySelector(".col-resizer")) return;
            const handle = document.createElement("span");
            handle.className = "col-resizer";
            handle.title = "Arraste para ampliar ou diminuir a largura da coluna (sobra à direita)";
            handle.setAttribute("role", "separator");
            handle.setAttribute("aria-orientation", "vertical");

            handle.addEventListener("pointerdown", (ev) => {
              ev.preventDefault();
              ev.stopPropagation();

              if (!state.colWidths || typeof state.colWidths !== "object") state.colWidths = {};
              if (!state.colWidths[tKey] || !Object.keys(state.colWidths[tKey]).length) {
                const captured = {};
                ths.forEach((h, i) => {
                  captured[getColKey(h, i)] = Math.round(h.getBoundingClientRect().width);
                });
                state.colWidths[tKey] = captured;
              }

              const cKey = getColKey(th, cIdx);
              const startX = ev.clientX;
              const startWidth = Number(state.colWidths[tKey][cKey]) || Math.round(th.getBoundingClientRect().width);
              handle.classList.add("resizing");
              document.body.style.cursor = "col-resize";

              const onMove = (moveEv) => {
                const delta = moveEv.clientX - startX;
                const nextW = Math.max(48, Math.min(720, Math.round(startWidth + delta)));
                state.colWidths[tKey][cKey] = nextW;
                applyAllTableColumnWidths();
              };

              const onUp = () => {
                handle.classList.remove("resizing");
                document.body.style.cursor = "";
                window.removeEventListener("pointermove", onMove);
                window.removeEventListener("pointerup", onUp);
                window.removeEventListener("pointercancel", onUp);
                save();
              };

              window.addEventListener("pointermove", onMove);
              window.addEventListener("pointerup", onUp);
              window.addEventListener("pointercancel", onUp);
            });

            th.appendChild(handle);
          });
        });
      }

      $("btnResetLancCols")?.addEventListener("click", () => {
        state.colWidths = {};
        save();
        applyAllTableColumnWidths();
        toast("Largura das colunas restaurada.");
      });

      initAllTableColumnResize();
      window.__applyAllTableColumnWidths = applyAllTableColumnWidths;

      const handleTableAction = (e) => {
        const btn = e.target.closest("button[data-act], button[data-baixa], button[data-receber]");
        if (!btn) return;
        const id = btn.dataset.id || btn.dataset.baixa || btn.dataset.receber;
        const row = state.rows.find((r) => r.id === id);
        if (!row) return;

        if (btn.dataset.act === "menu") {
          const menuId = btn.dataset.id;
          const menuEl = document.querySelector(`.act-menu-popover[data-menu-id="${menuId}"]`);
          const wasOpen = menuEl?.classList.contains("open");
          document.querySelectorAll(".act-menu-popover.open").forEach((m) => m.classList.remove("open"));
          if (menuEl && !wasOpen) {
            const rect = btn.getBoundingClientRect();
            menuEl.style.top = `${Math.min(window.innerHeight - 110, rect.bottom + 4)}px`;
            menuEl.style.left = `${Math.max(8, rect.left - 90)}px`;
            menuEl.classList.add("open");
          }
          return;
        }

        document.querySelectorAll(".act-menu-popover.open").forEach((m) => m.classList.remove("open"));

        if (btn.dataset.act === "st") {
          const snap = JSON.parse(JSON.stringify(state.rows));
          const curIdx = STATUSES.indexOf(row.status);
          row.status = STATUSES[(curIdx + 1) % STATUSES.length] || "Recebido";
          recordHistory("Status", `${row.descricao} (${fmtDate(row.data)}) → ${row.status}`, snap);
          save();
          render();
          toast(`Status alterado para ${row.status}.`);
          return;
        }

        if (btn.dataset.act === "ed") {
          $("editId").value = row.id;
          $("btnSave").textContent = "Salvar";
          $("btnCancel").style.display = "inline-block";
          $("fData").value = row.data || today();
          $("fDesc").value = row.descricao || "";
          $("fCat").value = row.categoria || "Entrada";
          syncDestinoSelects();
          $("fGrupo").value = row.grupo || "Geral";
          const mag = Math.abs(Number(row.categoria === "Entrada" ? row.entrada : row.saida) || 0);
          $("fVal").value = mag.toFixed(2).replace(".", ",");
          $("fStatus").value = row.status || "Recebido";
          $("fObs").value = row.observacao || "";
          setNewLancExpanded(true);
          $("fDesc")?.focus();
          return;
        }

        if (btn.dataset.act === "dup") {
          const snap = JSON.parse(JSON.stringify(state.rows));
          const mag = Math.abs(Number(row.categoria === "Entrada" ? row.entrada : row.saida) || 0);
          addRowObj({
            data: row.data || today(),
            descricao: row.descricao || "Lançamento",
            categoria: row.categoria || "Entrada",
            grupo: row.grupo || "Geral",
            valor: mag,
            status: row.status || "Recebido",
            observacao: row.observacao || ""
          });
          recordHistory("Duplicação", `${row.descricao} (${fmtDate(row.data)})`, snap);
          save();
          render();
          toast("Lançamento duplicado.");
          return;
        }

        if (btn.dataset.act === "dl") {
          const snap = JSON.parse(JSON.stringify(state.rows));
          state.rows = state.rows.filter((r) => r.id !== row.id);
          recordHistory("Exclusão", `${row.descricao} (${fmtDate(row.data)})`, snap);
          save();
          render();
          toast("Lançamento excluído.");
          return;
        }

        if (btn.dataset.baixa) {
          const snap = JSON.parse(JSON.stringify(state.rows));
          row.status = "Pago";
          if (!row.saida) {
            const mag = Math.abs(Number(row.entrada) || 0);
            row.categoria = "Saída";
            row.saida = -mag;
            row.entrada = 0;
          }
          recordHistory("Pagamento", `${row.descricao} (${fmtDate(row.data)}) confirmado como Pago`, snap);
          save();
          render();
          toast("Pagamento confirmado! Saída paga refletida no Fluxo de Caixa.");
          return;
        }

        if (btn.dataset.receber) {
          const snap = JSON.parse(JSON.stringify(state.rows));
          row.status = "Recebido";
          if (!row.entrada) {
            const mag = Math.abs(Number(row.saida) || 0);
            row.categoria = "Entrada";
            row.entrada = mag;
            row.saida = 0;
          }
          recordHistory("Recebimento", `${row.descricao} (${fmtDate(row.data)}) confirmado como Recebido`, snap);
          save();
          render();
          toast("Recebimento confirmado! Entrada realizada refletida no Fluxo de Caixa.");
        }
      };

      $("tbody")?.addEventListener("click", handleTableAction);
      $("tbodyAPagar")?.addEventListener("click", handleTableAction);
      $("tbodyAReceberAber")?.addEventListener("click", handleTableAction);
      document.addEventListener("click", (e) => {
        if (!e.target.closest(".act-menu-wrap")) {
          document.querySelectorAll(".act-menu-popover.open").forEach((m) => m.classList.remove("open"));
        }
      });

      $("fltStatus")?.addEventListener("change", (e) => {
        state.status = e.target.value;
        render();
      });

      $("fltAPagarPrazo")?.addEventListener("change", (e) => {
        state.apagarPrazo = e.target.value;
        render();
      });

      $("btnAddDestino").addEventListener("click", () => {
        const nome = $("novoDestinoInput").value.trim();
        if (!nome) return toast("Digite o nome do destino.");
        if (!getAllDestinos().some((d) => d.toLowerCase() === nome.toLowerCase())) {
          state.customDestinos.push(nome);
          save();
        }
        $("novoDestinoInput").value = "";
        renderDestinos();
        toast(`Destino "${nome}" adicionado.`);
      });

      $("metasBars").addEventListener("click", (e) => {
        const card = e.target.closest("button[data-destino-card]");
        if (!card) return;
        const chosen = card.dataset.destinoCard || "";
        state.selectedDestino = state.selectedDestino.toLowerCase() === chosen.toLowerCase() ? "" : chosen;
        renderDestinos();
      });

      $("btnLimparDestinoFiltro").addEventListener("click", () => {
        state.selectedDestino = "";
        renderDestinos();
      });

      $("purgeYear").addEventListener("change", syncPurgePeriods);
      $("purgeTarget").addEventListener("change", syncPurgePeriods);

      $("btnPurgePeriod").addEventListener("click", () => {
        const target = $("purgeTarget").value;
        if (!target) return;

        if (target === "CUSTOM") {
          const rawStart = $("purgeStartDate")?.value || "";
          const rawEnd = $("purgeEndDate")?.value || rawStart;
          if (!rawStart || !rawEnd) {
            return toast("Informe a data inicial e a data final do período personalizado.");
          }
          const startDate = rawStart <= rawEnd ? rawStart : rawEnd;
          const endDate = rawStart <= rawEnd ? rawEnd : rawStart;
          const label = `o período de ${fmtDate(startDate)} a ${fmtDate(endDate)}`;
          const before = state.rows.length;
          const snap = JSON.parse(JSON.stringify(state.rows));
          state.rows = state.rows.filter((r) => !(r.data && r.data >= startDate && r.data <= endDate));
          const removed = before - state.rows.length;
          if (!removed) return toast(`Nenhum lançamento em ${label}.`);
          recordHistory("Exclusão Personalizada", `${removed} item(ns) removido(s) de ${label}`, snap);
          save();
          render();
          toast(`${removed} lançamento(s) removido(s) de ${label}.`);
          return;
        }

        const isFullYear = target.startsWith("YEAR:");
        const val = isFullYear ? target.slice(5) : target;
        const label = isFullYear ? `o ano de ${val}` : monthLabel(val);
        const before = state.rows.length;
        const snap = JSON.parse(JSON.stringify(state.rows));
        state.rows = state.rows.filter((r) => (isFullYear ? yr(r.data) !== val : ym(r.data) !== val));
        const removed = before - state.rows.length;
        if (!removed) return toast(`Nenhum lançamento em ${label}.`);
        recordHistory("Exclusão em Lote", `${removed} item(ns) removido(s) de ${label}`, snap);
        save();
        render();
        toast(`${removed} lançamento(s) removido(s) de ${label}.`);
      });

      $("historicoList").addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-revert-hist]");
        if (!btn) return;
        const idx = state.history.findIndex((h) => h.id === btn.dataset.revertHist);
        if (idx < 0 || state.history[idx].reverted) return;
        const item = state.history[idx];
        if (Array.isArray(item.addedIds) && item.addedIds.length) {
          const rem = new Set(item.addedIds);
          state.rows = state.rows.filter((r) => !rem.has(r.id));
        } else if (Array.isArray(item.snapshotRows)) {
          state.rows = JSON.parse(JSON.stringify(item.snapshotRows));
        }
        item.reverted = true;
        save();
        render();
        toast("Ação revertida.");
      });

      $("btnClearHistory").addEventListener("click", () => {
        state.history = [];
        saveHistoryOnly();
        renderHistorico();
        toast("Histórico limpo.");
      });

      function generatePrintExtract() {
        const b = calcBalance();
        const rows = b.activeRows.filter((r) => state.status === "ALL" || r.status === state.status);
        let running = 0;
        const bodyRows = rows.map((r, idx) => {
          const e = Number(r.entrada) || 0;
          const s = Number(r.saida) || 0;
          running = rnd(running + e + s);
          const rowBg = idx % 2 === 1 ? "#f1f5f9" : "#ffffff";
          return `
            <tr style="background:${rowBg}">
              <td style="border:1px solid #cbd5e1;padding:3px 5px;white-space:nowrap">${esc(fmtDate(r.data))}</td>
              <td style="border:1px solid #cbd5e1;padding:3px 5px">${esc(r.descricao)}</td>
              <td style="border:1px solid #cbd5e1;padding:3px 5px">${esc(r.categoria || "")}</td>
              <td style="border:1px solid #cbd5e1;padding:3px 5px">${esc(r.grupo || "Geral")}</td>
              <td style="border:1px solid #cbd5e1;padding:3px 5px;text-align:right;white-space:nowrap">${e > 0 ? esc(brl(e)) : "—"}</td>
              <td style="border:1px solid #cbd5e1;padding:3px 5px;text-align:right;white-space:nowrap">${s !== 0 ? esc(brl(Math.abs(s))) : "—"}</td>
              <td style="border:1px solid #cbd5e1;padding:3px 5px;white-space:nowrap">${esc(r.status || "")}</td>
              <td style="border:1px solid #cbd5e1;padding:3px 5px">${esc(r.observacao || "")}</td>
              <td style="border:1px solid #cbd5e1;padding:3px 5px;text-align:right;white-space:nowrap">${esc(brl(running))}</td>
            </tr>
          `;
        }).join("");

        const reportHtml = `
          <div style="font-family:'Times New Roman',Times,serif;font-size:9pt;line-height:1.15;color:#0f172a">
            <h2 style="margin:0 0 4px;font-size:12pt">Extrato Financeiro — ${esc(monthLabel(state.month))}</h2>
            <p style="margin:0 0 8px;color:#475569;font-size:9pt">Emissão: ${esc(fmtDate(today()))}</p>
            <table style="width:100%;border-collapse:collapse;font-family:'Times New Roman',Times,serif;font-size:9pt;line-height:1.15">
              <thead>
                <tr style="background:#e2e8f0">
                  <th style="border:1px solid #cbd5e1;padding:3px 5px;text-align:left">Data</th>
                  <th style="border:1px solid #cbd5e1;padding:3px 5px;text-align:left">Descrição</th>
                  <th style="border:1px solid #cbd5e1;padding:3px 5px;text-align:left">Categoria</th>
                  <th style="border:1px solid #cbd5e1;padding:3px 5px;text-align:left">Destino</th>
                  <th style="border:1px solid #cbd5e1;padding:3px 5px;text-align:right">Entrada</th>
                  <th style="border:1px solid #cbd5e1;padding:3px 5px;text-align:right">Saída</th>
                  <th style="border:1px solid #cbd5e1;padding:3px 5px;text-align:left">Status</th>
                  <th style="border:1px solid #cbd5e1;padding:3px 5px;text-align:left">Observação</th>
                  <th style="border:1px solid #cbd5e1;padding:3px 5px;text-align:right">Saldo</th>
                </tr>
              </thead>
              <tbody>${bodyRows || `<tr><td colspan="9" style="text-align:center;padding:8px">Sem lançamentos no recorte.</td></tr>`}</tbody>
            </table>
          </div>
        `;

        $("printArea").innerHTML = reportHtml;

        const popup = window.open("", "_blank", "width=960,height=700");
        if (popup && popup.document) {
          popup.document.open();
          popup.document.write(`
            <!DOCTYPE html>
            <html lang="pt-BR">
            <head>
              <meta charset="UTF-8" />
              <title>Imprimir Extrato Financeiro</title>
              <style>
                body { font-family: "Times New Roman", Times, serif; font-size: 9pt; line-height: 1.15; color: #0f172a; margin: 12px; background: #fff; }
                .no-print { margin-bottom: 10px; display: flex; gap: 8px; font-family: Arial, sans-serif; font-size: 12px; }
                button { padding: 6px 12px; font-weight: 700; cursor: pointer; border-radius: 6px; border: 1px solid #cbd5e1; background: #16d66b; color: #08120c; }
                button.sec { background: #f1f5f9; color: #0f172a; }
                @media print { .no-print { display: none !important; } body { margin: 8px; } }
              </style>
            </head>
            <body>
              <div class="no-print">
                <button type="button" onclick="window.print()">Imprimir / Salvar PDF</button>
                <button type="button" class="sec" onclick="window.close()">Fechar</button>
              </div>
              ${reportHtml}
              <script>window.addEventListener("load", () => setTimeout(() => { try { window.print(); } catch {} }, 120));<\/script>
            </body>
            </html>
          `);
          popup.document.close();
          return;
        }

        document.body.classList.add("print-report-mode");
        const cleanup = () => {
          document.body.classList.remove("print-report-mode");
          window.removeEventListener("afterprint", cleanup);
        };
        window.addEventListener("afterprint", cleanup);
        try {
          if (typeof window.print === "function") window.print();
        } catch {}
        setTimeout(cleanup, 1500);
      }

      $("btnGerarPdf").addEventListener("click", generatePrintExtract);
      $("btnTopExport").addEventListener("click", generatePrintExtract);

      $("btnExportCsv").addEventListener("click", () => {
        const b = calcBalance();
        const rows = b.activeRows.filter((r) => state.status === "ALL" || r.status === state.status);
        const lines = [["Data", "Descricao", "Categoria", "Destino", "Entrada", "Saida", "Status", "Observacao"].join(";")];
        for (const r of rows) {
          lines.push([
            fmtDate(r.data),
            `"${String(r.descricao || "").replace(/"/g, '""')}"`,
            r.categoria || "",
            r.grupo || "Geral",
            (Number(r.entrada) || 0).toFixed(2).replace(".", ","),
            (Number(r.saida) || 0).toFixed(2).replace(".", ","),
            r.status || "",
            `"${String(r.observacao || "").replace(/"/g, '""')}"`
          ].join(";"));
        }
        const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `extrato-${state.month === "ALL" ? "geral" : state.month}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast("CSV exportado.");
      });

      // =====================================================================
      // IA INTERNA CONECTADA AOS DADOS CADASTRADOS NO APLICATIVO
      // =====================================================================
      let aiHistory = [];
      let pendingVoiceRegistration = null;
      let lastAiReportPayload = null;

      function appendAiMessage(role, text) {
        const container = $("aiMessages");
        if (!container) return;
        const el = document.createElement("div");
        el.className = `ai-msg ${role === "user" ? "user" : "bot"}`;
        el.textContent = String(text ?? "");
        container.appendChild(el);
        container.scrollTop = container.scrollHeight;
      }

      function extractIsoDateFromQuery(raw) {
        const s = String(raw || "");

        // 1. Formato brasileiro DD/MM/AAAA ou DD/MM/AA (também com hífen ou ponto)
        const brMatch = s.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2}|\d{4})\b/);
        if (brMatch) {
          const day = String(Number(brMatch[1])).padStart(2, "0");
          const month = String(Number(brMatch[2])).padStart(2, "0");
          let yearStr = brMatch[3];
          if (yearStr.length === 2) {
            const yy = Number(yearStr);
            yearStr = String(yy >= 70 ? 1900 + yy : 2000 + yy);
          }
          if (Number(month) >= 1 && Number(month) <= 12 && Number(day) >= 1 && Number(day) <= 31) {
            return `${yearStr}-${month}-${day}`;
          }
        }

        // 2. Formato ISO AAAA-MM-DD
        const isoMatch = s.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
        if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

        // 3. Data por extenso em português: "15 de março de 2026", "15 de marco de 26", "15 de março, 2026", etc.
        const monthNames = {
          janeiro: "01",
          fevereiro: "02",
          marco: "03",
          março: "03",
          abril: "04",
          maio: "05",
          junho: "06",
          julho: "07",
          agosto: "08",
          setembro: "09",
          outubro: "10",
          novembro: "11",
          dezembro: "12"
        };

        const normStr = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        const extMatch = normStr.match(
          /\b(\d{1,2})\s+(?:de\s+)?(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+(?:de|,)?\s*(\d{2}|\d{4}))?\b/
        );
        if (extMatch) {
          const day = String(Number(extMatch[1])).padStart(2, "0");
          const month = monthNames[extMatch[2]];
          let yearStr = extMatch[3] || String(new Date().getFullYear());
          if (yearStr.length === 2) {
            const yy = Number(yearStr);
            yearStr = String(yy >= 70 ? 1900 + yy : 2000 + yy);
          }
          if (month && Number(day) >= 1 && Number(day) <= 31) {
            return `${yearStr}-${month}-${day}`;
          }
        }

        return "";
      }

      function extractPeriodQueryFromText(raw) {
        const s = String(raw || "");
        const normStr = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

        // Ignora se já houver uma data completa (DD/MM/AAAA ou DD de mês de AAAA)
        if (/\b\d{1,2}[\/.-]\d{1,2}[\/.-](?:\d{2}|\d{4})\b/.test(s) || /\b\d{4}-\d{2}-\d{2}\b/.test(s)) {
          return null;
        }

        const monthNames = {
          janeiro: "01",
          fevereiro: "02",
          marco: "03",
          março: "03",
          abril: "04",
          maio: "05",
          junho: "06",
          julho: "07",
          agosto: "08",
          setembro: "09",
          outubro: "10",
          novembro: "11",
          dezembro: "12"
        };

        const monthExtMatch = normStr.match(
          /\b(?:em|de|do|da|no|na)?\s*(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+(?:de|,)?\s*(\d{2}|\d{4}))?\b/
        );
        if (monthExtMatch) {
          const mm = monthNames[monthExtMatch[1]];
          let yy = monthExtMatch[2] || String(new Date().getFullYear());
          if (yy.length === 2) {
            const n = Number(yy);
            yy = String(n >= 70 ? 1900 + n : 2000 + n);
          }
          if (mm && yy) {
            return { type: "month", key: `${yy}-${mm}`, label: `${MONTHS[mm]} de ${yy}` };
          }
        }

        const brMonthYear = s.match(/(?:^|[^\d\/.-])(0?[1-9]|1[0-2])[\/.-](\d{2}|\d{4})(?:[^\d\/.-]|$)/);
        if (brMonthYear) {
          const mm = String(Number(brMonthYear[1])).padStart(2, "0");
          let yy = brMonthYear[2];
          if (yy.length === 2) {
            const n = Number(yy);
            yy = String(n >= 70 ? 1900 + n : 2000 + n);
          }
          return { type: "month", key: `${yy}-${mm}`, label: `${MONTHS[mm]} de ${yy}` };
        }

        const yearOnlyMatch = normStr.match(/\b(20\d{2}|19\d{2})\b/);
        if (yearOnlyMatch) {
          const yy = yearOnlyMatch[1];
          return { type: "year", key: yy, label: `Ano ${yy}` };
        }

        return null;
      }

      function buildPeriodDetailedSummary(periodObj) {
        if (!periodObj) return null;
        const isYear = periodObj.type === "year";
        const lancPeriod = state.rows.filter((r) => (isYear ? yr(r.data) === periodObj.key : ym(r.data) === periodObj.key));

        let entradasRealizadas = 0;
        let saidasPagas = 0;
        let aReceberPeriodo = 0;
        let aPagarPeriodo = 0;

        lancPeriod.forEach((r) => {
          const e = Number(r.entrada) || 0;
          const s = Math.abs(Number(r.saida) || 0);
          if (r.status === "Recebido") entradasRealizadas = rnd(entradasRealizadas + e);
          else if (r.status === "a Receber") aReceberPeriodo = rnd(aReceberPeriodo + e);
          else if (r.status === "Pago") saidasPagas = rnd(saidasPagas + s);
          else if (r.status === "a Pagar") aPagarPeriodo = rnd(aPagarPeriodo + s);
        });

        const perfSnap = window.PerfModule && typeof window.PerfModule.getSnapshot === "function"
          ? window.PerfModule.getSnapshot()
          : { trades: [], ledger: [] };
        const opsPeriod = (perfSnap.trades || []).filter((t) =>
          isYear ? yr(t.dateKey) === periodObj.key : ym(t.dateKey) === periodObj.key
        );
        const ledPeriod = (perfSnap.ledger || []).filter((l) =>
          isYear ? yr(l.dateKey) === periodObj.key : ym(l.dateKey) === periodObj.key
        );

        return {
          type: periodObj.type,
          key: periodObj.key,
          label: periodObj.label,
          lancamentos: lancPeriod,
          entradasRealizadas,
          saidasPagas,
          saldoLiquidoPeriodo: rnd(entradasRealizadas - saidasPagas),
          aReceberPeriodo,
          aPagarPeriodo,
          operacoes: opsPeriod,
          extrato: ledPeriod
        };
      }

      function formatPeriodReply(info) {
        const lines = [
          `Em ${info.label}, houve ${info.lancamentos.length} lançamento(s) (entradas: ${brl(info.entradasRealizadas)} · saídas: ${brl(info.saidasPagas)} · saldo: ${brl(info.saldoLiquidoPeriodo)}):`
        ];

        if (info.lancamentos.length) {
          info.lancamentos.forEach((r) => {
            const e = Number(r.entrada) || 0;
            const s = Math.abs(Number(r.saida) || 0);
            const valStr = r.categoria === "Entrada" ? `+${brl(e)}` : `-${brl(s)}`;
            lines.push(`• ${fmtDate(r.data)} — ${r.descricao} (${normalizeDestinoName(r.grupo || "Geral")} · ${r.status}): ${valStr}${r.observacao ? ` · ${r.observacao}` : ""}`);
          });
        }

        if (info.operacoes.length) {
          lines.push(`Operações (${info.operacoes.length}):`);
          info.operacoes.forEach((t) => {
            const sideLbl = t.side === "V" ? "Venda" : "Compra";
            lines.push(`• ${fmtDate(t.dateKey)} — ${t.asset} (${sideLbl} ${t.qty || 1}x): bruto ${brl(t.gross || 0)} · líquido ${brl(t.net || 0)}`);
          });
        }

        if (info.extrato.length) {
          lines.push(`Extrato (${info.extrato.length}):`);
          info.extrato.forEach((l) => {
            lines.push(`• ${fmtDate(l.dateKey)} — ${l.description || l.kind}: ${brl(l.amount || 0)}`);
          });
        }

        if (!info.lancamentos.length && !info.operacoes.length && !info.extrato.length) {
          lines.push("• Nenhum registro encontrado nesse período.");
        }

        lines.push(`Se quiser, peça para gerar PDF.`);
        return lines.join("\n");
      }

      function buildDayDetailedSummary(isoDate) {
        const lancDay = state.rows.filter((r) => r.data === isoDate);
        let entradasDia = 0;
        let saidasDia = 0;
        let aReceberDia = 0;
        let aPagarDia = 0;

        lancDay.forEach((r) => {
          const e = Number(r.entrada) || 0;
          const s = Math.abs(Number(r.saida) || 0);
          if (r.status === "Recebido") entradasDia = rnd(entradasDia + e);
          else if (r.status === "a Receber") aReceberDia = rnd(aReceberDia + e);
          else if (r.status === "Pago") saidasDia = rnd(saidasDia + s);
          else if (r.status === "a Pagar") aPagarDia = rnd(aPagarDia + s);
        });

        const perfSnap = window.PerfModule && typeof window.PerfModule.getSnapshot === "function"
          ? window.PerfModule.getSnapshot()
          : { trades: [], ledger: [] };
        const opsDay = (perfSnap.trades || []).filter((t) => t.dateKey === isoDate);
        const ledDay = (perfSnap.ledger || []).filter((l) => l.dateKey === isoDate);

        return {
          isoDate,
          dataBR: fmtDate(isoDate),
          lancamentos: lancDay,
          entradasRealizadas: entradasDia,
          saidasPagas: saidasDia,
          saldoLiquidoDia: rnd(entradasDia - saidasDia),
          aReceberDia,
          aPagarDia,
          operacoes: opsDay,
          extrato: ledDay
        };
      }

      function printAiReport(report) {
        if (!report || !$("printArea")) return toast("Nenhum resumo recente para gerar PDF.");
        const isDay = report.type === "day";
        const d = report.data;

        if (isDay) {
          const lancHtml = (d.lancamentos || []).map((r) => `
            <tr>
              <td style="border:1px solid #cbd5e1;padding:6px">${esc(fmtDate(r.data))}</td>
              <td style="border:1px solid #cbd5e1;padding:6px">${esc(r.descricao)}</td>
              <td style="border:1px solid #cbd5e1;padding:6px">${esc(r.grupo || "Geral")}</td>
              <td style="border:1px solid #cbd5e1;padding:6px">${esc(r.status)}</td>
              <td style="border:1px solid #cbd5e1;padding:6px;text-align:right">${Number(r.entrada) > 0 ? esc(brl(r.entrada)) : "—"}</td>
              <td style="border:1px solid #cbd5e1;padding:6px;text-align:right">${Number(r.saida) !== 0 ? esc(brl(Math.abs(r.saida))) : "—"}</td>
            </tr>
          `).join("");

          const opsHtml = (d.operacoes || []).map((t) => `
            <tr>
              <td style="border:1px solid #cbd5e1;padding:6px">${esc(t.asset)}</td>
              <td style="border:1px solid #cbd5e1;padding:6px">${t.side === "V" ? "Venda" : "Compra"}</td>
              <td style="border:1px solid #cbd5e1;padding:6px;text-align:right">${esc(String(t.qty || 1))}</td>
              <td style="border:1px solid #cbd5e1;padding:6px;text-align:right">${esc(brl(t.gross || 0))}</td>
              <td style="border:1px solid #cbd5e1;padding:6px;text-align:right">${esc(brl(t.net || 0))}</td>
            </tr>
          `).join("");

          $("printArea").innerHTML = `
            <h2 style="margin:0 0 6px">Resumo do Dia ${esc(d.dataBR)} — IA Interna</h2>
            <p style="margin:0 0 12px;color:#475569">Entradas: ${esc(brl(d.entradasRealizadas))} · Saídas: ${esc(brl(d.saidasPagas))} · Saldo do dia: ${esc(brl(d.saldoLiquidoDia))} · Operações: ${(d.operacoes || []).length}</p>
            <h3 style="margin:12px 0 6px">Lançamentos / Fluxo / Pendências</h3>
            <table style="width:100%;border-collapse:collapse;margin-bottom:14px">
              <thead>
                <tr>
                  <th style="border:1px solid #cbd5e1;padding:6px;text-align:left">Data</th>
                  <th style="border:1px solid #cbd5e1;padding:6px;text-align:left">Descrição</th>
                  <th style="border:1px solid #cbd5e1;padding:6px;text-align:left">Destino</th>
                  <th style="border:1px solid #cbd5e1;padding:6px;text-align:left">Status</th>
                  <th style="border:1px solid #cbd5e1;padding:6px;text-align:right">Entrada</th>
                  <th style="border:1px solid #cbd5e1;padding:6px;text-align:right">Saída</th>
                </tr>
              </thead>
              <tbody>${lancHtml || `<tr><td colspan="6" style="text-align:center;padding:10px">Sem lançamentos nesta data.</td></tr>`}</tbody>
            </table>
            <h3 style="margin:12px 0 6px">Operações (Performance)</h3>
            <table style="width:100%;border-collapse:collapse">
              <thead>
                <tr>
                  <th style="border:1px solid #cbd5e1;padding:6px;text-align:left">Ativo</th>
                  <th style="border:1px solid #cbd5e1;padding:6px;text-align:left">Lado</th>
                  <th style="border:1px solid #cbd5e1;padding:6px;text-align:right">Qtd</th>
                  <th style="border:1px solid #cbd5e1;padding:6px;text-align:right">Bruto</th>
                  <th style="border:1px solid #cbd5e1;padding:6px;text-align:right">Líquido</th>
                </tr>
              </thead>
              <tbody>${opsHtml || `<tr><td colspan="5" style="text-align:center;padding:10px">Sem operações registradas nesta data.</td></tr>`}</tbody>
            </table>
          `;
        } else {
          $("printArea").innerHTML = `
            <h2 style="margin:0 0 6px">Resumo da IA Interna — ${esc(d.periodoSelecionado || "Consolidado")}</h2>
            <pre style="white-space:pre-wrap;font-family:inherit">${esc(report.text || "")}</pre>
          `;
        }

        window.print();
      }

      function formatDayReply(dayInfo) {
        const lines = [
          `No dia ${dayInfo.dataBR}, houve ${dayInfo.lancamentos.length} lançamento(s) (entradas: ${brl(dayInfo.entradasRealizadas)} · saídas: ${brl(dayInfo.saidasPagas)} · saldo: ${brl(dayInfo.saldoLiquidoDia)}):`
        ];

        if (dayInfo.lancamentos.length) {
          dayInfo.lancamentos.forEach((r) => {
            const e = Number(r.entrada) || 0;
            const s = Math.abs(Number(r.saida) || 0);
            const valStr = r.categoria === "Entrada" ? `+${brl(e)}` : `-${brl(s)}`;
            lines.push(`• ${r.descricao} (${r.categoria} · ${r.status} · ${normalizeDestinoName(r.grupo || "Geral")}): ${valStr}${r.observacao ? ` · ${r.observacao}` : ""}`);
          });
        }

        if (dayInfo.operacoes.length) {
          lines.push(`Operações (${dayInfo.operacoes.length}):`);
          dayInfo.operacoes.forEach((t) => {
            const sideLbl = t.side === "V" ? "Venda" : "Compra";
            lines.push(`• ${t.asset} (${sideLbl} ${t.qty || 1}x): bruto ${brl(t.gross || 0)} · líquido ${brl(t.net || 0)}`);
          });
        }

        if (dayInfo.extrato.length) {
          lines.push(`Extrato (${dayInfo.extrato.length}):`);
          dayInfo.extrato.forEach((l) => {
            lines.push(`• ${l.description || l.kind}: ${brl(l.amount || 0)}`);
          });
        }

        if (!dayInfo.lancamentos.length && !dayInfo.operacoes.length && !dayInfo.extrato.length) {
          lines.push("• Nenhum registro encontrado nessa data.");
        }

        lines.push(`Se quiser, peça para gerar PDF.`);
        return lines.join("\n");
      }

      function buildAppDataSnapshot(specificIsoDate = "") {
        const b = calcBalance();
        const activeRows = Array.isArray(b.activeRows) ? b.activeRows : state.rows;
        const pendentesPagar = state.rows.filter((r) => r.status === "a Pagar");
        const pendentesReceber = state.rows.filter((r) => r.status === "a Receber");

        const byDestino = {};
        for (const r of activeRows) {
          const g = normalizeDestinoName(r.grupo || "Geral");
          if (!byDestino[g]) byDestino[g] = { entradas: 0, saidas: 0, count: 0 };
          byDestino[g].entradas = rnd(byDestino[g].entradas + (Number(r.entrada) || 0));
          byDestino[g].saidas = rnd(byDestino[g].saidas + Math.abs(Number(r.saida) || 0));
          byDestino[g].count += 1;
        }

        const ultimosLancamentos = [...activeRows]
          .sort((aRow, bRow) => String(bRow.data || "").localeCompare(String(aRow.data || "")) || (bRow.seq || 0) - (aRow.seq || 0))
          .slice(0, 8)
          .map((r) => ({
            data: fmtDate(r.data),
            descricao: r.descricao,
            categoria: r.categoria,
            destino: normalizeDestinoName(r.grupo || "Geral"),
            valor: r.categoria === "Entrada" ? Number(r.entrada) || 0 : -Math.abs(Number(r.saida) || 0),
            status: r.status,
            observacao: r.observacao || ""
          }));

        const perfMetrics = window.PerfModule && typeof window.PerfModule.getMetrics === "function"
          ? window.PerfModule.getMetrics()
          : null;

        return {
          periodoSelecionado: monthLabel(state.month),
          totalLancamentosCadastrados: state.rows.length,
          lancamentosNoRecorte: activeRows.length,
          entradasRealizadas: b.rec,
          saidasPagas: b.pag,
          aReceber: b.aRec,
          aPagar: b.aPag,
          caixaRecorte: b.caixaRecorte,
          ativoTotal: b.ativo,
          passivoTotal: b.passivo,
          riquezaLiquida: b.riqueza,
          quantidadeAPagar: pendentesPagar.length,
          quantidadeAReceber: pendentesReceber.length,
          porDestino: byDestino,
          ultimosLancamentos,
          detalheDataConsultada: specificIsoDate ? buildDayDetailedSummary(specificIsoDate) : null,
          performance: perfMetrics ? {
            totalOperacoes: perfMetrics.totalOps,
            saldoLiquido: perfMetrics.netTotal,
            custos: perfMetrics.costsTotal,
            saldoConta: perfMetrics.accountBalance
          } : null
        };
      }

      function answerLocallyFromSnapshot(prompt, snap, specificIsoDate = "") {
        const q = normText(prompt);

        if (specificIsoDate && snap.detalheDataConsultada) {
          return formatDayReply(snap.detalheDataConsultada);
        }

        if (/\b(a pagar|a receber|penden|divida|dívida|venc)\b/.test(q)) {
          return [
            `A receber: ${brl(snap.aReceber)} (${snap.quantidadeAReceber}) · A pagar: ${brl(snap.aPagar)} (${snap.quantidadeAPagar})`
          ].join("\n");
        }

        if (/\b(destino|categoria|orcamento|orçamento|onde)\b/.test(q)) {
          const entries = Object.entries(snap.porDestino || {});
          if (!entries.length) return "Não ficou claro o que você quer consultar. Conte mais detalhes, por favor.";
          const lines = entries.map(([dest, d]) =>
            `• ${dest}: entradas ${brl(d.entradas)} · saídas ${brl(d.saidas)} (${d.count})`
          );
          return lines.join("\n");
        }

        if (/\b(ultim|recent|lancament|lançament|extrato)\b/.test(q)) {
          const list = snap.ultimosLancamentos || [];
          if (!list.length) return "Não encontrei lançamentos recentes. Conte mais detalhes do que você procura.";
          const lines = list.map((it) =>
            `• ${it.data} — ${it.descricao} (${it.destino}): ${brl(it.valor)} [${it.status}]`
          );
          return lines.join("\n");
        }

        if (/\b(resumo|balanco|balanço|saldo|riqueza|patrimonio|patrimônio|quanto tenho)\b/.test(q)) {
          return [
            `Entradas: ${brl(snap.entradasRealizadas)} · Saídas: ${brl(snap.saidasPagas)} · Caixa: ${brl(snap.caixaRecorte)} · Riqueza: ${brl(snap.riquezaLiquida)}`,
            `A receber: ${brl(snap.aReceber)} · A pagar: ${brl(snap.aPagar)}`
          ].join("\n");
        }

        return "Não ficou claro o que você quer. Seja mais claro e conte mais detalhes, por favor.";
      }

      function speakAiReply(text) {
        try {
          if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
          }
        } catch {}
      }

      function parseSpokenNumber(raw) {
        if (!raw) return NaN;
        let s = String(raw).toLowerCase().replace(/r\$/gi, "").trim();
        const wordMap = {
          zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, três: 3,
          quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9,
          dez: 10, quinze: 15, vinte: 20, trinta: 30, quarenta: 40,
          cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90,
          cem: 100, cento: 100, duzentos: 200, quinhentos: 500, mil: 1000
        };
        const normW = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        if (Object.prototype.hasOwnProperty.call(wordMap, normW)) {
          return wordMap[normW];
        }
        s = s.replace(/\s+/g, "");
        if (s.includes(",") && s.includes(".")) {
          s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
        } else if (s.includes(",")) {
          s = s.replace(",", ".");
        }
        const n = Number(s);
        return Number.isFinite(n) ? n : NaN;
      }

      function tryParseVoiceRegistration(rawText) {
        const original = String(rawText || "").trim();
        const nText = normText(original);
        if (!original) return null;

        const isCancel = /^(cancelar|cancela|parar|deixa pra la|deixa para la|nao cadastrar|sair)$/i.test(nText);
        if (isCancel) return { action: "cancel" };

        const wantsStart =
          /^(quero fazer um cadastro|fazer cadastro|novo cadastro|cadastrar por voz|quero cadastrar|solicitar cadastro|registrar por voz)$/i.test(nText) ||
          (/\b(quero|fazer|solicitar|iniciar)\b.*\b(cadastro|cadastrar|registrar)\b/.test(nText) && !/\d/.test(nText));

        if (wantsStart) {
          return { action: "ask_kind" };
        }

        if (pendingVoiceRegistration?.stage === "awaiting_kind") {
          if (/\b(acao|acoes|dolar|dólar|bolsa|b3|operacao|operação|performance|ativo|compra|venda)\b/.test(nText)) {
            return { action: "ask_asset_details", kind: "performance" };
          }
          if (/\b(lancamento|lançamento|entrada|saida|saída|receita|despesa|conta|financeiro|pix|boleto)\b/.test(nText)) {
            return { action: "ask_finance_details", kind: "finance" };
          }
        }

        const mentionsAssetOrDollar =
          /\b(acao|acoes|dolar|dólar|usd|brl|petr4|vale3|itub4|bbdc4|mglu3|wege3|grnd3|bova11|ivvb11|win|wdo|mini indice|mini dolar|compra|comprei|venda|vendi)\b/i.test(nText) ||
          pendingVoiceRegistration?.kind === "performance";

        if (mentionsAssetOrDollar && /\d/.test(nText)) {
          let asset = "DOLAR";
          const tickerMatch = original.match(/\b([A-Za-z]{4}\d{1,2}F?|WDO[A-Za-z]\d{2}|WIN[A-Za-z]\d{2})\b/);
          if (tickerMatch) {
            asset = tickerMatch[1].toUpperCase();
          } else if (/\b(dolar|dólar|usd)\b/i.test(nText)) {
            asset = "DOLAR";
          } else {
            const afterAcao = original.match(/(?:acao|ação|ativo)\s+([A-Za-z0-9]+)/i);
            if (afterAcao && afterAcao[1]) asset = afterAcao[1].toUpperCase();
          }

          const isSell = /\b(venda|vendi|vendendo)\b/.test(nText);
          const side = isSell ? "V" : "C";

          const nums = [];
          const numRegex = /(?:r\$\s*)?(\d+(?:[.,]\d+)?)/gi;
          let m;
          while ((m = numRegex.exec(original)) !== null) {
            const val = parseSpokenNumber(m[1]);
            if (Number.isFinite(val) && val > 0) nums.push(val);
          }

          let qty = 1;
          let price = 0;

          const qtyExplicit = original.match(/(?:qtd|quantidade|de|comprei|vendi)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)/i);
          const priceExplicit = original.match(/(?:por|a|preco|preço|cotacao|cotação|valor)\s+(?:de\s+)?(?:r\$\s*)?(\d+(?:[.,]\d+)?)/i);

          if (qtyExplicit) {
            const qv = parseSpokenNumber(qtyExplicit[1]);
            if (Number.isFinite(qv) && qv > 0) qty = qv;
          } else if (nums.length >= 2) {
            qty = nums[0];
          }

          if (priceExplicit) {
            const pv = parseSpokenNumber(priceExplicit[1]);
            if (Number.isFinite(pv) && pv > 0) price = pv;
          } else if (nums.length >= 2) {
            price = nums[1];
          } else if (nums.length === 1) {
            price = nums[0];
          }

          if (price > 0) {
            return {
              action: "save_performance",
              asset,
              side,
              qty,
              price,
              gross: rnd(qty * price),
              rawText: original
            };
          }
        }

        const mentionsFinance =
          /\b(entrada|saida|saída|receita|despesa|pagamento|recebimento|gasto|paguei|recebi|lancamento|lançamento)\b/i.test(nText) ||
          pendingVoiceRegistration?.kind === "finance";

        if (mentionsFinance && /\d/.test(nText)) {
          const isExit = /\b(saida|saída|despesa|pagamento|gasto|paguei)\b/.test(nText);
          const categoria = isExit ? "Saída" : "Entrada";
          const status = isExit ? "Pago" : "Recebido";

          const numMatches = [...original.matchAll(/(?:r\$\s*)?(\d+(?:[.,]\d+)?)/gi)];
          let valor = NaN;
          let matchedNumStr = "";
          for (const nm of numMatches) {
            const v = parseSpokenNumber(nm[1]);
            if (Number.isFinite(v) && v > 0) {
              valor = v;
              matchedNumStr = nm[0];
              break;
            }
          }

          if (Number.isFinite(valor) && valor > 0) {
            let desc = original
              .replace(/^(quero\s+)?(cadastrar|registrar|lancar|lançar)\s+/i, "")
              .replace(/\b(entrada|saida|saída|receita|despesa|pagamento|recebimento|gasto|paguei|recebi)\b/gi, "")
              .replace(matchedNumStr, "")
              .replace(/\b(reais|real|r\$)\b/gi, "")
              .replace(/\s+/g, " ")
              .trim();
            if (!desc) desc = `${categoria} por voz`;

            let grupo = "Geral";
            if (/\b(operacional|fatura|boleto|darf|internet|telecom)\b/.test(nText)) grupo = "Operacional";
            else if (/\b(investimento|investimentos|rdb|poupanca|poupança|acao|dolar)\b/.test(nText)) grupo = "Investimentos";
            else if (/\b(caixa)\b/.test(nText)) grupo = "Caixa";

            return {
              action: "save_finance",
              data: today(),
              descricao: desc,
              categoria,
              grupo,
              valor: Math.abs(valor),
              status,
              observacao: `Via voz/IA (${original})`
            };
          }
        }

        return null;
      }

      function executeVoiceRegistration(parsed) {
        if (!parsed) return null;

        if (parsed.action === "cancel") {
          pendingVoiceRegistration = null;
          return "Cadastro cancelado. Em que posso ajudar agora?";
        }

        if (parsed.action === "ask_kind") {
          pendingVoiceRegistration = { stage: "awaiting_kind" };
          return "O que você quer cadastrar? Diga se é uma operação de ação ou dólar (ex.: 'Ação PETR4 compra 10 por 35,50' ou 'Comprei dólar 100 por 5,60') ou um lançamento financeiro (ex.: 'Saída supermercado 180,00').";
        }

        if (parsed.action === "ask_asset_details") {
          pendingVoiceRegistration = { stage: "awaiting_details", kind: "performance" };
          return "Certo! Fale o ativo, se é compra ou venda, a quantidade e o valor. Por exemplo: 'Ação PETR4 compra 10 por 35,50' ou 'Comprei dólar 100 por 5,60'.";
        }

        if (parsed.action === "ask_finance_details") {
          pendingVoiceRegistration = { stage: "awaiting_details", kind: "finance" };
          return "Certo! Fale se é entrada ou saída, a descrição e o valor. Por exemplo: 'Saída supermercado 180,00' ou 'Entrada pix cliente 450,00'.";
        }

        if (parsed.action === "save_performance") {
          pendingVoiceRegistration = null;
          if (window.PerfModule && typeof window.PerfModule.addQuickOperation === "function") {
            const added = window.PerfModule.addQuickOperation({
              dateKey: today(),
              asset: parsed.asset,
              side: parsed.side,
              qty: parsed.qty,
              price: parsed.price
            });
            render();
            const sideWord = parsed.side === "V" ? "Venda" : "Compra";
            return `Registrado em Performance (03): ${parsed.asset} · ${sideWord} · Qtd ${parsed.qty} · Preço ${brl(parsed.price)} · Total ${brl(added?.gross ?? parsed.gross)}.`;
          }
          return "Não foi possível registrar a operação no módulo de Performance.";
        }

        if (parsed.action === "save_finance") {
          pendingVoiceRegistration = null;
          const snap = JSON.parse(JSON.stringify(state.rows));
          if (!getAllDestinos().some((d) => d.toLowerCase() === parsed.grupo.toLowerCase())) {
            state.customDestinos.push(parsed.grupo);
          }
          addRowObj({
            data: parsed.data,
            descricao: parsed.descricao,
            categoria: parsed.categoria,
            grupo: parsed.grupo,
            valor: parsed.valor,
            status: parsed.status,
            observacao: parsed.observacao
          });
          recordHistory("Cadastro por Voz/IA", `${parsed.descricao} (${brl(parsed.valor)})`, snap);
          save();
          render();
          return `Registrado em Lançamentos: ${parsed.categoria} · ${parsed.descricao} · ${brl(parsed.valor)} · Destino ${parsed.grupo} (${parsed.status}).`;
        }

        return null;
      }

      async function askInternalAi(promptText) {
        const cleanPrompt = String(promptText || "").trim();
        if (!cleanPrompt) return;

        appendAiMessage("user", cleanPrompt);

        const qNorm = normText(cleanPrompt);
        const wantsPdf = /\b(pdf|imprimir|impressao|impressão|gerar pdf|virar um pdf|transformar em pdf)\b/.test(qNorm);
        if (wantsPdf && lastAiReportPayload) {
          const msg = "Gerando o PDF do resumo...";
          appendAiMessage("bot", msg);
          speakAiReply(msg);
          printAiReport(lastAiReportPayload);
          return;
        }

        const regParsed = tryParseVoiceRegistration(cleanPrompt);
        if (regParsed) {
          const regReply = executeVoiceRegistration(regParsed);
          if (regReply) {
            appendAiMessage("bot", regReply);
            speakAiReply(regReply);
            return;
          }
        }

        const specificIsoDate = extractIsoDateFromQuery(cleanPrompt);
        const periodQuery = !specificIsoDate ? extractPeriodQueryFromText(cleanPrompt) : null;
        const snap = buildAppDataSnapshot(specificIsoDate);

        if (specificIsoDate && snap.detalheDataConsultada) {
          const dayReply = formatDayReply(snap.detalheDataConsultada);
          lastAiReportPayload = { type: "day", data: snap.detalheDataConsultada, text: dayReply };
          appendAiMessage("bot", dayReply);
          speakAiReply(dayReply);
          return;
        }

        if (periodQuery) {
          const periodSummary = buildPeriodDetailedSummary(periodQuery);
          const periodReply = formatPeriodReply(periodSummary);
          lastAiReportPayload = { type: "period", data: periodSummary, text: periodReply };
          appendAiMessage("bot", periodReply);
          speakAiReply(periodReply);
          return;
        }

        const localReply = answerLocallyFromSnapshot(cleanPrompt, snap, specificIsoDate);
        lastAiReportPayload = { type: "general", data: snap, text: localReply };
        appendAiMessage("bot", localReply);
        speakAiReply(localReply);
      }

      function openInternalAiModal() {
        const snap = buildAppDataSnapshot();
        if ($("aiContextInfo")) {
          $("aiContextInfo").textContent = `Recorte: ${snap.periodoSelecionado} · ${snap.totalLancamentosCadastrados} lançamento(s) cadastrado(s) · Riqueza: ${brl(snap.riquezaLiquida)}`;
        }
        if (!$("aiMessages")?.children.length) {
          appendAiMessage(
            "bot",
            `Olá! Posso consultar seus dados cadastrados (${snap.totalLancamentosCadastrados} lançamento(s) · Recorte: ${snap.periodoSelecionado}) e também fazer cadastros por voz ou texto. Diga "Quero fazer um cadastro" ou fale direto, ex.: "Ação PETR4 compra 10 por 35,50" ou "Saída mercado 120,00".`
          );
        }
        $("internalAiModal")?.classList.add("open");
        setTimeout(() => $("aiChatInput")?.focus(), 40);
      }

      function closeInternalAiModal() {
        $("internalAiModal")?.classList.remove("open");
      }

      $("btnOpenInternalAi")?.addEventListener("click", openInternalAiModal);
      $("btnSideInternalAi")?.addEventListener("click", () => {
        closeMobileDrawer();
        openInternalAiModal();
      });
      $("btnCloseInternalAi")?.addEventListener("click", closeInternalAiModal);
      $("internalAiModal")?.addEventListener("click", (e) => {
        if (e.target === $("internalAiModal")) closeInternalAiModal();
      });

      $("btnClearAiChat")?.addEventListener("click", () => {
        aiHistory = [];
        if ($("aiMessages")) $("aiMessages").innerHTML = "";
        const snap = buildAppDataSnapshot();
        appendAiMessage("bot", `Conversa reiniciada. Base atual: ${snap.totalLancamentosCadastrados} lançamento(s) (${snap.periodoSelecionado}).`);
      });

      $("aiQuickChips")?.addEventListener("click", (e) => {
        const chip = e.target.closest("button[data-ai-prompt]");
        if (!chip) return;
        askInternalAi(chip.dataset.aiPrompt);
      });

      $("aiChatForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = $("aiChatInput");
        const val = input?.value || "";
        if (!val.trim()) return;
        input.value = "";
        askInternalAi(val);
      });

      // =====================================================================
      // PERGUNTA POR ÁUDIO NA IA INTERNA (Web Speech API - pt-BR)
      // =====================================================================
      const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition || null;
      let aiRecognition = null;
      let isRecordingAiVoice = false;
      let aiVoiceMaxTimer = null;
      let aiVoiceSilenceTimer = null;

      function setVoiceStatus(msg) {
        if ($("aiVoiceStatus")) $("aiVoiceStatus").textContent = msg || "";
      }

      function stopAiVoiceRecording(submitNow = false) {
        clearTimeout(aiVoiceMaxTimer);
        clearTimeout(aiVoiceSilenceTimer);
        aiVoiceMaxTimer = null;
        aiVoiceSilenceTimer = null;

        const wasRecording = isRecordingAiVoice;
        isRecordingAiVoice = false;

        const voiceBtn = $("btnVoiceAiInput");
        if (voiceBtn) {
          voiceBtn.textContent = "🎤";
          voiceBtn.style.borderColor = "";
          voiceBtn.style.background = "";
        }

        const spoken = ($("aiChatInput")?.value || "").trim();
        try {
          aiRecognition?.stop();
        } catch {}

        if (submitNow && wasRecording && spoken) {
          setVoiceStatus(`Áudio capturado: "${spoken}"`);
          if ($("aiChatInput")) $("aiChatInput").value = "";
          askInternalAi(spoken);
        }
      }

      function toggleAiVoiceRecording() {
        if (!SpeechRecognitionCtor) {
          setVoiceStatus("Seu navegador não suporta reconhecimento de voz. Use a digitação normalmente.");
          return toast("Reconhecimento de voz não disponível neste navegador.");
        }

        if (isRecordingAiVoice) {
          stopAiVoiceRecording(true);
          return;
        }

        try {
          aiRecognition = new SpeechRecognitionCtor();
          aiRecognition.lang = "pt-BR";
          aiRecognition.continuous = true;
          aiRecognition.interimResults = true;
          aiRecognition.maxAlternatives = 1;

          let finalTranscript = "";
          isRecordingAiVoice = true;
          const voiceBtn = $("btnVoiceAiInput");
          if (voiceBtn) {
            voiceBtn.textContent = "⏹";
            voiceBtn.style.borderColor = "var(--logo)";
            voiceBtn.style.background = "rgba(22, 214, 107, 0.16)";
          }
          setVoiceStatus("Ouvindo (até 20s)... fale pausadamente e clique em ⏹ quando terminar.");

          const armSilenceSubmit = () => {
            clearTimeout(aiVoiceSilenceTimer);
            aiVoiceSilenceTimer = setTimeout(() => {
              if (isRecordingAiVoice) {
                stopAiVoiceRecording(true);
              }
            }, 3500);
          };

          aiVoiceMaxTimer = setTimeout(() => {
            if (isRecordingAiVoice) {
              stopAiVoiceRecording(true);
            }
          }, 20000);

          aiRecognition.onresult = (event) => {
            let interim = "";
            for (let i = event.resultIndex; i < event.results.length; i++) {
              const transcript = event.results[i][0]?.transcript || "";
              if (event.results[i].isFinal) {
                finalTranscript += `${transcript} `;
              } else {
                interim += transcript;
              }
            }
            const combined = `${finalTranscript}${interim}`.trim();
            if ($("aiChatInput")) $("aiChatInput").value = combined;
            if (combined) armSilenceSubmit();
          };

          aiRecognition.onerror = (event) => {
            if (event.error === "no-speech" && isRecordingAiVoice) return;
            stopAiVoiceRecording(false);
            if (event.error === "not-allowed" || event.error === "service-not-allowed") {
              setVoiceStatus("Permissão do microfone negada. Libere o microfone no navegador para perguntar por áudio.");
            } else {
              setVoiceStatus("Não foi possível capturar o áudio. Tente novamente ou digite sua pergunta.");
            }
          };

          aiRecognition.onend = () => {
            if (isRecordingAiVoice) {
              try {
                aiRecognition.start();
                return;
              } catch {}
            }
            const spoken = ($("aiChatInput")?.value || finalTranscript || "").trim();
            if (spoken && !isRecordingAiVoice) {
              setVoiceStatus(`Áudio transcrito: "${spoken}"`);
              if ($("aiChatInput")) $("aiChatInput").value = "";
              askInternalAi(spoken);
            } else {
              setVoiceStatus("");
            }
          };

          aiRecognition.start();
        } catch {
          stopAiVoiceRecording(false);
          setVoiceStatus("Não foi possível iniciar o microfone neste dispositivo.");
        }
      }

      $("btnVoiceAiInput")?.addEventListener("click", toggleAiVoiceRecording);
      $("btnCloseInternalAi")?.addEventListener("click", () => stopAiVoiceRecording(false));
      $("btnClearAiChat")?.addEventListener("click", () => {
        stopAiVoiceRecording(false);
        setVoiceStatus("");
      });

      $("fData").value = today();
      load();
      render();
      window.PwaHelper.init();
      // Ponte somente de leitura para o módulo de Performance.
      // O módulo usa esta fonte para refletir automaticamente os lançamentos Clear.
      window.__getFinanceRows = () => state.rows;
      window.__setRouteAndSection = setRouteAndSection;
    })();
