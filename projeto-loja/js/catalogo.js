/* =========================================================================
   catalogo.js — Busca, filtros, ordenação e listagem de veículos
   Usado por catalogo.html, categoria.html, lancamentos.html e ofertas.html.
   Os filtros são lidos da URL (vindos da barra de pesquisa da home) e a URL
   é atualizada a cada mudança, para que a busca possa ser compartilhada.
   ========================================================================= */

const POR_PAGINA = 9;
const ORDENS = { relevancia: 'Mais relevantes', menor: 'Menor preço', maior: 'Maior preço', recentes: 'Mais recentes', km: 'Menor quilometragem' };

function estadoDaURL(preset) {
  const p = params();
  const lista = k => (p.get(k) || '').split(',').filter(Boolean);
  return {
    condicao: p.get('condicao') || '',
    marcas: lista('marca'),
    modelo: p.get('modelo') || '',
    classes: preset.classe ? [preset.classe] : lista('classe'),
    precoMin: +p.get('precoMin') || 0,
    precoMax: +p.get('precoMax') || 0,
    anoMin: +p.get('ano') || 0,
    kmMax: +p.get('kmMax') || 0,
    combustiveis: lista('combustivel'),
    cambios: lista('cambio'),
    cores: lista('cor'),
    lojas: lista('loja'),
    q: p.get('q') || '',
    favoritos: p.get('favoritos') === '1',
    ordem: p.get('ordem') || 'relevancia'
  };
}
function estadoParaURL(e, preset) {
  const p = new URLSearchParams();
  if (preset.classe) p.set('classe', preset.classe);
  if (e.condicao) p.set('condicao', e.condicao);
  if (e.marcas.length) p.set('marca', e.marcas.join(','));
  if (e.modelo) p.set('modelo', e.modelo);
  if (!preset.classe && e.classes.length) p.set('classe', e.classes.join(','));
  if (e.precoMin) p.set('precoMin', e.precoMin);
  if (e.precoMax) p.set('precoMax', e.precoMax);
  if (e.anoMin) p.set('ano', e.anoMin);
  if (e.kmMax) p.set('kmMax', e.kmMax);
  ['combustiveis:combustivel', 'cambios:cambio', 'cores:cor', 'lojas:loja'].forEach(par => { const [k, n] = par.split(':'); if (e[k].length) p.set(n, e[k].join(',')); });
  if (e.q) p.set('q', e.q);
  if (e.favoritos) p.set('favoritos', '1');
  if (e.ordem !== 'relevancia') p.set('ordem', e.ordem);
  history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
}

/** Aplica os filtros sobre a lista de veículos (função pura, reutilizável). */
function filtrarVeiculos(vs, e) {
  const q = e.q.toLowerCase();
  const favs = getFavoritos();
  let r = vs.filter(v =>
    (!e.condicao || v.condicao === e.condicao) &&
    (!e.marcas.length || e.marcas.includes(v.marca)) &&
    (!e.modelo || v.modelo === e.modelo) &&
    (!e.classes.length || e.classes.includes(v.classe)) &&
    (!e.precoMin || v.preco >= e.precoMin) &&
    (!e.precoMax || v.preco <= e.precoMax) &&
    (!e.anoMin || v.anoModelo >= e.anoMin) &&
    (!e.kmMax || v.km <= e.kmMax) &&
    (!e.combustiveis.length || e.combustiveis.includes(v.combustivel)) &&
    (!e.cambios.length || e.cambios.includes(v.cambio)) &&
    (!e.cores.length || e.cores.includes(v.cor)) &&
    (!e.lojas.length || e.lojas.includes(v.loja)) &&
    (!e.favoritos || favs.includes(v.id)) &&
    (!q || `${v.marca} ${v.modelo} ${v.versao} ${nomeClasse(v.classe)} ${v.combustivel}`.toLowerCase().includes(q))
  );
  const ord = {
    menor: (a, b) => a.preco - b.preco,
    maior: (a, b) => b.preco - a.preco,
    recentes: (a, b) => b.anoModelo - a.anoModelo || a.km - b.km,
    km: (a, b) => a.km - b.km,
    relevancia: (a, b) => (b.destaque - a.destaque) || (b.views - a.views)
  }[e.ordem] || (() => 0);
  return r.sort(ord);
}

