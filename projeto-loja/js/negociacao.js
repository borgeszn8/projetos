/* =========================================================================
   negociacao.js — Registro de negociação e quadro kanban
   Ao salvar, o registro entra na linha do tempo do cliente (jornada).
   "Enviar proposta ao cliente" cria uma contraproposta que o cliente pode
   aceitar ou recusar pela própria conta.
   ========================================================================= */

const ACESSORIOS = ['Película de proteção solar', 'Tapetes personalizados', 'Engate', 'Proteção cerâmica de pintura', 'Seguro (simulado)', 'Revisões pré-pagas'];

function initNegociacao() {
  const form = $('#form-negociacao');
  if (!form) return;
  const s = sessaoAtual();
  const p = params();
  const f = id => $('#' + id, form);
  let editando = p.get('id') ? getNegociacao(p.get('id')) : null;

  /* ----- Popula selects ----- */
  f('ng-cliente').innerHTML = '<option value="">Selecione o cliente</option>' + getClientes().map(c => `<option value="${c.id}">${esc(c.nome)} — ${mascaraCPF(c.cpf)}</option>`).join('');
  const desenharVeiculos = termo => {
    const t = (termo || '').toLowerCase();
    const atual = f('ng-veiculo').value;
    const vs = getVeiculos(v => v.status !== 'Vendido' && (!t || `${v.marca} ${v.modelo} ${v.versao}`.toLowerCase().includes(t)));
    f('ng-veiculo').innerHTML = '<option value="">Selecione o veículo</option>' + vs.map(v => `<option value="${v.id}" ${v.id === atual ? 'selected' : ''}>${esc(nomeVeiculo(v))} ${esc(v.versao)} — ${fmt.moeda0(v.preco)} (${v.status})</option>`).join('');
  };
  desenharVeiculos();
  f('ng-loja').innerHTML = getLojas().map(l => `<option value="${l.id}">${esc(l.nome)}</option>`).join('');
  f('ng-vendedor').innerHTML = getVendedores().filter(v => v.ativo).map(v => `<option value="${v.id}">${esc(v.nome)} — ${esc(nomeLoja(v.loja))}</option>`).join('');
  f('ng-parcelas').innerHTML = CONFIG.PRAZOS.map(n => `<option>${n}</option>`).join('');
  f('ng-status').innerHTML = CONFIG.STATUS_NEGOCIACAO.map(x => `<option>${x}</option>`).join('');
  $('#ng-acessorios').innerHTML = ACESSORIOS.map((a, i) => `<label class="checkbox"><input type="checkbox" name="acessorios" value="${a}" id="ac-${i}"> ${a}</label>`).join('');

  const preencherPadrao = () => {
    const agora = new Date();
    f('ng-data').value = dataLocal(agora);
    f('ng-hora').value = agora.toTimeString().slice(0, 5);
    if (s.perfil === 'vendedor') { f('ng-vendedor').value = s.id; f('ng-loja').value = s.loja; }
    f('ng-status').value = 'Em contato';
    f('ng-parcelas').value = 48;
  };
  const carregar = n => {
    f('ng-cliente').value = n.clienteId; f('ng-veiculo').value = n.veiculoId; f('ng-loja').value = n.loja; f('ng-vendedor').value = n.vendedorId;
    f('ng-data').value = dataLocal(n.data); f('ng-hora').value = fmt.hora(n.data);
    f('ng-desconto').value = n.desconto || 0; f('ng-status').value = n.status; f('ng-entrada').value = n.entrada || 0; f('ng-parcelas').value = n.parcelas || 48;
    $$('input[name=pagamento]', form).forEach(r => { r.checked = r.value === n.pagamento; });
    f('ng-troca').checked = !!n.troca; f('ng-troca-desc').value = n.troca?.descricao || ''; f('ng-troca-valor').value = n.troca?.valor || 0;
    $$('input[name=acessorios]', form).forEach(c => { c.checked = (n.acessorios || []).includes(c.value); });
    f('ng-obs').value = n.obs || '';
    $('#ng-titulo').textContent = `Editando negociação #${n.id.slice(-6).toUpperCase()}`;
  };
  preencherPadrao();
  if (editando) carregar(editando);
  if (p.get('cliente')) {
    f('ng-cliente').value = p.get('cliente');
    const c = getCliente(p.get('cliente'));
    if (c && c.interesse && !editando) f('ng-veiculo').value = c.interesse;
    if (c && c.carroTroca && !editando) { f('ng-troca').checked = true; f('ng-troca-desc').value = `${c.carroTroca.marca} ${c.carroTroca.modelo} ${c.carroTroca.ano}`; f('ng-troca-valor').value = c.carroTroca.valor; }
  }

  /* ----- Cálculos automáticos ----- */
  const calcular = () => {
    const v = getVeiculo(f('ng-veiculo').value);
    const tabela = v ? v.preco : 0;
    const desc = Math.max(0, +f('ng-desconto').value || 0);
    const troca = f('ng-troca').checked ? (+f('ng-troca-valor').value || 0) : 0;
    const final = Math.max(0, tabela - desc);
    const pag = $('input[name=pagamento]:checked', form)?.value || 'À vista';
    f('ng-tabela').value = fmt.moeda0(tabela);
    f('ng-final').value = fmt.moeda0(final);
    $('#bloco-financ').hidden = pag === 'À vista';
    $('#bloco-troca').hidden = !f('ng-troca').checked;
    const ent = (+f('ng-entrada').value || 0) + troca;
    const parc = pag === 'Financiamento' ? calcParcela(final, ent, +f('ng-parcelas').value) : pag === 'Consórcio' ? (final - ent) / +f('ng-parcelas').value : 0;
    $('#ng-resumo').innerHTML = v ? `${miniVeiculoNeg(v)}<dl class="ficha ficha-1">
      <div><dt>Valor de tabela</dt><dd>${fmt.moeda0(tabela)}</dd></div>
      <div><dt>Desconto</dt><dd>- ${fmt.moeda0(desc)} (${tabela ? (desc / tabela * 100).toFixed(1).replace('.', ',') : 0}%)</dd></div>
      <div><dt>Valor final</dt><dd><strong>${fmt.moeda0(final)}</strong></dd></div>
      ${troca ? `<div><dt>Carro na troca</dt><dd>- ${fmt.moeda0(troca)}</dd></div>` : ''}
      ${pag !== 'À vista' ? `<div><dt>Entrada total</dt><dd>${fmt.moeda0(ent)}</dd></div><div><dt>${f('ng-parcelas').value} parcelas de</dt><dd>${fmt.moeda(parc)}</dd></div>` : `<div><dt>A pagar</dt><dd>${fmt.moeda0(final - troca)}</dd></div>`}
    </dl>${desc > tabela * 0.08 ? `<p class="aviso">${icone('alert-triangle')} Desconto acima de 8% requer aprovação da gerência.</p>` : ''}` : '<p class="tabela-vazia">Selecione um veículo para ver o resumo.</p>';
    icones();
    return { v, tabela, desc, final, pag, troca, ent };
  };
  form.addEventListener('input', calcular);
  f('ng-busca-veiculo').addEventListener('input', e => { desenharVeiculos(e.target.value); calcular(); });
  f('ng-veiculo').addEventListener('change', () => { const v = getVeiculo(f('ng-veiculo').value); if (v) f('ng-loja').value = v.loja; calcular(); });

  /* ----- Monta o objeto e valida ----- */
  const montar = rascunho => {
    let ok = true;
    const chk = (cond, el, msg) => { if (!erroCampo(el, cond ? '' : msg)) ok = false; };
    chk(f('ng-cliente').value, f('ng-cliente'), 'Selecione o cliente.');
    chk(f('ng-veiculo').value, f('ng-veiculo'), 'Selecione o veículo.');
    const c = calcular();
    if (!rascunho) chk(c.desc <= c.tabela * 0.2, f('ng-desconto'), 'Desconto máximo de 20% do valor de tabela.');
    if (!ok) { $('[aria-invalid=true]', form).focus(); return null; }
    return {
      id: editando ? editando.id : undefined,
      clienteId: f('ng-cliente').value, veiculoId: f('ng-veiculo').value, loja: f('ng-loja').value, vendedorId: f('ng-vendedor').value,
      data: new Date(`${f('ng-data').value}T${f('ng-hora').value || '09:00'}:00`).toISOString(),
      valorTabela: c.tabela, desconto: c.desc, valorFinal: c.final, pagamento: c.pag,
      entrada: c.pag === 'À vista' ? 0 : +f('ng-entrada').value || 0, parcelas: c.pag === 'À vista' ? 0 : +f('ng-parcelas').value,
      troca: f('ng-troca').checked ? { descricao: f('ng-troca-desc').value, valor: c.troca } : null,
      acessorios: $$('input[name=acessorios]:checked', form).map(x => x.value),
      obs: f('ng-obs').value.trim(), status: f('ng-status').value, rascunho: !!rascunho
    };
  };
  const salvar = (rascunho, enviar) => {
    const n = montar(rascunho);
    if (!n) return;
    if (enviar) n.status = 'Proposta enviada';
    const salvo = salvarNegociacao(n);
    editando = getNegociacao(salvo.id);
    const v = getVeiculo(n.veiculoId);
    if (!rascunho) {
      registrarJornada({ clienteId: n.clienteId, canal: 'Loja', loja: n.loja, tipo: 'negociacao', descricao: `${enviar ? 'Proposta enviada' : 'Negociação registrada'}: ${nomeVeiculo(v)} por ${fmt.moeda0(n.valorFinal)} (${n.pagamento}) — ${nomeVendedor(n.vendedorId)}. Status: ${n.status}.` });
      registrarAuditoria(n.clienteId, enviar ? 'Envio de proposta' : 'Edição');
      salvarCliente({ id: n.clienteId, ultimoContato: new Date().toISOString(), interesse: n.veiculoId });
    }
    if (enviar) {
      // Proposta/contraproposta visível na área do cliente
      const existente = getPropostas(x => x.clienteId === n.clienteId && x.veiculoId === n.veiculoId && !['Aceita', 'Recusada'].includes(x.status))[0];
      const evento = { data: new Date().toISOString(), autor: nomeVendedor(n.vendedorId), tipo: 'contraproposta', texto: `Proposta da loja: ${n.pagamento}${n.parcelas ? ` com entrada de ${fmt.moeda0(n.entrada)} em ${n.parcelas}x` : ''}${n.acessorios.length ? '. Inclui: ' + n.acessorios.join(', ') : ''}.`, valor: n.valorFinal };
      if (existente) salvarProposta({ id: existente.id, status: 'Contraproposta', timeline: [...existente.timeline, evento] });
      else salvarProposta({ clienteId: n.clienteId, veiculoId: n.veiculoId, vendedorId: n.vendedorId, loja: n.loja, valor: n.valorFinal, pagamento: n.pagamento, entrada: n.entrada, parcelas: n.parcelas, data: new Date().toISOString(), status: 'Contraproposta', timeline: [evento] });
      notificar(n.clienteId, `Você recebeu uma proposta para o ${nomeVeiculo(v)}: ${fmt.moeda0(n.valorFinal)}.`, 'pages/propostas.html');
    }
    toast(rascunho ? 'Rascunho salvo.' : enviar ? 'Proposta enviada ao cliente! Registro adicionado à linha do tempo.' : 'Negociação salva e adicionada à linha do tempo do cliente.');
    $('#ng-titulo').textContent = `Editando negociação #${salvo.id.slice(-6).toUpperCase()}`;
    history.replaceState(null, '', '?id=' + salvo.id + '#form');
    renderKanban();
  };
  form.addEventListener('submit', e => { e.preventDefault(); salvar(false, false); });
  $('#ng-rascunho').addEventListener('click', () => salvar(true, false));
  $('#ng-enviar').addEventListener('click', () => {
    const n = montar(false); if (!n) return;
    confirmar('Enviar proposta ao cliente', `O cliente receberá a proposta de <strong>${fmt.moeda0(n.valorFinal)}</strong> na área do cliente e poderá aceitá-la ou recusá-la.`, () => salvar(false, true), 'Enviar proposta');
  });
  $('#ng-cancelar').addEventListener('click', () => confirmar('Cancelar edição', 'As alterações não salvas serão descartadas.', () => {
    form.reset(); editando = null; preencherPadrao(); $('#ng-titulo').textContent = 'Nova negociação'; history.replaceState(null, '', location.pathname); calcular();
  }, 'Descartar', true));
  calcular();
  renderKanban();
  if (location.hash === '#kanban') setTimeout(() => $('#kanban')?.scrollIntoView({ behavior: 'smooth' }), 150);
}
function miniVeiculoNeg(v) { return `<span class="mini-veiculo"><img src="${imgVeiculo(v)}" alt=""><span><strong>${esc(nomeVeiculo(v))}</strong><small>${esc(v.versao)} · ${esc(nomeLoja(v.loja))}</small></span></span>`; }

