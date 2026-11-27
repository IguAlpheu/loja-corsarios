/* =====================================================================
   LÓGICA DO SITE  (Tudo que eu coloquei aqui é JavaScript)
   Organização do arquivo:
     1. Estado     -> o que a loja "lembra" (sacola, favoritos, filtros)
     2. Auxiliares -> funções pequenas reutilizadas
     3. Telas      -> cada função devolve o HTML de uma tela(não sei se compensa mas tá aí)
     4. Roteador   -> troca de tela conforme o endereço (#inicio, #sacola...)
     5. Eventos    -> o que acontece quando a pessoa clica ou digita
   ===================================================================== */


/* ============================ 1. ESTADO ============================ */
const CHAVE_FAVORITOS = 'corsarios:favoritos';
const TITULO_PADRAO = 'CORSÁRIOS · Vista sua liberdade';

const estado = {
  sacola: [],
  favoritos: carregarFavoritos(),
  filtros: { categoria: '', cor: '', busca: '', ordem: 'relevantes' },
  tamanhoEscolhido: 'M',
  fotoAtual: 0,           // qual foto do anúncio está aberta (0 = a primeira)
  desconto: 0,            // 0 = sem cupom, 0.10 = 10%
  mensagemCupom: '',
  endereco: { cep: '', rua: '', numero: '', bairro: '', complemento: '', cidade: '', estado: '' },
  mensagemEndereco: '',
  cadastroConcluido: false,
  dadosCadastro: null
};

const areaDeConteudo = document.getElementById('conteudo');

let introPendente = true;                       // true = a tela acabou de abrir
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;


/* ========================== 2. AUXILIARES ========================== */
// Transforma 289.9 em "R$ 289,90" para ficar bonito
const formatarPreco = (valor) =>
  valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// Todas as fotos de um anúncio. Produto com só uma foto devolve uma lista de um item
const fotosDoProduto = (produto) =>
  produto.imagens || [{ src: produto.imagem, rotulo: '' }];

// Pinta o fundo atrás da foto com a cor do fundo dela, para a peça aparecer inteira sem cortes
const fundoDaFoto = (produto) => (produto.fundo ? `style="background:${produto.fundo}"` : '');

// Procura um produto pelo id, ex.: acharProduto('bota') acho melhor colocar uma rede de palavras pra pessoa achar mais rápido, mas não fiz
const acharProduto = (id) => produtos.find((produto) => produto.id === id);

const totalDeItens = () =>
  estado.sacola.reduce((soma, item) => soma + item.quantidade, 0);

const subtotalDaSacola = () =>
  estado.sacola.reduce((soma, item) => soma + acharProduto(item.id).preco * item.quantidade, 0);

const iconeCoracao = (cheio) =>
  `<svg width="22" height="22" viewBox="0 0 24 24" fill="${cheio ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z"/></svg>`;

const rotuloDoFavorito = (produto, favoritado) =>
  `${favoritado ? 'Remover dos favoritos:' : 'Favoritar'} ${produto.nome}`;

// Os favoritos ficam salvos no navegador; a sacola começa sempre vazia
function carregarFavoritos() {
  try {
    const salvos = JSON.parse(localStorage.getItem(CHAVE_FAVORITOS));
    return Array.isArray(salvos) ? salvos.filter((id) => produtos.some((p) => p.id === id)) : [];
  } catch (erro) {
    return [];
  }
}

function salvarFavoritos() {
  try {
    localStorage.setItem(CHAVE_FAVORITOS, JSON.stringify(estado.favoritos));
  } catch (erro) {
    // navegador sem armazenamento: os favoritos valem só até fechar a página
  }
}

// Atualiza os números em cima dos ícones de favoritos e da sacola no cabeçalho
function atualizarContadores() {
  const contadores = {
    'contador-sacola': totalDeItens(),
    'contador-favoritos': estado.favoritos.length
  };
  Object.entries(contadores).forEach(([id, quantidade]) => {
    const contador = document.getElementById(id);
    contador.textContent = quantidade;
    contador.hidden = quantidade === 0;
  });
}

// Mostra a mensagem que aparece embaixo da tela por 3,5 segundos não sei por que coloquei isso mas a IA me recomendou então ta ai
let temporizadorDoAviso;
function mostrarAviso(texto) {
  const aviso = document.getElementById('aviso');
  aviso.innerHTML = texto;
  aviso.classList.add('visivel');
  clearTimeout(temporizadorDoAviso);
  temporizadorDoAviso = setTimeout(() => aviso.classList.remove('visivel'), 3500);
}

// Vai para outra tela. Se já estiver nela, só redesenha pra garantir
function irPara(rota) {
  if (location.hash === '#' + rota) desenharTela(true);
  else location.hash = rota;
}

function alternarFavorito(id) {
  const jaEra = estado.favoritos.includes(id);
  estado.favoritos = jaEra ? estado.favoritos.filter((f) => f !== id) : [...estado.favoritos, id];
  salvarFavoritos();

  // Na tela de favoritos o cartão precisa sumir, então ela é redesenhada
  if (location.hash === '#favoritos') {
    desenharTela(false);
    return;
  }

  // Nas outras telas só o coração muda, sem redesenhar a página inteira
  const produto = acharProduto(id);
  document.querySelectorAll(`[data-acao="favoritar"][data-id="${id}"]`).forEach((botao) => {
    botao.setAttribute('aria-pressed', !jaEra);
    botao.setAttribute('aria-label', rotuloDoFavorito(produto, !jaEra));
    botao.innerHTML = iconeCoracao(!jaEra);
  });
  atualizarContadores();
  if (!jaEra) mostrarAviso('Adicionado aos favoritos · <a href="#favoritos">Ver favoritos</a>');
}

