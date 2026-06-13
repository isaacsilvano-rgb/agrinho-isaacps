// ==========================================
// 1. ESTADO DO JOGO E DADOS ESTRUTURAIS
// ==========================================

// O "GameState" agrupa todas as variáveis soltas. Facilita muito salvar o jogo!
let GameState = {
    moedas: 0,
    moedasTotais: 0, // Usado para desbloquear exibição na loja
    solo: 100.0,
    cliquesTotais: 0,
    itensComprados: { // Quantidade de cada item
        enxada: 0, trator: 0, adubo: 0, agrotoxico: 0, rotacao: 0, drone: 0, agrofloresta: 0
    },
    conquistasDesbloqueadas: [] // Guarda os IDs das conquistas já ganhas
};

// Dados Fixos do Jogo (Configurações da loja e conquistas)
const CONFIG_LOJA = {
    enxada: { nome: 'Enxada Melhorada', desc: '+1 Moeda/clique', custoBase: 15, c: 0, s: 0, bonusClique: 1, req: 0, eco: true },
    trator: { nome: 'Trator Antigo', desc: '+2 Moedas/s | -0.5 Solo/s', custoBase: 50, c: 2, s: -0.5, req: 0, eco: false },
    adubo: { nome: 'Adubo Orgânico', desc: '+1 Solo/s', custoBase: 100, c: 0, s: 1.0, req: 50, eco: true },
    agrotoxico: { nome: 'Pesticida Forte', desc: '+15 Moedas/s | -3 Solo/s', custoBase: 300, c: 15, s: -3.0, req: 150, eco: false },
    rotacao: { nome: 'Rotação de Culturas', desc: '+2 Solo/s', custoBase: 800, c: 0, s: 2.0, req: 400, eco: true },
    drone: { nome: 'Drone Agrícola', desc: '+50 Moedas/s | -2 Solo/s', custoBase: 2500, c: 50, s: -2.0, req: 1000, eco: false },
    agrofloresta: { nome: 'Agrofloresta', desc: '+20 Moedas/s | +5 Solo/s', custoBase: 5000, c: 20, s: 5.0, req: 2000, eco: true }
};

const CONFIG_CONQUISTAS = [
    { id: 'c1', nome: 'Primeira Semente', desc: 'Clique 1 vez.', req: () => GameState.cliquesTotais >= 1 },
    { id: 'c2', nome: 'Dedo Nervoso', desc: 'Clique 100 vezes.', req: () => GameState.cliquesTotais >= 100 },
    { id: 'c3', nome: 'Fazendeiro Mirim', desc: 'Acumule 500 moedas.', req: () => GameState.moedasTotais >= 500 },
    { id: 'c4', nome: 'Alerta Vermelho', desc: 'Deixe o solo chegar a 0%.', req: () => GameState.solo <= 0 },
    { id: 'c5', nome: 'Herói Verde', desc: 'Tenha +10 de recuperação de solo/seg.', req: () => calcularStatus().soloSec >= 10 }
];

// ==========================================
// 2. SISTEMA DE SAVE / LOAD NO NAVEGADOR
// ==========================================

function salvarJogo() {
    localStorage.setItem('agroclicker_save', JSON.stringify(GameState));
    mostrarToast('Progresso Salvo!', 'Seu jogo foi salvo com sucesso.');
}

function carregarJogo() {
    const saveData = localStorage.getItem('agroclicker_save');
    if (saveData) {
        // Copia os dados salvos para o Estado atual, prevenindo erros se atualizarmos o jogo depois
        Object.assign(GameState, JSON.parse(saveData));
    }
}

function resetarJogo() {
    if (confirm("Tem certeza? Todo o seu progresso e sustentabilidade serão perdidos!")) {
        localStorage.removeItem('agroclicker_save');
        location.reload(); // Recarrega a página
    }
}

// Auto-save a cada 10 segundos
setInterval(() => { salvarJogo(); }, 10000);

// ==========================================
// 3. LÓGICA E CÁLCULOS
// ==========================================

function calcularStatus() {
    let moedasSec = 0;
    let soloSec = 0;
    let bonusClick = 1;

    for (let key in CONFIG_LOJA) {
        let qtd = GameState.itensComprados[key];
        moedasSec += CONFIG_LOJA[key].c * qtd;
        soloSec += CONFIG_LOJA[key].s * qtd;
        if (CONFIG_LOJA[key].bonusClique) {
            bonusClick += CONFIG_LOJA[key].bonusClique * qtd;
        }
    }
    return { moedasSec, soloSec, bonusClick };
}

function getCustoAtual(itemKey) {
    let item = CONFIG_LOJA[itemKey];
    let qtdAtual = GameState.itensComprados[itemKey];
    // Fórmula de progressão de preço comum em jogos Idle (aumenta 15% a cada compra)
    return Math.floor(item.custoBase * Math.pow(1.15, qtdAtual));
}

window.comprarItem = function(itemKey) {
    let custo = getCustoAtual(itemKey);
    if (GameState.moedas >= custo) {
        GameState.moedas -= custo;
        GameState.itensComprados[itemKey]++;
        atualizarUI();
    }
}

// ==========================================
// 4. INTERFACE E EVENTOS (DOM)
// ==========================================

// Elementos HTML
const elMoedas = document.getElementById('moedas');
const elSolo = document.getElementById('solo');
const elMoedasSeg = document.getElementById('moedas-por-seg');
const elSoloSeg = document.getElementById('solo-por-seg');
const soilBar = document.getElementById('soil-bar');

