/* =========================================================================
   main.js — Componentes globais reutilizáveis
   Cabeçalho, mega menu, menu mobile, rodapé, banner de cookies, barra do
   comparador, cards de veículo, modais, toasts, layout dos painéis internos
   e utilitários (formatação, máscaras, validação, imagens placeholder).
   ========================================================================= */

/* ---------- Seletores e caminhos ---------- */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const BASE = location.pathname.replace(/\\/g, '/').includes('/pages/') ? '../' : '';
/** Monta um caminho a partir da raiz do projeto (funciona em index.html e em pages/). */
function url(p) { return BASE + p; }
function pagina(nome) { return url('pages/' + nome); }
function params() { return new URLSearchParams(location.search); }
function esc(t) { return String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function icones() { if (window.lucide) window.lucide.createIcons(); }
function icone(nome, extra = '') { return `<i data-lucide="${nome}" aria-hidden="true" ${extra}></i>`; }

/* ---------- Formatação (padrão brasileiro) ---------- */
const fmt = {
  moeda: v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
  moeda0: v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }),
  num: v => Number(v || 0).toLocaleString('pt-BR'),
  km: v => Number(v || 0).toLocaleString('pt-BR') + ' km',
  data: iso => iso ? new Date(iso).toLocaleDateString('pt-BR') : '—',
  hora: iso => iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '',
  dataHora: iso => iso ? `${fmt.data(iso)} às ${fmt.hora(iso)}` : '—',
  cpf: c => String(c || '').replace(/\D/g, '').replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4'),
  tel: t => String(t || '').replace(/\D/g, '').replace(/(\d{2})(\d{4,5})(\d{4})/, '($1) $2-$3')
};

/* ---------- Máscaras de dados pessoais (LGPD) ---------- */
function _mascarar() { return getSeguranca().mascararDados; }
function mascaraCPF(c) { const d = String(c || '').replace(/\D/g, ''); return _mascarar() ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : fmt.cpf(d); }
function mascaraTel(t) { const d = String(t || '').replace(/\D/g, ''); return _mascarar() ? `(${d.slice(0, 2)}) *****-${d.slice(-4)}` : fmt.tel(d); }
function mascaraEmail(e) { if (!e) return '—'; if (!_mascarar()) return e; const [u, dom] = e.split('@'); return u.slice(0, 2) + '***@' + dom; }

/* ---------- Validações ---------- */
function validarCPF(cpf) {
  const c = String(cpf).replace(/\D/g, '');
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  for (let t = 9; t < 11; t++) {
    let s = 0;
    for (let i = 0; i < t; i++) s += +c[i] * (t + 1 - i);
    if (((s * 10) % 11) % 10 !== +c[t]) return false;
  }
  return true;
}
function validarEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e).trim()); }
/** Aplica máscara visual de CPF enquanto digita. */
function mascararInputCPF(input) {
  input.addEventListener('input', () => {
    const d = input.value.replace(/\D/g, '').slice(0, 11);
    input.value = d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  });
}
function mascararInputTel(input) {
  input.addEventListener('input', () => {
    const d = input.value.replace(/\D/g, '').slice(0, 11);
    input.value = d.length > 10 ? d.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3') : d.replace(/(\d{2})(\d{0,4})(\d{0,4})/, '($1) $2-$3').replace(/[-\s()]+$/, '');
  });
}
/** Marca um campo como inválido com mensagem acessível. */
function erroCampo(input, msg) {
  const campo = input.closest('.campo') || input.parentElement;
  let el = campo.querySelector('.campo-erro');
  if (!el) { el = document.createElement('p'); el.className = 'campo-erro'; el.id = (input.id || uid('e')) + '-erro'; campo.appendChild(el); }
  el.textContent = msg || '';
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (msg) input.setAttribute('aria-describedby', el.id); else input.removeAttribute('aria-describedby');
  return !msg;
}

