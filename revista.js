// Filtros da edição, ligação entre mapa e manchetes, troca de idioma no mesmo ponto da leitura, edição seguinte e idioma preferido. Sem este arquivo a revista continua legível.
{
  const um = s => document.querySelector(s), todos = s => [...document.querySelectorAll(s)], corpo = document.body, raiz = um('link[rel=stylesheet]').getAttribute('href').replace('estilo.css', '');
  const guardar = v => { try { localStorage.setItem('idioma', v); } catch (e) {} };
  const lembrar = () => { try { return localStorage.getItem('idioma'); } catch (e) { return null; } };
  for (const a of todos('[data-lingua]')) a.addEventListener('click', () => { guardar(a.dataset.lingua); lembrarPonto(a); });
  if (corpo.classList.contains('entrada') && !corpo.classList.contains('perdida')) {
    const pedido = [lembrar(), ...(navigator.languages || [navigator.language || ''])].map(x => String(x || '').slice(0, 2).toLowerCase()).find(x => ['pt', 'en', 'es'].includes(x));
    if (pedido) location.replace(pedido + '/');
  }
  // Foto que a fonte tirou do ar: some junto com a moldura e o crédito
  for (const img of todos('.foto img')) { const tirar = () => img.closest('figure').remove(); if (img.complete && !img.naturalWidth) tirar(); else img.addEventListener('error', tirar); }

  // Troca de idioma: guarda a notícia que está na tela e o filtro escolhido. A página do outro idioma abre no mesmo ponto, para comparar as frases.
  // As três páginas têm as mesmas partes, na mesma ordem: basta anotar qual parte está a 40% da altura da tela e quanto dela já passou.
  const PARTES = ['article h3', 'article .resumo', 'article .fonte', 'article .ficha', 'article', '.manchetes li', '.mais li', '.historico li', '.grupo > h2', '.filtro', '.mapa', '.abre', '.rodape'], linha = () => innerHeight * 0.4;
  let voltarFiltro = () => {}, filtroAtual = () => ({});
  const lembrarPonto = a => {
    const y = linha(), ponto = { para: new URL(a.href).pathname, quando: Date.now(), foco: a.matches(':focus-visible'), ...filtroAtual() };
    if (scrollY > 8) {
      let perto = null;
      for (const s of PARTES) { todos(s).forEach((e, i) => { const r = e.getBoundingClientRect(); if (!r.height || perto?.longe === 0) return; const longe = Math.max(r.top - y, y - r.bottom, 0);
        if (!perto || longe < perto.longe) perto = { s, i, longe, parte: longe ? (r.top > y ? 0 : 1) : (y - r.top) / r.height, sobra: longe * (r.top > y ? 1 : -1) }; }); if (perto?.longe === 0) break; }
      Object.assign(ponto, perto);
    }
    try { sessionStorage.setItem('troca', JSON.stringify(ponto)); } catch (e) {}
  };
  const voltarAoPonto = () => {
    let p = null; try { p = JSON.parse(sessionStorage.getItem('troca')); sessionStorage.removeItem('troca'); } catch (e) {}
    if (!p || p.para !== location.pathname || Date.now() - p.quando > 20000) return;
    voltarFiltro(p);
    if (p.foco) um('.linguas [aria-current]')?.focus({ preventScroll: true });
    // Quem está comparando vai trocar de novo: as outras páginas já ficam na memória do navegador
    for (const a of todos('.linguas a:not([aria-current])')) fetch(a.href).catch(() => {});
    if (!p.s) return;
    let mexeu = false; const ajustar = () => { const e = todos(p.s)[p.i]; if (mexeu || !e) return; const r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height * p.parte + p.sobra - linha(), behavior: 'instant' }); };
    for (const g of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(g, () => { mexeu = true; }, { once: true, passive: true });
    ajustar(); addEventListener('load', ajustar, { once: true }); document.addEventListener('load', e => { if (e.target.matches?.('.foto img')) ajustar(); }, true); setTimeout(() => { mexeu = true; }, 4000); // as fotos mudam a altura da página enquanto carregam
  };

  const filtro = um('.filtro');
  if (filtro) {
    filtro.hidden = false;
    const botoes = [...filtro.querySelectorAll('button')], lugar = filtro.querySelector('select'), artigos = todos('article'), vazio = um('.vazio');
    let tema = ''; lugar.value = '';
    const aplicar = () => {
      const ligado = Boolean(tema || lugar.value);
      for (const b of botoes) b.setAttribute('aria-pressed', String(b.dataset.filtro === tema));
      for (const a of artigos) a.hidden = Boolean(tema && a.dataset.tema !== tema) || Boolean(lugar.value && !a.dataset.lugares.split('|').includes(lugar.value));
      for (const g of todos('.grupo')) g.hidden = ligado && !g.querySelector('article:not([hidden])');
      for (const m of todos('.mais')) m.hidden = ligado; // estas manchetes não têm tema nem país
      vazio.hidden = artigos.some(a => !a.hidden);
    };
    filtro.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tema = b.dataset.filtro; aplicar(); } });
    lugar.addEventListener('change', aplicar);
    // O nome do país muda com o idioma: ele é achado de novo pela posição na lista de lugares de uma das notícias
    const lista = a => a.dataset.lugares.split('|');
    filtroAtual = () => { const k = lugar.value ? artigos.findIndex(a => lista(a).includes(lugar.value)) : -1; return { tema, artigo: k, lugar: k < 0 ? -1 : lista(artigos[k]).indexOf(lugar.value) }; };
    voltarFiltro = p => { if (botoes.some(b => b.dataset.filtro === p.tema)) tema = p.tema; if (p.artigo >= 0) lugar.value = lista(artigos[p.artigo] || artigos[0])[p.lugar] || ''; if (lugar.selectedIndex < 0) lugar.value = ''; aplicar(); };
    // Um link para uma notícia escondida pelo filtro volta a mostrar todas
    document.addEventListener('click', e => { const a = e.target.closest('a[href^="#n"]'); if (a && um(a.hash)?.hidden) { tema = ''; lugar.value = ''; aplicar(); } });
  }
  if (!um('.busca')) voltarAoPonto(); // a pesquisa já leva os próprios filtros no endereço

  for (const a of todos('.manchetes a, .pino a, .solta a')) {
    const iguais = todos('.pino a[href="' + a.hash + '"], .solta a[href="' + a.hash + '"]');
    a.addEventListener('pointerenter', () => iguais.forEach(x => x.classList.add('vivo')));
    a.addEventListener('pointerleave', () => iguais.forEach(x => x.classList.remove('vivo')));
  }

  // A página de uma edição antiga não é refeita: o link para a edição seguinte vem da lista de edições
  const passos = um('.passos'), data = corpo.dataset.edicao;
  if (passos && data) fetch(raiz + 'dados/edicoes.json').then(r => (r.ok ? r.json() : [])).then(lista => {
    const seguinte = lista.filter(d => d > data).sort()[0]; if (!seguinte) return;
    const a = document.createElement('a'), lingua = document.documentElement.lang; a.rel = 'next'; a.href = raiz + lingua.slice(0, 2) + '/' + seguinte + '/';
    a.textContent = passos.dataset.seguinte + ': ' + new Intl.DateTimeFormat(lingua, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(seguinte.slice(0, 10) + 'T12:00:00Z')); passos.append(a);
  }).catch(() => {});

  const dia = um('form.dia');
  if (dia) { dia.hidden = false; dia.addEventListener('submit', e => { e.preventDefault(); const quer = dia.querySelector('input').value, a = todos('[data-dia]').find(x => x.dataset.dia === quer); if (a) location.href = a.href; else dia.querySelector('[role=status]').textContent = dia.dataset.sem; }); }
}
