/* =========================================================================
   auth.js — Autenticação SIMULADA (LocalStorage) e proteção de páginas
   Em produção, substituir login()/logout() por chamadas ao backend (token
   seguro, HTTPS). Nenhuma senha real deve ser armazenada no navegador.
   ========================================================================= */

/* Senha única dos acessos de demonstração (valor de teste, não é senha real) */
const SENHA_DEMO = 'demo123';
const ADMIN_DEMO = { id: 'a1', nome: 'Administrador Demo', email: 'admin@marca.demo', loja: 'l1' };
const PAINEL_PERFIL = { cliente: 'cliente.html', vendedor: 'vendedor.html', administrador: 'administrador.html' };

/* Hash NÃO criptográfico — apenas para não deixar o texto da senha de demo à vista. */
function hashDemo(t) { let h = 0; for (const ch of String(t)) h = (h * 31 + ch.charCodeAt(0)) | 0; return 'h' + h; }

function criarSessao(perfil, u) {
  DB.set('sessao', { perfil, id: u.id, nome: u.nome, loja: u.loja || u.lojaOrigem || null, inicio: new Date().toISOString() });
  // Favoritos feitos como visitante passam para a conta do cliente
  if (perfil === 'cliente') {
    const visit = DB.get('favoritos_visitante', []);
    if (visit.length) {
      const c = getCliente(u.id);
      salvarCliente({ id: u.id, favoritos: Array.from(new Set([...(c.favoritos || []), ...visit])) });
      DB.set('favoritos_visitante', []);
    }
  }
}

/**
 * Login demonstrativo.
 * @returns {{ok:boolean, erro?:string, perfil?:string}}
 */
function login(identificador, senha, perfil) {
  const id = String(identificador).trim().toLowerCase();
  const dig = id.replace(/\D/g, '');
  if (perfil === 'cliente') {
    const c = getClientes().find(x => x.email.toLowerCase() === id || (dig.length === 11 && x.cpf === dig));
    if (!c) return { ok: false, erro: 'Cliente não encontrado. Verifique o CPF/e-mail ou crie uma conta.' };
    const ok = c.senhaHash ? c.senhaHash === hashDemo(senha) : senha === SENHA_DEMO;
    if (!ok) return { ok: false, erro: 'Senha incorreta.' };
    criarSessao('cliente', c);
    return { ok: true, perfil: 'cliente' };
  }
  // Equipe: vendedores ou administrador
  if (id === ADMIN_DEMO.email) {
    if (senha !== SENHA_DEMO) return { ok: false, erro: 'Senha incorreta.' };
    criarSessao('administrador', ADMIN_DEMO);
    return { ok: true, perfil: 'administrador' };
  }
  const v = getVendedores().find(x => x.email.toLowerCase() === id);
  if (!v) return { ok: false, erro: 'Usuário da equipe não encontrado.' };
  if (!v.ativo) return { ok: false, erro: 'Acesso desativado. Procure o administrador.' };
  if (senha !== SENHA_DEMO) return { ok: false, erro: 'Senha incorreta.' };
  criarSessao('vendedor', v);
  return { ok: true, perfil: 'vendedor' };
}

/** Atalhos "Entrar como" da tela de login. */
function entrarComo(perfil) {
  if (perfil === 'cliente') criarSessao('cliente', getCliente('c1'));
  if (perfil === 'vendedor') criarSessao('vendedor', getVendedor('v1'));
  if (perfil === 'administrador') criarSessao('administrador', ADMIN_DEMO);
  irParaPainel(perfil);
}
function irParaPainel(perfil) {
  const destino = params().get('redirect');
  // Só aceita redirecionamento para páginas internas do próprio projeto
  if (destino && /^[a-z0-9-]+\.html(\?[\w=&%-]*)?$/i.test(destino)) location.href = pagina(destino);
  else location.href = pagina(PAINEL_PERFIL[perfil]);
}
function logout() {
  DB.remover('sessao');
  location.href = url('index.html');
}

/* ---------- Proteção das páginas internas ----------
   <body data-perfil="cliente"> ou data-perfil="vendedor,administrador" */
(function proteger() {
  const exigido = document.body && document.body.dataset.perfil;
  if (!exigido) return;
  const s = sessaoAtual();
  const permitidos = exigido.split(',');
  if (!s || !permitidos.includes(s.perfil)) {
    const atual = location.pathname.split('/').pop() + location.search;
    document.documentElement.classList.add('redirecionando');
    location.replace(pagina(`login.html?perfil=${permitidos[0] === 'administrador' ? 'vendedor' : permitidos[0]}&redirect=${encodeURIComponent(atual)}&motivo=${s ? 'perfil' : 'login'}`));
  }
})();

