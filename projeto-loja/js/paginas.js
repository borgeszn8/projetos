/* =========================================================================
   paginas.js — Páginas públicas de formulário
   Test drive, "Vender meu carro" (avaliação fictícia), lojas e contato.
   ========================================================================= */

const HORARIOS = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

/* ---------- Agendamento de test drive ---------- */
function initTestDrive() {
  const form = $('#form-td');
  if (!form) return;
  const p = params();
  const selV = $('#td-veiculo'), selL = $('#td-loja'), data = $('#td-data');
  selV.innerHTML = '<option value="">Escolha o veículo</option>' + getVeiculosVitrine().map(v => `<option value="${v.id}">${esc(nomeVeiculo(v))} ${esc(v.versao)}</option>`).join('');
  selL.innerHTML = getLojas().map(l => `<option value="${l.id}">${esc(l.nome)} — ${esc(l.endereco)}</option>`).join('');
  if (p.get('veiculo')) selV.value = p.get('veiculo');
  if (p.get('loja')) selL.value = p.get('loja');
  const amanha = new Date(); amanha.setDate(amanha.getDate() + 1);
  data.min = dataLocal(amanha);
  data.value = data.min;
  const s = sessaoAtual();
  if (s && s.perfil === 'cliente') {
    const c = getCliente(s.id);
    $('#td-nome').value = c.nome; $('#td-email').value = c.email; $('#td-tel').value = fmt.tel(c.telefone);
  }
  mascararInputTel($('#td-tel'));

  const atualizar = () => {
    const v = getVeiculo(selV.value);
    if (v && v.loja && !p.get('loja') && selL.dataset.manual !== '1') selL.value = v.loja;
    $('#td-preview').innerHTML = v ? `<img src="${imgVeiculo(v)}" alt="${esc(nomeVeiculo(v))}"><p><strong>${esc(nomeVeiculo(v))}</strong><br>${esc(v.versao)} · ${fmt.moeda0(v.preco)}</p>` : '<p>Selecione um veículo para ver o resumo.</p>';
    // Horários ocupados (fictício): já agendados para a mesma loja e data
    const ocupados = getTestDrives(t => t.loja === selL.value && dataLocal(t.data) === data.value && t.status === 'Agendado').map(t => fmt.hora(t.data));
    const diaSemana = new Date(data.value + 'T12:00').getDay();
    $('#td-horarios').innerHTML = HORARIOS.map(h => {
      const indisponivel = ocupados.includes(h) || diaSemana === 0 || (diaSemana === 6 && h > '13:00');
      return `<label><input type="radio" name="hora" value="${h}" ${indisponivel ? 'disabled' : ''}><span>${h}</span></label>`;
    }).join('');
    $('#td-domingo').hidden = diaSemana !== 0;
    $('#td-r-loja').textContent = nomeLoja(selL.value);
    $('#td-r-data').textContent = data.value ? fmt.data(data.value + 'T12:00') : '—';
  };
  selV.addEventListener('change', atualizar);
  selL.addEventListener('change', () => { selL.dataset.manual = '1'; atualizar(); });
  data.addEventListener('change', atualizar);
  form.addEventListener('change', e => { if (e.target.name === 'hora') $('#td-r-hora').textContent = e.target.value; });

  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    const chk = (cond, el, msg) => { if (!erroCampo(el, cond ? '' : msg)) ok = false; };
    chk(selV.value, selV, 'Escolha um veículo.');
    chk(data.value && data.value >= data.min, data, 'Escolha uma data a partir de amanhã.');
    const hora = $('input[name=hora]:checked', form);
    chk(hora, $('#td-horarios'), 'Escolha um horário disponível.');
    chk($('#td-nome').value.trim().length > 3, $('#td-nome'), 'Informe seu nome.');
    chk(validarEmail($('#td-email').value), $('#td-email'), 'E-mail inválido.');
    chk($('#td-tel').value.replace(/\D/g, '').length >= 10, $('#td-tel'), 'Telefone inválido.');
    chk($('#td-lgpd').checked, $('#td-lgpd'), 'Autorize o contato para confirmar o agendamento.');
    if (!ok) { ($('[aria-invalid=true]', form) || form).focus(); return; }
    const v = getVeiculo(selV.value);
    const vend = vendedorDaLoja(selL.value);
    const quando = new Date(`${data.value}T${hora.value}:00`).toISOString();
    const confirmarAgendamento = () => {
      if (s && s.perfil === 'cliente') {
        salvarTestDrive({ clienteId: s.id, veiculoId: v.id, loja: selL.value, vendedorId: vend.id, data: quando, status: 'Agendado' });
        registrarJornada({ clienteId: s.id, canal: 'Site', loja: selL.value, tipo: 'testdrive', descricao: `Agendou test drive do ${nomeVeiculo(v)} para ${fmt.dataHora(quando)}.` });
        notificar(s.id, `Test drive do ${nomeVeiculo(v)} confirmado para ${fmt.dataHora(quando)}.`, 'pages/meus-test-drives.html');
      }
      notificar(vend.id, `Novo test drive: ${$('#td-nome').value.trim()} — ${nomeVeiculo(v)} em ${fmt.dataHora(quando)}.`, 'pages/agenda.html');
      modal({ titulo: 'Test drive agendado!', conteudo: `<p>${icone('calendar-check')} <strong>${esc(nomeVeiculo(v))}</strong><br>${fmt.dataHora(quando)} · ${esc(nomeLoja(selL.value))}<br>Consultor(a): ${esc(vend.nome)}</p>
        <p>Você receberá a confirmação por e-mail e WhatsApp (demonstração — nenhuma mensagem é enviada).</p>${s && s.perfil === 'cliente' ? '' : '<p class="aviso aviso-info">Crie uma conta para acompanhar seus agendamentos na área do cliente.</p>'}`,
        acoes: [{ texto: s && s.perfil === 'cliente' ? 'Ver meus test drives' : 'Voltar ao início', classe: 'btn-primario', acao: () => { location.href = s && s.perfil === 'cliente' ? pagina('meus-test-drives.html') : url('index.html'); } }] });
      form.reset(); data.value = data.min; atualizar();
    };
    confirmar('Confirmar agendamento', `Test drive do <strong>${esc(nomeVeiculo(v))}</strong> em ${fmt.dataHora(quando)}, na ${esc(nomeLoja(selL.value))}. Confirmar?`, confirmarAgendamento, 'Confirmar');
  });
  atualizar();
}

