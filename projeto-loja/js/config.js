/* =========================================================================
   config.js — Constantes globais da plataforma
   Tudo o que depende do cliente fica aqui, marcado como (AINDA EM DEFINIÇÃO).
   Troque o valor em um único lugar e ele é refletido em todas as páginas.
   ========================================================================= */

const CONFIG = {
  /* Nome da marca — (AINDA EM DEFINIÇÃO) */
  BRAND_NAME: 'MARCA',
  BRAND_PENDENTE: true, // enquanto true, exibe o aviso "nome em definição"

  /* Slogan institucional — (AINDA EM DEFINIÇÃO) */
  SLOGAN: 'Seu próximo carro começa aqui.',

  /* Logo — (AINDA EM DEFINIÇÃO)
     Com USAR_LOGO_IMAGEM = false o logo é renderizado como texto estilizado.
     Quando a logo oficial chegar, substitua assets/img/logo.png e mude para true.
     A imagem original NÃO deve ser editada. */
  USAR_LOGO_IMAGEM: false,
  LOGO_ARQUIVO: 'assets/img/logo.png',

  /* Contatos — (AINDA EM DEFINIÇÃO) */
  WHATSAPP: '5500000000000', // número fictício
  TELEFONE: '(00) 0000-0000',
  EMAIL: 'contato@marca-em-definicao.com.br',
  CNPJ: '00.000.000/0001-00 (AINDA EM DEFINIÇÃO)',
  ENDERECO_SEDE: 'Endereço institucional (AINDA EM DEFINIÇÃO)',

  /* Redes sociais — (AINDA EM DEFINIÇÃO) */
  REDES: [
    { nome: 'Instagram', icone: 'instagram', url: '#' },
    { nome: 'Facebook', icone: 'facebook', url: '#' },
    { nome: 'YouTube', icone: 'youtube', url: '#' },
    { nome: 'LinkedIn', icone: 'linkedin', url: '#' }
  ],

  /* Cores — tons exatos (AINDA EM DEFINIÇÃO). As variáveis CSS ficam em css/style.css (:root). */
  CORES: { preto: '#0B0B0B', vermelho: '#D90429', grafite: '#1C1C1E', grafite2: '#2A2A2D', cinzaClaro: '#F2F2F2' },

  /* Financiamento ilustrativo — NÃO é proposta de crédito */
  TAXA_MENSAL: 0.0149, // 1,49% a.m. (fictícia)
  PRAZOS: [12, 24, 36, 48, 60],

  /* Classes / carrocerias */
  CLASSES: [
    { id: 'suv', nome: 'SUV', frase: 'Espaço, altura e presença em qualquer caminho.' },
    { id: 'seda', nome: 'Sedã', frase: 'Elegância e conforto para quem roda muito.' },
    { id: 'hatch', nome: 'Hatch', frase: 'Ágil na cidade, econômico no dia a dia.' },
    { id: 'coupe', nome: 'Coupé', frase: 'Linhas esportivas e personalidade.' },
    { id: 'picape', nome: 'Picape', frase: 'Força para o trabalho e para a aventura.' },
    { id: 'conversivel', nome: 'Conversível', frase: 'O céu como teto.' },
    { id: 'eletrico', nome: 'Elétricos/Híbridos', frase: 'Tecnologia, silêncio e eficiência.' },
    { id: 'esportivo', nome: 'Esportivos', frase: 'Desempenho em estado puro.' }
  ],

  COMBUSTIVEIS: ['Flex', 'Gasolina', 'Diesel', 'Híbrido', 'Elétrico'],
  CAMBIOS: ['Manual', 'Automático', 'CVT', 'Automatizado'],

  /* Status de negociação (funil do vendedor) */
  STATUS_NEGOCIACAO: ['Lead', 'Em contato', 'Test drive', 'Proposta enviada', 'Contraproposta', 'Venda fechada', 'Perdida'],
  STATUS_PROPOSTA: ['Enviada', 'Em análise', 'Contraproposta', 'Aceita', 'Recusada'],
  ETAPAS_PEDIDO: ['Proposta aceita', 'Documentação', 'Aprovação do financiamento', 'Preparação do veículo', 'Pronto para retirada', 'Entregue'],

  /* Chave de versão dos dados de demonstração no LocalStorage */
  VERSAO_DADOS: 'v1'
};

/* Atalho usado em textos */
const BRAND_NAME = CONFIG.BRAND_NAME;