function iniciarUI() {
    // Renderiza Loja
    const containerLoja = document.getElementById('loja');
    containerLoja.innerHTML = '';
    for (let key in CONFIG_LOJA) {
        let item = CONFIG_LOJA[key];
        let classeBtn = item.eco ? 'btn-buy eco' : 'btn-buy';
        
        containerLoja.innerHTML += `
            <div class="upgrade-card" id="card-${key}">
                <div>
                    <h3>${item.nome}</h3>
                    <p>${item.desc}</p>
                    <p style="color:var(--earth); font-weight:bold;">
                        Custo: <span id="custo-${key}">0</span> 💰
                    </p>
                </div>
                <button class="${classeBtn}" id="btn-${key}" onclick="comprarItem('${key}')">Comprar (0)</button>
            </div>
        `;
    }

    // Renderiza Conquistas
    const containerConquistas = document.getElementById('conquistas-container');
    containerConquistas.innerHTML = '';
    CONFIG_CONQUISTAS.forEach(c => {
        containerConquistas.innerHTML += `
            <div class="achievement-badge" id="badge-${c.id}" title="${c.desc}">
                ${c.nome}
            </div>
        `;
    });

    // Lógica das Abas (Tabs)
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove 'active' de todos
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
            // Adiciona no clicado
            btn.classList.add('active');
            document.getElementById(btn.dataset.tab).classList.add('active');
        });
    });

    // Botões de Configuração
    document.getElementById('btn-save').addEventListener('click', salvarJogo);
    document.getElementById('btn-reset').addEventListener('click', resetarJogo);
}

function atualizarUI() {
    let status = calcularStatus();
    // Penalidade por solo ruim
    let multiplicador = GameState.solo <= 0 ? 0.1 : 1; 

    // Atualiza Textos
    elMoedas.innerText = Math.floor(GameState.moedas);
    elSolo.innerText = GameState.solo.toFixed(1) + "%";
    elMoedasSeg.innerText = (status.moedasSec * multiplicador).toFixed(1) + " moedas / seg";
    elSoloSeg.innerText = (status.soloSec >= 0 ? "+" : "") + status.soloSec.toFixed(1) + " saúde / seg";

    // Atualiza Barra de Solo
    soilBar.style.width = `${GameState.solo}%`;
    if (GameState.solo <= 20) {
        soilBar.style.background = 'var(--alert)';
        elSolo.style.color = 'var(--alert)';
    } else {
        soilBar.style.background = 'var(--green-dark)';
        elSolo.style.color = 'var(--green-dark)';
    }

    // Atualiza Loja Dinamicamente
    for (let key in CONFIG_LOJA) {
        let item = CONFIG_LOJA[key];
        let card = document.getElementById(`card-${key}`);
        let custo = getCustoAtual(key);
        
        // Revela card se tiver moedas totais suficientes
        if (GameState.moedasTotais >= item.req) card.classList.add('visible');
        
        document.getElementById(`custo-${key}`).innerText = custo;
        let btn = document.getElementById(`btn-${key}`);
        btn.innerText = `Comprar (${GameState.itensComprados[key]})`;
        btn.disabled = GameState.moedas < custo;
    }

    // Verifica Conquistas
    CONFIG_CONQUISTAS.forEach(c => {
        if (!GameState.conquistasDesbloqueadas.includes(c.id) && c.req()) {
            GameState.conquistasDesbloqueadas.push(c.id);
            mostrarToast('🏆 Nova Conquista!', c.nome);
        }
        if (GameState.conquistasDesbloqueadas.includes(c.id)) {
            document.getElementById(`badge-${c.id}`).classList.add('unlocked');
        }
    });
}

// ==========================================
// 5. EVENTOS DO JOGADOR E EFEITOS VISUAIS
// ==========================================

document.getElementById('btn-plantar').addEventListener('click', (e) => {
    GameState.cliquesTotais++;
    let status = calcularStatus();
    
    let ganhoBase = status.bonusClick;
    let perdaBase = 0.5; // Perda de solo por clique
    let multiplicador = GameState.solo <= 0 ? 0.1 : 1; 
    let ganhoReal = ganhoBase * multiplicador;

    GameState.moedas += ganhoReal;
    GameState.moedasTotais += ganhoReal;
    GameState.solo -= perdaBase;
    
    if(GameState.solo < 0) GameState.solo = 0;

    // Criar efeito flutuante animado
    criarTextoFlutuante(e.clientX, e.clientY, `+${ganhoReal.toFixed(1)}`, 'var(--earth)');
    if(GameState.solo > 0) criarTextoFlutuante(e.clientX + 20, e.clientY + 20, `-${perdaBase}`, 'var(--alert)');

    atualizarUI();
});

function criarTextoFlutuante(x, y, texto, cor) {
    const el = document.createElement('div');
    el.className = 'floating-text';
    el.innerText = texto;
    el.style.color = cor;
    // Posição ajustada baseada no clique do mouse
    el.style.left = x + (Math.random() * 40 - 20) + 'px';
    el.style.top = y - 20 + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1000);
}

function mostrarToast(titulo, mensagem) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span>${titulo}</span>${mensagem}`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
}

// ==========================================
// 6. LOOP PRINCIPAL (Game Loop - Passivo)
// ==========================================

setInterval(() => {
    let status = calcularStatus();
    let multiplicador = GameState.solo <= 0 ? 0.1 : 1;
    
    GameState.moedas += status.moedasSec * multiplicador;
    GameState.moedasTotais += status.moedasSec * multiplicador;
    GameState.solo += status.soloSec;

    if (GameState.solo > 100) GameState.solo = 100;
    if (GameState.solo < 0) GameState.solo = 0;

    atualizarUI();
}, 1000); // Roda 1 vez por segundo

// ==========================================
// INICIALIZAÇÃO
// ==========================================
carregarJogo(); // Tenta puxar o save do navegador
iniciarUI();    // Monta a tela
atualizarUI();  // Preenche com os valores