/* ---------- Tela de login ---------- */
function initLogin() {
  const form = $('#form-login');
  if (!form) return;
  const p = params();
  const ident = $('#login-id'), senha = $('#login-senha');
  if (p.get('perfil') === 'vendedor') $('#perfil-vendedor').checked = true;
  if (p.get('motivo') === 'login') toast('Faça login para acessar esta área.', 'info');
  if (p.get('motivo') === 'perfil') toast('Seu perfil não tem acesso a essa página.', 'aviso');

  $('#mostrar-senha').addEventListener('click', e => {
    const visivel = senha.type === 'text';
    senha.type = visivel ? 'password' : 'text';
    e.currentTarget.setAttribute('aria-pressed', !visivel);
    e.currentTarget.setAttribute('aria-label', visivel ? 'Mostrar senha' : 'Ocultar senha');
    e.currentTarget.innerHTML = icone(visivel ? 'eye' : 'eye-off');
    icones();
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const perfil = $('input[name=perfil]:checked', form).value;
    const v = ident.value.trim();
    let ok = true;
    const dig = v.replace(/\D/g, '');
    if (!v) ok = erroCampo(ident, 'Informe seu CPF ou e-mail.');
    else if (v.includes('@') ? !validarEmail(v) : (dig.length !== 11 || !validarCPF(dig))) ok = erroCampo(ident, v.includes('@') ? 'E-mail inválido.' : 'CPF inválido. Confira os 11 dígitos.');
    else erroCampo(ident, '');
    if (senha.value.length < 6) ok = erroCampo(senha, 'A senha deve ter pelo menos 6 caracteres.') && false;
    else erroCampo(senha, '');
    if (!ok) { $('[aria-invalid=true]', form).focus(); return; }
    const r = login(v, senha.value, perfil);
    if (!r.ok) { toast(r.erro, 'erro'); erroCampo(senha, r.erro); return; }
    toast('Login realizado!');
    irParaPainel(r.perfil);
  });

  $('#esqueci').addEventListener('click', () => modal({
    titulo: 'Recuperar senha',
    conteudo: `<p>Enviaremos um link de redefinição para o e-mail cadastrado (demonstração — nenhum e-mail é enviado).</p>
      <div class="campo"><label for="rec-email">E-mail</label><input id="rec-email" type="email" autocomplete="email"></div>`,
    acoes: [{ texto: 'Cancelar' }, { texto: 'Enviar link', classe: 'btn-primario', acao: m => {
      const i = $('#rec-email', m);
      if (!validarEmail(i.value)) { erroCampo(i, 'Informe um e-mail válido.'); return false; }
      toast('Se o e-mail estiver cadastrado, você receberá o link. (demonstração)');
    } }]
  }));

  $$('[data-entrar-como]').forEach(b => b.addEventListener('click', () => entrarComo(b.dataset.entrarComo)));
}

/* ---------- Tela de cadastro (somente clientes) ---------- */
function initCadastro() {
  const form = $('#form-cadastro');
  if (!form) return;
  mascararInputCPF($('#cad-cpf'));
  mascararInputTel($('#cad-tel'));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const f = id => $('#' + id, form);
    let ok = true;
    const check = (cond, el, msg) => { if (!erroCampo(el, cond ? '' : msg)) ok = false; };
    check(f('cad-nome').value.trim().split(' ').length >= 2, f('cad-nome'), 'Informe nome e sobrenome.');
    const cpf = f('cad-cpf').value.replace(/\D/g, '');
    check(validarCPF(cpf), f('cad-cpf'), 'CPF inválido.');
    if (validarCPF(cpf) && getClientes().some(c => c.cpf === cpf)) check(false, f('cad-cpf'), 'Já existe uma conta com este CPF.');
    check(validarEmail(f('cad-email').value), f('cad-email'), 'E-mail inválido.');
    check(f('cad-tel').value.replace(/\D/g, '').length >= 10, f('cad-tel'), 'Telefone inválido.');
    check(f('cad-senha').value.length >= 6, f('cad-senha'), 'Mínimo de 6 caracteres.');
    check(f('cad-senha2').value === f('cad-senha').value && f('cad-senha2').value, f('cad-senha2'), 'As senhas não conferem.');
    check(f('cad-termos').checked, f('cad-termos'), 'É preciso aceitar os termos para criar a conta.');
    if (!ok) { $('[aria-invalid=true]', form).focus(); return; }
    const c = salvarCliente({
      nome: f('cad-nome').value.trim(), cpf, email: f('cad-email').value.trim().toLowerCase(), telefone: f('cad-tel').value.replace(/\D/g, ''),
      nascimento: '', endereco: '', lojaOrigem: null, ultimoContato: new Date().toISOString(), interesse: null, favoritos: [], buscas: [],
      preferencias: { whatsapp: true, email: true, telefone: false },
      consentimentos: { ofertas: f('cad-ofertas').checked, pesquisa: false, compartilhamento: false },
      carroTroca: null, precosVistos: {}, senhaHash: hashDemo(f('cad-senha').value)
    });
    registrarJornada({ clienteId: c.id, canal: 'Site', loja: null, tipo: 'lead', descricao: 'Criou conta no site.' });
    criarSessao('cliente', c);
    toast('Conta criada com sucesso! Bem-vindo(a).');
    setTimeout(() => irParaPainel('cliente'), 600);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const carro = document.getElementById('auth-carro');
  if (carro) carro.src = carroSVG('esportivo', '#a3001a');
  initLogin(); initCadastro();
});
