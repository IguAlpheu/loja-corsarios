/* =====================================================================
   DADOS DA LOJA  (isto é JavaScript, mas só guarda informação)
   Para mudar nome, preço ou foto de um produto, edite só este arquivo.
   Cuidado: cada item fica entre { } e termina com vírgula.
   ===================================================================== */

const produtos = [
  // As 3 camisas abaixo (amarela, azul e vermelha) têm o mesmo grupoCor:
  // cada uma tem anúncio próprio E aparece como opção de cor nas outras duas.
  // Para ligar mais uma cor ao grupo, use o mesmo grupoCor nela.
  {
    id: 'camisa-amarela',               // vira o endereço: #produto-camisa-amarela
    nome: 'Camisa Corsários Amarela',
    descricaoCurta: 'Amarela · Manga longa',
    cor: 'Amarela',
    corHex: '#D7A951',                   // cor da bolinha na página do produto
    fundo: '#E5E5E5',                    // cor de fundo da foto (preenche as laterais)
    grupoCor: 'camisa-corsarios',
    preco: 129.90,                       // ponto no lugar da vírgula!
    parcelas: 3,
    imagem: 'img/camisa-amarela.webp',
    categorias: ['Masculino', 'Feminino'],
    frase: 'Um degradê dourado para abrir novas rotas.',
    sobre: 'Camisa de manga longa com degradê amarelo, marca de pneu na lateral e o brasão da CORSÁRIOS no peito.',
    cuidados: 'Lavar do avesso · Não usar alvejante'
  },
  {
    id: 'camisa-azul',
    nome: 'Camisa Corsários Azul',
    descricaoCurta: 'Azul · Manga longa',
    cor: 'Azul',
    corHex: '#231830',
    fundo: '#E5E5E5',
    grupoCor: 'camisa-corsarios',
    preco: 129.90,
    parcelas: 3,
    imagem: 'img/camisa-azul.webp',
    categorias: ['Masculino', 'Feminino'],
    frase: 'Profundidade para as rotas mais longas.',
    sobre: 'Camisa de manga longa em azul escuro, com marca de pneu em lavanda na lateral e o brasão da CORSÁRIOS no peito.',
    cuidados: 'Lavar do avesso · Não usar alvejante'
  },
  {
    id: 'camisa-vermelha',
    nome: 'Camisa Corsários Vermelha',
    descricaoCurta: 'Vermelha · Manga longa',
    cor: 'Vermelha',
    corHex: '#8A2B3A',
    fundo: '#E5E5E5',
    grupoCor: 'camisa-corsarios',
    preco: 129.90,
    parcelas: 3,
    imagem: 'img/camisa-vermelha.webp',
    categorias: ['Masculino', 'Feminino'],
    frase: 'Do vinho ao rosa, um degradê com atitude.',
    sobre: 'Camisa de manga longa com degradê do vinho ao rosa, marca de pneu na lateral e o brasão da CORSÁRIOS no peito.',
    cuidados: 'Lavar do avesso · Não usar alvejante'
  },
  {
    id: 'camisa-manga-longa',
    nome: 'Camisa Manga Longa Corsários',
    descricaoCurta: 'Preta · Manga longa',
    cor: 'Preta',
    corHex: '#1C1C1C',
    fundo: '#DEE0DE',
    preco: 129.90,
    parcelas: 3,
    imagem: 'img/camisa-manga-longa.webp',
    categorias: ['Masculino', 'Feminino'],
    frase: 'O preto que leva a equipe junto com você.',
    sobre: 'Camisa de manga longa preta, com marca de pneu na lateral e os patrocinadores da equipe estampados na frente.',
    cuidados: 'Lavar do avesso · Não usar alvejante'
  },
  {
    id: 'camiseta-verde',
    nome: 'Camiseta Corsários Baja',
    descricaoCurta: 'Verde · Frente e verso',
    cor: 'Verde',
    corHex: '#5BC236',
    fundo: '#FFFFFF',
    preco: 89.90,
    parcelas: 3,
    imagem: 'img/camiseta-verde-frente.webp',   // foto de capa (cartões e sacola)
    imagens: [                                  // todas as fotos do anúncio, na ordem
      { src: 'img/camiseta-verde-frente.webp', rotulo: 'Frente' },
      { src: 'img/camiseta-verde-costas.webp', rotulo: 'Verso' }
    ],
    categorias: ['Masculino', 'Feminino'],
    frase: 'Inovação, engenharia e trabalho em equipe.',
    sobre: 'Camiseta preta com detalhes em verde, o buggy Baja SAE e a caveira CORSÁRIOS. Estampa na frente e no verso.',
    cuidados: 'Lavar do avesso · Não usar alvejante'
  },
  {
    id: 'jaqueta-moletom',
    nome: 'Jaqueta Moletom Corsários',
    descricaoCurta: 'Preta · Moletom com zíper',
    cor: 'Preta',
    corHex: '#1C1C1C',
    fundo: '#DDDEDB',
    preco: 189.90,
    parcelas: 6,
    imagem: 'img/jaqueta-moletom.webp',
    categorias: ['Masculino', 'Feminino'],
    frase: 'Presença para acompanhar todas as suas rotas.',
    sobre: 'Jaqueta de moletom preta com capuz e zíper, marca de pneu na manga e o brasão da CORSÁRIOS no peito.',
    cuidados: 'Lavar do avesso · Não usar alvejante'
  }
];

const categorias = [
  { nome: 'Feminino',   frase: 'Leveza com atitude', imagem: 'img/camisa-amarela.webp' },
  { nome: 'Masculino',  frase: 'Presença em cada detalhe', imagem: 'img/camisa-manga-longa.webp' },
  { nome: 'Acessórios', frase: 'O toque que é só seu', imagem: 'img/camiseta-verde-frente.webp' },
  { nome: 'Calçados',   frase: 'Para os seus próximos passos', imagem: 'img/camisa-azul.webp' }
];

const beneficios = [
  { titulo: 'Envio para todo o Brasil', detalhe: 'Seu estilo vai mais longe' },
  { titulo: 'Até 6x sem juros',         detalhe: 'Mais liberdade para escolher' },
  { titulo: 'Primeira troca grátis',    detalhe: 'Para encontrar o caimento ideal' },
  { titulo: 'Compra 100% segura',       detalhe: 'Do primeiro clique à sua porta' }
];

// Cupom de teste (só de mentira, não existe servidor)
const CUPOM_VALIDO = 'CORSARIO10';
const DESCONTO_DO_CUPOM = 0.10; // 10%
