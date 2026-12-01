/* =========================================================================
   vendedor.js — Área do vendedor
   Dashboard, busca de clientes (CPF/nome/telefone), ficha do cliente com a
   linha do tempo integrada da jornada e agenda de test drives.
   ========================================================================= */

function usuarioEquipe() { return sessaoAtual(); }
function ehAdmin() { const s = sessaoAtual(); return s && s.perfil === 'administrador'; }
function miniV(v) { return v ? `<span class="mini-veiculo"><img src="${imgVeiculo(v)}" alt=""><span><strong>${esc(nomeVeiculo(v))}</strong><small>${esc(v.versao)}</small></span></span>` : '—'; }
function kpiV(ic, rot, val, sub = '', href = '', escuro = false) {
  const tag = href ? 'a' : 'div';
  return `<${tag} class="kpi ${escuro ? 'escuro' : ''}" ${href ? `href="${href}"` : ''}><span class="kpi-ic">${icone(ic)}</span><small>${rot}</small><strong>${val}</strong>${sub ? `<span>${sub}</span>` : ''}</${tag}>`;
}
function mesmoDia(iso, d = new Date()) { const x = new Date(iso); return x.toDateString() === d.toDateString(); }

/* ---------- Dashboard do vendedor ---------- */
function renderDashboardVendedor() {
  const alvo = $('#dash-vendedor');
  if (!alvo) return;
  const s = usuarioEquipe();
  const vend = getVendedor(s.id) || { meta: 10, vendasMes: 0, loja: 'l1', nome: s.nome };
  const negs = getNegociacoes(n => n.vendedorId === s.id);
  const leads = negs.filter(n => n.status === 'Lead');
  const abertas = negs.filter(n => ['Proposta enviada', 'Contraproposta'].includes(n.status));
  const tdHoje = getTestDrives(t => t.vendedorId === s.id && mesmoDia(t.data) && t.status !== 'Cancelado').sort((a, b) => a.data.localeCompare(b.data));
  const pct = Math.min(100, Math.round(vend.vendasMes / vend.meta * 100));
  const ultimos = [...new Map(negs.sort((a, b) => b.data.localeCompare(a.data)).map(n => [n.clienteId, n])).values()].slice(0, 5);
  const notifs = getNotificacoes(s.id).slice(0, 4);
  alvo.innerHTML = `
    <section class="boas-vindas">
      <span class="avatar avatar-lg">${esc(vend.nome.split(' ').map(p => p[0]).slice(0, 2).join(''))}</span>
      <div><h2>Bom trabalho, ${esc(vend.nome.split(' ')[0])}!</h2><p>${esc(nomeLoja(vend.loja))} · ${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</p></div>
      <div class="bv-acoes"><a class="btn btn-primario btn-sm" href="${pagina('negociacao.html?novo=1')}">${icone('plus')} Nova negociação</a></div>
    </section>
    <div class="kpis">
      <div class="kpi escuro"><span class="kpi-ic">${icone('trophy')}</span><small>Vendas no mês</small><strong>${vend.vendasMes} / ${vend.meta}</strong>
        <div class="progresso" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Meta mensal ${pct}%"><span data-largura="${pct}"></span></div><span>${pct}% da meta mensal</span></div>
      ${kpiV('user-plus', 'Leads novos', leads.length, 'Aguardando primeiro contato', pagina('negociacao.html?status=Lead#kanban'))}
      ${kpiV('file-text', 'Propostas em aberto', abertas.length, abertas.filter(n => n.status === 'Contraproposta').length + ' em contraproposta', pagina('negociacao.html#kanban'))}
      ${kpiV('calendar-check', 'Test drives hoje', tdHoje.length, tdHoje[0] ? 'Próximo às ' + fmt.hora(tdHoje[0].data) : 'Agenda livre', pagina('agenda.html'))}
    </div>
    <div class="atalhos">
      <a class="atalho" href="${pagina('negociacao.html?novo=1')}">${icone('handshake')} Nova negociação</a>
      <a class="atalho" href="${pagina('buscar-cliente.html')}">${icone('search')} Buscar cliente</a>
      <a class="atalho" href="${pagina('agenda.html?novo=1')}">${icone('calendar-plus')} Agendar test drive</a>
      <a class="atalho" href="${pagina('estoque.html')}">${icone('warehouse')} Consultar estoque</a>
    </div>
    <div class="painel-grade">
      <section class="card"><div class="card-topo"><h2>Últimos clientes atendidos</h2><a class="link" href="${pagina('buscar-cliente.html')}">Buscar</a></div>
        ${tabelaHTML(['Cliente', 'Veículo', 'Status', 'Data', ''], ultimos.map(n => { const c = getCliente(n.clienteId); return [`<strong>${esc(c ? c.nome : '—')}</strong>`, miniV(getVeiculo(n.veiculoId)), statusBadge(n.status), fmt.data(n.data), `<a class="btn btn-contorno btn-sm" href="${pagina('ficha-cliente.html?id=' + n.clienteId)}">Abrir ficha</a>`]; }), 'Nenhum atendimento recente.')}
      </section>
      <section class="card"><div class="card-topo"><h2>Test drives de hoje</h2></div>
        ${tdHoje.length ? `<ul class="lista-simples">${tdHoje.map(t => `<li><span class="avatar">${fmt.hora(t.data)}</span><span class="info"><strong>${esc(getCliente(t.clienteId)?.nome || '—')}</strong><small>${esc(nomeVeiculo(getVeiculo(t.veiculoId)))}</small></span>${statusBadge(t.status)}</li>`).join('')}</ul>` : '<p class="tabela-vazia">Nenhum test drive hoje.</p>'}
        <div class="card-topo mt"><h2>Notificações</h2></div>
        ${notifs.length ? `<ul class="lista-simples">${notifs.map(n => `<li><a class="info" href="${url(n.link || '#')}"><strong>${esc(n.texto)}</strong><small>${fmt.dataHora(n.data)}</small></a></li>`).join('')}</ul>` : '<p class="tabela-vazia">Sem notificações.</p>'}
      </section>
    </div>
    <section class="card secao-painel" id="vendas"><div class="card-topo"><h2>Minhas vendas</h2><span class="badge badge-neutro">Dados fictícios</span></div>
      <div class="painel-grade painel-grade-2"><div class="grafico-box"><canvas id="graf-vendas" aria-label="Gráfico de vendas dos últimos 6 meses" role="img"></canvas></div>
      <div>${tabelaHTML(['Cliente', 'Veículo', 'Valor', 'Data'], negs.filter(n => n.status === 'Venda fechada').map(n => [esc(getCliente(n.clienteId)?.nome || '—'), esc(nomeVeiculo(getVeiculo(n.veiculoId))), fmt.moeda0(n.valorFinal), fmt.data(n.data)]), 'Nenhuma venda fechada registrada no sistema este mês.')}</div></div>
    </section>
    <section class="card secao-painel" id="perfil"><div class="card-topo"><h2>Meu perfil</h2></div>
      <dl class="ficha">${[['Nome', vend.nome], ['E-mail', vend.email || '—'], ['Telefone', fmt.tel(vend.telefone || '')], ['Loja', nomeLoja(vend.loja)], ['Meta mensal', vend.meta + ' veículos'], ['Perfil de acesso', 'Vendedor']].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <p class="aviso-demo">Para alterar meta ou loja, fale com o administrador.</p>
    </section>`;
  $$('.progresso span[data-largura]', alvo).forEach(x => { x.style.width = x.dataset.largura + '%'; });
  if (window.Chart) {
    const base = [vend.meta - 3, vend.meta - 1, vend.meta + 1, vend.meta - 2, vend.meta, vend.vendasMes].map(x => Math.max(1, x));
    new Chart($('#graf-vendas'), { type: 'bar', data: { labels: ESTATISTICAS.meses, datasets: [{ label: 'Vendas', data: base, backgroundColor: base.map((_, i) => i === 5 ? CONFIG.CORES.vermelho : CONFIG.CORES.grafite), borderRadius: 8 }, { type: 'line', label: 'Meta', data: Array(6).fill(vend.meta), borderColor: '#8a8a90', borderDash: [6, 6], pointRadius: 0 }] }, options: opcoesGrafico() });
  }
  if (location.hash) setTimeout(() => $(location.hash)?.scrollIntoView({ behavior: 'smooth' }), 150);
}
/** Opções padrão dos gráficos (cores da marca). */
function opcoesGrafico(extra = {}) {
  return Object.assign({ responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { font: { family: 'Inter' }, color: '#3a3a3e' } } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, grid: { color: '#ececef' } } } }, extra);
}