function adicionarASacola(id) {
  const igual = estado.sacola.find((i) => i.id === id && i.tamanho === estado.tamanhoEscolhido);
  if (igual) igual.quantidade += 1;
  else estado.sacola.push({ id, tamanho: estado.tamanhoEscolhido, quantidade: 1 });
  desenharTela(false);
  mostrarAviso('Adicionado à sacola · <a href="#sacola">Ver sacola</a>');
}

// Consulta o ViaCEP e preenche rua, bairro, cidade e estado do formulário
async function buscarEnderecoPorCep(formulario, cep) {
  const mensagem = formulario.querySelector('[aria-live="polite"]');
  const avisar = (texto) => { if (mensagem) mensagem.textContent = texto; };

  avisar('Consultando CEP...');
  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    if (!resposta.ok) throw new Error('Falha na consulta');
    const endereco = await resposta.json();
    if (endereco.erro) {
      avisar('CEP não encontrado. Confira os números digitados.');
      return;
    }

    const preencher = (nome, valor) => {
      const campo = formulario.elements.namedItem(nome);
      if (campo && valor) campo.value = valor;
    };
    preencher('rua', endereco.logradouro);
    preencher('bairro', endereco.bairro);
    preencher('cidade', endereco.localidade);
    preencher('estado', endereco.uf);

    estado.endereco = {
      ...estado.endereco,
      cep: `${cep.slice(0, 5)}-${cep.slice(5)}`,
      rua: endereco.logradouro || '',
      bairro: endereco.bairro || '',
      cidade: endereco.localidade || '',
      estado: endereco.uf || ''
    };
    avisar('Endereço localizado! Confira os dados e informe o número e o complemento.');
  } catch (erro) {
    avisar('Não foi possível consultar o CEP agora. Você pode preencher o endereço manualmente.');
  }
}


/* ============================== 3. TELAS ============================== */
// Cartão de produto: usado no Início e na Coleção, seria interessante deixar ele talvez como hero ou fazer alguma animação de promoção mas não tive tempo
function cartaoDoProduto(produto, classeExtra = '') {
  const favoritado = estado.favoritos.includes(produto.id);
  return `
    <article class="cartao ${classeExtra}">
      <a href="#produto-${produto.id}">
        <div class="cartao__foto">
          <img src="${produto.imagem}" alt="${produto.nome}" ${fundoDaFoto(produto)} width="318" height="335" loading="lazy">
          <span class="etiqueta">${formatarPreco(produto.preco)}</span>
        </div>
        <h3>${produto.nome}</h3>
        <p>${produto.descricaoCurta}</p>
        <small>${produto.parcelas}x de ${formatarPreco(produto.preco / produto.parcelas)}</small>
      </a>
      <button class="favorito" data-acao="favoritar" data-id="${produto.id}"
              aria-label="${rotuloDoFavorito(produto, favoritado)}" aria-pressed="${favoritado}">${iconeCoracao(favoritado)}</button>
    </article>`;
}

/* ---------- TELA: INÍCIO ---------- */
function telaInicio() {
  return `
    <section class="heroi">
      <img class="heroi__foto" src="img/closet-hero.jfif" alt="Closet de madeira com iluminação roxa" width="785" height="565">
      <h1 class="heroi__titulo"><span class="linha"><span>Vista sua</span></span><span class="linha"><span>liberdade.</span></span></h1>
      <div class="heroi__base">
        <p>Peças com presença. Combinações sem limites. Encontre a próxima versão de você.</p>
        <button class="botao botao--amarelo" data-acao="categoria" data-valor="">Explorar coleção</button>
      </div>
    </section>

    <div class="faixa" aria-label="Vantagens"><div class="faixa__trilho">
      ${[0, 1].map((i) => `<ul ${i ? 'aria-hidden="true"' : ''}>${beneficios.map((b) => `<li>${b.titulo}</li>`).join('')}</ul>`).join('')}
    </div></div>

    <section class="secao">
      <h2 class="titulo-secao">Encontre sua rota</h2>
      <ul class="lista-rotas">
        ${categorias.map((c, i) => `
          <li><button data-acao="categoria" data-valor="${c.nome}"><i>0${i + 1}</i><span>${c.nome}</span><em>${c.frase}</em></button></li>`).join('')}
      </ul>
    </section>

    <section class="secao">
      <h2 class="titulo-secao">Os mais desejados</h2>
      <p class="subtitulo">Favoritos de quem veste a própria personalidade.</p>
      <div class="vitrine">
        ${produtos.map((p, i) => cartaoDoProduto(p, i === 0 ? 'cartao--destaque' : '')).join('')}
        <button class="vitrine__link" data-acao="categoria" data-valor="">Ver todos os produtos →</button>
      </div>
    </section>

    <section class="abordo"> 
      <img src="img/Instituto.jpeg" alt="Vista aérea do Instituto" width="650" height="440" loading="lazy">
      <div class="abordo__texto">
        <p>A bordo da CORSÁRIOS</p>
        <h2>Seu estilo.<br>Suas regras.</h2>
        
        <p>Cada peça adquirida fortalece a CORSÁRIOS e contribui para transformar nosso projeto em realidade, impulsionando a construção do nosso protótipo Baja SAE</p>
        <button class="botao botao--amarelo" data-acao="historia">Conheça nossa história</button>
      </div>
    </section>
  
    <section class="secao">
      <div class="convite">
        <div>
          <h2 class="titulo-secao">Entre para a tripulação</h2>
          <p class="subtitulo">Novidades, inspirações e os próximos lançamentos no seu e-mail.</p>
        </div>
        <div class="convite__acao">
          <p>Faça seu cadastro para acompanhar seus dados e deixar seu endereço pronto para as próximas compras.</p>
          <a class="botao botao--amarelo" href="#conta">Criar minha conta</a>
          <small>É rápido e você poderá revisar seus dados antes de finalizar um pedido.</small>
        </div>
      </div>
    </section>`;
}

