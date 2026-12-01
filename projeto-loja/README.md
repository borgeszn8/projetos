# [NOME DA MARCA — AINDA EM DEFINIÇÃO] — Plataforma de venda de veículos

Frontend completo (protótipo funcional) de uma concessionária premium: vitrine pública, catálogo com filtros, detalhes do veículo, comparador, simulador de financiamento, test drive, avaliação de usado e **três áreas internas independentes**: Cliente, Vendedor e Administrador. O diferencial do produto é a **Jornada de Compra Integrada**: o histórico do cliente acompanha a negociação em qualquer canal ou loja.

> *Seu próximo carro começa aqui.* (slogan provisório)

## Como abrir

Não há build nem dependências para instalar.

1. Abra o arquivo `index.html` direto no navegador (duplo clique), **ou**
2. Para uma experiência mais próxima da produção, sirva a pasta com um servidor estático, por exemplo:
   - VS Code → extensão *Live Server* → “Open with Live Server”
   - `npx serve .` dentro da pasta `projeto-loja`

É preciso internet para carregar as fontes (Google Fonts), os ícones (Lucide) e os gráficos (Chart.js) via CDN. Sem conexão o site funciona, mas sem ícones nem gráficos.

## Logins de demonstração

Na tela de login há botões **“Entrar como”** (Cliente, Vendedor e Administrador). Se preferir digitar:

| Perfil | Usuário (CPF ou e-mail) | Senha |
|---|---|---|
| Cliente | `maria.oliveira@exemplo.com` ou CPF `123.456.789-09` | `demo123` |
| Vendedor | `joao@marca.demo` (selecione “Vendedor / equipe”) | `demo123` |
| Administrador | `admin@marca.demo` (selecione “Vendedor / equipe”) | `demo123` |

Todos os dados são **fictícios**. As páginas internas são protegidas: sem login, ou com o perfil errado, o usuário volta para o login.

### Roteiro sugerido para apresentar a jornada integrada

1. Entre como **Cliente** (Maria). Veja os favoritos, a contraproposta em “Minhas propostas” e o test drive de amanhã.
2. Saia e entre como **Vendedor** (João). Em “Buscar cliente”, pesquise `Maria` ou o CPF `123.456.789-09` e abra a ficha. Lá estão a linha do tempo com canal e loja de cada registro, as simulações, os test drives e as propostas.
3. Clique em **Nova negociação**, ajuste o desconto e clique em **Enviar proposta ao cliente**.
4. Entre novamente como Maria, aceite a contraproposta: um **pedido** é criado e pode ser acompanhado etapa por etapa.
5. Entre como **Administrador** e veja a página **Jornada de compra** (passo a passo animado), os relatórios e a auditoria de acessos (LGPD).

Para voltar ao estado inicial, use **Administrador → Configurações → Restaurar dados de demonstração**.

## Estrutura

```
projeto-loja/
├── index.html                 vitrine pública
├── pages/                     31 páginas (públicas, cliente, vendedor, admin)
├── css/
│   ├── style.css              variáveis (:root), reset e componentes globais
│   ├── home.css · catalogo.css · veiculo.css · login.css
│   ├── dashboard.css          estrutura comum das áreas internas
│   ├── cliente.css · vendedor.css · administrador.css
│   └── responsividade.css     breakpoints (carregado por último)
├── js/
│   ├── config.js              nome da marca, slogan, contatos, taxa, classes
│   ├── dados.js               camada de dados (LocalStorage) e dados fictícios
│   ├── main.js                cabeçalho, mega menu, rodapé, cards, modais, toasts, painéis
│   ├── auth.js                login simulado e proteção das páginas
│   ├── carrossel.js           carrossel do hero em JavaScript puro
│   ├── home.js                seções da página inicial (arquivo extra)
│   ├── catalogo.js            busca, filtros, ordenação, categorias
│   ├── veiculo.js · comparar.js · financiamento.js
│   ├── paginas.js             test drive, vender meu carro, lojas, contato (arquivo extra)
│   ├── cliente.js · vendedor.js · negociacao.js · administrador.js
└── assets/
    ├── img/logo.png           placeholder da logo
    ├── img/banners/ · img/veiculos/   (fotos oficiais AINDA EM DEFINIÇÃO)
    └── icons/favicon.svg
```

