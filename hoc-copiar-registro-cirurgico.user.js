// ==UserScript==
// @name         HOC Copiar Registro Cirúrgico (Feegow)
// @namespace    https://github.com/Nicker2
// @version      1.1.0
// @description  No formulário "REGISTROS CIRÚRGICOS DE ENFERMAGEM" do prontuário do Feegow, coloca o botão "Copiar de outro paciente" ao lado esquerdo de "Logs". Você informa o ID do paciente que tem os dados e ele preenche a tabela (PROCEDIMENTO até ENFERMEIRO RT) e os textos (SINAIS VITAIS, EVOLUÇÕES e assinatura) com o último registro ativo desse paciente. Mantém NOME, PRONTUÁRIO, DATA DE NASCIMENTO, DATA e CONVÊNIO do paciente atual. Só lê a timeline do outro paciente (não grava nele); no paciente atual só preenche o formulário aberto, que o próprio Feegow salva. Já vem com o Core da Feegow Enhanced Suite (item "Copiar Registro Cirúrgico" na engrenagem); com o Core instalado, este avulso não é necessário.
// @author       Nicolas Bonza Cavalari Borges
// @match        https://*.feegow.com/*
// @match        https://feegow.com/*
// @match        https://*.feegow.com.br/*
// @match        https://feegow.com.br/*
// @icon         https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://app.feegow.com/&size=16
// @run-at       document-idle
// @grant        none
// @downloadURL  https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-copiar-registro-cirurgico.user.js
// @updateURL    https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-copiar-registro-cirurgico.meta.js
// ==/UserScript==
(function () {
  'use strict';
  // Roda uma vez só por página: o módulo pode vir do Core (cascata da Suite, na sandbox do Tampermonkey) e também do
  // script avulso (contexto da página). Quem chegar primeiro marca o <html>; o outro sai. Só o DOM é compartilhado.
  const ATIVO = 'data-hoc-copiar-registro-cirurgico-ativo';
  const raizDoc = document.documentElement;
  if (!raizDoc || raizDoc.hasAttribute(ATIVO)) return;
  raizDoc.setAttribute(ATIVO, '1.1.0');

  const TITULO = 'REGISTROS CIRURGICOS DE ENFERMAGEM';           // comparado sem acento e em maiusculas
  const MANTER = ['NOME', 'PRONTUARIO', 'DATA DE NASCIMENTO', 'DATA', 'CONVENIO']; // rotulos cujo valor NAO e copiado
  const CHAVE_ID = 'hocCopiaRegCirurgicoUltimoId';
  const MAX_PAGINAS = 8;
  const BTN_CLASSE = 'hoc-copia-reg-cirurgico';

  const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
  const rotulo = (s) => norm(s).replace(/:$/, '').trim();

  // Funções do Feegow (alt, CKEDITOR, PNotify) vivem no window da PÁGINA (no Tampermonkey: unsafeWindow).
  function janelaPagina() {
    try { if (typeof unsafeWindow !== 'undefined' && unsafeWindow) return unsafeWindow; } catch (e) { /* sem unsafeWindow */ } // eslint-disable-line no-undef
    return window;
  }
  // Roda um trecho no contexto da página (reserva quando o window da sandbox não enxerga os globais do Feegow).
  function naPagina(codigo) {
    const de = document.documentElement;
    de.removeAttribute('data-hoc-cr-ok');
    try {
      const s = document.createElement('script');
      s.textContent = '(function(){try{' + codigo + ';document.documentElement.setAttribute("data-hoc-cr-ok","1")}catch(e){document.documentElement.setAttribute("data-hoc-cr-ok","erro")}})();';
      (document.head || de).appendChild(s);
      s.remove();
    } catch (e) { return false; }
    const r = de.getAttribute('data-hoc-cr-ok');
    de.removeAttribute('data-hoc-cr-ok');
    return r === '1';
  }
  function chamarAlt() {
    try { const w = janelaPagina(); if (typeof w.alt === 'function') { w.alt(); return true; } } catch (e) { /* tenta pela página */ }
    return naPagina('if(typeof alt==="function"){alt()}else{throw 1}');
  }
  function setDataCk(id, html) {
    try {
      const w = janelaPagina();
      const ed = w.CKEDITOR && w.CKEDITOR.instances && w.CKEDITOR.instances[id];
      if (ed && typeof ed.setData === 'function') { ed.setData(html); return true; }
    } catch (e) { /* tenta pela página */ }
    return naPagina('var e=window.CKEDITOR&&CKEDITOR.instances[' + JSON.stringify(id) + '];if(!e||!e.setData){throw 1}e.setData(' + JSON.stringify(html) + ')');
  }

  const memoria = {};
  const guardado = {
    ler(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return memoria[k] || ''; } },
    gravar(k, v) { try { localStorage.setItem(k, v); } catch (e) { memoria[k] = v; } },
  };

  function avisar(texto, tipo) {
    try {
      const w = janelaPagina();
      if (typeof w.PNotify === 'function') { new w.PNotify({ title: 'Copiar registro', text: texto, type: tipo || 'info', delay: 4000 }); return; }
    } catch (e) { /* tenta pela página */ }
    // sandbox que não enxerga o PNotify do Feegow: chama pela página; só se também falhar usa o alert
    if (naPagina('if(typeof PNotify!=="function"){throw 1}new PNotify({title:"Copiar registro",text:' + JSON.stringify(texto) + ',type:' + JSON.stringify(tipo || 'info') + ',delay:4000})')) return;
    alert(texto);
  }

  // ---------- origem: busca e leitura do registro do outro paciente
  function paginaDoHtml(html) {
    return new DOMParser().parseFromString(html, 'text/html');
  }

  // Cada painel da timeline: { data (Date|null), ativo, modeloId, titulo, linhas: [[celulas...]...], blocos: [{titulo, html}] }
  function limparHtml(el) {
    el.querySelectorAll('script,style,iframe,object,embed,link,meta').forEach((n) => n.remove());
    el.querySelectorAll('*').forEach((n) => Array.from(n.attributes).forEach((at) => {
      if (/^on/i.test(at.name) || /^\s*javascript:/i.test(at.value)) n.removeAttribute(at.name);
    }));
  }

  // Campos de texto do registro (SINAIS VITAIS, EVOLUCOES, assinatura): <div class="specific-container-textarea"><p><b>TITULO </b> <br>texto...
  function lerBlocos(corpo) {
    const out = [];
    corpo.querySelectorAll('.specific-container-textarea').forEach((div) => {
      const c = div.cloneNode(true);
      limparHtml(c);
      const filhos = Array.from(c.children);
      const raiz = filhos.length === 1 && filhos[0].tagName === 'P' ? filhos[0] : c;
      let titulo = '';
      let n = raiz.firstChild;
      while (n && n.nodeType === 3 && !n.textContent.trim()) n = n.nextSibling;
      if (n && n.nodeName === 'B') {
        titulo = norm(n.textContent);
        n.remove();
        let x = raiz.firstChild;
        while (x && x.nodeType === 3 && !x.textContent.trim()) { const prox = x.nextSibling; x.remove(); x = prox; }
        if (x && x.nodeName === 'BR') x.remove();
      }
      if (!norm(raiz.textContent)) return;           // bloco vazio: nao apaga o destino
      out.push({ titulo, html: raiz.innerHTML.trim() });
    });
    return out;
  }

  function lerPaineis(doc) {
    const out = [];
    doc.querySelectorAll('.panel').forEach((p) => {
      const corpo = p.querySelector('.panel-body.timelineApp, .panel-body');
      const tab = corpo && corpo.querySelector('table');
      if (!tab) return;
      const head = p.querySelector('.panel-heading');
      const htmlHead = head ? head.innerHTML : '';
      const m = /iPront\(\s*'AE'\s*,\s*(\d+)\s*,\s*'(\d+)'/.exec(htmlHead);
      const chk = p.querySelector('input.InativarRegistroTimeline, input[id^="TimelineRegistroAtivo"]');
      const dm = /(\d{2})\/(\d{2})\/(\d{4})\s*-\s*(\d{2}):(\d{2})/.exec(head ? head.textContent : '');
      const linhas = Array.from(tab.querySelectorAll('tbody tr')).map((tr) => Array.from(tr.children).map((td) => td.textContent.replace(/\s+/g, ' ').trim()));
      out.push({
        modeloId: m ? m[2] : '',
        titulo: norm((p.querySelector('.panel-title') || {}).textContent || ''),
        ativo: chk ? !!chk.checked : true,
        data: dm ? new Date(+dm[3], +dm[2] - 1, +dm[1], +dm[4], +dm[5]) : null,
        dataTexto: dm ? dm[1] + '/' + dm[2] + '/' + dm[3] : '',
        linhas,
        blocos: lerBlocos(corpo),
      });
    });
    return out;
  }

  function ehDoModelo(painel, modeloIdAtual) {
    if (painel.modeloId && modeloIdAtual) return painel.modeloId === String(modeloIdAtual);
    return painel.titulo.indexOf(TITULO) >= 0;
  }

  async function buscarRegistro(pacienteId, modeloIdAtual) {
    let offset = 0;
    for (let pag = 0; pag < MAX_PAGINAS; pag++) {
      const qs = new URLSearchParams({ CallbackShowMore: 'ProntTimelineLoadMore', BtnShowMore: 'true', LoadMore: String(offset), PacienteID: String(pacienteId), Tipo: '|AE|' });
      const r = await fetch('timelineloadmore.asp?' + qs.toString(), { credentials: 'include' });
      if (!r.ok) throw new Error('Feegow respondeu ' + r.status + ' ao buscar o paciente ' + pacienteId + '.');
      const html = await r.text();
      const paineis = lerPaineis(paginaDoHtml(html));
      const candidatos = paineis.filter((p) => p.ativo && ehDoModelo(p, modeloIdAtual));
      if (candidatos.length) {
        candidatos.sort((a, b) => (b.data ? b.data.getTime() : 0) - (a.data ? a.data.getTime() : 0));
        return candidatos[0];
      }
      if (!paineis.length) return null;   // acabou a timeline
      const prox = /ProntTimelineLoadMore\(\s*(\d+)\s*\)/.exec(html);
      const novo = prox ? parseInt(prox[1], 10) : offset + paineis.length;
      if (novo <= offset) return null;
      offset = novo;
    }
    return null;
  }

  // ---------- destino: tabela do formulario aberto
  function tabelaDestino(raiz) {
    const tbodys = Array.from(raiz.querySelectorAll('tbody[id^="tb_"]'));
    return tbodys.find((tb) => Array.from(tb.querySelectorAll('input[type="text"]')).some((i) => rotulo(i.value) === 'ENFERMEIRO RT')) || null;
  }

  function linhasDestino(tbody) {
    return Array.from(tbody.querySelectorAll('tr')).filter((tr) => !tr.classList.contains('hidden') && tr.querySelectorAll('input[type="text"]').length >= 2)
      .map((tr) => ({ tr, inputs: Array.from(tr.querySelectorAll('input[type="text"]')) }));
  }

  function setarValor(input, valor) {
    const proto = Object.getPrototypeOf(input);
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(input, valor); else input.value = valor;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // Cada linha tem pares [rotulo, valor, rotulo, valor]. Casa a linha pelo primeiro rotulo; dentro dela, par por par.
  function aplicar(origem, destino) {
    const porRotulo = new Map();
    origem.forEach((cels) => { if (cels.length >= 2 && rotulo(cels[0])) porRotulo.set(rotulo(cels[0]), cels); });
    const manter = new Set(MANTER);
    let copiados = 0;
    const naoAchados = [];
    destino.forEach(({ inputs }) => {
      const chave = rotulo(inputs[0].value);
      if (!chave) return;
      const src = porRotulo.get(chave);
      if (!src) { naoAchados.push(chave); return; }
      for (let par = 0; par < 2; par++) {
        const inLabel = inputs[par * 2];
        const inValor = inputs[par * 2 + 1];
        if (!inValor) break;
        const rot = rotulo(inLabel.value);
        if (!rot || rotulo(src[par * 2] || '') !== rot) continue;   // so copia par com o MESMO rotulo na origem
        if (manter.has(rot)) continue;                              // NOME, PRONTUARIO, NASCIMENTO, DATA, CONVENIO ficam
        const novo = src[par * 2 + 1] == null ? '' : src[par * 2 + 1];
        if (inValor.value !== novo) { setarValor(inValor, novo); copiados++; }
      }
    });
    return { copiados, naoAchados };
  }

  // Campos de texto (CKEditor inline): casa pelo titulo do campo; o bloco sem titulo (assinatura) casa com o campo sem rotulo.
  function camposTexto(raiz) {
    return Array.from(raiz.querySelectorAll('li.campo')).map((li) => {
      const mem = li.querySelector('[id^="input_"][id$="mem"][contenteditable]');
      if (!mem) return null;
      const lab = li.querySelector('.campoLabel');
      return { mem, ta: li.querySelector('textarea.campoInput'), titulo: norm(lab ? lab.textContent : '') };
    }).filter(Boolean);
  }

  function colocarHtml(c, html) {
    if (!setDataCk(c.mem.id, html)) c.mem.innerHTML = html;   // sem CKEditor: grava direto no campo editável
    if (c.ta) c.ta.value = html;
    c.mem.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function mesmoHtml(a, b) {
    const n = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.innerHTML; };
    return n(a) === n(b);
  }

  function aplicarTextos(blocos, destino) {
    const copiados = [], semOrigem = [];
    const usados = new Set();
    destino.forEach((c) => {
      const i = blocos.findIndex((b, k) => !usados.has(k) && b.titulo === c.titulo);
      if (i < 0) { semOrigem.push(c.titulo || '(assinatura)'); return; }
      usados.add(i);
      if (mesmoHtml(c.mem.innerHTML, blocos[i].html)) return;   // ja esta igual: nao regrava nem conta
      colocarHtml(c, blocos[i].html);
      copiados.push(c.titulo || '(assinatura)');
    });
    return { copiados, semOrigem };
  }

  // ---------- acao do botao
  async function aoClicar(ev) {
    ev.preventDefault(); ev.stopPropagation();
    const raiz = document.querySelector('#modal-form') || document;
    const tbody = tabelaDestino(raiz);
    if (!tbody) { avisar('Nao achei a tabela do registro cirurgico neste formulario.', 'danger'); return; }
    const ultimo = guardado.ler(CHAVE_ID);
    const resp = window.prompt('ID do paciente que tem os dados a copiar (o numero depois de I= na URL do prontuario).\nSerao mantidos: nome, prontuario, nascimento, data e convenio deste paciente.', ultimo);
    if (resp === null) return;
    const id = String(resp).replace(/\D/g, '');
    if (!id) { avisar('ID invalido.', 'danger'); return; }
    const modeloAtual = (document.querySelector('#ModeloID') || {}).value || '';
    const btn = ev.currentTarget;
    const textoOriginal = btn.innerHTML;
    btn.disabled = true; btn.innerHTML = '<i class="fa fa-spinner fa-spin"></i> Buscando...';
    try {
      const reg = await buscarRegistro(id, modeloAtual);
      if (!reg) { avisar('O paciente ' + id + ' nao tem registro ativo deste modelo na timeline.', 'warning'); return; }
      const nomeOrigem = (reg.linhas.find((c) => rotulo(c[0]) === 'NOME') || [])[1] || '(sem nome)';
      const destTextos = camposTexto(raiz);
      const previaTextos = destTextos.map((c) => c.titulo || '(assinatura)').filter((t) => reg.blocos.some((b) => (b.titulo || '(assinatura)') === t));
      if (!window.confirm('Copiar do registro de ' + nomeOrigem + ' (' + (reg.dataTexto || 'sem data') + ')?\nSUBSTITUI: PROCEDIMENTO ate ENFERMEIRO RT' + (previaTextos.length ? ' e os textos: ' + previaTextos.join(', ') : '') + '.\nNome, prontuario, nascimento, data e convenio ficam.')) return;
      const r = aplicar(reg.linhas, linhasDestino(tbody));
      const t = aplicarTextos(reg.blocos, destTextos);
      guardado.gravar(CHAVE_ID, id);
      const alterado = document.querySelector('#Alterado');
      if (alterado) alterado.value = 'S';
      chamarAlt();   // o próprio formulário salva (autosave); sem o alt() ele salva sozinho em ~5 s pelo evento de input
      const total = r.copiados + t.copiados.length;
      avisar(r.copiados + ' campo(s) da tabela e ' + t.copiados.length + ' texto(s)' + (t.copiados.length ? ' (' + t.copiados.join(', ') + ')' : '') + ' copiados de ' + nomeOrigem + '.' + (r.naoAchados.length ? ' Sem correspondente na origem: ' + r.naoAchados.join(', ') + '.' : ''), total ? 'success' : 'warning');
    } catch (e) {
      avisar('Falha ao copiar: ' + (e && e.message ? e.message : e), 'danger');
    } finally {
      btn.disabled = false; btn.innerHTML = textoOriginal;
    }
  }

  // ---------- botao ao lado esquerdo de "Logs"
  function injetar() {
    const modal = document.querySelector('#modal-form');
    if (!modal) return;
    const titulo = norm((modal.querySelector('.panel-title') || {}).textContent || '');
    if (titulo.indexOf(TITULO) < 0) return;
    modal.querySelectorAll('.normal-controls').forEach((barra) => {
      if (barra.querySelector('.' + BTN_CLASSE)) return;
      const logs = Array.from(barra.querySelectorAll('button')).find((b) => /showLog/.test(b.getAttribute('onclick') || ''));
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-info btn-sm hidden-xs ' + BTN_CLASSE;
      b.title = 'Preencher com os dados de outro paciente (mantem nome, prontuario, nascimento, data e convenio)';
      b.innerHTML = '<i class="far fa-clone"></i> Copiar de outro paciente';
      b.addEventListener('click', aoClicar);
      if (logs) barra.insertBefore(b, logs); else barra.insertBefore(b, barra.firstChild);
    });
  }

  let agendado = false;
  new MutationObserver(() => {
    if (agendado) return;
    agendado = true;
    setTimeout(() => { agendado = false; try { injetar(); } catch (e) { console.warn('[copiar registro]', e); } }, 250);
  }).observe(document.documentElement, { childList: true, subtree: true });
  injetar();

})();