/* ---------- TELA: COLEÇÃO ---------- */
// Aplica os filtros escolhidos pra selecionar só a categoria que a pessoa escolher ainda imperfeito
function filtrarProdutos() {
  const f = estado.filtros;
  const lista = produtos.filter((p) =>
    (!f.categoria || p.categorias.includes(f.categoria)) &&
    (!f.cor || p.cor === f.cor) &&
    p.nome.toLowerCase().includes(f.busca.toLowerCase())
  );
  if (f.ordem === 'menor') lista.sort((a, b) => a.preco - b.preco);
  if (f.ordem === 'maior') lista.sort((a, b) => b.preco - a.preco);
  return lista;
}

// Só a grade de produtos (ficou bonitinho)
function htmlDaGrade() {
  const lista = filtrarProdutos();
  if (!lista.length) {
    return `<div class="vazio"><p>Nada por aqui ainda.</p><p>Limpe os filtros para ver todas as peças.</p>
            <button class="botao" data-acao="limparFiltros">Limpar filtros</button></div>`;
  }
  return `<p class="contagem" aria-live="polite">${lista.length} ${lista.length === 1 ? 'produto' : 'produtos'}</p>
          <div class="grade">${lista.map((p) => cartaoDoProduto(p)).join('')}</div>`;
}

function telaColecao() {
  const f = estado.filtros;
  const coresDisponiveis = [...new Set(produtos.map((p) => p.cor))];
  const botaoFiltro = (campo, valor, rotulo) =>
    `<li><button data-acao="filtrar" data-campo="${campo}" data-valor="${valor}" aria-pressed="${f[campo] === valor}">${rotulo}</button></li>`;

  return `
    <section class="cabeca-pagina">
      <div class="limite cabeca-pagina__grade">
        <div>
          <nav class="migalhas" aria-label="Você está aqui"><a href="#inicio">Início</a> / Novidades</nav>
          <h1>Uma nova rota para o seu estilo.</h1>
          <p>Explore peças que vão do essencial ao extraordinário.</p>
        </div>
        <img class="cabeca-pagina__foto" src="img/banner-colecao-instituto.webp" alt="Vista aérea do Instituto, cercado pela mata" width="1100" height="614">
      </div>
    </section>

    <div class="limite colecao">
      <aside class="filtros" aria-label="Filtros">
        <h2>Filtrar por</h2>
        <h3>Categorias</h3>
        <ul>${botaoFiltro('categoria', '', 'Todos os produtos')}${categorias.map((c) => botaoFiltro('categoria', c.nome, c.nome)).join('')}</ul>
        <h3>Cor</h3>
        <ul>${botaoFiltro('cor', '', 'Todas')}${coresDisponiveis.map((c) => botaoFiltro('cor', c, c)).join('')}</ul>
        <button class="link" data-acao="limparFiltros">Limpar filtros</button>
      </aside>

      <section>
        <div class="barra-colecao">
          <label class="so-leitor" for="campo-busca">Buscar</label>
          <input class="campo" id="campo-busca" value="${f.busca}" placeholder="O que você procura hoje?">
          <label class="so-leitor" for="campo-ordem">Ordenar</label>
          <select class="campo" id="campo-ordem">
            <option value="relevantes" ${f.ordem === 'relevantes' ? 'selected' : ''}>Mais relevantes</option>
            <option value="menor" ${f.ordem === 'menor' ? 'selected' : ''}>Menor preço</option>
            <option value="maior" ${f.ordem === 'maior' ? 'selected' : ''}>Maior preço</option>
          </select>
        </div>
        <div id="grade-colecao">${htmlDaGrade()}</div>
      </section>
    </div>`;
}

