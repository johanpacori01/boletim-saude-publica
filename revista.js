// Filtros da edição, ligação entre mapa e manchetes, edição seguinte e idioma preferido. Sem este arquivo a revista continua legível.
{
  const um = s => document.querySelector(s), todos = s => [...document.querySelectorAll(s)], corpo = document.body, raiz = um('link[rel=stylesheet]').getAttribute('href').replace('estilo.css', '');
  const guardar = v => { try { localStorage.setItem('idioma', v); } catch (e) {} };
  const lembrar = () => { try { return localStorage.getItem('idioma'); } catch (e) { return null; } };
  for (const a of todos('[data-lingua]')) a.addEventListener('click', () => guardar(a.dataset.lingua));
  if (corpo.classList.contains('entrada') && !corpo.classList.contains('perdida')) {
    const pedido = [lembrar(), ...(navigator.languages || [navigator.language || ''])].map(x => String(x || '').slice(0, 2).toLowerCase()).find(x => ['pt', 'en', 'es'].includes(x));
    if (pedido) location.replace(pedido + '/');
  }
  // Foto que a fonte tirou do ar: some junto com a moldura e o crédito
  for (const img of todos('.foto img')) { const tirar = () => img.closest('figure').remove(); if (img.complete && !img.naturalWidth) tirar(); else img.addEventListener('error', tirar); }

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
      vazio.hidden = artigos.some(a => !a.hidden);
    };
    filtro.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tema = b.dataset.filtro; aplicar(); } });
    lugar.addEventListener('change', aplicar);
    // Um link para uma notícia escondida pelo filtro volta a mostrar todas
    document.addEventListener('click', e => { const a = e.target.closest('a[href^="#n"]'); if (a && um(a.hash)?.hidden) { tema = ''; lugar.value = ''; aplicar(); } });
  }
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
    a.textContent = passos.dataset.seguinte + ': ' + new Intl.DateTimeFormat(lingua, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(seguinte + 'T12:00:00Z')); passos.append(a);
  }).catch(() => {});

  const dia = um('form.dia');
  if (dia) { dia.hidden = false; dia.addEventListener('submit', e => { e.preventDefault(); const quer = dia.querySelector('input').value, a = todos('[data-dia]').find(x => x.dataset.dia === quer); if (a) location.href = a.href; else dia.querySelector('[role=status]').textContent = dia.dataset.sem; }); }
}