/* ---------- Buscar cliente ---------- */
function clientesVisiveis() {
  const s = usuarioEquipe();
  const seg = getSeguranca();
  return seg.restringirLoja && s.perfil === 'vendedor' ? getClientes().filter(c => c.lojaOrigem === s.loja || getNegociacoes(n => n.clienteId === c.id && n.loja === s.loja).length) : getClientes();
}
function renderBuscarCliente() {
  const form = $('#form-busca-cliente');
  if (!form) return;
  const seg = getSeguranca();
  if (seg.restringirLoja && !ehAdmin()) $('#aviso-restricao').hidden = false;
  const render = termo => {
    const ids = clientesVisiveis().map(c => c.id);
    const r = buscarClientes(termo).filter(c => ids.includes(c.id));
    $('#busca-qtd').textContent = `${r.length} cliente(s) encontrado(s)`;
    $('#resultado-clientes').innerHTML = tabelaHTML(['Nome', 'CPF', 'Telefone', 'Último contato', 'Veículo de interesse', 'Loja de origem', ''], r.map(c => [
      `<strong>${esc(c.nome)}</strong>`, mascaraCPF(c.cpf), mascaraTel(c.telefone), fmt.data(c.ultimoContato), esc(nomeVeiculo(getVeiculo(c.interesse)) || '—'), esc(c.lojaOrigem ? nomeLoja(c.lojaOrigem) : 'Site'),
      `<a class="btn btn-primario btn-sm" href="${pagina('ficha-cliente.html?id=' + c.id)}">${icone('folder-open')} Abrir ficha</a>`
    ]), 'Nenhum cliente encontrado. Verifique o CPF, nome ou telefone.');
    icones();
  };
  mascaraBusca($('#termo-cliente'));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const t = $('#termo-cliente').value.trim();
    const dig = t.replace(/\D/g, '');
    if (/^\d/.test(t) && dig.length === 11 && !validarCPF(dig)) { erroCampo($('#termo-cliente'), 'CPF inválido.'); return; }
    erroCampo($('#termo-cliente'), '');
    render(t);
  });
  render(params().get('q') || '');
}
/** Formata CPF automaticamente quando o termo é numérico. */
function mascaraBusca(inp) {
  inp.addEventListener('input', () => {
    if (!/^\d[\d.\-]*$/.test(inp.value)) return;
    const d = inp.value.replace(/\D/g, '').slice(0, 11);
    inp.value = d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  });
}

