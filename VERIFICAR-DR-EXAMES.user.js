// ==UserScript==
// @name         Suite Feegow Enhanced
// @namespace    https://github.com/Nicker2/Verificar-DR.EXAMES
// @version      4.9.21.3
// @description  Conta pacientes DR. EXAMES com logs detalhados, exibe apenas a lista superior por padrão, oculta a lista inferior até que a superior esteja fora de vista, nomes como hyperlinks azuis sem sublinhado, adiciona botão para alternar visibilidade, destaca "Primeira vez" com badge, intercepta dados de login e faz Bypass Invisível de sessão dupla via Fetch API com tela de carregamento, adiciona especialidade, mantém valor 30, e integra em cascata o PDF HOC Derma v3 (atalho vermelho à esquerda do Configs), as Propostas HOC Derma, o HOC Gastos para Excel (botão Copiar para Excel nos registros de gasto) e o HOC Reaplicar Permissões (botão que reaplica a regra de permissões atual no cadastro de funcionário).
// @author       Nicolas Bonza Cavalari Borges
// @match        https://*.feegow.com/*
// @downloadURL  https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/VERIFICAR-DR-EXAMES.user.js
// @updateURL    https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/VERIFICAR-DR-EXAMES.meta.js
// @icon         https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://app.feegow.com/&size=16
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// ==/UserScript==

