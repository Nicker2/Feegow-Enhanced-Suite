// ==UserScript==
// @name         HOC Reaplicar Permissões (Feegow)
// @namespace    https://github.com/Nicker2
// @version      1.12.0
// @description  No cadastro de funcionário e de profissional do Feegow (aba Permissões): botão "Reaplicar regra atual" (reaplica a regra predefinida que a pessoa já tem, clicando no próprio "Aplicar" da regra) e, à esquerda dele, ferramentas para os MODELOS de permissão (regras predefinidas): Backup das regras (arquivo JSON datado no seu PC, só leitura), Comparar com backup, Restaurar uma regra (prévia, padrão só repor o que falta, releitura e conferência) e Restaurar todas (travado até haver backup revisado e 10 restaurações individuais conferidas). Nas listas de funcionários e profissionais, mostra ao lado de cada cadastro ATIVO os botões "🔐 Permissões" (abre a aba Permissões em nova aba) e "♻️ Reaplicar" (abre e reaplica a regra marcada, uma vez só) e o botão "♻️ Reaplicar em todos (N)" à direita do filtro de status (reaplica a regra marcada em todos os cadastros ativos da tela (funcionários ou profissionais), um por vez, com confirmação, progresso, Parar e relatório). Nas duas listas, mostra TODOS os cadastros de uma vez, sem páginas ("Mostrando todos: N cadastros"; funciona com filtro, busca e letra). Também abre a aba pelo link (&Aba=Permissoes, desligado por padrão) e copia o link das permissões. Selo "Regra atual" no cabeçalho da aba. Opção "+ MEMED" (desligada por padrão; selo ao lado do "Salvar permissões"): acrescenta permissões ocultas que o Feegow não mostra na tela (padrão memedV e relatoriosprescricoesmemedV) ao "Salvar permissões" original, ao Salvar do Editar da regra e ao Restaurar. Permissões INDIVIDUAIS (1.11.0/1.12.0): nas listas, "💾 Backup de todos (N)" (segue o filtro, inclusive "Todos os status"; um por vez, Parar, para em 3 erros seguidos; arquivo JSON compacto no PC) e "🔎 Comparar com backup" (ganhou/perdeu, regra trocada, permissões novas; relatório .txt); na aba Permissões da pessoa, "Backup desta pessoa", "Comparar com backup" e "Restaurar esta pessoa" (prévia, padrão só repor o que falta, confirmação, grava pelo "Salvar permissões" original e relê para conferir; sem restaurar em massa). Os botões de regras não mexem nas permissões do funcionário. Regras de desconto ficam de fora. Já vem com o Core da Feegow Enhanced Suite; com o Core instalado, este avulso não é necessário.
// @author       Nicolas Bonza Cavalari Borges
// @match        https://*.feegow.com/*
// @match        https://feegow.com/*
// @match        https://*.feegow.com.br/*
// @match        https://feegow.com.br/*
// @icon         https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://app.feegow.com/&size=16
// @run-at       document-idle
// @grant        none
// @downloadURL  https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-reaplicar-permissoes.user.js
// @updateURL    https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-reaplicar-permissoes.meta.js
// ==/UserScript==
