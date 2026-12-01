/* =========================================================================
   dados.js — Camada de dados de demonstração (LocalStorage)
   -------------------------------------------------------------------------
   Todo acesso a dados passa pelas funções deste arquivo (getVeiculos(),
   salvarProposta() etc.). Na integração com o backend basta trocar a
   implementação destas funções por chamadas à API, sem mexer nas telas.

   IMPORTANTE: todos os dados são FICTÍCIOS. Não armazene dados reais de
   clientes nem de pagamento no LocalStorage.
   ========================================================================= */

/* ---------- Armazenamento seguro (try/catch: modo privado pode bloquear) ---------- */
const DB = {
  prefixo: 'loja_',
  memoria: {}, // fallback quando o LocalStorage não está disponível
  get(nome, padrao = []) {
    try {
      const v = localStorage.getItem(this.prefixo + nome);
      return v !== null ? JSON.parse(v) : padrao;
    } catch (e) {
      return this.memoria[nome] !== undefined ? this.memoria[nome] : padrao;
    }
  },
  set(nome, valor) {
    this.memoria[nome] = valor;
    try { localStorage.setItem(this.prefixo + nome, JSON.stringify(valor)); } catch (e) { /* sem persistência */ }
  },
  remover(nome) {
    delete this.memoria[nome];
    try { localStorage.removeItem(this.prefixo + nome); } catch (e) { /* ignore */ }
  }
};

