/* Quebra de linha dos títulos (5/12): o navegador quebra "CLASSIFICAÇÃO DO GP / DE ABU DHABI" e deixa a 1ª linha
   cheia e a 2ª curta. Aqui cada título (h1, h2, h3 só com texto) é dividido no menor número de linhas possível,
   com linhas do mesmo tamanho, sem artigo/preposição/"GP" sozinho no fim da linha. Mesma regra das artes do robô. */
(function () {
  'use strict';
  var FRACAS = /^(a|o|as|os|à|às|ao|aos|de|do|da|dos|das|e|em|no|na|nos|nas|um|uma|com|por|pra|para|pelo|pela|que|se|sem|é|x|vs|gp)$/i;

  // mede com o próprio navegador (um span dentro do título herda fonte, tamanho e caixa alta):
  // o canvas às vezes mede com outra fonte e as linhas quebravam sozinhas
  function medir(el) {
    var span = document.createElement('span');
    span.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:0;top:0';
    el.appendChild(span);
    var cache = {};
    var f = function (t) {
      if (!(t in cache)) { span.textContent = t; cache[t] = span.getBoundingClientRect().width; }
      return cache[t];
    };
    f.fim = function () { span.remove(); };
    return f;
  }

  // nomes que não podem quebrar no meio ("GP DE ABU / DHABI")
  var NOMES = ['Abu Dhabi', 'Las Vegas', 'São Paulo', 'Red Bull', 'Aston Martin', 'Cidade do México', 'Arábia Saudita',
    'Estados Unidos', 'Yas Marina', 'Monte Carlo', 'Racing Bulls', 'Grande Prêmio', 'Fórmula 1', 'Fórmula E'];
  function juntarNomes(t) {
    NOMES.forEach(function (nome) {
      t = t.replace(new RegExp(nome.replace(/ /g, '\\s+'), 'gi'), function (m) { return m.replace(/\s+/g, '\u00a0'); });
    });
    return t;
  }

  function linhasNaTela(el) {  // quantas linhas o título ocupa de fato (topos diferentes dos pedaços de texto)
    var r = document.createRange(), topos = {};
    r.selectNodeContents(el);
    Array.prototype.forEach.call(r.getClientRects(), function (q) { if (q.width > 1) topos[Math.round(q.top / 4)] = 1; });
    return Object.keys(topos).length;
  }

  function equilibrar(el, folga) {
    if (!el.dataset.textoOriginal) {
      if (el.children.length) return;              // título com link/negrito dentro: deixa o navegador
      el.dataset.textoOriginal = el.textContent.replace(/\s+/g, ' ').trim();
    }
    var texto = el.dataset.textoOriginal, p = juntarNomes(texto).split(' ');
    el.textContent = texto;                         // mede com o texto corrido (senão o título "encolhe" a cada vez)
    var cs0 = getComputedStyle(el);
    var largura = (el.clientWidth - parseFloat(cs0.paddingLeft) - parseFloat(cs0.paddingRight)) * (folga || 0.98);
    if (p.length < 3 || largura < 50) { el.textContent = texto; return; }
    var w = medir(el);
    var larg = function (i, j) { return w(p.slice(i, j).join(' ')); };  // mede a linha inteira, do jeito que vai aparecer
    // menor número de linhas (guloso)
    var n = 1, inicio = 0;
    for (var i = 1; i < p.length; i++) {
      if (larg(inicio, i + 1) > largura) { n++; inicio = i; }
    }
    if (n === 1) { w.fim(); el.textContent = texto; return; }
    var memo = {};
    function melhor(i, linhas) {
      var chave = i + ':' + linhas;
      if (memo[chave]) return memo[chave];
      var r = { custo: Infinity, cortes: [] };
      if (linhas === 1) {
        var l = larg(i, p.length);
        if (l <= largura) r = { custo: Math.pow(largura - l, 2), cortes: [] };
        return (memo[chave] = r);
      }
      for (var j = i + 1; j <= p.length - linhas + 1; j++) {
        var lj = larg(i, j);
        if (lj > largura) break;
        var custo = Math.pow(largura - lj, 2) + (FRACAS.test(p[j - 1].replace(/[.,:;!?"“”()]/g, '')) ? Math.pow(largura * 0.8, 2) : 0);
        var resto = melhor(j, linhas - 1);
        if (custo + resto.custo < r.custo) r = { custo: custo + resto.custo, cortes: [j].concat(resto.cortes) };
      }
      return (memo[chave] = r);
    }
    // se toda divisão em n linhas deixa palavra fraca no fim, uma linha a mais pode sair melhor
    var m = melhor(0, n);
    var extra = n + 1 <= p.length ? melhor(0, n + 1) : { custo: Infinity };
    if (extra.custo + Math.pow(largura * 0.35, 2) < m.custo) m = extra;
    w.fim();
    if (m.custo === Infinity) { el.textContent = texto; return; }
    var limites = [0].concat(m.cortes, [p.length]), partes = [];
    for (var a = 0; a < limites.length - 1; a++) partes.push(p.slice(limites[a], limites[a + 1]).join(' '));
    el.textContent = '';
    partes.forEach(function (linha, k) {
      if (k) el.appendChild(document.createElement('br'));
      el.appendChild(document.createTextNode(linha));
    });
    // a medida do navegador é um pouco diferente da nossa: se alguma linha quebrou sozinha, refaz com folga maior
    if (linhasNaTela(el) > partes.length && (folga || 0.98) > 0.8) equilibrar(el, (folga || 0.98) - 0.06);
  }

  function tudo() { document.querySelectorAll('h1, h2, h3').forEach(function (el) { equilibrar(el); }); }
  var espera;
  window.addEventListener('resize', function () { clearTimeout(espera); espera = setTimeout(tudo, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(tudo);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tudo); else tudo();
  window.equilibrarTitulos = tudo;  // quem monta título por JavaScript (carrossel, mais lidas) pode chamar de novo
})();
