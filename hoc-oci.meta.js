// ==UserScript==
// @name         HOC Pedido OCI / APAC / AIH (Feegow) - genérico
// @namespace    https://github.com/Nicker2
// @version      1.0.0
// @description  Botões "PEDIDO APAC" e "PEDIDO AIH" ao lado do SALVAR do cadastro do paciente do Feegow: gera o laudo de OCI, de procedimento avulso (não OCI, com anamnese nas Observações) e de AIH em PDF, conferindo idade, CID, CPF/CNS e CEP. Versão GENÉRICA: sem dados de clínica e sem assinaturas; cada clínica preenche os seus no assistente de configuração (ficam só no navegador). Vem DESLIGADO na engrenagem da Feegow Enhanced Suite.
// @author       Nicolas Bonza Cavalari Borges
// @match        https://*.feegow.com/*
// @match        https://feegow.com/*
// @match        https://*.feegow.com.br/*
// @match        https://feegow.com.br/*
// @icon         https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://app.feegow.com/&size=16
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @connect      viacep.com.br
// @downloadURL  https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-oci.user.js
// @updateURL    https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-oci.meta.js
// ==/UserScript==
