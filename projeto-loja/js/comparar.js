/* =========================================================================
   comparar.js — Comparador de até 3 veículos lado a lado
   A seleção fica salva no LocalStorage (getComparar/toggleComparar).
   A melhor especificação de cada linha recebe destaque visual.
   ========================================================================= */

/* Linhas da comparação: [rótulo, função de valor exibido, função numérica, melhor = 'max'|'min'] */
const LINHAS_COMPARACAO = [
  ['Preço', v => fmt.moeda0(v.preco), v => v.preco, 'min'],
  ['Parcela estimada (48x)', v => fmt.moeda0(parcelaPadrao(v.preco)), v => parcelaPadrao(v.preco), 'min'],
  ['Condição', v => v.condicao === 'novo' ? 'Novo' : `Seminovo · ${fmt.km(v.km)}`],
  ['Ano/modelo', v => `${v.ano}/${v.anoModelo}`, v => v.anoModelo, 'max'],
  ['Classe', v => nomeClasse(v.classe)],
  ['Motor', v => v.motor],
  ['Potência', v => v.potencia + ' cv', v => v.potencia, 'max'],
  ['Torque', v => v.torque, v => parseFloat(String(v.torque).replace(',', '.')), 'max'],
  ['Câmbio', v => v.cambio],
  ['Tração', v => v.tracao],
  ['Combustível', v => v.combustivel],
  ['Consumo / autonomia', v => v.consumo],
  ['Porta-malas', v => v.portaMalas + ' L', v => v.portaMalas, 'max'],
  ['Lugares', v => v.lugares, v => v.lugares, 'max'],
  ['Itens de série', v => `<ul class="lista-itens">${v.itensSerie.slice(0, 6).map(i => `<li>${esc(i)}</li>`).join('')}</ul>`, v => v.itensSerie.length, 'max']
];

function initComparar() {
  const alvo = $('#comparador');
  if (!alvo) return;
  const render = () => {
    const vs = getComparar().map(getVeiculo).filter(Boolean);
    $('#cmp-qtd').textContent = `${vs.length} de 3 veículos selecionados`;
    if (!vs.length) {
      alvo.innerHTML = estadoVazio('Nenhum veículo para comparar', 'Adicione até 3 veículos usando o botão “Comparar” nos cards do catálogo ou escolha abaixo.',
        `<a class="btn btn-primario" href="${pagina('catalogo.html')}">Ir para o catálogo</a>`) + seletorHTML(vs);
      ligarSeletor(); icones(); return;
    }
    const colunas = [...vs, ...Array(3 - vs.length).fill(null)];
    alvo.innerHTML = `<div class="comparador"><table class="tabela-comparar">
      <caption class="sr-only">Comparação de veículos</caption>
      <thead><tr><td></td>${colunas.map(v => v ? `<th scope="col"><div class="cmp-cab">
        <img src="${imgVeiculo(v)}" alt="${esc(nomeVeiculo(v))}">
        <button type="button" class="btn-icone" data-comparar="${v.id}" aria-label="Remover ${esc(nomeVeiculo(v))} da comparação">${icone('x')}</button>
        <h3>${esc(nomeVeiculo(v))}</h3><small>${esc(v.versao)}</small>
        <a class="btn btn-primario btn-sm" href="${pagina('veiculo.html?id=' + v.id)}">Ver detalhes</a></div></th>`
        : `<th scope="col"><div class="cmp-vaga">${icone('plus-circle')}<span>Adicionar veículo</span>${seletorHTML(vs, true)}</div></th>`).join('')}</tr></thead>
      <tbody>${LINHAS_COMPARACAO.map(([rot, exib, num, melhor]) => {
        let idxMelhor = -1;
        if (num && vs.length > 1) {
          const vals = vs.map(num);
          const alvoVal = melhor === 'max' ? Math.max(...vals) : Math.min(...vals);
          if (vals.filter(x => x === alvoVal).length === 1) idxMelhor = vals.indexOf(alvoVal);
        }
        return `<tr><th scope="row">${rot}</th>${colunas.map((v, i) => `<td class="${i === idxMelhor ? 'melhor' : ''}">${v ? (rot === 'Itens de série' ? exib(v) : esc(exib(v))) : '—'}</td>`).join('')}</tr>`;
      }).join('')}</tbody></table></div>`;
    ligarSeletor();
    icones();
  };
  const seletorHTML = (vs, compacto) => {
    const ids = vs.map(v => v.id);
    const sid = 'sel-' + uid('');
    const opcoes = getVeiculosVitrine().filter(v => !ids.includes(v.id));
    return `<div class="${compacto ? '' : 'carregar-mais-wrap'}"><label class="sr-only" for="${sid}">Escolher veículo</label>
      <select data-add-cmp id="${sid}"><option value="">Escolher veículo…</option>${opcoes.map(v => `<option value="${v.id}">${esc(nomeVeiculo(v))} — ${esc(v.versao)}</option>`).join('')}</select></div>`;
  };
  const ligarSeletor = () => $$('[data-add-cmp]', alvo).forEach(s => s.addEventListener('change', () => {
    if (!s.value) return;
    toggleComparar(s.value);
    render();
    toast('Veículo adicionado à comparação.');
  }));
  $('#cmp-limpar').addEventListener('click', () => { limparComparar(); render(); toast('Comparação limpa.', 'info'); });
  document.addEventListener('comparar-alterado', render);
  render();
}

document.addEventListener('DOMContentLoaded', initComparar);
