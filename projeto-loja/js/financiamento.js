/* =========================================================================
   financiamento.js — Simulador de financiamento (ILUSTRATIVO)
   Não há integração real com bancos ou financeiras: os cálculos usam a
   Tabela Price com taxa fictícia definida em CONFIG.TAXA_MENSAL.
   ========================================================================= */
function initFinanciamento() {
  const form = $('#form-financ');
  if (!form) return;
  const p = params();
  const sel = $('#fi-veiculo'), valor = $('#fi-valor'), entrada = $('#fi-entrada'), prazo = $('#fi-prazo'), troca = $('#fi-troca'), valorTroca = $('#fi-valor-troca');
  sel.innerHTML = '<option value="">Outro valor (digitar)</option>' + getVeiculosVitrine().sort((a, b) => a.marca.localeCompare(b.marca)).map(v => `<option value="${v.id}">${esc(nomeVeiculo(v))} ${esc(v.versao)} — ${fmt.moeda0(v.preco)}</option>`).join('');
  prazo.innerHTML = CONFIG.PRAZOS.map(n => `<option value="${n}">${n} meses</option>`).join('');
  // Valores iniciais vindos da URL (home, página do veículo)
  const v0 = getVeiculo(p.get('veiculo'));
  if (v0) { sel.value = v0.id; valor.value = v0.preco; entrada.value = Math.round(v0.preco * 0.3); }
  else { valor.value = p.get('valor') || 150000; entrada.value = p.get('entrada') || 45000; }
  prazo.value = CONFIG.PRAZOS.includes(+p.get('prazo')) ? p.get('prazo') : 48;
  if (!$('#fi-prazo option:checked')) prazo.value = 48;

  let ultimo = null;
  const calcular = () => {
    const v = +valor.value || 0;
    const vt = troca.checked ? (+valorTroca.value || 0) : 0;
    const en = (+entrada.value || 0) + vt;
    const n = +prazo.value;
    $('#campo-troca').hidden = !troca.checked;
    let ok = erroCampo(valor, v >= 10000 ? '' : 'Informe um valor a partir de R$ 10.000.');
    ok = erroCampo(entrada, en < v ? '' : 'A entrada (com a troca) deve ser menor que o valor do veículo.') && ok;
    if (!ok) return null;
    const parc = calcParcela(v, en, n);
    const r = { valor: v, entrada: en, entradaDinheiro: +entrada.value || 0, troca: vt, prazo: n, parcela: parc, financiado: v - en, total: parc * n + en };
    $('#r-parcela').textContent = fmt.moeda(parc);
    $('#r-prazo').textContent = `em ${n}x`;
    $('#r-financiado').textContent = fmt.moeda(r.financiado);
    $('#r-entrada').textContent = fmt.moeda(en) + (vt ? ` (inclui troca de ${fmt.moeda0(vt)})` : '');
    $('#r-total').textContent = fmt.moeda(r.total);
    $('#r-juros').textContent = fmt.moeda(r.total - v);
    $('#r-taxa').textContent = `${(CONFIG.TAXA_MENSAL * 100).toFixed(2).replace('.', ',')}% a.m. (fictícia)`;
    ultimo = r;
    return r;
  };
  sel.addEventListener('change', () => { const v = getVeiculo(sel.value); if (v) { valor.value = v.preco; entrada.value = Math.round(v.preco * 0.3); } calcular(); });
  form.addEventListener('input', calcular);
  form.addEventListener('submit', e => e.preventDefault());

  // Salvar simulação na conta do cliente
  $('#fi-salvar').addEventListener('click', () => {
    const r = calcular(); if (!r) return;
    const s = sessaoAtual();
    if (!s || s.perfil !== 'cliente') { toast('Entre como cliente para salvar a simulação na sua conta.', 'info'); return; }
    const v = getVeiculo(sel.value);
    salvarSimulacao({ clienteId: s.id, veiculoId: v ? v.id : null, valor: r.valor, entrada: r.entrada, prazo: r.prazo, parcela: r.parcela, data: new Date().toISOString() });
    registrarJornada({ clienteId: s.id, canal: 'Site', loja: null, tipo: 'simulacao', descricao: `Simulou ${v ? nomeVeiculo(v) : 'financiamento de ' + fmt.moeda0(r.valor)} em ${r.prazo}x (parcela ${fmt.moeda(r.parcela)}).` });
    toast('Simulação salva em "Minhas simulações".');
  });

  // Enviar para um vendedor → cria uma proposta
  $('#fi-enviar').addEventListener('click', () => {
    const r = calcular(); if (!r) return;
    const v = getVeiculo(sel.value);
    if (!v) { toast('Escolha um veículo do estoque para enviar ao vendedor.', 'aviso'); sel.focus(); return; }
    const s = sessaoAtual();
    if (!s || s.perfil !== 'cliente') {
      modal({ titulo: 'Entre para enviar ao vendedor', conteudo: '<p>A simulação será anexada a uma proposta na sua conta, para o vendedor continuar de onde você parou — no site ou em qualquer loja.</p>',
        acoes: [{ texto: 'Criar conta', acao: () => { location.href = pagina('cadastro.html'); } }, { texto: 'Entrar', classe: 'btn-primario', acao: () => { location.href = pagina('login.html?redirect=' + encodeURIComponent(`financiamento.html?veiculo=${v.id}`)); } }] });
      return;
    }
    confirmar('Enviar simulação ao vendedor', `Criar uma proposta de <strong>${fmt.moeda0(r.valor)}</strong> para o ${esc(nomeVeiculo(v))}, financiado em ${r.prazo}x?`, () => {
      salvarSimulacao({ clienteId: s.id, veiculoId: v.id, valor: r.valor, entrada: r.entrada, prazo: r.prazo, parcela: r.parcela, data: new Date().toISOString() });
      enviarPropostaCliente(s.id, v, { valor: r.valor, pagamento: 'Financiamento', entrada: r.entrada, parcelas: r.prazo, mensagem: `Simulação: entrada ${fmt.moeda0(r.entrada)} + ${r.prazo}x de ${fmt.moeda(r.parcela)}.` });
      toast('Proposta criada e enviada ao vendedor!');
    }, 'Enviar');
  });
  calcular();
}
document.addEventListener('DOMContentLoaded', initFinanciamento);