/* ---------- TELA: PRODUTO ---------- */
function telaProduto(id) {
  const produto = acharProduto(id) || produtos[0];
  const favoritado = estado.favoritos.includes(produto.id);
  // Peças do mesmo grupoCor (ex.: camisa amarela, azul e vermelha) viram opções de cor
  const mesmaPeca = produto.grupoCor ? produtos.filter((p) => p.grupoCor === produto.grupoCor) : [];
  const outros = produtos.filter((p) => p.id !== produto.id && !(produto.grupoCor && p.grupoCor === produto.grupoCor));
  const fotos = fotosDoProduto(produto);
  const foto = fotos[estado.fotoAtual] || fotos[0];
  const legendaDaFoto = foto.rotulo ? `${produto.nome} · ${foto.rotulo}` : produto.nome;

  return `
    <div class="limite pagina-produto">
      <nav class="migalhas" aria-label="Você está aqui"><a href="#inicio">Início</a> / <a href="#colecao">Novidades</a> / ${produto.nome}</nav>

      <div class="produto">
        <div class="produto__galeria">
          <img class="produto__foto" id="foto-principal" src="${foto.src}" alt="${legendaDaFoto}" ${fundoDaFoto(produto)} width="318" height="335">
          ${fotos.length > 1 ? `
          <div class="miniaturas" role="group" aria-label="Fotos de ${produto.nome}">
            ${fotos.map((f, i) => `
              <button data-acao="foto" data-indice="${i}" aria-pressed="${f === foto}" aria-label="Ver ${f.rotulo || 'foto ' + (i + 1)}">
                <img src="${f.src}" alt="" ${fundoDaFoto(produto)} width="84" height="84">
                <span>${f.rotulo}</span>
              </button>`).join('')}
          </div>` : ''}
        </div>
        <div class="produto__info">
          <p class="selo">Nova coleção</p>
          <h1>${produto.nome}</h1>
          <p>${produto.frase}</p>
          <p class="preco">${formatarPreco(produto.preco)}</p>
          <p class="parcelas">ou ${produto.parcelas}x de ${formatarPreco(produto.preco / produto.parcelas)} sem juros</p>

          <p class="rotulo">Cor: ${produto.cor} ${mesmaPeca.length > 1 ? '' : `<span class="bolinha" style="background:${produto.corHex}"></span>`}</p>
          ${mesmaPeca.length > 1 ? `
          <div class="cores" role="group" aria-label="Cores disponíveis">
            ${mesmaPeca.map((c) => `
              <a class="cor-opcao" href="#produto-${c.id}" style="background:${c.corHex}" title="${c.cor}"
                 aria-label="Cor ${c.cor}" ${c.id === produto.id ? 'aria-current="true"' : ''}></a>`).join('')}
          </div>` : ''}

          <p class="rotulo">Selecione o tamanho</p>
          <div class="tamanhos">
            ${['PP', 'P', 'M', 'G', 'GG'].map((t) =>
    `<button data-acao="tamanho" data-valor="${t}" aria-pressed="${estado.tamanhoEscolhido === t}">${t}</button>`).join('')}
          </div>

          <div class="linha-campo">
            <button class="botao botao--cheio" data-acao="adicionar" data-id="${produto.id}">Adicionar à sacola</button>
            <button class="favorito favorito--fixo" data-acao="favoritar" data-id="${produto.id}" aria-label="${rotuloDoFavorito(produto, favoritado)}" aria-pressed="${favoritado}">${iconeCoracao(favoritado)}</button>
          </div>
          <p class="nota">Primeira troca grátis. Escolha com tranquilidade.</p>

          <div class="bloco">
            <h2 class="rotulo">Sobre a peça</h2>
            <p>${produto.sobre}</p>
            <p class="nota">${produto.cuidados}</p>
          </div>
        </div>
      </div>

      <section class="secao secao--interna">
        <h2 class="titulo-secao">Complete sua rota</h2>
        <p class="subtitulo">Peças que combinam com a sua escolha.</p>
        ${outros.map((p) => `
          <a class="linha-produto" href="#produto-${p.id}">
            <img src="${p.imagem}" alt="${p.nome}" ${fundoDaFoto(p)} width="72" height="76">
            <span><b>${p.nome}</b><br><small>${p.descricaoCurta}</small></span>
            <span class="linha-produto__preco">${formatarPreco(p.preco)}</span>
          </a>`).join('')}
      </section>
    </div>`;
}

/* ---------- TELA: FAVORITOS ---------- */
function telaFavoritos() {
  const lista = produtos.filter((p) => estado.favoritos.includes(p.id));

  const conteudo = lista.length
    ? `<div class="grade">${lista.map((p) => cartaoDoProduto(p)).join('')}</div>`
    : `<div class="vazio"><p>Você ainda não favoritou nenhuma peça.</p><p>Toque no coração de um produto para guardá-lo aqui.</p>
       <button class="botao" data-acao="categoria" data-valor="">Explorar coleção</button></div>`;

  return `
    <section class="cabeca-pagina">
      <div class="limite">
        <nav class="migalhas" aria-label="Você está aqui"><a href="#inicio">Início</a> / Favoritos</nav>
        <h1>Suas peças favoritas.</h1>
        <p>As peças que você separou para a próxima rota.</p>
      </div>
    </section>

    <div class="limite favoritos">${conteudo}</div>`;
}

