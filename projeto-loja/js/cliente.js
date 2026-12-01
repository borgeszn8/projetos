/* =========================================================================
   cliente.js — Área do cliente
   Dashboard, favoritos, propostas (com aceite de contraproposta), test
   drives, pedidos, simulações, carro na troca e perfil (LGPD).
   ========================================================================= */

function clienteLogado() { const s = sessaoAtual(); return s && s.perfil === 'cliente' ? getCliente(s.id) : null; }
function miniVeiculo(v, extra = '') {
  if (!v) return '<span>Veículo removido</span>';
  return `<a class="mini-veiculo" href="${pagina('veiculo.html?id=' + v.id)}"><img src="${imgVeiculo(v)}" alt=""><span><strong>${esc(nomeVeiculo(v))}</strong><small>${esc(v.versao)}${extra}</small></span></a>`;
}
function kpi(ic, rot, val, sub = '', href = '', escuro = false) {
  const tag = href ? 'a' : 'div';
  return `<${tag} class="kpi ${escuro ? 'escuro' : ''}" ${href ? `href="${href}"` : ''}><span class="kpi-ic">${icone(ic)}</span><small>${rot}</small><strong>${val}</strong>${sub ? `<span>${sub}</span>` : ''}</${tag}>`;
}

/* ---------- Dashboard ---------- */
function renderDashboardCliente(c) {
  const alvo = $('#dash-cliente');
  if (!alvo) return;
  const props = getPropostas(p => p.clienteId === c.id);
  const andamento = props.filter(p => ['Enviada', 'Em análise', 'Contraproposta'].includes(p.status));
  const tds = getTestDrives(t => t.clienteId === c.id && t.status === 'Agendado' && t.data >= new Date().toISOString()).sort((a, b) => a.data.localeCompare(b.data));
  const sims = getSimulacoes(s => s.clienteId === c.id);
  const notifs = getNotificacoes(c.id).slice(0, 4);
  const prox = tds[0];
  // Recomendados: mesmas classes dos favoritos e das buscas, excluindo os já favoritados
  const favs = c.favoritos || [];
  const classes = favs.map(getVeiculo).filter(Boolean).map(v => v.classe);
  const recs = getVeiculosVitrine().filter(v => !favs.includes(v.id)).sort((a, b) => (classes.includes(b.classe) - classes.includes(a.classe)) || b.favs - a.favs).slice(0, 4);

  alvo.innerHTML = `
    <section class="boas-vindas">
      <span class="avatar avatar-lg">${esc(c.nome.split(' ').map(p => p[0]).slice(0, 2).join(''))}</span>
      <div><h2>Olá, ${esc(c.nome.split(' ')[0])}!</h2><p>CPF ${mascaraCPF(c.cpf)} · Cliente desde ${fmt.data(c.ultimoContato)}</p></div>
      <div class="bv-acoes"><a class="btn btn-primario btn-sm" href="${pagina('catalogo.html')}">${icone('search')} Explorar veículos</a><button type="button" class="btn btn-contorno-claro btn-sm" data-sair-cliente>${icone('log-out')} Sair</button></div>
    </section>
    <div class="kpis">
      ${kpi('heart', 'Veículos favoritos', favs.length, 'Ver favoritos', pagina('favoritos.html'))}
      ${kpi('file-text', 'Propostas em andamento', andamento.length, andamento.some(p => p.status === 'Contraproposta') ? 'Há contraproposta aguardando você' : 'Acompanhar', pagina('propostas.html'), andamento.some(p => p.status === 'Contraproposta'))}
      ${kpi('calendar-check', 'Próximo test drive', prox ? fmt.data(prox.data) : '—', prox ? `${fmt.hora(prox.data)} · ${esc(nomeVeiculo(getVeiculo(prox.veiculoId)))}` : 'Nenhum agendado', pagina('meus-test-drives.html'))}
      ${kpi('calculator', 'Simulações salvas', sims.length, 'Ver simulações', '#simulacoes')}
    </div>
    <div class="painel-grade">
      <section class="card" aria-labelledby="t-neg">
        <div class="card-topo"><h2 id="t-neg">Minhas negociações recentes</h2><a class="link" href="${pagina('propostas.html')}">Ver todas</a></div>
        ${props.length ? `<ul class="lista-simples">${props.slice(0, 4).map(p => `<li>${miniVeiculo(getVeiculo(p.veiculoId))}<span class="info"><strong>${fmt.moeda0(p.valor)}</strong><small>${fmt.data(p.data)} · ${esc(nomeLoja(p.loja))}</small></span>${statusBadge(p.status)}</li>`).join('')}</ul>` : '<p class="tabela-vazia">Você ainda não enviou propostas.</p>'}
      </section>
      <section class="card" aria-labelledby="t-not">
        <div class="card-topo"><h2 id="t-not">Notificações</h2></div>
        ${notifs.length ? `<ul class="lista-simples">${notifs.map(n => `<li><span class="kpi-ic">${icone('bell')}</span><a class="info" href="${url(n.link || '#')}"><strong>${esc(n.texto)}</strong><small>${fmt.dataHora(n.data)}</small></a></li>`).join('')}</ul>` : '<p class="tabela-vazia">Sem notificações.</p>'}
      </section>
    </div>
    <section class="secao-painel" aria-labelledby="t-rec">
      <div class="card-topo"><h2 id="t-rec">Recomendados para você</h2><small class="ajuda">Com base nos seus favoritos e buscas (${esc((c.buscas || []).slice(0, 2).join(', ') || '—')})</small></div>
      <div class="grade-cards">${recs.map(v => cardVeiculo(v)).join('')}</div>
    </section>
    <section class="secao-painel card" id="simulacoes" aria-labelledby="t-sim">
      <div class="card-topo"><h2 id="t-sim">Minhas simulações</h2><a class="btn btn-escuro btn-sm" href="${pagina('financiamento.html')}">${icone('plus')} Nova simulação</a></div>
      <div id="tabela-sims"></div>
      <p class="aviso-demo">Simulações ilustrativas com taxa fictícia — não constituem proposta de crédito.</p>
    </section>
    <section class="secao-painel card" id="troca" aria-labelledby="t-troca">
      <div class="card-topo"><h2 id="t-troca">Meu carro na troca</h2><a class="btn btn-contorno btn-sm" href="${pagina('vender-meu-carro.html')}">${icone('refresh-cw')} ${c.carroTroca ? 'Nova avaliação' : 'Avaliar meu carro'}</a></div>
      ${c.carroTroca ? `<div class="kpis">
        ${kpi('car', 'Veículo', `${esc(c.carroTroca.marca)} ${esc(c.carroTroca.modelo)}`, `Ano ${c.carroTroca.ano}`)}
        ${kpi('gauge', 'Quilometragem', fmt.km(c.carroTroca.km), 'Estado: ' + esc(c.carroTroca.estado))}
        ${kpi('badge-dollar-sign', 'Avaliação estimada', fmt.moeda0(c.carroTroca.valor), 'Valor fictício — sujeito a vistoria', '', true)}
        ${kpi('store', 'Próximo passo', 'Vistoria', 'Agende em qualquer loja', pagina('test-drive.html'))}
      </div>` : '<p class="tabela-vazia">Nenhum carro cadastrado para troca.</p>'}
    </section>`;
  const desenharSims = () => {
    const ss = getSimulacoes(s => s.clienteId === c.id).sort((a, b) => b.data.localeCompare(a.data));
    $('#tabela-sims').innerHTML = tabelaHTML(['Veículo', 'Valor', 'Entrada', 'Prazo', 'Parcela', 'Data', 'Ações'], ss.map(s => {
      const v = getVeiculo(s.veiculoId);
      return [v ? miniVeiculo(v) : 'Valor livre', fmt.moeda0(s.valor), fmt.moeda0(s.entrada), s.prazo + 'x', `<strong>${fmt.moeda(s.parcela)}</strong>`, fmt.data(s.data),
        `<div class="acoes-tabela"><a class="btn-icone" href="${pagina(`financiamento.html?${v ? 'veiculo=' + v.id : 'valor=' + s.valor}&entrada=${s.entrada}&prazo=${s.prazo}`)}" aria-label="Abrir no simulador">${icone('external-link')}</a><button type="button" class="btn-icone" data-del-sim="${s.id}" aria-label="Excluir simulação">${icone('trash-2')}</button></div>`];
    }), 'Nenhuma simulação salva ainda.');
    icones();
  };
  desenharSims();
  alvo.addEventListener('click', e => {
    const d = e.target.closest('[data-del-sim]');
    if (d) confirmar('Excluir simulação', 'Esta simulação será removida da sua conta.', () => { DB.set('simulacoes', getSimulacoes().filter(s => s.id !== d.dataset.delSim)); desenharSims(); toast('Simulação excluída.'); }, 'Excluir', true);
    if (e.target.closest('[data-sair-cliente]')) confirmar('Sair da conta', 'Deseja realmente sair?', () => logout(), 'Sair');
  });
  if (location.hash) setTimeout(() => $(location.hash)?.scrollIntoView({ behavior: 'smooth' }), 100);
}

