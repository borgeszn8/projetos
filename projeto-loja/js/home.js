/* =========================================================================
   home.js — Vitrine pública (index.html)
   Hero, barra de pesquisa, categorias, lançamentos, destaques por classe,
   simulador rápido, depoimentos e lojas. Tudo lido da camada de dados,
   então veículos cadastrados no painel administrativo aparecem aqui.
   ========================================================================= */

/* Tons de ambiente do estúdio em cada slide (realçam carros escuros) */
const FUNDOS_HERO = ['#5a1018', '#4a4d55', '#23395f', '#5c5c63', '#3d2a2e'];

function renderHero() {
  const raiz = $('#hero');
  if (!raiz) return;
  let vs = getVeiculosVitrine().filter(v => v.destaque).slice(0, 5);
  if (vs.length < 3) vs = getVeiculosVitrine().slice(0, 4);
  $('.hero-slides', raiz).innerHTML = vs.map((v, i) => `
    <div class="slide" role="group" aria-roledescription="slide" aria-label="${i + 1} de ${vs.length}: ${esc(nomeVeiculo(v))}" data-cor="${FUNDOS_HERO[i % FUNDOS_HERO.length]}">
      <div class="slide-bg"></div>
      <img class="slide-carro" src="${imgVeiculo(v)}" alt="${esc(`${v.marca} ${v.modelo} ${v.versao}`)}">
      <div class="container slide-conteudo">
        <div class="slide-esq">
          <span class="eyebrow">${v.selos.includes('lancamento') ? 'Lançamento ' + v.anoModelo : nomeClasse(v.classe) + ' · ' + v.anoModelo}</span>
          <h2>${v.selos.includes('lancamento') ? 'Novo ' : ''}${esc(v.marca)} ${esc(v.modelo)}</h2>
          <p class="slide-preco">${v.condicao === 'novo' ? 'a partir de' : 'por'} <strong>${fmt.moeda0(v.preco)}</strong></p>
          <div class="slide-btns">
            <a class="btn btn-primario" href="${pagina('veiculo.html?id=' + v.id)}">Ver detalhes ${icone('arrow-right')}</a>
            <a class="btn btn-contorno-claro" href="${pagina('test-drive.html?veiculo=' + v.id)}">Agendar test drive</a>
          </div>
        </div>
        <p class="slide-dir">${esc(CONFIG.CLASSES.find(c => c.id === v.classe)?.frase || '')} ${v.potencia} cv · ${esc(v.consumo)}.</p>
      </div>
    </div>`).join('');
  $$('.slide', raiz).forEach(s => s.style.setProperty('--slide-cor', s.dataset.cor));
  $('.hero-indicadores', raiz).innerHTML = vs.map((v, i) => `<button type="button" class="indicador" aria-label="Ir para o slide ${i + 1}: ${esc(nomeVeiculo(v))}"><span><i></i></span></button>`).join('');
  icones();
  new Carrossel(raiz, { intervalo: 5500 });
}

/* ---------- Barra de pesquisa (filtros passados pela URL) ---------- */
const FAIXAS_PRECO = [['', 'Qualquer valor'], ['0-100000', 'Até R$ 100 mil'], ['100000-200000', 'R$ 100 a 200 mil'], ['200000-350000', 'R$ 200 a 350 mil'], ['350000-', 'Acima de R$ 350 mil']];
function initBuscaHero() {
  const form = $('#busca-form');
  if (!form) return;
  const vs = getVeiculosVitrine();
  const marcas = [...new Set(vs.map(v => v.marca))].sort();
  const anos = [...new Set(vs.map(v => v.anoModelo))].sort((a, b) => b - a);
  $('#bh-marca').innerHTML = '<option value="">Todas</option>' + marcas.map(m => `<option>${esc(m)}</option>`).join('');
  $('#bh-classe').innerHTML = '<option value="">Todas</option>' + CONFIG.CLASSES.map(c => `<option value="${c.id}">${c.nome}</option>`).join('');
  $('#bh-preco').innerHTML = FAIXAS_PRECO.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
  $('#bh-ano').innerHTML = '<option value="">Todos</option>' + anos.map(a => `<option>${a}</option>`).join('');
  const atualizarModelos = () => {
    const m = $('#bh-marca').value;
    const modelos = [...new Set(vs.filter(v => !m || v.marca === m).map(v => v.modelo))].sort();
    $('#bh-modelo').innerHTML = '<option value="">Todos</option>' + modelos.map(x => `<option>${esc(x)}</option>`).join('');
  };
  $('#bh-marca').addEventListener('change', atualizarModelos);
  atualizarModelos();
  let condicao = '';
  ativarAbas($('#busca-abas'), v => { condicao = v; });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (condicao) p.set('condicao', condicao);
    [['marca', 'bh-marca'], ['modelo', 'bh-modelo'], ['classe', 'bh-classe'], ['ano', 'bh-ano']].forEach(([k, id]) => { const v = $('#' + id).value; if (v) p.set(k, v); });
    const preco = $('#bh-preco').value;
    if (preco) { const [min, max] = preco.split('-'); if (min) p.set('precoMin', min); if (max) p.set('precoMax', max); }
    location.href = pagina('catalogo.html?' + p.toString());
  });
}