/* ---------- Ficha do cliente ---------- */
function renderFicha() {
  const alvo = $('#ficha-cliente');
  if (!alvo) return;
  const c = getCliente(params().get('id'));
  if (!c) { alvo.innerHTML = estadoVazio('Cliente não encontrado', 'Volte à busca e tente novamente.', `<a class="btn btn-primario" href="${pagina('buscar-cliente.html')}">Buscar cliente</a>`); return; }
  if (!clientesVisiveis().some(x => x.id === c.id)) { alvo.innerHTML = estadoVazio('Acesso restrito', 'Pela política de permissões, você só pode ver clientes da sua loja.', `<a class="btn btn-primario" href="${pagina('buscar-cliente.html')}">Voltar</a>`); return; }
  registrarAuditoria(c.id, 'Visualização'); // LGPD: registra quem consultou a ficha
  document.body.dataset.titulo = 'Ficha: ' + c.nome;
  $('.tb-titulo h1') && ($('.tb-titulo h1').textContent = 'Ficha do cliente');
  const props = getPropostas(p => p.clienteId === c.id);
  const negs = getNegociacoes(n => n.clienteId === c.id);
  const sims = getSimulacoes(s => s.clienteId === c.id);
  const tds = getTestDrives(t => t.clienteId === c.id);
  const desenharJornada = () => {
    const j = getJornada(c.id);
    $('#tl-jornada').innerHTML = timelineHTML(j.map(x => ({ data: x.data, titulo: `${x.canal}${x.loja ? ' — ' + nomeLoja(x.loja) : ''}`, texto: x.descricao, canal: x.canal, icone: ICONE_JORNADA[x.tipo] || 'circle', clicavel: true, classe: 'feito' })));
    $$('#tl-jornada [data-tl]').forEach(el => {
      const abrir = () => { const x = j[+el.dataset.tl]; modal({ titulo: 'Registro da jornada', conteudo: `<dl class="ficha">${[['Data', fmt.dataHora(x.data)], ['Canal', x.canal], ['Loja', x.loja ? nomeLoja(x.loja) : 'Site (online)'], ['Tipo', x.tipo], ['Descrição', x.descricao]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` }); };
      el.addEventListener('click', abrir);
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } });
    });
    icones();
  };
  alvo.innerHTML = `
    <section class="boas-vindas">
      <span class="avatar avatar-lg">${esc(c.nome.split(' ').map(p => p[0]).slice(0, 2).join(''))}</span>
      <div><h2>${esc(c.nome)}</h2><p>CPF ${mascaraCPF(c.cpf)} · ${mascaraTel(c.telefone)} · ${mascaraEmail(c.email)}</p></div>
      <div class="bv-acoes">
        <a class="btn btn-primario btn-sm" href="${pagina('negociacao.html?novo=1&cliente=' + c.id)}">${icone('handshake')} Nova negociação</a>
        <a class="btn btn-contorno-claro btn-sm" href="${pagina('agenda.html?novo=1&cliente=' + c.id)}">${icone('calendar-plus')} Test drive</a>
        <button type="button" class="btn btn-contorno-claro btn-sm" id="registrar-contato">${icone('message-circle')} Registrar contato</button>
      </div>
    </section>
    <div class="painel-grade">
      <div>
        <section class="card secao-painel"><div class="card-topo"><h2>Linha do tempo integrada da jornada</h2><span class="ajuda">Clique em um registro para ver detalhes</span></div><div id="tl-jornada"></div></section>
        <section class="card secao-painel"><div class="card-topo"><h2>Propostas e negociações</h2></div>
          ${tabelaHTML(['Veículo', 'Valor', 'Pagamento', 'Vendedor', 'Loja', 'Status', ''], negs.map(n => [miniV(getVeiculo(n.veiculoId)), fmt.moeda0(n.valorFinal), esc(n.pagamento), esc(nomeVendedor(n.vendedorId)), esc(nomeLoja(n.loja)), statusBadge(n.status), `<a class="btn btn-contorno btn-sm" href="${pagina('negociacao.html?id=' + n.id)}">Abrir</a>`]), 'Nenhuma negociação.')}
          ${props.length ? `<p class="aviso-demo">${props.length} proposta(s) enviada(s) pelo cliente: ${props.map(p => `${nomeVeiculo(getVeiculo(p.veiculoId))} (${p.status})`).join(', ')}.</p>` : ''}
        </section>
        <section class="card secao-painel"><div class="card-topo"><h2>Simulações feitas pelo site</h2></div>
          ${tabelaHTML(['Veículo', 'Valor', 'Entrada', 'Prazo', 'Parcela', 'Data'], sims.map(s => [esc(nomeVeiculo(getVeiculo(s.veiculoId))), fmt.moeda0(s.valor), fmt.moeda0(s.entrada), s.prazo + 'x', fmt.moeda(s.parcela), fmt.data(s.data)]), 'Nenhuma simulação.')}
        </section>
        <section class="card secao-painel"><div class="card-topo"><h2>Test drives</h2></div>
          ${tabelaHTML(['Veículo', 'Loja', 'Data', 'Vendedor', 'Status'], tds.map(t => [esc(nomeVeiculo(getVeiculo(t.veiculoId))), esc(nomeLoja(t.loja)), fmt.dataHora(t.data), esc(nomeVendedor(t.vendedorId)), statusBadge(t.status)]), 'Nenhum test drive.')}
        </section>
      </div>
      <div>
        <section class="card secao-painel"><div class="card-topo"><h2>Contato e preferências</h2></div>
          <dl class="ficha ficha-1">${[['Telefone', mascaraTel(c.telefone)], ['E-mail', mascaraEmail(c.email)], ['Nascimento', c.nascimento ? fmt.data(c.nascimento + 'T12:00') : '—'], ['Loja de origem', c.lojaOrigem ? nomeLoja(c.lojaOrigem) : 'Site'], ['Prefere contato por', Object.entries(c.preferencias).filter(([, v]) => v).map(([k]) => ({ whatsapp: 'WhatsApp', email: 'E-mail', telefone: 'Telefone' })[k]).join(', ') || '—'], ['Aceita ofertas', c.consentimentos.ofertas ? 'Sim' : 'Não (LGPD)']].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        </section>
        <section class="card secao-painel"><div class="card-topo"><h2>Favoritos</h2></div>
          <ul class="lista-simples">${(c.favoritos || []).map(getVeiculo).filter(Boolean).map(v => `<li>${miniV(v)}<span class="info"></span><strong>${fmt.moeda0(v.preco)}</strong></li>`).join('') || '<li>Nenhum favorito.</li>'}</ul>
          <h3 class="mt">Buscas recentes</h3><div class="abas">${(c.buscas || []).map(b => `<span class="chip chip-filtro">${icone('search')} ${esc(b)}</span>`).join('') || '—'}</div>
        </section>
        <section class="card secao-painel"><div class="card-topo"><h2>Carro na troca</h2></div>
          ${c.carroTroca ? `<dl class="ficha ficha-1">${[['Veículo', `${c.carroTroca.marca} ${c.carroTroca.modelo}`], ['Ano', c.carroTroca.ano], ['Km', fmt.km(c.carroTroca.km)], ['Estado', c.carroTroca.estado], ['Avaliação', fmt.moeda0(c.carroTroca.valor)]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '<p class="tabela-vazia">Não informado.</p>'}
        </section>
        <p class="aviso aviso-info">${icone('shield-check')} Seu acesso a esta ficha foi registrado na auditoria (LGPD).</p>
      </div>
    </div>`;
  desenharJornada();
  $('#registrar-contato').addEventListener('click', () => modal({ titulo: 'Registrar contato', conteudo: `
    <div class="campo"><label for="rc-canal">Canal</label><select id="rc-canal"><option>WhatsApp</option><option>Loja</option><option>Telefone</option><option>E-mail</option></select></div>
    <div class="campo"><label for="rc-desc">Resumo do contato</label><textarea id="rc-desc" placeholder="Ex.: cliente pediu nova simulação com entrada maior"></textarea></div>`,
    acoes: [{ texto: 'Cancelar' }, { texto: 'Salvar registro', classe: 'btn-primario', acao: m => {
      const d = $('#rc-desc', m); if (d.value.trim().length < 5) { erroCampo(d, 'Descreva o contato.'); return false; }
      const s = usuarioEquipe();
      registrarJornada({ clienteId: c.id, canal: $('#rc-canal', m).value, loja: s.loja, tipo: 'contato', descricao: `${d.value.trim()} (por ${s.nome})` });
      salvarCliente({ id: c.id, ultimoContato: new Date().toISOString() });
      registrarAuditoria(c.id, 'Edição');
      desenharJornada(); toast('Contato registrado na linha do tempo.');
    } }] }));
  icones();
}

/* ---------- Agenda de test drives ---------- */
function renderAgenda() {
  const alvo = $('#agenda');
  if (!alvo) return;
  const s = usuarioEquipe();
  let modo = window.innerWidth < 760 ? 'dia' : 'semana';
  let ref = new Date(); ref.setHours(0, 0, 0, 0);
  const inicioSemana = d => { const x = new Date(d); const dia = (x.getDay() + 6) % 7; x.setDate(x.getDate() - dia); return x; };
  const meus = () => getTestDrives(t => (ehAdmin() || t.vendedorId === s.id) && t.status !== 'Cancelado');
  const render = () => {
    const dias = modo === 'semana' ? Array.from({ length: 7 }, (_, i) => { const x = inicioSemana(ref); x.setDate(x.getDate() + i); return x; }) : [new Date(ref)];
    $('#agenda-periodo').textContent = modo === 'semana' ? `${dias[0].toLocaleDateString('pt-BR')} a ${dias[6].toLocaleDateString('pt-BR')}` : ref.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
    $$('[data-modo]').forEach(b => { b.classList.toggle('ativo', b.dataset.modo === modo); b.setAttribute('aria-pressed', b.dataset.modo === modo); });
    const tds = meus();
    alvo.className = 'agenda agenda-' + modo;
    alvo.innerHTML = dias.map(d => {
      const doDia = tds.filter(t => mesmoDia(t.data, d)).sort((a, b) => a.data.localeCompare(b.data));
      const hoje = mesmoDia(d.toISOString());
      return `<section class="ag-dia ${hoje ? 'hoje' : ''}" aria-label="${d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}">
        <h3><span>${d.toLocaleDateString('pt-BR', { weekday: 'short' })}</span> ${d.getDate()}</h3>
        ${doDia.map(t => { const c = getCliente(t.clienteId); return `<button type="button" class="ag-evento st-${t.status.toLowerCase()}" data-td="${t.id}"><b>${fmt.hora(t.data)}</b><span>${esc(c ? c.nome : '—')}</span><small>${esc(nomeVeiculo(getVeiculo(t.veiculoId)))}</small><small>${esc(nomeLoja(t.loja))}${ehAdmin() ? ' · ' + esc(nomeVendedor(t.vendedorId)) : ''}</small></button>`; }).join('') || '<p class="ag-vazio">Livre</p>'}
      </section>`;
    }).join('');
    icones();
  };
  const novo = (clienteId = '') => {
    const amanha = dataLocal(Date.now() + 864e5);
    modal({ titulo: 'Agendar test drive', largo: true, conteudo: `<div class="form-grade">
      <div class="campo"><label for="ag-cli">Cliente</label><select id="ag-cli">${getClientes().map(c => `<option value="${c.id}" ${c.id === clienteId ? 'selected' : ''}>${esc(c.nome)} — ${mascaraCPF(c.cpf)}</option>`).join('')}</select></div>
      <div class="campo"><label for="ag-vei">Veículo</label><select id="ag-vei">${getVeiculosVitrine().map(v => `<option value="${v.id}">${esc(nomeVeiculo(v))} ${esc(v.versao)}</option>`).join('')}</select></div>
      <div class="campo"><label for="ag-loja">Loja</label><select id="ag-loja">${getLojas().map(l => `<option value="${l.id}" ${l.id === s.loja ? 'selected' : ''}>${esc(l.nome)}</option>`).join('')}</select></div>
      <div class="campo"><label for="ag-data">Data</label><input type="date" id="ag-data" min="${dataLocal()}" value="${amanha}"></div>
      <div class="campo"><label for="ag-hora">Horário</label><select id="ag-hora">${HORARIOS_AGENDA.map(h => `<option>${h}</option>`).join('')}</select></div>
    </div>`, acoes: [{ texto: 'Cancelar' }, { texto: 'Agendar', classe: 'btn-primario', acao: m => {
      const d = $('#ag-data', m).value; if (!d) { erroCampo($('#ag-data', m), 'Informe a data.'); return false; }
      const quando = new Date(`${d}T${$('#ag-hora', m).value}:00`).toISOString();
      const cid = $('#ag-cli', m).value, v = getVeiculo($('#ag-vei', m).value), loja = $('#ag-loja', m).value;
      const vendId = s.perfil === 'vendedor' ? s.id : vendedorDaLoja(loja).id;
      salvarTestDrive({ clienteId: cid, veiculoId: v.id, loja, vendedorId: vendId, data: quando, status: 'Agendado' });
      registrarJornada({ clienteId: cid, canal: 'Loja', loja, tipo: 'testdrive', descricao: `Test drive do ${nomeVeiculo(v)} agendado por ${s.nome} para ${fmt.dataHora(quando)}.` });
      notificar(cid, `Test drive do ${nomeVeiculo(v)} agendado para ${fmt.dataHora(quando)}.`, 'pages/meus-test-drives.html');
      const neg = getNegociacoes(n => n.clienteId === cid && n.veiculoId === v.id)[0];
      if (neg && ['Lead', 'Em contato'].includes(neg.status)) salvarNegociacao({ id: neg.id, status: 'Test drive' });
      ref = new Date(d + 'T00:00'); render(); toast('Test drive agendado.');
    } }] });
  };
  alvo.addEventListener('click', e => {
    const b = e.target.closest('[data-td]'); if (!b) return;
    const t = getTestDrives(x => x.id === b.dataset.td)[0]; const c = getCliente(t.clienteId); const v = getVeiculo(t.veiculoId);
    modal({ titulo: 'Test drive', conteudo: `${miniV(v)}<dl class="ficha ficha-1">${[['Cliente', c ? c.nome : '—'], ['Data', fmt.dataHora(t.data)], ['Loja', nomeLoja(t.loja)], ['Vendedor', nomeVendedor(t.vendedorId)], ['Status', t.status]].map(([k, val]) => `<div><dt>${k}</dt><dd>${esc(val)}</dd></div>`).join('')}</dl>
      <div class="campo mt"><label for="rg-data">Reagendar para</label><div class="campo-inline"><input type="date" id="rg-data" value="${dataLocal(t.data)}"><select id="rg-hora">${HORARIOS_AGENDA.map(h => `<option ${h === fmt.hora(t.data) ? 'selected' : ''}>${h}</option>`).join('')}</select></div></div>`,
      acoes: [
        { texto: 'Abrir ficha', acao: () => { location.href = pagina('ficha-cliente.html?id=' + t.clienteId); } },
        { texto: 'Reagendar', acao: m => { const nova = new Date(`${$('#rg-data', m).value}T${$('#rg-hora', m).value}:00`).toISOString(); salvarTestDrive({ id: t.id, data: nova, status: 'Agendado' }); notificar(t.clienteId, `Seu test drive foi reagendado para ${fmt.dataHora(nova)}.`, 'pages/meus-test-drives.html'); render(); toast('Reagendado.'); } },
        { texto: 'Marcar como realizado', classe: 'btn-primario', acao: () => { salvarTestDrive({ id: t.id, status: 'Realizado' }); registrarJornada({ clienteId: t.clienteId, canal: 'Loja', loja: t.loja, tipo: 'testdrive', descricao: `Test drive do ${nomeVeiculo(v)} realizado com ${nomeVendedor(t.vendedorId)}.` }); render(); toast('Test drive marcado como realizado.'); } }
      ] });
  });
  $('#ag-ant').addEventListener('click', () => { ref.setDate(ref.getDate() - (modo === 'semana' ? 7 : 1)); render(); });
  $('#ag-prox').addEventListener('click', () => { ref.setDate(ref.getDate() + (modo === 'semana' ? 7 : 1)); render(); });
  $('#ag-hoje').addEventListener('click', () => { ref = new Date(); ref.setHours(0, 0, 0, 0); render(); });
  $$('[data-modo]').forEach(b => b.addEventListener('click', () => { modo = b.dataset.modo; render(); }));
  $('#ag-novo').addEventListener('click', () => novo());
  render();
  if (params().get('novo')) novo(params().get('cliente') || '');
}
const HORARIOS_AGENDA = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '15:30', '16:00', '17:00'];

document.addEventListener('DOMContentLoaded', () => {
  if (!sessaoAtual()) return;
  renderDashboardVendedor(); renderBuscarCliente(); renderFicha(); renderAgenda();
  icones();
});
