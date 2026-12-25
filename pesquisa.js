// Pesquisa nas edições publicadas. Tudo acontece no aparelho do leitor: nada do que ele digita é enviado para outro lugar.
// As notícias ficam em arquivos por idioma e mês (dados/pt-2026-12.json). Primeiro vêm os dois meses mais novos; os outros, quando forem pedidos.
{
  const um = s => document.querySelector(s), D = JSON.parse(um('#dados').textContent), B = D.textos, lingua = document.documentElement.lang, l = lingua.slice(0, 2);
  const f = um('.busca'), lista = um('.resultados'), conta = um('.conta'), mais = um('.continuar button'), C = f.elements, CAMPOS = ['q', 'tema', 'pais', 'tipo', 'origem', 'de', 'ate'], POR_VEZ = 20;
  const normal = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const dataLonga = d => new Intl.DateTimeFormat(lingua, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d.slice(0, 10) + 'T12:00:00Z')) + (d.length > 10 ? ' (' + d.slice(11) + ')' : ''); // outra edição do mesmo dia
  const no = (nome, classe, texto) => { const e = document.createElement(nome); if (classe) e.className = classe; if (texto !== undefined) e.textContent = texto; return e; };
  let noticias = [], mostrar = POR_VEZ, falhou = false; const lidos = new Set();

  const ler = async meses => {
    const novos = meses.filter(m => D.meses.includes(m) && !lidos.has(m)); if (!novos.length) return;
    conta.textContent = B.carregando;
    for (const [m, ns] of await Promise.all(novos.map(m => fetch('../../dados/' + l + '-' + m + '.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(ns => [m, ns], () => [m, null])))) {
      if (!ns) { falhou = true; continue; }
      lidos.add(m); for (const n of ns) { n.busca = normal([n.t, n.r, n.o, n.f, n.l.join(' '), D.temas[n.c]].join(' \n ')); noticias.push(n); }
    }
    noticias.sort((a, b) => (a.e === b.e ? a.n - b.n : a.e < b.e ? 1 : -1));
    const quer = C.pais.value || C.pais.dataset.quer || '', nomes = [...new Set(noticias.flatMap(n => n.l))].sort(new Intl.Collator(lingua).compare);
    C.pais.replaceChildren(C.pais.options[0], ...nomes.map(x => new Option(x, x))); C.pais.value = nomes.includes(quer) ? quer : '';
  };
  // Palavras soltas precisam aparecer todas; o que estiver entre aspas precisa aparecer junto
  const termos = q => [...normal(q).matchAll(/"([^"]+)"|([^\s"]+)/g)].map(m => (m[1] || m[2]).trim()).filter(Boolean);
  const serve = n => { const v = k => C[k].value; return (!v('tema') || n.c === v('tema')) && (!v('pais') || n.l.includes(v('pais'))) && (!v('tipo') || n.k === v('tipo')) && (!v('origem') || n.i === v('origem')) && (!v('de') || n.e.slice(0, 10) >= v('de')) && (!v('ate') || n.e.slice(0, 10) <= v('ate')) && termos(v('q')).every(t => n.busca.includes(t)); };

  const selo = tema => { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use'); s.setAttribute('class', 'selo'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#s-' + tema); s.append(u); return s; };
  const cartao = n => {
    const li = no('li'), marca = no('div', 'marca'), texto = no('div'), h = no('h2'), a = no('a', '', n.t);
    if (D.temas[n.c]) marca.append(selo(n.c));
    a.href = '../' + n.e + '/#n' + n.n; h.append(a);
    texto.append(no('p', 'dados', [B.edicao.replace('#', dataLonga(n.e)), D.temas[n.c], n.l.join(', '), D.tipos[n.k]].filter(Boolean).join(' · ')), h, no('p', '', n.r));
    if (/^https?:\/\//i.test(n.u)) { const p = no('p', 'fonte'), u = no('a', '', B.ler.replace('#', n.f)); u.href = n.u; u.rel = 'noopener external'; p.append(u); texto.append(p); }
    li.append(marca, texto); return li;
  };
  const faltam = () => D.meses.filter(m => !lidos.has(m));
  const desenhar = () => {
    const achadas = noticias.filter(serve), resta = achadas.length > mostrar;
    lista.replaceChildren(...achadas.slice(0, mostrar).map(cartao));
    conta.textContent = falhou && !noticias.length ? B.erro : !achadas.length ? B.nenhuma : achadas.length === 1 ? B.uma : B.varias.replace('#', achadas.length);
    mais.hidden = !resta && (!faltam().length || falhou); mais.textContent = resta ? B.mostrar : B.antigas;
  };
  const endereco = () => { const p = new URLSearchParams(); for (const k of CAMPOS) if (C[k].value.trim()) p.set(k, C[k].value.trim()); const s = p.toString(); history.replaceState(null, '', s ? '?' + s : location.pathname);
    p.delete('pais'); for (const a of document.querySelectorAll('[data-lingua]')) a.href = a.getAttribute('href').split('?')[0] + (p.size ? '?' + p : ''); }; // o nome do país muda com o idioma
  const atualizar = async () => { mostrar = POR_VEZ; endereco(); const de = C.de.value.slice(0, 7), ate = C.ate.value.slice(0, 7); if (de || ate) await ler(D.meses.filter(m => (!de || m >= de) && (!ate || m <= ate))); desenhar(); };

  f.hidden = false;
  const pedido = new URLSearchParams(location.search); for (const k of CAMPOS) { const v = pedido.get(k) || ''; if (k === 'pais') C.pais.dataset.quer = v; else C[k].value = v; if (C[k].selectedIndex === -1) C[k].selectedIndex = 0; } // filtro desconhecido no endereço volta para "todos"
  let espera; f.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(atualizar, 180); });
  f.addEventListener('submit', e => { e.preventDefault(); clearTimeout(espera); atualizar(); });
  f.addEventListener('reset', () => { C.pais.dataset.quer = ''; setTimeout(atualizar); });
  mais.addEventListener('click', async () => { if (mais.textContent === B.mostrar) mostrar += POR_VEZ; else await ler(faltam().slice(0, 6)); desenhar(); });
  ler(D.meses.slice(0, 2)).then(() => { C.pais.dataset.quer = ''; return atualizar(); });
}