(function() {
    'use strict';

    // Fica no topo: log() é chamado por rotinas que rodam antes do resto do arquivo. Declarado mais abaixo, dava
    // ReferenceError e a Suite inteira parava quando a página já abria com um aviso amarelo ou azul do Feegow.
    const debugMode = 1;

    // 4.9.21.3: @match passa a cobrir também as URLs sem pasta (ex.: app.feegow.com/?P=Profissionais&Pers=Follow); só vale para a Suite instalada avulsa (na cascata quem decide é o Core 1.2.8.0).
    // 4.9.21.2: a Suite parava em pacientes cuja página já abre com aviso do Feegow (debugMode usado antes de existir).
    // 4.9.21.1: a Suite não iniciava quando a página já tinha terminado de carregar (window.onload perdido; acontecia sempre em alguns pacientes).
    // 4.9.21.0: novo módulo "HOC Pedido OCI / APAC / AIH" (genérico, sem dados de clínica nem assinaturas; cascata; item OFF por padrão na engrenagem, quem quiser liga). Botões PEDIDO APAC e PEDIDO AIH ao lado do SALVAR do cadastro do paciente; cada clínica configura os seus dados no assistente (ficam só no navegador).
    // 4.9.20.0: novo módulo "Copiar Registro Cirúrgico" (cascata, item ON na engrenagem): botão "Copiar de outro paciente" ao lado de Logs no formulário REGISTROS CIRÚRGICOS DE ENFERMAGEM; preenche a tabela e os textos com o último registro de outro paciente (você informa o ID).
    // 4.9.19.2: engrenagem: 1º item "Atualizar script" (baixa tudo do GitHub na hora) e menu com barra de rolagem (não precisa reduzir o zoom).
    // 4.9.19.0: opções 'Mostrar' (ON por padrão) por tipo de notificação PNotify: verde, amarelo, PREPARO, azul e vermelho
    // 4.9.16.0: Reaplicar Permissões troca regra ao reaplicar (só PROFISSIONAIS: Permissão Médicos Padrão / Perfil Padrão -> MÉDICOS, lista editável na engrenagem)
    // e profissional sem regra marcada recebe MÉDICOS (opção). O módulo vai para a 1.8.0.
    // 4.9.15.0: Reaplicar Permissões também em PROFISSIONAIS (regra atual, backup/comparar/restaurar, ♻️ por linha e Reaplicar em todos).
    // A Suite só sobe de versão para o módulo 1.7.0 ser baixado na hora.

    // 4.9.19.0: novo padrão das notificações PNotify do Feegow: só verde (sucesso) e vermelho (erro) aparecem;
    // amarelo, PREPARO e azul entram OFF em todos os PCs (migração de uma vez; depois a engrenagem vale).
    if (!GM_getValue('mig_pnotify_49190', false)) {
        try {
            GM_setValue('mostrar_pnotify_sucesso', true); GM_setValue('mostrar_pnotify_erro', true);
            GM_setValue('mostrar_pnotify_aviso', false); GM_setValue('mostrar_pnotify_preparo', false); GM_setValue('mostrar_pnotify_info', false);
            GM_setValue('mig_pnotify_49190', true);
        } catch (e) { /* noop */ }
    }
    // 4.9.14.0: "Mostrar todos os cadastros na lista (sem páginas)" (todos_lista) entra ligada em todos os PCs
    // (migração de uma vez; depois a engrenagem vale).
    if (!GM_getValue('mig_todos_lista_49140', false)) {
        try { GM_setValue('todos_lista', true); GM_setValue('mig_todos_lista_49140', true); } catch (e) { /* noop */ }
    }
    // 4.9.13.0: "Botão Reaplicar em todos nas listas" (btn_massa) e "Confirmar antes de reaplicar em todos" (confirma_massa)
    // entram ligados em todos os PCs (migração de uma vez; depois a engrenagem vale).
    if (!GM_getValue('mig_btn_massa_49130', false)) {
        try { GM_setValue('btn_massa', true); GM_setValue('confirma_massa', true); GM_setValue('mig_btn_massa_49130', true); } catch (e) { /* noop */ }
    }
    // 4.9.12.0: "Listas abrem em Ativo" (lista_ativo) entra ligada em todos os PCs (migração de uma vez; depois a engrenagem vale).
    if (!GM_getValue('mig_lista_ativo_49120', false)) {
        try { GM_setValue('lista_ativo', true); GM_setValue('mig_lista_ativo_49120', true); } catch (e) { /* noop */ }
    }
    // 4.9.11.0: os botões de permissão (Reaplicar regra atual, 🔐 Permissões e ♻️ Reaplicar nas listas)
    // voltam a ficar ON em todos os PCs uma vez (pedido do dono); depois disso a escolha na engrenagem vale.
    if (!GM_getValue('mig_botoes_perm_on_49110', false)) {
        try { GM_setValue('reaplicar_permissoes', true); GM_setValue('btn_perm_lista', true); GM_setValue('btn_reaplicar_lista', true); GM_setValue('mig_botoes_perm_on_49110', true); } catch (e) { /* noop */ }
    }
    // Lê se a função está ativada no computador atual (Vem ON por padrão:
    // o timbrador é carregado automaticamente pela cascata abaixo).
    const featurePdfHocAtiva = GM_getValue('pdf_hoc_derma', true);
    // Botão "Imprimir HOC Derma" nas propostas do prontuário (vem ON por padrão).
    const featurePropostasHocAtiva = GM_getValue('propostas_hoc_derma', true);
    // Botão "Copiar para Excel" nos registros de gasto do prontuário (vem ON por padrão).
    const featureGastosExcelAtiva = GM_getValue('gastos_excel', true);
    // Botão "Copiar de outro paciente" no formulário REGISTROS CIRÚRGICOS DE ENFERMAGEM (vem ON por padrão).
    const featureCopiarRegistroAtiva = GM_getValue('copiar_registro_cirurgico', true);
    // Pedido OCI / APAC / AIH (genérico): botões PEDIDO APAC e PEDIDO AIH ao lado do SALVAR do cadastro do paciente.
    // Vem OFF por padrão (quem nunca mexeu não tem valor guardado e cai no OFF); quem ligar à mão tem true guardado e é respeitado.
    const featureOciAtiva = GM_getValue('hoc_oci', false);
    // Botão que reaplica a regra de permissões atual no cadastro de funcionário (vem ON por padrão).
    const featureReaplicarPermissoesAtiva = GM_getValue('reaplicar_permissoes', true);
    // Abrir a aba do cadastro de funcionário/profissional pelo link (&Aba=Permissoes) e botão de copiar o link.
    // Desde a 4.9.10.0 vem OFF por padrão. Migração: quem nunca mexeu não tem valor guardado (cai no OFF);
    // quem ligou/desligou à mão tem true/false guardado e é respeitado.
    const featureAbaLinkAtiva = GM_getValue('aba_link', false);
    // Botão "🔐 Permissões" nas listas de funcionários e profissionais (vem ON por padrão).
    const featureBtnPermListaAtiva = GM_getValue('btn_perm_lista', true);
    // Botão "♻️ Reaplicar" na lista de funcionários (vem ON por padrão).
    const featureBtnReaplicarListaAtiva = GM_getValue('btn_reaplicar_lista', true);
    // Listas de funcionários/profissionais abrem com o filtro de status em "Ativo" (vem ON por padrão).
    const featureListaAtivoAtiva = GM_getValue('lista_ativo', true);
    // Botão "Reaplicar em todos (N)" nas listas (vem ON por padrão) e confirmação antes de começar (vem ON por padrão).
    const featureBtnMassaAtiva = GM_getValue('btn_massa', true);
    const featureConfirmaMassaAtiva = GM_getValue('confirma_massa', true);
    // Listas de funcionários/profissionais mostram todos os cadastros de uma vez, sem páginas (vem ON por padrão).
    const featureTodosListaAtiva = GM_getValue('todos_lista', true);
    // Trocar regras ao reaplicar (origem => destino; vem ON) e "profissional sem regra recebe MÉDICOS" (vem ON).
    const TROCAS_TEXTO_PADRAO = 'Permissão Médicos Padrão => MÉDICOS ; Perfil Padrão => MÉDICOS';
    const featureTrocasAtiva = GM_getValue('trocar_regras', true);
    const featureProfSemRegraAtiva = GM_getValue('prof_sem_regra', true);
    const trocasTexto = String(GM_getValue('trocas_regras_texto', TROCAS_TEXTO_PADRAO) || '');
    function trocasEmJson() {
        if (!featureTrocasAtiva) return '0';
        const pares = [];
        trocasTexto.split(/[;\r\n]/).forEach(p => {
            const m = p.split('=>');
            if (m.length === 2 && m[0].trim() && m[1].trim()) pares.push([m[0].trim(), m[1].trim()]);
        });
        return JSON.stringify(pares);
    }
    // Pedir confirmação antes de reaplicar pela lista (vem OFF por padrão).
    const featureConfirmaListaAtiva = GM_getValue('confirma_reaplicar_lista', false);
    // Padrão de cada opção da engrenagem (a maioria vem ON; estas vêm OFF).
    const PADRAO_OPCOES_OFF = { hoc_oci: true, aba_link: true, confirma_reaplicar_lista: true, mostrar_pnotify_aviso: true, mostrar_pnotify_preparo: true, mostrar_pnotify_info: true };

    // =========================================================================
    // OCULTAR PEDIDO DE NOTIFICAÇÕES DO FEEGOW (vem ON por padrão)
    // =========================================================================
    // O aviso "Gostaríamos de te notificar para ver nossas últimas atualizações"
    // é o pop-up de push do Beamer (#beamerPushModal.pushModal, botões
    // #pushConfirmation = Permitir e #pushActionRefuse = Agora não).
    //  1) CSS já no início: o aviso nunca chega a aparecer na tela.
    //  2) Quando ele surge, clica em "Agora não" (o Beamer grava a recusa e para
    //     de perguntar) e remove. NUNCA clica em "Permitir".
    //  3) Reserva por texto ("gostaríamos de te notificar") e seletores do
    //     OneSignal, caso o Feegow troque de fornecedor.
    const featureOcultarPedidoNotificacoes = GM_getValue('ocultar_pedido_notificacoes', true);

    const SEL_PEDIDO_NOTIF = [
        '#beamerPushModal', '.pushModal',
        '#onesignal-slidedown-container', '#onesignal-popover-container',
        '.onesignal-slidedown-container', '.onesignal-popover-container'
    ].join(',');
    const SEL_RECUSAR_NOTIF = [
        '#pushActionRefuse', '#onesignal-slidedown-cancel-button',
        '#onesignal-popover-cancel-button', '.onesignal-slidedown-cancel-button',
        '.onesignal-popover-cancel-button'
    ].join(',');
    const RE_TEXTO_PEDIDO_NOTIF = /gostar[ií]amos\s+de\s+(te\s+|lhe\s+)?notificar/i;
    const RE_BOTAO_RECUSAR = /agora\s+n[aã]o|n[aã]o,?\s+obrigad|mais\s+tarde|depois|recusar|dispensar|fechar|no\s+thanks|not\s+now|later/i;
    const RE_BOTAO_PERMITIR = /permitir|aceitar|allow|ativar|subscribe|inscrever|^\s*sim\b|^\s*ok\b/i;

    function injetarCssPedidoNotificacoes() {
        if (document.getElementById('hoc-css-pedido-notif')) return;
        const st = document.createElement('style');
        st.id = 'hoc-css-pedido-notif';
        st.textContent = SEL_PEDIDO_NOTIF + ',.hoc-pedido-notif-oculto{display:none!important;visibility:hidden!important;pointer-events:none!important;}';
        (document.head || document.documentElement).appendChild(st);
    }

    // Sobe do texto até o bloco flutuante (fixed/absolute) que forma o aviso.
    function containerDoAvisoNotif(el) {
        const conhecido = el.closest(SEL_PEDIDO_NOTIF);
        if (conhecido) return conhecido;
        let alvo = null;
        for (let p = el; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
            const pos = getComputedStyle(p).position;
            if (pos === 'fixed' || pos === 'absolute' || pos === 'sticky') alvo = p;
        }
        return alvo;
    }

    function recusarEOcultarAvisoNotif(caixa) {
        if (!caixa || caixa.dataset.hocPedidoNotif === '1') return;
        caixa.dataset.hocPedidoNotif = '1';
        caixa.classList.add('hoc-pedido-notif-oculto');
        let recusar = caixa.querySelector(SEL_RECUSAR_NOTIF);
        if (!recusar) {
            recusar = Array.from(caixa.querySelectorAll('a,button,[role="button"]')).find(b => {
                const t = (b.textContent || b.getAttribute('aria-label') || '').trim();
                return t && RE_BOTAO_RECUSAR.test(t) && !RE_BOTAO_PERMITIR.test(t);
            });
        }
        const txtBotao = recusar ? (recusar.textContent || '').trim() : '';
        if (recusar && !RE_BOTAO_PERMITIR.test(txtBotao) && recusar.id !== 'pushConfirmation') {
            try { recusar.click(); log('Pedido de notificações: clicado em "' + (txtBotao || recusar.id) + '".'); } catch (e) { /* segue e remove */ }
        }
        // Dá tempo do handler do Beamer/OneSignal gravar a recusa antes de remover.
        setTimeout(() => { if (caixa.isConnected) caixa.remove(); }, 800);
        log('Pedido de notificações do Feegow ocultado.');
    }

    function varrerPedidoNotificacoes(raiz) {
        const base = raiz && raiz.querySelectorAll ? raiz : document;
        if (raiz && raiz.matches && raiz.matches(SEL_PEDIDO_NOTIF)) recusarEOcultarAvisoNotif(raiz);
        base.querySelectorAll(SEL_PEDIDO_NOTIF).forEach(recusarEOcultarAvisoNotif);
        // Reserva por texto: só olha nós pequenos (o aviso tem uma frase curta).
        const txt = raiz && raiz.textContent;
        if (raiz && raiz !== document && txt && txt.length < 2000 && RE_TEXTO_PEDIDO_NOTIF.test(txt)) {
            const folhas = [raiz, ...raiz.querySelectorAll('*')].filter(e => RE_TEXTO_PEDIDO_NOTIF.test(e.textContent || '') &&
                !Array.from(e.children).some(c => RE_TEXTO_PEDIDO_NOTIF.test(c.textContent || '')));
            folhas.forEach(f => recusarEOcultarAvisoNotif(containerDoAvisoNotif(f)));
        }
    }

    function iniciarOcultarPedidoNotificacoes() {
        if (!featureOcultarPedidoNotificacoes) return;
        injetarCssPedidoNotificacoes();
        const iniciarVigia = () => {
            varrerPedidoNotificacoes(document);
            if (document.body) {
                Array.from(document.body.children).forEach(varrerPedidoNotificacoes);
            }
            // Vigia leve: só olha os nós ADICIONADOS (sem polling).
            new MutationObserver(muts => {
                for (const m of muts) {
                    for (const n of m.addedNodes) {
                        if (n.nodeType === 1) varrerPedidoNotificacoes(n);
                        else if (n.nodeType === 3 && n.parentElement && RE_TEXTO_PEDIDO_NOTIF.test(n.textContent || '')) {
                            varrerPedidoNotificacoes(n.parentElement);
                        }
                    }
                }
            }).observe(document.documentElement, { childList: true, subtree: true });
        };
        if (document.body) iniciarVigia();
        else document.addEventListener('DOMContentLoaded', iniciarVigia, { once: true });
    }
    iniciarOcultarPedidoNotificacoes();

    // =========================================================================
    // OCULTAR PROPAGANDAS E NOVIDADES DO FEEGOW EM POPUP (vem ON por padrão)
    // =========================================================================
    // Popups do Amplitude Engagement (ex.: "Liberado: teste ... grátis"):
    //   #engagement-toast-responsive-inner-div[role=dialog]
    //     .amplitude-engagement-popover-container  (título, conteúdo, CTA)
    //     [data-testid=nudge-step-close-button]     (X de fechar)
    // As classes engagement-toplevel-xxxx são geradas: usa só id/data-testid/amplitude-*.
    // Ao surgir: clica no X (o Amplitude registra como dispensado) e remove.
    // NUNCA clica no CTA (.amplitude-engagement-cta-button).
    const featureOcultarPropagandasPopups = GM_getValue('ocultar_propagandas_popups', true);

    const SEL_POPUP_PROPAGANDA = [
        '#engagement-toast-responsive-inner-div',
        '.amplitude-engagement-popover-container',
        '[id^="engagement-"] [role="dialog"]',
        '[class*="amplitude-engagement-overlay"]', '[class*="amplitude-engagement-backdrop"]',
        '[class*="amplitude-engagement-modal"]'
    ].join(',');
    // Em ordem de prioridade (o botão real antes do div que o envolve).
    const SEL_FECHAR_PROPAGANDA = [
        '[data-testid="nudge-step-close-button"]',
        '[data-testid="dismiss"] button', '.amplitude-engagement-close button',
        'button[aria-label="Close popover"]', '[data-testid="dismiss"]', '.amplitude-engagement-close'
    ];

    function injetarCssPropagandas() {
        if (document.getElementById('hoc-css-propagandas')) return;
        const st = document.createElement('style');
        st.id = 'hoc-css-propagandas';
        st.textContent = SEL_POPUP_PROPAGANDA + ',.hoc-propaganda-oculta{display:none!important;visibility:hidden!important;pointer-events:none!important;}';
        (document.head || document.documentElement).appendChild(st);
    }

    function fecharEOcultarPropaganda(el) {
        // Sobe até o diálogo externo para fechar o popup inteiro de uma vez.
        const caixa = el.closest('#engagement-toast-responsive-inner-div') || el.closest('[role="dialog"]') || el;
        if (caixa.dataset.hocPropaganda === '1') return;
        caixa.dataset.hocPropaganda = '1';
        caixa.classList.add('hoc-propaganda-oculta');
        let fechar = null;
        for (const sel of SEL_FECHAR_PROPAGANDA) { fechar = caixa.querySelector(sel); if (fechar) break; }
        if (fechar && !fechar.closest('.amplitude-engagement-cta-button') && !fechar.matches('.amplitude-engagement-cta-button')) {
            try { fechar.click(); log('Popup de propaganda do Feegow: clicado em fechar.'); } catch (e) { /* segue e remove */ }
        }
        setTimeout(() => { if (caixa.isConnected) caixa.remove(); }, 800);
        log('Popup de propaganda do Feegow ocultado.');
    }

    function varrerPropagandas(raiz) {
        if (!raiz || !raiz.querySelectorAll) return;
        if (raiz.matches && raiz.matches(SEL_POPUP_PROPAGANDA)) fecharEOcultarPropaganda(raiz);
        raiz.querySelectorAll(SEL_POPUP_PROPAGANDA).forEach(fecharEOcultarPropaganda);
    }

    function iniciarOcultarPropagandas() {
        if (!featureOcultarPropagandasPopups) return;
        injetarCssPropagandas();
        const iniciarVigia = () => {
            varrerPropagandas(document);
            new MutationObserver(muts => {
                for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1) varrerPropagandas(n);
            }).observe(document.documentElement, { childList: true, subtree: true });
        };
        if (document.body) iniciarVigia();
        else document.addEventListener('DOMContentLoaded', iniciarVigia, { once: true });
    }
    iniciarOcultarPropagandas();

    // =========================================================================
    // NOTIFICAÇÕES PNOTIFY DO FEEGOW: mostrar/ocultar por tipo (padrão: só verde e vermelho)
    // =========================================================================
    // Tipos (classe do .ui-pnotify-container): verde alert-success (confirmação),
    // amarelo alert-warning (ex.: "PREPARO:"), azul alert-info, vermelho alert-danger (erro).
    // Cada opção é "Mostrar ...": ON = aparece; OFF = fecha/remove. Padrão: só verde e vermelho ON.
    // "Mostrar avisos de PREPARO" só vale enquanto os amarelos estão ON.
    const pnMostrar = {
        success: GM_getValue('mostrar_pnotify_sucesso', true),
        warning: GM_getValue('mostrar_pnotify_aviso', false),
        info:    GM_getValue('mostrar_pnotify_info', false),
        danger:  GM_getValue('mostrar_pnotify_erro', true)
    };
    const pnMostrarPreparo = GM_getValue('mostrar_pnotify_preparo', false);

    function tratarAvisoPNotify(ext) {
        if (!ext || ext.dataset.hocAviso === '1') return;
        const cont = ext.querySelector('.ui-pnotify-container');
        if (!cont) return;
        let tipo = null;
        for (const t of ['danger', 'success', 'warning', 'info']) if (cont.classList.contains('alert-' + t)) { tipo = t; break; }
        if (!tipo) return;
        let ocultar = !pnMostrar[tipo];
        if (!ocultar && tipo === 'warning' && !pnMostrarPreparo) {
            const tEl = cont.querySelector('.ui-pnotify-title');
            ocultar = (tEl ? tEl.textContent : '').replace(/\s+/g, ' ').trim().toUpperCase().startsWith('PREPARO');
        }
        if (!ocultar) return;
        ext.dataset.hocAviso = '1';
        ext.style.setProperty('display', 'none', 'important');
        const fechar = cont.querySelector('.ui-pnotify-closer');
        if (fechar) { try { fechar.click(); } catch (e) { /* remove abaixo */ } }
        setTimeout(() => { if (ext.isConnected) ext.remove(); }, 600);
        log('Notificação PNotify (' + tipo + ') ocultada.');
    }

    function varrerAvisosPNotify() {
        document.querySelectorAll('.ui-pnotify').forEach(tratarAvisoPNotify);
    }

    function iniciarOcultarAvisosAmarelos() {
        if (pnMostrar.success && pnMostrar.warning && pnMostrar.info && pnMostrar.danger && pnMostrarPreparo) return; // tudo ON: nada a fazer
        const iniciarVigia = () => {
            let agendado = false;
            const agenda = () => {
                if (agendado) return;
                agendado = true;
                requestAnimationFrame(() => { agendado = false; varrerAvisosPNotify(); });
            };
            varrerAvisosPNotify();
            new MutationObserver(agenda).observe(document.body, { childList: true, subtree: true });
        };
        if (document.body) iniciarVigia();
        else document.addEventListener('DOMContentLoaded', iniciarVigia, { once: true });
    }
    iniciarOcultarAvisosAmarelos();

    // =========================================================================
    // PDF HOC DERMA v3 — CASCATA: o VERIFICAR baixa e executa o timbrador
    // =========================================================================
    // Mesmo padrão do core.user.js: GM_xmlhttpRequest -> cache no cofre do
    // Tampermonkey -> eval(). A cascata completa fica:
    //
    //   core.user.js  ──baixa──▶  VERIFICAR-DR-EXAMES.user.js
    //                              └──baixa──▶  hoc-derma-stamping-tool.user.js
    //
    // Assim, instalando só o core, o timbrador chega sozinho. O botão vermelho
    // NUNCA manda o usuário para a página de instalação: se o HOC Derma ainda
    // não estiver carregado, ele é baixado na hora e a janela flutuante abre
    // em seguida.
    const HOC_DERMA_URL_RAW  = 'https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-derma-stamping-tool.user.js';
    const HOC_DERMA_URL_META = 'https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-derma-stamping-tool.meta.js'; // @updateURL do timbrador
    const HOC_CACHE_MINUTOS  = 60;

    const HOC_CHAVE_CODIGO = 'hoc_derma_codigo';      // fonte do timbrador
    const HOC_CHAVE_TIME   = 'hoc_derma_fetch_time';  // quando foi baixado
    const HOC_CHAVE_VERSAO = 'hoc_derma_versao';      // @version em cache

    let hocDermaCarregando = null;   // Promise do download em andamento

    function hocDermaDisponivel() {
        return !!(window.HOC_DERMA && typeof window.HOC_DERMA.abrir === 'function');
    }

    function hocDermaVersaoDe(codigo) {
        const m = /^\/\/\s*@version\s+(\S+)/m.exec(codigo || '');
        return m ? m[1] : '';
    }

    // Aviso rápido (toast) — usado só quando o clique precisa esperar o download.
    let hocDermaAvisoTimer = null;
    function avisoHocDerma(texto, erro) {
        try {
            if (!document.body) return;
            let box = document.getElementById('hoc-derma-aviso');
            if (!box) {
                box = document.createElement('div');
                box.id = 'hoc-derma-aviso';
                box.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483000;max-width:340px;' +
                    'background:#2c3e50;color:#fff;font:600 12px/1.45 system-ui,"Segoe UI",Arial,sans-serif;' +
                    'padding:10px 14px;border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,.35);border-left:4px solid #d9534f;';
                document.body.appendChild(box);
            }
            box.style.background = erro ? '#8b1e1e' : '#2c3e50';
            box.textContent = texto;
            clearTimeout(hocDermaAvisoTimer);
            hocDermaAvisoTimer = setTimeout(() => { try { box.remove(); } catch (e) { /* noop */ } }, 4500);
        } catch (e) { /* noop */ }
    }

    // Executa o timbrador já baixado (mesma ideia do eval() do core.user.js).
    function executarHocDerma(codigo, origem) {
        if (hocDermaDisponivel()) return true; // já bootado nesta página
        try {
            // eslint-disable-next-line no-eval
            eval(codigo);
            const ok = hocDermaDisponivel();
            if (ok) {
                log('PDF HOC Derma v' + (window.HOC_DERMA.versao || '?') + ' executado a partir de ' + origem + '.');
            } else {
                console.error('[Feegow Suite] PDF HOC Derma rodou mas não expôs window.HOC_DERMA.');
            }
            return ok;
        } catch (e) {
            console.error('[Feegow Suite] Falha ao executar o PDF HOC Derma:', e);
            return false;
        }
    }

    // Baixa o timbrador do GitHub com cache próprio (padrão do core.user.js).
    function carregarHocDerma(forcarAtualizacao) {
        if (hocDermaDisponivel()) return Promise.resolve(true);
        if (hocDermaCarregando) return hocDermaCarregando;

        const agora = Date.now();
        const ultimoFetch = Number(GM_getValue(HOC_CHAVE_TIME, 0)) || 0;
        const codigoCache = String(GM_getValue(HOC_CHAVE_CODIGO, '') || '');
        const expirou = (agora - ultimoFetch) > (HOC_CACHE_MINUTOS * 60 * 1000);

        // Caminho instantâneo: dentro do tempo de cache, roda da memória local.
        if (!forcarAtualizacao && codigoCache && !expirou) {
            if (executarHocDerma(codigoCache, 'memória local')) return Promise.resolve(true);
        }

        hocDermaCarregando = new Promise((resolve) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url: HOC_DERMA_URL_RAW + '?nocache=' + agora,
                timeout: 30000,
                onload: function (resposta) {
                    const codigo = (resposta && resposta.responseText) || '';
                    const status = resposta ? resposta.status : 0;
                    if (status !== 200 || codigo.indexOf('// ==UserScript==') < 0) {
                        console.error('[Feegow Suite] PDF HOC Derma: resposta inesperada do GitHub (HTTP ' + status + ').');
                        // sem rede/GitHub fora: ainda tenta a versão guardada, mesmo vencida
                        resolve(codigoCache ? executarHocDerma(codigoCache, 'memória local (expirada)') : false);
                        return;
                    }
                    try {
                        GM_setValue(HOC_CHAVE_CODIGO, codigo);
                        GM_setValue(HOC_CHAVE_TIME, agora);
                        GM_setValue(HOC_CHAVE_VERSAO, hocDermaVersaoDe(codigo));
                    } catch (e) { /* noop */ }
                    const versao = hocDermaVersaoDe(codigo);
                    if (versao) log('PDF HOC Derma v' + versao + ' baixado do GitHub.');
                    resolve(executarHocDerma(codigo, 'GitHub'));
                },
                onerror: function () {
                    console.error('[Feegow Suite] PDF HOC Derma: falha de rede ao baixar do GitHub.');
                    resolve(codigoCache ? executarHocDerma(codigoCache, 'memória local (expirada)') : false);
                },
                ontimeout: function () {
                    console.error('[Feegow Suite] PDF HOC Derma: timeout ao baixar do GitHub.');
                    resolve(codigoCache ? executarHocDerma(codigoCache, 'memória local (expirada)') : false);
                }
            });
        }).then((ok) => {
            hocDermaCarregando = null;
            return ok;
        });

        return hocDermaCarregando;
    }

    // =========================================================================
    // PROPOSTAS HOC DERMA — CASCATA: o VERIFICAR baixa e executa o módulo
    // =========================================================================
    //   core.user.js ─▶ VERIFICAR-DR-EXAMES.user.js ─▶ hoc-derma-propostas.user.js
    // Mesmo padrão do PDF HOC Derma: GM_xmlhttpRequest → cache no cofre → eval().
    const PROP_URL_RAW      = 'https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-derma-propostas.user.js';
    const PROP_CACHE_MINUTOS = 60;
    const PROP_CHAVE_CODIGO = 'hoc_propostas_codigo';
    const PROP_CHAVE_TIME   = 'hoc_propostas_fetch_time';
    const PROP_CHAVE_VERSAO = 'hoc_propostas_versao';
    let propostasCarregando = null;

    function propostasDisponivel() {
        return !!(window.HOCDERMA_PROPOSTAS && typeof window.HOCDERMA_PROPOSTAS.varrer === 'function');
    }

    function executarPropostas(codigo, origem) {
        if (propostasDisponivel()) return true;
        try {
            // eslint-disable-next-line no-eval
            eval(codigo);
            const ok = propostasDisponivel();
            if (ok) log('Propostas HOC Derma v' + (window.HOCDERMA_PROPOSTAS.versao || '?') + ' executado a partir de ' + origem + '.');
            else console.error('[Feegow Suite] Propostas HOC Derma rodou mas não expôs window.HOCDERMA_PROPOSTAS.');
            return ok;
        } catch (e) {
            console.error('[Feegow Suite] Falha ao executar o Propostas HOC Derma:', e);
            return false;
        }
    }

    function carregarPropostasHoc(forcarAtualizacao) {
        if (propostasDisponivel()) return Promise.resolve(true);
        if (propostasCarregando) return propostasCarregando;

        const agora = Date.now();
        const ultimoFetch = Number(GM_getValue(PROP_CHAVE_TIME, 0)) || 0;
        const codigoCache = String(GM_getValue(PROP_CHAVE_CODIGO, '') || '');
        const expirou = (agora - ultimoFetch) > (PROP_CACHE_MINUTOS * 60 * 1000);

        if (!forcarAtualizacao && codigoCache && !expirou) {
            if (executarPropostas(codigoCache, 'memória local')) return Promise.resolve(true);
        }

        propostasCarregando = new Promise((resolve) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url: PROP_URL_RAW + '?nocache=' + agora,
                timeout: 30000,
                onload: function (resposta) {
                    const codigo = (resposta && resposta.responseText) || '';
                    const status = resposta ? resposta.status : 0;
                    if (status !== 200 || codigo.indexOf('// ==UserScript==') < 0) {
                        console.error('[Feegow Suite] Propostas HOC Derma: resposta inesperada do GitHub (HTTP ' + status + ').');
                        // sem rede: ainda tenta o cache antigo
                        resolve(codigoCache ? executarPropostas(codigoCache, 'memória local (expirada)') : false);
                        return;
                    }
                    try {
                        GM_setValue(PROP_CHAVE_CODIGO, codigo);
                        GM_setValue(PROP_CHAVE_TIME, agora);
                        GM_setValue(PROP_CHAVE_VERSAO, hocDermaVersaoDe(codigo));
                    } catch (e) { /* noop */ }
                    resolve(executarPropostas(codigo, 'GitHub'));
                },
                onerror: function () {
                    console.error('[Feegow Suite] Propostas HOC Derma: falha de rede ao baixar do GitHub.');
                    resolve(codigoCache ? executarPropostas(codigoCache, 'memória local (expirada)') : false);
                },
                ontimeout: function () {
                    console.error('[Feegow Suite] Propostas HOC Derma: timeout ao baixar do GitHub.');
                    resolve(codigoCache ? executarPropostas(codigoCache, 'memória local (expirada)') : false);
                }
            });
        }).then((ok) => { propostasCarregando = null; return ok; });

        return propostasCarregando;
    }

    function iniciarModuloPropostasHoc() {
        if (!featurePropostasHocAtiva) return;   // OFF na engrenagem: nem baixa
        carregarPropostasHoc(false);             // o módulo tem o próprio vigia (MutationObserver)
    }

    // =========================================================================
    // HOC GASTOS PARA EXCEL — CASCATA: o VERIFICAR baixa e executa o módulo
    // =========================================================================
    //   core.user.js ─▶ VERIFICAR-DR-EXAMES.user.js ─▶ hoc-gastos-excel.user.js
    // Mesmo padrão das Propostas. O módulo marca <html data-hoc-gastos-excel-ativo>;
    // se a pessoa também tiver o script avulso instalado, quem rodar primeiro
    // fica e o outro sai sem fazer nada (sem botões duplicados).
    const GASTOS_URL_RAW       = 'https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-gastos-excel.user.js';
    const GASTOS_CACHE_MINUTOS = 60;
    const GASTOS_CHAVE_CODIGO  = 'hoc_gastos_codigo';
    const GASTOS_CHAVE_TIME    = 'hoc_gastos_fetch_time';
    const GASTOS_CHAVE_VERSAO  = 'hoc_gastos_versao';
    let gastosCarregando = null;

    function gastosDisponivel() {
        return document.documentElement.hasAttribute('data-hoc-gastos-excel-ativo');
    }

    function executarGastos(codigo, origem) {
        if (gastosDisponivel()) return true;
        try {
            // eslint-disable-next-line no-eval
            eval(codigo);
            const ok = gastosDisponivel();
            if (ok) log('HOC Gastos para Excel v' + hocDermaVersaoDe(codigo) + ' executado a partir de ' + origem + '.');
            else console.error('[Feegow Suite] HOC Gastos para Excel rodou mas não marcou a página.');
            return ok;
        } catch (e) {
            console.error('[Feegow Suite] Falha ao executar o HOC Gastos para Excel:', e);
            return false;
        }
    }

    function carregarGastosExcel(forcarAtualizacao) {
        if (gastosDisponivel()) return Promise.resolve(true);
        if (gastosCarregando) return gastosCarregando;

        const agora = Date.now();
        const ultimoFetch = Number(GM_getValue(GASTOS_CHAVE_TIME, 0)) || 0;
        const codigoCache = String(GM_getValue(GASTOS_CHAVE_CODIGO, '') || '');
        const expirou = (agora - ultimoFetch) > (GASTOS_CACHE_MINUTOS * 60 * 1000);

        if (!forcarAtualizacao && codigoCache && !expirou) {
            if (executarGastos(codigoCache, 'memória local')) return Promise.resolve(true);
        }

        const reserva = () => (codigoCache ? executarGastos(codigoCache, 'memória local (expirada)') : false);
        gastosCarregando = new Promise((resolve) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url: GASTOS_URL_RAW + '?nocache=' + agora,
                timeout: 30000,
                onload: function (resposta) {
                    const codigo = (resposta && resposta.responseText) || '';
                    const status = resposta ? resposta.status : 0;
                    if (status !== 200 || codigo.indexOf('// ==UserScript==') < 0) {
                        console.error('[Feegow Suite] HOC Gastos para Excel: resposta inesperada do GitHub (HTTP ' + status + ').');
                        resolve(reserva());
                        return;
                    }
                    const ok = executarGastos(codigo, 'GitHub');
                    if (ok) {
                        try {
                            GM_setValue(GASTOS_CHAVE_CODIGO, codigo);
                            GM_setValue(GASTOS_CHAVE_TIME, agora);
                            GM_setValue(GASTOS_CHAVE_VERSAO, hocDermaVersaoDe(codigo));
                        } catch (e) { /* noop */ }
                        resolve(true);
                    } else {
                        resolve(reserva());
                    }
                },
                onerror: function () {
                    console.error('[Feegow Suite] HOC Gastos para Excel: falha de rede ao baixar do GitHub.');
                    resolve(reserva());
                },
                ontimeout: function () {
                    console.error('[Feegow Suite] HOC Gastos para Excel: timeout ao baixar do GitHub.');
                    resolve(reserva());
                }
            });
        }).then((ok) => { gastosCarregando = null; return ok; });

        return gastosCarregando;
    }

    function iniciarModuloGastosExcel() {
        if (!featureGastosExcelAtiva) return;    // OFF na engrenagem: nem baixa
        carregarGastosExcel(false);              // o módulo tem o próprio vigia (MutationObserver)
    }

    // =========================================================================
    // HOC COPIAR REGISTRO CIRÚRGICO — CASCATA: o VERIFICAR baixa e executa o módulo
    // =========================================================================
    //   core.user.js ─▶ VERIFICAR-DR-EXAMES.user.js ─▶ hoc-copiar-registro-cirurgico.user.js
    // Mesmo padrão do Gastos para Excel. O módulo marca <html data-hoc-copiar-registro-cirurgico-ativo>;
    // se a pessoa também tiver o script avulso instalado, quem rodar primeiro fica e o outro sai.
    const COPIAREG_URL_RAW       = 'https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-copiar-registro-cirurgico.user.js';
    const COPIAREG_CACHE_MINUTOS = 60;
    const COPIAREG_CHAVE_CODIGO  = 'hoc_copiareg_codigo';
    const COPIAREG_CHAVE_TIME    = 'hoc_copiareg_fetch_time';
    const COPIAREG_CHAVE_VERSAO  = 'hoc_copiareg_versao';
    let copiaRegCarregando = null;

    function copiaRegDisponivel() {
        return document.documentElement.hasAttribute('data-hoc-copiar-registro-cirurgico-ativo');
    }

    function executarCopiaReg(codigo, origem) {
        if (copiaRegDisponivel()) return true;
        try {
            // eslint-disable-next-line no-eval
            eval(codigo);
            const ok = copiaRegDisponivel();
            if (ok) log('HOC Copiar Registro Cirúrgico v' + hocDermaVersaoDe(codigo) + ' executado a partir de ' + origem + '.');
            else console.error('[Feegow Suite] HOC Copiar Registro Cirúrgico rodou mas não marcou a página.');
            return ok;
        } catch (e) {
            console.error('[Feegow Suite] Falha ao executar o HOC Copiar Registro Cirúrgico:', e);
            return false;
        }
    }

    function carregarCopiarRegistro(forcarAtualizacao) {
        if (copiaRegDisponivel()) return Promise.resolve(true);
        if (copiaRegCarregando) return copiaRegCarregando;

        const agora = Date.now();
        const ultimoFetch = Number(GM_getValue(COPIAREG_CHAVE_TIME, 0)) || 0;
        const codigoCache = String(GM_getValue(COPIAREG_CHAVE_CODIGO, '') || '');
        const expirou = (agora - ultimoFetch) > (COPIAREG_CACHE_MINUTOS * 60 * 1000);

        if (!forcarAtualizacao && codigoCache && !expirou) {
            if (executarCopiaReg(codigoCache, 'memória local')) return Promise.resolve(true);
        }

        const reserva = () => (codigoCache ? executarCopiaReg(codigoCache, 'memória local (expirada)') : false);
        copiaRegCarregando = new Promise((resolve) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url: COPIAREG_URL_RAW + '?nocache=' + agora,
                timeout: 30000,
                onload: function (resposta) {
                    const codigo = (resposta && resposta.responseText) || '';
                    const status = resposta ? resposta.status : 0;
                    if (status !== 200 || codigo.indexOf('// ==UserScript==') < 0) {
                        console.error('[Feegow Suite] HOC Copiar Registro Cirúrgico: resposta inesperada do GitHub (HTTP ' + status + ').');
                        resolve(reserva());
                        return;
                    }
                    const ok = executarCopiaReg(codigo, 'GitHub');
                    if (ok) {
                        try {
                            GM_setValue(COPIAREG_CHAVE_CODIGO, codigo);
                            GM_setValue(COPIAREG_CHAVE_TIME, agora);
                            GM_setValue(COPIAREG_CHAVE_VERSAO, hocDermaVersaoDe(codigo));
                        } catch (e) { /* noop */ }
                        resolve(true);
                    } else {
                        resolve(reserva());
                    }
                },
                onerror: function () {
                    console.error('[Feegow Suite] HOC Copiar Registro Cirúrgico: falha de rede ao baixar do GitHub.');
                    resolve(reserva());
                },
                ontimeout: function () {
                    console.error('[Feegow Suite] HOC Copiar Registro Cirúrgico: timeout ao baixar do GitHub.');
                    resolve(reserva());
                }
            });
        }).then((ok) => { copiaRegCarregando = null; return ok; });

        return copiaRegCarregando;
    }

    function iniciarModuloCopiarRegistro() {
        if (!featureCopiarRegistroAtiva) return;    // OFF na engrenagem: nem baixa
        carregarCopiarRegistro(false);              // o módulo tem o próprio vigia (MutationObserver)
    }

    // =========================================================================
    // HOC PEDIDO OCI / APAC / AIH (genérico) — CASCATA: o VERIFICAR baixa e executa o módulo
    // =========================================================================
    //   core.user.js ─▶ VERIFICAR-DR-EXAMES.user.js ─▶ hoc-oci.user.js (só com o item ON)
    // Mesmo padrão do Copiar Registro Cirúrgico (módulo desligado por padrão). O módulo marca <html data-hoc-oci-ativo>;
    // se a pessoa também tiver o script avulso instalado, quem rodar primeiro fica e o outro sai.
    const OCIMOD_URL_RAW       = 'https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-oci.user.js';
    const OCIMOD_CACHE_MINUTOS = 60;
    const OCIMOD_CHAVE_CODIGO  = 'hoc_oci_codigo';
    const OCIMOD_CHAVE_TIME    = 'hoc_oci_fetch_time';
    const OCIMOD_CHAVE_VERSAO  = 'hoc_oci_versao';
    let ociModCarregando = null;

    function ociModDisponivel() {
        return document.documentElement.hasAttribute('data-hoc-oci-ativo');
    }

    function executarOciMod(codigo, origem) {
        if (ociModDisponivel()) return true;
        try {
            // eslint-disable-next-line no-eval
            eval(codigo);
            const ok = ociModDisponivel();
            if (ok) log('HOC Pedido OCI/APAC/AIH v' + hocDermaVersaoDe(codigo) + ' executado a partir de ' + origem + '.');
            else console.error('[Feegow Suite] HOC Pedido OCI/APAC/AIH rodou mas não marcou a página.');
            return ok;
        } catch (e) {
            console.error('[Feegow Suite] Falha ao executar o HOC Pedido OCI/APAC/AIH:', e);
            return false;
        }
    }

    function carregarOciMod(forcarAtualizacao) {
        if (ociModDisponivel()) return Promise.resolve(true);
        if (ociModCarregando) return ociModCarregando;

        const agora = Date.now();
        const ultimoFetch = Number(GM_getValue(OCIMOD_CHAVE_TIME, 0)) || 0;
        const codigoCache = String(GM_getValue(OCIMOD_CHAVE_CODIGO, '') || '');
        const expirou = (agora - ultimoFetch) > (OCIMOD_CACHE_MINUTOS * 60 * 1000);

        if (!forcarAtualizacao && codigoCache && !expirou) {
            if (executarOciMod(codigoCache, 'memória local')) return Promise.resolve(true);
        }

        const reserva = () => (codigoCache ? executarOciMod(codigoCache, 'memória local (expirada)') : false);
        ociModCarregando = new Promise((resolve) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url: OCIMOD_URL_RAW + '?nocache=' + agora,
                timeout: 30000,
                onload: function (resposta) {
                    const codigo = (resposta && resposta.responseText) || '';
                    const status = resposta ? resposta.status : 0;
                    if (status !== 200 || codigo.indexOf('// ==UserScript==') < 0) {
                        console.error('[Feegow Suite] HOC Pedido OCI/APAC/AIH: resposta inesperada do GitHub (HTTP ' + status + ').');
                        resolve(reserva());
                        return;
                    }
                    const ok = executarOciMod(codigo, 'GitHub');
                    if (ok) {
                        try {
                            GM_setValue(OCIMOD_CHAVE_CODIGO, codigo);
                            GM_setValue(OCIMOD_CHAVE_TIME, agora);
                            GM_setValue(OCIMOD_CHAVE_VERSAO, hocDermaVersaoDe(codigo));
                        } catch (e) { /* noop */ }
                        resolve(true);
                    } else {
                        resolve(reserva());
                    }
                },
                onerror: function () {
                    console.error('[Feegow Suite] HOC Pedido OCI/APAC/AIH: falha de rede ao baixar do GitHub.');
                    resolve(reserva());
                },
                ontimeout: function () {
                    console.error('[Feegow Suite] HOC Pedido OCI/APAC/AIH: timeout ao baixar do GitHub.');
                    resolve(reserva());
                }
            });
        }).then((ok) => { ociModCarregando = null; return ok; });

        return ociModCarregando;
    }

    function iniciarModuloOci() {
        if (!featureOciAtiva) return;    // OFF na engrenagem: nem baixa
        carregarOciMod(false);              // o módulo tem o próprio vigia (MutationObserver)
    }

    // =========================================================================
    // HOC REAPLICAR PERMISSÕES — CASCATA: o VERIFICAR baixa e executa o módulo
    // =========================================================================
    //   core.user.js ─▶ VERIFICAR-DR-EXAMES.user.js ─▶ hoc-reaplicar-permissoes.user.js
    // Mesmo padrão do Gastos para Excel, mas só baixa/roda no cadastro de funcionário
    // (?P=Funcionarios, qualquer maiúscula). O módulo marca <html data-hoc-reaplicar-permissoes-ativo>;
    // se a pessoa também tiver o script avulso instalado, quem rodar primeiro
    // fica e o outro sai sem fazer nada (sem botão duplicado).
    const PERMREG_URL_RAW       = 'https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-reaplicar-permissoes.user.js';
    const PERMREG_CACHE_MINUTOS = 60;
    const PERMREG_CHAVE_CODIGO  = 'hoc_permregra_codigo';
    const PERMREG_CHAVE_TIME    = 'hoc_permregra_fetch_time';
    const PERMREG_CHAVE_VERSAO  = 'hoc_permregra_versao';
    const PERMREG_CHAVE_SUITE   = 'hoc_permregra_suite';   // versão da Suite que baixou o módulo (Suite nova = módulo baixado na hora)
    const PERMREG_SUITE_VERSAO  = '4.9.19.2';
    let permRegraCarregando = null;

    function permRegraDisponivel() {
        return document.documentElement.hasAttribute('data-hoc-reaplicar-permissoes-ativo');
    }

    function executarPermRegra(codigo, origem) {
        if (permRegraDisponivel()) return true;
        try {
            // eslint-disable-next-line no-eval
            eval(codigo);
            const ok = permRegraDisponivel();
            if (ok) log('HOC Reaplicar Permissões v' + hocDermaVersaoDe(codigo) + ' executado a partir de ' + origem + '.');
            else console.error('[Feegow Suite] HOC Reaplicar Permissões rodou mas não marcou a página.');
            return ok;
        } catch (e) {
            console.error('[Feegow Suite] Falha ao executar o HOC Reaplicar Permissões:', e);
            return false;
        }
    }

    function carregarReaplicarPermissoes(forcarAtualizacao) {
        if (permRegraDisponivel()) return Promise.resolve(true);
        if (permRegraCarregando) return permRegraCarregando;

        const agora = Date.now();
        const ultimoFetch = Number(GM_getValue(PERMREG_CHAVE_TIME, 0)) || 0;
        const codigoCache = String(GM_getValue(PERMREG_CHAVE_CODIGO, '') || '');
        const suiteMudou = String(GM_getValue(PERMREG_CHAVE_SUITE, '') || '') !== PERMREG_SUITE_VERSAO;
        const expirou = suiteMudou || (agora - ultimoFetch) > (PERMREG_CACHE_MINUTOS * 60 * 1000);

        if (!forcarAtualizacao && codigoCache && !expirou) {
            if (executarPermRegra(codigoCache, 'memória local')) return Promise.resolve(true);
        }

        const reserva = () => (codigoCache ? executarPermRegra(codigoCache, 'memória local (expirada)') : false);
        permRegraCarregando = new Promise((resolve) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url: PERMREG_URL_RAW + '?nocache=' + agora,
                timeout: 30000,
                onload: function (resposta) {
                    const codigo = (resposta && resposta.responseText) || '';
                    const status = resposta ? resposta.status : 0;
                    if (status !== 200 || codigo.indexOf('// ==UserScript==') < 0) {
                        console.error('[Feegow Suite] HOC Reaplicar Permissões: resposta inesperada do GitHub (HTTP ' + status + ').');
                        resolve(reserva());
                        return;
                    }
                    const ok = executarPermRegra(codigo, 'GitHub');
                    if (ok) {
                        try {
                            GM_setValue(PERMREG_CHAVE_CODIGO, codigo);
                            GM_setValue(PERMREG_CHAVE_TIME, agora);
                            GM_setValue(PERMREG_CHAVE_SUITE, PERMREG_SUITE_VERSAO);
                            GM_setValue(PERMREG_CHAVE_VERSAO, hocDermaVersaoDe(codigo));
                        } catch (e) { /* noop */ }
                        resolve(true);
                    } else {
                        resolve(reserva());
                    }
                },
                onerror: function () {
                    console.error('[Feegow Suite] HOC Reaplicar Permissões: falha de rede ao baixar do GitHub.');
                    resolve(reserva());
                },
                ontimeout: function () {
                    console.error('[Feegow Suite] HOC Reaplicar Permissões: timeout ao baixar do GitHub.');
                    resolve(reserva());
                }
            });
        }).then((ok) => { permRegraCarregando = null; return ok; });

        return permRegraCarregando;
    }

    function iniciarModuloReaplicarPermissoes() {
        if (!featureReaplicarPermissoesAtiva && !featureAbaLinkAtiva && !featureBtnPermListaAtiva && !featureBtnReaplicarListaAtiva && !featureListaAtivoAtiva && !featureBtnMassaAtiva && !featureTodosListaAtiva) return;    // tudo OFF na engrenagem: nem baixa
        if (!/[?&]P=(?:funcionarios|profissionais)(?:&|#|$)/i.test(location.search + location.hash)) return;   // só no cadastro de funcionário/profissional
        // O módulo lê estas opções do <html> (ele não tem acesso ao GM_getValue).
        document.documentElement.setAttribute('data-hoc-cfg-reaplicar', featureReaplicarPermissoesAtiva ? '1' : '0');
        document.documentElement.setAttribute('data-hoc-cfg-aba-link', featureAbaLinkAtiva ? '1' : '0');
        document.documentElement.setAttribute('data-hoc-cfg-btn-perm', featureBtnPermListaAtiva ? '1' : '0');
        document.documentElement.setAttribute('data-hoc-cfg-btn-reaplicar-lista', featureBtnReaplicarListaAtiva ? '1' : '0');
        document.documentElement.setAttribute('data-hoc-cfg-lista-ativo', featureListaAtivoAtiva ? '1' : '0');
        document.documentElement.setAttribute('data-hoc-cfg-btn-massa', featureBtnMassaAtiva ? '1' : '0');
        document.documentElement.setAttribute('data-hoc-cfg-confirma-massa', featureConfirmaMassaAtiva ? '1' : '0');
        document.documentElement.setAttribute('data-hoc-cfg-todos', featureTodosListaAtiva ? '1' : '0');
        document.documentElement.setAttribute('data-hoc-cfg-trocas', trocasEmJson());
        document.documentElement.setAttribute('data-hoc-cfg-prof-sem-regra', featureProfSemRegraAtiva ? '1' : '0');
        document.documentElement.setAttribute('data-hoc-cfg-confirma-lista', featureConfirmaListaAtiva ? '1' : '0');
        carregarReaplicarPermissoes(false);              // o módulo tem o próprio vigia (MutationObserver)
    }

    // Abre a janela flutuante. NUNCA redireciona para a instalação.
    function abrirHocDerma() {
        if (hocDermaDisponivel()) {
            try {
                window.HOC_DERMA.abrir();
                log('PDF HOC Derma v' + (window.HOC_DERMA.versao || '?') + ' aberto pela Suite.');
                return true;
            } catch (e) {
                console.error('[Feegow Suite] Falha em HOC_DERMA.abrir():', e);
                avisoHocDerma('Erro ao abrir o PDF HOC Derma: ' + (e && e.message ? e.message : e), true);
                return true;
            }
        }

        // Ainda carregando/ausente: baixa agora e abre assim que ficar pronto.
        if (hocDermaCarregando) {
            avisoHocDerma('PDF HOC Derma está carregando… a janela abre em seguida.');
        } else {
            avisoHocDerma('Carregando PDF HOC Derma…');
        }
        carregarHocDerma(false).then((ok) => {
            if (ok && hocDermaDisponivel()) {
                try {
                    window.HOC_DERMA.abrir();
                    log('PDF HOC Derma aberto após carregamento automático.');
                } catch (e) {
                    console.error('[Feegow Suite] Falha em HOC_DERMA.abrir() após carregar:', e);
                }
            } else {
                avisoHocDerma('Não consegui carregar o PDF HOC Derma. Verifique a conexão e tente de novo.', true);
            }
        });
        return true;
    }

    // Botão pequeno e vermelho, no estilo do atalho antigo da Suite.
    function criarBotaoHocDerma(rotulo, compacto) {
        const a = document.createElement('a');
        a.href = '#';                  // nunca navega: o clique é sempre tratado abaixo
        a.dataset.hocDermaTrigger = '1';
        a.className = compacto ? 'btn btn-sm' : 'btn btn-xs';
        a.innerHTML = '<i class="far fa-file-pdf"></i> ' + (rotulo || 'PDF HOC Derma');
        a.title = hocDermaDisponivel()
            ? 'PDF HOC Derma — abre a janela flutuante v3'
            : 'PDF HOC Derma — carrega o timbrador e abre a janela flutuante';
        a.style.cssText = compacto
            ? 'background-color:#d9534f;border:1px solid #c9302c;color:#fff;font-weight:bold;font-size:11px;line-height:16px;padding:3px 9px;border-radius:12px;text-decoration:none;display:inline-flex;align-items:center;gap:4px;box-shadow:0 1px 3px rgba(0,0,0,0.2);white-space:nowrap;'
            : 'margin-right:15px;font-weight:bold;background-color:#d9534f;border:1px solid #d43f3a;color:white;padding:3px 12px;border-radius:15px;text-decoration:none;display:inline-flex;align-items:center;gap:5px;box-shadow:0 2px 4px rgba(0,0,0,0.2);';

        a.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            abrirHocDerma();           // sempre a janela do timbrador — nada de instalação
        });
        return a;
    }

    // Atalho IMEDIATAMENTE À ESQUERDA do botão de Configurações (navbar Feegow).
    function garantirBotaoHocDermaNavbar() {
        if (!featurePdfHocAtiva) return;

        const btnConfigs = document.getElementById('btn-controle-feegow');
        if (!btnConfigs || !btnConfigs.parentNode) return; // Configs ainda não foi injetado

        const existente = document.getElementById('li-hoc-derma');
        if (existente) {
            // A navbar do Feegow re-renderiza: garante que ele continue colado
            // à esquerda do Configs, sem nunca ir para a direita.
            if (existente.nextElementSibling !== btnConfigs) {
                btnConfigs.parentNode.insertBefore(existente, btnConfigs);
            }
            return;
        }

        const li = document.createElement('li');
        li.id = 'li-hoc-derma';
        li.className = 'menu-merge hidden-sm hidden-xs';
        li.style.marginRight = '4px';   // respiro entre o PDF HOC e a engrenagem

        const grupo = document.createElement('div');
        grupo.className = 'navbar-btn btn-group';
        grupo.appendChild(criarBotaoHocDerma('PDF HOC Derma', true));
        li.appendChild(grupo);

        // À ESQUERDA do Configs: insertBefore(li, btnConfigs).
        // (antes era insertBefore(li, btnConfigs.nextSibling) — ficava à direita)
        btnConfigs.parentNode.insertBefore(li, btnConfigs);
        log('Botão "PDF HOC Derma" injetado à esquerda de Configurações.');
    }

    // Lista de profissionais e suas especialidades
    const profissionais = {
        "AIMEE CALVI ASAM": "Oftalmologia",
        "ALEXANDRE ARGUELIO SOUTO": "Oftalmologia",
        "ALEXANDRE SPIRANDELLI RODRIGUES COSTA": "Oftalmologia",
        "ANA CAROLINA BONINI DOMINGOS": "Oftalmologia",
        "ANA CAROLINA BUHLER": "Oftalmologia",
        "ANDRE LUIS PELLEGRIN": "Ginecologia e Obstetrícia",
        "ANDRE LUIZ SITA E SOUZA BRAGANTE": "Oftalmologia",
        "ANA LUISA PACHECO MILLEN DE MATTOS": "Dermatologia",
        "ANTONIO ADOLFO COELHO OLIVEIRA": "Oftalmologia",
        "ATAUL MOURA GUIMARAES": "Oftalmologia",
        "BIANCA PUJOL FREITAS DA SILVA": "Cardiologia",
        "BIANCA QUINTAS DA SILVA": "Oftalmologia",
        "BRUNA DA COSTA PEVIDE": "Oftalmologia",
        "BRUNA LUIZA PELICER": "Oftalmologia",
        "BRUNO CAMPOS FROES MARANGONI": "Oftalmologia",
        "CAMILA APARECIDA DE ALMEIDA FERREIRA": "Oftalmologia",
        "CAMILA APARECIDA ROCHA DE OLIVEIRA": "Dermatologia",
        "CARLOS EDUARDO SAMPAIO FALEIRO": "Psiquiatria",
        "CARMEM SILVA FERRARI RUBI": "Ortóptica",
        "CAROLINA CASTILHO BOIÇA": "Oftalmologia",
        "CENTRO CIRURGICO": "Cirurgia Geral",
        "CHARLY TORREGROSSA": "Otorrinolaringologia",
        "CINTIA NAVARRO LAMAS": "Dermatologia",
        "FERNANDA MAGALHAES DE MORAES LOPES": "Dermatologia",
        "FLAVIO FERRELI": "Ginecologia e Obstetrícia",
        "GIAN LUCCA ANGELINI DOS SANTOS": "Oftalmologia",
        "GUILHERME ARAUJO DE ABREU": "Oftalmo (NÃO TRIAR)",
        "HAMZE BAHJAT BOU HAMIE": "Oftalmologia",
        "HENRIQUE LAGE FERREIRA FERREIRA": "Oftalmologia",
        "IAGO RAFAEL BRITO GUIMARAES": "Clínica Geral",
        "IRACELIS SARA CANDIDO DE PAULA": "Esteticista - Hoc Derma",
        "ISRAEL EMILIANO PACHECO": "Oftalmologia",
        "JADE JUNQUEIRA EMILIANO": "Oftalmologia",
        //"JADE JUNQUEIRA EMILIANO DE SOUZA": "Dilatar abaixo de 18 anos | Midri, Ciclo, Auto",
        "JOSE ERNESTO GHEDIN SERVIDEI": "Oftalmologia",
        "JOÃO VICTOR DE ALMEIDA WESTPHAL": "Oftalmologia",
        "LARISSA CARDOSO LUCENA ARGUELIO": "Oftalmologia",
        "LEONARDO DE ANGELLI BENEDITO CARDOSO": "Oftalmologia",
        "LEONEL TELLES DE MENEZES MORAIS": "Oftalmologia",
        "LEONNE DI CARLO DEL VECCHIO": "Dermatologia",
        "LETÍCIA CARDOSO LUCENA": "Oftalmologia",
        "LINDA MARIA AVELAR MEDEIROS": "Dermatologia",
        "LUCAS MARQUES FRANÇA": "Oftalmologia",
        "LUIS CLAUDIO PIMENTEL DA SILVA": "Oftalmologia",
        "LUIS AUGUSTO RAGAZZO DI PAOLO": "Oftalmologia",
        "LUIZA AMARANTE RODRIGUES": "Dermatologia",
        "MARCOS AURELIO COSTA": "Oftalmologia",
        "MARIO MONTINGELLI JUNIOR": "Cirurgia Vascular",
        "MARIA CAROLINA RODRIGUES MARTINI": "Cardiologia",
        "MATHEUS DE SOUZA PRETI": "Oftalmologia",
        "NIXON LOPES DE ALMEIDA": "Oftalmologia",
        "PAULA RABELO HALFELD MENDONÇA": "Oftalmologia",
        "RAPHAEL GHEDIN SERVIDEI SANTANA": "Oftalmologia",
        "RODRIGO LIBERATO GONÇALVES VIANNA": "Oftalmologia",
        "ROGERIO GHEDIN SERVIDEI": "Dermatologia",
        "SAYONARA DOUTOR INÁCIO DE CARVALHO": "Oftalmologia",
        "SILVIA MIRIAM DA SILVA DIAS": "Nutrição",
        "SIRLENE AVILA DA ROCHA": "Dermatologia",
        "STEFAN TUBEL": "Dermatologia",
        "VANESSA MARQUES MENDONÇA": "Oftalmologia",
        "VITOR GUILHERMINO JACOBUCCI": "Oftalmologia",
        "WILLIAN EXPEDITO ALMEIDA DA SILVA": "Nutrição"
    };