/* ---------- TELA: SACOLA ---------- */
function telaSacola() {
  const itens = totalDeItens();
  const subtotal = subtotalDaSacola();
  const total = subtotal * (1 - estado.desconto);

  const cabecalho = `
    <nav class="migalhas" aria-label="Você está aqui"><a href="#inicio">Início</a> / Sua sacola</nav>
    <h1>Sua sacola</h1>
    <p>${itens} ${itens === 1 ? 'peça' : 'peças'} para a sua próxima rota. <a class="link" href="#colecao">Continuar comprando</a></p>`;

  if (!estado.sacola.length) {
    return `<div class="limite pagina-sacola">${cabecalho}
      <div class="vazio"><p>Sua sacola está vazia.</p><p>Escolha a primeira peça da sua rota.</p>
      <button class="botao" data-acao="categoria" data-valor="">Explorar coleção</button></div></div>`;
  }

  const linhas = estado.sacola.map((item, indice) => {
    const p = acharProduto(item.id);
    return `
      <li class="item-sacola">
        <img src="${p.imagem}" alt="${p.nome}" ${fundoDaFoto(p)} width="110" height="116">
        <div>
          <a href="#produto-${p.id}"><b>${p.nome}</b></a>
          <p class="nota">${p.cor} / Tamanho ${item.tamanho}</p>
          <div class="quantidade">
            <button data-acao="menos" data-indice="${indice}" aria-label="Diminuir quantidade">−</button>
            <span>${item.quantidade}</span>
            <button data-acao="mais" data-indice="${indice}" aria-label="Aumentar quantidade">+</button>
          </div>
          <button class="link" data-acao="remover" data-indice="${indice}">Remover</button>
        </div>
        <b class="item-sacola__preco">${formatarPreco(p.preco * item.quantidade)}</b>
      </li>`;
  }).join('');

  return `
    <div class="limite pagina-sacola">${cabecalho}
      <div class="sacola">
        <div class="sacola__conteudo">
          <ul class="itens">${linhas}</ul>

          <form class="endereco-entrega" data-formulario="endereco">
            <h2>Endereço de entrega</h2>
            <p class="nota">Informe onde deseja receber seu pedido.</p>
            <div class="endereco-entrega__grade">
              <label>CEP
                <input class="campo" name="cep" inputmode="numeric" autocomplete="postal-code" maxlength="9" placeholder="00000-000" value="${estado.endereco.cep}">
              </label>
              <label>Rua / Avenida
                <input class="campo" name="rua" autocomplete="address-line1" placeholder="Nome da rua" value="${estado.endereco.rua}">
              </label>
              <label>Número
                <input class="campo" name="numero" autocomplete="address-line2" placeholder="Nº" value="${estado.endereco.numero}">
              </label>
              <label>Bairro
                <input class="campo" name="bairro" autocomplete="address-level3" placeholder="Seu bairro" value="${estado.endereco.bairro}">
              </label>
              <label>Complemento <span class="nota">(opcional)</span>
                <input class="campo" name="complemento" placeholder="Apartamento, bloco..." value="${estado.endereco.complemento}">
              </label>
              <label>Cidade
                <input class="campo" name="cidade" autocomplete="address-level2" placeholder="Sua cidade" value="${estado.endereco.cidade}">
              </label>
              <label>Estado
                <input class="campo" name="estado" autocomplete="address-level1" maxlength="2" placeholder="UF" value="${estado.endereco.estado}">
              </label>
            </div>
            <button class="botao" type="submit">Calcular frete</button>
            <p class="nota" aria-live="polite">${estado.mensagemEndereco}</p>
          </form>
        </div>

        <aside class="recibo">
          <h2>Resumo do pedido</h2>
          <dl>
            <div><dt>Subtotal (${itens} ${itens === 1 ? 'item' : 'itens'})</dt><dd>${formatarPreco(subtotal)}</dd></div>
            ${estado.desconto ? `<div><dt>Cupom</dt><dd>− ${formatarPreco(subtotal * estado.desconto)}</dd></div>` : ''}
            <div><dt>Frete</dt><dd>Calculado na próxima etapa</dd></div>
            <div class="recibo__total"><dt>Total</dt><dd>${formatarPreco(total)}</dd></div>
          </dl>
          <p class="nota">ou 6x de ${formatarPreco(total / 6)} sem juros</p>
          <button class="botao botao--cheio" data-acao="emBreve">Finalizar compra</button>

          <form data-formulario="cupom">
            <label class="rotulo" for="campo-cupom">Tem um cupom?</label>
            <div class="linha-campo">
              <input class="campo" id="campo-cupom" name="codigo" placeholder="Digite seu código">
              <button class="botao">Aplicar</button>
            </div>
            <p class="nota" aria-live="polite">${estado.mensagemCupom}</p>
          </form>
          <p class="nota">Seus dados protegidos em todas as etapas.</p>
        </aside>
      </div>
      <p class="garantias"><b>Uma escolha sem risco:</b> primeira troca grátis, pagamento seguro e envio para todo o Brasil.</p>
    </div>`;
}