/* ---------- Favoritos ---------- */
function renderFavoritos(c) {
  const alvo = $('#lista-favoritos');
  if (!alvo) return;
  const sel = new Set();
  const render = () => {
    c = getCliente(c.id);
    const vs = (c.favoritos || []).map(getVeiculo).filter(Boolean);
    $('#fav-qtd').textContent = `${vs.length} veículo(s) salvo(s)`;
    alvo.innerHTML = vs.length ? vs.map(v => {
      const visto = (c.precosVistos || {})[v.id];
      const mudou = visto && visto !== v.preco;
      return `<div class="fav-item">
        ${mudou ? `<p class="aviso-preco ${v.preco < visto ? 'baixou' : ''}">${icone(v.preco < visto ? 'trending-down' : 'trending-up')} Preço ${v.preco < visto ? 'baixou' : 'subiu'} ${fmt.moeda0(Math.abs(v.preco - visto))} desde que você salvou</p>` : ''}
        ${cardVeiculo(v)}
        <div class="fav-acoes"><label class="checkbox"><input type="checkbox" data-sel="${v.id}" ${sel.has(v.id) ? 'checked' : ''}> Selecionar para comparar</label>
        <button type="button" class="btn btn-perigo btn-sm" data-remover-fav="${v.id}">${icone('trash-2')} Remover</button></div>
      </div>`;
    }).join('') : estadoVazio('Nenhum favorito ainda', 'Toque no coração dos veículos para salvá-los aqui e receber avisos de alteração de preço.', `<a class="btn btn-primario" href="${pagina('catalogo.html')}">Explorar veículos</a>`);
    $('#comparar-sel').disabled = sel.size < 2;
    $('#comparar-sel').textContent = `Comparar selecionados (${sel.size})`;
    icones();
  };
  alvo.addEventListener('change', e => {
    const cb = e.target.closest('[data-sel]'); if (!cb) return;
    if (cb.checked && sel.size >= 3) { cb.checked = false; toast('Selecione no máximo 3 veículos.', 'aviso'); return; }
    cb.checked ? sel.add(cb.dataset.sel) : sel.delete(cb.dataset.sel);
    render();
  });
  alvo.addEventListener('click', e => {
    const r = e.target.closest('[data-remover-fav]'); if (!r) return;
    confirmar('Remover favorito', 'Deseja remover este veículo dos seus favoritos?', () => { toggleFavorito(r.dataset.removerFav); sel.delete(r.dataset.removerFav); render(); toast('Removido dos favoritos.', 'info'); }, 'Remover', true);
  });
  $('#comparar-sel').addEventListener('click', () => { DB.set('comparar', [...sel]); location.href = pagina('comparar.html'); });
  document.addEventListener('favoritos-alterados', render);
  // Marca os preços atuais como "vistos" ao sair? Mantém o aviso até o cliente dispensar
  $('#dispensar-avisos').addEventListener('click', () => {
    const precos = {}; (getCliente(c.id).favoritos || []).forEach(id => { const v = getVeiculo(id); if (v) precos[id] = v.preco; });
    salvarCliente({ id: c.id, precosVistos: precos }); render(); toast('Avisos de preço dispensados.', 'info');
  });
  render();
}