/* ---------- Vender meu carro (avaliação fictícia) ---------- */
function initVenderCarro() {
  const form = $('#form-venda');
  if (!form) return;
  const ano = $('#vd-ano');
  const atual = new Date().getFullYear();
  ano.innerHTML = Array.from({ length: 16 }, (_, i) => `<option>${atual - i}</option>`).join('');
  // Fotos simuladas: alterna estado sem enviar arquivos
  $('#fotos-sim').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    b.classList.toggle('ok');
    b.setAttribute('aria-pressed', b.classList.contains('ok'));
    b.innerHTML = b.classList.contains('ok') ? `${icone('check')}<span>${b.dataset.rotulo}</span>` : `${icone('camera')}<span>${b.dataset.rotulo}</span>`;
    icones();
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    const chk = (cond, el, msg) => { if (!erroCampo(el, cond ? '' : msg)) ok = false; };
    chk($('#vd-marca').value.trim(), $('#vd-marca'), 'Informe a marca.');
    chk($('#vd-modelo').value.trim(), $('#vd-modelo'), 'Informe o modelo.');
    chk(+$('#vd-km').value >= 0 && $('#vd-km').value !== '', $('#vd-km'), 'Informe a quilometragem.');
    if (!ok) { $('[aria-invalid=true]', form).focus(); return; }
    // Fórmula fictícia: base por idade, km e estado (NÃO é tabela FIPE)
    const idade = atual - +ano.value;
    const base = 135000 * Math.pow(0.88, idade);
    const fatorKm = Math.max(0.6, 1 - (+$('#vd-km').value / 250000));
    const fatorEstado = { 'Excelente': 1.05, 'Bom': 0.97, 'Regular': 0.85, 'Precisa de reparos': 0.7 }[$('#vd-estado').value];
    const fotos = $$('#fotos-sim .ok').length;
    const valor = Math.round(base * fatorKm * fatorEstado / 500) * 500;
    $('#vd-resultado').hidden = false;
    $('#vd-valor').textContent = `${fmt.moeda0(valor * 0.93)} a ${fmt.moeda0(valor * 1.05)}`;
    $('#vd-desc').textContent = `${$('#vd-marca').value} ${$('#vd-modelo').value} ${ano.value} · ${fmt.km($('#vd-km').value)} · estado ${$('#vd-estado').value.toLowerCase()} · ${fotos} foto(s) simuladas.`;
    const s = sessaoAtual();
    const av = salvarAvaliacao({ marca: $('#vd-marca').value, modelo: $('#vd-modelo').value, ano: +ano.value, km: +$('#vd-km').value, estado: $('#vd-estado').value, valor, data: new Date().toISOString(), clienteId: s && s.perfil === 'cliente' ? s.id : null });
    if (s && s.perfil === 'cliente') {
      salvarCliente({ id: s.id, carroTroca: { marca: av.marca, modelo: av.modelo, ano: av.ano, km: av.km, estado: av.estado, valor } });
      registrarJornada({ clienteId: s.id, canal: 'Site', loja: null, tipo: 'simulacao', descricao: `Avaliou o usado ${av.marca} ${av.modelo} ${av.ano} (estimativa ${fmt.moeda0(valor)}).` });
    }
    $('#vd-resultado').scrollIntoView({ behavior: 'smooth', block: 'center' });
    toast('Avaliação estimada gerada (valor fictício).');
  });
}

