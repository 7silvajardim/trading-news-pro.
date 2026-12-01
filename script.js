
let lancamentos = JSON.parse(localStorage.getItem("tradingPro")) || [];
let editandoId = null;
let grafico = null;

function moeda(valor) {
    return valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function salvar() {
    localStorage.setItem("tradingPro", JSON.stringify(lancamentos));
}

function adicionarLancamento() {
    const data = document.getElementById("data").value;
    const campoValor = document.getElementById("valor").value;
    const valor = Number(campoValor);
    const taxas = Number(document.getElementById("taxas").value || 0);
    const observacao = document.getElementById("observacao").value.trim();

    if (!data || campoValor === "") {
        alert("Preencha a data e o resultado.");
        return;
    }

    if (taxas < 0) {
        alert("As taxas não podem ser negativas.");
        return;
    }

    if (editandoId !== null) {
        const item = lancamentos.find(l => l.id === editandoId);

        if (item) {
            item.data = data;
            item.valor = valor;
            item.taxas = taxas;
            item.observacao = observacao;
        }

        editandoId = null;
    } else {
        lancamentos.push({
            id: Date.now(),
            data,
            valor,
            taxas,
            observacao
        });
    }

    salvar();
    limparCampos();
    atualizarDashboard();
}

function limparCampos() {
    document.getElementById("data").value = "";
    document.getElementById("valor").value = "";
    document.getElementById("taxas").value = "0";
    document.getElementById("observacao").value = "";
}

function excluirLancamento(id) {
    if (!confirm("Deseja excluir este lançamento?")) return;

    lancamentos = lancamentos.filter(l => l.id !== id);

    salvar();
    atualizarDashboard();
}

function editarLancamento(id) {
    const item = lancamentos.find(l => l.id === id);
    if (!item) return;

    document.getElementById("data").value = item.data;
    document.getElementById("valor").value = item.valor;
    document.getElementById("taxas").value = item.taxas;
    document.getElementById("observacao").value = item.observacao;

    editandoId = id;

    document.querySelector(".lancamento").scrollIntoView({
        behavior: "smooth"
    });
}

function escaparHTML(texto) {
    return String(texto).replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caractere]);
}

function formatarData(data) {
    const [ano, mes, dia] = data.split("-");
    return `${dia}/${mes}/${ano}`;
}

function atualizarDashboard() {
    const lucro = lancamentos
        .filter(l => l.valor > 0)
        .reduce((total, l) => total + l.valor, 0);

    const prejuizo = lancamentos
        .filter(l => l.valor < 0)
        .reduce((total, l) => total + Math.abs(l.valor), 0);

    const saldo = lancamentos
        .reduce((total, l) => total + l.valor - l.taxas, 0);

    const dias = new Set(lancamentos.map(l => l.data)).size;

    document.getElementById("lucro").textContent = moeda(lucro);
    document.getElementById("prejuizo").textContent = moeda(prejuizo);
    document.getElementById("saldo").textContent = moeda(saldo);
    document.getElementById("dias").textContent = dias;

    document.getElementById("saldo").style.color =
        saldo >= 0 ? "#28d98b" : "#ff5e70";

    const lista = document.getElementById("lista");

    const ordenados = [...lancamentos].sort((a, b) =>
        b.data.localeCompare(a.data) || b.id - a.id
    );

    lista.innerHTML = ordenados.map(l => `
        <div class="linha">
            <div>
                <strong>${escaparHTML(formatarData(l.data))}</strong>
                <br>
                <small>${escaparHTML(l.observacao || "Sem observações")}</small>
                <br>
                <small>Taxas: ${moeda(l.taxas)}</small>
            </div>

            <strong class="${l.valor >= 0 ? "positivo" : "negativo"}">
                ${l.valor > 0 ? "+" : ""}${moeda(l.valor)}
            </strong>

            <div class="acoes">
                <button class="btn-editar"
                    onclick="editarLancamento(${l.id})">Editar</button>

                <button class="btn-excluir"
                    onclick="excluirLancamento(${l.id})">Excluir</button>
            </div>
        </div>
    `).join("");

    atualizarGrafico();
}

function atualizarGrafico() {
    const agrupados = {};

    lancamentos.forEach(l => {
        agrupados[l.data] =
            (agrupados[l.data] || 0) + l.valor - l.taxas;
    });

    const datas = Object.keys(agrupados).sort();

    let acumulado = 0;

    const valores = datas.map(data => {
        acumulado += agrupados[data];
        return acumulado;
    });

    const ctx = document.getElementById("grafico");

    if (grafico) grafico.destroy();

    grafico = new Chart(ctx, {
        type: "line",
        data: {
            labels: datas.map(formatarData),
            datasets: [{
                label: "Resultado acumulado (R$)",
                data: valores,
                borderColor: "#38a3ff",
                backgroundColor: "rgba(56,163,255,0.15)",
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    labels: { color: "#aab8cc" }
                }
            },
            scales: {
                x: {
                    ticks: { color: "#8997aa" },
                    grid: { color: "#202d40" }
                },
                y: {
                    ticks: { color: "#8997aa" },
                    grid: { color: "#202d40" }
                }
            }
        }
    });
}

atualizarDashboard();