/* ---------- Financiamento ilustrativo (Tabela Price) ---------- */
function calcParcela(valor, entrada, meses, taxa = CONFIG.TAXA_MENSAL) {
  const pv = Math.max(0, valor - entrada);
  if (!pv || !meses) return 0;
  return pv * taxa / (1 - Math.pow(1 + taxa, -meses));
}
/** Data local no formato AAAA-MM-DD (evita o deslocamento de fuso do toISOString). */
function dataLocal(d = new Date()) { const x = new Date(d); return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function parcelaPadrao(preco) { return calcParcela(preco, preco * 0.4, 48); }

/* ---------- Imagens placeholder de veículos (SVG gerado) ----------
   Enquanto as fotos oficiais não chegam (AINDA EM DEFINIÇÃO), cada veículo
   recebe uma silhueta lateral no formato da sua carroceria e na cor escolhida.
   Para usar fotos reais basta preencher o array "fotos" do veículo. */
const FORMAS = {
  seda: { corpo: 'M28 128 C26 112 40 106 62 104 L120 98 C145 76 170 66 200 64 L250 64 C278 66 296 80 318 98 L360 104 C376 107 380 116 378 130 L376 138 L30 138 Z', vidro: 'M132 98 C152 80 172 72 200 71 L222 71 L222 98 Z M230 71 L250 71 C272 73 288 84 304 98 L230 98 Z', rodas: [100, 302] },
  suv: { corpo: 'M26 126 C24 108 34 100 56 98 L104 94 C122 70 138 54 170 52 L290 52 C312 54 324 70 338 92 L366 98 C380 102 382 112 380 126 L378 140 L28 140 Z', vidro: 'M118 94 C134 72 146 60 172 59 L220 59 L220 94 Z M228 59 L286 59 C304 61 314 76 324 94 L228 94 Z', rodas: [98, 306], r: 27 },
  hatch: { corpo: 'M40 136 L38 104 C40 80 60 60 96 56 L210 56 C238 58 258 76 280 96 L340 104 C356 108 360 118 358 130 L356 140 L42 140 Z', vidro: 'M56 96 C60 76 76 64 98 63 L150 63 L150 96 Z M158 63 L206 63 C228 65 244 78 262 96 L158 96 Z', rodas: [98, 296] },
  coupe: { corpo: 'M28 128 C28 114 42 108 64 106 L110 102 C140 80 170 68 205 66 L240 68 C270 72 300 88 320 102 L362 108 C378 112 380 120 378 132 L376 138 L30 138 Z', vidro: 'M126 102 C150 84 175 74 205 73 L215 73 L215 102 Z M222 73 L240 75 C262 79 284 90 300 102 L222 102 Z', rodas: [100, 304] },
  picape: { corpo: 'M24 132 L24 100 L170 100 L172 96 C190 66 208 56 236 56 L276 56 C296 58 308 72 320 94 L364 100 C378 104 382 112 380 126 L378 142 L26 142 Z', vidro: 'M186 94 C200 70 214 63 236 63 L250 63 L250 94 Z M258 63 L274 63 C290 65 300 78 308 94 L258 94 Z', rodas: [92, 306], r: 27, extra: '<path d="M24 100 L170 100" stroke="#000" stroke-opacity=".35" stroke-width="3"/>' },
  conversivel: { corpo: 'M28 128 C28 114 40 108 62 106 L250 106 L360 108 C376 112 380 120 378 132 L376 138 L30 138 Z', vidro: 'M250 106 L274 80 L281 80 L262 106 Z', rodas: [100, 304], extra: '<path d="M150 106 L150 90 Q160 84 170 90 L170 106 Z M196 106 L196 90 Q206 84 216 90 L216 106 Z" fill="#111"/>' },
  eletrico: { corpo: 'M30 128 C28 110 42 102 64 100 L112 96 C140 70 166 58 205 56 L246 58 C282 62 306 80 326 98 L364 104 C378 108 380 118 378 130 L376 140 L32 140 Z', vidro: 'M126 96 C150 74 172 64 205 63 L222 63 L222 96 Z M230 63 L246 64 C272 68 292 82 306 96 L230 96 Z', rodas: [100, 304], extra: '<path d="M340 110 L376 113" stroke="#9fe7ff" stroke-width="3" stroke-linecap="round"/>' },
  esportivo: { corpo: 'M24 130 C24 118 36 112 60 110 L120 106 C150 88 180 80 210 80 L236 82 C262 86 290 98 316 106 L370 114 C382 118 384 126 380 134 L378 140 L26 140 Z', vidro: 'M138 106 C160 92 184 86 210 86 L232 88 C254 92 274 100 292 106 Z', rodas: [98, 308], extra: '<path d="M20 108 L56 108 L56 113 L20 113 Z" fill="#111"/>' }
};
const _cacheImg = new Map();
/**
 * Gera a silhueta de um carro em SVG (data URI).
 * @param {string} classe  carroceria (suv, seda, hatch...)
 * @param {string} cor     cor hexadecimal da pintura
 * @param {object} opt     { fundo: 'nenhum'|'estudio'|'escuro', espelhar: bool, zoom: bool }
 */
function carroSVG(classe = 'seda', cor = '#17181a', opt = {}) {
  const chave = classe + cor + JSON.stringify(opt);
  if (_cacheImg.has(chave)) return _cacheImg.get(chave);
  const f = FORMAS[classe] || FORMAS.seda;
  const r = f.r || 25;
  const fundo = opt.fundo === 'estudio'
    ? '<defs><radialGradient id="bg" cx="50%" cy="60%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dcdcdc"/></radialGradient></defs><rect width="400" height="180" fill="url(#bg)"/>'
    : opt.fundo === 'escuro'
      ? '<defs><radialGradient id="bg" cx="50%" cy="65%" r="75%"><stop offset="0" stop-color="#3a3a3e"/><stop offset="1" stop-color="#0b0b0b"/></radialGradient></defs><rect width="400" height="180" fill="url(#bg)"/>'
      : '';
  const rodas = f.rodas.map(x => `<circle cx="${x}" cy="${150 - r + 10}" r="${r}" fill="#121212"/><circle cx="${x}" cy="${150 - r + 10}" r="${r * 0.58}" fill="#8d9196"/><circle cx="${x}" cy="${150 - r + 10}" r="${r * 0.2}" fill="#2a2a2d"/>`).join('');
  const vb = opt.zoom ? '170 40 230 110' : '0 0 400 180';
  const transf = opt.espelhar ? 'transform="translate(400 0) scale(-1 1)"' : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMidYMid meet">${fundo}
    <defs><linearGradient id="br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".45" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>
    <g ${transf}><ellipse cx="200" cy="152" rx="178" ry="9" fill="#000" opacity=".28"/>
    <path d="${f.corpo}" fill="${cor}"/><path d="${f.corpo}" fill="url(#br)"/>
    <path d="${f.vidro}" fill="#1b2430" opacity=".9"/>${f.extra || ''}
    <rect x="356" y="110" width="18" height="6" rx="3" fill="#f4f1de"/><rect x="28" y="110" width="12" height="6" rx="3" fill="#d90429"/>
    ${rodas}</g></svg>`;
  const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  _cacheImg.set(chave, uri);
  return uri;
}
/** Imagem principal de um veículo (foto real se houver, senão placeholder). */
function imgVeiculo(v, corNome, opt = {}) {
  if (v.fotos && v.fotos.length && !corNome) return /^(https?:|data:)/.test(v.fotos[0]) ? v.fotos[0] : url(v.fotos[0]);
  return carroSVG(v.classe, CORES_VEICULO[corNome || v.cor] || '#17181a', opt);
}
function nomeClasse(id) { const c = CONFIG.CLASSES.find(x => x.id === id); return c ? c.nome : id; }

/* ---------- Selos e card de veículo (componente reutilizável) ---------- */
function selosHTML(v) {
  const s = [`<span class="selo ${v.condicao === 'novo' ? 'selo-escuro' : 'selo-claro'}">${v.condicao === 'novo' ? 'Novo' : 'Seminovo'}</span>`];
  if (v.selos.includes('lancamento')) s.push('<span class="selo selo-branco">Lançamento</span>');
  if (v.selos.includes('oferta')) s.push('<span class="selo selo-vermelho">Oferta</span>');
  if (v.combustivel === 'Elétrico') s.push('<span class="selo selo-eletrico">Elétrico</span>');
  else if (v.combustivel === 'Híbrido') s.push('<span class="selo selo-eletrico">Híbrido</span>');
  if (v.status === 'Reservado') s.push('<span class="selo selo-claro">Reservado</span>');
  return s.join('');
}
function cardVeiculo(v, opt = {}) {
  const fav = getFavoritos().includes(v.id);
  const cmp = getComparar().includes(v.id);
  const link = pagina('veiculo.html?id=' + v.id);
  return `<article class="card-veiculo ${opt.lista ? 'card-lista' : ''}" data-id="${v.id}">
    <div class="cv-midia">
      <a href="${link}" class="cv-foto" tabindex="-1" aria-hidden="true"><img src="${imgVeiculo(v)}" alt="${esc(`${v.marca} ${v.modelo} ${v.versao} na cor ${v.cor}`)}" loading="lazy"></a>
      <div class="selos">${selosHTML(v)}</div>
      <button type="button" class="btn-icone cv-fav ${fav ? 'ativo' : ''}" data-fav="${v.id}" aria-pressed="${fav}" aria-label="${fav ? 'Remover dos' : 'Adicionar aos'} favoritos: ${esc(nomeVeiculo(v))}">${icone('heart')}</button>
    </div>
    <div class="cv-corpo">
      <p class="cv-marca">${esc(v.marca)} · ${v.ano}/${v.anoModelo}</p>
      <h3 class="cv-nome"><a href="${link}">${esc(v.modelo)}</a></h3>
      <p class="cv-versao">${esc(v.versao)}</p>
      <ul class="cv-specs">
        <li>${icone('gauge')} ${v.condicao === 'novo' ? '0 km' : fmt.km(v.km)}</li>
        <li>${icone('fuel')} ${v.combustivel}</li>
        <li>${icone('cog')} ${v.cambio}</li>
      </ul>
      <div class="cv-preco">
        ${v.precoAnterior ? `<s>${fmt.moeda0(v.precoAnterior)}</s>` : `<small>${v.condicao === 'novo' ? 'a partir de' : 'por'}</small>`}
        <strong>${fmt.moeda0(v.preco)}</strong>
        <span>ou 48x de ${fmt.moeda0(parcelaPadrao(v.preco))}*</span>
      </div>
      <div class="cv-acoes">
        <button type="button" class="btn btn-contorno btn-sm ${cmp ? 'ativo' : ''}" data-comparar="${v.id}" aria-pressed="${cmp}">${icone('git-compare')} ${cmp ? 'Comparando' : 'Comparar'}</button>
        <a class="btn btn-primario btn-sm" href="${link}">Ver detalhes</a>
      </div>
    </div>
  </article>`;
}
function estadoVazio(titulo, texto, acaoHTML = '') {
  return `<div class="vazio">${icone('search-x')}<h3>${titulo}</h3><p>${texto}</p>${acaoHTML}</div>`;
}

/* ---------- Toasts (mensagens de sucesso/erro) ---------- */
function toast(msg, tipo = 'sucesso') {
  let box = $('#toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('aria-live', 'polite'); box.setAttribute('role', 'status'); document.body.appendChild(box); }
  const t = document.createElement('div');
  t.className = 'toast toast-' + tipo;
  const ic = { sucesso: 'check-circle-2', erro: 'alert-circle', info: 'info', aviso: 'alert-triangle' }[tipo] || 'info';
  t.innerHTML = `${icone(ic)}<span>${esc(msg)}</span><button type="button" class="toast-x" aria-label="Fechar mensagem">${icone('x')}</button>`;
  box.appendChild(t);
  icones();
  const fechar = () => { t.classList.add('saindo'); setTimeout(() => t.remove(), 300); };
  t.querySelector('.toast-x').addEventListener('click', fechar);
  setTimeout(fechar, 4200);
}

/* ---------- Modal acessível ---------- */
function modal({ titulo, conteudo, acoes = [], largo = false, aoAbrir }) {
  const anterior = document.activeElement;
  const fundo = document.createElement('div');
  fundo.className = 'modal-fundo';
  const id = uid('m');
  fundo.innerHTML = `<div class="modal ${largo ? 'modal-largo' : ''}" role="dialog" aria-modal="true" aria-labelledby="${id}">
    <div class="modal-topo"><h2 id="${id}">${titulo}</h2><button type="button" class="btn-icone modal-x" aria-label="Fechar">${icone('x')}</button></div>
    <div class="modal-corpo">${conteudo}</div>
    ${acoes.length ? `<div class="modal-acoes">${acoes.map((a, i) => `<button type="button" class="btn ${a.classe || 'btn-contorno'}" data-acao="${i}">${a.texto}</button>`).join('')}</div>` : ''}
  </div>`;
  document.body.appendChild(fundo);
  document.body.classList.add('sem-rolagem');
  icones();
  requestAnimationFrame(() => fundo.classList.add('aberto'));
  const fechar = () => {
    fundo.classList.remove('aberto');
    document.body.classList.remove('sem-rolagem');
    document.removeEventListener('keydown', tecla);
    setTimeout(() => fundo.remove(), 200);
    if (anterior && anterior.focus) anterior.focus();
  };
  const tecla = e => {
    if (e.key === 'Escape') fechar();
    if (e.key === 'Tab') { // mantém o foco dentro do modal
      const foc = $$('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])', fundo).filter(x => !x.disabled);
      if (!foc.length) return;
      if (e.shiftKey && document.activeElement === foc[0]) { e.preventDefault(); foc[foc.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === foc[foc.length - 1]) { e.preventDefault(); foc[0].focus(); }
    }
  };
  document.addEventListener('keydown', tecla);
  fundo.addEventListener('click', e => { if (e.target === fundo) fechar(); });
  $('.modal-x', fundo).addEventListener('click', fechar);
  $$('[data-acao]', fundo).forEach(b => b.addEventListener('click', () => {
    const a = acoes[+b.dataset.acao];
    if (a.acao && a.acao(fundo) === false) return; // retornar false mantém aberto
    fechar();
  }));
  setTimeout(() => { const f = $('input, select, textarea', fundo) || $('.modal-x', fundo); f && f.focus(); }, 60);
  if (aoAbrir) aoAbrir(fundo);
  return { fechar, el: fundo };
}
function confirmar(titulo, texto, aoConfirmar, textoOk = 'Confirmar', perigo = false) {
  return modal({ titulo, conteudo: `<p>${texto}</p>`, acoes: [
    { texto: 'Cancelar', classe: 'btn-contorno' },
    { texto: textoOk, classe: perigo ? 'btn-perigo' : 'btn-primario', acao: aoConfirmar }
  ] });
}

/* ---------- Logo (placeholder até a logo oficial — AINDA EM DEFINIÇÃO) ---------- */
function logoHTML(claro = false) {
  if (CONFIG.USAR_LOGO_IMAGEM) return `<img src="${url(CONFIG.LOGO_ARQUIVO)}" alt="${esc(BRAND_NAME)}" class="logo-img">`;
  return `<span class="logo ${claro ? 'logo-claro' : ''}" title="${CONFIG.BRAND_PENDENTE ? 'Nome e logo AINDA EM DEFINIÇÃO' : ''}">${esc(BRAND_NAME)}<span class="logo-ponto" aria-hidden="true"></span></span>`;
}

/* ---------- Cabeçalho público ---------- */
const NAV = [
  { id: 'inicio', texto: 'Início', href: () => url('index.html') },
  { id: 'veiculos', texto: 'Veículos', href: () => pagina('catalogo.html'), mega: true },
  { id: 'lancamentos', texto: 'Lançamentos', href: () => pagina('lancamentos.html') },
  { id: 'ofertas', texto: 'Ofertas', href: () => pagina('ofertas.html') },
  { id: 'financiamento', texto: 'Financiamento', href: () => pagina('financiamento.html') },
  { id: 'lojas', texto: 'Lojas', href: () => pagina('lojas.html') },
  { id: 'contato', texto: 'Contato', href: () => pagina('contato.html') }
];
function linkConta() {
  const s = sessaoAtual();
  if (!s) return pagina('login.html');
  return pagina({ cliente: 'cliente.html', vendedor: 'vendedor.html', administrador: 'administrador.html' }[s.perfil]);
}
function linkFavoritos() {
  const s = sessaoAtual();
  return s && s.perfil === 'cliente' ? pagina('favoritos.html') : pagina('catalogo.html?favoritos=1');
}
function megaMenuHTML() {
  const vs = getVeiculosVitrine();
  return `<div class="mega" id="mega-veiculos" role="region" aria-label="Classes de veículos">
    <div class="mega-grade">
      ${CONFIG.CLASSES.map(c => `<a class="mega-item" href="${pagina('categoria.html?classe=' + c.id)}">
        <img src="${carroSVG(c.id, '#2a2a2d')}" alt="" aria-hidden="true">
        <span><strong>${c.nome}</strong><small>${vs.filter(v => v.classe === c.id).length} disponíveis</small></span></a>`).join('')}
    </div>
    <div class="mega-lado">
      <a href="${pagina('catalogo.html')}">${icone('layout-grid')} Todos os veículos</a>
      <a href="${pagina('catalogo.html?condicao=novo')}">${icone('sparkles')} Novos</a>
      <a href="${pagina('catalogo.html?condicao=seminovo')}">${icone('badge-check')} Seminovos</a>
      <a href="${pagina('comparar.html')}">${icone('git-compare')} Comparar veículos</a>
      <a href="${pagina('vender-meu-carro.html')}">${icone('repeat')} Vender meu carro</a>
    </div>
  </div>`;
}
function montarHeader() {
  const alvo = $('#cabecalho');
  if (!alvo) return;
  const ativo = document.body.dataset.menu;
  const s = sessaoAtual();
  alvo.className = 'cabecalho';
  alvo.innerHTML = `
    <a class="pular" href="#conteudo">Pular para o conteúdo</a>
    <div class="cab-pilula">
      <a href="${url('index.html')}" class="cab-logo" aria-label="${esc(BRAND_NAME)} — página inicial">${logoHTML()}</a>
      <nav class="cab-nav" aria-label="Menu principal"><ul>
        ${NAV.map(n => `<li class="${n.mega ? 'tem-mega' : ''}">
          <a href="${n.href()}" class="${ativo === n.id ? 'ativo' : ''}" ${ativo === n.id ? 'aria-current="page"' : ''}>${n.texto}</a>
          ${n.mega ? `<button type="button" class="mega-toggle" aria-expanded="false" aria-controls="mega-veiculos" aria-label="Abrir classes de veículos">${icone('chevron-down')}</button>${megaMenuHTML()}` : ''}
        </li>`).join('')}
      </ul></nav>
      <div class="cab-acoes">
        <form class="cab-busca" role="search" action="${pagina('catalogo.html')}">
          <label for="busca-rapida" class="sr-only">Buscar veículos</label>
          <input id="busca-rapida" name="q" type="search" placeholder="Buscar modelo ou marca">
          <button type="submit" class="btn-icone" aria-label="Buscar">${icone('search')}</button>
        </form>
        <a href="${linkFavoritos()}" class="btn-icone cab-fav" aria-label="Favoritos">${icone('heart')}<span class="contador" id="contador-fav">${getFavoritos().length}</span></a>
        <a href="${linkConta()}" class="btn-icone cab-conta ${s ? 'logado' : ''}" aria-label="${s ? 'Minha área — ' + esc(s.nome) : 'Entrar'}">${icone(s ? 'user-check' : 'user')}</a>
        <button type="button" class="btn-icone cab-hamburguer" aria-label="Abrir menu" aria-expanded="false" aria-controls="menu-mobile">${icone('menu')}</button>
      </div>
    </div>
    <div class="menu-mobile" id="menu-mobile" aria-hidden="true">
      <div class="mm-topo">${logoHTML(true)}<button type="button" class="btn-icone mm-fechar" aria-label="Fechar menu">${icone('x')}</button></div>
      <form class="mm-busca" role="search" action="${pagina('catalogo.html')}"><label for="busca-mm" class="sr-only">Buscar</label><input id="busca-mm" name="q" type="search" placeholder="Buscar veículos"><button class="btn btn-primario btn-sm" type="submit">Buscar</button></form>
      <nav aria-label="Menu mobile"><ul>
        ${NAV.map(n => n.mega
          ? `<li><details><summary>${n.texto} ${icone('chevron-down')}</summary><ul class="mm-sub">${CONFIG.CLASSES.map(c => `<li><a href="${pagina('categoria.html?classe=' + c.id)}">${c.nome}</a></li>`).join('')}<li><a href="${n.href()}">Ver todos</a></li></ul></details></li>`
          : `<li><a href="${n.href()}" class="${ativo === n.id ? 'ativo' : ''}">${n.texto}</a></li>`).join('')}
        <li><a href="${pagina('test-drive.html')}">Agendar test drive</a></li>
        <li><a href="${pagina('vender-meu-carro.html')}">Vender meu carro</a></li>
      </ul></nav>
      <a class="btn btn-primario btn-bloco" href="${linkConta()}">${s ? 'Minha área' : 'Entrar / Criar conta'}</a>
    </div>
    <div class="mm-fundo"></div>`;

  // Fundo sólido ao rolar
  const rolar = () => alvo.classList.toggle('solido', window.scrollY > 40 || document.body.dataset.cabecalho === 'solido');
  rolar();
  window.addEventListener('scroll', rolar, { passive: true });

  // Mega menu: abre no hover (CSS) e por clique/teclado no botão
  const li = $('.tem-mega', alvo), btnMega = $('.mega-toggle', alvo);
  btnMega.addEventListener('click', () => {
    const aberto = li.classList.toggle('aberto');
    btnMega.setAttribute('aria-expanded', aberto);
  });
  li.addEventListener('keydown', e => { if (e.key === 'Escape') { li.classList.remove('aberto'); btnMega.setAttribute('aria-expanded', 'false'); btnMega.focus(); } });
  document.addEventListener('click', e => { if (!li.contains(e.target)) { li.classList.remove('aberto'); btnMega.setAttribute('aria-expanded', 'false'); } });

  // Menu mobile (painel deslizante)
  const mm = $('#menu-mobile'), ham = $('.cab-hamburguer', alvo), fundoMM = $('.mm-fundo', alvo);
  const abrirMM = abrir => {
    mm.classList.toggle('aberto', abrir); fundoMM.classList.toggle('aberto', abrir);
    mm.setAttribute('aria-hidden', !abrir); ham.setAttribute('aria-expanded', abrir);
    document.body.classList.toggle('sem-rolagem', abrir);
    if (abrir) $('.mm-fechar', mm).focus(); else ham.focus();
  };
  ham.addEventListener('click', () => abrirMM(true));
  $('.mm-fechar', mm).addEventListener('click', () => abrirMM(false));
  fundoMM.addEventListener('click', () => abrirMM(false));
  mm.addEventListener('keydown', e => { if (e.key === 'Escape') abrirMM(false); });
}
function atualizarContadorFav() { const c = $('#contador-fav'); if (c) c.textContent = getFavoritos().length; }

/* ---------- Rodapé ---------- */
function montarFooter() {
  const alvo = $('#rodape');
  if (!alvo) return;
  alvo.className = 'rodape';
  alvo.innerHTML = `<div class="container">
    <div class="rod-topo">
      <div class="rod-marca">
        <a href="${url('index.html')}" aria-label="Página inicial">${logoHTML(true)}</a>
        <p>${esc(CONFIG.SLOGAN)} <small class="pendente">(slogan AINDA EM DEFINIÇÃO)</small></p>
        <div class="rod-redes">${CONFIG.REDES.map(r => `<a href="${r.url}" class="btn-icone" aria-label="${r.nome} (AINDA EM DEFINIÇÃO)" data-pendente="Redes sociais">${icone(r.icone)}</a>`).join('')}</div>
      </div>
      <form class="rod-news" data-newsletter novalidate>
        <h2>Receba ofertas e lançamentos</h2>
        <div class="campo-inline"><label for="news-rodape" class="sr-only">Seu e-mail</label>
        <input id="news-rodape" type="email" placeholder="Seu melhor e-mail" required><button class="btn btn-primario" type="submit">Assinar</button></div>
        <p class="rod-legal-mini">Ao assinar você concorda com a <a href="#" data-doc="privacidade">Política de Privacidade</a>. Você pode cancelar quando quiser.</p>
      </form>
    </div>
    <div class="rod-colunas">
      <div><h3>Veículos</h3><ul>${CONFIG.CLASSES.slice(0, 6).map(c => `<li><a href="${pagina('categoria.html?classe=' + c.id)}">${c.nome}</a></li>`).join('')}<li><a href="${pagina('lancamentos.html')}">Lançamentos</a></li><li><a href="${pagina('ofertas.html')}">Ofertas</a></li></ul></div>
      <div><h3>Institucional</h3><ul><li><a href="${pagina('lojas.html')}">Nossas lojas</a></li><li><a href="${pagina('vender-meu-carro.html')}">Vender meu carro</a></li><li><a href="${pagina('financiamento.html')}">Financiamento</a></li><li><a href="${pagina('comparar.html')}">Comparar veículos</a></li></ul></div>
      <div><h3>Atendimento</h3><ul><li><a href="${pagina('contato.html')}">Fale conosco</a></li><li><a href="${pagina('test-drive.html')}">Agendar test drive</a></li><li><a href="https://wa.me/${CONFIG.WHATSAPP}" target="_blank" rel="noopener">WhatsApp (AINDA EM DEFINIÇÃO)</a></li><li><a href="${pagina('login.html')}">Área do cliente</a></li></ul></div>
      <div><h3>Lojas</h3><ul>${getLojas().map(l => `<li><a href="${pagina('lojas.html#' + l.id)}">${esc(l.nome)}</a></li>`).join('')}<li><a href="${pagina('login.html?perfil=vendedor')}">Acesso da equipe</a></li></ul></div>
    </div>
    <div class="rod-base">
      <p>© ${new Date().getFullYear()} ${esc(BRAND_NAME)} <span class="pendente">[NOME DA MARCA — AINDA EM DEFINIÇÃO]</span> · CNPJ ${CONFIG.CNPJ} · ${CONFIG.ENDERECO_SEDE} · ${CONFIG.TELEFONE}</p>
      <nav aria-label="Links legais"><a href="#" data-doc="termos">Termos de uso</a><a href="#" data-doc="privacidade">Política de privacidade</a><a href="#" data-doc="acessibilidade">Acessibilidade</a><a href="#" data-cookies>Preferências de cookies</a></nav>
    </div>
  </div>`;
}
const DOCS = {
  termos: ['Termos de uso', 'Texto dos termos de uso (AINDA EM DEFINIÇÃO). Este é um protótipo: preços, ofertas e simulações são fictícios e ilustrativos.'],
  privacidade: ['Política de privacidade', 'Política de privacidade em conformidade com a LGPD (AINDA EM DEFINIÇÃO). Este protótipo não coleta dados reais: tudo fica apenas no seu navegador (LocalStorage) e pode ser apagado a qualquer momento.'],
  acessibilidade: ['Acessibilidade', 'O site oferece navegação por teclado, foco visível, textos alternativos, contraste adequado e respeita a preferência "reduzir movimento" do sistema.']
};

/* ---------- Banner de cookies (LGPD) ---------- */
function montarCookies(forcar = false) {
  const pref = DB.get('cookies', null);
  if (pref && !forcar) return;
  $('#banner-cookies')?.remove();
  const b = document.createElement('div');
  b.id = 'banner-cookies';
  b.className = 'banner-cookies';
  b.setAttribute('role', 'region');
  b.setAttribute('aria-label', 'Preferências de cookies');
  b.innerHTML = `<div><strong>Cookies e privacidade</strong><p>Usamos cookies essenciais para o site funcionar e, com sua permissão, cookies de desempenho e marketing. Você pode recusar os não essenciais.</p></div>
    <div class="bc-acoes"><button type="button" class="btn btn-contorno-claro btn-sm" data-ck="personalizar">Personalizar</button><button type="button" class="btn btn-contorno-claro btn-sm" data-ck="essenciais">Recusar não essenciais</button><button type="button" class="btn btn-primario btn-sm" data-ck="todos">Aceitar todos</button></div>`;
  document.body.appendChild(b);
  const salvar = p => { DB.set('cookies', p); b.remove(); toast('Preferências de cookies salvas.'); };
  b.addEventListener('click', e => {
    const a = e.target.closest('[data-ck]')?.dataset.ck;
    if (a === 'todos') salvar({ essenciais: true, desempenho: true, marketing: true });
    if (a === 'essenciais') salvar({ essenciais: true, desempenho: false, marketing: false });
    if (a === 'personalizar') {
      const atual = pref || { desempenho: false, marketing: false };
      modal({ titulo: 'Personalizar cookies', conteudo: `
        <label class="switch"><input type="checkbox" checked disabled><span></span> Essenciais (sempre ativos)</label>
        <label class="switch"><input type="checkbox" id="ck-desemp" ${atual.desempenho ? 'checked' : ''}><span></span> Desempenho e estatísticas</label>
        <label class="switch"><input type="checkbox" id="ck-mkt" ${atual.marketing ? 'checked' : ''}><span></span> Marketing personalizado</label>`,
        acoes: [{ texto: 'Salvar preferências', classe: 'btn-primario', acao: m => salvar({ essenciais: true, desempenho: $('#ck-desemp', m).checked, marketing: $('#ck-mkt', m).checked }) }] });
    }
  });
}

/* ---------- Barra flutuante do comparador ---------- */
function atualizarBarraComparar() {
  let bar = $('#barra-comparar');
  const lista = getComparar().map(getVeiculo).filter(Boolean);
  if (document.body.dataset.layout === 'painel' || document.body.dataset.pagina === 'comparar') { bar && bar.remove(); return; }
  if (!lista.length) { bar && bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'barra-comparar'; bar.className = 'barra-comparar'; document.body.appendChild(bar); }
  bar.innerHTML = `<div class="bcmp-itens">${lista.map(v => `<div class="bcmp-item"><img src="${imgVeiculo(v)}" alt=""><span>${esc(v.modelo)}</span><button type="button" class="btn-icone" data-comparar="${v.id}" aria-label="Remover ${esc(v.modelo)} da comparação">${icone('x')}</button></div>`).join('')}
    ${lista.length < 3 ? `<span class="bcmp-vaga">+ adicione até ${3 - lista.length}</span>` : ''}</div>
    <div class="bcmp-acoes"><button type="button" class="btn btn-contorno-claro btn-sm" data-limpar-comparar>Limpar</button><a href="${pagina('comparar.html')}" class="btn btn-primario btn-sm">Comparar (${lista.length})</a></div>`;
  icones();
}

/* ---------- Ações globais por delegação (favoritar, comparar, newsletter, docs) ---------- */
document.addEventListener('click', e => {
  const fav = e.target.closest('[data-fav]');
  if (fav) {
    const ativo = toggleFavorito(fav.dataset.fav);
    $$(`[data-fav="${fav.dataset.fav}"]`).forEach(b => { b.classList.toggle('ativo', ativo); b.setAttribute('aria-pressed', ativo); });
    atualizarContadorFav();
    toast(ativo ? 'Adicionado aos favoritos.' : 'Removido dos favoritos.', ativo ? 'sucesso' : 'info');
    document.dispatchEvent(new CustomEvent('favoritos-alterados'));
    return;
  }
  const cmp = e.target.closest('[data-comparar]');
  if (cmp) {
    const r = toggleComparar(cmp.dataset.comparar);
    if (r.cheio) { toast('Você pode comparar até 3 veículos. Remova um para adicionar outro.', 'aviso'); return; }
    $$(`[data-comparar="${cmp.dataset.comparar}"]`).forEach(b => {
      if (b.closest('#barra-comparar')) return;
      b.classList.toggle('ativo', r.ativo); b.setAttribute('aria-pressed', r.ativo);
      if (b.classList.contains('btn')) b.innerHTML = `${icone('git-compare')} ${r.ativo ? 'Comparando' : 'Comparar'}`;
    });
    icones();
    atualizarBarraComparar();
    document.dispatchEvent(new CustomEvent('comparar-alterado'));
    return;
  }
  if (e.target.closest('[data-limpar-comparar]')) {
    limparComparar(); atualizarBarraComparar();
    $$('[data-comparar].ativo').forEach(b => { b.classList.remove('ativo'); b.setAttribute('aria-pressed', 'false'); if (b.classList.contains('btn')) b.innerHTML = `${icone('git-compare')} Comparar`; });
    icones();
    document.dispatchEvent(new CustomEvent('comparar-alterado'));
    return;
  }
  const doc = e.target.closest('[data-doc]');
  if (doc) { e.preventDefault(); const [t, c] = DOCS[doc.dataset.doc]; modal({ titulo: t, conteudo: `<p>${c}</p>` }); return; }
  if (e.target.closest('[data-cookies]')) { e.preventDefault(); montarCookies(true); return; }
  const pend = e.target.closest('[data-pendente]');
  if (pend && pend.getAttribute('href') === '#') { e.preventDefault(); toast(`${pend.dataset.pendente}: AINDA EM DEFINIÇÃO pelo cliente.`, 'info'); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-newsletter]');
  if (!f) return;
  e.preventDefault();
  const inp = $('input[type=email]', f);
  if (!validarEmail(inp.value)) { erroCampo(inp, 'Informe um e-mail válido.'); inp.focus(); return; }
  erroCampo(inp, '');
  salvarNewsletter(inp.value.trim());
  inp.value = '';
  toast('Inscrição confirmada! (demonstração)');
});

/* ---------- Animação suave ao rolar ---------- */
function revelarAoRolar(raiz = document) {
  const els = $$('.reveal:not(.visivel)', raiz);
  if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('visivel')); return; }
  const io = new IntersectionObserver(ents => ents.forEach(en => { if (en.isIntersecting) { en.target.classList.add('visivel'); io.unobserve(en.target); } }), { threshold: 0.12 });
  els.forEach(e => io.observe(e));
}

/* ---------- Carrossel horizontal simples (lançamentos, mobile) ---------- */
function ativarTrilho(trilho, btnAnt, btnProx) {
  if (!trilho) return;
  const passo = () => (trilho.firstElementChild?.getBoundingClientRect().width || 300) + 20;
  btnAnt && btnAnt.addEventListener('click', () => trilho.scrollBy({ left: -passo(), behavior: 'smooth' }));
  btnProx && btnProx.addEventListener('click', () => trilho.scrollBy({ left: passo(), behavior: 'smooth' }));
}

/* ---------- Abas acessíveis genéricas ---------- */
function ativarAbas(container, aoTrocar) {
  const abas = $$('[role="tab"]', container);
  abas.forEach((aba, i) => {
    aba.addEventListener('click', () => selecionar(i));
    aba.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); selecionar((i + 1) % abas.length, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); selecionar((i - 1 + abas.length) % abas.length, true); }
    });
  });
  function selecionar(i, focar) {
    abas.forEach((a, j) => { a.setAttribute('aria-selected', i === j); a.tabIndex = i === j ? 0 : -1; a.classList.toggle('ativo', i === j); });
    if (focar) abas[i].focus();
    const painelId = abas[i].getAttribute('aria-controls');
    if (painelId && document.getElementById(painelId)) $$('[role="tabpanel"]', container.parentElement).forEach(p => { p.hidden = p.id !== painelId; });
    aoTrocar && aoTrocar(abas[i].dataset.valor, i);
  }
  return selecionar;
}

/* ---------- Layout dos painéis internos (cliente, vendedor, admin) ---------- */
const MENUS = {
  cliente: [
    ['visao', 'Visão geral', 'layout-dashboard', 'cliente.html'],
    ['favoritos', 'Meus favoritos', 'heart', 'favoritos.html'],
    ['propostas', 'Minhas propostas', 'file-text', 'propostas.html'],
    ['testdrives', 'Meus test drives', 'calendar-check', 'meus-test-drives.html'],
    ['simulacoes', 'Minhas simulações', 'calculator', 'cliente.html#simulacoes'],
    ['pedidos', 'Meus pedidos', 'package', 'meus-pedidos.html'],
    ['troca', 'Meu carro na troca', 'repeat', 'cliente.html#troca'],
    ['lojas', 'Lojas', 'map-pin', 'lojas.html'],
    ['perfil', 'Meu perfil', 'user-cog', 'perfil-cliente.html'],
    ['ajuda', 'Ajuda e suporte', 'life-buoy', 'contato.html']
  ],
  vendedor: [
    ['dashboard', 'Dashboard', 'layout-dashboard', 'vendedor.html'],
    ['buscar', 'Buscar cliente', 'search', 'buscar-cliente.html'],
    ['leads', 'Leads', 'user-plus', 'negociacao.html?status=Lead#kanban'],
    ['negociacoes', 'Negociações', 'handshake', 'negociacao.html#kanban'],
    ['agenda', 'Agenda de test drives', 'calendar-days', 'agenda.html'],
    ['estoque', 'Estoque', 'warehouse', 'estoque.html'],
    ['vendas', 'Minhas vendas', 'trophy', 'vendedor.html#vendas'],
    ['notificacoes', 'Notificações', 'bell', '#notificacoes'],
    ['perfil', 'Meu perfil', 'user-cog', 'vendedor.html#perfil']
  ],
  administrador: [
    ['visao', 'Visão geral', 'layout-dashboard', 'administrador.html'],
    ['estoque', 'Estoque', 'warehouse', 'estoque.html'],
    ['vendedores', 'Vendedores', 'users', 'vendedores.html'],
    ['unidades', 'Unidades/lojas', 'building-2', 'unidades.html'],
    ['clientes', 'Clientes', 'contact', 'buscar-cliente.html'],
    ['jornada', 'Jornada de compra', 'route', 'jornada.html'],
    ['relatorios', 'Relatórios', 'bar-chart-3', 'relatorios.html'],
    ['auditoria', 'Auditoria', 'scroll-text', 'seguranca.html#auditoria'],
    ['seguranca', 'Segurança', 'shield-check', 'seguranca.html'],
    ['config', 'Configurações', 'settings', 'administrador.html#config']
  ]
};
const ROTULO_PERFIL = { cliente: 'Área do cliente', vendedor: 'Área do vendedor', administrador: 'Área administrativa' };

function montarPainel() {
  const s = sessaoAtual();
  if (!s) return;
  // Páginas compartilhadas (ex.: estoque) usam o menu do perfil logado
  const perfil = s.perfil;
  const ativos = (document.body.dataset.menu || '').split(' ');
  const side = $('#sidebar'), top = $('#topbar');
  side.className = 'sidebar';
  side.setAttribute('aria-label', 'Menu ' + ROTULO_PERFIL[perfil]);
  side.innerHTML = `
    <div class="sb-topo"><a href="${url('index.html')}" aria-label="Ir para o site">${logoHTML(true)}</a><span class="sb-perfil">${ROTULO_PERFIL[perfil]}</span></div>
    <nav><ul>${MENUS[perfil].map(([id, txt, ic, href]) => `<li><a href="${href.startsWith('#') ? href : pagina(href)}" class="${ativos.includes(id) ? 'ativo' : ''}" ${ativos.includes(id) ? 'aria-current="page"' : ''} ${id === 'notificacoes' ? 'data-abrir-notif' : ''}>${icone(ic)}<span>${txt}</span></a></li>`).join('')}</ul></nav>
    <div class="sb-base"><a href="${url('index.html')}">${icone('globe')}<span>Ver site</span></a><button type="button" data-sair>${icone('log-out')}<span>Sair</span></button></div>`;
  const naoLidas = getNotificacoes(s.id).filter(n => !n.lida).length;
  top.className = 'topbar';
  top.innerHTML = `
    <button type="button" class="btn-icone tb-menu" aria-label="Abrir menu lateral" aria-expanded="false">${icone('panel-left')}</button>
    <div class="tb-titulo"><p>${ROTULO_PERFIL[perfil]}</p><h1>${esc(document.body.dataset.titulo || '')}</h1></div>
    <div class="tb-acoes">
      <div class="notif-wrap">
        <button type="button" class="btn-icone tb-notif" data-abrir-notif aria-label="Notificações (${naoLidas} não lidas)" aria-expanded="false">${icone('bell')}${naoLidas ? `<span class="contador">${naoLidas}</span>` : ''}</button>
        <div class="notif-painel" hidden></div>
      </div>
      <div class="tb-usuario"><span class="avatar">${esc(s.nome.split(' ').map(p => p[0]).slice(0, 2).join(''))}</span><span class="tb-nome">${esc(s.nome)}</span></div>
    </div>`;
  // Menu lateral adaptável (gaveta no mobile)
  const btn = $('.tb-menu', top);
  let fundo = $('.sb-fundo');
  if (!fundo) { fundo = document.createElement('div'); fundo.className = 'sb-fundo'; document.body.appendChild(fundo); }
  const abrir = a => { side.classList.toggle('aberto', a); fundo.classList.toggle('aberto', a); btn.setAttribute('aria-expanded', a); };
  btn.addEventListener('click', () => abrir(!side.classList.contains('aberto')));
  fundo.addEventListener('click', () => abrir(false));
  side.addEventListener('keydown', e => { if (e.key === 'Escape') abrir(false); });
  $('[data-sair]', side).addEventListener('click', () => confirmar('Sair da conta', 'Deseja realmente sair?', () => logout(), 'Sair'));
  // Notificações
  const painel = $('.notif-painel', top), bNotif = $('.tb-notif', top);
  const renderNotif = () => {
    const ns = getNotificacoes(s.id);
    painel.innerHTML = `<div class="np-topo"><strong>Notificações</strong><button type="button" class="link" data-marcar-lidas>Marcar como lidas</button></div>
      ${ns.length ? `<ul>${ns.map(n => `<li class="${n.lida ? '' : 'nao-lida'}"><a href="${n.link ? url(n.link) : '#'}">${esc(n.texto)}<small>${fmt.dataHora(n.data)}</small></a></li>`).join('')}</ul>` : '<p class="np-vazio">Nenhuma notificação.</p>'}`;
  };
  const abrirNotif = () => {
    const aberto = painel.hidden;
    renderNotif();
    painel.hidden = !aberto;
    bNotif.setAttribute('aria-expanded', aberto);
  };
  $$('[data-abrir-notif]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); abrir(false); abrirNotif(); }));
  painel.addEventListener('click', e => {
    if (e.target.closest('[data-marcar-lidas]')) { marcarNotificacoesLidas(s.id); renderNotif(); const c = $('.contador', bNotif); c && c.remove(); }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.notif-wrap')) { painel.hidden = true; bNotif.setAttribute('aria-expanded', 'false'); } });
}

/* ---------- Tabela adaptável (vira cards no celular via data-label) ---------- */
function tabelaHTML(colunas, linhas, vazio = 'Nenhum registro encontrado.') {
  if (!linhas.length) return `<p class="tabela-vazia">${vazio}</p>`;
  return `<div class="tabela-wrap"><table class="tabela"><thead><tr>${colunas.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead>
    <tbody>${linhas.map(l => `<tr>${l.map((cel, i) => `<td data-label="${colunas[i]}">${cel}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function statusBadge(st) {
  const mapa = { 'Aceita': 'ok', 'Venda fechada': 'ok', 'Realizado': 'ok', 'Disponível': 'ok', 'Ativo': 'ok', 'Entregue': 'ok',
    'Recusada': 'erro', 'Perdida': 'erro', 'Cancelado': 'erro', 'Vendido': 'erro', 'Inativo': 'erro', 'Exclusão': 'erro',
    'Contraproposta': 'aviso', 'Reservado': 'aviso', 'Proposta enviada': 'aviso', 'Edição': 'aviso', 'Envio de proposta': 'aviso' };
  return `<span class="badge badge-${mapa[st] || 'neutro'}">${esc(st)}</span>`;
}
/** Linha do tempo genérica: itens { data, titulo, texto, canal, icone } */
function timelineHTML(itens) {
  if (!itens.length) return '<p class="tabela-vazia">Nenhum registro na linha do tempo.</p>';
  return `<ol class="timeline">${itens.map((it, i) => `<li class="${it.classe || ''}">
    <span class="tl-ponto">${icone(it.icone || 'circle')}</span>
    <div class="tl-corpo" ${it.clicavel ? `tabindex="0" role="button" data-tl="${i}"` : ''}>
      <p class="tl-meta">${it.data ? fmt.dataHora(it.data) : ''} ${it.canal ? `<span class="canal canal-${String(it.canal).toLowerCase().replace(/\W/g, '')}">${esc(it.canal)}</span>` : ''}</p>
      <strong>${esc(it.titulo)}</strong>${it.texto ? `<p>${esc(it.texto)}</p>` : ''}
    </div></li>`).join('')}</ol>`;
}
const ICONE_JORNADA = { favorito: 'heart', simulacao: 'calculator', contato: 'message-circle', testdrive: 'car', proposta: 'file-text', contraproposta: 'repeat', venda: 'badge-check', negociacao: 'handshake', pedido: 'package', visita: 'store', lead: 'user-plus' };

/* ---------- Inicialização comum ---------- */
document.addEventListener('DOMContentLoaded', () => {
  document.title = document.title.replace('MARCA', BRAND_NAME);
  $$('[data-logo]').forEach(el => { el.innerHTML = logoHTML(el.dataset.logo === 'claro'); });
  $$('[data-slogan]').forEach(el => { el.textContent = CONFIG.SLOGAN; });
  $$('[data-marca]').forEach(el => { el.textContent = BRAND_NAME; });
  if (document.body.dataset.layout === 'painel') montarPainel();
  else { montarHeader(); montarFooter(); }
  montarCookies();
  atualizarBarraComparar();
  icones();
  revelarAoRolar();
});