/* ---------- TELA: MINHA CONTA / CADASTRO ---------- */
function telaConta() {
  return `
    <section class="conta-pagina limite">
      <nav class="migalhas" aria-label="Você está aqui"><a href="#inicio">Início</a> / Minha conta</nav>
      <header class="conta-cabecalho">
        <p class="historia-selo">CORSÁRIOS · ÁREA DO CLIENTE</p>
        <h1>Entre para a tripulação.</h1>
        <p>Crie seu cadastro e informe seus dados para facilitar suas próximas compras.</p>
      </header>
      ${estado.cadastroConcluido
        ? `<div class="conta-sucesso">
             <h2>Cadastro preenchido!</h2>
             <p>Seus dados foram recebidos nesta demonstração. Para criar contas reais, com login seguro e acesso em outros dispositivos, será necessário conectar o site a um servidor.</p>
             <button class="botao" data-acao="editarCadastro">Editar meus dados</button>
           </div>`
        : `<form class="conta-formulario" data-formulario="cadastro">
             <section class="conta-bloco">
               <h2>Seus dados</h2>
               <div class="conta-grade">
                 <label>Nome completo<input class="campo" name="nome" autocomplete="name" required placeholder="Como podemos chamar você?"></label>
                 <label>E-mail<input class="campo" name="email" type="email" autocomplete="email" required placeholder="seuemail@exemplo.com"></label>
                 <label>Telefone / WhatsApp<input class="campo" name="telefone" type="tel" autocomplete="tel" required placeholder="(00) 00000-0000"></label>
                 <label>Data de nascimento <span class="nota">(opcional)</span><input class="campo" name="nascimento" type="date" autocomplete="bday"></label>
               </div>
             </section>
             <section class="conta-bloco">
               <h2>Endereço de entrega</h2>
               <p class="nota">Informe seu CEP para preencher automaticamente rua, bairro, cidade e estado.</p>
               <div class="conta-grade">
                 <label>CEP<input class="campo" name="cep" inputmode="numeric" autocomplete="postal-code" required placeholder="00000-000" maxlength="9"></label>
                 <label>Rua / Avenida<input class="campo" name="rua" autocomplete="address-line1" required placeholder="Nome da rua"></label>
                 <label>Número<input class="campo" name="numero" required placeholder="Nº"></label>
                 <label>Bairro<input class="campo" name="bairro" autocomplete="address-level3" required placeholder="Seu bairro"></label>
                 <label>Complemento <span class="nota">(opcional)</span><input class="campo" name="complemento" autocomplete="address-line2" placeholder="Apartamento, bloco..."></label>
                 <label>Cidade<input class="campo" name="cidade" autocomplete="address-level2" required placeholder="Sua cidade"></label>
                 <label>Estado (UF)<input class="campo" name="estado" autocomplete="address-level1" required placeholder="UF" maxlength="2"></label>
               </div>
               <p class="conta-mensagem" aria-live="polite"></p>
             </section>
             <section class="conta-bloco">
               <h2>Segurança</h2>
               <div class="conta-grade conta-grade--seguranca">
                 <label>Crie uma senha<input class="campo" name="senha" type="password" autocomplete="new-password" minlength="8" required placeholder="Mínimo de 8 caracteres"></label>
                 <label>Confirme sua senha<input class="campo" name="confirmarSenha" type="password" autocomplete="new-password" minlength="8" required placeholder="Digite a senha novamente"></label>
               </div>
             </section>
             <label class="conta-termos"><input type="checkbox" name="termos" required> Li e concordo com a Política de Privacidade e com o uso dos dados para esta demonstração.</label>
             <button class="botao botao--amarelo" type="submit">Criar cadastro</button>
             <p class="nota conta-aviso">Esta versão é uma demonstração visual: não cria uma conta real nem armazena senha. A autenticação segura depende de integração com um servidor.</p>
           </form>`}
    </section>`;
}

/* ---------- TELA: HISTÓRIA ---------- */
function telaHistoria() {
  return `
    <div class="historia-pagina">
      <header class="historia-cabecalho limite">
        <nav class="migalhas" aria-label="Você está aqui">
          <a href="#inicio">Início</a> / Nossa história
        </nav>
        <p class="historia-selo">CORSÁRIOS BAJA · DESDE OUTUBRO DE 2011</p>
        <h1>Uma história construída com propósito, conhecimento e espírito de equipe.</h1>
        <p class="historia-intro">A CORSÁRIOS BAJA é uma equipe estudantil do IF Sudeste MG que transforma conhecimento em prática por meio do projeto, da construção e do desenvolvimento de veículos off-road.</p>
      </header>

      <section class="historia-manifesto limite">
        <div class="historia-manifesto__texto">
          <p class="historia-etiqueta">Nossa trajetória</p>
          <h2>Mais do que construir um carro, formar pessoas.</h2>
          <p>Desde sua criação, em outubro de 2011, a equipe reúne estudantes em torno de um desafio: desenvolver um protótipo off-road competitivo enquanto cada integrante aprende, compartilha conhecimento e cresce pessoal e profissionalmente.</p>
          <p>O trabalho envolve muito mais do que a pista. Gestão, planejamento, projeto, fabricação, testes e colaboração fazem parte de uma experiência que aproxima a teoria da realidade e incentiva a busca constante por soluções.</p>
        </div>
        <div class="historia-destaque">
          <span>2011</span>
          <p>O início de uma jornada de aprendizado, engenharia e trabalho coletivo.</p>
        </div>
      </section>

      <section class="historia-pilares limite">
        <p class="historia-etiqueta">O que nos move</p>
        <h2>Missão, visão e valores.</h2>
        <div class="historia-cards">
          <article class="historia-card">
            <span>01 / MISSÃO</span>
            <h3>Projetar. Construir. Compartilhar.</h3>
            <p>Desenvolver um carro competitivo e, ao mesmo tempo, capacitar os integrantes e transmitir conhecimento a outros estudantes e equipes.</p>
          </article>
          <article class="historia-card">
            <span>02 / VISÃO</span>
            <h3>Ser referência.</h3>
            <p>Ser reconhecida pelo conhecimento e pela qualidade do trabalho dentro do Instituto e na região, buscando estar entre as dez melhores equipes do Sudeste.</p>
          </article>
          <article class="historia-card">
            <span>03 / VALORES</span>
            <h3>Uma equipe, muitos talentos.</h3>
            <p>Trabalho em equipe, respeito, ética, comprometimento, responsabilidade, proatividade, liderança, excelência, aprendizagem e organização orientam nossa caminhada.</p>
          </article>
        </div>
      </section>

      <section class="historia-atuacao">
        <div class="limite historia-atuacao__conteudo">
          <p class="historia-etiqueta">Na prática</p>
          <h2>Conhecimento que ganha forma.</h2>
          <p>Da concepção aos testes, diferentes áreas trabalham em conjunto para desenvolver o protótipo: sistemas mecânicos e estruturais, suspensão e direção, frenagem, powertrain, eletroeletrônica, design, ergonomia, gestão e comunicação.</p>
          <p>Essa integração fortalece a formação técnica, estimula a liderança e aproxima a equipe de estudantes, instituições, empresas, patrocinadores e comunidade por meio de parcerias e ações.</p>
        </div>
      </section>

      <section class="historia-final limite">
        <p class="historia-etiqueta">Vista essa história</p>
        <h2>Uma identidade que vai além da pista.</h2>
        <p>As peças da CORSÁRIOS carregam as cores e o espírito de uma equipe movida por desafios, criatividade e união. Escolha sua rota e faça parte dessa jornada. Mais do que adquirir uma peça, você estará contribuindo diretamente para o desenvolvimento da equipe, ajudando a financiar a construção, evolução e manutenção do nosso protótipo Baja SAE. Cada compra é um incentivo para levar nosso projeto ainda mais longe!</p>
        <a class="botao botao--amarelo" href="#colecao">Conheça a coleção</a>
      </section>
    </div>`;
}