/* ---------- Propostas ---------- */
function abrirDetalheProposta(id, aoMudar) {
  const p = getProposta(id); const v = getVeiculo(p.veiculoId);
  const icT = { proposta: 'send', mensagem: 'message-circle', contraproposta: 'repeat', aceite: 'check-circle-2', recusa: 'x-circle' };
  const m = modal({
    titulo: 'Detalhes da proposta', largo: true,
    conteudo: `${miniVeiculo(v, ' · ' + fmt.moeda0(v ? v.preco : 0))}
      <dl class="ficha">${[['Valor proposto', fmt.moeda0(p.valor)], ['Forma de pagamento', p.pagamento + (p.parcelas ? ` · entrada ${fmt.moeda0(p.entrada)} + ${p.parcelas}x` : '')], ['Data', fmt.dataHora(p.data)], ['Vendedor(a)', nomeVendedor(p.vendedorId)], ['Loja', nomeLoja(p.loja)], ['Status', statusBadge(p.status)]].map(([k, val]) => `<div><dt>${k}</dt><dd>${k === 'Status' ? val : esc(val)}</dd></div>`).join('')}</dl>
      <h3 class="mt">Linha do tempo da negociação</h3>
      ${timelineHTML(p.timeline.slice().reverse().map(t => ({ data: t.data, titulo: `${t.autor}${t.valor ? ' — ' + fmt.moeda0(t.valor) : ''}`, texto: t.texto, icone: icT[t.tipo] || 'circle', classe: t.tipo === 'contraproposta' ? 'atual' : 'feito' })))}
      ${p.status === 'Contraproposta' ? '<p class="aviso">' + icone('alert-triangle') + ' Há uma contraproposta aguardando sua resposta (demonstrativo).</p>' : ''}`,
    acoes: p.status === 'Contraproposta' ? [
      { texto: 'Recusar', classe: 'btn-perigo', acao: () => { responderContraproposta(p.id, false); aoMudar && aoMudar(); } },
      { texto: 'Aceitar contraproposta', classe: 'btn-primario', acao: () => { responderContraproposta(p.id, true); aoMudar && aoMudar(); } }
    ] : [{ texto: 'Fechar' }]
  });
  return m;
}
/** Aceite/recusa pelo cliente: atualiza proposta, negociação, jornada e cria o pedido. */
function responderContraproposta(id, aceitar) {
  const p = getProposta(id);
  const c = getCliente(p.clienteId);
  const v = getVeiculo(p.veiculoId);
  const ult = p.timeline.filter(t => t.valor).pop();
  const valorFinal = ult ? ult.valor : p.valor;
  p.timeline.push({ data: new Date().toISOString(), autor: c.nome, tipo: aceitar ? 'aceite' : 'recusa', texto: aceitar ? 'Contraproposta aceita pela área do cliente.' : 'Contraproposta recusada pelo cliente.' });
  salvarProposta({ id, status: aceitar ? 'Aceita' : 'Recusada', timeline: p.timeline });
  const neg = getNegociacoes(n => n.clienteId === p.clienteId && n.veiculoId === p.veiculoId)[0];
  if (neg) salvarNegociacao({ id: neg.id, status: aceitar ? 'Venda fechada' : 'Perdida', valorFinal });
  registrarJornada({ clienteId: c.id, canal: 'Site', loja: p.loja, tipo: aceitar ? 'venda' : 'proposta', descricao: aceitar ? `Aceitou a contraproposta de ${fmt.moeda0(valorFinal)} pelo ${nomeVeiculo(v)}.` : `Recusou a contraproposta do ${nomeVeiculo(v)}.` });
  notificar(p.vendedorId, `${c.nome} ${aceitar ? 'ACEITOU' : 'recusou'} a contraproposta do ${nomeVeiculo(v)}.`, 'pages/negociacao.html');
  if (aceitar) {
    salvarPedido({ clienteId: c.id, veiculoId: p.veiculoId, propostaId: p.id, valor: valorFinal, data: new Date().toISOString(),
      etapas: CONFIG.ETAPAS_PEDIDO.map((nome, i) => ({ nome, feito: i === 0, data: i === 0 ? new Date().toISOString() : null, loja: p.loja, responsavel: i === 2 ? 'Financeira parceira (simulado)' : nomeVendedor(p.vendedorId) })) });
    if (v) salvarVeiculo({ id: v.id, status: 'Reservado' });
    notificar(c.id, `Pedido criado para o ${nomeVeiculo(v)}. Acompanhe as etapas em "Meus pedidos".`, 'pages/meus-pedidos.html');
    toast('Contraproposta aceita! Seu pedido foi criado.');
  } else toast('Contraproposta recusada.', 'info');
}
function renderPropostas(c) {
  const alvo = $('#lista-propostas');
  if (!alvo) return;
  let filtro = '';
  const render = () => {
    const ps = getPropostas(p => p.clienteId === c.id && (!filtro || p.status === filtro)).sort((a, b) => b.data.localeCompare(a.data));
    alvo.innerHTML = tabelaHTML(['Veículo', 'Valor proposto', 'Pagamento', 'Data', 'Vendedor(a)', 'Status', ''], ps.map(p => [
      miniVeiculo(getVeiculo(p.veiculoId)), `<strong>${fmt.moeda0(p.valor)}</strong>`, esc(p.pagamento), fmt.data(p.data), esc(nomeVendedor(p.vendedorId)), statusBadge(p.status),
      `<button type="button" class="btn ${p.status === 'Contraproposta' ? 'btn-primario' : 'btn-contorno'} btn-sm" data-prop="${p.id}">${p.status === 'Contraproposta' ? 'Responder' : 'Detalhes'}</button>`
    ]), 'Nenhuma proposta encontrada.');
    icones();
  };
  $('#filtro-status').innerHTML = '<option value="">Todos os status</option>' + CONFIG.STATUS_PROPOSTA.map(s => `<option>${s}</option>`).join('');
  $('#filtro-status').addEventListener('change', e => { filtro = e.target.value; render(); });
  alvo.addEventListener('click', e => { const b = e.target.closest('[data-prop]'); if (b) abrirDetalheProposta(b.dataset.prop, render); });
  render();
  if (params().get('id')) abrirDetalheProposta(params().get('id'), render);
}