// Dicionário com os protocolos de dilatação específicos de cada médico
const protocolosDilatacao = {
        "ANA CAROLINA BUHLER": "Dilatar todos os pacientes até 25 anos<br><br><b>Antes:</b> Auto-refrator + Medir PIO<br><br>• Instilar 1 gota (Ciclomidrin/Tropicamida).<br>• Aguardar 5 minutos.<br>• Instilar +1 gota<br>• Aguardar 20 minutos.<br><br><b>Depois:</b> Passar no auto-refrator novamente (desta vez, sem medir a PIO).",
        "ANDRE LUIZ SITA E SOUZA BRAGANTE": "Dilatar pacientes acima de 60 anos:<br>• Aplique apenas o colírio Ciclomidrin uma vez a cada 5 minutos (3x no total).<br>• Realize o exame no Autorefrator 5 minutos após a última gota.<br><br><b>Atenção:</b> Não dilatar diabéticos e hipertensos.<br><br><b>SUS ILHABELA:</b> Dilatar todos, independente de diabetes ou hipertensão.<br><br><b>Convênios/Particular:</b> Seguir protocolo normal estabelecido.",
        "ANTONIO ADOLFO COELHO OLIVEIRA": "Dilatar todos até 25 anos com MIDRY-CICLO-MIDRY.<br>Auto refrator antes e após.<br><br>Dilatar todos acima de 60 anos com FENIL-MIDRY-FENIL, liberar sem repetir Auto refrator.",
        "BIANCA QUINTAS DA SILVA": "Dilatar todos pacientes até 18 anos com CICLO-MIDRY-CICLO.",
        "BRUNA DA COSTA PEVIDE": "<b>SUS UBATUBA:</b> Dilatar todos, independente da idade.<br><br><b>Todos os Convênios:</b> Dilatar todos os pacientes com problema de retina.",
        "BRUNA LUIZA PELICER": "Dilatar pacientes até 12 anos:<br><br>• Realizar o exame no Autorefrator antes.<br>• Aplique apenas o colírio Ciclolato uma vez a cada 10 minutos (3x no total).<br>• Realize o exame no Autorefrator 5 minutos após a última gota.",
        "BRUNO CAMPOS FROES MARANGONI": "Pacientes até 35 anos passar no auto refrator, dilatar com MYDRI 1 gota a cada 10min.<br><br>Pacientes acima de 60 anos passar no auto refrator, dilatar todos MYDRI 1 gota a cada 10 min.<br><br><b>OBS:</b> NÃO DILATAR PACIENTES COM ASTIGMATISMO COM GRAU MAIOR QUE 1,50.",
        "CAMILA APARECIDA DE ALMEIDA FERREIRA": "Dilatar pacientes até 39 anos:<br><br>• Realizar o exame no Autorefrator antes.<br>• Aplique apenas o colírio Ciclomidrin uma vez a cada 10 minutos (3x no total).<br>• Realize o exame no Autorefrator 5 minutos após a última gota.",
        "HAMZE BAHJAT BOU HAMIE": "Dilatar pacientes até 18 anos:<br><br>• Não realizar o exame no Autorefrator antes.<br>• Aplique apenas o colírio Ciclolato uma vez a cada 5 minutos (3x no total).<br>• Realize o exame no Autorefrator após 15 minutos da última gota.",
        "ISRAEL EMILIANO PACHECO": "Dilatar pacientes até 25 anos:<br><br>• Realizar o exame no Autorefrator antes.<br>• Aplique apenas o colírio Ciclolato uma vez a cada 10 minutos (3x no total)<br>• Realize o exame no Autorefrator 5 minutos após a última gota.",
        "JADE JUNQUEIRA EMILIANO": "Dilatar todos abaixo de 18 anos:<br><br>• Aplicar 1 gota de <b>Ciclomidrin</b><br>• Aguardar 10 minutos<br>• Aplicar 1 gota de <b>Ciclolato</b><br>• Aguardar 10 minutos<br>• Passar no Autorefrator",
        "LUIS CLAUDIO PIMENTEL DA SILVA": "Dilatar pacientes até 40 anos:<br><br>• Realizar o exame no Autorefrator antes.<br>• Aplique o colírio Ciclomidrin.<br>• Após 5 minutos, aplique o colírio Fenilefrina.<br>• Após 5 minutos, aplique o colírio Ciclomidrin.<br>• Realize o exame no Autorefrator 5 minutos após a última gota.",
        "LUIS AUGUSTO RAGAZZO DI PAOLO": "Dilatar pacientes até 30 anos com miopia (grau esférico negativo no Autorefrator):<br><br>• Realizar o exame no Autorefrator antes.<br>• Aplique os colírios Ciclomidrin + Ciclolato (juntos) duas vezes a cada 10 min.<br>• Após 10 minutos da última gota, se ainda não estiver dilatado, aplique (uma terceira vez) os colírios Ciclomidrin + Ciclolato (juntos).<br>• Realize o exame no Autorefrator 5 minutos após a última gota.",
        "MATHEUS DE SOUZA PRETI": "Dilatar pacientes entre 09 e 16 anos:<br><br>• Realizar o exame no Autorefrator antes.<br>• Aplique o colírio Ciclolato.<br>• Após 10 minutos, aplique o colírio Ciclomidrin e repita mais 1 vez após 10 min.<br>• Realize o exame no Autorefrator 5 minutos após a última gota.",
        "NIXON LOPES DE ALMEIDA": "<b>Pacientes com menos de 6 meses:</b><br>• Aplique apenas o colírio Tropicamida uma vez a cada 5 minutos (2x no total).<br><br><b>Pacientes a partir de 6 meses:</b><br>• Aplique o colírio Ciclolato.<br>• Após 5 minutos, aplique o colírio Tropicamida.<br>• Após 25 minutos da última gota, realize o exame no auto refrator.<br><br><b>Atenção:</b> Não utilize o colírio Ciclolato em pacientes com histórico de convulsão, independentemente da idade.",
        "OCI AVALIAÇÃO": "DILATAR",
        "RAPHAEL GHEDIN SERVIDEI SANTANA": "Dilatar crianças conforme critério individual e orientação do doutor (normalmente abaixo de 12 anos).",
        "RODRIGO LIBERATO GONÇALVES VIANNA": "Dilatar todos até 25 anos com MIDRY-CICLO-MIDRY.<br>Auto refrator antes e após.",
        "VITOR GUILHERMINO JACOBUCCI": "Dilatar pacientes até 35 anos:<br><br>• Realizar o exame no Autorefrator antes.<br>• Aplique o colírio Ciclomidrin.<br>• Após 5 minutos, aplique o colírio Fenilefrina.<br>• Realize o exame no Autorefrator 30 minutos após a última gota."
    };

    // Função para criar e exibir a tela de carregamento customizada
    function mostrarTelaDeCarregamento() {
        if (document.getElementById('feegow-custom-loader')) return; // Evita duplicar a tela

        const overlay = document.createElement('div');
        overlay.id = 'feegow-custom-loader';
        overlay.style.position = 'fixed';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100vw';
        overlay.style.height = '100vh';
        overlay.style.backgroundColor = 'rgb(23, 162, 184)';
        overlay.style.zIndex = '9999999'; // Fica por cima de absolutamente tudo
        overlay.style.display = 'flex';
        overlay.style.fontFamily = '"Segoe UI", Roboto, Helvetica, Arial, sans-serif';

        // Metade Esquerda
        const leftSide = document.createElement('div');
        leftSide.style.width = '50%';
        leftSide.style.height = '100%';
        leftSide.style.backgroundImage = 'url("https://cdn.feegow.com/marketing/assets/fw-login/login_bem_vindo.webp")';
        leftSide.style.backgroundSize = 'auto 100%';
        leftSide.style.backgroundPosition = 'left center';
        leftSide.style.backgroundRepeat = 'no-repeat';
        leftSide.style.boxShadow = '5px 0 25px rgba(0,0,0,0.3)';
        leftSide.style.zIndex = '2';

        // Metade Direita
        const rightSide = document.createElement('div');
        rightSide.style.width = '50%';
        rightSide.style.height = '100%';
        rightSide.style.display = 'flex';
        rightSide.style.flexDirection = 'column';
        rightSide.style.justifyContent = 'center';
        rightSide.style.alignItems = 'center';
        rightSide.style.zIndex = '1';

        // Logo
        const logoContainer = document.createElement('div');
        logoContainer.style.backgroundColor = '#ffffff';
        logoContainer.style.borderRadius = '20px';
        logoContainer.style.padding = '25px 30px';
        logoContainer.style.marginBottom = '35px';
        logoContainer.style.boxShadow = '0 10px 30px rgba(0,0,0,0.15)';
        logoContainer.style.display = 'flex';
        logoContainer.style.justifyContent = 'center';
        logoContainer.style.alignItems = 'center';

        const logo = document.createElement('img');
        logo.src = 'https://app.feegow.com/main/assets/img/login_logo.svg';
        logo.style.width = '220px';
        logoContainer.appendChild(logo);

        // GIF
        const loadingGif = document.createElement('img');
        loadingGif.src = 'https://core.feegow.com/img/feegow-loading.gif';
        loadingGif.style.width = '75px';
        loadingGif.style.height = '75px';
        loadingGif.style.objectFit = 'contain';
        loadingGif.style.backgroundColor = '#ffffff';
        loadingGif.style.padding = '10px';
        loadingGif.style.borderRadius = '18px';
        loadingGif.style.marginBottom = '25px';
        loadingGif.style.boxShadow = '0 8px 20px rgba(0,0,0,0.2)';

        // Textos
        const textTitle = document.createElement('h2');
        textTitle.textContent = 'Autenticando Acesso';
        textTitle.style.color = '#ffffff';
        textTitle.style.margin = '0 0 12px 0';
        textTitle.style.fontSize = '26px';
        textTitle.style.fontWeight = '600';
        textTitle.style.letterSpacing = '0.5px';

        const textSub = document.createElement('p');
        textSub.textContent = 'Encerrando sessões ativas e estabelecendo uma nova conexão segura. Por favor, aguarde um instante...';
        textSub.style.color = '#e0f7fa';
        textSub.style.fontSize = '16px';
        textSub.style.textAlign = 'center';
        textSub.style.maxWidth = '65%';
        textSub.style.lineHeight = '1.6';
        textSub.style.margin = '0';

        rightSide.appendChild(logoContainer);
        rightSide.appendChild(loadingGif);
        rightSide.appendChild(textTitle);
        rightSide.appendChild(textSub);

        overlay.appendChild(leftSide);
        overlay.appendChild(rightSide);

        document.body.appendChild(overlay);
    }

    // =========================================================================
    // LOGIN: bypass de sessão dupla — rota SSO (nova) e rota legada
    // A rota /main/?P=Login morreu; o Feegow agora usa /main/sso/ em 2 etapas
    // (e-mail -> Continuar -> senha -> Entrar). O conflito de sessão não é mais
    // uma frase solta: vem com input[name="disconnect"] value="1" no formulário.
    // =========================================================================
    const LOGIN_MSG_CONFLITO = 'Este usuário já está conectado em outra máquina.';
    const LOGIN_MSG_SENHA_SSO = 'E-mail ou senha incorretos';
    const LOGIN_MSG_SENHA_LEGADO = 'E-mail de acesso ou senha não conferem';
    const LOGIN_INTERVALO_RETRY = 1500;   // reenvia a cada 1,5s
    const LOGIN_MAX_TENTATIVAS = 40;      // ~60s no pior caso

    function salvarCredenciaisLogin(user, pass, action) {
        try {
            sessionStorage.setItem('feegow_user_temp', user);
            sessionStorage.setItem('feegow_pass_temp', pass);
            sessionStorage.setItem('feegow_action_temp', action || '');
        } catch (e) { /* modo privado/quota: segue sem cofre */ }
    }

    function lerCredenciaisLogin() {
        let user = null, pass = null, action = null;
        try {
            user = sessionStorage.getItem('feegow_user_temp');
            pass = sessionStorage.getItem('feegow_pass_temp');
            action = sessionStorage.getItem('feegow_action_temp');
        } catch (e) { /* ignora */ }
        const elU = document.querySelector('#User, input[name="User"]');
        const elP = document.querySelector('#password, input[name="password"]');
        if (!user && elU && elU.value) user = elU.value;
        if (!pass && elP && elP.value) pass = elP.value;
        return { user: user, pass: pass, action: action };
    }

    function limparCredenciaisLogin() {
        try {
            sessionStorage.removeItem('feegow_user_temp');
            sessionStorage.removeItem('feegow_pass_temp');
            sessionStorage.removeItem('feegow_action_temp');
        } catch (e) { /* ignora */ }
    }

    function ehTelaDeLogin() {
        const u = window.location.href.toLowerCase();
        return u.indexOf('/main/sso') !== -1 || u.indexOf('/main/?p=login') !== -1;
    }

    // Conflito = frase de sessão ocupada OU o input hidden disconnect.
    // Senha errada NÃO é conflito (senão o script martela o servidor por causa de um typo).
    function emConflitoDeSessao() {
        const t = document.body ? (document.body.innerText || document.body.textContent || '') : '';
        if (t.indexOf(LOGIN_MSG_SENHA_SSO) !== -1 || t.indexOf(LOGIN_MSG_SENHA_LEGADO) !== -1) return false;
        if (t.indexOf(LOGIN_MSG_CONFLITO) !== -1) return true;
        return !!document.querySelector('input[name="disconnect"]');
    }

    // A senha é apagada quando a página de conflito é renderizada. Sem capturar
    // no submit (fase de CAPTURA, antes do sso-login.js), não há como reenviar.
    function instalarCapturaDeCredenciais() {
        if (window.__hocCapturaLogin) return;
        window.__hocCapturaLogin = true;
        document.addEventListener('submit', function (ev) {
            const f = ev.target;
            if (!f || !f.tagName || f.tagName !== 'FORM') return;
            const u = f.querySelector('#User, input[name="User"]');
            const p = f.querySelector('#password, input[name="password"]');
            if (u && p && p.value) {
                salvarCredenciaisLogin(u.value, p.value, f.action || window.location.href);
                log('Dados de login capturados (' + (window.location.href.toLowerCase().indexOf('/main/sso') !== -1 ? 'rota SSO' : 'rota legada') + ').');
            }
        }, true);
    }

    // Reenvia o login em intervalo curto até a resposta deixar de ser a tela de conflito.
    async function executarBypassInvisivel(user, pass) {
        const ehSSO = window.location.href.toLowerCase().indexOf('/main/sso') !== -1;
        const alvo = ehSSO ? (window.location.origin + '/main/sso/') : (window.location.origin + '/main/?P=Login');

        mostrarTelaDeCarregamento();

        for (let tentativa = 1; tentativa <= LOGIN_MAX_TENTATIVAS; tentativa++) {
            try {
                const corpo = new URLSearchParams();
                if (ehSSO) corpo.set('step', 'password');
                corpo.set('User', user);
                corpo.set('password', pass);

                const res = await fetch(alvo, {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: corpo.toString()
                });
                const html = await res.text();

                if (html.indexOf(LOGIN_MSG_SENHA_SSO) !== -1 || html.indexOf(LOGIN_MSG_SENHA_LEGADO) !== -1) {
                    log('[Bypass] O servidor recusou a SENHA (não é conflito de sessão). Parando para o usuário corrigir.');
                    const inp = document.querySelector('#password');
                    if (inp) { inp.value = pass; inp.focus(); }
                    return;
                }

                const aindaConflito = html.indexOf(LOGIN_MSG_CONFLITO) !== -1 || /name=["']disconnect["']/i.test(html);
                if (!aindaConflito) {
                    log('[Bypass] SUCESSO na tentativa ' + tentativa + '. Entrando...');
                    limparCredenciaisLogin();
                    window.location.href = res.url || (window.location.origin + '/main/');
                    return;
                }

                log('[Bypass] Tentativa ' + tentativa + ': sessão ainda ocupada. Reenviando em ' + (LOGIN_INTERVALO_RETRY / 1000) + 's...');
                await new Promise(function (r) { setTimeout(r, LOGIN_INTERVALO_RETRY); });
            } catch (err) {
                log('[Bypass] Erro de rede: ' + (err && err.message ? err.message : err) + ' — tentando de novo.');
                await new Promise(function (r) { setTimeout(r, LOGIN_INTERVALO_RETRY); });
            }
        }

        log('[Bypass] Desisti após ' + LOGIN_MAX_TENTATIVAS + ' tentativas. A senha foi devolvida no campo para tentar na mão.');
        const inpFim = document.querySelector('#password');
        if (inpFim && !inpFim.value) inpFim.value = pass;
    }

    // Ponto de entrada: roda nas duas rotas, em qualquer etapa do SSO.
    function verificarMensagemLogin() {
        if (!ehTelaDeLogin()) return;
        instalarCapturaDeCredenciais();

        if (!emConflitoDeSessao()) {
            // Sem conflito: nada a fazer (o submit normal segue o fluxo do site).
            return;
        }
        if (window.__hocBypassRodando) return;
        window.__hocBypassRodando = true;

        const cred = lerCredenciaisLogin();
        if (!cred.user || !cred.pass) {
            log('[Bypass] Conflito detectado, mas não tenho a senha (usuário ainda não enviou o formulário).');
            // Repõe a senha se ela estiver no cofre (ex.: recarregou a página)
            const inp = document.querySelector('#password');
            if (inp && cred.pass && !inp.value) inp.value = cred.pass;
            window.__hocBypassRodando = false;
            return;
        }

        log('Conflito de sessão detectado. Reenviando o login a cada ' + (LOGIN_INTERVALO_RETRY / 1000) + 's...');
        executarBypassInvisivel(cred.user, cred.pass);
    }

// Função para injetar o CSS do Badge e do Tooltip animado
    function injetarEstilosDilatacao() {
        if (document.getElementById('css-dilatacao')) return; // Evita duplicar

        const style = document.createElement('style');
        style.id = 'css-dilatacao';
        style.innerHTML = `
            .badge-dilatacao {
                background-color: #FF9800;
                color: #333333;
                border-radius: 4px;
                padding: 4px 8px;
                margin-left: 10px;
                font-size: 12px;
                font-weight: 600;
                display: inline-flex;
                align-items: center;
                position: relative;
                cursor: pointer; /* Mudado de help para pointer (mãozinha de clique) */
                box-shadow: 0 0 5px rgba(255, 152, 0, 0.4);
            }
            .badge-dilatacao .tooltip-texto {
                visibility: hidden;
                opacity: 0;
                width: 300px;
                background-color: #333333;
                color: #ffffff;
                text-align: center;
                border-radius: 6px;
                padding: 8px;
                position: absolute;
                z-index: 1000;
                bottom: 130%;
                left: 50%;
                margin-left: -110px;
                transform: translateY(10px);
                transition: opacity 0.3s ease, transform 0.3s ease, visibility 0.3s;
                font-size: 16px;
                font-weight: normal;
                white-space: normal;
                box-shadow: 0 4px 8px rgba(0,0,0,0.2);
            }
            .badge-dilatacao .tooltip-texto::after {
                content: "";
                position: absolute;
                top: 100%;
                left: 50%;
                margin-left: -5px;
                border-width: 5px;
                border-style: solid;
                border-color: #333333 transparent transparent transparent;
            }
            /* A nova classe que será ativada via clique no JS, no lugar do :hover */
            .badge-dilatacao .tooltip-texto.ativo {
                visibility: visible;
                opacity: 1;
                transform: translateY(0);
            }
        `;
        document.head.appendChild(style);

        // Adiciona um gatilho global para fechar o balão se você clicar em qualquer outro lugar da tela
        document.addEventListener('click', function(e) {
            if (!e.target.closest('.badge-dilatacao')) {
                document.querySelectorAll('.tooltip-texto.ativo').forEach(t => t.classList.remove('ativo'));
            }
        });
    }

// Função para checar se a idade bate com a regra do médico específico
    function verificarIdadeCompativel(nomeMedico, textoIdade) {
        if (!textoIdade) return true; // Se não achar a idade por algum bug do Feegow, exibe o botão por segurança

        // Extrai o número e converte tudo para "anos" (ex: 6 meses vira 0.5 anos)
        let idade = parseFloat(textoIdade.match(/\d+/)?.[0] || 0);
        const ehMeses = textoIdade.toLowerCase().includes('mes') || textoIdade.toLowerCase().includes('mês');
        if (ehMeses) idade = idade / 12;

        // Regras extraídas do seu dicionário de protocolos
        switch (nomeMedico) {
            case "ANA CAROLINA BUHLER": return idade <= 25;
            case "ANDRE LUIZ SITA E SOUZA BRAGANTE": return idade >= 60; // OBS: SUS Ilhabela quebra essa regra, mas atende a maioria
            case "ANTONIO ADOLFO COELHO OLIVEIRA": return idade <= 25 || idade >= 60;
            case "BIANCA QUINTAS DA SILVA": return idade <= 18;
            case "BRUNA DA COSTA PEVIDE": return true; // SUS/Convênio (todas as idades)
            case "BRUNA LUIZA PELICER": return idade <= 12;
            case "BRUNO CAMPOS FROES MARANGONI": return idade <= 35 || idade >= 60;
            case "CAMILA APARECIDA DE ALMEIDA FERREIRA": return idade <= 39;
            case "HAMZE BAHJAT BOU HAMIE": return idade <= 18;
            case "ISRAEL EMILIANO PACHECO": return idade <= 25;
            case "JADE JUNQUEIRA EMILIANO": return idade < 18;
            case "LUIS CLAUDIO PIMENTEL DA SILVA": return idade <= 40;
            case "LUIS AUGUSTO RAGAZZO DI PAOLO": return idade <= 30;
            case "MATHEUS DE SOUZA PRETI": return idade >= 9 && idade <= 16;
            case "NIXON LOPES DE ALMEIDA": return true; // Tem regra para meses e anos (todas idades)
            case "OCI AVALIAÇÃO": return true;
            case "RAPHAEL GHEDIN SERVIDEI SANTANA": return idade <= 12;
            case "RODRIGO LIBERATO GONÇALVES VIANNA": return idade <= 25;
            case "VITOR GUILHERMINO JACOBUCCI": return idade <= 35;
            default: return true; // Se o médico não tiver filtro específico de idade, exibe o botão
        }
    }

    // Funções visuais da tabela de espera
    function adicionarBotaoEspecialidadeTabela() {
        const tds = document.querySelectorAll('#listaespera > tbody > tr > td');
        tds.forEach(td => {
            const textoTd = td.textContent.trim();
            for (const [nome, especialidade] of Object.entries(profissionais)) {
                if (textoTd.includes(nome) && !td.querySelector(`.botao-especialidade-${nome.replace(/\s+/g, '-')}`)) {

                    // 1. Cria o botão de Especialidade (Verde/Vermelho)
                    const botao = document.createElement('button');
                    botao.className = `botao-especialidade-${nome.replace(/\s+/g, '-')}`;
                    botao.textContent = especialidade;
                    botao.style.backgroundColor = especialidade === 'Oftalmologia' ? '#39FF14' : '#FF0000';
                    botao.style.color = '#000000';
                    botao.style.border = 'none';
                    botao.style.borderRadius = '4px';
                    botao.style.padding = '4px 8px';
                    botao.style.marginLeft = '10px';
                    botao.style.fontSize = '12px';
                    botao.style.fontWeight = '600';
                    botao.style.cursor = 'default';
                    botao.style.boxShadow = especialidade === 'Oftalmologia' ? '0 0 8px #39FF14' : '0 0 8px #FF0000';
                    botao.style.display = 'inline-flex';
                    botao.style.alignItems = 'center';
                    td.appendChild(botao);
                    log(`Botão "${especialidade}" adicionado ao lado de "${nome}" em <td> com cor ${especialidade === 'Oftalmologia' ? 'verde' : 'vermelho'}.`);

                    // 2. Cria o botão de Dilatação SE o médico tiver protocolo E a idade bater
                    if (typeof protocolosDilatacao !== 'undefined' && protocolosDilatacao[nome]) {
                        
                        // --- CAPTURA DA IDADE ---
                        const tr = td.closest('tr');
                        let textoIdade = '';
                        if (tr) {
                            // Procura a TD que tem o texto "X anos" ou "X meses"
                            const tdIdade = Array.from(tr.querySelectorAll('td')).find(el => /\d+\s+(anos?|meses?|mês)/i.test(el.textContent));
                            if (tdIdade) textoIdade = tdIdade.textContent.trim();
                        }

                        // --- VERIFICAÇÃO DE IDADE E CRIAÇÃO DO BOTÃO ---
                        if (verificarIdadeCompativel(nome, textoIdade)) {
                            const badgeDilata = document.createElement('div');
                            badgeDilata.className = 'badge-dilatacao'; 
                            badgeDilata.textContent = '👁️ Dilatar (clique aqui)';

                            const tooltip = document.createElement('span');
                            tooltip.className = 'tooltip-texto';
                            tooltip.innerHTML = protocolosDilatacao[nome];

                            badgeDilata.appendChild(tooltip);
                            
                            // Lógica de clique
                            badgeDilata.addEventListener('click', function(e) {
                                e.stopPropagation(); 
                                document.querySelectorAll('.tooltip-texto.ativo').forEach(t => {
                                    if (t !== tooltip) t.classList.remove('ativo');
                                });
                                tooltip.classList.toggle('ativo');
                            });

                            td.appendChild(badgeDilata);
                        } else {
                            // Idade não bateu com o protocolo
                            log(`Botão de dilatação OCULTO para ${nome}. Idade do paciente: ${textoIdade}`);
                        }
                    }
                }
            }
        });
    }

    function adicionarBotaoEspecialidadeDropdown() {
        const labels = document.querySelectorAll('ul.multiselect-container.dropdown-menu li a label.radio');
        labels.forEach(label => {
            const textoLabel = label.textContent.trim();
            for (const [nomeCompleto, especialidade] of Object.entries(profissionais)) {
                const nomeNormalizado = textoLabel.replace(/^(DR\.|DRA\.)\s*/, '').trim().toUpperCase();
                if (nomeCompleto.includes(nomeNormalizado) && !label.querySelector(`.botao-especialidade-${nomeCompleto.replace(/\s+/g, '-')}`)) {
                    const botao = document.createElement('div');
                    botao.className = `botao-especialidade-${nomeCompleto.replace(/\s+/g, '-')}`;
                    botao.textContent = especialidade;
                    botao.style.backgroundColor = 'transparent';
                    botao.style.color = '#333333';
                    botao.style.border = 'none';
                    botao.style.borderRadius = '0';
                    botao.style.padding = '0';
                    botao.style.marginTop = '2px';
                    botao.style.fontSize = '12px';
                    botao.style.fontWeight = '600';
                    botao.style.display = 'block';
                    botao.style.textAlign = 'left';
                    botao.style.boxShadow = 'none';
                    label.appendChild(botao);
                    log(`Texto "${especialidade}" adicionado abaixo de "${nomeCompleto}" no dropdown (sem visual de botão).`);
                }
            }
        });
    }

    function adicionarBotaoProntuarioAgenda() {
        // Só executa se estiver na página da Agenda
        const paginasPermitidas = ['agenda-1', 'equipamentosalocados']; // Deixe os nomes tudo em minúsculo aqui
        if (!paginasPermitidas.some(url => window.location.href.toLowerCase().includes(url))) return;

        // Seleciona todas as linhas (tr) da agenda que contêm o tooltip com as informações do paciente
        const linhas = document.querySelectorAll('tr[data-original-title], tr[title]');

        linhas.forEach(linha => {
            // Captura o texto inteiro do tooltip (onde está o "Prontuário: 514355")
            const tooltipText = linha.getAttribute('data-original-title') || linha.getAttribute('title');
            if (!tooltipText) return;

            // Procura pelo padrão "Prontuário: XXXXXX" (aceita acentos normais ou códigos HTML)
            const match = tooltipText.match(/Prontu(?:á|&aacute;)rio:\s*(\d+)/i);

            if (match && match[1]) {
                const pacienteId = match[1];

                // Busca o span com a classe nomePac dentro DESTA linha especificamente
                const spanNome = linha.querySelector('span.nomePac');

                // Verifica se o span existe e se o botão já não foi adicionado (para evitar clones visuais)
                if (spanNome && !spanNome.parentNode.querySelector(`.btn-prontuario-${pacienteId}`)) {

                    const btn = document.createElement('a');
                    btn.className = `btn-prontuario-direto btn-prontuario-${pacienteId}`;
                    btn.href = `https://app.feegow.com/main/?P=Pacientes&I=${pacienteId}`;
                    btn.target = '_blank'; // Abre o prontuário em uma nova guia sem fechar a agenda
                    btn.textContent = '📄 Prontuário';

                    // Estilização para ficar bem encaixado na tabela
                    btn.style.backgroundColor = '#17a2b8';
                    btn.style.color = '#ffffff';
                    btn.style.border = 'none';
                    btn.style.borderRadius = '4px';
                    btn.style.padding = '2px 6px';
                    btn.style.marginLeft = '8px';
                    btn.style.fontSize = '10px';
                    btn.style.fontWeight = 'bold';
                    btn.style.textDecoration = 'none';
                    btn.style.cursor = 'pointer';
                    btn.style.display = 'inline-block';
                    btn.style.verticalAlign = 'middle';
                    btn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.2)';

                    // ================================
                    btn.addEventListener('click', (e) => {
                        e.stopPropagation(); // Cria a barreira: impede o clique de vazar pra linha (tr)
                    });
                    // ================================

                    // Insere o botão logo após o elemento <span class="nomePac">
                    spanNome.parentNode.insertBefore(btn, spanNome.nextSibling);
                    log(`Botão de prontuário adicionado na Agenda ao lado de ${spanNome.textContent.trim()} (ID: ${pacienteId})`);
                }
            }
        });
    }

    // =========================================================================
    // O BOTÃO NA ABA "ARQUIVOS DO PACIENTE"
    // =========================================================================
    // Varre os paineis ja renderizados (o MutationObserver so ve o que vem depois)
    function processarPaineisHoc() {
        // Procura o cabeçalho do painel que AINDA NÃO foi processado por nós
        let paineis = document.querySelectorAll(".panel-heading:not(.hoc-pdf-processado)");

        if (paineis.length > 0) {
            paineis.forEach(painel => {
                // Confirma que este panel-heading é exatamente o de "Arquivos do Paciente"
                let spanTitulo = painel.querySelector("span.panel-title");
                if (spanTitulo && spanTitulo.textContent.includes("Arquivos do Paciente")) {
                    
                    painel.classList.add('hoc-pdf-processado'); // Marca como processado
                    
                    let btnInfo = painel.querySelector("span.btn-info");

                    // Botão pequeno e vermelho (mesmo estilo do atalho da navbar)
                    const btnAtalho = criarBotaoHocDerma('PDF HOC Derma', false);

                    if (btnInfo) {
                        // TRUQUE DO FLEXBOX: Cria um "container" para os botões ficarem juntos na direita
                        let containerBotoes = document.createElement('div');
                        containerBotoes.style.display = 'flex';
                        containerBotoes.style.alignItems = 'center';
                        
                        // Insere o container vazio antes do btnInfo
                        painel.insertBefore(containerBotoes, btnInfo);
                        
                        // Move os dois botões para dentro do container
                        containerBotoes.appendChild(btnAtalho);
                        containerBotoes.appendChild(btnInfo);
                    } else {
                        // Fallback caso o feegow tire o botão de info um dia
                        painel.appendChild(btnAtalho);
                    }
                }
            });
        }
    }

    function iniciarModuloPdfHoc() {
        if (!featurePdfHocAtiva) return; // Se o usuário deixou OFF, nem carrega o vigia
        garantirBotaoHocDermaNavbar();   // atalho global à esquerda do botão de Configurações
        carregarHocDerma(false);         // cascata: baixa/executa o timbrador antes do 1º clique

        const observer = new MutationObserver(() => {
            garantirBotaoHocDermaNavbar(); // a navbar do Feegow é re-renderizada com frequência
            processarPaineisHoc();
        });

        observer.observe(document.body, { childList: true, subtree: true });
        processarPaineisHoc(); // o painel pode já estar na tela quando o script roda
        console.log("🚀 [HOC Auto] Vigia da Aba 'Arquivos do Paciente' ativado!");
    }

    function removerElementosIndesejados() {
        // Alertas Amarelos
        if (GM_getValue('remove_alert_warning', true)) {
            document.querySelectorAll('.alert-warning').forEach(el => { el.remove(); log('Removido: .alert-warning'); });
        }
        // Notificações Flutuantes Pnotify
        if (GM_getValue('remove_pnotify', true)) {
            document.querySelectorAll('.ui-pnotify').forEach(el => { el.remove(); log('Removido: .ui-pnotify'); });
        }
        // DP Spaces Header (Barra Doctoralia)
        if (GM_getValue('remove_dp_spaces', true)) {
            document.querySelectorAll('#dp-spaces-header-container, #dp-spaces-header, .dp-remote').forEach(el => { 
                el.remove(); 
                log('Removido: Barra DP Spaces / Doctoralia'); 
            });
        }
        // AI Assistant
        if (GM_getValue('remove_ai_assistant', true)) {
            const el = document.querySelector('#ai-assistant-plugin');
            if (el) { el.remove(); log('Removido: #ai-assistant-plugin'); }
        }
        // Anúncios Beamer (Pop-ups de desconto, novidades, etc)
        if (GM_getValue('remove_beamer', true)) {
            document.querySelectorAll('.beamerAnnouncementSnippet, #beamerAnnouncementSnippet').forEach(el => { 
                el.remove(); 
                log('Removido: Anúncio Beamer'); 
            });
        }
        // Pedido de permissão de notificações ("Gostaríamos de te notificar..."):
        // clica em "Agora não" e remove (ver iniciarOcultarPedidoNotificacoes).
        if (featureOcultarPedidoNotificacoes) {
            varrerPedidoNotificacoes(document);
        }
    }

    function manterValor30() {
        // Trava absoluta: aborta a função imediatamente se não for a Lista de Espera
        if (!isPaginaListaEspera()) return;

        const selectElement = document.getElementById('waitingRoomItemsPerPage');
        if (selectElement && selectElement.value !== '30') {
            selectElement.value = '30';
            selectElement.dispatchEvent(new Event('change'));
            log('Valor do select waitingRoomItemsPerPage alterado para 30 na Lista de Espera.');
        }
    }

    function configurarObserver() {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach(() => {
                removerElementosIndesejados();
                verificarMensagemLogin();
                adicionarBotaoProntuarioAgenda();
                
                //O botão de configs agora carrega em qualquer tela
                adicionarBotaoControleDrExames(); 
                garantirBotaoHocDermaNavbar(); // atalho PDF HOC à esquerda do Configs

                // Trava: Só tenta manipular médicos, dilatação e selects na Lista de Espera
                if (isPaginaListaEspera()) {
                    adicionarBotaoEspecialidadeTabela();
                    adicionarBotaoEspecialidadeDropdown();
                    manterValor30();
                    // (A linha do botão de configs saiu daqui!)
                }
            });
        });
        observer.observe(document.body, { childList: true, subtree: true });
        log('MutationObserver configurado com trava de URL.');
    }

    let suiteIniciada = false;
    function iniciarSuite() {
        if (suiteIniciada) return;   // só uma vez por página
        suiteIniciada = true;
        injetarEstilosDilatacao();
        removerElementosIndesejados();
        verificarMensagemLogin();
        adicionarBotaoProntuarioAgenda(); // Prontuário precisa carregar globalmente (Agenda)
        
        //O botão de configs no onload
        adicionarBotaoControleDrExames(); 

        // Trava de página inicial
        if (isPaginaListaEspera()) {
            adicionarBotaoEspecialidadeTabela();
            adicionarBotaoEspecialidadeDropdown();
            manterValor30();
            // (A linha do botão de configs saiu daqui!)
        }
        configurarObserver();
        iniciarModuloPdfHoc();
        iniciarModuloPropostasHoc();
        iniciarModuloGastosExcel();
        iniciarModuloCopiarRegistro();
        iniciarModuloOci();
        iniciarModuloReaplicarPermissoes();
    }
    // O evento load não se repete: se a página já carregou, parte agora. O setTimeout é necessário porque
    // há const/let usados por iniciarSuite declarados mais abaixo.
    if (document.readyState === 'complete') {
        setTimeout(iniciarSuite, 0);
    } else {
        window.addEventListener('load', iniciarSuite, { once: true });
        setTimeout(iniciarSuite, 8000);   // reserva: algum item da página que nunca termina de carregar
    }

    let exibirTodos = 1;
    const intervaloVerificacao = 10000;
    const urlApiTodos = 'https://app.feegow.com/pre-v8/ListaEsperaCont.asp?waitingRoomItemsPerPage=30&Ordem=HoraSta&StatusExibir=4,2,33&Page=1&ProfissionalID=ALL&EspecialidadeID=';
    const urlApiDrExames = 'https://app.feegow.com/pre-v8/ListaEsperaCont.asp?waitingRoomItemsPerPage=30&Ordem=HoraSta&StatusExibir=4,2,33&Page=1&ProfissionalID=1083&EspecialidadeID=';