/* ============================ 4. ROTEADOR ============================ */
// Telas que têm endereço próprio (#colecao, #sacola...). O início e o produto são tratados à parte
const rotas = {
  colecao:   { tela: telaColecao,   titulo: 'Novidades · CORSÁRIOS' },
  favoritos: { tela: telaFavoritos, titulo: 'Favoritos · CORSÁRIOS' },
  sacola:    { tela: telaSacola,    titulo: 'Sua sacola · CORSÁRIOS' },
  conta:     { tela: telaConta,     titulo: 'Minha conta · CORSÁRIOS' },
  historia:  { tela: telaHistoria,  titulo: 'Nossa História · CORSÁRIOS' }
};

// Lê o endereço (ex.: #produto-bota), escolhe a tela e desenha. Sendo bem sincero quando o Claude sugeriu adicionar isso eu não entendi bem e ainda não entendi mas ficou bacana
function desenharTela(voltarAoTopo) {
  const rota = location.hash.slice(1) || 'inicio';
  let html = telaInicio();
  let titulo = TITULO_PADRAO;

  if (rota.startsWith('produto-')) {
    const produto = acharProduto(rota.replace('produto-', ''));
    html = telaProduto(produto ? produto.id : '');
    if (produto) titulo = produto.nome + ' · CORSÁRIOS';
  } else if (rotas[rota]) {
    html = rotas[rota].tela();
    titulo = rotas[rota].titulo;
  }

  areaDeConteudo.innerHTML = html;
  document.title = titulo;
  atualizarContadores();

  if (voltarAoTopo) window.scrollTo(0, 0);
  animarTela();
}

window.addEventListener('hashchange', (evento) => {
  introPendente = true;
  estado.fotoAtual = 0;

  // Trocar de cor (camisa amarela -> azul) mantém o tamanho escolhido e a rolagem da página
  const idDoEndereco = (url) => (url.split('#')[1] || '').replace('produto-', '');
  const antes = acharProduto(idDoEndereco(evento.oldURL));
  const depois = acharProduto(idDoEndereco(evento.newURL));
  const trocouDeCor = Boolean(antes && depois && antes.grupoCor && antes.grupoCor === depois.grupoCor);

  if (!trocouDeCor) estado.tamanhoEscolhido = 'M';
  desenharTela(!trocouDeCor);
});


/* ============================ 5. EVENTOS ============================ */
// Um único "ouvinte" de cliques para o site inteiro: cada botão carrega
// no HTML um data-acao dizendo o que deve acontecer.
const acoesDeClique = {
  categoria({ valor }, evento) {          // menu,rodapé
    evento.preventDefault();
    estado.filtros.categoria = valor;
    estado.filtros.cor = '';
    estado.filtros.busca = '';
    irPara('colecao');
  },
  filtrar({ campo, valor }) {             // filtros da barra lateral
    estado.filtros[campo] = valor;
    desenharTela(false);
  },
  limparFiltros() {
    estado.filtros = { categoria: '', cor: '', busca: '', ordem: 'relevantes' };
    desenharTela(false);
  },
  favoritar({ id }, evento) {
    evento.preventDefault();
    alternarFavorito(id);
  },
  tamanho({ valor }) {
    estado.tamanhoEscolhido = valor;
    desenharTela(false);
  },
  foto({ indice }) {                       // miniaturas da página do produto
    const produto = acharProduto(location.hash.slice(1).replace('produto-', ''));
    const foto = produto && fotosDoProduto(produto)[Number(indice)];
    if (!foto) return;
    estado.fotoAtual = Number(indice);
    const principal = document.getElementById('foto-principal');
    principal.src = foto.src;
    principal.alt = foto.rotulo ? `${produto.nome} · ${foto.rotulo}` : produto.nome;
    document.querySelectorAll('[data-acao="foto"]').forEach((botao) =>
      botao.setAttribute('aria-pressed', botao.dataset.indice === String(indice)));
  },
  adicionar({ id }) {
    adicionarASacola(id);
  },
  mais({ indice }) {
    estado.sacola[Number(indice)].quantidade += 1;
    desenharTela(false);
  },
  menos({ indice }) {
    const item = estado.sacola[Number(indice)];
    item.quantidade = Math.max(1, item.quantidade - 1);
    desenharTela(false);
  },
  remover({ indice }) {
    estado.sacola.splice(Number(indice), 1);
    desenharTela(false);
  },
  historia() {
    irPara('historia');
  },
  editarCadastro() {
    estado.cadastroConcluido = false;
    desenharTela(false);
  },
  emBreve() {
    mostrarAviso('Esta página ainda não existe nesta versão do site.');
  }
};

