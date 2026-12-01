    // =========================================================================
    // MÓDULO INTEGRADO 03 · PERFORMANCE
    // =========================================================================
    window.PerfModule = (() => {
      const KEY_TRADES = "term_perf_trades_v3";
      const KEY_LEDGER = "term_perf_ledger_v1";

      let trades = [];
      let ledger = [];
      let undoStack = [];
      let chartMode = "equity";
      let chartIncludeExternal = false;
      let chartInstance = null;
      let previewBatch = [];
      let editingTradeId = null;
      let perfSortField = "dateKey";
      let perfSortAsc = true;
      let perfNoteTab = "NOTA_1";
      let perfSubFilter = "ALL";
      const KEY_FULL_NOTA1 = "term_perf_full_nota1_v1";
      const KEY_FULL_NOTA2 = "term_perf_full_nota2_v1";
      let fullNota1Rows = [];
      let fullNota2Rows = [];
      const FULL_NOTA1_HEADERS = ["Data do pregão","Nr. nota","Q","Negociação","C/V","Tipo Mercado","Prazo","Especificação do Título","Obs. (*)","Quantidade","Preço / Ajuste","Valor Operação / Ajuste","D/C","Debêntures","Vendas à Vista","Compras à Vista","Opções - Compra","Opções - Venda","Operações a Termo","Valor da P.E.R. C/ Título Públ. (V.Nom.)","Valor das Operações","IRRF Day Trade: Base","IRRF Day Trade: Projeção","Valor Líquido das Operações","D/C (Valor Líquido)","Taxa de Liquidação","D/C (Taxa Liquidação)","Taxa de Registro","D/C (Taxa Registro)","Total CBLC","D/C (Total CBLC)","Taxa de Termo / Opções","D/C (Taxa Termo/Opções)","Taxa A.N.A.","D/C (Taxa A.N.A.)","Emolumentos","D/C (Emolumentos)","Taxa de Transfe. de Ativos","D/C (Transfe. Ativos)","Total Bovespa / Soma","D/C (Total Bovespa)","Taxa Operacional","D/C (Taxa Operacional)","Execução","D/C (Execução)","Taxa de Custódia","D/C (Custódia)","Impostos","D/C (Impostos)","IRRF S / Operações (Base / Projeção)","D/C (IRRF Operações)","Outros","D/C (Outros)","Total Custos / Despesas","D/C (Total Custos)","Líquido para D+2","D/C (Líquido)"];
      const FULL_NOTA2_HEADERS = ["Data","N° Nota","C/V","Mercadoria","Vencimento","Quantidade","Preço/Ajuste","Tipo Negócio","Vlr de Operação/Ajuste","D/C (Operação)","Taxa Operacional","Venda Disponível","Compra Disponível","Venda Opções","Compra Opções","Valor dos Negócios","D/C (Negócios)","IRRF","IRRF Day Trade (PROJ.)","Taxa Operacional (Custos)","Taxa Registro","Taxa BM&F (EMOL + F.GAR)","D/C (BM&F)","+Outros Custos","Impostos","Ajuste de Posição","D/C (Ajuste Posição)","Ajuste Day Trade","D/C (Ajuste Day Trade)","Total de Custos Operacionais","D/C (Custos)","Outros","IRRF Operacional","Total Conta Investimento","Total Conta Normal","D/C (Contas)","Total Líquido (#)","D/C (Total #)","Total Líquido da nota","D/C (Total Nota)"];

      const $p = (id) => document.getElementById(id);
      const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
      const fmtBRL = (v) => {
        const n = Number.isFinite(Number(v)) ? Number(v) : 0;
        const abs = Math.abs(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return n < 0 ? `-R$ ${abs}` : `R$ ${abs}`;
      };
      const fmtNum = (v, d = 2) => (Number.isFinite(Number(v)) ? Number(v) : 0).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
      const fmtDateBR = (iso) => (iso && iso.split("-").length === 3 ? iso.split("-").reverse().join("/") : (iso || "-"));
      const todayISO = () => new Date().toISOString().slice(0, 10);

      function parseNumBR(val) {
        if (typeof val === "number") return Number.isFinite(val) ? val : NaN;
        let s = String(val ?? "").trim();
        if (!s) return NaN;
        let neg = false;
        if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1).trim(); }
        if (s.startsWith("-")) { neg = true; s = s.slice(1).trim(); }
        else if (s.startsWith("+")) { s = s.slice(1).trim(); }
        s = s.replace(/R\$|\s/gi, "");
        if (s.includes(",") && s.includes(".")) {
          s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
        } else if (s.includes(",")) {
          s = s.replace(",", ".");
        }
        const n = Number(s);
        return Number.isFinite(n) ? (neg ? -Math.abs(n) : n) : NaN;
      }

      function normDate(raw) {
        const s = String(raw || "").trim();
        const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
        if (br) return `${br[3]}-${br[2]}-${br[1]}`;
        const iso = s.match(/^(\d{4}-\d{2}-\d{2})/);
        if (iso) return iso[1];
        return todayISO();
      }

      function save() {
        try {
          localStorage.setItem(KEY_TRADES, JSON.stringify(trades));
          localStorage.setItem(KEY_LEDGER, JSON.stringify(ledger));
        } catch {}
      }

      function saveFullNotes() {
        try {
          localStorage.setItem(KEY_FULL_NOTA1, JSON.stringify(fullNota1Rows));
          localStorage.setItem(KEY_FULL_NOTA2, JSON.stringify(fullNota2Rows));
        } catch {}
      }

      function splitFullNoteLine(line) {
        const sep = line.includes("\t") ? "\t" : (line.includes(";") ? ";" : (line.includes("|") ? "|" : ","));
        return line.split(sep).map((cell) => String(cell ?? "").trim());
      }

      function parseFullNoteText(text, expectedHeaders) {
        const lines = String(text || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
        if (!lines.length) return { headers: expectedHeaders.slice(), rows: [] };
        const first = splitFullNoteLine(lines[0]);
        const looksHeader = first.some((cell) => /data|nota|mercadoria|negocia|liquido|custos|operacao/i.test(cell));
        const headers = looksHeader ? first : expectedHeaders.slice();
        const dataLines = looksHeader ? lines.slice(1) : lines;
        const rows = dataLines.map((line) => {
          const cells = splitFullNoteLine(line);
          return headers.map((_, index) => cells[index] ?? "");
        }).filter((row) => row.some((cell) => String(cell).trim() !== ""));
        return { headers, rows };
      }

      function escFullNote(value) {
        return String(value ?? "").replace(/[&<>"']/g, (ch) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "'":"&#39;"}[ch]));
      }

      function renderFullNoteTable(kind) {
        const isOne = kind === "NOTA_1";
        const headers = isOne ? FULL_NOTA1_HEADERS : FULL_NOTA2_HEADERS;
        const rows = isOne ? fullNota1Rows : fullNota2Rows;
        const thead = $p(isOne ? "fullNota1Thead" : "fullNota2Thead");
        const tbody = $p(isOne ? "fullNota1Tbody" : "fullNota2Tbody");
        if (!thead || !tbody) return;
        thead.innerHTML = `<tr>${headers.map((header) => `<th>${escFullNote(header)}</th>`).join("")}</tr>`;
        tbody.innerHTML = rows.length ? rows.map((row) => `<tr>${headers.map((_, i) => `<td>${escFullNote(row[i])}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${headers.length}" style="text-align:center;padding:20px;color:var(--muted)">Nenhuma operação completa importada.</td></tr>`;
        const status = $p(isOne ? "fullNota1Status" : "fullNota2Status");
        if (status) status.textContent = `${rows.length} linha(s) preservada(s) · ${headers.length} campos`;
        const count = $p("perfFullNotesCount");
        if (count) count.textContent = `Nota 1: ${fullNota1Rows.length} · Nota 2: ${fullNota2Rows.length}`;
      }

      function exportFullNotes(kind) {
        const isOne = kind === "NOTA_1";
        const headers = isOne ? FULL_NOTA1_HEADERS : FULL_NOTA2_HEADERS;
        const rows = isOne ? fullNota1Rows : fullNota2Rows;
        if (!rows.length) return toast("Não há dados completos para exportar.");
        const text = [headers, ...rows].map((row) => row.map((cell) => String(cell ?? "").replace(/\t/g, " ")).join("\t")).join("\n");
        const blob = new Blob(["\uFEFF" + text], { type: "text/tab-separated-values;charset=utf-8" });
        const url = URL.createObjectURL(blob); const a = document.createElement("a");
        a.href = url; a.download = `${isOne ? "nota-1-acoes" : "nota-2-futuros"}-operacoes.tsv`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      }

      function importFullNotes(kind) {
        const isOne = kind === "NOTA_1";
        const input = $p(isOne ? "fullNota1Input" : "fullNota2Input");
        const expected = isOne ? FULL_NOTA1_HEADERS : FULL_NOTA2_HEADERS;
        const parsed = parseFullNoteText(input?.value || "", expected);
        if (!parsed.rows.length) return toast("Cole primeiro o cabeçalho e pelo menos uma linha da nota.");
        if (isOne) fullNota1Rows = [...fullNota1Rows, ...parsed.rows]; else fullNota2Rows = [...fullNota2Rows, ...parsed.rows];
        saveFullNotes(); renderFullNoteTable(kind); if (input) input.value = "";
        toast(`${isOne ? "Nota 1" : "Nota 2"}: ${parsed.rows.length} linha(s) importada(s).`);
      }

      function load() {
        try {
          const t = JSON.parse(localStorage.getItem(KEY_TRADES) || "[]");
          trades = Array.isArray(t) ? t : [];
        } catch { trades = []; }
        // Corrige registros Clear de ações salvos por versões anteriores que
        // rateavam um falso custo por operação, mas cuja nota preservada confirma
        // Taxa Operacional e Outros zerados. Linhas sem essa prova ficam intactas.
        trades.forEach((trade) => {
          const camposNota = trade?.camposNota;
          const taxaOpNota = camposNota?.taxaOperacional?.valor;
          const outrosNota = camposNota?.outros?.valor;
          if (String(trade?.notaFormato || "").toUpperCase() !== "NOTA_1") return;
          if (taxaOpNota === null || taxaOpNota === undefined || outrosNota === null || outrosNota === undefined) return;
          if (!Number.isFinite(Number(taxaOpNota)) || !Number.isFinite(Number(outrosNota))) return;
          if (Math.abs(Number(taxaOpNota)) > 0 || Math.abs(Number(outrosNota)) > 0) return;
          if (Math.abs(Number(trade.operationalFee) || 0) > 0) trade.operationalFee = 0;
        });
        try {
          const l = JSON.parse(localStorage.getItem(KEY_LEDGER) || "[]");
          ledger = Array.isArray(l) ? l : [];
        } catch { ledger = []; }
        try {
          const n1 = JSON.parse(localStorage.getItem(KEY_FULL_NOTA1) || "[]");
          fullNota1Rows = Array.isArray(n1) ? n1 : [];
        } catch { fullNota1Rows = []; }
        try {
          const n2 = JSON.parse(localStorage.getItem(KEY_FULL_NOTA2) || "[]");
          fullNota2Rows = Array.isArray(n2) ? n2 : [];
        } catch { fullNota2Rows = []; }

        // Recalcula as operações salvas para aplicar a regra atual de sinal e
        // custos antes de reconstruir os lançamentos derivados do Extrato.
        allocateNoteSettlementAcrossTrades(trades);
        trades.forEach((trade) => syncTradeToLedger(trade));
        try {
          localStorage.setItem(KEY_TRADES, JSON.stringify(trades));
          localStorage.setItem(KEY_LEDGER, JSON.stringify(ledger));
        } catch {}
      }

      function syncFinanceRows(financeRows) {
        const rows = Array.isArray(financeRows) ? financeRows : [];
        const clearRows = rows.filter((row) => {
          const destination = String(row.grupo || "").trim().toLowerCase();
          const realized = row.status === "Recebido" || row.status === "Pago";
          return destination === "clear" && realized;
        });
        const linkedPrefix = "led_cf_";
        const manualAndTradeRows = ledger.filter((item) => !String(item.id || "").startsWith(linkedPrefix));
        const linkedRows = clearRows.map((row) => {
          // No Controle Financeiro o dinheiro sai da conta corrente para a Clear
          // (Saída), mas entra na conta de Performance. O inverso vale para Entrada.
          const value = Math.abs(Number(row.entrada || row.saida) || 0);
          const isContribution = row.categoria === "Saída";
          return {
            id: `${linkedPrefix}${row.id}`,
            source: "controle-financeiro",
            sourceRowId: row.id,
            dateKey: normDate(row.data),
            kind: isContribution ? "APORTE" : "RETIRADA",
            isExternal: true,
            ref: "Clear",
            description: `${isContribution ? "Aporte" : "Retirada"} Clear — ${row.descricao || "Lançamento financeiro"}`,
            amount: r2(isContribution ? value : -value)
          };
        });
        const nextLedger = [...manualAndTradeRows, ...linkedRows];
        const before = JSON.stringify(ledger);
        ledger = nextLedger;
        const changed = before !== JSON.stringify(ledger);
        if (changed) {
          try { localStorage.setItem(KEY_LEDGER, JSON.stringify(ledger)); } catch {}
          render();
        }
        return { changed, linkedCount: linkedRows.length };
      }

      function pushUndo() {
        undoStack.push(JSON.stringify({ trades, ledger }));
        if (undoStack.length > 30) undoStack.shift();
        if ($p("btnPerfUndo")) $p("btnPerfUndo").disabled = undoStack.length === 0;
      }

      function undo() {
        const snap = undoStack.pop();
        if (!snap) return;
        const parsed = JSON.parse(snap);
        trades = parsed.trades || [];
        ledger = parsed.ledger || [];
        save();
        render();
        if ($p("btnPerfUndo")) $p("btnPerfUndo").disabled = undoStack.length === 0;
      }

      function normalizeTrade(raw) {
        const dateKey = normDate(raw.dateKey || raw.openDt);
        const noteNumber = String(raw.noteNumber || "").trim();
        const asset = String(raw.asset || "GRND3").trim().toUpperCase();
        const qty = Math.max(0.0001, Number(raw.qty) || 1);
        const buyPrice = raw.buyPrice !== null && raw.buyPrice !== "" && !Number.isNaN(Number(raw.buyPrice)) && Number(raw.buyPrice) > 0
          ? Number(raw.buyPrice)
          : null;
        const sellPrice = raw.sellPrice !== null && raw.sellPrice !== "" && !Number.isNaN(Number(raw.sellPrice)) && Number(raw.sellPrice) > 0
          ? Number(raw.sellPrice)
          : null;

        let side = String(raw.side || "").toUpperCase().startsWith("V") ? "V" : "C";
        if (sellPrice !== null && buyPrice === null) side = "V";
        else if (buyPrice !== null && sellPrice === null) side = "C";
        const rawDc = String(raw.dc || "").trim().toUpperCase();
        const dc = rawDc === "C" || rawDc === "D" ? rawDc : (side === "V" ? "C" : "D");

        const modality = raw.modality || (sellPrice && buyPrice ? "DAY_TRADE" : "SWING_TRADE");
        const isDayTrade = modality === "DAY_TRADE";
        const hasSale = side === "V" || sellPrice !== null;
        const isRealized = Boolean(raw.isRealized) || isDayTrade || hasSale;

        let grossAbs = 0;
        if (side === "V" && sellPrice !== null) grossAbs = r2(sellPrice * qty);
        else if (buyPrice !== null) grossAbs = r2(buyPrice * qty);
        else if (sellPrice !== null) grossAbs = r2(sellPrice * qty);
        else if (raw.gross !== undefined && raw.gross !== "" && !Number.isNaN(Number(raw.gross))) grossAbs = r2(Math.abs(Number(raw.gross)));

        const settlement = r2(-Math.abs(Number(raw.settlement) || 0));
        const emolAbs = r2(Math.abs(Number(raw.emol) || 0));
        const bmfAbs = r2(Math.abs(Number(raw.bmf) || 0));
        const regAbs = r2(Math.abs(Number(raw.reg) || 0));
        const bmfFgarFee = r2(Math.abs(Number(raw.bmfFgarFee) || 0) || (emolAbs + bmfAbs + regAbs));
        const operationalFee = r2(Math.abs(Number(raw.operationalFee) || 0));
        const irrf1 = r2(Math.abs(Number(raw.irrf1) || 0));
        const irProj = r2(Math.abs(Number(raw.irrfDayTradeProj ?? raw.irProj ?? raw.ir) || 0));
        const impostos = r2(Math.abs(Number(raw.impostos) || 0));
        const irrfDayTradeProj = r2(Math.abs(Number(raw.irrfDayTradeProj) || 0));
        const irrfDayTradeBase = r2(Math.abs(Number(raw.irrfDayTradeBase) || 0));
        const irrfDayTradeBaseDc = String(raw.irrfDayTradeBaseDc || "").toUpperCase();

        // Campos oficiais da nota: ficam preservados separadamente do valor
        // operacional usado no saldo. Isso evita transformar o Total Líquido
        // (#) em um segundo lançamento quando a nota tem várias operações.
        const notaFormato = String(raw.notaFormato || (isDayTrade && /^(WDO|WIN|BIT)\b/i.test(asset) ? "NOTA_2" : "NOTA_1")).toUpperCase();
        const camposNota = raw.camposNota && typeof raw.camposNota === "object" ? raw.camposNota : {};
        const totalLiquidoHash = Number.isFinite(Number(raw.totalLiquidoHash)) ? r2(Number(raw.totalLiquidoHash)) : null;
        const totalLiquidoNotaOficial = Number.isFinite(Number(raw.totalLiquidoNotaOficial)) ? r2(Number(raw.totalLiquidoNotaOficial)) : null;
        const totalCustosOperacionaisOficial = Number.isFinite(Number(raw.totalCustosOperacionaisOficial)) ? r2(Number(raw.totalCustosOperacionaisOficial)) : null;
        const totalLiquidoHashDc = String(raw.totalLiquidoHashDc || "").toUpperCase();
        const totalLiquidoNotaDc = String(raw.totalLiquidoNotaDc || "").toUpperCase();
        const totalCustosOperacionaisDc = String(raw.totalCustosOperacionaisDc || "").toUpperCase();

        const feesTotal = r2(Math.abs(settlement) + bmfFgarFee + operationalFee);
        // IRRF projetado é informativo/fiscal e não é débito liquidado da nota.
        // Só taxas efetivamente lançadas na nota entram no caixa operacional.
        const taxesTotal = r2(irrf1 + impostos);
        const costsTotal = r2(feesTotal + taxesTotal);

        // Compra representa saída de caixa; venda representa entrada. O valor
        // líquido e o valor da nota são o mesmo campo econômico, com sinal.
        // Em day trade, preserva-se o resultado já assinado quando fornecido.
        const rawNet = Number(raw.net);
        const signedGross = isDayTrade && Number.isFinite(rawNet) && rawNet !== 0
          ? r2(rawNet)
          : (side === "V" ? grossAbs : -grossAbs);
        const net = signedGross;
        const notaValor = net;
        // costsTotal é armazenado como positivo; custos reduzem o resultado.
        const dayResult = r2(net - costsTotal);

        return {
          id: raw.id || `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          dateKey,
          noteNumber,
          asset,
          modality,
          isDayTrade,
          isRealized,
          tipoLabel: raw.tipoLabel || (isDayTrade ? "BT" : "ST"),
          side,
          dc,
          qty,
          buyPrice,
          sellPrice,
          gross: net,
          settlement,
          emol: emolAbs,
          bmf: bmfAbs,
          reg: regAbs,
          bmfFgarFee,
          operationalFee,
          irProj,
          irrf1,
          impostos,
          irrfDayTradeProj,
          irrfDayTradeBase,
          irrfDayTradeBaseDc,
          notaFormato,
          camposNota,
          totalLiquidoHash,
          totalLiquidoHashDc,
          totalLiquidoNotaOficial,
          totalLiquidoNotaDc,
          totalCustosOperacionaisOficial,
          totalCustosOperacionaisDc,
          feesTotal,
          taxesTotal,
          costsTotal,
          notaValor,
          net,
          dayResult,
          // Valor efetivo que movimenta a conta. É o Total Líquido da Nota:
          // Valor dos Negócios (com sinal) + custos efetivos (negativos).
          totalLiquidoNota: dayResult,
          cashAmount: dayResult,
          notes: raw.notes || (noteNumber ? `Nota ${noteNumber}` : asset)
        };
      }

      function allocateNoteSettlementAcrossTrades(tradeList) {
        const list = Array.isArray(tradeList) ? tradeList : [];
        const groups = new Map();

        list.forEach((t, idx) => {
          const noteKey = t.noteNumber
            ? `${t.dateKey}__${String(t.noteNumber).trim()}`
            : `${t.dateKey}__SINGLE_${t.id || idx}`;
          if (!groups.has(noteKey)) groups.set(noteKey, []);
          groups.get(noteKey).push(t);
        });

        groups.forEach((groupOps) => {
          const opsCount = groupOps.length;
          if (!opsCount) return;

          const settlementValues = groupOps
            .map((op) => r2(Math.abs(Number(op.settlement) || 0)))
            .filter((value) => value > 0);
          const existingCostValues = groupOps
            .map((op) => r2(Math.abs(Number(op.costsTotal) || 0)))
            .filter((value) => value > 0);
          // A tabela resumida recebe a taxa já associada à operação. Portanto,
          // quatro linhas com R$ 0,01 representam quatro centavos e não um
          // único total a ser dividido novamente.
          const hasExplicitSettlement = settlementValues.length > 0;
          let totalNoteSettlement = r2(settlementValues.reduce((sumFee, value) => r2(sumFee + value), 0));
          // Migração de versões antigas: se a taxa foi perdida, mas o custo
          // total já está gravado, preserva esse valor em vez de zerar a nota.
          if (!settlementValues.length && existingCostValues.length) {
            totalNoteSettlement = r2(existingCostValues.reduce((sumFee, value) => r2(sumFee + value), 0));
          }
          const fallbackPerOpSettlementAbs = r2(totalNoteSettlement / opsCount);

          groupOps.forEach((op) => {
            const hasSell = op.sellPrice !== null && op.sellPrice !== undefined && Number(op.sellPrice) > 0;
            const hasBuy = op.buyPrice !== null && op.buyPrice !== undefined && Number(op.buyPrice) > 0;
            if (hasSell && !hasBuy) op.side = "V";
            else if (hasBuy && !hasSell) op.side = "C";
            op.dc = (String(op.dc || "").toUpperCase() === "C" || String(op.dc || "").toUpperCase() === "D")
              ? String(op.dc).toUpperCase()
              : (op.side === "V" ? "C" : "D");

            const opGrossAbs = hasSell && op.side === "V"
              ? r2(Number(op.sellPrice) * Number(op.qty || 1))
              : (hasBuy
                ? r2(Number(op.buyPrice) * Number(op.qty || 1))
                : (hasSell ? r2(Number(op.sellPrice) * Number(op.qty || 1)) : r2(Math.abs(Number(op.gross) || 0))));
            const opGross = op.isDayTrade && Number.isFinite(Number(op.net)) && Number(op.net) !== 0
              ? r2(Number(op.net))
              : (op.side === "V" ? opGrossAbs : -opGrossAbs);

            op.gross = opGross;
            const explicitSettlementAbs = Math.abs(Number(op.settlement) || 0);
            const settlementAbs = hasExplicitSettlement ? explicitSettlementAbs : fallbackPerOpSettlementAbs;
            op.settlement = r2(-settlementAbs);
            op.feesTotal = r2(settlementAbs + (Number(op.bmfFgarFee) || 0) + (Number(op.operationalFee) || 0));
            // Só IRRF efetivo e impostos lançados entram no custo.
            op.taxesTotal = r2(Math.abs(Number(op.irrf1) || 0) + Math.abs(Number(op.impostos) || 0));
            op.costsTotal = r2(op.feesTotal + op.taxesTotal);
            op.notaValor = r2(opGross);
            op.net = r2(opGross);
            op.dayResult = r2(op.net - op.costsTotal);
            op.totalLiquidoNota = op.dayResult;
            op.cashAmount = op.dayResult;
          });
        });

        return list;
      }

      function syncTradeToLedger(t) {
        const ledgerId = `led_from_${t.id}`;
        const existingIdx = ledger.findIndex((l) => l.id === ledgerId);
        // A liquidação precisa refletir o caixa efetivo da operação, incluindo
        // taxa de liquidação, emolumentos, registro, taxa operacional e IRRF.
        // Calculamos sempre a partir dos campos-base para não reutilizar um
        // dayResult antigo salvo no localStorage:
        // O lançamento é exatamente o Total Líquido da Nota da operação:
        // Valor dos Negócios com sinal + custos efetivos com sinal.
        const amount = Number.isFinite(Number(t.cashAmount))
          ? r2(Number(t.cashAmount))
          : r2((Number(t.net) || 0) - Math.abs(Number(t.costsTotal) || 0));
        const desc = `${t.isDayTrade ? "Day Trade" : "Operação"} ${t.asset} (${t.qty}x)${t.noteNumber ? ` - Nota ${t.noteNumber}` : ""}`;
        const item = {
          id: ledgerId,
          dateKey: t.dateKey,
          kind: t.isDayTrade ? "AJUSTE" : "LIQUIDACAO",
          isExternal: false,
          ref: t.noteNumber || "",
          description: desc,
          amount: r2(amount)
        };
        if (existingIdx >= 0) ledger[existingIdx] = item;
        else ledger.push(item);
      }

      function computeMetrics() {
        const assetFilter = $p("perfFilterAsset")?.value || "ALL";
        const modFilter = $p("perfFilterModality")?.value || "ALL";
        const dtOnly = Boolean($p("perfFilterDayTrade")?.checked);
        const q = ($p("perfOpsSearch")?.value || "").trim().toLowerCase();
        const isFuturesAsset = (asset) => /^(WDO|WIN|BIT)/i.test(String(asset || "").trim());

        const filteredTrades = trades.filter((t) => {
          if (perfNoteTab === "NOTA_2" && !isFuturesAsset(t.asset)) return false;
          if (perfNoteTab === "NOTA_1" && isFuturesAsset(t.asset)) return false;
          if (["WDO", "WIN", "BIT"].includes(perfSubFilter) && !String(t.asset || "").toUpperCase().startsWith(perfSubFilter)) return false;
          if (perfSubFilter === "SWING_TRADE" && t.modality !== "SWING_TRADE") return false;
          if (perfSubFilter === "DAY_TRADE" && t.modality !== "DAY_TRADE") return false;
          if (assetFilter !== "ALL" && t.asset !== assetFilter) return false;
          if (dtOnly && !t.isDayTrade) return false;
          if (modFilter !== "ALL" && t.modality !== modFilter) return false;
          if (q && !`${t.asset} ${t.noteNumber} ${t.dateKey} ${t.notes}`.toLowerCase().includes(q)) return false;
          return true;
        });

        const getPerfSortVal = (t, field) => {
          if (field === "emol" || field === "bmf" || field === "reg") {
            return field === "emol" ? (Number(t.bmfFgarFee) || 0) : 0;
          }
          if (["qty", "buyPrice", "sellPrice", "gross", "settlement", "notaValor", "operationalFee", "irProj", "irrf1", "impostos", "costsTotal", "net", "dayResult"].includes(field)) {
            return Number(t[field]) || 0;
          }
          return String(t[field] ?? "");
        };

        const dir = perfSortAsc ? 1 : -1;
        filteredTrades.sort((a, b) => {
          const va = getPerfSortVal(a, perfSortField);
          const vb = getPerfSortVal(b, perfSortField);
          if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
          return String(va).localeCompare(String(vb), "pt-BR", { numeric: true }) * dir;
        });

        // O resultado oficial é diário: compra é saída (negativa), venda é entrada
        // (positiva). Os custos continuam sendo somados uma única vez por operação
        // importada, inclusive quando várias operações pertencem à mesma nota.
        const costByNote = new Map();
        const dayGroups = new Map();
        filteredTrades.forEach((t) => {
          const noteKey = t.noteNumber ? `${t.dateKey}__${String(t.noteNumber).trim()}` : `__OP_${t.id}`;
          const opCost = r2(Math.abs(Number(t.costsTotal) || 0));
          costByNote.set(noteKey, r2((costByNote.get(noteKey) || 0) + opCost));

          const day = dayGroups.get(t.dateKey) || { dateKey: t.dateKey, gross: 0, net: 0, noteKeys: new Set() };
          const operationGross = r2(Math.abs(Number(t.gross) || 0));
          day.gross = r2(day.gross + (t.side === "V" ? operationGross : -operationGross));
          const totalLiquidoNota = Number.isFinite(Number(t.cashAmount))
            ? r2(Number(t.cashAmount))
            : r2((Number(t.net) || 0) - opCost);
          day.net = r2(day.net + totalLiquidoNota);
          day.noteKeys.add(noteKey);
          dayGroups.set(t.dateKey, day);
        });

        const dailyResults = Array.from(dayGroups.values()).map((day) => {
          const costs = r2(Array.from(day.noteKeys).reduce((sum, noteKey) => r2(sum + (costByNote.get(noteKey) || 0)), 0));
          return { ...day, costs, net: r2(day.net) };
        }).sort((a, b) => a.dateKey.localeCompare(b.dateKey));

        const costsTotal = r2(dailyResults.reduce((sum, day) => r2(sum + day.costs), 0));
        const feesTotal = r2(filteredTrades.reduce((s, t) => r2(s + (Number(t.feesTotal) || 0)), 0));
        const taxesTotal = r2(filteredTrades.reduce((s, t) => r2(s + (Number(t.taxesTotal) || 0)), 0));
        const grossProfit = r2(dailyResults.filter((day) => day.gross > 0).reduce((s, day) => s + day.gross, 0));
        const grossLoss = r2(dailyResults.filter((day) => day.gross < 0).reduce((s, day) => s + day.gross, 0));
        const grossTotal = r2(grossProfit + grossLoss);
        const netTotal = r2(dailyResults.reduce((sum, day) => r2(sum + day.net), 0));

        const profitFactor = Math.abs(grossLoss) > 0 ? r2(grossProfit / Math.abs(grossLoss)) : (grossProfit > 0 ? Infinity : 0);
        const netVals = dailyResults.map((day) => day.net);
        const winners = netVals.filter((v) => v > 0);
        const losers = netVals.filter((v) => v < 0);
        const flats = netVals.filter((v) => v === 0);

        const winCount = winners.length;
        const lossCount = losers.length;
        const flatCount = flats.length;
        const winRate = dailyResults.length > 0 ? r2((winCount / dailyResults.length) * 100) : 0;

        const avgTrade = dailyResults.length > 0 ? r2(netTotal / dailyResults.length) : 0;
        const avgWin = winCount > 0 ? r2(winners.reduce((s, v) => s + v, 0) / winCount) : 0;
        const avgLoss = lossCount > 0 ? r2(losers.reduce((s, v) => s + v, 0) / lossCount) : 0;
        const payoff = avgLoss < 0 && winCount > 0 ? r2(avgWin / Math.abs(avgLoss)) : (avgWin > 0 && avgLoss === 0 ? Infinity : 0);
        const era = avgLoss < 0 ? r2(avgTrade / Math.abs(avgLoss)) : 0;
        const maxWin = winCount > 0 ? Math.max(...winners) : 0;
        const maxLoss = lossCount > 0 ? Math.min(...losers) : 0;

        let wRun = 0, lRun = 0, maxWinStreak = 0, maxLossStreak = 0;
        netVals.forEach((v) => {
          if (v > 0) { wRun++; lRun = 0; if (wRun > maxWinStreak) maxWinStreak = wRun; }
          else if (v < 0) { lRun++; wRun = 0; if (lRun > maxLossStreak) maxLossStreak = lRun; }
          else { wRun = 0; lRun = 0; }
        });

        const tradingDays = dailyResults.length;
        const avgPerDay = tradingDays > 0 ? r2(netTotal / tradingDays) : 0;

        let creditsSum = 0, debitsSum = 0, externalFlowSum = 0;
        const sortedLedger = [...ledger]
          .sort((a, b) => String(a.dateKey || "").localeCompare(String(b.dateKey || ""))
            || Number(Boolean(b.isExternal)) - Number(Boolean(a.isExternal))
            || String(a.id || "").localeCompare(String(b.id || "")));
        const ledgerRows = [];
        let cumulativeBalance = 0;
        let cursor = 0;
        while (cursor < sortedLedger.length) {
          const dateKey = sortedLedger[cursor].dateKey || "";
          const group = [];
          while (cursor < sortedLedger.length && (sortedLedger[cursor].dateKey || "") === dateKey) {
            group.push(sortedLedger[cursor]);
            cursor += 1;
          }
          group.forEach((item) => {
            const amt = r2(item.amount);
            cumulativeBalance = r2(cumulativeBalance + amt);
            if (amt > 0) creditsSum = r2(creditsSum + amt);
            else if (amt < 0) debitsSum = r2(debitsSum + amt);
            if (item.isExternal) {
              externalFlowSum = r2(externalFlowSum + amt);
            }
            ledgerRows.push({
              ...item,
              amount: amt,
              runningBalance: cumulativeBalance
            });
          });
        }

        // O saldo mostrado na tabela é o fechamento do dia, não o saldo
        // intermediário de cada linha. Assim todas as operações do mesmo
        // pregão exibem o mesmo saldo, mesmo que a tabela seja reordenada.
        const closingBalanceByDate = new Map();
        ledgerRows.forEach((row) => {
          closingBalanceByDate.set(String(row.dateKey || ""), r2(Number(row.runningBalance) || 0));
        });
        const tradeBalances = new Map();
        ledgerRows.forEach((row) => {
          if (String(row.id || "").startsWith("led_from_")) {
            const tradeId = String(row.id).slice("led_from_".length);
            const closingBalance = closingBalanceByDate.get(String(row.dateKey || ""));
            tradeBalances.set(tradeId, Number.isFinite(Number(closingBalance)) ? Number(closingBalance) : row.runningBalance);
          }
        });

        const buildEventSeries = (includeExternal) => {
          let running = 0;
          const firstExternalIndex = sortedLedger.findIndex((item) => item.isExternal);
          // No modo com fluxo externo, o patrimônio começa no primeiro aporte
          // (ou outro crédito/débito externo), e não em operações anteriores
          // que ocorreram antes de o dinheiro entrar na conta.
          const source = includeExternal
            ? (firstExternalIndex >= 0 ? sortedLedger.slice(firstExternalIndex) : sortedLedger)
            : sortedLedger.filter((item) => !item.isExternal);
          const points = source.map((item) => {
            running = r2(running + (Number(item.amount) || 0));
            return { dateLabel: fmtDateBR(item.dateKey), cumNet: running };
          });
          // Sem aporte, a evolução operacional começa no zero. Com fluxo
          // externo, o gráfico começa diretamente no primeiro saldo após o
          // aporte/dividendo/retirada, evitando o trecho artificial 0 → 180.
          return includeExternal
            ? points
            : (points.length ? [{ dateLabel: "Início", cumNet: 0 }, ...points] : points);
        };
        // Cada linha vira um ponto: aporte primeiro no dia, depois as liquidações.
        const series = buildEventSeries(false);
        const seriesWithExternal = buildEventSeries(true);

        return {
          filteredTrades,
          ledgerRows,
          tradeBalances,
          creditsSum,
          debitsSum,
          externalFlowSum,
          // O saldo da conta acompanha todas as movimentações do livro-razão:
          // operações, aportes/retiradas e débitos manuais (ex.: IRRF liquidado).
          accountBalance: r2(cumulativeBalance),
          totalOps: filteredTrades.length,
          netTotal,
          grossTotal,
          grossProfit,
          grossLoss,
          feesTotal,
          taxesTotal,
          costsTotal,
          winCount,
          lossCount,
          flatCount,
          winRate,
          tradingDays,
          avgPerDay,
          profitFactor,
          avgTrade,
          avgWin,
          avgLoss,
          payoff,
          era,
          maxWin,
          maxLoss,
          maxWinStreak,
          maxLossStreak,
          series,
          seriesWithExternal
        };
      }

      function renderChart(m) {
        if (typeof Chart === "undefined") return;
        const canvas = $p("perfMainCanvas");
        if (!canvas || canvas.offsetParent === null) return;
        if (chartInstance) chartInstance.destroy();

        const isLight = document.body.classList.contains("light-theme");
        const gridColor = isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.08)";
        const tickColor = isLight ? "#475569" : "#929ba2";

        if (chartMode === "efficiency") {
          $p("pChartTitle").textContent = "Gráfico de Eficiência";
          $p("pChartDesc").textContent = "Proporção de operações vencedoras, zeradas e perdedoras";
          chartInstance = new Chart(canvas, {
            type: "doughnut",
            data: {
              labels: ["Vencedoras", "Zeradas", "Perdedoras"],
              datasets: [{
                data: [m.winCount, m.flatCount, m.lossCount],
                backgroundColor: ["#16d66b", "#929ba2", "#dc7777"],
                borderWidth: 2
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: "right", labels: { color: tickColor } } }
            }
          });
          return;
        }

        $p("pChartTitle").textContent = chartIncludeExternal
          ? "Gráfico de Patrimônio · Com aporte"
          : "Gráfico de Patrimônio · Sem aporte";
        $p("pChartDesc").textContent = chartIncludeExternal
          ? "Resultado líquido acumulado + Fluxo Externo (TEDs / Transferências)"
          : "Evolução apenas do resultado líquido acumulado das operações";
        const selectedSeries = chartIncludeExternal ? m.seriesWithExternal : m.series;
        const sourceSeries = selectedSeries.length ? selectedSeries : [{ dateLabel: "Início", cumNet: 0 }];
        const labels = [];
        const vals = [];
        sourceSeries.forEach((point, index) => {
          const value = Number(point.cumNet) || 0;
          if (index > 0) {
            const previous = Number(sourceSeries[index - 1].cumNet) || 0;
            if ((previous < 0 && value > 0) || (previous > 0 && value < 0)) {
              // Insere um ponto intermediário no zero para que a cor mude
              // exatamente no cruzamento, e não somente na data seguinte.
              labels.push("Zero");
              vals.push(0);
            }
          }
          labels.push(point.dateLabel);
          vals.push(value);
        });
        const pointColors = vals.map((value) => value > 0 ? "#16d66b" : (value < 0 ? "#dc7777" : "#929ba2"));
        chartInstance = new Chart(canvas, {
          type: "line",
          data: {
            labels,
            datasets: [{
              label: "Patrimônio Acumulado",
              data: vals,
              borderColor: vals.length && vals[vals.length - 1] < 0 ? "#dc7777" : "#16d66b",
              backgroundColor: "rgba(22, 214, 107, 0.14)",
              pointBackgroundColor: pointColors,
              pointBorderColor: pointColors,
              segment: {
                borderColor: (ctx) => {
                  const y0 = Number(ctx.p0?.parsed?.y ?? 0);
                  const y1 = Number(ctx.p1?.parsed?.y ?? 0);
                  return y0 >= 0 && y1 >= 0 ? "#16d66b" : "#dc7777";
                },
                backgroundColor: (ctx) => {
                  const y0 = Number(ctx.p0?.parsed?.y ?? 0);
                  const y1 = Number(ctx.p1?.parsed?.y ?? 0);
                  return y0 >= 0 && y1 >= 0 ? "rgba(22, 214, 107, 0.14)" : "rgba(220, 119, 119, 0.14)";
                }
              },
              fill: true,
              tension: 0.25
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

      function renderOperations(list, balances = new Map()) {
        const cashFlowsByDate = new Map();
        (ledger || []).filter((row) => !String(row.id || "").startsWith("led_from_")).forEach((row) => {
          const dateKey = String(row.dateKey || "");
          cashFlowsByDate.set(dateKey, r2((cashFlowsByDate.get(dateKey) || 0) + (Number(row.amount) || 0)));
        });
        const dynamicBalances = new Map();
        let visibleRunningBalance = 0;
        const appliedFlowDates = new Set();
        const orderedFlowDates = [...cashFlowsByDate.keys()].sort();
        (list || []).forEach((trade) => {
          const tradeDate = String(trade.dateKey || "");
          // Na ordem cronológica, aplicar cada fluxo independente (inclusive
          // IRRF/Ajustes manuais) até a data da operação, uma única vez.
          const flowsToApply = perfSortField === "dateKey" && perfSortAsc
            ? orderedFlowDates.filter((dateKey) => dateKey <= tradeDate && !appliedFlowDates.has(dateKey))
            : (!appliedFlowDates.has(tradeDate) && cashFlowsByDate.has(tradeDate) ? [tradeDate] : []);
          flowsToApply.forEach((dateKey) => {
            visibleRunningBalance = r2(visibleRunningBalance + (cashFlowsByDate.get(dateKey) || 0));
            appliedFlowDates.add(dateKey);
          });
          const operationResult = Number.isFinite(Number(trade.cashAmount))
            ? Number(trade.cashAmount)
            : Number(trade.dayResult ?? trade.net) || 0;
          visibleRunningBalance = r2(visibleRunningBalance + operationResult);
          dynamicBalances.set(String(trade.id), visibleRunningBalance);
        });
        document.querySelectorAll("#perfOpsNoteTabs button[data-perf-note-tab]").forEach((btn) => {
          btn.classList.toggle("btn-accent", btn.dataset.perfNoteTab === perfNoteTab);
        });
        if ($p("perfOpsNoteHint")) {
          $p("perfOpsNoteHint").textContent = perfNoteTab === "NOTA_2"
            ? "Somente Day Trade de futuros: WDO, WIN e BIT"
            : "Swing Trade e Day Trade de ações";
        }
        document.querySelectorAll("#perfOpsThead th[data-perf-sort]").forEach((th) => {
          const isCur = th.dataset.perfSort === perfSortField;
          th.classList.toggle("sort-active", isCur);
          const ind = th.querySelector(".sort-ind");
          if (ind) ind.textContent = isCur ? (perfSortAsc ? " ↑" : " ↓") : "";
        });

        const tbody = $p("perfOpsTbody");
        if (!tbody) return;
        if (!list.length) {
          tbody.innerHTML = `<tr><td colspan="21" style="text-align:center;padding:20px;color:var(--muted)">Nenhuma operação registrada. Use o lançamento rápido abaixo ou carregue um exemplo.</td></tr>`;
          return;
        }

        const fmtNegCost = (v) => {
          const mag = r2(Math.abs(Number(v) || 0));
          return mag > 0 ? `<span class="neg">${fmtBRL(-mag)}</span>` : `<span class="muted">${fmtBRL(0)}</span>`;
        };

        tbody.innerHTML = list.map((t) => {
          const grossVal = r2(Number(t.gross) || 0);
          const grossClass = grossVal > 0 ? "pos" : (grossVal < 0 ? "neg" : "");
          const grossText = grossVal < 0 ? fmtBRL(-Math.abs(grossVal)) : fmtBRL(grossVal);

          const liqMag = r2(Math.abs(Number(t.settlement) || 0));
          const emolMag = r2(Math.abs(Number(t.emol) ?? Number(t.bmfFgarFee) ?? 0));
          const bmfMag = r2(Math.abs(Number(t.bmf) || 0));
          const regMag = r2(Math.abs(Number(t.reg) || 0));
          const opFeeMag = r2(Math.abs(Number(t.operationalFee) || 0));
          const irMag = r2(Math.abs(Number(t.irrf1) || 0));
          const impostosMag = r2(Math.abs(Number(t.impostos) || 0));
          const totalCostMag = r2(liqMag + emolMag + bmfMag + regMag + opFeeMag + irMag + impostosMag);

          const resVal = r2(Number(t.dayResult ?? t.net) || 0);
          const resClass = resVal > 0 ? "pos" : (resVal < 0 ? "neg" : "");
          const resText = resVal < 0 ? fmtBRL(-Math.abs(resVal)) : fmtBRL(resVal);
          const totalHashInfo = t.totalLiquidoHash !== null && t.totalLiquidoHash !== undefined
            ? `Total Líquido (#): ${fmtBRL(t.totalLiquidoHash)}${t.totalLiquidoHashDc ? ` ${t.totalLiquidoHashDc}` : ""}`
            : "";
          const totalNotaInfo = t.totalLiquidoNotaOficial !== null && t.totalLiquidoNotaOficial !== undefined
            ? `Total Líquido da Nota: ${fmtBRL(t.totalLiquidoNotaOficial)}${t.totalLiquidoNotaDc ? ` ${t.totalLiquidoNotaDc}` : ""}`
            : "";
          const resultadoTitle = [t.notaFormato || "", totalHashInfo, totalNotaInfo].filter(Boolean).join(" · ");
          const balanceVal = r2(Number(dynamicBalances.has(String(t.id)) ? dynamicBalances.get(String(t.id)) : balances.get(t.id)) || 0);
          const balanceClass = balanceVal > 0 ? "pos" : (balanceVal < 0 ? "neg" : "");

          return `
          <tr>
            <td>${fmtDateBR(t.dateKey)}</td>
            <td>${t.noteNumber || "—"}</td>
            <td><strong>${t.asset}</strong></td>
            <td>${t.tipoLabel || (t.isDayTrade ? "BT" : "ST")}</td>
            <td class="${t.side === "C" ? "pos" : "neg"}"><strong>${t.side}</strong></td>
            <td class="num">${fmtNum(t.qty, 0)}</td>
            <td class="num">${t.buyPrice ? fmtBRL(t.buyPrice) : "—"}</td>
            <td class="num">${t.sellPrice ? fmtBRL(t.sellPrice) : "—"}</td>
            <td class="num money">${fmtNegCost(liqMag)}</td>
            <td class="num money">${fmtNegCost(emolMag)}</td>
            <td class="num money">${fmtNegCost(bmfMag)}</td>
            <td class="num money">${fmtNegCost(regMag)}</td>
            <td class="num money">${fmtNegCost(opFeeMag)}</td>
            <td class="num money">${fmtNegCost(irMag)}</td>
            <td class="num money">${fmtNegCost(impostosMag)}</td>
            <td class="num money">${fmtNegCost(totalCostMag)}</td>
            <td class="num money ${grossClass}">${grossText}</td>
            <td class="num money ${resClass}" title="${resultadoTitle.replace(/"/g, '&quot;')}">${resText}</td>
            <td>${t.dc}</td>
            <td class="num money ${balanceClass}">${fmtBRL(balanceVal)}</td>
            <td style="text-align:center;white-space:nowrap">
              <button type="button" class="btn-mini" data-edit-trade="${t.id}" title="Editar operação">Editar</button>
              <button type="button" class="btn-danger" data-del-trade="${t.id}" title="Excluir operação">✕</button>
            </td>
          </tr>
        `;
        }).join("");
      }

      function setNoteView(tab, subFilter = "ALL") {
        const normalized = String(tab || "NOTA_1").toUpperCase();
        perfNoteTab = normalized === "ALL" ? "ALL" : (normalized.startsWith("NOTA_2") ? "NOTA_2" : "NOTA_1");
        perfSubFilter = ["SWING_TRADE", "DAY_TRADE", "WDO", "WIN", "BIT"].includes(subFilter) ? subFilter : "ALL";
        if ($p("perfFilterAsset")) $p("perfFilterAsset").value = "ALL";
        if ($p("perfFilterModality")) {
          $p("perfFilterModality").value = perfSubFilter === "SWING_TRADE" ? "SWING_TRADE"
            : (perfSubFilter === "DAY_TRADE" || perfNoteTab === "NOTA_2" ? "DAY_TRADE" : "ALL");
        }
        render();
      }

      function renderLedger(m) {
        if ($p("pLedCredits")) $p("pLedCredits").textContent = fmtBRL(m.creditsSum);
        if ($p("pLedDebits")) $p("pLedDebits").textContent = fmtBRL(m.debitsSum);
        if ($p("pLedEnd")) {
          $p("pLedEnd").textContent = fmtBRL(m.accountBalance);
          $p("pLedEnd").className = `perf-mono money ${m.accountBalance >= 0 ? "pos" : "neg"}`;
        }

        const tbody = $p("pLedTbody");
        if (!tbody) return;
        if (!m.ledgerRows.length) {
          tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--muted)">Nenhuma movimentação registrada no extrato.</td></tr>`;
          return;
        }

        tbody.innerHTML = m.ledgerRows.map((row) => `
          <tr>
            <td>${fmtDateBR(row.dateKey)}</td>
            <td><span class="badge">${row.kind || "MOV"}</span></td>
            <td>${row.ref || "—"}</td>
            <td>${row.description || ""}</td>
            <td class="num money ${row.amount >= 0 ? "pos" : "neg"}">${fmtBRL(row.amount)}</td>
            <td class="num money ${row.runningBalance >= 0 ? "pos" : "neg"}">${fmtBRL(row.runningBalance)}</td>
            <td style="text-align:center"><button type="button" class="btn-danger" data-del-led="${row.id}">✕</button></td>
          </tr>
        `).join("");
      }

      function getFilteredExtractorTrades(baseList) {
        const start = $p("pExtDateStart")?.value || "";
        const end = $p("pExtDateEnd")?.value || "";
        return (baseList || []).filter((t) => {
          if (start && t.dateKey < start) return false;
          if (end && t.dateKey > end) return false;
          return true;
        });
      }

      function renderExtractorSection(baseTrades) {
        const list = getFilteredExtractorTrades(baseTrades);
        const count = list.length;
        const buyTotal = r2(list.filter((t) => t.side === "C").reduce((s, t) => s + Math.abs(t.gross || 0), 0));
        const sellTotal = r2(list.filter((t) => t.side === "V").reduce((s, t) => s + Math.abs(t.gross || 0), 0));
        const costTotal = r2(list.reduce((s, t) => s + Math.abs(t.costsTotal || 0), 0));
        const dayResultAcc = r2(list.reduce((s, t) => s + (Number(t.dayResult) || 0), 0));

        if ($p("pExtCount")) $p("pExtCount").textContent = String(count);
        if ($p("pExtBuyTotal")) {
          $p("pExtBuyTotal").textContent = fmtBRL(-Math.abs(buyTotal));
          $p("pExtBuyTotal").className = "perf-mono money neg";
        }
        if ($p("pExtSellTotal")) {
          $p("pExtSellTotal").textContent = fmtBRL(Math.abs(sellTotal));
          $p("pExtSellTotal").className = "perf-mono money";
          $p("pExtSellTotal").style.color = "var(--orange)";
        }
        if ($p("pExtCostTotal")) {
          $p("pExtCostTotal").textContent = fmtBRL(-Math.abs(costTotal));
          $p("pExtCostTotal").className = "perf-mono money neg";
        }
        if ($p("pExtDayResult")) {
          $p("pExtDayResult").textContent = fmtBRL(dayResultAcc);
          $p("pExtDayResult").className = `perf-mono money ${dayResultAcc >= 0 ? "pos" : "neg"}`;
        }

        const pdfListEl = $p("perfLoadedPdfsList");
        if (pdfListEl) {
          if (!loadedPdfFiles.length) {
            pdfListEl.innerHTML = "";
          } else {
            pdfListEl.innerHTML = loadedPdfFiles.map((f, idx) => `
              <span class="badge" style="display:inline-flex;align-items:center;gap:6px;margin-right:6px;margin-bottom:4px;padding:5px 10px">
                <span>${f.name}</span>
                <button type="button" style="border:none;background:rgba(220,119,119,0.22);color:var(--red);border-radius:999px;width:16px;height:16px;line-height:14px;padding:0;font-size:10px" data-remove-pdf="${idx}" title="Remover arquivo">✕</button>
              </span>
            `).join("");
          }
        }

        const tbody = $p("perfExtractorTbody");
        if (tbody) {
          if (!list.length) {
            tbody.innerHTML = `<tr><td colspan="21" style="text-align:center;padding:18px;color:var(--muted)">Nenhuma operação no período selecionado. Clique em Carregar Exemplo Clear ou selecione um PDF.</td></tr>`;
          } else {
            tbody.innerHTML = list.map((t) => {
              const emolPart = r2(Math.abs(t.emol ?? t.bmfFgarFee ?? 0));
              const bmfPart = r2(Math.abs(t.bmf ?? 0));
              const regPart = r2(Math.abs(t.reg ?? 0));
              const opFeePart = r2(Math.abs(t.operationalFee ?? 0));
              const irrfPart = r2(Math.abs(t.irProj ?? 0));
              const liqPart = r2(Math.abs(t.settlement ?? 0));
              const totalCostPart = r2(Math.abs(t.costsTotal ?? 0));

              const grossSigned = Number(t.gross) || 0;
              const grossDisplay = grossSigned < 0 ? fmtBRL(-Math.abs(grossSigned)) : fmtBRL(grossSigned);
              const grossCls = grossSigned < 0 ? "neg" : "pos";

              const netSigned = Number(t.net) || 0;
              const netDisplay = netSigned < 0 ? fmtBRL(-Math.abs(netSigned)) : fmtBRL(netSigned);
              const netCls = netSigned < 0 ? "neg" : "pos";

              const resSigned = Number(t.dayResult ?? t.net) || 0;
              const resDisplay = resSigned < 0 ? fmtBRL(-Math.abs(resSigned)) : fmtBRL(resSigned);
              const resCls = resSigned < 0 ? "neg" : "pos";

              const fmtZeroOrNeg = (absVal) => absVal > 0
                ? `<span class="neg">${fmtBRL(-absVal)}</span>`
                : `<span class="muted">${fmtBRL(0)}</span>`;

              const fmtLiqCell = (absVal) => absVal > 0
                ? `<span class="neg">${fmtBRL(absVal)}</span>`
                : `<span>${fmtBRL(0)}</span>`;

              return `
                <tr>
                  <td>${fmtDateBR(t.dateKey)}</td>
                  <td><strong style="color:var(--blue)">${t.noteNumber || "—"}</strong></td>
                  <td><strong>${t.asset}</strong></td>
                  <td><span class="badge">${t.tipoLabel || (t.isDayTrade ? "DT" : "ST")}</span></td>
                  <td class="${t.side === "C" ? "pos" : "neg"}"><strong>${t.side}</strong></td>
                  <td class="num">${fmtNum(t.qty, 0)}</td>
                  <td class="num">${t.buyPrice ? fmtBRL(t.buyPrice) : fmtBRL(0)}</td>
                  <td class="num">${t.sellPrice ? fmtBRL(t.sellPrice) : fmtBRL(0)}</td>
                  <td class="num money ${grossCls}">${grossDisplay}</td>
                  <td class="num money">${fmtLiqCell(liqPart)}</td>
                  <td class="num money">${fmtZeroOrNeg(emolPart)}</td>
                  <td class="num money">${fmtZeroOrNeg(bmfPart)}</td>
                  <td class="num money">${fmtZeroOrNeg(regPart)}</td>
                  <td class="num money">${fmtZeroOrNeg(opFeePart)}</td>
                  <td class="num money">${fmtZeroOrNeg(irrfPart)}</td>
                  <td class="num money">${fmtZeroOrNeg(totalCostPart)}</td>
                  <td class="num money ${netCls}">${netDisplay}</td>
                  <td class="num money ${resCls}">${resDisplay}</td>
                  <td class="${t.dc === "C" ? "pos" : "neg"}"><strong>${t.dc}</strong></td>
                  <td style="text-align:center"><button type="button" class="btn-danger" data-del-trade="${t.id}" title="Excluir operação">✕</button></td>
                </tr>
              `;
            }).join("");
          }
        }

        const dailyGrid = $p("perfDailyResultGrid");
        if (dailyGrid) {
          if (!list.length) {
            dailyGrid.innerHTML = `<div class="muted">Sem dados diários para exibir no momento.</div>`;
          } else {
            const byDate = new Map();
            list.forEach((t) => {
              const dk = t.dateKey || todayISO();
              if (!byDate.has(dk)) {
                byDate.set(dk, {
                  dateKey: dk,
                  resultado: 0,
                  qtdOps: 0,
                  ativos: [],
                  compraDia: 0,
                  vendaDia: 0,
                  custoDia: 0
                });
              }
              const d = byDate.get(dk);
              d.resultado = r2(d.resultado + (Number(t.dayResult ?? t.net) || 0));
              d.qtdOps += 1;
              if (t.asset && !d.ativos.includes(t.asset)) d.ativos.push(t.asset);
              const opGrossAbs = Math.abs(Number(t.gross) || 0);
              if (t.side === "C") d.compraDia = r2(d.compraDia + opGrossAbs);
              if (t.side === "V") d.vendaDia = r2(d.vendaDia + opGrossAbs);
              d.custoDia = r2(d.custoDia + Math.abs(Number(t.costsTotal) || 0));
            });

            const sortedDays = Array.from(byDate.values()).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
            dailyGrid.innerHTML = sortedDays.map((d) => `
              <div class="box">
                <div class="perf-summary-row">
                  <span><strong style="color:var(--blue)">${fmtDateBR(d.dateKey)}</strong></span>
                  <strong class="perf-mono money ${d.resultado >= 0 ? "pos" : "neg"}">${fmtBRL(d.resultado)}</strong>
                </div>
                <div class="perf-summary-row"><span class="muted">Operações</span><strong class="perf-mono">${d.qtdOps}</strong></div>
                <div class="perf-summary-row"><span class="muted">Ativos</span><strong class="perf-mono" style="text-align:right">${d.ativos.join(", ") || "—"}</strong></div>
                <div class="perf-summary-row"><span class="muted">Compras do Dia</span><strong class="perf-mono money ${d.compraDia > 0 ? "neg" : ""}">${d.compraDia > 0 ? fmtBRL(-d.compraDia) : fmtBRL(0)}</strong></div>
                <div class="perf-summary-row"><span class="muted">Vendas do Dia</span><strong class="perf-mono money ${d.vendaDia > 0 ? "pos" : ""}">${fmtBRL(d.vendaDia)}</strong></div>
                <div class="perf-summary-row"><span class="muted">Custos do Dia</span><strong class="perf-mono money ${d.custoDia > 0 ? "neg" : ""}">${d.custoDia > 0 ? fmtBRL(-d.custoDia) : fmtBRL(0)}</strong></div>
              </div>
            `).join("");
          }
        }
      }

      function render() {
        const assetSel = $p("perfFilterAsset");
        if (assetSel) {
          const cur = assetSel.value || "ALL";
          const assets = [...new Set(["GRND3", "ITUB4", "MGLU3", "WEGE3", ...trades.map((t) => t.asset)])].sort();
          assetSel.innerHTML = `<option value="ALL">Todos</option>` + assets.map((a) => `<option value="${a}">${a}</option>`).join("");
          assetSel.value = assets.includes(cur) ? cur : "ALL";
        }

        const unitTabs = $p("perfUnitAssetTabs");
        if (unitTabs) {
          const cur = assetSel?.value || "ALL";
          const activeAssets = [...new Set(trades.map((t) => t.asset))].sort();
          unitTabs.innerHTML = [
            `<button type="button" class="btn-mini ${cur === "ALL" ? "btn-accent" : ""}" data-unit-asset="ALL">Todos</button>`,
            ...activeAssets.map((a) => `<button type="button" class="btn-mini ${cur === a ? "btn-accent" : ""}" data-unit-asset="${a}">${a}</button>`)
          ].join("");
        }

        const m = computeMetrics();
        if ($p("cntPerfOps")) $p("cntPerfOps").textContent = String(m.totalOps);

        $p("pStripNet").textContent = fmtBRL(m.netTotal);
        $p("pStripGrossNet").textContent = fmtBRL(m.grossTotal);
        $p("pStripGrossProfit").textContent = fmtBRL(m.grossProfit);
        $p("pStripGrossLoss").textContent = fmtBRL(m.grossLoss);
        $p("pStripOps").textContent = String(m.totalOps);
        $p("pStripWinrate").textContent = `${fmtNum(m.winRate, 2)}%`;
        $p("pStripCosts").textContent = fmtBRL(-m.costsTotal);
        $p("pStripAccount").textContent = fmtBRL(m.accountBalance);

        $p("psNetTotal").textContent = fmtBRL(m.netTotal);
        $p("psGrossProfit").textContent = fmtBRL(m.grossProfit);
        $p("psProfitFactor").textContent = Number.isFinite(m.profitFactor) ? fmtNum(m.profitFactor, 2) : "∞";
        $p("psExternalFlow").textContent = fmtBRL(m.externalFlowSum);
        $p("psFeesOnly").textContent = fmtBRL(-m.feesTotal);
        $p("psTaxesOnly").textContent = fmtBRL(-m.taxesTotal);
        $p("psTotalOps").textContent = String(m.totalOps);
        $p("psWinOps").textContent = String(m.winCount);
        $p("psFlatOps").textContent = String(m.flatCount);
        $p("psTradingDays").textContent = String(m.tradingDays);
        $p("psAvgTrade").textContent = fmtBRL(m.avgTrade);
        $p("psAvgWin").textContent = fmtBRL(m.avgWin);
        $p("psMaxWin").textContent = fmtBRL(m.maxWin);
        $p("psMaxWinStreak").textContent = String(m.maxWinStreak);

        $p("psGrossNetTotal").textContent = fmtBRL(m.grossTotal);
        $p("psGrossLoss").textContent = fmtBRL(m.grossLoss);
        $p("psCostsTotal").textContent = fmtBRL(-m.costsTotal);
        $p("psAccountBalance").textContent = fmtBRL(m.accountBalance);
        $p("psWinRate").textContent = `${fmtNum(m.winRate, 2)}%`;
        $p("psLossOps").textContent = String(m.lossCount);
        $p("psAvgDay").textContent = fmtBRL(m.avgPerDay);
        $p("psPayoff").textContent = Number.isFinite(m.payoff) ? fmtNum(m.payoff, 2) : "∞";
        $p("psEra").textContent = fmtNum(m.era, 2);
        $p("psAvgLoss").textContent = fmtBRL(m.avgLoss);
        $p("psMaxLoss").textContent = fmtBRL(m.maxLoss);
        $p("psMaxLossStreak").textContent = String(m.maxLossStreak);

        const initVal = Number($p("pQiInitial")?.value || 0);
        if ($p("pQiBalWithInit")) $p("pQiBalWithInit").textContent = fmtBRL(r2(initVal + m.accountBalance));

        renderOperations(m.filteredTrades, m.tradeBalances);
        renderLedger(m);
        renderChart(m);
        renderFullNoteTable("NOTA_1");
        renderFullNoteTable("NOTA_2");
        if (typeof window.__applyAllTableColumnWidths === "function") {
          window.__applyAllTableColumnWidths();
        }
      }

      function parseBatchText(raw) {
        const lines = String(raw || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const out = [];
        let headerMap = null;
        const headerKey = (value) => String(value || "")
          .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
          .toLowerCase().replace(/[.#/]/g, " ").replace(/\s+/g, " ").trim();
        const headerIndex = (patterns, fallback) => {
          if (!headerMap) return fallback;
          const found = headerMap.findIndex((item) => patterns.some((pattern) => pattern.test(item)));
          return found >= 0 ? found : fallback;
        };
        lines.forEach((line) => {
          const sep = line.includes(";") ? ";" : (line.includes("|") ? "|" : (line.includes("\t") ? "\t" : ","));
          const cols = line.split(sep).map((c) => c.trim());
          if (cols.length < 2) return;
          const headerText = headerKey(line);
          if (/(?:taxa liq|taxa de liquidacao)/i.test(headerText) && /(?:valor negocios|total liq|total liquido)/i.test(headerText)) {
            headerMap = cols.map(headerKey);
            return;
          }
          if (/^(data|dt)\b/i.test(cols[0]) && cols.length >= 6) return;

          const dateKey = normDate(cols[0]);
          const hasTicker = /\b([A-Z]{4}\d{1,2}F?|WDO[A-Z]\d{2}|WIN[A-Z]\d{2})\b/i.test(line);
          const layoutMode = $p("pBatchFormat")?.value || "auto";

          const namedLiqMatch = line.match(/(?:taxa\s*liq\.?|taxa\s*de\s*liquida[cç][aã]o)\s*[:=]?\s*(-?\s*R?\$?\s*\d[\d.,]*)/i);
          const namedLiqVal = namedLiqMatch ? parseNumBR(namedLiqMatch[1].replace(/\s+/g, "")) : NaN;

          let idxTipo = headerIndex([/^tipo$/, /tipo mercado/, /tipo negocio/], 3);
          let idxSide = headerIndex([/^c v$/, /^c\/v$/, /compra venda/], 4);
          let idxQty = headerIndex([/^qtd$/, /^quantidade$/], 5);
          let idxBuy = headerIndex([/^compra$/, /preco ajuste/], 6);
          let idxSell = headerIndex([/^venda$/], 7);
          let idxLiq = headerIndex([/^taxa liq/, /taxa de liquidacao/], 9);
          let idxEmol = headerIndex([/^emol/, /emolumentos/], 11);
          let idxBmf = headerIndex([/^bm&f$/, /taxa bmf/, /taxa bm&f/, /emol.*f gar/], 12);
          let idxReg = headerIndex([/^registro$/, /taxa registro/], 13);
          let idxOp = headerIndex([/^taxa op/, /taxa operacional/], 14);
          let idxIrrf = headerIndex([/^irrf 1/, /^irrf$/], 15);
          let idxImpostos = headerIndex([/^impostos$/], -1);
          let idxGross = headerIndex([/valor negocios/, /valor operacao/, /valor op/], 8);
          let idxDc = headerIndex([/^d c$/, /^d\/c$/, /debito credito/], 5);
          // Layout atual da tabela (sem a antiga coluna Valor OP.):
          // ... Compra, Venda, Taxa Liq., Emol., BM&F, Registro, Taxa OP.,
          // IRRF, Impostos, Total Custo, Valor Negócios, Total Líq. Nota, D/C.
          const layoutAtualSemCabecalho = !headerMap && cols.length >= 18 && /^[DC]$/i.test(String(cols[cols.length - 1] || "").trim());
          if (layoutAtualSemCabecalho && cols.length === 18) {
            idxLiq = 8; idxEmol = 9; idxBmf = 10; idxReg = 11; idxOp = 12;
            idxIrrf = 13; idxImpostos = -1; idxGross = 15; idxDc = 17;
          } else if (layoutAtualSemCabecalho) {
            idxLiq = 8; idxEmol = 9; idxBmf = 10; idxReg = 11; idxOp = 12;
            idxIrrf = 13; idxImpostos = 14; idxGross = 16; idxDc = 18;
          }
          const looksLikeFullNota = cols.length >= 10 && /^(ST|BT|DT|DAY\s*TRADE|SWING\s*TRADE|FRAC|VISTA)$/i.test(String(cols[idxTipo] || "").trim());

          if (layoutMode === "full_nota" || looksLikeFullNota) {
            const noteNumber = String(cols[1] || "").trim();
            const rawAsset = String(cols[2] || "ATIVO").trim().toUpperCase();
            const asset = rawAsset.length > 5 && rawAsset.endsWith("F") ? rawAsset.slice(0, -1) : rawAsset;
            const rawTipo = String(cols[idxTipo] || "ST").trim().toUpperCase();
            const isDayTrade = rawTipo === "BT" || rawTipo === "DT" || rawTipo.includes("DAY");
            const modality = isDayTrade ? "DAY_TRADE" : "SWING_TRADE";

            const qty = Math.max(0.0001, parseNumBR(cols[idxQty]) || 1);
            const rawBuy = parseNumBR(cols[idxBuy]);
            const rawSell = parseNumBR(cols[idxSell]);
            const buyPrice = Number.isFinite(rawBuy) && rawBuy > 0 ? rawBuy : null;
            const sellPrice = Number.isFinite(rawSell) && rawSell > 0 ? rawSell : null;

            const rawSide = String(cols[idxSide] || "").trim().toUpperCase();
            let side = rawSide.startsWith("V") ? "V" : "C";
            if (sellPrice !== null && buyPrice === null) side = "V";
            else if (buyPrice !== null && sellPrice === null) side = "C";
            const rawDc = String(cols[idxDc] || "").trim().toUpperCase();
            const dc = rawDc === "C" || rawDc === "D" ? rawDc : (side === "V" ? "C" : "D");

            const liqRaw = Number.isFinite(namedLiqVal) ? namedLiqVal : parseNumBR(cols[idxLiq]);
            const settlement = Number.isFinite(liqRaw) ? r2(-Math.abs(liqRaw)) : 0;

            const emolValue = parseNumBR(cols[idxEmol]);
            const bmfValue = parseNumBR(cols[idxBmf]);
            const regValue = parseNumBR(cols[idxReg]);
            const opValue = parseNumBR(cols[idxOp]);
            const irrfValue = parseNumBR(cols[idxIrrf]);
            const impostosValue = idxImpostos >= 0 ? parseNumBR(cols[idxImpostos]) : NaN;
            const emol = Number.isFinite(emolValue) ? r2(Math.abs(emolValue)) : 0;
            const bmf = Number.isFinite(bmfValue) ? r2(Math.abs(bmfValue)) : 0;
            const reg = Number.isFinite(regValue) ? r2(Math.abs(regValue)) : 0;
            const opFee = Number.isFinite(opValue) ? r2(Math.abs(opValue)) : 0;
            const irrf = Number.isFinite(irrfValue) ? r2(Math.abs(irrfValue)) : 0;
            const impostos = Number.isFinite(impostosValue) ? r2(Math.abs(impostosValue)) : 0;

            const totalCusto = r2(Math.abs(settlement) + emol + bmf + reg + opFee + irrf + impostos);

            let grossCalc = 0;
            if (side === "V" && sellPrice !== null) grossCalc = r2(sellPrice * qty);
            else if (buyPrice !== null) grossCalc = r2(buyPrice * qty);
            else if (sellPrice !== null) grossCalc = r2(sellPrice * qty);
            else {
              const grossInput = parseNumBR(cols[idxGross]);
              grossCalc = Number.isFinite(grossInput) ? r2(Math.abs(grossInput)) : 0;
            }

            // O sinal econômico vem da operação: compra é saída, venda é entrada.
            // D/C é preservado como metadado da nota, mas não define esse sinal.
            const valorLiqSigned = side === "V" ? grossCalc : -grossCalc;
            const notaValorSigned = valorLiqSigned;
            const resDiaSigned = r2(valorLiqSigned - totalCusto);

            out.push(normalizeTrade({
              dateKey,
              noteNumber,
              asset,
              modality,
              isDayTrade,
              isRealized: isDayTrade || side === "V" || sellPrice !== null,
              tipoLabel: rawTipo || "ST",
              side,
              dc,
              qty,
              buyPrice,
              sellPrice,
              gross: grossCalc,
              settlement,
              emol,
              bmf,
              reg,
              bmfFgarFee: r2(emol + bmf + reg),
              operationalFee: opFee,
              irProj: irrf,
              impostos,
              costsTotal: totalCusto,
              notaValor: notaValorSigned,
              net: valorLiqSigned,
              dayResult: resDiaSigned,
              notes: [noteNumber ? `Nota ${noteNumber}` : "", rawTipo, `C/V:${side}`, `D/C:${dc}`].filter(Boolean).join(" · ")
            }));
            return;
          }

          if (!hasTicker && cols.length >= 2) {
            const amt = parseNumBR(cols[1]);
            const desc = cols.slice(2).join(" - ") || cols[1];
            const val = Number.isFinite(amt) ? amt : parseNumBR(cols[cols.length - 1]);
            if (Number.isFinite(val)) {
              out.push({
                kind: "ledger",
                dateKey,
                ref: (desc.match(/Nota\s+(\w+)/i) || [])[1] || "",
                description: desc,
                amount: r2(val)
              });
            }
          } else {
            const assetMatch = line.match(/\b([A-Z]{4}\d{1,2}F?|WDO[A-Z]\d{2}|WIN[A-Z]\d{2})\b/i);
            const rawAsset = assetMatch ? assetMatch[1].toUpperCase() : "ATIVO";
            const asset = rawAsset.length > 5 && rawAsset.endsWith("F") ? rawAsset.slice(0, -1) : rawAsset;
            const nums = cols.map(parseNumBR).filter((n) => Number.isFinite(n));
            const val = nums.length ? nums[nums.length - 1] : 0;
            const liqFromLine = Number.isFinite(namedLiqVal)
              ? Math.abs(namedLiqVal)
              : (cols.length >= 10 && Number.isFinite(parseNumBR(cols[9])) ? Math.abs(parseNumBR(cols[9])) : 0);

            out.push(normalizeTrade({
              dateKey,
              noteNumber: (line.match(/Nota\s+(\w+)/i) || [])[1] || "",
              asset,
              gross: Math.abs(val),
              settlement: liqFromLine,
              side: val >= 0 ? "V" : "C",
              dc: val >= 0 ? "C" : "D",
              qty: 1
            }));
          }
        });
        return out;
      }

      function loadDemo() {
        pushUndo();
        const demoTrades = allocateNoteSettlementAcrossTrades([
          { dateKey: "2020-03-13", noteNumber: "3661934", asset: "GRND3", side: "C", dc: "D", qty: 5, buyPrice: 8.47, gross: 42.35, settlement: 0.01, notaValor: 169.93 },
          { dateKey: "2020-03-13", noteNumber: "3661934", asset: "ITUB4", side: "C", dc: "D", qty: 2, buyPrice: 25.95, gross: 51.90, settlement: 0.01, notaValor: 169.93 },
          { dateKey: "2020-03-13", noteNumber: "3661934", asset: "MGLU3", side: "C", dc: "D", qty: 1, buyPrice: 41.94, gross: 41.94, settlement: 0.01, notaValor: 169.93 },
          { dateKey: "2020-03-13", noteNumber: "3661934", asset: "WEGE3", side: "C", dc: "D", qty: 1, buyPrice: 33.70, gross: 33.70, settlement: 0.01, notaValor: 169.93 }
        ].map(normalizeTrade));

        trades = [...trades, ...demoTrades];
        demoTrades.forEach(syncTradeToLedger);
        ledger.push(
          { id: `led_${Date.now()}_1`, dateKey: "2020-03-13", kind: "TED_IN", isExternal: true, ref: "", description: "TED recebimento - SBP", amount: 180.00 },
          { id: `led_${Date.now()}_2`, dateKey: "2020-03-17", kind: "LIQUIDACAO", isExternal: false, ref: "3661934", description: "Débito nota pregão 13/03/2020 (liquidado 17/03/2020)", amount: -169.93 }
        );
        save();
        render();
      }

      function bindEvents() {
        $p("perfOpsThead")?.addEventListener("click", (e) => {
          const th = e.target.closest("th[data-perf-sort]");
          if (!th) return;
          const field = th.dataset.perfSort;
          if (perfSortField === field) perfSortAsc = !perfSortAsc;
          else {
            perfSortField = field;
            perfSortAsc = true;
          }
          render();
        });

        $p("perfFilterAsset")?.addEventListener("change", render);
        $p("perfFilterModality")?.addEventListener("change", render);
        $p("perfFilterDayTrade")?.addEventListener("change", render);
        $p("perfOpsSearch")?.addEventListener("input", render);
        $p("pQiInitial")?.addEventListener("input", render);

        document.querySelectorAll("button[data-full-note-tab]").forEach((btn) => btn.addEventListener("click", () => {
          const tab = btn.dataset.fullNoteTab;
          document.querySelectorAll("button[data-full-note-tab]").forEach((b) => b.classList.toggle("btn-accent", b === btn));
          document.querySelectorAll("[data-full-note-panel]").forEach((panel) => { panel.style.display = panel.dataset.fullNotePanel === tab ? "block" : "none"; });
        }));
        $p("btnFullNota1Import")?.addEventListener("click", () => importFullNotes("NOTA_1"));
        $p("btnFullNota2Import")?.addEventListener("click", () => importFullNotes("NOTA_2"));
        $p("btnFullNota1Export")?.addEventListener("click", () => exportFullNotes("NOTA_1"));
        $p("btnFullNota2Export")?.addEventListener("click", () => exportFullNotes("NOTA_2"));
        $p("btnFullNota1Clear")?.addEventListener("click", () => { if (!fullNota1Rows.length || !confirm("Excluir todas as operações completas da Nota 1?")) return; fullNota1Rows = []; saveFullNotes(); renderFullNoteTable("NOTA_1"); });
        $p("btnFullNota2Clear")?.addEventListener("click", () => { if (!fullNota2Rows.length || !confirm("Excluir todas as operações completas da Nota 2?")) return; fullNota2Rows = []; saveFullNotes(); renderFullNoteTable("NOTA_2"); });
        $p("btnFullNota1Example")?.addEventListener("click", () => { $p("fullNota1Input").value = FULL_NOTA1_HEADERS.join(";") + "\n"; });
        $p("btnFullNota2Example")?.addEventListener("click", () => { $p("fullNota2Input").value = FULL_NOTA2_HEADERS.join(";") + "\n"; });

        $p("perfOpsNoteTabs")?.addEventListener("click", (e) => {
          const btn = e.target.closest("button[data-perf-note-tab]");
          if (!btn) return;
          setNoteView(btn.dataset.perfNoteTab, btn.dataset.perfNoteTab === "NOTA_2" ? "ALL" : "ALL");
        });

        $p("perfUnitAssetTabs")?.addEventListener("click", (e) => {
          const btn = e.target.closest("button[data-unit-asset]");
          if (!btn) return;
          $p("perfFilterAsset").value = btn.dataset.unitAsset;
          render();
        });

        $p("btnPerfToggleCosts")?.addEventListener("click", () => {
          const el = $p("psCostSubrows");
          if (el) el.style.display = el.style.display === "none" ? "block" : "none";
        });

        $p("btnPerfSeedDemo")?.addEventListener("click", loadDemo);
        $p("btnPerfUndo")?.addEventListener("click", undo);

        $p("btnPerfExportCsv")?.addEventListener("click", () => {
          const lines = [["Data", "Nota", "Ativo", "Modalidade", "Lado", "DC", "Qtd", "Compra", "Venda", "Valor dos Negócios", "Taxa de Liquidação", "Custos", "Resultado (Total Líquido)"].join(";")];
          trades.forEach((t) => {
            lines.push([
              fmtDateBR(t.dateKey), t.noteNumber, t.asset, t.modality, t.side, t.dc,
              t.qty, t.buyPrice || 0, t.sellPrice || 0, t.gross, t.settlement, t.costsTotal, t.dayResult
            ].join(";"));
          });
          const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `performance-operacoes-${todayISO()}.csv`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        });

        $p("btnPBatchExportCsv")?.addEventListener("click", () => $p("btnPerfExportCsv")?.click());

        $p("btnPQiSubmit")?.addEventListener("click", () => {
          const asset = ($p("pQiAsset").value || "").trim().toUpperCase();
          if (!asset) return;
          pushUndo();
          const t = normalizeTrade({
            dateKey: $p("pQiDate").value || todayISO(),
            noteNumber: $p("pQiNote").value,
            asset,
            side: $p("pQiSide").value,
            dc: $p("pQiDc").value,
            qty: $p("pQiQty").value,
            buyPrice: $p("pQiBuy").value,
            sellPrice: $p("pQiSell").value,
            gross: $p("pQiGross").value,
            settlement: $p("pQiLiq").value,
            notaValor: $p("pQiNotaVal").value,
            bmfFgarFee: $p("pQiBmf").value,
            operationalFee: $p("pQiOpFee").value,
            irProj: $p("pQiIr").value
          });
          if (editingTradeId) {
            const idx = trades.findIndex((item) => item.id === editingTradeId);
            if (idx >= 0) {
              t.id = editingTradeId;
              ledger = ledger.filter((item) => item.id !== `led_from_${editingTradeId}`);
              trades[idx] = t;
            } else {
              trades.push(t);
            }
          } else {
            trades.push(t);
          }
          editingTradeId = null;
          if ($p("btnPQiSubmit")) $p("btnPQiSubmit").textContent = "Lançar";
          syncTradeToLedger(t);
          save();
          render();
        });

        $p("perfOpsTbody")?.addEventListener("click", (e) => {
          const editBtn = e.target.closest("button[data-edit-trade]");
          if (editBtn) {
            const t = trades.find((item) => item.id === editBtn.dataset.editTrade);
            if (!t) return;
            editingTradeId = t.id;
            if ($p("pQiDate")) $p("pQiDate").value = t.dateKey || todayISO();
            if ($p("pQiNote")) $p("pQiNote").value = t.noteNumber || "";
            if ($p("pQiAsset")) $p("pQiAsset").value = t.asset || "";
            if ($p("pQiSide")) $p("pQiSide").value = t.side || "C";
            if ($p("pQiDc")) $p("pQiDc").value = t.dc || "D";
            if ($p("pQiQty")) $p("pQiQty").value = t.qty || 1;
            if ($p("pQiBuy")) $p("pQiBuy").value = t.buyPrice ?? "";
            if ($p("pQiSell")) $p("pQiSell").value = t.sellPrice ?? "";
            if ($p("pQiGross")) $p("pQiGross").value = Math.abs(Number(t.gross) || 0).toFixed(2);
            if ($p("pQiLiq")) $p("pQiLiq").value = Math.abs(Number(t.settlement) || 0).toFixed(2);
            if ($p("pQiNotaVal")) $p("pQiNotaVal").value = Math.abs(Number(t.totalLiquidoNota ?? t.dayResult) || 0).toFixed(2);
            if ($p("pQiBmf")) $p("pQiBmf").value = Math.abs(Number(t.bmfFgarFee) || 0).toFixed(2);
            if ($p("pQiOpFee")) $p("pQiOpFee").value = Math.abs(Number(t.operationalFee) || 0).toFixed(2);
            if ($p("pQiIr")) $p("pQiIr").value = Math.abs(Number(t.irrf1) || 0).toFixed(2);
            if ($p("btnPQiSubmit")) $p("btnPQiSubmit").textContent = "Salvar edição";
            $p("pQiAsset")?.focus();
            return;
          }
          const delBtn = e.target.closest("button[data-del-trade]");
          if (!delBtn) return;
          pushUndo();
          const id = delBtn.dataset.delTrade;
          trades = trades.filter((t) => t.id !== id);
          ledger = ledger.filter((l) => l.id !== `led_from_${id}`);
          save();
          render();
        });

        $p("btnPerfDeleteAll")?.addEventListener("click", () => {
          if (!trades.length) return;
          const ok = window.confirm(`Excluir todas as ${trades.length} operações?\n\nOs aportes, retiradas e demais lançamentos externos do extrato serão preservados.`);
          if (!ok) return;
          pushUndo();
          const tradeIds = new Set(trades.map((trade) => `led_from_${trade.id}`));
          trades = [];
          ledger = ledger.filter((item) => !tradeIds.has(item.id));
          save();
          render();
        });

        $p("pLedTbody")?.addEventListener("click", (e) => {
          const btn = e.target.closest("button[data-del-led]");
          if (!btn) return;
          pushUndo();
          ledger = ledger.filter((l) => l.id !== btn.dataset.delLed);
          save();
          render();
        });

        $p("pLedForm")?.addEventListener("submit", (e) => {
          e.preventDefault();
          const rawVal = parseNumBR($p("pLedAmount")?.value);
          if (!Number.isFinite(rawVal) || rawVal === 0) return;
          pushUndo();
          const kind = $p("pLedKind")?.value || "TED_IN";
          const isNegativeKind = kind === "TED_OUT" || kind === "IRRF";
          const signedAmount = isNegativeKind ? -Math.abs(rawVal) : Math.abs(rawVal);
          ledger.push({
            id: `led_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            dateKey: $p("pLedDate")?.value || todayISO(),
            kind,
            // Dividendos/proventos são créditos externos da corretora: entram
            // no extrato, no saldo e no gráfico com fluxo externo, mas não são
            // operações e não alteram as métricas operacionais.
            isExternal: kind === "TED_IN" || kind === "TED_OUT" || kind === "DIVIDENDO",
            ref: ($p("pLedRef")?.value || "").trim(),
            description: ($p("pLedDesc")?.value || "").trim(),
            amount: r2(signedAmount)
          });
          if ($p("pLedDesc")) $p("pLedDesc").value = "";
          if ($p("pLedRef")) $p("pLedRef").value = "";
          if ($p("pLedAmount")) $p("pLedAmount").value = "";
          save();
          render();
        });

        document.querySelectorAll("button[data-pchart-mode]").forEach((btn) => {
          btn.addEventListener("click", () => {
            chartMode = btn.dataset.pchartMode;
            document.querySelectorAll("button[data-pchart-mode]").forEach((b) => b.classList.toggle("btn-accent", b === btn));
            renderChart(computeMetrics());
          });
        });

        const updateChartContributionMode = (includeExternal) => {
          chartIncludeExternal = Boolean(includeExternal);
          $p("btnChartSemAportes")?.classList.toggle("btn-accent", !chartIncludeExternal);
          $p("btnChartComAportes")?.classList.toggle("btn-accent", chartIncludeExternal);
          renderChart(computeMetrics());
        };
        $p("btnChartSemAportes")?.addEventListener("click", () => updateChartContributionMode(false));
        $p("btnChartComAportes")?.addEventListener("click", () => updateChartContributionMode(true));

        $p("btnPSampleDescTotal")?.addEventListener("click", () => {
          $p("pBatchText").value = [
            "13/03/2020;180,00;TED recebimento - SBP",
            "17/03/2020;-169,93;Débito nota pregão 13/03/2020 (liquidado 17/03/2020) - Nota 3661934",
            "24/03/2020;142,50;Crédito nota pregão 20/03/2020 - Nota 3662100"
          ].join("\n");
        });

        $p("btnPFillFullNotaExample")?.addEventListener("click", () => {
          if ($p("pBatchFormat")) $p("pBatchFormat").value = "full_nota";
          $p("pBatchText").value = [
            "Data;Nº Nota;Ativo;Tipo;C/V;QTD;Compra;Venda;Taxa Liq.;Emol.;BM&F;Registro;Taxa OP.;IRRF 1%;Impostos;Custos;Valor dos Negócios;Resultado (Total Líquido);D/C;Saldo",
            "13/03/2020;3661934;GRND3;ST;C;5;8,47;0,00;0,01;0,00;0,00;0,00;0,00;0,00;0,00;0,01;-42,35;-42,36;D;137,64",
            "13/03/2020;3661934;ITUB4;ST;C;2;25,95;0,00;0,01;0,00;0,00;0,00;0,00;0,00;0,00;0,01;-51,90;-51,91;D;85,73"
          ].join("\n");
        });

        $p("btnPClearBatch")?.addEventListener("click", () => {
          $p("pBatchText").value = "";
          previewBatch = [];
          $p("pBatchPreviewWrap").style.display = "none";
        });

        $p("btnPParseBatch")?.addEventListener("click", () => {
          previewBatch = parseBatchText($p("pBatchText").value);
          $p("pBatchPreviewWrap").style.display = previewBatch.length ? "block" : "none";
          $p("pBatchPreviewSummary").textContent = `${previewBatch.length} linha(s) identificada(s)`;
          $p("pBatchPreviewTbody").innerHTML = previewBatch.map((item) => `
            <tr>
              <td>${fmtDateBR(item.dateKey)}</td>
              <td><span class="badge">${item.kind === "ledger" ? "Extrato" : "Operação"}</span></td>
              <td>${item.noteNumber || item.ref || "—"}</td>
              <td>${item.description || item.asset}</td>
              <td class="num money">${fmtBRL(item.amount ?? item.gross ?? 0)}</td>
              <td><span class="badge st-Recebido">Pronto</span></td>
            </tr>
          `).join("");
        });

        $p("btnPConsolidateBatch")?.addEventListener("click", () => {
          const items = previewBatch.length ? previewBatch : parseBatchText($p("pBatchText").value);
          if (!items.length) return;
          pushUndo();
          const mode = $p("pBatchTarget")?.value || "auto_split";
          const newTrades = [];
          items.forEach((item) => {
            if (item.kind !== "ledger" && mode === "auto_split") {
              newTrades.push(normalizeTrade(item));
            } else {
              ledger.push({
                id: `led_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                dateKey: item.dateKey,
                kind: "LIQUIDACAO",
                isExternal: /TED|TRANSFER|PIX/i.test(item.description || ""),
                ref: item.ref || item.noteNumber || "",
                description: item.description || item.asset || "Lançamento em lote",
                amount: r2(item.amount ?? item.gross ?? 0)
              });
            }
          });
          if (newTrades.length) {
            allocateNoteSettlementAcrossTrades(newTrades);
            newTrades.forEach((t) => {
              trades.push(t);
              syncTradeToLedger(t);
            });
          }
          previewBatch = [];
          $p("pBatchPreviewWrap").style.display = "none";
          save();
          render();
        });
      }

      function init() {
        load();
        syncFinanceRows(window.__getFinanceRows ? window.__getFinanceRows() : []);
        if ($p("pQiDate")) $p("pQiDate").value = todayISO();
        if ($p("pLedDate")) $p("pLedDate").value = todayISO();
        bindEvents();
        render();
      }

      function getAccountBalance() {
        return computeMetrics().accountBalance;
      }

      function getMetrics() {
        return computeMetrics();
      }

      function getSnapshot() {
        return {
          trades: JSON.parse(JSON.stringify(trades)),
          ledger: JSON.parse(JSON.stringify(ledger))
        };
      }

      function addQuickOperation({ dateKey, asset, side, qty, price, gross }) {
        pushUndo();
        const cleanAsset = String(asset || "ATIVO").trim().toUpperCase();
        const cleanSide = String(side || "C").toUpperCase().startsWith("V") ? "V" : "C";
        const cleanQty = Math.max(0.0001, Number(qty) || 1);
        const unitPrice = Number(price) || 0;
        const computedGross = gross !== undefined && gross !== null && !Number.isNaN(Number(gross))
          ? r2(Math.abs(Number(gross)))
          : r2(cleanQty * unitPrice);

        const t = normalizeTrade({
          dateKey: dateKey || todayISO(),
          asset: cleanAsset,
          side: cleanSide,
          dc: cleanSide === "V" ? "C" : "D",
          qty: cleanQty,
          buyPrice: cleanSide === "C" && unitPrice > 0 ? unitPrice : null,
          sellPrice: cleanSide === "V" && unitPrice > 0 ? unitPrice : null,
          gross: computedGross,
          notes: "Cadastro via IA / Voz"
        });

        trades.push(t);
        syncTradeToLedger(t);
        save();
        render();
        return t;
      }

      return { init, render, setNoteView, getAccountBalance, getMetrics, getSnapshot, addQuickOperation, syncFinanceRows };
    })();

    window.PerfModule.init();
