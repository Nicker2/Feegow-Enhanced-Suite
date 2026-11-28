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