/* ---------- Categorias ---------- */
function renderCategorias() {
  const alvo = $('#grade-categorias');
  if (!alvo) return;
  const vs = getVeiculosVitrine();
  $('#chips-classes').innerHTML = CONFIG.CLASSES.map(c => `<a class="chip" href="${pagina('categoria.html?classe=' + c.id)}">${c.nome}</a>`).join('');
  alvo.innerHTML = CONFIG.CLASSES.map((c, i) => `
    <a class="card-categoria reveal" href="${pagina('categoria.html?classe=' + c.id)}" aria-label="${c.nome}: ${vs.filter(v => v.classe === c.id).length} veículos disponíveis">
      <h3>${c.nome}</h3><p>${c.frase}</p>
      <img src="${carroSVG(c.id, i % 2 ? '#1c1c1e' : '#d9d9dc')}" alt="" aria-hidden="true">
      <span class="cc-qtd">${vs.filter(v => v.classe === c.id).length} disponíveis</span>
      <span class="btn-seta" aria-hidden="true">${icone('arrow-right')}</span>
    </a>`).join('');
  const marcas = [...new Set(vs.map(v => v.marca))].sort();
  $('#marcas').innerHTML = marcas.map(m => `<a href="${pagina('catalogo.html?marca=' + encodeURIComponent(m))}">${esc(m)}</a>`).join('');
}

/* ---------- Lançamentos (cards com ficha rápida) ---------- */
function cardLancamento(v, destaque) {
  return `<article class="card-lanc ${destaque ? 'destaque' : ''}">
    <div class="cl-topo"><h3>${esc(v.marca)} ${esc(v.modelo)}<small>${esc(v.versao)}</small></h3><span class="selo selo-vermelho">Lançamento</span></div>
    <img src="${imgVeiculo(v)}" alt="${esc(`${v.marca} ${v.modelo} ${v.versao}`)}" loading="lazy">
    <ul class="cl-info">
      <li><span>Ano/modelo</span><b>${v.ano}/${v.anoModelo}</b></li>
      <li><span>Motor</span><b>${esc(v.motor)}</b></li>
      <li><span>Potência</span><b>${v.potencia} cv</b></li>
      <li><span>Câmbio</span><b>${v.cambio}</b></li>
      <li class="cl-largo"><span>${v.combustivel === 'Elétrico' ? 'Autonomia' : 'Consumo'}</span><b>${esc(v.consumo)}</b></li>
    </ul>
    <div class="cl-base"><div><small>a partir de</small><strong>${fmt.moeda0(v.preco)}</strong></div>
      <a href="${pagina('veiculo.html?id=' + v.id)}" class="btn-seta" aria-label="Ver detalhes do ${esc(nomeVeiculo(v))}">${icone('arrow-up-right')}</a></div>
  </article>`;
}
function renderLancamentos() {
  const alvo = $('#trilho-lanc');
  if (!alvo) return;
  const vs = getVeiculosVitrine(v => v.selos.includes('lancamento')).filter(v => v.selos.includes('lancamento')).slice(0, 4);
  alvo.innerHTML = vs.map((v, i) => cardLancamento(v, i === 0)).join('') || estadoVazio('Sem lançamentos', 'Nenhum lançamento cadastrado no momento.');
  ativarTrilho(alvo, $('#lanc-ant'), $('#lanc-prox'));
}

/* ---------- Destaques / estoque por classe (abas estilo Mercedes) ---------- */
function renderDestaques() {
  const abas = $('#abas-destaque');
  if (!abas) return;
  abas.innerHTML = `<button type="button" role="tab" class="aba ativo" aria-selected="true" data-valor="">Todos</button>` +
    CONFIG.CLASSES.map(c => `<button type="button" role="tab" class="aba" aria-selected="false" tabindex="-1" data-valor="${c.id}">${c.nome}</button>`).join('');
  const grade = $('#grade-destaques');
  const desenhar = classe => {
    let vs = getVeiculosVitrine().filter(v => !classe || v.classe === classe);
    vs = classe ? vs : vs.sort((a, b) => (b.destaque - a.destaque) || b.views - a.views);
    grade.innerHTML = vs.slice(0, 8).map(v => cardVeiculo(v)).join('') || estadoVazio('Nada por aqui', 'Ainda não há veículos desta classe no estoque.');
    $('#link-classe').href = classe ? pagina('categoria.html?classe=' + classe) : pagina('catalogo.html');
    icones();
  };
  ativarAbas(abas, desenhar);
  desenhar('');
}