/* ---------- Utilitários de data relativos a "hoje" (demo sempre atual) ---------- */
function dia(offset = 0, hora = '10:00') {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const [h, m] = hora.split(':');
  d.setHours(+h, +m, 0, 0);
  return d.toISOString();
}
function uid(prefixo = 'id') {
  return prefixo + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/* ---------- Gera CPF fictício com dígitos verificadores válidos ---------- */
function gerarCPF(base9) {
  const n = base9.split('').map(Number);
  const dv = (arr, peso) => {
    const s = arr.reduce((acc, d, i) => acc + d * (peso - i), 0);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  n.push(dv(n, 10));
  n.push(dv(n, 11));
  return n.join('');
}

/* ---------- Paleta de cores dos veículos (usada no seletor de cores) ---------- */
const CORES_VEICULO = {
  'Preto': '#17181a', 'Branco': '#e9e9e6', 'Prata': '#a7abb0', 'Cinza': '#5b6066',
  'Vermelho': '#a3001a', 'Azul': '#1d3a6b', 'Verde': '#2e4b39', 'Bege': '#b9a888'
};

const SERIE_BASE = ['Ar-condicionado digital', 'Central multimídia com Android Auto e Apple CarPlay', 'Controle de estabilidade e tração', '6 airbags', 'Sensor de estacionamento traseiro', 'Câmera de ré', 'Faróis em LED', 'Partida sem chave'];
const OPCIONAIS_BASE = ['Teto solar panorâmico', 'Pintura metálica', 'Pacote ADAS (frenagem autônoma, piloto adaptativo)', 'Rodas de liga leve aro 19"', 'Som premium'];

/* Fábrica de veículo com valores padrão */
function V(o) {
  return Object.assign({
    condicao: 'novo', km: 0, portas: 4, lugares: 5, status: 'Disponível', selos: [],
    cores: ['Preto', 'Branco', 'Prata', 'Cinza'], itensSerie: SERIE_BASE, opcionais: OPCIONAIS_BASE,
    fotos: [], // URLs das fotos oficiais — (AINDA EM DEFINIÇÃO). Vazio = placeholder gerado.
    views: 100, favs: 10, diasEstoque: 20, destaque: false
  }, o, { anoModelo: o.anoModelo || o.ano });
}

/* ---------- Dados iniciais ---------- */
function dadosIniciais() {
  const lojas = [
    { id: 'l1', nome: 'Loja Centro', tipo: 'Showroom', endereco: 'Av. Exemplo, 1000 — Centro', cidade: 'Cidade/UF', telefone: '(00) 0000-0001', horario: 'Seg a Sex 9h–19h · Sáb 9h–14h', obs: 'Endereço AINDA EM DEFINIÇÃO' },
    { id: 'l2', nome: 'Loja Zona Sul', tipo: 'Showroom', endereco: 'Rua Modelo, 250 — Zona Sul', cidade: 'Cidade/UF', telefone: '(00) 0000-0002', horario: 'Seg a Sex 9h–19h · Sáb 9h–16h', obs: 'Endereço AINDA EM DEFINIÇÃO' },
    { id: 'l3', nome: 'Seminovos Norte', tipo: 'Seminovos', endereco: 'Rod. Fictícia, km 12 — Zona Norte', cidade: 'Cidade/UF', telefone: '(00) 0000-0003', horario: 'Seg a Sáb 8h–18h', obs: 'Endereço AINDA EM DEFINIÇÃO' }
  ];

  const veiculos = [
    // SUV
    V({ id: 'vc1', marca: 'Toyota', modelo: 'Corolla Cross', versao: 'XRX Hybrid', classe: 'suv', ano: 2027, preco: 199990, combustivel: 'Híbrido', cambio: 'CVT', cor: 'Branco', motor: '1.8 híbrido', potencia: 122, torque: '14,5 kgfm', tracao: 'Dianteira', consumo: '17,8 km/l (cidade)', portaMalas: 440, loja: 'l1', selos: ['lancamento'], destaque: true, views: 840, favs: 96, diasEstoque: 6 }),
    V({ id: 'vc2', marca: 'Jeep', modelo: 'Compass', versao: 'Limited T270', classe: 'suv', ano: 2026, preco: 219990, combustivel: 'Flex', cambio: 'Automático', cor: 'Cinza', motor: '1.3 turbo', potencia: 185, torque: '27,5 kgfm', tracao: 'Dianteira', consumo: '10,9 km/l (cidade)', portaMalas: 410, loja: 'l1', destaque: true, views: 1210, favs: 154, diasEstoque: 18 }),
    V({ id: 'vc3', marca: 'Hyundai', modelo: 'Creta', versao: 'Ultimate 1.0 Turbo', classe: 'suv', condicao: 'seminovo', ano: 2025, km: 28000, preco: 139900, combustivel: 'Flex', cambio: 'Automático', cor: 'Azul', motor: '1.0 turbo', potencia: 120, torque: '17,5 kgfm', tracao: 'Dianteira', consumo: '11,4 km/l (cidade)', portaMalas: 422, loja: 'l3', placaFinal: '7', views: 530, favs: 41, diasEstoque: 34 }),
    V({ id: 'vc4', marca: 'Volkswagen', modelo: 'T-Cross', versao: 'Highline 250 TSI', classe: 'suv', condicao: 'seminovo', ano: 2024, km: 35400, preco: 119900, combustivel: 'Flex', cambio: 'Automático', cor: 'Vermelho', motor: '1.4 TSI', potencia: 150, torque: '25,5 kgfm', tracao: 'Dianteira', consumo: '11,0 km/l (cidade)', portaMalas: 373, loja: 'l3', placaFinal: '2', selos: ['oferta'], precoAnterior: 126900, views: 470, favs: 38, diasEstoque: 51 }),
    V({ id: 'vc5', marca: 'BMW', modelo: 'X1', versao: 'sDrive20i M Sport', classe: 'suv', ano: 2027, preco: 329950, combustivel: 'Gasolina', cambio: 'Automático', cor: 'Preto', motor: '2.0 turbo', potencia: 204, torque: '30,6 kgfm', tracao: 'Dianteira', consumo: '9,8 km/l (cidade)', portaMalas: 540, loja: 'l2', selos: ['lancamento'], destaque: true, views: 990, favs: 120, diasEstoque: 4 }),
    // Sedã
    V({ id: 'vc6', marca: 'Toyota', modelo: 'Corolla', versao: 'Altis Hybrid Premium', classe: 'seda', ano: 2026, preco: 189990, combustivel: 'Híbrido', cambio: 'CVT', cor: 'Prata', motor: '1.8 híbrido', potencia: 122, torque: '14,5 kgfm', tracao: 'Dianteira', consumo: '18,5 km/l (cidade)', portaMalas: 470, loja: 'l1', views: 610, favs: 52, diasEstoque: 22 }),
    V({ id: 'vc7', marca: 'Honda', modelo: 'Civic', versao: 'Touring 1.5 Turbo', classe: 'seda', condicao: 'seminovo', ano: 2023, km: 41000, preco: 159900, combustivel: 'Gasolina', cambio: 'CVT', cor: 'Branco', motor: '1.5 turbo', potencia: 173, torque: '22,4 kgfm', tracao: 'Dianteira', consumo: '11,9 km/l (cidade)', portaMalas: 495, loja: 'l3', placaFinal: '4', views: 380, favs: 27, diasEstoque: 40 }),
    V({ id: 'vc8', marca: 'Volkswagen', modelo: 'Virtus', versao: 'Exclusive 250 TSI', classe: 'seda', ano: 2026, preco: 154990, precoAnterior: 162990, combustivel: 'Flex', cambio: 'Automático', cor: 'Cinza', motor: '1.4 TSI', potencia: 150, torque: '25,5 kgfm', tracao: 'Dianteira', consumo: '11,6 km/l (cidade)', portaMalas: 521, loja: 'l2', selos: ['oferta'], views: 420, favs: 33, diasEstoque: 29 }),
    V({ id: 'vc9', marca: 'Audi', modelo: 'A3 Sedan', versao: 'S line 2.0 TFSI', classe: 'seda', condicao: 'seminovo', ano: 2025, km: 18000, preco: 229900, combustivel: 'Gasolina', cambio: 'Automatizado', cor: 'Preto', motor: '2.0 TFSI', potencia: 204, torque: '32,6 kgfm', tracao: 'Dianteira', consumo: '10,2 km/l (cidade)', portaMalas: 425, loja: 'l3', placaFinal: '9', views: 350, favs: 30, diasEstoque: 25 }),
    // Hatch
    V({ id: 'vc10', marca: 'Volkswagen', modelo: 'Polo', versao: 'Highline 170 TSI', classe: 'hatch', ano: 2026, preco: 119990, precoAnterior: 125990, combustivel: 'Flex', cambio: 'Automático', cor: 'Vermelho', motor: '1.0 TSI', potencia: 116, torque: '16,8 kgfm', tracao: 'Dianteira', consumo: '12,6 km/l (cidade)', portaMalas: 300, loja: 'l2', selos: ['oferta'], views: 700, favs: 61, diasEstoque: 15 }),
    V({ id: 'vc11', marca: 'Hyundai', modelo: 'HB20', versao: 'Platinum 1.0 Turbo', classe: 'hatch', condicao: 'seminovo', ano: 2024, km: 22000, preco: 92900, combustivel: 'Flex', cambio: 'Automático', cor: 'Prata', motor: '1.0 turbo', potencia: 120, torque: '17,5 kgfm', tracao: 'Dianteira', consumo: '12,1 km/l (cidade)', portaMalas: 300, loja: 'l3', placaFinal: '1', views: 300, favs: 19, diasEstoque: 62 }),
    V({ id: 'vc12', marca: 'Peugeot', modelo: '208', versao: 'GT 1.0 Turbo', classe: 'hatch', ano: 2026, preco: 129990, combustivel: 'Flex', cambio: 'CVT', cor: 'Azul', motor: '1.0 turbo', potencia: 130, torque: '20,4 kgfm', tracao: 'Dianteira', consumo: '12,0 km/l (cidade)', portaMalas: 265, loja: 'l1', views: 260, favs: 22, diasEstoque: 19 }),
    // Coupé
    V({ id: 'vc13', marca: 'BMW', modelo: '420i Coupé', versao: 'M Sport', classe: 'coupe', condicao: 'seminovo', ano: 2025, km: 12000, preco: 389900, combustivel: 'Gasolina', cambio: 'Automático', cor: 'Branco', motor: '2.0 turbo', potencia: 184, torque: '30,6 kgfm', tracao: 'Traseira', consumo: '9,9 km/l (cidade)', portaMalas: 440, portas: 2, lugares: 4, loja: 'l3', placaFinal: '5', views: 410, favs: 49, diasEstoque: 31 }),
    V({ id: 'vc14', marca: 'Audi', modelo: 'A5 Sportback', versao: 'S line 2.0 TFSI', classe: 'coupe', ano: 2026, preco: 399990, combustivel: 'Gasolina', cambio: 'Automatizado', cor: 'Cinza', motor: '2.0 TFSI', potencia: 204, torque: '32,6 kgfm', tracao: 'Integral', consumo: '9,4 km/l (cidade)', portaMalas: 465, loja: 'l2', selos: ['lancamento'], views: 520, favs: 58, diasEstoque: 8 }),
    // Picape
    V({ id: 'vc15', marca: 'Toyota', modelo: 'Hilux', versao: 'SRX 2.8 Diesel 4x4', classe: 'picape', ano: 2026, preco: 339990, combustivel: 'Diesel', cambio: 'Automático', cor: 'Prata', motor: '2.8 turbodiesel', potencia: 204, torque: '51 kgfm', tracao: '4x4', consumo: '10,1 km/l (cidade)', portaMalas: 1000, loja: 'l1', views: 650, favs: 70, diasEstoque: 27 }),
    V({ id: 'vc16', marca: 'Fiat', modelo: 'Toro', versao: 'Ultra 2.2 Diesel 4x4', classe: 'picape', condicao: 'seminovo', ano: 2025, km: 30000, preco: 179900, combustivel: 'Diesel', cambio: 'Automático', cor: 'Verde', motor: '2.2 turbodiesel', potencia: 200, torque: '45,9 kgfm', tracao: '4x4', consumo: '9,8 km/l (cidade)', portaMalas: 937, loja: 'l3', placaFinal: '3', views: 330, favs: 25, diasEstoque: 44 }),
    V({ id: 'vc17', marca: 'Ram', modelo: 'Rampage', versao: 'Laramie 2.0 Turbo', classe: 'picape', ano: 2026, preco: 269990, precoAnterior: 284990, combustivel: 'Gasolina', cambio: 'Automático', cor: 'Preto', motor: '2.0 turbo', potencia: 272, torque: '40,8 kgfm', tracao: '4x4', consumo: '7,9 km/l (cidade)', portaMalas: 980, loja: 'l2', selos: ['oferta'], views: 480, favs: 44, diasEstoque: 36 }),
    // Conversível
    V({ id: 'vc18', marca: 'Mini', modelo: 'Cooper S Cabrio', versao: 'Top', classe: 'conversivel', ano: 2025, preco: 289990, combustivel: 'Gasolina', cambio: 'Automático', cor: 'Vermelho', motor: '2.0 turbo', potencia: 192, torque: '28,6 kgfm', tracao: 'Dianteira', consumo: '11,2 km/l (cidade)', portaMalas: 215, portas: 2, lugares: 4, loja: 'l1', views: 280, favs: 37, diasEstoque: 48 }),
    V({ id: 'vc19', marca: 'BMW', modelo: 'Z4', versao: 'sDrive30i M Sport', classe: 'conversivel', condicao: 'seminovo', ano: 2024, km: 9000, preco: 449900, combustivel: 'Gasolina', cambio: 'Automático', cor: 'Azul', motor: '2.0 turbo', potencia: 258, torque: '40,8 kgfm', tracao: 'Traseira', consumo: '9,5 km/l (cidade)', portaMalas: 281, portas: 2, lugares: 2, loja: 'l3', placaFinal: '8', views: 360, favs: 46, diasEstoque: 57 }),
    // Elétricos / Híbridos
    V({ id: 'vc20', marca: 'BYD', modelo: 'Dolphin', versao: 'Plus', classe: 'eletrico', ano: 2026, preco: 179990, combustivel: 'Elétrico', cambio: 'Automático', cor: 'Azul', motor: 'Elétrico 150 kW', potencia: 204, torque: '31,6 kgfm', tracao: 'Dianteira', consumo: '330 km de autonomia (PBEV)', portaMalas: 345, loja: 'l2', selos: ['lancamento'], views: 760, favs: 88, diasEstoque: 10 }),
    V({ id: 'vc21', marca: 'BYD', modelo: 'Song Plus', versao: 'DM-i Premium', classe: 'eletrico', ano: 2026, preco: 239990, combustivel: 'Híbrido', cambio: 'Automático', cor: 'Branco', motor: '1.5 + elétrico (plug-in)', potencia: 235, torque: '33,7 kgfm', tracao: 'Dianteira', consumo: '1.100 km de autonomia combinada', portaMalas: 574, loja: 'l1', views: 590, favs: 64, diasEstoque: 16 }),
    V({ id: 'vc22', marca: 'Volvo', modelo: 'EX30', versao: 'Ultra Twin Motor', classe: 'eletrico', ano: 2027, preco: 279950, combustivel: 'Elétrico', cambio: 'Automático', cor: 'Cinza', motor: 'Elétrico dual (315 kW)', potencia: 428, torque: '55,4 kgfm', tracao: 'Integral', consumo: '338 km de autonomia (PBEV)', portaMalas: 318, loja: 'l2', selos: ['lancamento'], destaque: true, views: 880, favs: 110, diasEstoque: 5 }),
    V({ id: 'vc23', marca: 'GWM', modelo: 'Haval H6', versao: 'PHEV34', classe: 'eletrico', condicao: 'seminovo', ano: 2025, km: 15000, preco: 219900, combustivel: 'Híbrido', cambio: 'Automático', cor: 'Preto', motor: '1.5 turbo + elétrico', potencia: 393, torque: '77,5 kgfm', tracao: 'Integral', consumo: '1.000 km de autonomia combinada', portaMalas: 560, loja: 'l3', placaFinal: '6', views: 400, favs: 35, diasEstoque: 23 }),
    // Esportivos
    V({ id: 'vc24', marca: 'Porsche', modelo: '718 Cayman', versao: 'Style Edition', classe: 'esportivo', ano: 2025, preco: 599000, combustivel: 'Gasolina', cambio: 'Automatizado', cor: 'Vermelho', motor: '2.0 boxer turbo', potencia: 300, torque: '38,7 kgfm', tracao: 'Traseira', consumo: '8,6 km/l (cidade)', portaMalas: 270, portas: 2, lugares: 2, loja: 'l2', views: 690, favs: 99, diasEstoque: 39 }),
    V({ id: 'vc25', marca: 'Ford', modelo: 'Mustang', versao: 'GT Performance 5.0 V8', classe: 'esportivo', ano: 2026, preco: 549000, combustivel: 'Gasolina', cambio: 'Automático', cor: 'Preto', motor: '5.0 V8', potencia: 488, torque: '57,7 kgfm', tracao: 'Traseira', consumo: '6,1 km/l (cidade)', portaMalas: 382, portas: 2, lugares: 4, loja: 'l1', selos: ['lancamento'], destaque: true, views: 1100, favs: 140, diasEstoque: 9 }),
    V({ id: 'vc26', marca: 'Audi', modelo: 'RS3 Sportback', versao: '2.5 TFSI quattro', classe: 'esportivo', condicao: 'seminovo', ano: 2024, km: 14000, preco: 489900, combustivel: 'Gasolina', cambio: 'Automatizado', cor: 'Cinza', motor: '2.5 TFSI 5 cil.', potencia: 400, torque: '50,9 kgfm', tracao: 'Integral', consumo: '7,4 km/l (cidade)', portaMalas: 282, loja: 'l3', placaFinal: '0', views: 520, favs: 62, diasEstoque: 28 })
  ];
  // Seminovos ganham histórico de revisões e laudo cautelar fictícios
  veiculos.forEach(v => {
    if (v.condicao === 'seminovo') {
      v.revisoes = [
        { km: 10000, data: '—', local: 'Concessionária autorizada (fictício)' },
        { km: 20000, data: '—', local: 'Concessionária autorizada (fictício)' }
      ].filter(r => r.km <= v.km + 5000);
      v.laudo = 'Aprovado — sem apontamentos estruturais (laudo fictício)';
      v.cores = [v.cor];
    }
  });

  const vendedores = [
    { id: 'v1', nome: 'João Mendes', email: 'joao@marca.demo', telefone: '11988880001', loja: 'l1', meta: 12, vendasMes: 9, ativo: true },
    { id: 'v2', nome: 'Camila Torres', email: 'camila@marca.demo', telefone: '11988880002', loja: 'l2', meta: 10, vendasMes: 11, ativo: true },
    { id: 'v3', nome: 'Ricardo Nunes', email: 'ricardo@marca.demo', telefone: '11988880003', loja: 'l1', meta: 10, vendasMes: 6, ativo: true },
    { id: 'v4', nome: 'Patrícia Gomes', email: 'patricia@marca.demo', telefone: '11988880004', loja: 'l3', meta: 14, vendasMes: 12, ativo: true },
    { id: 'v5', nome: 'Diego Araújo', email: 'diego@marca.demo', telefone: '11988880005', loja: 'l2', meta: 10, vendasMes: 4, ativo: true }
  ];

  const nomes = ['Maria Oliveira', 'Carlos Souza', 'Ana Lima', 'Pedro Santos', 'Juliana Costa', 'Rafael Almeida', 'Fernanda Rocha', 'Lucas Martins', 'Beatriz Ferreira', 'Gustavo Ribeiro'];
  const bases = ['123456789', '234567891', '345678912', '456789123', '567891234', '678912345', '789123456', '891234567', '912345678', '135792468'];
  const interesse = ['vc2', 'vc15', 'vc20', 'vc7', 'vc10', 'vc25', 'vc1', 'vc16', 'vc22', 'vc5'];
  const clientes = nomes.map((nome, i) => ({
    id: 'c' + (i + 1),
    nome,
    cpf: gerarCPF(bases[i]),
    email: nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(' ', '.') + '@exemplo.com',
    telefone: '1199' + String(1000000 + i * 137531).slice(0, 7),
    nascimento: `19${80 + i}-0${(i % 9) + 1}-1${i}`,
    endereco: `Rua Fictícia, ${100 + i * 10} — Cidade/UF`,
    lojaOrigem: ['l1', 'l2', 'l3'][i % 3],
    ultimoContato: dia(-(i + 1)),
    interesse: interesse[i],
    favoritos: i === 0 ? ['vc2', 'vc1', 'vc20'] : [interesse[i]],
    buscas: i === 0 ? ['SUV até R$ 230 mil', 'Elétricos', 'Compass Limited'] : ['Seminovos até R$ 150 mil'],
    preferencias: { whatsapp: true, email: i % 2 === 0, telefone: false },
    consentimentos: { ofertas: i % 3 !== 2, pesquisa: true, compartilhamento: false },
    carroTroca: i === 0 ? { marca: 'Fiat', modelo: 'Argo Drive 1.0', ano: 2020, km: 48000, estado: 'Bom', valor: 58000 } : null,
    precosVistos: i === 0 ? { vc2: 224990 } : {} // para o aviso de alteração de preço nos favoritos
  }));

  const propostas = [
    { id: 'p1', clienteId: 'c1', veiculoId: 'vc2', vendedorId: 'v2', loja: 'l2', valor: 205000, pagamento: 'Financiamento', entrada: 80000, parcelas: 48, data: dia(-15), status: 'Contraproposta',
      timeline: [
        { data: dia(-15, '15:20'), autor: 'Maria Oliveira', tipo: 'proposta', texto: 'Proposta enviada pela loja Zona Sul.', valor: 205000 },
        { data: dia(-14, '11:05'), autor: 'Camila Torres', tipo: 'mensagem', texto: 'Recebemos sua proposta, estamos analisando com a gerência.' },
        { data: dia(-12, '17:40'), autor: 'Camila Torres', tipo: 'contraproposta', texto: 'Conseguimos R$ 211.900 com revisão de 10 mil km inclusa.', valor: 211900 }
      ] },
    { id: 'p2', clienteId: 'c1', veiculoId: 'vc1', vendedorId: 'v1', loja: 'l1', valor: 192000, pagamento: 'À vista', data: dia(-3), status: 'Em análise',
      timeline: [{ data: dia(-3, '09:30'), autor: 'Maria Oliveira', tipo: 'proposta', texto: 'Proposta enviada pelo site.', valor: 192000 }] },
    { id: 'p3', clienteId: 'c2', veiculoId: 'vc15', vendedorId: 'v1', loja: 'l1', valor: 330000, pagamento: 'Financiamento', data: dia(-6), status: 'Enviada', timeline: [{ data: dia(-6), autor: 'Carlos Souza', tipo: 'proposta', texto: 'Proposta enviada pelo site.', valor: 330000 }] },
    { id: 'p4', clienteId: 'c3', veiculoId: 'vc20', vendedorId: 'v2', loja: 'l2', valor: 176000, pagamento: 'Consórcio', data: dia(-9), status: 'Aceita', timeline: [{ data: dia(-9), autor: 'Ana Lima', tipo: 'proposta', texto: 'Proposta enviada na loja.', valor: 176000 }, { data: dia(-8), autor: 'Camila Torres', tipo: 'aceite', texto: 'Proposta aceita.' }] },
    { id: 'p5', clienteId: 'c6', veiculoId: 'vc25', vendedorId: 'v3', loja: 'l1', valor: 520000, pagamento: 'À vista', data: dia(-20), status: 'Recusada', timeline: [{ data: dia(-20), autor: 'Rafael Almeida', tipo: 'proposta', texto: 'Proposta enviada.', valor: 520000 }, { data: dia(-19), autor: 'Ricardo Nunes', tipo: 'recusa', texto: 'Valor abaixo do mínimo autorizado.' }] }
  ];

  const testDrives = [
    { id: 'td1', clienteId: 'c1', veiculoId: 'vc2', loja: 'l1', vendedorId: 'v1', data: dia(-18, '10:00'), status: 'Realizado' },
    { id: 'td2', clienteId: 'c1', veiculoId: 'vc20', loja: 'l2', vendedorId: 'v2', data: dia(1, '10:00'), status: 'Agendado' },
    { id: 'td3', clienteId: 'c2', veiculoId: 'vc15', loja: 'l1', vendedorId: 'v1', data: dia(0, '11:00'), status: 'Agendado' },
    { id: 'td4', clienteId: 'c7', veiculoId: 'vc1', loja: 'l1', vendedorId: 'v1', data: dia(0, '15:30'), status: 'Agendado' },
    { id: 'td5', clienteId: 'c4', veiculoId: 'vc7', loja: 'l3', vendedorId: 'v4', data: dia(0, '09:00'), status: 'Realizado' },
    { id: 'td6', clienteId: 'c9', veiculoId: 'vc22', loja: 'l2', vendedorId: 'v2', data: dia(2, '14:00'), status: 'Agendado' },
    { id: 'td7', clienteId: 'c10', veiculoId: 'vc5', loja: 'l1', vendedorId: 'v1', data: dia(3, '16:00'), status: 'Agendado' }
  ];

  const simulacoes = [
    { id: 's1', clienteId: 'c1', veiculoId: 'vc2', valor: 219990, entrada: 80000, prazo: 48, parcela: 4120.55, data: dia(-20, '20:10') },
    { id: 's2', clienteId: 'c1', veiculoId: 'vc20', valor: 179990, entrada: 60000, prazo: 36, parcela: 4375.10, data: dia(-4, '21:30') },
    { id: 's3', clienteId: 'c2', veiculoId: 'vc15', valor: 339990, entrada: 150000, prazo: 60, parcela: 4810.00, data: dia(-7) }
  ];

  const etapas = (feitas, base) => CONFIG.ETAPAS_PEDIDO.map((nome, i) => ({
    nome, feito: i < feitas, data: i < feitas ? dia(base + i * 2) : null,
    loja: i < 2 ? 'l2' : 'l1', responsavel: ['Camila Torres', 'Setor de documentação', 'Financeira parceira (simulado)', 'Oficina Loja Centro', 'Camila Torres', 'Camila Torres'][i]
  }));
  const pedidos = [
    { id: 'ped1', clienteId: 'c1', veiculoId: 'vc10', propostaId: null, valor: 117500, data: dia(-10), etapas: etapas(4, -10) },
    { id: 'ped2', clienteId: 'c3', veiculoId: 'vc20', propostaId: 'p4', valor: 176000, data: dia(-8), etapas: etapas(2, -8) }
  ];

  const negociacoes = [
    { id: 'n1', clienteId: 'c1', veiculoId: 'vc2', vendedorId: 'v2', loja: 'l2', status: 'Contraproposta', valorTabela: 219990, desconto: 8090, valorFinal: 211900, pagamento: 'Financiamento', entrada: 80000, parcelas: 48, data: dia(-15) },
    { id: 'n2', clienteId: 'c2', veiculoId: 'vc15', vendedorId: 'v1', loja: 'l1', status: 'Test drive', valorTabela: 339990, desconto: 0, valorFinal: 339990, pagamento: 'Financiamento', data: dia(-6) },
    { id: 'n3', clienteId: 'c7', veiculoId: 'vc1', vendedorId: 'v1', loja: 'l1', status: 'Lead', valorTabela: 199990, desconto: 0, valorFinal: 199990, pagamento: 'À vista', data: dia(-1) },
    { id: 'n4', clienteId: 'c10', veiculoId: 'vc5', vendedorId: 'v1', loja: 'l1', status: 'Em contato', valorTabela: 329950, desconto: 0, valorFinal: 329950, pagamento: 'Financiamento', data: dia(-2) },
    { id: 'n5', clienteId: 'c8', veiculoId: 'vc16', vendedorId: 'v1', loja: 'l1', status: 'Proposta enviada', valorTabela: 179900, desconto: 4900, valorFinal: 175000, pagamento: 'Financiamento', data: dia(-4) },
    { id: 'n6', clienteId: 'c5', veiculoId: 'vc10', vendedorId: 'v1', loja: 'l1', status: 'Venda fechada', valorTabela: 119990, desconto: 2000, valorFinal: 117990, pagamento: 'À vista', data: dia(-9) },
    { id: 'n7', clienteId: 'c3', veiculoId: 'vc20', vendedorId: 'v2', loja: 'l2', status: 'Venda fechada', valorTabela: 179990, desconto: 3990, valorFinal: 176000, pagamento: 'Consórcio', data: dia(-9) },
    { id: 'n8', clienteId: 'c6', veiculoId: 'vc25', vendedorId: 'v3', loja: 'l1', status: 'Perdida', valorTabela: 549000, desconto: 0, valorFinal: 549000, pagamento: 'À vista', data: dia(-20) },
    { id: 'n9', clienteId: 'c4', veiculoId: 'vc7', vendedorId: 'v4', loja: 'l3', status: 'Test drive', valorTabela: 159900, desconto: 0, valorFinal: 159900, pagamento: 'Financiamento', data: dia(0) },
    { id: 'n10', clienteId: 'c9', veiculoId: 'vc22', vendedorId: 'v2', loja: 'l2', status: 'Lead', valorTabela: 279950, desconto: 0, valorFinal: 279950, pagamento: 'Financiamento', data: dia(-1) }
  ];

  /* Linha do tempo integrada da jornada (canal + loja em cada registro) */
  const jornada = [
    { id: 'j1', clienteId: 'c1', data: dia(-20, '20:05'), canal: 'Site', loja: null, tipo: 'favorito', descricao: 'Favoritou Jeep Compass Limited T270 e simulou financiamento em 48x.' },
    { id: 'j2', clienteId: 'c1', data: dia(-19, '09:40'), canal: 'WhatsApp', loja: 'l1', tipo: 'contato', descricao: 'Tirou dúvidas sobre o Compass e pediu para agendar test drive.' },
    { id: 'j3', clienteId: 'c1', data: dia(-18, '10:00'), canal: 'Loja', loja: 'l1', tipo: 'testdrive', descricao: 'Test drive do Compass com o vendedor João Mendes.' },
    { id: 'j4', clienteId: 'c1', data: dia(-15, '15:20'), canal: 'Loja', loja: 'l2', tipo: 'proposta', descricao: 'Proposta de R$ 205.000 enviada com a vendedora Camila Torres.' },
    { id: 'j5', clienteId: 'c1', data: dia(-12, '17:40'), canal: 'Loja', loja: 'l2', tipo: 'contraproposta', descricao: 'Contraproposta de R$ 211.900 com revisão inclusa.' },
    { id: 'j6', clienteId: 'c1', data: dia(-4, '21:30'), canal: 'Site', loja: null, tipo: 'simulacao', descricao: 'Simulou BYD Dolphin Plus em 36x e agendou test drive.' },
    { id: 'j7', clienteId: 'c1', data: dia(-3, '09:30'), canal: 'Site', loja: null, tipo: 'proposta', descricao: 'Enviou proposta de R$ 192.000 pelo Corolla Cross.' },
    { id: 'j8', clienteId: 'c2', data: dia(-7), canal: 'Site', loja: null, tipo: 'simulacao', descricao: 'Simulou Toyota Hilux em 60x.' },
    { id: 'j9', clienteId: 'c2', data: dia(-6), canal: 'Site', loja: null, tipo: 'proposta', descricao: 'Enviou proposta pela Hilux SRX.' },
    { id: 'j10', clienteId: 'c3', data: dia(-9), canal: 'Loja', loja: 'l2', tipo: 'venda', descricao: 'Fechou a compra do BYD Dolphin Plus (consórcio).' }
  ];

  const usuarios = ['Camila Torres', 'João Mendes', 'Patrícia Gomes', 'Administrador Demo', 'Ricardo Nunes'];
  const ops = ['Visualização', 'Visualização', 'Edição', 'Envio de proposta', 'Visualização', 'Exclusão'];
  const auditoria = Array.from({ length: 14 }, (_, i) => ({
    id: 'a' + i, usuario: usuarios[i % usuarios.length], perfil: i % 5 === 3 ? 'administrador' : 'vendedor',
    clienteId: 'c' + ((i % 10) + 1), loja: ['l1', 'l2', 'l3'][i % 3], data: dia(-Math.floor(i / 2), `${9 + (i % 8)}:${10 + i * 3}`), operacao: ops[i % ops.length]
  }));

  const notificacoes = [
    { id: 'nt1', userId: 'c1', texto: 'Sua proposta do Jeep Compass recebeu uma contraproposta.', data: dia(-12), lida: false, link: 'pages/propostas.html' },
    { id: 'nt2', userId: 'c1', texto: 'Test drive do BYD Dolphin amanhã às 10h na Loja Zona Sul.', data: dia(0, '08:00'), lida: false, link: 'pages/meus-test-drives.html' },
    { id: 'nt3', userId: 'c1', texto: 'O preço do Jeep Compass baixou R$ 5.000.', data: dia(-2), lida: true, link: 'pages/favoritos.html' },
    { id: 'nt4', userId: 'v1', texto: 'Novo lead: Fernanda Rocha tem interesse no Corolla Cross.', data: dia(-1), lida: false, link: 'pages/negociacao.html' },
    { id: 'nt5', userId: 'v1', texto: '2 test drives agendados para hoje.', data: dia(0, '07:30'), lida: false, link: 'pages/agenda.html' },
    { id: 'nt6', userId: 'v2', texto: 'Maria Oliveira visualizou sua contraproposta.', data: dia(-1), lida: false, link: 'pages/negociacao.html' },
    { id: 'nt7', userId: 'a1', texto: 'Estoque: 3 veículos com mais de 50 dias.', data: dia(-1), lida: false, link: 'pages/estoque.html' }
  ];

  return { lojas, veiculos, vendedores, clientes, propostas, testDrives, simulacoes, pedidos, negociacoes, jornada, auditoria, notificacoes, avaliacoes: [], contatos: [], newsletter: [],
    seguranca: { restringirLoja: false, mascararDados: true, registrarAcessos: true, exclusoes: [] } };
}

/* ---------- Inicialização ---------- */
function inicializarDados(forcar = false) {
  if (!forcar && DB.get('versao', null) === CONFIG.VERSAO_DADOS) return;
  const d = dadosIniciais();
  Object.keys(d).forEach(k => DB.set(k, d[k]));
  DB.set('versao', CONFIG.VERSAO_DADOS);
}
function restaurarDados() {
  const sessao = DB.get('sessao', null);
  inicializarDados(true);
  DB.set('favoritos_visitante', []);
  DB.set('comparar', []);
  if (sessao) DB.set('sessao', sessao);
}
inicializarDados();

/* ---------- Sessão (lida aqui para que favoritos saibam quem é o usuário) ---------- */
function sessaoAtual() { return DB.get('sessao', null); }

/* ---------- Helpers genéricos de coleção ---------- */
function _listar(col) { return DB.get(col, []); }
function _obter(col, id) { return _listar(col).find(x => x.id === id) || null; }
function _salvar(col, item, prefixo) {
  const lista = _listar(col);
  if (!item.id) item.id = uid(prefixo);
  const i = lista.findIndex(x => x.id === item.id);
  if (i >= 0) lista[i] = Object.assign({}, lista[i], item); else lista.unshift(item);
  DB.set(col, lista);
  return item;
}
function _excluir(col, id) { DB.set(col, _listar(col).filter(x => x.id !== id)); }

/* ---------- Veículos ---------- */
function getVeiculos(filtro) { const l = _listar('veiculos'); return filtro ? l.filter(filtro) : l; }
function getVeiculosVitrine() { return getVeiculos(v => v.status !== 'Vendido'); }
function getVeiculo(id) { return _obter('veiculos', id); }
function salvarVeiculo(v) { return _salvar('veiculos', v, 'vc'); }
function excluirVeiculo(id) { _excluir('veiculos', id); }
function registrarVisualizacao(id) { const v = getVeiculo(id); if (v) salvarVeiculo({ id, views: (v.views || 0) + 1 }); }
function nomeVeiculo(v) { return v ? `${v.marca} ${v.modelo}` : 'Veículo removido'; }

/* ---------- Lojas ---------- */
function getLojas() { return _listar('lojas'); }
function getLoja(id) { return _obter('lojas', id); }
function nomeLoja(id) { const l = getLoja(id); return l ? l.nome : 'Site'; }
function salvarLoja(l) { return _salvar('lojas', l, 'l'); }

/* ---------- Vendedores ---------- */
function getVendedores() { return _listar('vendedores'); }
function getVendedor(id) { return _obter('vendedores', id); }
function nomeVendedor(id) { const v = getVendedor(id); return v ? v.nome : '—'; }
function salvarVendedor(v) { return _salvar('vendedores', v, 'v'); }

/* ---------- Clientes ---------- */
function getClientes() { return _listar('clientes'); }
function getCliente(id) { return _obter('clientes', id); }
function salvarCliente(c) { return _salvar('clientes', c, 'c'); }
function buscarClientes(termo) {
  const t = (termo || '').toLowerCase().trim();
  const dig = t.replace(/\D/g, '');
  return getClientes().filter(c => !t ||
    c.nome.toLowerCase().includes(t) ||
    (dig.length >= 3 && (c.cpf.includes(dig) || c.telefone.includes(dig))));
}

/* ---------- Propostas ---------- */
function getPropostas(filtro) { const l = _listar('propostas'); return filtro ? l.filter(filtro) : l; }
function getProposta(id) { return _obter('propostas', id); }
function salvarProposta(p) { return _salvar('propostas', p, 'p'); }

/* ---------- Test drives ---------- */
function getTestDrives(filtro) { const l = _listar('testDrives'); return filtro ? l.filter(filtro) : l; }
function salvarTestDrive(t) { return _salvar('testDrives', t, 'td'); }

/* ---------- Simulações ---------- */
function getSimulacoes(filtro) { const l = _listar('simulacoes'); return filtro ? l.filter(filtro) : l; }
function salvarSimulacao(s) { return _salvar('simulacoes', s, 's'); }

/* ---------- Pedidos ---------- */
function getPedidos(filtro) { const l = _listar('pedidos'); return filtro ? l.filter(filtro) : l; }
function salvarPedido(p) { return _salvar('pedidos', p, 'ped'); }

/* ---------- Negociações ---------- */
function getNegociacoes(filtro) { const l = _listar('negociacoes'); return filtro ? l.filter(filtro) : l; }
function getNegociacao(id) { return _obter('negociacoes', id); }
function salvarNegociacao(n) { return _salvar('negociacoes', n, 'n'); }

/* ---------- Jornada integrada ---------- */
function getJornada(clienteId) {
  return _listar('jornada').filter(j => !clienteId || j.clienteId === clienteId).sort((a, b) => b.data.localeCompare(a.data));
}
function registrarJornada(ev) { return _salvar('jornada', Object.assign({ data: new Date().toISOString() }, ev), 'j'); }

/* ---------- Auditoria (LGPD) ---------- */
function getAuditoria() { return _listar('auditoria').sort((a, b) => b.data.localeCompare(a.data)); }
function registrarAuditoria(clienteId, operacao) {
  const s = sessaoAtual();
  if (!s || s.perfil === 'cliente' || !getSeguranca().registrarAcessos) return;
  _salvar('auditoria', { usuario: s.nome, perfil: s.perfil, clienteId, loja: s.loja || 'l1', data: new Date().toISOString(), operacao }, 'a');
}

/* ---------- Notificações ---------- */
function getNotificacoes(userId) { return _listar('notificacoes').filter(n => n.userId === userId).sort((a, b) => b.data.localeCompare(a.data)); }
function notificar(userId, texto, link = '') { _salvar('notificacoes', { userId, texto, link, data: new Date().toISOString(), lida: false }, 'nt'); }
function marcarNotificacoesLidas(userId) { DB.set('notificacoes', _listar('notificacoes').map(n => n.userId === userId ? Object.assign(n, { lida: true }) : n)); }

/* ---------- Avaliação de usados, contatos e newsletter ---------- */
function salvarAvaliacao(a) { return _salvar('avaliacoes', a, 'av'); }
function salvarContato(c) { return _salvar('contatos', c, 'ct'); }
function salvarNewsletter(email) { const l = _listar('newsletter'); if (!l.includes(email)) l.push(email); DB.set('newsletter', l); }

/* ---------- Segurança / permissões ---------- */
function getSeguranca() { return DB.get('seguranca', { restringirLoja: false, mascararDados: true, registrarAcessos: true, exclusoes: [] }); }
function salvarSeguranca(s) { DB.set('seguranca', Object.assign(getSeguranca(), s)); }

/* ---------- Favoritos (visitante ou cliente logado) ---------- */
function getFavoritos() {
  const s = sessaoAtual();
  if (s && s.perfil === 'cliente') { const c = getCliente(s.id); return c ? c.favoritos || [] : []; }
  return DB.get('favoritos_visitante', []);
}
function toggleFavorito(id) {
  const s = sessaoAtual();
  let favs = getFavoritos();
  const ativo = !favs.includes(id);
  favs = ativo ? [...favs, id] : favs.filter(f => f !== id);
  const v = getVeiculo(id);
  if (v) salvarVeiculo({ id, favs: Math.max(0, (v.favs || 0) + (ativo ? 1 : -1)) });
  if (s && s.perfil === 'cliente') {
    const c = getCliente(s.id);
    const precos = Object.assign({}, c.precosVistos);
    if (ativo && v) precos[id] = v.preco;
    salvarCliente({ id: s.id, favoritos: favs, precosVistos: precos });
    if (ativo) registrarJornada({ clienteId: s.id, canal: 'Site', loja: null, tipo: 'favorito', descricao: `Favoritou ${nomeVeiculo(v)}.` });
  } else {
    DB.set('favoritos_visitante', favs);
  }
  return ativo;
}

/* ---------- Comparador (até 3) ---------- */
function getComparar() { return DB.get('comparar', []); }
function toggleComparar(id) {
  let l = getComparar();
  if (l.includes(id)) { l = l.filter(x => x !== id); DB.set('comparar', l); return { ativo: false, lista: l }; }
  if (l.length >= 3) return { ativo: false, cheio: true, lista: l };
  l.push(id); DB.set('comparar', l);
  return { ativo: true, lista: l };
}
function limparComparar() { DB.set('comparar', []); }

/* ---------- Indicadores fictícios para relatórios ---------- */
const ESTATISTICAS = {
  meses: ['Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov'],
  vendasMes: [31, 36, 33, 40, 38, 42],
  faturamentoMes: [6.4, 7.6, 7.1, 8.9, 8.2, 9.3], // R$ milhões (fictício)
  funil: { leads: 412, testDrive: 168, proposta: 94, venda: 42 }
};

/* ---------- Regras de negócio compartilhadas (proposta pelo site) ---------- */
/** Vendedor responsável pela loja (primeiro ativo) — usado em propostas e test drives. */
function vendedorDaLoja(lojaId) {
  return getVendedores().find(v => v.loja === lojaId && v.ativo) || getVendedores().find(v => v.ativo);
}

/** Cria proposta + negociação + registro na jornada + notificação ao vendedor. */
function enviarPropostaCliente(clienteId, v, dados) {
  const vend = vendedorDaLoja(v.loja);
  const cli = getCliente(clienteId);
  const p = salvarProposta({
    clienteId, veiculoId: v.id, vendedorId: vend.id, loja: v.loja, valor: dados.valor, pagamento: dados.pagamento,
    entrada: dados.entrada || 0, parcelas: dados.parcelas || 0, data: new Date().toISOString(), status: 'Enviada',
    timeline: [{ data: new Date().toISOString(), autor: cli.nome, tipo: 'proposta', texto: dados.mensagem || 'Proposta enviada pelo site.', valor: dados.valor }]
  });
  salvarNegociacao({ clienteId, veiculoId: v.id, vendedorId: vend.id, loja: v.loja, status: 'Proposta enviada', valorTabela: v.preco, desconto: Math.max(0, v.preco - dados.valor), valorFinal: dados.valor, pagamento: dados.pagamento, entrada: dados.entrada || 0, parcelas: dados.parcelas || 0, data: new Date().toISOString(), propostaId: p.id });
  registrarJornada({ clienteId, canal: 'Site', loja: null, tipo: 'proposta', descricao: `Enviou proposta de ${fmt.moeda0(dados.valor)} pelo ${nomeVeiculo(v)}.` });
  notificar(vend.id, `Nova proposta de ${cli.nome} para o ${nomeVeiculo(v)}.`, 'pages/negociacao.html');
  salvarCliente({ id: clienteId, ultimoContato: new Date().toISOString(), interesse: v.id });
  return p;
}