/* ---------- Test drives ---------- */
function renderTestDrivesCliente(c) {
  const alvo = $('#lista-td');
  if (!alvo) return;
  const render = () => {
    const agora = new Date().toISOString();
    const tds = getTestDrives(t => t.clienteId === c.id);
    const prox = tds.filter(t => t.status === 'Agendado' && t.data >= agora).sort((a, b) => a.data.localeCompare(b.data));
    const ant = tds.filter(t => !(t.status === 'Agendado' && t.data >= agora)).sort((a, b) => b.data.localeCompare(a.data));
    const linhas = (l, acoes) => l.map(t => [miniVeiculo(getVeiculo(t.veiculoId)), esc(nomeLoja(t.loja)), fmt.data(t.data), fmt.hora(t.data), esc(nomeVendedor(t.vendedorId)), statusBadge(t.status),
      acoes ? `<div class="acoes-tabela"><button type="button" class="btn btn-contorno btn-sm" data-reagendar="${t.id}">Reagendar</button><button type="button" class="btn btn-perigo btn-sm" data-cancelar="${t.id}">Cancelar</button></div>` : '—']);
    const cols = ['Veículo', 'Loja', 'Data', 'Horário', 'Vendedor(a)', 'Status', 'Ações'];
    alvo.innerHTML = `<h2>Próximos</h2>${tabelaHTML(cols, linhas(prox, true), 'Nenhum test drive agendado.')}<h2 class="mt">Anteriores</h2>${tabelaHTML(cols, linhas(ant, false), 'Nenhum test drive anterior.')}`;
    icones();
  };
  alvo.addEventListener('click', e => {
    const r = e.target.closest('[data-reagendar]'), cx = e.target.closest('[data-cancelar]');
    if (cx) confirmar('Cancelar test drive', 'Tem certeza que deseja cancelar este agendamento? O vendedor será avisado.', () => {
      const t = getTestDrives(x => x.id === cx.dataset.cancelar)[0];
      salvarTestDrive({ id: t.id, status: 'Cancelado' }); notificar(t.vendedorId, `${c.nome} cancelou o test drive de ${fmt.dataHora(t.data)}.`, 'pages/agenda.html');
      render(); toast('Test drive cancelado.', 'info');
    }, 'Cancelar test drive', true);
    if (r) {
      const t = getTestDrives(x => x.id === r.dataset.reagendar)[0];
      const amanha = dataLocal(Date.now() + 864e5);
      modal({ titulo: 'Reagendar test drive', conteudo: `<div class="form-grade"><div class="campo"><label for="re-data">Nova data</label><input type="date" id="re-data" min="${amanha}" value="${amanha}"></div>
        <div class="campo"><label for="re-hora">Horário</label><select id="re-hora">${HORARIOS_PADRAO.map(h => `<option>${h}</option>`).join('')}</select></div></div>`,
        acoes: [{ texto: 'Voltar' }, { texto: 'Confirmar novo horário', classe: 'btn-primario', acao: m => {
          const d = $('#re-data', m).value; if (!d || d < amanha) { erroCampo($('#re-data', m), 'Escolha uma data a partir de amanhã.'); return false; }
          const nova = new Date(`${d}T${$('#re-hora', m).value}:00`).toISOString();
          salvarTestDrive({ id: t.id, data: nova }); notificar(t.vendedorId, `${c.nome} reagendou o test drive para ${fmt.dataHora(nova)}.`, 'pages/agenda.html');
          render(); toast('Test drive reagendado para ' + fmt.dataHora(nova) + '.');
        } }] });
    }
  });
  render();
}
const HORARIOS_PADRAO = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