/* ---------- Quadro kanban (arrastar e soltar + alternativa acessível) ---------- */
function renderKanban() {
  const alvo = $('#kanban-quadro');
  if (!alvo) return;
  const s = sessaoAtual();
  const escopo = $('#kanban-escopo')?.value || (s.perfil === 'vendedor' ? 'minhas' : 'todas');
  const destaque = params().get('status');
  const negs = getNegociacoes(n => escopo === 'todas' || (escopo === 'loja' ? n.loja === s.loja : n.vendedorId === s.id));
  alvo.innerHTML = CONFIG.STATUS_NEGOCIACAO.map(st => {
    const itens = negs.filter(n => n.status === st);
    return `<section class="kb-coluna ${destaque === st ? 'destaque' : ''}" data-status="${st}" aria-label="${st}: ${itens.length} negociações">
      <h3>${st} <span>${itens.length}</span></h3>
      <div class="kb-lista">${itens.map(n => { const c = getCliente(n.clienteId); const v = getVeiculo(n.veiculoId); return `<article class="kb-card" draggable="true" data-neg="${n.id}">
        <strong>${esc(c ? c.nome : '—')}</strong><small>${esc(nomeVeiculo(v))}</small>
        <span class="kb-valor">${fmt.moeda0(n.valorFinal)}${n.rascunho ? ' · <em>rascunho</em>' : ''}</span>
        <small>${esc(nomeVendedor(n.vendedorId))} · ${fmt.data(n.data)}</small>
        <div class="kb-acoes"><label class="sr-only" for="mv-${n.id}">Mover para</label><select id="mv-${n.id}" data-mover="${n.id}">${CONFIG.STATUS_NEGOCIACAO.map(x => `<option ${x === st ? 'selected' : ''}>${x}</option>`).join('')}</select>
        <a class="btn-icone" href="?id=${n.id}#form" aria-label="Editar negociação">${icone('pencil')}</a></div>
      </article>`; }).join('') || '<p class="kb-vazio">Arraste cards para cá</p>'}</div>
    </section>`;
  }).join('');
  icones();
  const mover = (id, st) => {
    const n = getNegociacao(id); if (!n || n.status === st) return;
    salvarNegociacao({ id, status: st });
    registrarJornada({ clienteId: n.clienteId, canal: 'Loja', loja: n.loja, tipo: 'negociacao', descricao: `Negociação do ${nomeVeiculo(getVeiculo(n.veiculoId))} movida para "${st}" por ${s.nome}.` });
    if (st === 'Venda fechada') { const vd = getVendedor(n.vendedorId); if (vd) salvarVendedor({ id: vd.id, vendasMes: vd.vendasMes + 1 }); salvarVeiculo({ id: n.veiculoId, status: 'Reservado' }); }
    toast(`Movido para "${st}".`);
    renderKanban();
  };
  $$('.kb-card', alvo).forEach(card => {
    card.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', card.dataset.neg); card.classList.add('arrastando'); });
    card.addEventListener('dragend', () => card.classList.remove('arrastando'));
  });
  $$('.kb-coluna', alvo).forEach(col => {
    col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('sobre'); });
    col.addEventListener('dragleave', () => col.classList.remove('sobre'));
    col.addEventListener('drop', e => { e.preventDefault(); col.classList.remove('sobre'); mover(e.dataTransfer.getData('text/plain'), col.dataset.status); });
  });
  $$('[data-mover]', alvo).forEach(sel => sel.addEventListener('change', () => mover(sel.dataset.mover, sel.value)));
}

document.addEventListener('DOMContentLoaded', () => {
  if (!sessaoAtual()) return;
  initNegociacao();
  $('#kanban-escopo')?.addEventListener('change', renderKanban);
  const s = sessaoAtual();
  if ($('#kanban-escopo') && s.perfil !== 'vendedor') $('#kanban-escopo').value = 'todas';
  renderKanban();
});
