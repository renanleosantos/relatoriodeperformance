    // =========================================================================
    // MÓDULO 05 · CENTRAL DE DADOS / EXTRATOR CLEAR
    // =========================================================================
    window.DataCenterModule = (() => {
      const $d = (id) => document.getElementById(id);
      let operacoes = [];
      let relatorio = [];
      let logs = [];

      const moeda = (v) => {
        if (window.IndexExtractorClear?.formatarMoedaBr) return window.IndexExtractorClear.formatarMoedaBr(v);
        return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
      };
      const numero = (v, d = 2) => Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
      const dataBR = (v) => {
        const s = String(v || "");
        return /^\d{2}\/\d{2}\/\d{4}$/.test(s) ? s : (s.includes("-") ? s.split("-").reverse().join("/") : s || "—");
      };

      function listaFiltrada() {
        const filtro = $d("dadosFiltro")?.value || "TODAS";
        return window.IndexExtractorClear?.filtrarOperacoes
          ? window.IndexExtractorClear.filtrarOperacoes(operacoes, filtro)
          : operacoes;
      }

      function render() {
        const list = listaFiltrada();
        const notas = new Set(operacoes.map((op) => `${op.nota || "-"}|${op.data || "-"}`));
        const naoReconhecidas = relatorio.reduce((sum, item) => sum + (Number(item.linhasNaoReconhecidas) || 0), 0);
        if ($d("cntDadosOps")) $d("cntDadosOps").textContent = String(operacoes.length);
        if ($d("dadosKpiArquivos")) $d("dadosKpiArquivos").textContent = String(relatorio.length);
        if ($d("dadosKpiOperacoes")) $d("dadosKpiOperacoes").textContent = String(operacoes.length);
        if ($d("dadosKpiNotas")) $d("dadosKpiNotas").textContent = String(notas.size);
        if ($d("dadosKpiNaoReconhecidas")) $d("dadosKpiNaoReconhecidas").textContent = String(naoReconhecidas);
        if ($d("dadosTabelaResumo")) $d("dadosTabelaResumo").textContent = `${list.length} operação(ões) exibida(s) de ${operacoes.length} extraída(s).`;

        const tbody = $d("dadosOperacoesTbody");
        if (tbody) {
          tbody.innerHTML = list.length ? list.map((op) => {
          const valorNegociosComSinal = String(op.dc || "").toUpperCase() === "D"
            ? -Math.abs(Number(op.valorOp) || 0)
            : Math.abs(Number(op.valorOp) || 0);
          return `
            <tr>
              <td>${dataBR(op.data)}</td>
              <td>${op.nota || "—"}</td>
              <td><strong>${op.ativo || "—"}</strong></td>
              <td><span class="badge">${op.tipo || "—"}</span></td>
              <td class="${op.cv === "V" ? "pos" : "neg"}"><strong>${op.cv === "P" || op.fifoPar ? "C/V" : (op.cv || "—")}</strong></td>
              <td class="num">${numero(op.qtd, 2)}</td>
              <td class="num">${moeda(op.compra)}</td>
              <td class="num">${moeda(op.venda)}</td>
              <td class="num money ${valorNegociosComSinal >= 0 ? "pos" : "neg"}">${moeda(valorNegociosComSinal)}</td>
              <td class="num money neg">${moeda(op.totalCustos)}</td>
              <td class="num money ${Number(op.valorLiq) >= 0 ? "pos" : "neg"}" title="Valor dos negócios com sinal + custos com sinal">${moeda(op.valorLiq)}</td>
              <td>${op.dc || "—"}</td>
            </tr>
          `;
        }).join("") : `<tr><td colspan="12" style="text-align:center;padding:20px;color:var(--muted)">Nenhuma operação para o filtro selecionado.</td></tr>`;
        }

        if ($d("dadosDiagnostico")) {
          $d("dadosDiagnostico").textContent = relatorio.length
            ? relatorio.map((item) => `${item.arquivo}: ${item.status} · ${item.operacoes || 0} operação(ões) · ${item.paginas || 0} página(s)${item.detalhe ? `\n${item.detalhe}` : ""}`).join("\n\n")
            : "Nenhum arquivo processado.";
        }
      }

      async function processar() {
        const files = $d("dadosArquivos")?.files;
        if (!files || !files.length) {
          if ($d("dadosStatus")) $d("dadosStatus").textContent = "Selecione um PDF";
          return;
        }
        if (!window.IndexExtractorClear) {
          if ($d("dadosStatus")) $d("dadosStatus").textContent = "Núcleo não carregado";
          return;
        }
        if (window.pdfjsLib?.GlobalWorkerOptions) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        }
        const button = $d("btnDadosProcessar");
        if (button) button.disabled = true;
        if ($d("dadosStatus")) $d("dadosStatus").textContent = "Processando…";
        try {
          const result = await window.IndexExtractorClear.importarArquivos(files, {
            onProgress: ({ indice, total, arquivo, status }) => {
              const pct = total ? Math.round((indice / total) * 100) : 0;
              if ($d("dadosProgressBar")) $d("dadosProgressBar").style.width = `${pct}%`;
              if ($d("dadosProgressText")) $d("dadosProgressText").textContent = `${status}: ${arquivo || "arquivo"} (${indice}/${total})`;
            }
          });
          operacoes = result.operacoes || [];
          relatorio = result.relatorio || [];
          logs = result.logs || [];
          if ($d("dadosStatus")) $d("dadosStatus").textContent = `${operacoes.length} operação(ões) extraída(s)`;
          render();
        } catch (error) {
          if ($d("dadosStatus")) $d("dadosStatus").textContent = "Erro na importação";
          if ($d("dadosProgressText")) $d("dadosProgressText").textContent = String(error?.message || error);
        } finally {
          if (button) button.disabled = false;
        }
      }

      function exportar() {
        const text = window.IndexExtractorClear?.montarLogOperacoes
          ? window.IndexExtractorClear.montarLogOperacoes(listaFiltrada())
          : "";
        if (!text) return;
        const blob = new Blob([text], { type: "text/tab-separated-values;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `extrator-clear-${new Date().toISOString().slice(0, 10)}.tsv`;
        a.click();
        URL.revokeObjectURL(a.href);
      }

      function limpar() {
        operacoes = [];
        relatorio = [];
        logs = [];
        if ($d("dadosArquivos")) $d("dadosArquivos").value = "";
        if ($d("dadosProgressBar")) $d("dadosProgressBar").style.width = "0%";
        if ($d("dadosProgressText")) $d("dadosProgressText").textContent = "Nenhum processamento iniciado.";
        if ($d("dadosStatus")) $d("dadosStatus").textContent = "Aguardando arquivos";
        render();
      }

      function init() {
        $d("btnDadosProcessar")?.addEventListener("click", processar);
        $d("btnDadosExportar")?.addEventListener("click", exportar);
        $d("btnDadosLimpar")?.addEventListener("click", limpar);
        $d("dadosFiltro")?.addEventListener("change", render);
        render();
      }

      return { init, render };
    })();
    window.DataCenterModule.init();