// Função de LOG
    function log(message) {
        if (debugMode) {
            const now = new Date();
            const timestamp = `${now.toLocaleDateString()} ${now.toLocaleTimeString()}`;
            console.log(`[Script Tampermonkey] [${timestamp}] ${message}`);
        }
    }

    // ==========================================
    // REGRAS DE PÁGINA E CONTROLE (DR. EXAMES)
    // ==========================================
    function isPaginaListaEspera() {
        // Converte a URL toda para minúscula e verifica (ignora maiúsculas/minúsculas do Feegow)
        return window.location.href.toLowerCase().includes('p=listaespera&pers=1');
    }

    function isDrExamesAtivo() {
        return GM_getValue('dr_exames_status', true);
    }

    function adicionarBotaoControleDrExames() {
        console.log("🕵️‍♂️ [DEBUG] Iniciando criação do botão de configurações...");

        if (document.getElementById('btn-controle-feegow')) return; // Já existe, não faz nada

        // SISTEMA DE BUSCA INTELIGENTE: Tenta achar o Caixa, depois Tarefas, depois o Sino
        const alvo = document.getElementById('licaixa') || 
                     document.getElementById('liTarefasX') || 
                     document.getElementById('box-bell');
        
        if (!alvo) {
            console.error("❌ [ERRO] Nenhum ponto de ancoragem encontrado na barra superior!");
            return; 
        }

        try {
            const btn = document.createElement('li');
            btn.id = 'btn-controle-feegow';
            btn.className = 'dropdown menu-merge hidden-sm hidden-xs'; 

            const drExamesAtivo = GM_getValue('dr_exames_status', true);
            const alertAtivo = GM_getValue('remove_alert_warning', true);
            const pnotifyAtivo = GM_getValue('remove_pnotify', true);
            const dpSpacesAtivo = GM_getValue('remove_dp_spaces', true);
            const aiAtivo = GM_getValue('remove_ai_assistant', true);
            const beamerAtivo = GM_getValue('remove_beamer', true);
            const pushAtivo = featureOcultarPedidoNotificacoes;

            btn.innerHTML = `
              <div class="navbar-btn btn-group">
                <button data-toggle="dropdown" class="btn btn-sm dropdown-toggle btn-menu-left" title="Configurações do Script">
                  <span class="far fa-cog fs14 va-m"></span>
                </button>
                <ul class="dropdown-menu dropdown-menu-right" style="min-width: 220px; padding: 5px; z-index: 9999; max-height: calc(100vh - 70px); overflow-y: auto; overscroll-behavior: contain;">
                    <li id="atualizar-script" style="padding: 6px 10px; cursor: pointer; font-weight: bold; color: #1a6ed8; border-bottom: 1px solid #eee;" title="Baixa agora a Suite e os módulos do GitHub (ignora o tempo de cache) e recarrega a página">
                        &#128260; Atualizar script
                    </li>
                    <li style="padding: 5px 10px; font-weight: bold; border-bottom: 1px solid #eee; font-size: 11px;">DR. EXAMES (Lista de Espera)</li>
                    <li id="toggle-dr-exames" style="padding: 5px 10px; cursor: pointer; color: ${drExamesAtivo ? 'green' : 'red'};">
                        ${drExamesAtivo ? 'Ativado (ON)' : 'Desativado (OFF)'}
                    </li>
                    <li style="padding: 5px 10px; font-weight: bold; border-bottom: 1px solid #eee; border-top: 1px solid #eee; font-size: 11px; margin-top: 5px;">REMOVER ELEMENTOS</li>
                    <li class="toggle-remover" data-key="remove_alert_warning" style="padding: 5px 10px; cursor: pointer; color: ${alertAtivo ? 'green' : 'red'};">
                        Avisos Amarelos: ${alertAtivo ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="remove_pnotify" style="padding: 5px 10px; cursor: pointer; color: ${pnotifyAtivo ? 'green' : 'red'};">
                        Notificações Flutuantes: ${pnotifyAtivo ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="remove_dp_spaces" style="padding: 5px 10px; cursor: pointer; color: ${dpSpacesAtivo ? 'green' : 'red'};">
                        Barra DP Spaces: ${dpSpacesAtivo ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="remove_ai_assistant" style="padding: 5px 10px; cursor: pointer; color: ${aiAtivo ? 'green' : 'red'};">
                        IA Feegow: ${aiAtivo ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="remove_beamer" style="padding: 5px 10px; cursor: pointer; color: ${beamerAtivo ? 'green' : 'red'};">
                        Anúncios Feegow: ${beamerAtivo ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="ocultar_pedido_notificacoes" style="padding: 5px 10px; cursor: pointer; color: ${pushAtivo ? 'green' : 'red'};" title="Esconde o aviso 'Gostaríamos de te notificar...' (clica em 'Agora não'; nunca em 'Permitir')">
                        Ocultar pedido de notificações do Feegow: ${pushAtivo ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="ocultar_propagandas_popups" style="padding: 5px 10px; cursor: pointer; color: ${featureOcultarPropagandasPopups ? 'green' : 'red'};" title="Fecha os popups de propaganda/novidades (Amplitude) pelo X; nunca clica no botão da oferta">
                        Ocultar propagandas e novidades do Feegow (popups): ${featureOcultarPropagandasPopups ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="mostrar_pnotify_sucesso" style="padding: 5px 10px; cursor: pointer; color: ${pnMostrar.success ? 'green' : 'red'};" title="OFF esconde as notificações verdes (ex.: Dados gravados)">
                        Mostrar confirmações verdes (sucesso): ${pnMostrar.success ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="mostrar_pnotify_aviso" style="padding: 5px 10px; cursor: pointer; color: ${pnMostrar.warning ? 'green' : 'red'};" title="OFF esconde todas as notificações amarelas">
                        Mostrar avisos amarelos (ex.: PREPARO): ${pnMostrar.warning ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="mostrar_pnotify_preparo" style="padding: 5px 10px; cursor: pointer; color: ${pnMostrarPreparo ? 'green' : 'red'};" title="OFF esconde só o amarelo PREPARO: (vale se os amarelos estão ON)">
                        Mostrar avisos de PREPARO: ${pnMostrarPreparo ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="mostrar_pnotify_info" style="padding: 5px 10px; cursor: pointer; color: ${pnMostrar.info ? 'green' : 'red'};" title="OFF esconde as notificações azuis">
                        Mostrar avisos azuis (informação): ${pnMostrar.info ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="mostrar_pnotify_erro" style="padding: 5px 10px; cursor: pointer; color: ${pnMostrar.danger ? 'green' : 'red'};" title="OFF esconde as notificações vermelhas (não recomendado)">
                        Mostrar erros vermelhos: ${pnMostrar.danger ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="pdf_hoc_derma" style="padding: 5px 10px; cursor: pointer; color: ${featurePdfHocAtiva ? 'green' : 'red'}; border-top: 1px solid #eee; margin-top: 5px;" title="Mostra o atalho vermelho 'PDF HOC Derma' à esquerda de Configurações">
                        PDF HOC Derma (v3): ${featurePdfHocAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="propostas_hoc_derma" style="padding: 5px 10px; cursor: pointer; color: ${featurePropostasHocAtiva ? 'green' : 'red'};" title="Botão 'Imprimir HOC Derma' ao lado do Imprimir das propostas">
                        Imprimir HOC Derma (Propostas): ${featurePropostasHocAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="gastos_excel" style="padding: 5px 10px; cursor: pointer; color: ${featureGastosExcelAtiva ? 'green' : 'red'};" title="Botão 'Copiar para Excel' nos registros de gasto da linha do tempo do prontuário">
                        Gastos para Excel: ${featureGastosExcelAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="copiar_registro_cirurgico" style="padding: 5px 10px; cursor: pointer; color: ${featureCopiarRegistroAtiva ? 'green' : 'red'};" title="Botão 'Copiar de outro paciente' ao lado de Logs no formulário REGISTROS CIRÚRGICOS DE ENFERMAGEM">
                        Copiar Registro Cirúrgico: ${featureCopiarRegistroAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="hoc_oci" style="padding: 5px 10px; cursor: pointer; color: ${featureOciAtiva ? 'green' : 'red'};" title="Pedido OCI / APAC / AIH: botões PEDIDO APAC e PEDIDO AIH ao lado do SALVAR do cadastro do paciente. Vem DESLIGADO; ao ligar, abra o assistente de configuração (menu do Tampermonkey ou o próprio botão) e informe os dados da sua clínica, os médicos e as assinaturas.">
                        Pedido OCI / APAC / AIH: ${featureOciAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="reaplicar_permissoes" style="padding: 5px 10px; cursor: pointer; color: ${featureReaplicarPermissoesAtiva ? 'green' : 'red'};" title="Botão que reaplica a regra de permissões atual no cadastro de funcionário (aba Permissões)">
                        Reaplicar Permissões: ${featureReaplicarPermissoesAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="aba_link" style="padding: 5px 10px; cursor: pointer; color: ${featureAbaLinkAtiva ? 'green' : 'red'};" title="Abre a aba pelo link (&Aba=Permissoes) no cadastro de funcionário e mostra o botão 'Copiar link das permissões'. Vem desligada por padrão; os botões das listas funcionam mesmo com ela desligada.">
                        Abrir aba pelo link (&amp;Aba=Permissoes): ${featureAbaLinkAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="btn_perm_lista" style="padding: 5px 10px; cursor: pointer; color: ${featureBtnPermListaAtiva ? 'green' : 'red'};" title="Botão '🔐 Permissões' ao lado de cada cadastro ativo nas listas de funcionários e profissionais (abre a aba Permissões em nova aba)">
                        Botão Permissões nas listas de funcionários e profissionais: ${featureBtnPermListaAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="btn_reaplicar_lista" style="padding: 5px 10px; cursor: pointer; color: ${featureBtnReaplicarListaAtiva ? 'green' : 'red'};" title="Botão '♻️ Reaplicar' nas listas de funcionários e de profissionais ativos: abre o cadastro e reaplica a regra de permissões marcada (✓), uma vez só">
                        Botão Reaplicar nas listas: ${featureBtnReaplicarListaAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="lista_ativo" style="padding: 5px 10px; cursor: pointer; color: ${featureListaAtivoAtiva ? 'green' : 'red'};" title="Ao abrir as listas de funcionários e de profissionais, deixa o filtro de status em 'Ativo' (uma vez por carregamento; se você trocar o filtro, é respeitado)">
                        Listas de funcionários/profissionais abrem em Ativo: ${featureListaAtivoAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="todos_lista" style="padding: 5px 10px; cursor: pointer; color: ${featureTodosListaAtiva ? 'green' : 'red'};" title="Nas listas de funcionários e de profissionais, mostra todos os cadastros de uma vez (sem páginas de 20), com o filtro de status, a busca e as letras funcionando; no lugar da paginação aparece 'Mostrando todos: N cadastros'. Só leitura: busca as páginas da própria lista, não grava nada.">
                        Mostrar todos os cadastros na lista (sem páginas): ${featureTodosListaAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="btn_massa" style="padding: 5px 10px; cursor: pointer; color: ${featureBtnMassaAtiva ? 'green' : 'red'};" title="Botão '♻️ Reaplicar em todos (N)' à direita do filtro de status nas listas de funcionários e de profissionais: reaplica a regra marcada (✓) em todos os cadastros ativos que aparecem na tela, um por vez, sem abrir abas.">
                        Botão Reaplicar em todos nas listas: ${featureBtnMassaAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="confirma_massa" style="padding: 5px 10px; cursor: pointer; color: ${featureConfirmaMassaAtiva ? 'green' : 'red'};" title="Mostra a janela 'Reaplicar a regra marcada em N funcionários desta página?' antes de o botão 'Reaplicar em todos' começar. Vem ligada (ação em massa).">
                        Confirmar antes de reaplicar em todos: ${featureConfirmaMassaAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="confirma_reaplicar_lista" style="padding: 5px 10px; cursor: pointer; color: ${featureConfirmaListaAtiva ? 'green' : 'red'};" title="Mostra uma janela da Suite pedindo confirmação antes de o botão ♻️ da lista reaplicar a regra. Vem desligada: aplica direto.">
                        Pedir confirmação antes de reaplicar pela lista: ${featureConfirmaListaAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="toggle-remover" data-key="trocar_regras" style="padding: 5px 10px; cursor: pointer; color: ${featureTrocasAtiva ? 'green' : 'red'};" title="Ao reaplicar (botão da página, ♻️ da lista e Reaplicar em todos), se a regra marcada estiver na lista de trocas, aplica o destino no lugar (padrão: Permissão Médicos Padrão e Perfil Padrão viram MÉDICOS). Vale SÓ para profissionais; funcionário reaplica sempre a própria regra.">
                        Trocar regras ao reaplicar (só profissionais): ${featureTrocasAtiva ? 'ON' : 'OFF'}
                    </li>
                    <li class="editar-trocas" style="padding: 5px 10px; cursor: pointer; color: #333;" title="Lista origem => destino, separada por ponto e vírgula. Comparação sem acento, caixa ou espaços extras. Lista vazia restaura o padrão.">
                        Editar lista de trocas (só profissionais): ${trocasTexto.replace(/&/g, '&amp;').replace(/</g, '&lt;')}
                    </li>
                    <li class="toggle-remover" data-key="prof_sem_regra" style="padding: 5px 10px; cursor: pointer; color: ${featureProfSemRegraAtiva ? 'green' : 'red'};" title="Na página e na lista de PROFISSIONAIS, quando o cadastro está sem regra marcada, o Reaplicar aplica a regra MÉDICOS. Funcionário sem regra continua sem receber nada.">
                        Profissional sem regra recebe MÉDICOS (só profissionais): ${featureProfSemRegraAtiva ? 'ON' : 'OFF'}
                    </li>
                </ul>
              </div>
            `;

            // 4.9.19.2: primeiro item da engrenagem. Zera os relógios de cache (Core + módulos) e recarrega: tudo é baixado do GitHub na hora.
            btn.querySelector('#atualizar-script').addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                ['last_fetch_time', 'hoc_derma_fetch_time', 'hoc_propostas_fetch_time', 'hoc_gastos_fetch_time', 'hoc_copiareg_fetch_time', 'hoc_oci_fetch_time', 'hoc_permregra_fetch_time'].forEach(k => GM_setValue(k, 0));
                GM_setValue('core_versao', '');
                location.reload();
            });

            btn.querySelector('#toggle-dr-exames').addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                GM_setValue('dr_exames_status', !drExamesAtivo);
                location.reload();
            });

            btn.querySelectorAll('.toggle-remover').forEach(item => {
                item.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation(); 
                    const key = item.getAttribute('data-key');
                    
                    // Quase todos os itens começam como ON (true), igual à leitura no topo do script;
                    // as exceções (começam OFF) estão em PADRAO_OPCOES_OFF.
                    const valorPorDefeito = !PADRAO_OPCOES_OFF[key];
                    
                    const currentState = GM_getValue(key, valorPorDefeito);
                    GM_setValue(key, !currentState);
                    location.reload(); 
                });
            });

            const itemTrocas = btn.querySelector('.editar-trocas');
            if (itemTrocas) itemTrocas.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const novo = window.prompt('Trocar regras ao reaplicar. Formato: origem => destino ; origem => destino\n(deixe vazio para restaurar o padrão)', trocasTexto);
                if (novo === null) return;
                GM_setValue('trocas_regras_texto', novo.trim() ? novo.trim() : TROCAS_TEXTO_PADRAO);
                location.reload();
            });

            // Insere antes do primeiro elemento que ele conseguiu achar na lista de prioridades
            alvo.parentNode.insertBefore(btn, alvo);
            console.log("✅ [SUCESSO] Botão de configurações injetado na interface!");

        } catch (erroGrave) {
            console.error("💥 [ERRO FATAL] Falha ao construir o botão de configurações:", erroGrave);
        }
    }

    log('Script iniciado.');

    async function obterListaPacientes(url) {
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Erro ao buscar dados da API: ${response.status}`);
            }
            const html = await response.text();
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            const pacientes = [];
            const linhas = doc.querySelectorAll('#listaespera > tbody > tr');
            linhas.forEach(linha => {
                const linkElement = linha.querySelector('a[href*="./?P=Pacientes&Pers=1&I=" i]'); // <--- Note o " i" antes de fechar o colchete
                const nome = linkElement ? linkElement.textContent.trim() : '';
                const href = linkElement ? linkElement.getAttribute('href') : '';
                const smallElement = linkElement ? linkElement.parentElement.querySelector('small') : null;
                const descricao = smallElement ? smallElement.textContent.trim() : '';
                if (nome && href) {
                    pacientes.push({
                        nome,
                        href,
                        descricao
                    });
                }
            });
            return pacientes;
        } catch (error) {
            log(`Erro ao buscar dados da API: ${error.message}`);
            return [];
        }
    }

    function compararListas(listaDrExames, listaTodos) {
        return listaDrExames.filter(pacienteDr => {
            return !listaTodos.some(pacienteTodos => {
                return pacienteTodos.nome === pacienteDr.nome && pacienteTodos.descricao === pacienteDr.descricao;
            });
        });
    }

    async function contarDrExames() {
        log('Iniciando contagem de pacientes DR. EXAMES (comparando listas estritamente da API).');
        const listaDrExames = await obterListaPacientes(urlApiDrExames);
        const listaTodos = await obterListaPacientes(urlApiTodos);
        log('Comparação de Pacientes (Todos | DR. EXAMES):');
        listaDrExames.forEach(pacienteDr => {
            const pacienteTodos = listaTodos.find(pacienteTodos => {
                return pacienteTodos.nome === pacienteDr.nome;
            });
            if (pacienteTodos) {
                log(` ${pacienteTodos.nome} - ${pacienteTodos.descricao} | ${pacienteDr.nome} - ${pacienteDr.descricao}`);
            } else {
                log(` N/A | ${pacienteDr.nome} - ${pacienteDr.descricao}`);
            }
        });
        const pacientesExclusivos = compararListas(listaDrExames, listaTodos);
        pacientesExclusivos.forEach(paciente => {
            log(`Paciente DR. EXAMES exclusivo: ${paciente.nome} - ${paciente.descricao}`);
        });
        log(`Total de pacientes DR. EXAMES exclusivos: ${pacientesExclusivos.length}`);
        if (exibirTodos === 0) {
            exibirContagem(listaTodos.length, listaTodos);
        } else {
            exibirContagem(pacientesExclusivos.length, pacientesExclusivos);
        }
    }

    function calcularCorFundo(contador) {
        if (contador <= 5) {
            const green = Math.round(200 - (contador - 1) * 40);
            const red = Math.round(255 - (5 - contador) * 51);
            return `rgb(${red}, ${green}, 0)`;
        } else {
            return '#FF0000';
        }
    }

    function toggleListasVisibilidade() {
        const lista1 = document.getElementById('listaPacientesDrExames');
        const header1 = document.getElementById('listaDrExamesHeader');
        const lista2 = document.getElementById('segundaListaDrExames');
        const header2 = document.getElementById('segundaListaDrExamesHeader');
        const botao = document.getElementById('toggleListasDrExames');
        if (lista1 && lista2) {
            const visivel = lista1.style.display !== 'none';
            lista1.style.display = visivel ? 'none' : 'block';
            header1.style.display = visivel ? 'none' : 'block';
            lista2.style.display = visivel ? 'none' : 'none';
            header2.style.display = visivel ? 'none' : 'none';
            botao.textContent = visivel ? 'Mostrar Listas DR. EXAMES' : 'Esconder Listas DR. EXAMES';
            log(`Listas DR. EXAMES ${visivel ? 'escondidas' : 'exibidas'}.`);
        }
    }

    function configurarIntersectionObserver() {
        const lista1 = document.getElementById('listaPacientesDrExames');
        const header1 = document.getElementById('listaDrExamesHeader');
        const lista2 = document.getElementById('segundaListaDrExames');
        const header2 = document.getElementById('segundaListaDrExamesHeader');
        if (lista1 && header1 && lista2 && header2) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) {
                        lista2.style.display = 'block';
                        header2.style.display = 'block';
                        log('Lista superior fora de vista. Exibindo lista inferior.');
                    } else {
                        lista2.style.display = 'none';
                        header2.style.display = 'none';
                        log('Lista superior visível. Ocultando lista inferior.');
                    }
                });
            }, {
                root: null,
                threshold: 0.1
            });
            observer.observe(lista1);
            log('IntersectionObserver configurado para monitorar visibilidade da lista superior.');
        }
    }

    function exibirContagem(contador, pacientes) {
        log(`Exibindo contagem: ${contador}`);
        let contadorElement = document.getElementById('drExamesCount');
        let botaoToggle = document.getElementById('toggleListasDrExames');
        if (!contadorElement) {
            log('Elemento de contagem não encontrado. Criando.');
            contadorElement = document.createElement('span');
            contadorElement.id = 'drExamesCount';
            contadorElement.className = 'va-m ml15';
            const pacientesAguardando = document.querySelector('li.crumb-link.hidden-sm.hidden-xs');
            if (pacientesAguardando && pacientesAguardando.parentNode) {
                pacientesAguardando.parentNode.insertBefore(contadorElement, pacientesAguardando.nextSibling);
                log('Elemento de contagem inserido à direita de "pacientes aguardando".');
            } else {
                log('Elemento "pacientes aguardando" não encontrado ou sem pai.');
            }
        }
        if (contador === 0) {
            contadorElement.textContent = 'Nenhum paciente exclusivo do DR. EXAMES';
            contadorElement.style.backgroundColor = 'transparent';
            contadorElement.style.padding = '0';
            contadorElement.style.borderRadius = '0';
            contadorElement.style.fontSize = '18px';
            contadorElement.style.textShadow = 'none';
            contadorElement.style.color = 'black';
            if (botaoToggle) {
                botaoToggle.remove();
                log('Botão de visibilidade removido pois não há pacientes exclusivos.');
            }
            const listaPacientesElement = document.getElementById('listaPacientesDrExames');
            const listaDrExamesHeader = document.getElementById('listaDrExamesHeader');
            const segundaListaElement = document.getElementById('segundaListaDrExames');
            const segundaListaHeader = document.getElementById('segundaListaDrExamesHeader');
            if (listaPacientesElement) {
                listaPacientesElement.remove();
            }
            if (listaDrExamesHeader) {
                listaDrExamesHeader.remove();
            }
            if (segundaListaElement) {
                segundaListaElement.remove();
            }
            if (segundaListaHeader) {
                segundaListaHeader.remove();
            }
            log('Nenhum paciente exclusivo. Listas e cabeçalhos removidos.');
            return;
        }
        contadorElement.style.padding = '8px 15px';
        contadorElement.style.borderRadius = '8px';
        contadorElement.style.fontSize = '16px';
        contadorElement.style.textShadow = '-1px -1px 0 black, 1px -1px 0 black, -1px 1px 0 black, 1px 1px 0 black';
        contadorElement.style.color = 'white';
        contadorElement.style.backgroundColor = calcularCorFundo(contador);
        contadorElement.textContent = `Pacientes exclusivos no DR. EXAMES: ${contador}`;
        log('Contagem atualizada no elemento.');
        if (!botaoToggle && pacientes.length > 0) {
            botaoToggle = document.createElement('button');
            botaoToggle.id = 'toggleListasDrExames';
            botaoToggle.textContent = 'Esconder Listas DR. EXAMES';
            botaoToggle.style.marginLeft = '10px';
            botaoToggle.style.padding = '8px 15px';
            botaoToggle.style.borderRadius = '8px';
            botaoToggle.style.backgroundColor = '#31708f';
            botaoToggle.style.color = 'white';
            botaoToggle.style.border = 'none';
            botaoToggle.style.cursor = 'pointer';
            botaoToggle.addEventListener('click', toggleListasVisibilidade);
            contadorElement.parentNode.insertBefore(botaoToggle, contadorElement.nextSibling);
            log('Botão de alternar visibilidade das listas adicionado.');
        }
        let listaPacientesElement = document.getElementById('listaPacientesDrExames');
        let listaDrExamesHeader = document.getElementById('listaDrExamesHeader');
        if (!listaPacientesElement) {
            log('Elemento da primeira lista de pacientes não encontrado. Criando.');
            listaPacientesElement = document.createElement('div');
            listaPacientesElement.id = 'listaPacientesDrExames';
            const panelMenuElement = document.querySelector('div.panel-menu.br-n.hidden-xs');
            if (panelMenuElement && panelMenuElement.parentNode) {
                listaDrExamesHeader = document.createElement('div');
                listaDrExamesHeader.textContent = 'LISTA DE EXCLUSIVOS NO DR EXAMES';
                listaDrExamesHeader.style.backgroundColor = '#d9edf7';
                listaDrExamesHeader.style.color = '#31708f';
                listaDrExamesHeader.style.padding = '12px';
                listaDrExamesHeader.style.fontSize = '18px';
                listaDrExamesHeader.style.fontWeight = '600';
                listaDrExamesHeader.style.textAlign = 'center';
                listaDrExamesHeader.style.borderRadius = '8px 8px 0 0';
                listaDrExamesHeader.style.borderBottom = '2px solid #31708f';
                listaDrExamesHeader.id = 'listaDrExamesHeader';
                panelMenuElement.parentNode.insertBefore(listaDrExamesHeader, panelMenuElement);
                panelMenuElement.parentNode.insertBefore(listaPacientesElement, panelMenuElement);
                log('Elemento da primeira lista de pacientes inserido antes do elemento <div class="panel-menu br-n hidden-xs">.');
                listaPacientesElement.style.display = 'block';
                listaPacientesElement.style.marginTop = '10px';
                listaPacientesElement.style.width = '100%';
                listaPacientesElement.style.backgroundColor = '#f9f9f9';
                listaPacientesElement.style.borderRadius = '0 0 8px 8px';
                listaPacientesElement.style.border = '1px solid #d9edf7';
                listaPacientesElement.style.padding = '10px';
            } else {
                log('Elemento <div class="panel-menu br-n hidden-xs"> não encontrado.');
            }
        }
        listaPacientesElement.innerHTML = '';
        if (pacientes && pacientes.length > 0) {
            const lista = document.createElement('ul');
            lista.style.listStyleType = 'none';
            lista.style.padding = '0';
            lista.style.margin = '0';
            pacientes.forEach((paciente, index) => {
                const item = document.createElement('li');
                const descricao = paciente.descricao ? paciente.descricao : 'Sem detalhes';
                const link = document.createElement('a');
                link.href = paciente.href || '#';
                link.textContent = paciente.nome;
                link.style.color = 'blue';
                link.style.textDecoration = 'none';
                link.style.cursor = 'pointer';
                item.style.fontSize = '16px';
                item.style.padding = '10px 15px';
                item.style.borderBottom = '1px solid #e0e0e0';
                item.style.backgroundColor = index % 2 === 0 ? '#ffffff' : '#f1f1f1';
                item.style.display = 'flex';
                item.style.alignItems = 'center';
                item.style.transition = 'background-color 0.2s';
                if (descricao.includes('Primeira vez')) {
                    const badge = document.createElement('span');
                    badge.textContent = 'Primeira vez';
                    badge.style.backgroundColor = '#31708f';
                    badge.style.color = 'white';
                    badge.style.padding = '2px 8px';
                    badge.style.borderRadius = '4px';
                    badge.style.marginRight = '10px';
                    badge.style.fontSize = '12px';
                    item.appendChild(badge);
                }
                item.appendChild(link);
                item.appendChild(document.createTextNode(` - ${descricao}`));
                item.style.cursor = 'pointer';
                item.addEventListener('mouseover', () => {
                    item.style.backgroundColor = '#e6f3fa';
                });
                item.addEventListener('mouseout', () => {
                    item.style.backgroundColor = index % 2 === 0 ? '#ffffff' : '#f1f1f1';
                });
                lista.appendChild(item);
                log(`Nome estilizado como hyperlink azul sem sublinhado na primeira lista: ${paciente.nome}${descricao.includes('Primeira vez') ? ' (com badge Primeira vez)' : ''}`);
            });
            listaPacientesElement.appendChild(lista);
            pacientes.forEach(paciente => {
                log(`Nome: ${paciente.nome}, Descrição: ${paciente.descricao}`);
            });
            log('Tabela #listaespera > tbody não será modificada, conforme solicitado.');
            const listaEsperaTable = document.querySelector('#listaespera');
            if (listaEsperaTable) {
                const segundaListaAntiga = document.getElementById('segundaListaDrExames');
                if (segundaListaAntiga) {
                    segundaListaAntiga.remove();
                    log('Segunda lista antiga removida.');
                }
                const segundaListaHeaderAntiga = document.getElementById('segundaListaDrExamesHeader');
                if (segundaListaHeaderAntiga) {
                    segundaListaHeaderAntiga.remove();
                    log('Cabeçalho da segunda lista antiga removido.');
                }
                const segundaListaHeader = document.createElement('div');
                segundaListaHeader.textContent = 'SEGUNDA LISTA DE EXCLUSIVOS NO DR EXAMES';
                segundaListaHeader.style.backgroundColor = '#d9edf7';
                segundaListaHeader.style.color = '#31708f';
                segundaListaHeader.style.padding = '12px';
                segundaListaHeader.style.fontSize = '18px';
                segundaListaHeader.style.fontWeight = '600';
                segundaListaHeader.style.textAlign = 'center';
                segundaListaHeader.style.borderRadius = '8px 8px 0 0';
                segundaListaHeader.style.borderBottom = '2px solid #31708f';
                segundaListaHeader.id = 'segundaListaDrExamesHeader';
                segundaListaHeader.style.display = 'none';
                listaEsperaTable.parentNode.insertBefore(segundaListaHeader, listaEsperaTable.nextSibling);
                const segundaListaElement = document.createElement('div');
                segundaListaElement.id = 'segundaListaDrExames';
                segundaListaElement.style.display = 'none';
                segundaListaElement.style.marginTop = '10px';
                segundaListaElement.style.width = '100%';
                segundaListaElement.style.backgroundColor = '#f9f9f9';
                segundaListaElement.style.borderRadius = '0 0 8px 8px';
                segundaListaElement.style.border = '1px solid #d9edf7';
                segundaListaElement.style.padding = '10px';
                const lista = document.createElement('ul');
                lista.style.listStyleType = 'none';
                lista.style.padding = '0';
                lista.style.margin = '0';
                pacientes.forEach((paciente, index) => {
                    const item = document.createElement('li');
                    const descricao = paciente.descricao ? paciente.descricao : 'Sem detalhes';
                    const link = document.createElement('a');
                    link.href = paciente.href || '#';
                    link.textContent = paciente.nome;
                    link.style.color = 'blue';
                    link.style.textDecoration = 'none';
                    link.style.cursor = 'pointer';
                    item.style.fontSize = '16px';
                    item.style.padding = '10px 15px';
                    item.style.borderBottom = '1px solid #e0e0e0';
                    item.style.backgroundColor = index % 2 === 0 ? '#ffffff' : '#f1f1f1';
                    item.style.display = 'flex';
                    item.style.alignItems = 'center';
                    item.style.transition = 'background-color 0.2s';
                    if (descricao.includes('Primeira vez')) {
                        const badge = document.createElement('span');
                        badge.textContent = 'Primeira vez';
                        badge.style.backgroundColor = '#31708f';
                        badge.style.color = 'white';
                        badge.style.padding = '2px 8px';
                        badge.style.borderRadius = '4px';
                        badge.style.marginRight = '10px';
                        badge.style.fontSize = '12px';
                        item.appendChild(badge);
                    }
                    item.appendChild(link);
                    item.appendChild(document.createTextNode(` - ${descricao}`));
                    item.style.cursor = 'pointer';
                    item.addEventListener('mouseover', () => {
                        item.style.backgroundColor = '#e6f3fa';
                    });
                    item.addEventListener('mouseout', () => {
                        item.style.backgroundColor = index % 2 === 0 ? '#ffffff' : '#f1f1f1';
                    });
                    lista.appendChild(item);
                    log(`Nome estilizado como hyperlink azul sem sublinhado na segunda lista: ${paciente.nome}${descricao.includes('Primeira vez') ? ' (com badge Primeira vez)' : ''}`);
                });
                segundaListaElement.appendChild(lista);
                listaEsperaTable.parentNode.insertBefore(segundaListaElement, segundaListaHeader.nextSibling);
                log('Segunda lista (idêntica à primeira) adicionada abaixo do #listaespera, inicialmente oculta.');
                configurarIntersectionObserver();
            } else {
                log('Tabela #listaespera não encontrada para adicionar a segunda lista.');
            }
        }
    }

    async function executarVerificacao() {
        log('Executando verificação periódica geral.');
        removerElementosIndesejados();
        verificarMensagemLogin();
        adicionarBotaoProntuarioAgenda();
        adicionarBotaoControleDrExames();

        if (isPaginaListaEspera()) {
            adicionarBotaoEspecialidadeTabela();
            adicionarBotaoEspecialidadeDropdown();
            manterValor30();

            // Só consome internet e API se o botão deste PC estiver "ON"
            if (isDrExamesAtivo()) {
                await contarDrExames();
            } else {
                log('Verificação DR. EXAMES ignorada: Função desativada neste PC.');
            }
        }
    }

    log('Chamando funções iniciais.');
    executarVerificacao();
    setInterval(executarVerificacao, intervaloVerificacao);
    log('Script finalizado.');
})();