/* ---------- Lojas ---------- */
function initLojas() {
  const alvo = $('#lista-lojas');
  if (!alvo) return;
  alvo.innerHTML = getLojas().map(cardLoja).join('');
  icones(); revelarAoRolar();
}

/* ---------- Contato ---------- */
function initContato() {
  const form = $('#form-contato');
  if (!form) return;
  $('#ct-loja').innerHTML = '<option value="">Qualquer loja</option>' + getLojas().map(l => `<option value="${l.id}">${esc(l.nome)}</option>`).join('');
  mascararInputTel($('#ct-tel'));
  const s = sessaoAtual();
  if (s && s.perfil === 'cliente') { const c = getCliente(s.id); $('#ct-nome').value = c.nome; $('#ct-email').value = c.email; }
  $('#ct-whats').href = `https://wa.me/${CONFIG.WHATSAPP}`;
  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    const chk = (cond, el, msg) => { if (!erroCampo(el, cond ? '' : msg)) ok = false; };
    chk($('#ct-nome').value.trim().length > 2, $('#ct-nome'), 'Informe seu nome.');
    chk(validarEmail($('#ct-email').value), $('#ct-email'), 'E-mail inválido.');
    chk($('#ct-msg').value.trim().length >= 10, $('#ct-msg'), 'Escreva uma mensagem com pelo menos 10 caracteres.');
    chk($('#ct-lgpd').checked, $('#ct-lgpd'), 'Autorize o contato para enviarmos a resposta.');
    if (!ok) { $('[aria-invalid=true]', form).focus(); return; }
    salvarContato({ assunto: $('#ct-assunto').value, loja: $('#ct-loja').value, data: new Date().toISOString() }); // dados pessoais NÃO são persistidos
    if (s && s.perfil === 'cliente') registrarJornada({ clienteId: s.id, canal: 'WhatsApp', loja: $('#ct-loja').value || null, tipo: 'contato', descricao: `Enviou mensagem: ${$('#ct-assunto').value}.` });
    form.reset();
    toast('Mensagem enviada! Responderemos em até 1 dia útil. (demonstração)');
  });
}

document.addEventListener('DOMContentLoaded', () => { initTestDrive(); initVenderCarro(); initLojas(); initContato(); });
