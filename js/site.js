// O disjuntor da abertura gira com a rolagem e pousa na área "Elétrica".
// O movimento só acontece enquanto a pessoa rola a página. Com "Reduzir Movimento"
// ligado, o disjuntor continua girando, mas as placas de vidro ficam paradas.
// Sem JavaScript ficam as fotos paradas.
(function () {
  var palco = document.getElementById('palco'), pouso = document.getElementById('pouso');
  var parado = matchMedia('(prefers-reduced-motion: reduce)');
  if (!palco || !pouso) return;

  var TOTAL = 44, pequeno = innerWidth <= 800;
  var lado = pequeno ? 600 : 960, pasta = 'img/seq/' + lado + '/';
  var quadros = [], ultimo = -1, pedido = false, a, b, inicio, fim;
  var tela = document.createElement('canvas'), ctx = tela.getContext('2d');
  // A tela é maior que os quadros para o disjuntor ficar nítido quando parado na abertura.
  var nitido = pequeno ? 900 : 1600;
  tela.id = 'viajante'; tela.width = tela.height = nitido; tela.setAttribute('aria-hidden', 'true');

  var vidros = parado.matches ? [] : [].slice.call(document.querySelectorAll('[data-ritmo]'));
  var vazio = new Image(); vazio.className = 'vazio'; vazio.alt = '';
  var sombra = new Image(); sombra.className = 'vazio'; sombra.alt = '';

  // Espera a imagem chegar; se a rede falhar, tenta mais duas vezes.
  function baixar(q, url, vezes) {
    return new Promise(function (ok, erro) {
      q.onload = ok;
      q.onerror = function () {
        if (!vezes) return erro();
        setTimeout(function () { baixar(q, url + (url.indexOf('?') < 0 ? '?r=' : '') + vezes, vezes - 1).then(ok, erro); }, 600);
      };
      q.src = url;
    });
  }
  function carregar(i) {
    var q = new Image(); quadros[i] = q;
    return baixar(q, i ? pasta + (i < 10 ? '0' : '') + i + '.webp' : 'img/disjuntor' + (pequeno ? '-900' : '') + '.webp', 2)
      .then(function () { q.pronto = true; });
  }
  function caixa(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + scrollX, y: r.top + scrollY, w: r.width };
  }
  function medir() {
    a = caixa(palco); b = caixa(pouso);
    inicio = 0;
    // Termina quando a área "Elétrica" está centralizada na tela.
    // ou antes, na posição em que o link "Produtos" para a rolagem.
    fim = Math.max(200, Math.min(b.y + b.w / 2 - innerHeight * 0.54, caixa(document.getElementById('produtos')).y - 92));
    tela.style.width = tela.style.height = b.w + 'px';
    ultimo = -1; desenhar();
  }
  function desenhar() {
    pedido = false;
    var t = Math.min(1, Math.max(0, (scrollY - inicio) / (fim - inicio)));
    var e = t * t * (3 - 2 * t);
    var w = a.w + (b.w - a.w) * e, x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * t;
    tela.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + w / b.w + ')';
    var n = Math.round(t * (TOTAL - 1)), k = n;
    while (k > 0 && !(quadros[k] && quadros[k].pronto)) k--;
    if (k !== ultimo && quadros[k] && quadros[k].pronto) {
      ctx.clearRect(0, 0, nitido, nitido); ctx.drawImage(quadros[k], 0, 0, nitido, nitido); ultimo = k;
    }
    sombra.style.opacity = t > 0.93 ? 1 : 0;
    if (scrollY < innerHeight) vidros.forEach(function (v) {
      v.style.transform = 'translate3d(0,' + scrollY * v.dataset.ritmo + 'px,0)';
    });
  }
  function pedir() { if (!pedido) { pedido = true; requestAnimationFrame(desenhar); } }

  Promise.all([carregar(0), baixar(vazio, 'img/eletrica-vazio.webp', 2), baixar(sombra, 'img/eletrica-sombra.webp', 2)]).then(function () {
    pouso.append(vazio, sombra);
    document.body.appendChild(tela);
    medir();
    document.documentElement.classList.add('animado');
    addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', medir);
    addEventListener('load', medir);
    if (document.fonts) document.fonts.ready.then(medir);
    if (window.ResizeObserver) new ResizeObserver(medir).observe(document.getElementById('conteudo'));
    // Primeiro um quadro a cada quatro, depois o restante.
    var ordem = [], i;
    for (i = 4; i < TOTAL; i += 4) ordem.push(i);
    ordem.push(TOTAL - 1);
    for (i = 1; i < TOTAL - 1; i++) if (i % 4) ordem.push(i);
    (function proximo() {
      var lote = ordem.splice(0, 6);
      if (lote.length) Promise.all(lote.map(function (n) { return carregar(n).catch(function () {}); })).then(function () { pedir(); proximo(); });
    })();
  }).catch(function () {});
})();