`home.js` e `paginas.js` foram acrescentados à estrutura pedida para separar responsabilidades e evitar arquivos grandes demais.

### Tecnologias

HTML5, CSS3 e JavaScript puro, com HTML, CSS e JS em arquivos separados: nenhum `<style>` e nenhum script inline. Bibliotecas via CDN: Google Fonts (Unbounded + Inter), Lucide Icons e Chart.js. Não há frameworks, jQuery nem bibliotecas de carrossel.

### Preparado para backend

As telas acessam os dados apenas pelas funções de `js/dados.js` (`getVeiculos()`, `getVeiculo()`, `salvarVeiculo()`, `salvarProposta()`, `getJornada()`, `registrarAuditoria()` etc.). Para integrar uma API, basta trocar a implementação dessas funções. O login simulado fica isolado em `js/auth.js`.

### Dados fictícios (`js/dados.js`)

O projeto vem com 26 veículos (de todas as classes, novos e seminovos), 10 clientes (com CPFs fictícios que passam na validação), 5 vendedores, 3 lojas, além de propostas, test drives, simulações, pedidos, negociações, linha do tempo da jornada, auditoria e notificações. As datas são relativas a “hoje”, então a demonstração parece sempre atual.

### Imagens

Enquanto as fotos oficiais não chegam, cada veículo recebe uma **silhueta lateral gerada em SVG** no formato da sua carroceria e na cor escolhida. O seletor de cores da página do veículo troca a imagem. Para usar fotos reais, preencha o array `fotos` do veículo, seja em `dados.js` ou pelo cadastro do painel administrativo.

## Itens AINDA EM DEFINIÇÃO pelo cliente

| Item | Onde trocar |
|---|---|
| Nome da marca | `js/config.js` → `BRAND_NAME` (reflete em todas as páginas) |
| Logo | `assets/img/logo.png` + `USAR_LOGO_IMAGEM: true` em `js/config.js`. Não editar a logo original. |
| Slogan | `js/config.js` → `SLOGAN` |
| Tons exatos de preto e vermelho | `css/style.css` → variáveis em `:root` (`--preto`, `--vermelho`…) e `CONFIG.CORES` (gráficos) |
| Fonte de títulos | `css/style.css` → `--fonte-titulo` + link do Google Fonts nos HTML |
| Fotos oficiais dos veículos e banners | `assets/img/veiculos/`, `assets/img/banners/` (veja os LEIA-ME) |
| Marcas e modelos vendidos | `js/dados.js` ou cadastro no painel administrativo |
| Endereços, telefones e horários das lojas | `js/dados.js` (lojas) ou painel → Unidades |
| Número de WhatsApp | `js/config.js` → `WHATSAPP` |
| CNPJ e dados institucionais | `js/config.js` → `CNPJ`, `ENDERECO_SEDE`, `TELEFONE`, `EMAIL` |
| Ofertas e condições comerciais | selo “oferta” dos veículos + banner promocional em `index.html` |
| Textos dos benefícios | `index.html` (faixa de benefícios) |
| Redes sociais | `js/config.js` → `REDES` |
| Taxa de juros ilustrativa | `js/config.js` → `TAXA_MENSAL` |

## Segurança e privacidade (LGPD)

- Controle de acesso por perfil e matriz de permissões (Administrador → Segurança).
- Política opcional “vendedor vê apenas clientes da própria loja”.
- Mascaramento de CPF, telefone e e-mail, que pode ser ligado ou desligado.
- Registro automático de acessos às fichas de clientes (auditoria).
- Banner de cookies com opção de recusar os não essenciais.
- Consentimentos de comunicação e solicitação de exclusão de dados na área do cliente.
- **Nenhum dado real de pagamento ou cartão é coletado.** Financiamentos e integrações com bancos, financeiras, Detran, FIPE e meios de pagamento são **apenas simulados**.
- O LocalStorage guarda somente dados fictícios de demonstração. Em produção, a autenticação deve usar o backend (tokens seguros e HTTPS).