/* ---------- Pedidos ---------- */
function renderPedidos(c) {
  const alvo = $('#lista-pedidos');
  if (!alvo) return;
  const render = () => {
    const ps = getPedidos(p => p.clienteId === c.id).sort((a, b) => b.data.localeCompare(a.data));
    alvo.innerHTML = ps.length ? ps.map(p => {
      const v = getVeiculo(p.veiculoId);
      const iAtual = p.etapas.findIndex(e => !e.feito);
      return `<article class="card pedido">
        <div class="card-topo">${miniVeiculo(v, ' · Pedido #' + p.id.slice(-6).toUpperCase())}<div><strong>${fmt.moeda0(p.valor)}</strong><br><small>Criado em ${fmt.data(p.data)}</small></div></div>
        <div class="progresso" role="progressbar" aria-valuemin="0" aria-valuemax="${p.etapas.length}" aria-valuenow="${p.etapas.filter(e => e.feito).length}" aria-label="Progresso do pedido"><span data-largura="${p.etapas.filter(e => e.feito).length / p.etapas.length * 100}"></span></div>
        ${timelineHTML(p.etapas.map((e, i) => ({ titulo: e.nome, data: e.data, texto: e.feito ? `${nomeLoja(e.loja)} · Responsável: ${e.responsavel}` : (i === iAtual ? 'Etapa em andamento' : 'Aguardando'), icone: e.feito ? 'check' : (i === iAtual ? 'loader' : 'circle'), classe: e.feito ? 'feito' : (i === iAtual ? 'atual' : '') })))}
        ${iAtual >= 0 ? `<button type="button" class="btn btn-contorno btn-sm" data-avancar="${p.id}">${icone('fast-forward')} Simular avanço da etapa (demonstração)</button>` : `<p class="badge badge-ok">Veículo entregue 🎉</p>`}
      </article>`;
    }).join('') : estadoVazio('Nenhum pedido ainda', 'Quando uma proposta for aceita, o pedido aparece aqui com todas as etapas até a entrega.', `<a class="btn btn-primario" href="${pagina('propostas.html')}">Ver propostas</a>`);
    $$('.progresso span[data-largura]', alvo).forEach(s => { s.style.width = s.dataset.largura + '%'; });
    icones();
  };
  alvo.addEventListener('click', e => {
    const b = e.target.closest('[data-avancar]'); if (!b) return;
    const p = getPedidos(x => x.id === b.dataset.avancar)[0];
    const i = p.etapas.findIndex(x => !x.feito);
    p.etapas[i] = Object.assign(p.etapas[i], { feito: true, data: new Date().toISOString() });
    salvarPedido({ id: p.id, etapas: p.etapas });
    registrarJornada({ clienteId: c.id, canal: i === 2 ? 'Financiamento' : 'Loja', loja: p.etapas[i].loja, tipo: 'pedido', descricao: `Pedido: etapa "${p.etapas[i].nome}" concluída.` });
    if (p.etapas[i].nome === 'Entregue') salvarVeiculo({ id: p.veiculoId, status: 'Vendido' });
    render(); toast(`Etapa "${p.etapas[i].nome}" concluída.`);
  });
  render();
}

