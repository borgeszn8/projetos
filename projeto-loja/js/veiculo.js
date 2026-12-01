/* =========================================================================
   veiculo.js — Página de detalhes do veículo
   Galeria com ampliação, seletor de cores, ficha técnica, itens de série,
   envio de proposta, favoritos, comparação e veículos semelhantes.
   ========================================================================= */

/** Modal "Tenho interesse / Enviar proposta" (exige conta de cliente). */
function abrirModalProposta(v) {
  const s = sessaoAtual();
  if (!s || s.perfil !== 'cliente') {
    modal({ titulo: 'Entre para enviar sua proposta', conteudo: `<p>Para acompanhar a negociação pela sua conta, entre ou crie uma conta gratuita. Também é possível falar agora com um vendedor pelo WhatsApp.</p>`,
      acoes: [
        { texto: 'Falar no WhatsApp', classe: 'btn-contorno', acao: () => { window.open(linkWhats(v), '_blank', 'noopener'); } },
        { texto: 'Criar conta', classe: 'btn-contorno', acao: () => { location.href = pagina('cadastro.html'); } },
        { texto: 'Entrar', classe: 'btn-primario', acao: () => { location.href = pagina('login.html?redirect=' + encodeURIComponent('veiculo.html?id=' + v.id)); } }
      ] });
    return;
  }
  modal({
    titulo: 'Enviar proposta', largo: true,
    conteudo: `<div class="mini-veiculo"><img src="${imgVeiculo(v)}" alt=""><div><strong>${esc(nomeVeiculo(v))}</strong><small>${esc(v.versao)} · ${fmt.moeda0(v.preco)}</small></div></div><br>
      <form class="form-grade" id="form-proposta" novalidate>
        <div class="campo"><label for="pr-valor">Valor proposto (R$)</label><input id="pr-valor" type="number" min="1000" step="500" value="${Math.round(v.preco * 0.96 / 500) * 500}"></div>
        <div class="campo"><label for="pr-pag">Forma de pagamento</label><select id="pr-pag"><option>À vista</option><option selected>Financiamento</option><option>Consórcio</option></select></div>
        <div class="campo"><label for="pr-ent">Entrada (R$)</label><input id="pr-ent" type="number" min="0" step="1000" value="${Math.round(v.preco * 0.4 / 1000) * 1000}"></div>
        <div class="campo"><label for="pr-parc">Parcelas</label><select id="pr-parc">${CONFIG.PRAZOS.map(p => `<option ${p === 48 ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
        <div class="campo inteiro"><label for="pr-msg">Mensagem para o vendedor (opcional)</label><textarea id="pr-msg" placeholder="Ex.: tenho um carro para dar na troca"></textarea></div>
        <label class="checkbox inteiro"><input type="checkbox" id="pr-lgpd"> Autorizo o contato da loja sobre esta proposta (LGPD).</label>
        <p class="aviso aviso-info inteiro">${icone('info')} Proposta demonstrativa: nenhum valor é cobrado e não há análise de crédito real.</p>
      </form>`,
    acoes: [{ texto: 'Cancelar' }, { texto: 'Enviar proposta', classe: 'btn-primario', acao: m => {
      const val = $('#pr-valor', m), lg = $('#pr-lgpd', m);
      let ok = erroCampo(val, +val.value >= v.preco * 0.5 ? '' : 'Informe um valor válido (mínimo 50% do preço).');
      ok = erroCampo(lg, lg.checked ? '' : 'É necessário autorizar o contato.') && ok;
      if (!ok) return false;
      const pag = $('#pr-pag', m).value;
      enviarPropostaCliente(s.id, v, { valor: +val.value, pagamento: pag, entrada: pag === 'Financiamento' ? +$('#pr-ent', m).value : 0, parcelas: pag === 'Financiamento' ? +$('#pr-parc', m).value : 0, mensagem: $('#pr-msg', m).value.trim() });
      toast('Proposta enviada! Acompanhe em "Minhas propostas".');
    } }]
  });
}
function linkWhats(v) {
  const txt = `Olá! Tenho interesse no ${v.marca} ${v.modelo} ${v.versao} ${v.anoModelo} (${fmt.moeda0(v.preco)}).`;
  return `https://wa.me/${CONFIG.WHATSAPP}?text=${encodeURIComponent(txt)}`;
}

function initVeiculo() {
  const raiz = $('#veiculo');
  if (!raiz) return;
  const v = getVeiculo(params().get('id')) || getVeiculosVitrine()[0];
  if (!v) { raiz.innerHTML = estadoVazio('Veículo não encontrado', 'Ele pode ter sido vendido.', `<a class="btn btn-primario" href="${pagina('catalogo.html')}">Ver catálogo</a>`); return; }
  registrarVisualizacao(v.id);
  document.title = `${v.marca} ${v.modelo} ${v.versao} | ${BRAND_NAME}`;
  let cor = v.cor;
  let idx = 0;
  const fotos = () => v.fotos && v.fotos.length && cor === v.cor ? v.fotos : [
    imgVeiculo(v, cor, { fundo: 'estudio' }), imgVeiculo(v, cor, { fundo: 'escuro' }), imgVeiculo(v, cor, { fundo: 'estudio', espelhar: true }),
    imgVeiculo(v, cor, { fundo: 'estudio', zoom: true }), imgVeiculo(v, cor, { fundo: 'escuro', espelhar: true })];
  const legendas = ['Lateral', 'Lateral — estúdio escuro', 'Lateral oposta', 'Detalhe dianteiro', 'Lateral oposta — estúdio escuro'];
  const loja = getLoja(v.loja);
  const fav = getFavoritos().includes(v.id), cmp = getComparar().includes(v.id);

  $('#v-trilha').innerHTML = `<li><a href="${url('index.html')}">Início</a></li><li><a href="${pagina('catalogo.html')}">Veículos</a></li><li><a href="${pagina('categoria.html?classe=' + v.classe)}">${nomeClasse(v.classe)}</a></li><li aria-current="page">${esc(v.modelo)}</li>`;
  raiz.innerHTML = `
  <div class="veiculo-grade">
    <div>
      <div class="galeria-principal">
        <img id="gal-img" src="" alt="">
        <div class="selos">${selosHTML(v)}</div>
        <button type="button" class="btn-icone gal-seta ant" aria-label="Foto anterior">${icone('chevron-left')}</button>
        <button type="button" class="btn-icone gal-seta prox" aria-label="Próxima foto">${icone('chevron-right')}</button>
        <button type="button" class="btn-icone gal-ampliar" aria-label="Ampliar foto em tela cheia">${icone('maximize-2')}</button>
        <span class="gal-contador" id="gal-cont" aria-live="polite"></span>
      </div>
      <div class="miniaturas" id="miniaturas" aria-label="Miniaturas da galeria"></div>
      <div class="resumo-specs">
        <div>${icone('gauge')}<small>Potência</small><b>${v.potencia} cv</b></div>
        <div>${icone('cog')}<small>Câmbio</small><b>${v.cambio}</b></div>
        <div>${icone(v.combustivel === 'Elétrico' ? 'battery-charging' : 'fuel')}<small>${v.combustivel === 'Elétrico' ? 'Autonomia' : 'Consumo'}</small><b>${esc(v.consumo.split('(')[0])}</b></div>
        <div>${icone('calendar')}<small>Ano/modelo</small><b>${v.ano}/${v.anoModelo}</b></div>
      </div>
    </div>
    <aside class="compra" aria-label="Preço e ações">
      <p class="cv-marca">${esc(v.marca)} · ${nomeClasse(v.classe)}</p>
      <h1>${esc(v.modelo)}</h1>
      <p class="versao">${esc(v.versao)} · ${v.ano}/${v.anoModelo}${v.condicao === 'seminovo' ? ' · ' + fmt.km(v.km) : ''}</p>
      ${v.precoAnterior ? `<p class="preco-ant">de <s>${fmt.moeda0(v.precoAnterior)}</s> por</p>` : `<p class="preco-ant">${v.condicao === 'novo' ? 'a partir de' : 'por'}</p>`}
      <p class="preco">${fmt.moeda0(v.preco)}</p>
      <p class="parcela">ou 48x de <strong>${fmt.moeda(parcelaPadrao(v.preco))}</strong> com 40% de entrada*</p>
      <div class="seletor-cores"><span class="rotulo">Cor: <span id="cor-nome">${cor}</span></span>
        <div class="lista" role="group" aria-label="Cores disponíveis">${v.cores.map(c => `<button type="button" data-cor="${c}" data-hex="${CORES_VEICULO[c]}" aria-pressed="${c === cor}" aria-label="Cor ${c}" title="${c}"></button>`).join('')}</div>
      </div>
      <div class="compra-acoes">
        <button type="button" class="btn btn-primario" id="btn-proposta">${icone('send')} Tenho interesse / Enviar proposta</button>
        <div class="linha">
          <a class="btn btn-escuro btn-sm" href="${pagina(`financiamento.html?veiculo=${v.id}`)}">${icone('calculator')} Simular</a>
          <a class="btn btn-contorno btn-sm" href="${pagina(`test-drive.html?veiculo=${v.id}`)}">${icone('calendar-check')} Test drive</a>
        </div>
        <div class="linha">
          <button type="button" class="btn btn-contorno btn-sm ${fav ? 'ativo' : ''}" data-fav="${v.id}" aria-pressed="${fav}">${icone('heart')} Favoritar</button>
          <button type="button" class="btn btn-contorno btn-sm ${cmp ? 'ativo' : ''}" data-comparar="${v.id}" aria-pressed="${cmp}">${icone('git-compare')} ${cmp ? 'Comparando' : 'Comparar'}</button>
        </div>
        <a class="btn btn-whats" href="${linkWhats(v)}" target="_blank" rel="noopener">${icone('message-circle')} Falar no WhatsApp <small class="pendente">(nº em definição)</small></a>
      </div>
      <div class="loja-veiculo">${icone('map-pin')}<div><strong>${esc(loja ? loja.nome : '—')}</strong><br><span>${esc(loja ? loja.endereco : '')}</span></div></div>
      <p class="rod-legal-mini">*Simulação ilustrativa com taxa fictícia de ${(CONFIG.TAXA_MENSAL * 100).toFixed(2).replace('.', ',')}% a.m. Não é proposta de crédito.</p>
    </aside>
  </div>

  <section class="bloco-detalhe" aria-labelledby="t-ficha">
    <h2 id="t-ficha">Ficha técnica</h2>
    <dl class="ficha">
      ${[['Motor', v.motor], ['Potência', v.potencia + ' cv'], ['Torque', v.torque], ['Câmbio', v.cambio], ['Tração', v.tracao], [v.combustivel === 'Elétrico' ? 'Autonomia' : 'Consumo', v.consumo], ['Combustível', v.combustivel], ['Porta-malas', v.portaMalas + ' litros'], ['Portas', v.portas], ['Lugares', v.lugares]].map(([k, val]) => `<div><dt>${k}</dt><dd>${esc(val)}</dd></div>`).join('')}
    </dl>
  </section>

  <section class="bloco-detalhe" aria-labelledby="t-itens">
    <h2 id="t-itens">Itens e equipamentos</h2>
    <div class="abas" role="tablist" aria-label="Itens do veículo" id="abas-itens">
      <button type="button" role="tab" class="aba ativo" aria-selected="true" aria-controls="tab-serie" id="b-serie">Itens de série</button>
      <button type="button" role="tab" class="aba" aria-selected="false" tabindex="-1" aria-controls="tab-opc" id="b-opc">Opcionais</button>
    </div>
    <div class="painel-abas">
      <div role="tabpanel" id="tab-serie" aria-labelledby="b-serie"><ul class="lista-check">${v.itensSerie.map(i => `<li>${icone('check')}${esc(i)}</li>`).join('')}</ul></div>
      <div role="tabpanel" id="tab-opc" aria-labelledby="b-opc" hidden><ul class="lista-check">${v.opcionais.map(i => `<li>${icone('plus')}${esc(i)}</li>`).join('')}</ul></div>
    </div>
  </section>

  ${v.condicao === 'seminovo' ? `<section class="bloco-detalhe" aria-labelledby="t-semi">
    <h2 id="t-semi">Histórico do seminovo</h2>
    <div class="laudo">
      <div class="card"><h3>${icone('gauge')} Quilometragem</h3><p>${fmt.km(v.km)}</p><p class="ajuda">Cor: ${esc(v.cor)} · Final de placa: ${esc(v.placaFinal || '—')}</p></div>
      <div class="card"><h3>${icone('wrench')} Revisões</h3><ul>${(v.revisoes || []).map(r => `<li>${fmt.km(r.km)} — ${esc(r.local)}</li>`).join('') || '<li>Sem registros</li>'}</ul></div>
      <div class="card"><h3>${icone('shield-check')} Laudo cautelar</h3><p>${esc(v.laudo || '—')}</p></div>
    </div></section>` : ''}

  <section class="bloco-detalhe" aria-labelledby="t-sem">
    <div class="secao-topo"><h2 id="t-sem" class="titulo-secao">Veículos semelhantes</h2><a class="btn btn-primario btn-sm" href="${pagina('categoria.html?classe=' + v.classe)}">Ver todos</a></div>
    <div class="grade-cards" id="semelhantes"></div>
  </section>`;

  /* ----- Galeria ----- */
  const img = $('#gal-img');
  const desenharGaleria = () => {
    const f = fotos();
    idx = (idx + f.length) % f.length;
    img.src = f[idx];
    img.alt = `${v.marca} ${v.modelo} na cor ${cor} — ${legendas[idx] || 'foto ' + (idx + 1)}`;
    $('#gal-cont').textContent = `${idx + 1} / ${f.length}`;
    $('#miniaturas').innerHTML = f.map((src, i) => `<button type="button" aria-label="Ver foto ${i + 1}: ${legendas[i] || ''}" aria-current="${i === idx}" data-i="${i}"><img src="${src}" alt=""></button>`).join('');
  };
  $('.gal-seta.ant', raiz).addEventListener('click', () => { idx--; desenharGaleria(); });
  $('.gal-seta.prox', raiz).addEventListener('click', () => { idx++; desenharGaleria(); });
  $('#miniaturas').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { idx = +b.dataset.i; desenharGaleria(); } });
  const abrirLightbox = () => {
    const anterior = document.activeElement;
    const lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Galeria em tela cheia');
    lb.innerHTML = `<img alt=""><button type="button" class="btn-icone lb-fechar" aria-label="Fechar galeria">${icone('x')}</button>
      <button type="button" class="btn-icone lb-ant" aria-label="Foto anterior">${icone('chevron-left')}</button><button type="button" class="btn-icone lb-prox" aria-label="Próxima foto">${icone('chevron-right')}</button><p class="lb-legenda" aria-live="polite"></p>`;
    document.body.appendChild(lb); document.body.classList.add('sem-rolagem'); icones();
    const upd = () => { const f = fotos(); idx = (idx + f.length) % f.length; $('img', lb).src = f[idx]; $('img', lb).alt = img.alt; $('.lb-legenda', lb).textContent = `${idx + 1} / ${f.length} — ${legendas[idx] || ''}`; desenharGaleria(); };
    const fechar = () => { lb.remove(); document.body.classList.remove('sem-rolagem'); document.removeEventListener('keydown', tecla); anterior && anterior.focus(); };
    const tecla = e => { if (e.key === 'Escape') fechar(); if (e.key === 'ArrowLeft') { idx--; upd(); } if (e.key === 'ArrowRight') { idx++; upd(); } };
    document.addEventListener('keydown', tecla);
    $('.lb-fechar', lb).addEventListener('click', fechar);
    $('.lb-ant', lb).addEventListener('click', () => { idx--; upd(); });
    $('.lb-prox', lb).addEventListener('click', () => { idx++; upd(); });
    lb.addEventListener('click', e => { if (e.target === lb) fechar(); });
    upd(); $('.lb-fechar', lb).focus();
  };
  img.addEventListener('click', abrirLightbox);
  $('.gal-ampliar', raiz).addEventListener('click', abrirLightbox);
  // Teclado na galeria
  $('.galeria-principal', raiz).addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { idx--; desenharGaleria(); } if (e.key === 'ArrowRight') { idx++; desenharGaleria(); } });

  /* ----- Seletor de cores (troca a foto) ----- */
  $$('.seletor-cores button', raiz).forEach(b => {
    b.style.setProperty('--cor', b.dataset.hex);
    b.addEventListener('click', () => {
      cor = b.dataset.cor;
      $$('.seletor-cores button', raiz).forEach(x => x.setAttribute('aria-pressed', x === b));
      $('#cor-nome').textContent = cor;
      desenharGaleria();
    });
  });

  ativarAbas($('#abas-itens'));
  $('#btn-proposta').addEventListener('click', () => abrirModalProposta(v));
  if (params().get('acao') === 'proposta') abrirModalProposta(v);

  /* ----- Semelhantes: mesma classe ou faixa de preço próxima ----- */
  const sem = getVeiculosVitrine().filter(x => x.id !== v.id)
    .sort((a, b) => ((b.classe === v.classe) - (a.classe === v.classe)) || Math.abs(a.preco - v.preco) - Math.abs(b.preco - v.preco)).slice(0, 4);
  $('#semelhantes').innerHTML = sem.map(x => cardVeiculo(x)).join('');

  // Registro de jornada: cliente logado visualizou o veículo
  const s = sessaoAtual();
  if (s && s.perfil === 'cliente') salvarCliente({ id: s.id, ultimoContato: new Date().toISOString() });

  desenharGaleria();
  icones();
}

document.addEventListener('DOMContentLoaded', initVeiculo);
