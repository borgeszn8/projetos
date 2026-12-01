/* =========================================================================
   administrador.js — Área administrativa
   Visão geral, estoque (compartilhado com vendedores, em modo consulta),
   vendedores, unidades, relatórios (Chart.js), jornada de compra integrada
   e segurança/auditoria (LGPD).
   ========================================================================= */

const COR = { preto: '#0B0B0B', vermelho: '#D90429', grafite: '#2A2A2D', cinza: '#8a8a90', cinzaClaro: '#cfcfd4' };
const PALETA = [COR.vermelho, COR.preto, '#5c5c63', '#a8031f', COR.cinza, '#3a3a3e', '#ff6b81', COR.cinzaClaro];
function admin() { const s = sessaoAtual(); return s && s.perfil === 'administrador'; }
function kpiA(ic, rot, val, sub = '', escuro = false, href = '') {
  const tag = href ? 'a' : 'div';
  return `<${tag} class="kpi ${escuro ? 'escuro' : ''}" ${href ? `href="${href}"` : ''}><span class="kpi-ic">${icone(ic)}</span><small>${rot}</small><strong>${val}</strong>${sub ? `<span>${sub}</span>` : ''}</${tag}>`;
}
function grafico(id, config) {
  const el = document.getElementById(id);
  if (!el || !window.Chart) { if (el) el.parentElement.innerHTML = '<p class="tabela-vazia">Gráfico indisponível (Chart.js não carregou — verifique a conexão).</p>'; return; }
  Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
  Chart.defaults.color = '#3a3a3e';
  return new Chart(el, config);
}
const optsBase = (extra = {}) => Object.assign({ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, grid: { color: '#ececef' } } } }, extra);
const optsPizza = { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'right' } } };

/* ---------- Visão geral ---------- */
function renderAdminDashboard() {
  const alvo = $('#dash-admin');
  if (!alvo) return;
  const vs = getVeiculos();
  const estoque = vs.filter(v => v.status !== 'Vendido');
  const vendedores = getVendedores();
  const vendasMes = vendedores.reduce((a, v) => a + v.vendasMes, 0);
  const fat = ESTATISTICAS.faturamentoMes[5] * 1e6;
  const leads = ESTATISTICAS.funil.leads + getNegociacoes(n => n.status === 'Lead').length;
  const conv = (ESTATISTICAS.funil.venda / ESTATISTICAS.funil.leads * 100).toFixed(1).replace('.', ',');
  const ativ = [
    ...getJornada().slice(0, 6).map(j => ({ data: j.data, titulo: `${getCliente(j.clienteId)?.nome || 'Cliente'} · ${j.canal}${j.loja ? ' — ' + nomeLoja(j.loja) : ''}`, texto: j.descricao, icone: ICONE_JORNADA[j.tipo] || 'circle', canal: j.canal })),
    ...getAuditoria().slice(0, 4).map(a => ({ data: a.data, titulo: `${a.usuario} — ${a.operacao}`, texto: `Ficha de ${getCliente(a.clienteId)?.nome || '—'} (${nomeLoja(a.loja)})`, icone: 'scroll-text' }))
  ].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 8);
  alvo.innerHTML = `
    <div class="kpis">
      ${kpiA('warehouse', 'Veículos em estoque', estoque.length, `${estoque.filter(v => v.condicao === 'novo').length} novos · ${estoque.filter(v => v.condicao === 'seminovo').length} seminovos`, false, pagina('estoque.html'))}
      ${kpiA('trophy', 'Vendas no mês', vendasMes, '<span class="tendencia-up">▲ 10,5% vs. mês anterior</span>', true)}
      ${kpiA('badge-dollar-sign', 'Faturamento (fictício)', fmt.moeda0(fat), 'Mês atual')}
      ${kpiA('receipt', 'Ticket médio', fmt.moeda0(fat / Math.max(1, ESTATISTICAS.vendasMes[5])), 'Por veículo')}
      ${kpiA('user-plus', 'Leads recebidos', fmt.num(leads), 'Site, WhatsApp e lojas')}
      ${kpiA('percent', 'Taxa de conversão', conv + '%', 'Lead → venda', false, pagina('relatorios.html'))}
      ${kpiA('users', 'Vendedores', vendedores.filter(v => v.ativo).length + ' / ' + vendedores.length, 'Ativos / total', false, pagina('vendedores.html'))}
      ${kpiA('building-2', 'Lojas', getLojas().length, 'Unidades cadastradas', false, pagina('unidades.html'))}
    </div>
    <div class="painel-grade">
      <section class="card"><div class="card-topo"><h2>Vendas e faturamento</h2><span class="badge badge-neutro">Dados fictícios</span></div><div class="grafico-box"><canvas id="g-vendas" role="img" aria-label="Vendas por mês"></canvas></div></section>
      <section class="card"><div class="card-topo"><h2>Estoque por classe</h2></div><div class="grafico-box"><canvas id="g-classes" role="img" aria-label="Estoque por classe de veículo"></canvas></div></section>
    </div>
    <div class="painel-grade">
      <section class="card"><div class="card-topo"><h2>Atividades recentes</h2><a class="link" href="${pagina('seguranca.html#auditoria')}">Auditoria completa</a></div>${timelineHTML(ativ)}</section>
      <section class="card"><div class="card-topo"><h2>Ranking de vendedores</h2></div>
        <ul class="lista-simples">${vendedores.slice().sort((a, b) => b.vendasMes - a.vendasMes).map(v => `<li><span class="avatar">${esc(v.nome.split(' ').map(p => p[0]).join(''))}</span><span class="info"><strong>${esc(v.nome)}</strong><small>${esc(nomeLoja(v.loja))} · meta ${v.meta}</small><div class="progresso"><span data-largura="${Math.min(100, v.vendasMes / v.meta * 100)}"></span></div></span><strong>${v.vendasMes}</strong></li>`).join('')}</ul>
      </section>
    </div>
    <section class="card secao-painel" id="config">
      <div class="card-topo"><h2>Configurações</h2></div>
      <div class="painel-grade painel-grade-2">
        <div><h3>Itens AINDA EM DEFINIÇÃO pelo cliente</h3>
          <dl class="ficha ficha-1">${[['Nome da marca', BRAND_NAME + ' (js/config.js)'], ['Logo', CONFIG.USAR_LOGO_IMAGEM ? 'Imagem' : 'Placeholder em texto'], ['Slogan', CONFIG.SLOGAN], ['WhatsApp', CONFIG.WHATSAPP], ['CNPJ', CONFIG.CNPJ], ['Taxa ilustrativa', (CONFIG.TAXA_MENSAL * 100).toFixed(2) + '% a.m.']].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
          <p class="aviso-demo">Altere esses valores em <code>js/config.js</code> e as cores em <code>css/style.css</code> (:root).</p></div>
        <div><h3>Dados de demonstração</h3>
          <p>Todos os dados ficam no LocalStorage deste navegador. Restaure para voltar ao estado inicial (24+ veículos, 10 clientes, 5 vendedores, 3 lojas).</p>
          <button type="button" class="btn btn-primario" id="restaurar">${icone('rotate-ccw')} Restaurar dados de demonstração</button>
        </div>
      </div>
    </section>`;
  $$('.progresso span[data-largura]', alvo).forEach(x => { x.style.width = x.dataset.largura + '%'; });
  grafico('g-vendas', { type: 'bar', data: { labels: ESTATISTICAS.meses, datasets: [
    { label: 'Vendas (un.)', data: ESTATISTICAS.vendasMes, backgroundColor: ESTATISTICAS.vendasMes.map((_, i) => i === 5 ? COR.vermelho : COR.grafite), borderRadius: 8, yAxisID: 'y' },
    { label: 'Faturamento (R$ mi)', data: ESTATISTICAS.faturamentoMes, type: 'line', borderColor: COR.cinza, backgroundColor: COR.cinza, tension: .35, yAxisID: 'y1' }] },
    options: optsBase({ plugins: { legend: { display: true, position: 'bottom' } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, grid: { color: '#ececef' } }, y1: { position: 'right', beginAtZero: true, grid: { display: false } } } }) });
  grafico('g-classes', { type: 'doughnut', data: { labels: CONFIG.CLASSES.map(c => c.nome), datasets: [{ data: CONFIG.CLASSES.map(c => estoque.filter(v => v.classe === c.id).length), backgroundColor: PALETA, borderWidth: 2, borderColor: '#fff' }] }, options: optsPizza });
  $('#restaurar').addEventListener('click', () => confirmar('Restaurar dados de demonstração', 'Todos os dados criados ou alterados neste navegador (veículos, propostas, negociações, clientes etc.) serão substituídos pelos dados iniciais. Esta ação não pode ser desfeita.', () => {
    restaurarDados(); toast('Dados de demonstração restaurados.'); setTimeout(() => location.reload(), 700);
  }, 'Restaurar', true));
  if (location.hash === '#config') setTimeout(() => $('#config').scrollIntoView({ behavior: 'smooth' }), 150);
}