document.addEventListener('click', (evento) => {
  const botao = evento.target.closest('[data-acao]');
  if (!botao) return;
  const acao = acoesDeClique[botao.dataset.acao];
  if (acao) acao(botao.dataset, evento);
});

// Formulários: busca, endereço de entrega, cupom e tripulação
const acoesDeFormulario = {
  busca(dados) {
    estado.filtros = { categoria: '', cor: '', busca: dados.get('texto').trim(), ordem: 'relevantes' };
    irPara('colecao');
  },
  endereco(dados) {
    estado.endereco = Object.fromEntries(['cep', 'rua', 'numero', 'bairro', 'complemento', 'cidade', 'estado'].map((campo) => [campo, (dados.get(campo) || '').trim()]));
    const cepValido = estado.endereco.cep.replace(/\D/g, '').length === 8;
    const camposObrigatorios = ['rua', 'numero', 'bairro', 'cidade', 'estado'];
    const preenchidos = camposObrigatorios.every((campo) => estado.endereco[campo]);
    estado.mensagemEndereco = cepValido && preenchidos
      ? 'Endereço preenchido! O cálculo de frete ainda não está disponível nesta versão.'
      : 'Confira o CEP e preencha rua, número, bairro, cidade e estado.';
    desenharTela(false);
  },
  cupom(dados) {
    const codigo = dados.get('codigo').trim().toUpperCase();
    if (codigo === CUPOM_VALIDO) {
      estado.desconto = DESCONTO_DO_CUPOM;
      estado.mensagemCupom = 'Cupom aplicado: 10% de desconto.';
    } else {
      estado.mensagemCupom = 'Cupom inválido. Confira o código e tente de novo.';
    }
    desenharTela(false);
  },
  cadastro(dados) {
    const cep = (dados.get('cep') || '').replace(/\D/g, '');
    if (dados.get('senha') !== dados.get('confirmarSenha')) {
      mostrarAviso('As senhas não coincidem. Confira e tente novamente.');
      return;
    }
    if (cep.length !== 8) {
      mostrarAviso('Informe um CEP válido com 8 números.');
      return;
    }
    estado.dadosCadastro = Object.fromEntries(
      ['nome', 'email', 'telefone', 'cep', 'rua', 'numero', 'bairro', 'complemento', 'cidade', 'estado']
        .map((campo) => [campo, (dados.get(campo) || '').trim()])
    );
    estado.cadastroConcluido = true;
    desenharTela(false);
    mostrarAviso('Cadastro demonstrativo preenchido com sucesso.');
  }
};

document.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const acao = acoesDeFormulario[evento.target.dataset.formulario];
  if (acao) acao(new FormData(evento.target));
});

// Busca e ordenação da Coleção: atualizam só a grade enquanto a pessoa digita mesma coisa do primeiro, está imperfeito
document.addEventListener('input', (evento) => {
  const campo = evento.target;

  if (campo.id === 'campo-busca') {
    estado.filtros.busca = campo.value;
    document.getElementById('grade-colecao').innerHTML = htmlDaGrade();
  }

  // Consulta o ViaCEP assim que o CEP tiver os oito dígitos.
  if (campo.matches('input[name="cep"]')) {
    const cep = campo.value.replace(/\D/g, '').slice(0, 8);
    campo.value = cep.length > 5 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep;
    if (cep.length === 8 && campo.dataset.ultimoCepConsultado !== cep) {
      campo.dataset.ultimoCepConsultado = cep;
      buscarEnderecoPorCep(campo.form, cep);
    }
    if (cep.length < 8) campo.dataset.ultimoCepConsultado = '';
  }
});

document.addEventListener('change', (evento) => {
  if (evento.target.id === 'campo-ordem') {
    estado.filtros.ordem = evento.target.value;
    document.getElementById('grade-colecao').innerHTML = htmlDaGrade();
  }
});


/* ============================ 6. MOVIMENTO ============================ */
// Usa a biblioteca GSAP (JavaScript de terceiros, carregada no index.html). Só joguei no Claude pra organizar isso
function animarTela() {
  if (!window.gsap || semMovimento) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.getAll().forEach((gatilho) => gatilho.kill());
  const rolagem = { trigger: '.heroi', start: 'top top', end: 'bottom top', scrub: true };

  if (document.querySelector('.heroi')) {
    if (introPendente) {                         // entrada: letras sobem, foto "respira"
      gsap.from('.heroi__titulo .linha > span', { yPercent: 110, duration: 1.1, stagger: .12, ease: 'expo.out' });
      gsap.from('.heroi__foto', { scale: 1.15, duration: 1.8, ease: 'expo.out' });
      gsap.from('.heroi__base', { opacity: 0, y: 24, duration: .9, delay: .7 });
    }
    gsap.to('.heroi__foto', { yPercent: 10, ease: 'none', scrollTrigger: rolagem });
    gsap.to('.heroi__titulo', { xPercent: -5, ease: 'none', scrollTrigger: rolagem });
  }
  if (introPendente) {                           // cartões surgem conforme a rolagem
    gsap.utils.toArray('.cartao').forEach((cartao) =>
      gsap.from(cartao, { y: 60, opacity: 0, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: cartao, start: 'top 92%' } }));
  }
  introPendente = false;
}

// Primeira vez que a página abre
desenharTela(false);