/* ---------- Simulador rápido ---------- */
function initSimRapido() {
  const form = $('#sim-rapido-form');
  if (!form) return;
  const valor = $('#sr-valor'), entrada = $('#sr-entrada'), prazo = $('#sr-prazo');
  const calc = () => {
    const v = +valor.value, en = Math.min(+entrada.value, v);
    entrada.max = v;
    $('#sr-valor-out').textContent = fmt.moeda0(v);
    $('#sr-entrada-out').textContent = fmt.moeda0(en) + ` (${Math.round(en / v * 100)}%)`;
    const p = calcParcela(v, en, +prazo.value);
    $('#sr-parcela').textContent = fmt.moeda(p);
    $('#sr-detalhe').textContent = `${prazo.value}x · financiado ${fmt.moeda0(v - en)} · taxa ilustrativa ${(CONFIG.TAXA_MENSAL * 100).toFixed(2).replace('.', ',')}% a.m.`;
  };
  [valor, entrada, prazo].forEach(i => i.addEventListener('input', calc));
  form.addEventListener('submit', e => {
    e.preventDefault();
    location.href = pagina(`financiamento.html?valor=${valor.value}&entrada=${entrada.value}&prazo=${prazo.value}`);
  });
  calc();
}

/* ---------- Depoimentos (fictícios — exemplo do protótipo) ---------- */
function renderDepoimentos() {
  const alvo = $('#depoimentos');
  if (!alvo) return;
  const deps = [
    ['Comecei pelo site, terminei na loja e o vendedor já sabia de tudo que eu tinha simulado. Não precisei repetir nada.', 'Cliente Exemplo A', 'Comprou um SUV'],
    ['Agendei o test drive pelo celular em dois minutos. Atendimento impecável do começo ao fim.', 'Cliente Exemplo B', 'Comprou um elétrico'],
    ['Avaliaram meu usado na hora e acompanhei toda a documentação pela minha conta.', 'Cliente Exemplo C', 'Trocou de picape']
  ];
  alvo.innerHTML = deps.map(([t, n, s]) => `<figure class="depoimento reveal">
    <span class="tag-exemplo">Depoimento fictício — exemplo</span>
    <div class="estrelas" aria-label="Avaliação 5 de 5">${icone('star').repeat(5)}</div>
    <blockquote>“${t}”</blockquote>
    <footer><span class="avatar">${n.split(' ').pop()}</span><span><strong>${n}</strong><small>${s}</small></span></footer>
  </figure>`).join('');
}

/* ---------- Lojas (componente reutilizado em lojas.html) ---------- */
function cardLoja(l) {
  const mapa = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${l.endereco} ${l.cidade}`);
  return `<article class="card-loja reveal" id="${l.id}">
    <div class="mapa">${icone('map-pin')}<small>Mapa ilustrativo</small></div>
    <div class="corpo">
      <span class="selo selo-claro selo-topo">${esc(l.tipo)}</span>
      <h3>${esc(l.nome)}</h3>
      <p>${icone('map-pin')}<span>${esc(l.endereco)} — ${esc(l.cidade)} <small class="pendente">(${esc(l.obs || 'AINDA EM DEFINIÇÃO')})</small></span></p>
      <p>${icone('phone')}<span>${esc(l.telefone)}</span></p>
      <p>${icone('clock')}<span>${esc(l.horario)}</span></p>
      <div class="btns"><a class="btn btn-escuro btn-sm" href="${mapa}" target="_blank" rel="noopener">${icone('navigation')} Como chegar</a><a class="btn btn-contorno btn-sm" href="${pagina('test-drive.html?loja=' + l.id)}">Agendar visita</a></div>
    </div>
  </article>`;
}
function renderLojasHome() {
  const alvo = $('#lojas-home');
  if (alvo) alvo.innerHTML = getLojas().map(cardLoja).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.body.dataset.pagina !== 'home') return;
  renderHero();
  initBuscaHero();
  renderCategorias();
  renderLancamentos();
  renderDestaques();
  initSimRapido();
  renderDepoimentos();
  renderLojasHome();
  const promo = $('#promo-img'); if (promo) promo.src = carroSVG('suv', '#a3001a');
  icones();
  revelarAoRolar();
});