/* ---------- Estoque ---------- */
function formVeiculoHTML(v = {}) {
  const sel = (id, ops, val) => `<select id="${id}">${ops.map(o => Array.isArray(o) ? `<option value="${o[0]}" ${o[0] === val ? 'selected' : ''}>${o[1]}</option>` : `<option ${o === val ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
  const campo = (id, rot, html, cls = '') => `<div class="campo ${cls}"><label for="${id}">${rot}</label>${html}</div>`;
  const inp = (id, tipo, val, extra = '') => `<input id="${id}" type="${tipo}" value="${esc(val ?? '')}" ${extra}>`;
  return `<form id="form-veiculo" class="form-grade form-grade-3" novalidate>
    ${campo('fv-marca', 'Marca *', inp('fv-marca', 'text', v.marca))}
    ${campo('fv-modelo', 'Modelo *', inp('fv-modelo', 'text', v.modelo))}
    ${campo('fv-versao', 'Versão *', inp('fv-versao', 'text', v.versao))}
    ${campo('fv-classe', 'Classe/carroceria', sel('fv-classe', CONFIG.CLASSES.map(c => [c.id, c.nome]), v.classe))}
    ${campo('fv-condicao', 'Condição', sel('fv-condicao', [['novo', 'Novo'], ['seminovo', 'Seminovo']], v.condicao))}
    ${campo('fv-status', 'Status', sel('fv-status', ['Disponível', 'Reservado', 'Vendido'], v.status))}
    ${campo('fv-ano', 'Ano fabricação', inp('fv-ano', 'number', v.ano || new Date().getFullYear(), 'min="1990" max="2030"'))}
    ${campo('fv-anomod', 'Ano modelo', inp('fv-anomod', 'number', v.anoModelo || new Date().getFullYear() + 1, 'min="1990" max="2031"'))}
    ${campo('fv-km', 'Quilometragem', inp('fv-km', 'number', v.km || 0, 'min="0"'))}
    ${campo('fv-preco', 'Preço (R$) *', inp('fv-preco', 'number', v.preco, 'min="1000" step="10"'))}
    ${campo('fv-precoant', 'Preço anterior (oferta)', inp('fv-precoant', 'number', v.precoAnterior || '', 'min="0"'))}
    ${campo('fv-loja', 'Loja', sel('fv-loja', getLojas().map(l => [l.id, l.nome]), v.loja))}
    ${campo('fv-comb', 'Combustível', sel('fv-comb', CONFIG.COMBUSTIVEIS, v.combustivel))}
    ${campo('fv-cambio', 'Câmbio', sel('fv-cambio', CONFIG.CAMBIOS, v.cambio))}
    ${campo('fv-cor', 'Cor', sel('fv-cor', Object.keys(CORES_VEICULO), v.cor))}
    ${campo('fv-motor', 'Motor', inp('fv-motor', 'text', v.motor, 'placeholder="Ex.: 2.0 turbo"'))}
    ${campo('fv-pot', 'Potência (cv)', inp('fv-pot', 'number', v.potencia || '', 'min="0"'))}
    ${campo('fv-torque', 'Torque', inp('fv-torque', 'text', v.torque, 'placeholder="Ex.: 30,6 kgfm"'))}
    ${campo('fv-tracao', 'Tração', sel('fv-tracao', ['Dianteira', 'Traseira', 'Integral', '4x4'], v.tracao))}
    ${campo('fv-consumo', 'Consumo / autonomia', inp('fv-consumo', 'text', v.consumo, 'placeholder="Ex.: 11,0 km/l (cidade)"'))}
    ${campo('fv-pm', 'Porta-malas (L)', inp('fv-pm', 'number', v.portaMalas || '', 'min="0"'))}
    ${campo('fv-portas', 'Portas', inp('fv-portas', 'number', v.portas || 4, 'min="2" max="5"'))}
    ${campo('fv-lugares', 'Lugares', inp('fv-lugares', 'number', v.lugares || 5, 'min="2" max="9"'))}
    ${campo('fv-fotos', 'Fotos (URLs separadas por vírgula) — AINDA EM DEFINIÇÃO', inp('fv-fotos', 'text', (v.fotos || []).join(', '), 'placeholder="Deixe vazio para usar o placeholder"'), 'inteiro')}
    <fieldset class="inteiro sem-borda"><legend class="rotulo">Selos e vitrine</legend>
      <label class="checkbox"><input type="checkbox" id="fv-lanc" ${(v.selos || []).includes('lancamento') ? 'checked' : ''}> Lançamento</label>
      <label class="checkbox"><input type="checkbox" id="fv-oferta" ${(v.selos || []).includes('oferta') ? 'checked' : ''}> Oferta</label>
      <label class="checkbox"><input type="checkbox" id="fv-destaque" ${v.destaque ? 'checked' : ''}> Destaque na home (carrossel)</label>
    </fieldset>
  </form>`;
}
function lerFormVeiculo(m, base = {}) {
  const g = id => $('#' + id, m);
  let ok = true;
  ['fv-marca', 'fv-modelo', 'fv-versao'].forEach(id => { if (!erroCampo(g(id), g(id).value.trim() ? '' : 'Obrigatório.')) ok = false; });
  if (!erroCampo(g('fv-preco'), +g('fv-preco').value >= 1000 ? '' : 'Informe um preço válido.')) ok = false;
  if (!ok) { $('[aria-invalid=true]', m).focus(); return null; }
  const selos = [g('fv-lanc').checked && 'lancamento', g('fv-oferta').checked && 'oferta'].filter(Boolean);
  const cor = g('fv-cor').value;
  return Object.assign({}, base.id ? {} : V({}), {
    id: base.id, marca: g('fv-marca').value.trim(), modelo: g('fv-modelo').value.trim(), versao: g('fv-versao').value.trim(),
    classe: g('fv-classe').value, condicao: g('fv-condicao').value, status: g('fv-status').value,
    ano: +g('fv-ano').value, anoModelo: +g('fv-anomod').value, km: g('fv-condicao').value === 'novo' ? 0 : +g('fv-km').value,
    preco: +g('fv-preco').value, precoAnterior: +g('fv-precoant').value || null, loja: g('fv-loja').value,
    combustivel: g('fv-comb').value, cambio: g('fv-cambio').value, cor, cores: base.cores && base.cores.includes(cor) ? base.cores : [cor, ...(base.cores || ['Preto', 'Branco', 'Prata']).filter(c => c !== cor)],
    motor: g('fv-motor').value.trim() || '—', potencia: +g('fv-pot').value || 0, torque: g('fv-torque').value.trim() || '—', tracao: g('fv-tracao').value,
    consumo: g('fv-consumo').value.trim() || '—', portaMalas: +g('fv-pm').value || 0, portas: +g('fv-portas').value, lugares: +g('fv-lugares').value,
    fotos: g('fv-fotos').value.split(',').map(x => x.trim()).filter(Boolean), selos, destaque: g('fv-destaque').checked
  });
}
function renderEstoque() {
  const alvo = $('#tabela-estoque');
  if (!alvo) return;
  const ehAdm = admin();
  $$('.so-admin').forEach(e => { e.hidden = !ehAdm; });
  $('#est-classe').innerHTML = '<option value="">Todas as classes</option>' + CONFIG.CLASSES.map(c => `<option value="${c.id}">${c.nome}</option>`).join('');
  $('#est-loja').innerHTML = '<option value="">Todas as lojas</option>' + getLojas().map(l => `<option value="${l.id}">${esc(l.nome)}</option>`).join('');
  const render = () => {
    const t = $('#est-busca').value.toLowerCase(), st = $('#est-status').value, cl = $('#est-classe').value, lj = $('#est-loja').value;
    const vs = getVeiculos(v => (!t || `${v.marca} ${v.modelo} ${v.versao}`.toLowerCase().includes(t)) && (!st || v.status === st) && (!cl || v.classe === cl) && (!lj || v.loja === lj));
    const todos = getVeiculos();
    $('#est-resumo').innerHTML = ['Disponível', 'Reservado', 'Vendido'].map(s => `<span class="badge ${s === 'Disponível' ? 'badge-ok' : s === 'Reservado' ? 'badge-aviso' : 'badge-erro'}">${s}: ${todos.filter(v => v.status === s).length}</span>`).join(' ') + ` <span class="badge badge-neutro">Exibindo ${vs.length}</span>`;
    alvo.innerHTML = tabelaHTML(['Veículo', 'Classe', 'Ano', 'Km', 'Preço', 'Loja', 'Dias', 'Selos', 'Status', 'Ações'], vs.map(v => [
      `<a class="mini-veiculo" href="${pagina('veiculo.html?id=' + v.id)}"><img src="${imgVeiculo(v)}" alt=""><span><strong>${esc(nomeVeiculo(v))}</strong><small>${esc(v.versao)}</small></span></a>`,
      nomeClasse(v.classe), `${v.ano}/${v.anoModelo}`, v.condicao === 'novo' ? '0 km' : fmt.km(v.km), `<strong>${fmt.moeda0(v.preco)}</strong>`, esc(nomeLoja(v.loja)),
      `<span class="${v.diasEstoque > 50 ? 'tendencia-down' : ''}">${v.diasEstoque}</span>`,
      ehAdm ? `<div class="acoes-tabela">${[['destaque', 'star', 'Destaque'], ['lancamento', 'sparkles', 'Lançamento'], ['oferta', 'tag', 'Oferta']].map(([k, ic, rot]) => { const on = k === 'destaque' ? v.destaque : v.selos.includes(k); return `<button type="button" class="btn-icone ${on ? 'on' : ''}" data-selo="${k}" data-id="${v.id}" aria-pressed="${on}" aria-label="${rot}: ${on ? 'ativo' : 'inativo'}" title="${rot}">${icone(ic)}</button>`; }).join('')}</div>` : (v.selos.map(s => s === 'lancamento' ? 'Lançamento' : 'Oferta').join(', ') || '—'),
      ehAdm ? `<label class="sr-only" for="st-${v.id}">Status</label><select class="select-mini" id="st-${v.id}" data-status-v="${v.id}">${['Disponível', 'Reservado', 'Vendido'].map(s => `<option ${s === v.status ? 'selected' : ''}>${s}</option>`).join('')}</select>` : statusBadge(v.status),
      ehAdm ? `<div class="acoes-tabela"><button type="button" class="btn-icone" data-editar="${v.id}" aria-label="Editar ${esc(nomeVeiculo(v))}">${icone('pencil')}</button><button type="button" class="btn-icone" data-excluir="${v.id}" aria-label="Excluir ${esc(nomeVeiculo(v))}">${icone('trash-2')}</button></div>`
        : (v.status === 'Disponível' ? `<button type="button" class="btn btn-contorno btn-sm" data-reservar="${v.id}">Reservar</button>` : '—')
    ]), 'Nenhum veículo encontrado com esses filtros.');
    icones();
  };
  ['est-busca', 'est-status', 'est-classe', 'est-loja'].forEach(id => $('#' + id).addEventListener('input', render));
  const abrirForm = v => modal({ titulo: v ? 'Editar veículo' : 'Cadastrar veículo', largo: true, conteudo: formVeiculoHTML(v || {}),
    acoes: [{ texto: 'Cancelar' }, { texto: v ? 'Salvar alterações' : 'Cadastrar veículo', classe: 'btn-primario', acao: m => {
      const dados = lerFormVeiculo(m, v || {}); if (!dados) return false;
      salvarVeiculo(dados); render(); toast(v ? 'Veículo atualizado.' : 'Veículo cadastrado! Ele já aparece na vitrine, no catálogo e na categoria.');
    } }] });
  $('#novo-veiculo')?.addEventListener('click', () => abrirForm(null));
  alvo.addEventListener('change', e => {
    const s = e.target.closest('[data-status-v]'); if (!s) return;
    salvarVeiculo({ id: s.dataset.statusV, status: s.value }); render(); toast('Status alterado para ' + s.value + '.');
  });
  alvo.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.editar) abrirForm(getVeiculo(b.dataset.editar));
    if (b.dataset.excluir) { const v = getVeiculo(b.dataset.excluir); confirmar('Excluir veículo', `Excluir <strong>${esc(nomeVeiculo(v))} ${esc(v.versao)}</strong> do estoque? Ele deixará de aparecer na vitrine. (demonstrativo — restaurável pelos dados de demonstração)`, () => { excluirVeiculo(v.id); render(); toast('Veículo excluído.', 'info'); }, 'Excluir', true); }
    if (b.dataset.selo) {
      const v = getVeiculo(b.dataset.id); const k = b.dataset.selo;
      if (k === 'destaque') salvarVeiculo({ id: v.id, destaque: !v.destaque });
      else salvarVeiculo({ id: v.id, selos: v.selos.includes(k) ? v.selos.filter(x => x !== k) : [...v.selos, k] });
      render(); toast('Vitrine atualizada.');
    }
    if (b.dataset.reservar) {
      const v = getVeiculo(b.dataset.reservar);
      modal({ titulo: 'Reservar veículo', conteudo: `<p>Reservar <strong>${esc(nomeVeiculo(v))}</strong> para:</p><div class="campo"><label for="rs-cli">Cliente</label><select id="rs-cli">${getClientes().map(c => `<option value="${c.id}">${esc(c.nome)} — ${mascaraCPF(c.cpf)}</option>`).join('')}</select></div><p class="aviso-demo">A reserva vale por 48 horas (demonstração).</p>`,
        acoes: [{ texto: 'Cancelar' }, { texto: 'Reservar', classe: 'btn-primario', acao: m => {
          const cid = $('#rs-cli', m).value; const s = sessaoAtual();
          salvarVeiculo({ id: v.id, status: 'Reservado' });
          registrarJornada({ clienteId: cid, canal: 'Loja', loja: s.loja, tipo: 'negociacao', descricao: `${nomeVeiculo(v)} reservado por ${s.nome} por 48h.` });
          registrarAuditoria(cid, 'Edição');
          notificar(cid, `O ${nomeVeiculo(v)} foi reservado para você por 48 horas.`, 'pages/cliente.html');
          render(); toast('Veículo reservado para o cliente.');
        } }] });
    }
  });
  render();
}