function initCatalogo() {
  const raiz = $('#catalogo');
  if (!raiz) return;
  const tipo = document.body.dataset.pagina;
  const preset = {};
  if (tipo === 'categoria') {
    preset.classe = params().get('classe') || 'suv';
    if (!CONFIG.CLASSES.some(c => c.id === preset.classe)) preset.classe = 'suv';
  }
  const base = () => getVeiculosVitrine().filter(v =>
    tipo === 'lancamentos' ? v.selos.includes('lancamento') :
    tipo === 'ofertas' ? v.selos.includes('oferta') : true);

  // Banner da categoria
  if (preset.classe) {
    const c = CONFIG.CLASSES.find(x => x.id === preset.classe);
    document.title = `${c.nome} | ${BRAND_NAME}`;
    $('#cat-titulo').textContent = c.id === 'suv' ? 'SUVs — espaço e presença' : `${c.nome} — ${c.frase.split(',')[0].replace('.', '')}`;
    $('#cat-texto').textContent = c.frase + ' Confira os modelos novos e seminovos disponíveis nas nossas lojas.';
    $('#cat-trilha').textContent = c.nome;
    $('#cat-imagem').src = carroSVG(c.id, '#a3001a');
    $('#cat-outras').innerHTML = CONFIG.CLASSES.filter(x => x.id !== c.id).map(x => `<a class="chip" href="${pagina('categoria.html?classe=' + x.id)}">${x.nome}</a>`).join('');
  }

  let estado = estadoDaURL(preset);
  let mostrando = POR_PAGINA;
  let modoLista = false;
  try { modoLista = localStorage.getItem('loja_modoLista') === '1'; } catch (e) { /* ignore */ }

  if (estado.q) {
    const s = sessaoAtual();
    if (s && s.perfil === 'cliente') { const c = getCliente(s.id); salvarCliente({ id: s.id, buscas: [estado.q, ...(c.buscas || []).filter(b => b !== estado.q)].slice(0, 6) }); }
  }

  /* ----- Monta o formulário de filtros ----- */
  const todos = base();
  const marcas = [...new Set(todos.map(v => v.marca))].sort();
  const anos = [...new Set(getVeiculosVitrine().map(v => v.anoModelo))].sort((a, b) => b - a);
  const precoTeto = Math.ceil(Math.max(...getVeiculosVitrine().map(v => v.preco), 100000) / 50000) * 50000;
  const grupo = (titulo, conteudo, aberto = true) => `<details class="filtro-grupo" ${aberto ? 'open' : ''}><summary>${titulo}${icone('chevron-down')}</summary><div class="fg-corpo">${conteudo}</div></details>`;
  const checks = (nome, itens, sel) => itens.map(([v, t]) => `<label class="checkbox"><input type="checkbox" name="${nome}" value="${esc(v)}" ${sel.includes(v) ? 'checked' : ''}> ${esc(t)}</label>`).join('');
  $('#filtros-form').innerHTML = `
    ${grupo('Condição', `<div class="seg">${[['', 'Todos'], ['novo', 'Novos'], ['seminovo', 'Seminovos']].map(([v, t]) => `<label><input type="radio" name="condicao" value="${v}" ${estado.condicao === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`)}
    ${grupo('Marca', checks('marcas', marcas.map(m => [m, m]), estado.marcas))}
    ${grupo('Modelo', `<label for="f-modelo" class="sr-only">Modelo</label><select id="f-modelo" name="modelo"></select>`)}
    ${preset.classe ? '' : grupo('Classe / carroceria', checks('classes', CONFIG.CLASSES.map(c => [c.id, c.nome]), estado.classes))}
    ${grupo('Faixa de preço', `
      <div class="faixa"><label for="f-pmin">Mínimo</label><input type="range" id="f-pmin" name="precoMin" min="0" max="${precoTeto}" step="10000" value="${estado.precoMin || 0}"><output id="o-pmin"></output></div>
      <div class="faixa"><label for="f-pmax">Máximo</label><input type="range" id="f-pmax" name="precoMax" min="0" max="${precoTeto}" step="10000" value="${estado.precoMax || precoTeto}"><output id="o-pmax"></output></div>`)}
    ${grupo('Ano mínimo', `<label for="f-ano" class="sr-only">Ano mínimo</label><select id="f-ano" name="anoMin"><option value="0">Qualquer ano</option>${anos.map(a => `<option value="${a}" ${estado.anoMin === a ? 'selected' : ''}>${a} ou mais novo</option>`).join('')}</select>`, false)}
    ${grupo('Quilometragem', `<div class="faixa"><label for="f-km">Até</label><input type="range" id="f-km" name="kmMax" min="0" max="60000" step="5000" value="${estado.kmMax || 60000}"><output id="o-km"></output></div>`, false)}
    ${grupo('Combustível', checks('combustiveis', CONFIG.COMBUSTIVEIS.map(c => [c, c]), estado.combustiveis), false)}
    ${grupo('Câmbio', checks('cambios', CONFIG.CAMBIOS.map(c => [c, c]), estado.cambios), false)}
    ${grupo('Cor', `<div class="cores-filtro">${Object.entries(CORES_VEICULO).map(([n, hex]) => `<label class="cor-op" title="${n}"><input type="checkbox" name="cores" value="${n}" ${estado.cores.includes(n) ? 'checked' : ''}><span class="cor-bola" data-hex="${hex}"></span><span class="sr-only">${n}</span></label>`).join('')}</div>`, false)}
    ${grupo('Loja', checks('lojas', getLojas().map(l => [l.id, l.nome]), estado.lojas), false)}
    ${estado.favoritos ? `<label class="checkbox"><input type="checkbox" name="favoritos" checked> Somente favoritos</label>` : ''}`;
  $$('.cor-bola').forEach(s => s.style.setProperty('--cor', s.dataset.hex));
  $('#ordem').innerHTML = Object.entries(ORDENS).map(([v, t]) => `<option value="${v}" ${estado.ordem === v ? 'selected' : ''}>${t}</option>`).join('');

  const atualizarModelos = () => {
    const sel = $('#f-modelo');
    const modelos = [...new Set(todos.filter(v => !estado.marcas.length || estado.marcas.includes(v.marca)).map(v => v.modelo))].sort();
    if (estado.modelo && !modelos.includes(estado.modelo)) estado.modelo = '';
    sel.innerHTML = '<option value="">Todos os modelos</option>' + modelos.map(m => `<option ${estado.modelo === m ? 'selected' : ''}>${esc(m)}</option>`).join('');
  };
  const outputs = () => {
    $('#o-pmin').textContent = fmt.moeda0($('#f-pmin').value);
    $('#o-pmax').textContent = +$('#f-pmax').value >= precoTeto ? 'Sem limite' : fmt.moeda0($('#f-pmax').value);
    $('#o-km').textContent = +$('#f-km').value >= 60000 ? 'Qualquer km' : fmt.km($('#f-km').value);
  };
  atualizarModelos();
  outputs();

  /* ----- Lê o formulário para o estado ----- */
  const lerForm = () => {
    const f = $('#filtros-form');
    const marcados = n => $$(`input[name=${n}]:checked`, f).map(i => i.value);
    let pmin = +$('#f-pmin').value, pmax = +$('#f-pmax').value;
    if (pmin > pmax) [pmin, pmax] = [pmax, pmin];
    estado = Object.assign(estado, {
      condicao: $('input[name=condicao]:checked', f)?.value || '',
      marcas: marcados('marcas'),
      modelo: $('#f-modelo').value,
      classes: preset.classe ? [preset.classe] : marcados('classes'),
      precoMin: pmin, precoMax: pmax >= precoTeto ? 0 : pmax,
      anoMin: +$('#f-ano').value,
      kmMax: +$('#f-km').value >= 60000 ? 0 : +$('#f-km').value,
      combustiveis: marcados('combustiveis'), cambios: marcados('cambios'), cores: marcados('cores'), lojas: marcados('lojas'),
      favoritos: !!$('input[name=favoritos]:checked', f)
    });
  };

  /* ----- Chips de filtros ativos ----- */
  const chips = () => {
    const c = [];
    if (estado.q) c.push(['q', `Busca: “${estado.q}”`]);
    if (estado.condicao) c.push(['condicao', estado.condicao === 'novo' ? 'Novos' : 'Seminovos']);
    estado.marcas.forEach(m => c.push(['marcas:' + m, m]));
    if (estado.modelo) c.push(['modelo', estado.modelo]);
    if (!preset.classe) estado.classes.forEach(x => c.push(['classes:' + x, nomeClasse(x)]));
    if (estado.precoMin) c.push(['precoMin', 'A partir de ' + fmt.moeda0(estado.precoMin)]);
    if (estado.precoMax) c.push(['precoMax', 'Até ' + fmt.moeda0(estado.precoMax)]);
    if (estado.anoMin) c.push(['anoMin', estado.anoMin + '+']);
    if (estado.kmMax) c.push(['kmMax', 'Até ' + fmt.km(estado.kmMax)]);
    ['combustiveis', 'cambios', 'cores'].forEach(k => estado[k].forEach(x => c.push([k + ':' + x, x])));
    estado.lojas.forEach(l => c.push(['lojas:' + l, nomeLoja(l)]));
    if (estado.favoritos) c.push(['favoritos', 'Favoritos']);
    $('#chips-ativos').innerHTML = c.map(([k, t]) => `<button type="button" class="chip chip-filtro" data-remover="${esc(k)}" aria-label="Remover filtro ${esc(t)}">${esc(t)} ${icone('x')}</button>`).join('') +
      (c.length ? `<button type="button" class="link" data-limpar>Limpar filtros</button>` : '');
    $('#qtd-filtros').textContent = c.length ? `(${c.length})` : '';
  };

  /* ----- Renderização da grade ----- */
  const render = () => {
    const r = filtrarVeiculos(base(), estado);
    $('#resultado-qtd').textContent = `${r.length} ${r.length === 1 ? 'veículo encontrado' : 'veículos encontrados'}`;
    const grade = $('#grade-catalogo');
    grade.classList.toggle('modo-lista', modoLista);
    grade.innerHTML = r.length
      ? r.slice(0, mostrando).map(v => cardVeiculo(v, { lista: modoLista })).join('')
      : estadoVazio('Nenhum veículo encontrado', 'Tente remover alguns filtros ou ampliar a faixa de preço. Novos veículos chegam toda semana.', '<button type="button" class="btn btn-primario" data-limpar>Limpar filtros</button>');
    $('#carregar-mais').hidden = r.length <= mostrando;
    $('#carregar-mais').textContent = `Carregar mais (${r.length - mostrando} restantes)`;
    $$('[data-visao]').forEach(b => { const ativo = (b.dataset.visao === 'lista') === modoLista; b.classList.toggle('ativo', ativo); b.setAttribute('aria-pressed', ativo); });
    chips();
    estadoParaURL(estado, preset);
    icones();
  };

  /* ----- Eventos ----- */
  $('#filtros-form').addEventListener('input', e => {
    if (e.target.type === 'range') outputs();
    lerForm();
    if (e.target.name === 'marcas') atualizarModelos();
    mostrando = POR_PAGINA;
    render();
  });
  $('#filtros-form').addEventListener('submit', e => e.preventDefault());
  $('#ordem').addEventListener('change', e => { estado.ordem = e.target.value; render(); });
  $$('[data-visao]').forEach(b => b.addEventListener('click', () => {
    modoLista = b.dataset.visao === 'lista';
    try { localStorage.setItem('loja_modoLista', modoLista ? '1' : '0'); } catch (e) { /* ignore */ }
    render();
  }));
  $('#carregar-mais').addEventListener('click', () => { mostrando += POR_PAGINA; render(); });
  const limpar = () => {
    const fav = false;
    estado = Object.assign(estadoDaURL({}), { condicao: '', marcas: [], modelo: '', classes: preset.classe ? [preset.classe] : [], precoMin: 0, precoMax: 0, anoMin: 0, kmMax: 0, combustiveis: [], cambios: [], cores: [], lojas: [], q: '', favoritos: fav, ordem: estado.ordem });
    const f = $('#filtros-form');
    $$('input[type=checkbox]', f).forEach(i => { i.checked = false; });
    $('input[name=condicao][value=""]', f).checked = true;
    $('#f-pmin').value = 0; $('#f-pmax').value = precoTeto; $('#f-km').value = 60000; $('#f-ano').value = 0;
    atualizarModelos(); outputs();
    mostrando = POR_PAGINA;
    render();
    toast('Filtros limpos.', 'info');
  };
  raiz.addEventListener('click', e => {
    if (e.target.closest('[data-limpar]')) { limpar(); return; }
    const rem = e.target.closest('[data-remover]');
    if (!rem) return;
    const [k, v] = rem.dataset.remover.split(':');
    const f = $('#filtros-form');
    if (v !== undefined) { estado[k] = estado[k].filter(x => x !== v); const i = $(`input[name=${k}][value="${CSS.escape(v)}"]`, f); if (i) i.checked = false; if (k === 'marcas') atualizarModelos(); }
    else if (k === 'q') estado.q = '';
    else if (k === 'condicao') { estado.condicao = ''; $('input[name=condicao][value=""]', f).checked = true; }
    else if (k === 'modelo') { estado.modelo = ''; $('#f-modelo').value = ''; }
    else if (k === 'precoMin') { estado.precoMin = 0; $('#f-pmin').value = 0; }
    else if (k === 'precoMax') { estado.precoMax = 0; $('#f-pmax').value = precoTeto; }
    else if (k === 'anoMin') { estado.anoMin = 0; $('#f-ano').value = 0; }
    else if (k === 'kmMax') { estado.kmMax = 0; $('#f-km').value = 60000; }
    else if (k === 'favoritos') { estado.favoritos = false; const i = $('input[name=favoritos]', f); if (i) i.checked = false; }
    outputs();
    render();
  });
  // Gaveta de filtros no celular
  const gaveta = $('#filtros'), fundo = $('#filtros-fundo');
  const abrirGaveta = a => { gaveta.classList.toggle('aberto', a); fundo.classList.toggle('aberto', a); document.body.classList.toggle('sem-rolagem', a); $('#abrir-filtros').setAttribute('aria-expanded', a); if (a) $('#fechar-filtros').focus(); };
  $('#abrir-filtros').addEventListener('click', () => abrirGaveta(true));
  $('#fechar-filtros').addEventListener('click', () => abrirGaveta(false));
  $('#aplicar-filtros').addEventListener('click', () => abrirGaveta(false));
  fundo.addEventListener('click', () => abrirGaveta(false));
  gaveta.addEventListener('keydown', e => { if (e.key === 'Escape') abrirGaveta(false); });
  document.addEventListener('favoritos-alterados', () => { if (estado.favoritos) render(); });

  render();
}

document.addEventListener('DOMContentLoaded', initCatalogo);