/* ---------- Perfil (LGPD) ---------- */
function renderPerfilCliente(c) {
  const form = $('#form-perfil');
  if (!form) return;
  const f = id => $('#' + id, form);
  f('pf-nome').value = c.nome; f('pf-cpf').value = mascaraCPF(c.cpf); f('pf-nasc').value = c.nascimento || '';
  f('pf-tel').value = fmt.tel(c.telefone); f('pf-email').value = c.email; f('pf-end').value = c.endereco || '';
  f('pf-whats').checked = c.preferencias.whatsapp; f('pf-pemail').checked = c.preferencias.email; f('pf-ptel').checked = c.preferencias.telefone;
  f('pf-ofertas').checked = c.consentimentos.ofertas; f('pf-pesq').checked = c.consentimentos.pesquisa; f('pf-comp').checked = c.consentimentos.compartilhamento;
  mascararInputTel(f('pf-tel'));
  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = erroCampo(f('pf-nome'), f('pf-nome').value.trim().split(' ').length >= 2 ? '' : 'Informe nome completo.');
    ok = erroCampo(f('pf-email'), validarEmail(f('pf-email').value) ? '' : 'E-mail inválido.') && ok;
    ok = erroCampo(f('pf-tel'), f('pf-tel').value.replace(/\D/g, '').length >= 10 ? '' : 'Telefone inválido.') && ok;
    if (!ok) return;
    salvarCliente({ id: c.id, nome: f('pf-nome').value.trim(), nascimento: f('pf-nasc').value, telefone: f('pf-tel').value.replace(/\D/g, ''), email: f('pf-email').value.trim(), endereco: f('pf-end').value.trim(),
      preferencias: { whatsapp: f('pf-whats').checked, email: f('pf-pemail').checked, telefone: f('pf-ptel').checked },
      consentimentos: { ofertas: f('pf-ofertas').checked, pesquisa: f('pf-pesq').checked, compartilhamento: f('pf-comp').checked } });
    const s = sessaoAtual(); DB.set('sessao', Object.assign(s, { nome: f('pf-nome').value.trim() }));
    toast('Perfil atualizado com sucesso.');
  });
  $('#baixar-dados').addEventListener('click', () => {
    const dados = { cliente: getCliente(c.id), propostas: getPropostas(p => p.clienteId === c.id).length, testDrives: getTestDrives(t => t.clienteId === c.id).length, simulacoes: getSimulacoes(s => s.clienteId === c.id).length };
    delete dados.cliente.senhaHash;
    modal({ titulo: 'Meus dados (portabilidade — LGPD)', largo: true, conteudo: `<p>Resumo dos dados que a loja mantém sobre você (fictícios):</p><pre class="pre-dados">${esc(JSON.stringify(dados, null, 2))}</pre>` });
  });
  $('#excluir-dados').addEventListener('click', () => confirmar('Solicitar exclusão de dados', 'Sua solicitação será enviada ao encarregado de dados (DPO) e atendida no prazo legal. Negociações em andamento podem impedir a exclusão imediata. Deseja continuar? <br><small>(demonstrativo — nenhum dado é apagado)</small>', () => {
    const seg = getSeguranca();
    seg.exclusoes = [...(seg.exclusoes || []), { clienteId: c.id, nome: c.nome, data: new Date().toISOString(), status: 'Pendente' }];
    salvarSeguranca(seg);
    toast('Solicitação de exclusão registrada. Protocolo #' + Date.now().toString().slice(-6));
  }, 'Solicitar exclusão', true));
}

document.addEventListener('DOMContentLoaded', () => {
  const c = clienteLogado();
  if (!c) return;
  renderDashboardCliente(c); renderFavoritos(c); renderPropostas(c); renderTestDrivesCliente(c); renderPedidos(c); renderPerfilCliente(c);
  icones();
});