/* ---------- Vendedores ---------- */
function renderVendedores() {
  const alvo = $('#tabela-vendedores');
  if (!alvo) return;
  const render = () => {
    const t = $('#vd-busca').value.toLowerCase();
    const vs = getVendedores().filter(v => !t || v.nome.toLowerCase().includes(t) || v.email.includes(t));
    alvo.innerHTML = tabelaHTML(['Vendedor', 'E-mail', 'Telefone', 'Loja', 'Meta / vendas', 'Acesso', 'Ações'], vs.map(v => [
      `<span class="mini-veiculo"><span class="avatar">${esc(v.nome.split(' ').map(p => p[0]).join(''))}</span><strong>${esc(v.nome)}</strong></span>`, esc(v.email), fmt.tel(v.telefone), esc(nomeLoja(v.loja)),
      `${v.vendasMes} / ${v.meta} <div class="progresso"><span data-largura="${Math.min(100, v.vendasMes / v.meta * 100)}"></span></div>`,
      `<label class="switch"><input type="checkbox" data-ativo="${v.id}" ${v.ativo ? 'checked' : ''}><span></span><span class="sr-only">Acesso de ${esc(v.nome)}</span> ${v.ativo ? 'Ativo' : 'Inativo'}</label>`,
      `<div class="acoes-tabela"><button type="button" class="btn-icone" data-ver="${v.id}" aria-label="Consultar ${esc(v.nome)}">${icone('eye')}</button><button type="button" class="btn-icone" data-editar="${v.id}" aria-label="Editar ${esc(v.nome)}">${icone('pencil')}</button></div>`
    ]));
    $$('.progresso span[data-largura]', alvo).forEach(x => { x.style.width = x.dataset.largura + '%'; });
    icones();
  };
  const form = v => modal({ titulo: v ? 'Editar vendedor' : 'Cadastrar vendedor', conteudo: `<form class="form-grade" novalidate>
      <div class="campo inteiro"><label for="fvd-nome">Nome completo</label><input id="fvd-nome" value="${esc(v?.nome || '')}"></div>
      <div class="campo"><label for="fvd-email">E-mail de acesso</label><input id="fvd-email" type="email" value="${esc(v?.email || '')}"></div>
      <div class="campo"><label for="fvd-tel">Telefone</label><input id="fvd-tel" type="tel" value="${esc(v ? fmt.tel(v.telefone) : '')}"></div>
      <div class="campo"><label for="fvd-loja">Loja</label><select id="fvd-loja">${getLojas().map(l => `<option value="${l.id}" ${v?.loja === l.id ? 'selected' : ''}>${esc(l.nome)}</option>`).join('')}</select></div>
      <div class="campo"><label for="fvd-meta">Meta mensal (veículos)</label><input id="fvd-meta" type="number" min="1" value="${v?.meta || 10}"></div>
      <label class="checkbox inteiro"><input type="checkbox" id="fvd-ativo" ${!v || v.ativo ? 'checked' : ''}> Acesso ativo</label>
      <p class="aviso-demo inteiro">Senha inicial de demonstração: <code>${SENHA_DEMO}</code>.</p></form>`,
    aoAbrir: m => mascararInputTel($('#fvd-tel', m)),
    acoes: [{ texto: 'Cancelar' }, { texto: 'Salvar', classe: 'btn-primario', acao: m => {
      const g = id => $('#' + id, m);
      let ok = erroCampo(g('fvd-nome'), g('fvd-nome').value.trim().length > 3 ? '' : 'Informe o nome.');
      ok = erroCampo(g('fvd-email'), validarEmail(g('fvd-email').value) ? '' : 'E-mail inválido.') && ok;
      if (ok && getVendedores().some(x => x.email === g('fvd-email').value.trim().toLowerCase() && x.id !== v?.id)) ok = erroCampo(g('fvd-email'), 'E-mail já cadastrado.');
      if (!ok) return false;
      salvarVendedor({ id: v?.id, nome: g('fvd-nome').value.trim(), email: g('fvd-email').value.trim().toLowerCase(), telefone: g('fvd-tel').value.replace(/\D/g, ''), loja: g('fvd-loja').value, meta: +g('fvd-meta').value, ativo: g('fvd-ativo').checked, vendasMes: v?.vendasMes || 0 });
      render(); toast(v ? 'Vendedor atualizado.' : 'Vendedor cadastrado.');
    } }] });
  $('#vd-busca').addEventListener('input', render);
  $('#novo-vendedor').addEventListener('click', () => form(null));
  alvo.addEventListener('change', e => {
    const c = e.target.closest('[data-ativo]'); if (!c) return;
    const v = getVendedor(c.dataset.ativo);
    const desejado = c.checked;
    confirmar(desejado ? 'Ativar acesso' : 'Desativar acesso', `${desejado ? 'Ativar' : 'Desativar'} o acesso de <strong>${esc(v.nome)}</strong> ao sistema?`, () => { salvarVendedor({ id: v.id, ativo: desejado }); render(); toast('Acesso ' + (desejado ? 'ativado.' : 'desativado.')); }, 'Confirmar', !desejado);
    c.checked = !desejado; // só muda após confirmação
  });
  alvo.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.editar) form(getVendedor(b.dataset.editar));
    if (b.dataset.ver) {
      const v = getVendedor(b.dataset.ver); const negs = getNegociacoes(n => n.vendedorId === v.id);
      modal({ titulo: v.nome, conteudo: `<dl class="ficha ficha-1">${[['Loja', nomeLoja(v.loja)], ['E-mail', v.email], ['Meta / vendas', `${v.meta} / ${v.vendasMes}`], ['Negociações abertas', negs.filter(n => !['Venda fechada', 'Perdida'].includes(n.status)).length], ['Test drives agendados', getTestDrives(t => t.vendedorId === v.id && t.status === 'Agendado').length], ['Status', v.ativo ? 'Ativo' : 'Inativo']].map(([k, x]) => `<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>` });
    }
  });
  render();
}

/* ---------- Unidades ---------- */
function renderUnidades() {
  const alvo = $('#lista-unidades');
  if (!alvo) return;
  const render = () => {
    alvo.innerHTML = tabelaHTML(['Loja', 'Tipo', 'Endereço', 'Telefone', 'Horário', 'Estoque', 'Vendedores', 'Ações'], getLojas().map(l => [
      `<strong>${esc(l.nome)}</strong>`, `<span class="badge badge-neutro">${esc(l.tipo)}</span>`, `${esc(l.endereco)} — ${esc(l.cidade)}`, esc(l.telefone), esc(l.horario),
      getVeiculos(v => v.loja === l.id && v.status !== 'Vendido').length, getVendedores().filter(v => v.loja === l.id).length,
      `<div class="acoes-tabela"><button type="button" class="btn-icone" data-ver="${l.id}" aria-label="Consultar ${esc(l.nome)}">${icone('eye')}</button><button type="button" class="btn-icone" data-editar="${l.id}" aria-label="Editar ${esc(l.nome)}">${icone('pencil')}</button></div>`
    ]));
    icones();
  };
  const form = l => modal({ titulo: l ? 'Editar loja' : 'Cadastrar loja', conteudo: `<form class="form-grade" novalidate>
      <div class="campo"><label for="fl-nome">Nome</label><input id="fl-nome" value="${esc(l?.nome || '')}"></div>
      <div class="campo"><label for="fl-tipo">Tipo</label><select id="fl-tipo">${['Showroom', 'Seminovos', 'Pós-venda'].map(t => `<option ${l?.tipo === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="campo inteiro"><label for="fl-end">Endereço</label><input id="fl-end" value="${esc(l?.endereco || '')}"></div>
      <div class="campo"><label for="fl-cid">Cidade/UF</label><input id="fl-cid" value="${esc(l?.cidade || '')}"></div>
      <div class="campo"><label for="fl-tel">Telefone</label><input id="fl-tel" value="${esc(l?.telefone || '')}"></div>
      <div class="campo inteiro"><label for="fl-hor">Horário de funcionamento</label><input id="fl-hor" value="${esc(l?.horario || 'Seg a Sex 9h–19h · Sáb 9h–14h')}"></div></form>`,
    acoes: [{ texto: 'Cancelar' }, { texto: 'Salvar', classe: 'btn-primario', acao: m => {
      const g = id => $('#' + id, m);
      let ok = erroCampo(g('fl-nome'), g('fl-nome').value.trim() ? '' : 'Informe o nome.');
      ok = erroCampo(g('fl-end'), g('fl-end').value.trim() ? '' : 'Informe o endereço.') && ok;
      if (!ok) return false;
      salvarLoja({ id: l?.id, nome: g('fl-nome').value.trim(), tipo: g('fl-tipo').value, endereco: g('fl-end').value.trim(), cidade: g('fl-cid').value.trim(), telefone: g('fl-tel').value.trim(), horario: g('fl-hor').value.trim(), obs: l?.obs || 'Endereço AINDA EM DEFINIÇÃO' });
      render(); toast(l ? 'Loja atualizada.' : 'Loja cadastrada.');
    } }] });
  $('#nova-loja').addEventListener('click', () => form(null));
  alvo.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.editar) form(getLoja(b.dataset.editar));
    if (b.dataset.ver) { const l = getLoja(b.dataset.ver); modal({ titulo: l.nome, conteudo: `<dl class="ficha ficha-1">${[['Tipo', l.tipo], ['Endereço', `${l.endereco} — ${l.cidade}`], ['Telefone', l.telefone], ['Horário', l.horario], ['Vendedores', getVendedores().filter(v => v.loja === l.id).map(v => v.nome).join(', ') || '—'], ['Veículos', getVeiculos(v => v.loja === l.id).length]].map(([k, x]) => `<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>` }); }
  });
  render();
}

/* ---------- Relatórios ---------- */
function renderRelatorios() {
  if (!$('#relatorios')) return;
  const vend = getVendedores(), lojas = getLojas(), vs = getVeiculos();
  const fator = () => ({ '30': 1, '90': 2.9, '180': 5.6 }[$('#rel-periodo').value] || 1);
  const graficos = [];
  const desenhar = () => {
    graficos.forEach(g => g && g.destroy()); graficos.length = 0;
    const f = fator();
    const vendasLoja = lojas.map(l => Math.round(vend.filter(v => v.loja === l.id).reduce((a, v) => a + v.vendasMes, 0) * f));
    graficos.push(grafico('r-loja', { type: 'bar', data: { labels: lojas.map(l => l.nome), datasets: [{ data: vendasLoja, backgroundColor: [COR.vermelho, COR.preto, '#5c5c63'], borderRadius: 8 }] }, options: optsBase() }));
    graficos.push(grafico('r-vendedor', { type: 'bar', data: { labels: vend.map(v => v.nome.split(' ')[0]), datasets: [{ label: 'Vendas', data: vend.map(v => Math.round(v.vendasMes * f)), backgroundColor: COR.grafite, borderRadius: 6 }, { label: 'Meta', data: vend.map(v => Math.round(v.meta * f)), backgroundColor: COR.cinzaClaro, borderRadius: 6 }] }, options: optsBase({ indexAxis: 'y', plugins: { legend: { display: true, position: 'bottom' } }, scales: { x: { beginAtZero: true, grid: { color: '#ececef' } }, y: { grid: { display: false } } } }) }));
    const porClasse = [9, 7, 6, 2, 6, 1, 8, 3].map(x => Math.round(x * f));
    graficos.push(grafico('r-classe', { type: 'doughnut', data: { labels: CONFIG.CLASSES.map(c => c.nome), datasets: [{ data: porClasse, backgroundColor: PALETA, borderColor: '#fff', borderWidth: 2 }] }, options: optsPizza }));
    const top = vs.slice().sort((a, b) => b.views - a.views).slice(0, 6);
    graficos.push(grafico('r-vistos', { type: 'bar', data: { labels: top.map(v => v.modelo), datasets: [{ label: 'Visualizações', data: top.map(v => v.views), backgroundColor: COR.preto, borderRadius: 6 }, { label: 'Favoritos', data: top.map(v => v.favs), backgroundColor: COR.vermelho, borderRadius: 6 }] }, options: optsBase({ plugins: { legend: { display: true, position: 'bottom' } } }) }));
    graficos.push(grafico('r-periodo', { type: 'line', data: { labels: ESTATISTICAS.meses, datasets: [{ label: 'Vendas', data: ESTATISTICAS.vendasMes, borderColor: COR.vermelho, backgroundColor: 'rgba(217,4,41,.12)', fill: true, tension: .35, pointBackgroundColor: COR.vermelho }] }, options: optsBase() }));
    const fn = ESTATISTICAS.funil;
    graficos.push(grafico('r-funil', { type: 'bar', data: { labels: ['Leads', 'Test drive', 'Proposta', 'Venda'], datasets: [{ data: [fn.leads, fn.testDrive, fn.proposta, fn.venda].map(x => Math.round(x * f)), backgroundColor: [COR.cinzaClaro, COR.cinza, COR.grafite, COR.vermelho], borderRadius: 6 }] }, options: optsBase({ indexAxis: 'y', scales: { x: { beginAtZero: true, grid: { color: '#ececef' } }, y: { grid: { display: false } } } }) }));
    const tempo = CONFIG.CLASSES.map(c => { const l = vs.filter(v => v.classe === c.id); return l.length ? Math.round(l.reduce((a, v) => a + v.diasEstoque, 0) / l.length) : 0; });
    graficos.push(grafico('r-tempo', { type: 'bar', data: { labels: CONFIG.CLASSES.map(c => c.nome), datasets: [{ label: 'Dias', data: tempo, backgroundColor: tempo.map(d => d > 35 ? COR.vermelho : COR.grafite), borderRadius: 6 }] }, options: optsBase() }));
    const media = Math.round(vs.reduce((a, v) => a + v.diasEstoque, 0) / vs.length);
    $('#rel-kpis').innerHTML = `${kpiA('trophy', 'Vendas no período', Math.round(vend.reduce((a, v) => a + v.vendasMes, 0) * f), 'Todas as lojas', true)}
      ${kpiA('percent', 'Conversão do funil', (fn.venda / fn.leads * 100).toFixed(1).replace('.', ',') + '%', 'Lead → venda')}
      ${kpiA('eye', 'Mais visto', esc(top[0]?.modelo || '—'), fmt.num(top[0]?.views || 0) + ' visualizações')}
      ${kpiA('timer', 'Tempo médio em estoque', media + ' dias', vs.filter(v => v.diasEstoque > 50).length + ' veículos acima de 50 dias')}`;
    icones();
  };
  $('#rel-periodo').addEventListener('change', desenhar);
  $('#rel-exportar').addEventListener('click', () => toast('Exportação em PDF/Excel disponível após integração com o backend (demonstração).', 'info'));
  desenhar();
}

/* ---------- Jornada de compra integrada ---------- */
const PASSOS_JORNADA = [
  { no: 'site', titulo: 'O cliente encontra um carro no site', texto: 'Navega pelo catálogo, filtra por SUV e abre a página do Jeep Compass.' },
  { no: 'site', titulo: 'Favorita e simula o financiamento', texto: 'Salva o veículo nos favoritos e simula 48x. Tudo fica registrado na conta dele.', liga: ['site', 'financ'] },
  { no: 'whats', titulo: 'O sistema registra o interesse como lead', texto: 'Um lead é criado e distribuído ao vendedor da loja mais próxima, que faz o primeiro contato pelo WhatsApp.', liga: ['site', 'whats'] },
  { no: 'td', titulo: 'O cliente agenda um test drive', texto: 'Escolhe a Loja Centro, data e horário. O vendedor recebe a notificação na agenda.', liga: ['whats', 'td'] },
  { no: 'loja', titulo: 'O vendedor pesquisa o cliente e vê todo o histórico', texto: 'Na loja, busca pelo CPF: vê favoritos, simulações, contatos e o test drive — sem recomeçar do zero.', liga: ['td', 'loja'] },
  { no: 'loja', titulo: 'O vendedor registra a negociação e envia a proposta', texto: 'Desconto, carro na troca e financiamento em 48x. A proposta aparece na área do cliente.', liga: ['loja', 'financ'] },
  { no: 'site', titulo: 'O cliente aceita a proposta pela própria conta', texto: 'Ele aceita a contraproposta pelo celular, de casa. Um pedido é criado automaticamente.', liga: ['loja', 'site'] },
  { no: 'financ', titulo: 'O pedido avança: documentação e financiamento', texto: 'Aprovação do financiamento (simulada — sem conexão real com bancos), preparação do veículo.', liga: ['financ', 'entrega'] },
  { no: 'entrega', titulo: 'Entrega do veículo — acompanhada etapa por etapa', texto: 'O cliente acompanha cada etapa na área do cliente até retirar o carro na loja.', liga: ['entrega', 'site'] }
];
const NOS_JORNADA = { site: ['Site', 'globe', 15, 22], whats: ['WhatsApp / atendimento', 'message-circle', 50, 10], loja: ['Lojas (showroom)', 'store', 85, 22], td: ['Test drive', 'car', 85, 72], financ: ['Financiamento', 'landmark', 50, 88], entrega: ['Entrega', 'package-check', 15, 72] };
function renderJornada() {
  const alvo = $('#jornada-diagrama');
  if (!alvo) return;
  const linhas = [['site', 'whats'], ['whats', 'loja'], ['loja', 'td'], ['td', 'financ'], ['financ', 'entrega'], ['entrega', 'site'], ['site', 'loja'], ['site', 'financ'], ['whats', 'td'], ['loja', 'financ']];
  alvo.innerHTML = `<svg class="jd-linhas" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${linhas.map(([a, b]) => `<line data-l="${a}-${b}" x1="${NOS_JORNADA[a][2]}" y1="${NOS_JORNADA[a][3]}" x2="${NOS_JORNADA[b][2]}" y2="${NOS_JORNADA[b][3]}" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
    <div class="jd-centro"><span class="logo">${esc(BRAND_NAME)}</span><small>Dados do cliente unificados</small></div>
    ${Object.entries(NOS_JORNADA).map(([id, [nome, ic, x, y]]) => `<div class="jd-no" data-no="${id}" data-x="${x}" data-y="${y}"><span class="jd-ic">${icone(ic)}</span><strong>${nome}</strong></div>`).join('')}`;
  $$('.jd-no', alvo).forEach(n => { n.style.left = n.dataset.x + '%'; n.style.top = n.dataset.y + '%'; });
  let passo = 0, auto = null;
  const lista = $('#jornada-passos');
  lista.innerHTML = PASSOS_JORNADA.map((p, i) => `<li><button type="button" data-passo="${i}"><span>${i + 1}</span>${p.titulo}</button></li>`).join('');
  const mostrar = i => {
    passo = (i + PASSOS_JORNADA.length) % PASSOS_JORNADA.length;
    const p = PASSOS_JORNADA[passo];
    $$('.jd-no', alvo).forEach(n => n.classList.toggle('ativo', n.dataset.no === p.no));
    $$('.jd-linhas line', alvo).forEach(l => {
      const [a, b] = l.dataset.l.split('-');
      l.classList.toggle('ativa', !!p.liga && ((p.liga[0] === a && p.liga[1] === b) || (p.liga[0] === b && p.liga[1] === a)));
    });
    $('#jd-num').textContent = `Passo ${passo + 1} de ${PASSOS_JORNADA.length}`;
    $('#jd-titulo').textContent = p.titulo;
    $('#jd-texto').textContent = p.texto;
    $$('[data-passo]', lista).forEach((b, j) => { b.classList.toggle('ativo', j === passo); b.classList.toggle('feito', j < passo); b.setAttribute('aria-current', j === passo ? 'step' : 'false'); });
  };
  const pararAuto = () => { clearInterval(auto); auto = null; $('#jd-auto').innerHTML = `${icone('play')} Reproduzir automaticamente`; icones(); };
  $('#jd-prox').addEventListener('click', () => { pararAuto(); mostrar(passo + 1); });
  $('#jd-ant').addEventListener('click', () => { pararAuto(); mostrar(passo - 1); });
  $('#jd-auto').addEventListener('click', () => {
    if (auto) { pararAuto(); return; }
    auto = setInterval(() => mostrar(passo + 1), 3200);
    $('#jd-auto').innerHTML = `${icone('pause')} Pausar`; icones();
  });
  lista.addEventListener('click', e => { const b = e.target.closest('[data-passo]'); if (b) { pararAuto(); mostrar(+b.dataset.passo); } });
  mostrar(0);
  // Exemplo real com dados da demonstração (Maria Oliveira)
  const exemplo = getJornada('c1').slice().reverse();
  $('#jornada-exemplo').innerHTML = timelineHTML(exemplo.map(j => ({ data: j.data, titulo: `${j.canal}${j.loja ? ' — ' + nomeLoja(j.loja) : ''}`, texto: j.descricao, canal: j.canal, icone: ICONE_JORNADA[j.tipo] || 'circle', classe: 'feito' })));
  const canais = {}; getJornada().forEach(j => { canais[j.canal] = (canais[j.canal] || 0) + 1; });
  $('#jornada-canais').innerHTML = Object.entries(canais).map(([c, n]) => `<li><span class="canal canal-${c.toLowerCase().replace(/\W/g, '')}">${esc(c)}</span><strong>${n}</strong> registros</li>`).join('');
  icones();
}

/* ---------- Segurança e auditoria (LGPD) ---------- */
function renderSeguranca() {
  if (!$('#seguranca')) return;
  const seg = getSeguranca();
  $('#sg-restringir').checked = seg.restringirLoja; $('#sg-mascarar').checked = seg.mascararDados; $('#sg-registrar').checked = seg.registrarAcessos;
  [['sg-restringir', 'restringirLoja', 'Vendedores agora só veem clientes da própria loja.', 'Vendedores podem ver clientes de todas as lojas (jornada integrada).'],
   ['sg-mascarar', 'mascararDados', 'CPF, telefone e e-mail serão exibidos mascarados.', 'Atenção: dados pessoais serão exibidos completos.'],
   ['sg-registrar', 'registrarAcessos', 'Acessos às fichas serão registrados.', 'Registro de acessos desativado.']].forEach(([id, k, on, off]) => $('#' + id).addEventListener('change', e => { salvarSeguranca({ [k]: e.target.checked }); toast(e.target.checked ? on : off, e.target.checked ? 'sucesso' : 'aviso'); renderAuditoria(); }));
  // Matriz de permissões por perfil
  const perms = [['Ver catálogo e vitrine', 1, 1, 1], ['Favoritar, simular e enviar propostas', 1, 0, 0], ['Buscar clientes e abrir fichas', 0, 1, 1], ['Registrar negociações e propostas', 0, 1, 1], ['Reservar veículos', 0, 1, 1], ['Cadastrar/editar/excluir veículos', 0, 0, 1], ['Gerenciar vendedores e lojas', 0, 0, 1], ['Ver relatórios e auditoria', 0, 0, 1], ['Alterar políticas de segurança', 0, 0, 1]];
  $('#matriz-permissoes').innerHTML = tabelaHTML(['Permissão', 'Cliente', 'Vendedor', 'Administrador'], perms.map(([p, ...r]) => [p, ...r.map(x => x ? `<span class="badge badge-ok">${icone('check')} Sim</span>` : '<span class="badge badge-neutro">Não</span>')]));
  const renderExclusoes = () => {
    const ex = getSeguranca().exclusoes || [];
    $('#lista-exclusoes').innerHTML = tabelaHTML(['Cliente', 'Data da solicitação', 'Status', 'Ação'], ex.map((e, i) => [esc(e.nome), fmt.dataHora(e.data), statusBadge(e.status), e.status === 'Pendente' ? `<button type="button" class="btn btn-contorno btn-sm" data-atender="${i}">Marcar como atendida</button>` : '—']), 'Nenhuma solicitação de exclusão. (O cliente solicita em "Meu perfil".)');
    icones();
  };
  $('#lista-exclusoes').addEventListener('click', e => {
    const b = e.target.closest('[data-atender]'); if (!b) return;
    confirmar('Atender solicitação', 'Confirmar que os dados foram anonimizados conforme a LGPD? (demonstrativo — nenhum dado é apagado)', () => {
      const s = getSeguranca(); s.exclusoes[+b.dataset.atender].status = 'Atendida'; salvarSeguranca(s);
      registrarAuditoria(s.exclusoes[+b.dataset.atender].clienteId, 'Exclusão'); renderExclusoes(); renderAuditoria(); toast('Solicitação marcada como atendida.');
    }, 'Confirmar');
  });
  const ck = DB.get('cookies', null);
  $('#cookies-status').textContent = ck ? `Preferência deste navegador: desempenho ${ck.desempenho ? 'aceito' : 'recusado'}, marketing ${ck.marketing ? 'aceito' : 'recusado'}.` : 'Nenhuma preferência registrada neste navegador.';
  $('#rever-cookies').addEventListener('click', () => montarCookies(true));
  // Auditoria
  $('#aud-usuario').innerHTML = '<option value="">Todos os usuários</option>' + [...new Set(getAuditoria().map(a => a.usuario))].map(u => `<option>${esc(u)}</option>`).join('');
  ['aud-usuario', 'aud-operacao', 'aud-busca'].forEach(id => $('#' + id).addEventListener('input', renderAuditoria));
  renderExclusoes();
  renderAuditoria();
  if (location.hash === '#auditoria') setTimeout(() => $('#auditoria').scrollIntoView({ behavior: 'smooth' }), 150);
}
function renderAuditoria() {
  const alvo = $('#tabela-auditoria'); if (!alvo) return;
  const u = $('#aud-usuario').value, op = $('#aud-operacao').value, t = $('#aud-busca').value.toLowerCase();
  const l = getAuditoria().filter(a => (!u || a.usuario === u) && (!op || a.operacao === op) && (!t || (getCliente(a.clienteId)?.nome || '').toLowerCase().includes(t)));
  alvo.innerHTML = tabelaHTML(['Usuário', 'Perfil', 'Cliente consultado', 'Loja de origem', 'Data e horário', 'Operação'], l.map(a => [`<strong>${esc(a.usuario)}</strong>`, esc(a.perfil), esc(getCliente(a.clienteId)?.nome || '—') + ` <small class="ajuda">${getCliente(a.clienteId) ? mascaraCPF(getCliente(a.clienteId).cpf) : ''}</small>`, esc(nomeLoja(a.loja)), fmt.dataHora(a.data), statusBadge(a.operacao)]), 'Nenhum registro de auditoria.');
  $('#aud-qtd').textContent = `${l.length} registro(s)`;
}

document.addEventListener('DOMContentLoaded', () => {
  if (!sessaoAtual()) return;
  renderAdminDashboard(); renderEstoque(); renderVendedores(); renderUnidades(); renderRelatorios(); renderJornada(); renderSeguranca();
  icones();
});
