# 📜 Histórico de alterações

> Voltar para o [README](../README.md). O histórico completo, commit a commit, está no [log do GitHub](https://github.com/Nicker2/Feegow-Enhanced-Suite/commits/main). O histórico detalhado das Propostas fica em [hoc-derma-propostas.md](hoc-derma-propostas.md#10-histórico-de-versões).

## Versões atuais

| Script | Versão |
| :--- | :---: |
| Core | 1.2.8.0 |
| Suite principal | 4.9.21.3 |
| PDF HOC Derma (Timbrador) | 3.1.0 |
| Propostas HOC Derma | 1.4.11 |
| HOC Gastos para Excel | 1.1.0 |
| HOC Copiar Registro Cirúrgico | 1.1.0 |
| HOC Reaplicar Permissões | 1.12.0 |
| HOC Pedido OCI / APAC / AIH (genérico) | 1.0.0 |

---

### Core 1.2.8.0 (07/12/2026): roda também em URLs sem /main/

- **Causa:** o `@match` do Core era `https://*.feegow.com/*/*`, que exige uma pasta no caminho (ex.: `/main/`). Em endereços como `https://app.feegow.com/?P=Profissionais&Pers=Follow` o Tampermonkey não rodava o Core, então a Suite e os módulos (inclusive o Reaplicar Permissões) não apareciam.
- **Correção:** `@match https://*.feegow.com/*`. Cobre tudo o que o padrão antigo cobria (mesmos subdomínios, iframes incluídos, como antes) e também a raiz `/?P=...`. Não passa a rodar em `feegow.com.br` nem fora do Feegow. Nenhum filtro interno dependia de `/main/`: a Suite e os módulos olham só o `?P=` (`location.search`).
- **Suite 4.9.21.3:** o mesmo `@match`, só para quem tem a Suite instalada avulsa. Na cascata nada muda nela.
- Paliativo enquanto o Tampermonkey não atualiza o Core: pôr `/main` no endereço (`https://app.feegow.com/main/?P=Profissionais&Pers=Follow`).

### Reaplicar Permissões 1.11.0 e 1.12.0 (07/12/2026): backup, comparar e restaurar das permissões de cada pessoa

- **1.11.0, backup e comparar (só leitura):** nas listas de funcionários e de profissionais, à direita do **♻️ Reaplicar em todos**, os botões **💾 Backup de todos (N)** e **🔎 Comparar com backup**. N segue o filtro da tela, inclusive **Todos os status**. A leitura é a mesma do Reaplicar em todos (corpo vazio, só renderiza a aba), um por vez, com pausa de 500 a 800 ms, limite de 30 s por pessoa, progresso, **Parar** e relatório. Para sozinho em **3 erros seguidos** (sessão expirada) e baixa `…-INCOMPLETO.json`. Cadastro desabilitado sem formulário vira "sem acesso", e não erro.
- **Arquivo** `feegow-permissoes-pessoas-AAAA-MM-DD-HHMM.json`, compacto: cabeçalho (data, autor, versão, lista, filtro, esperadas/lidas, status, erros, hash), o universo de permissões com rótulos uma vez só e, por pessoa, regra, índices marcados, valores fora do universo, financeiro e campos ocultos (nunca o token). Ele diz que guarda "o que a aba Permissões mostra" (MEMED, acessos por unidade e descontos não entram). Fica só no PC (LGPD).
- **Comparar:** por pessoa, o que perdeu, o que ganhou, regra trocada, permissões novas do Feegow e financeiro; cadastros fora do backup e do backup fora da lista; relatório `.txt`.
- Na aba **Permissões** da pessoa, uma barra no topo do formulário (o cabeçalho não muda): **Backup desta pessoa** e **Comparar com backup**.
- **1.12.0, Restaurar esta pessoa:** prévia (vai voltar, ganhou, novas, regra), padrão **só repor o que falta**, opção **deixar igual ao backup**, financeiro só com caixa própria, confirmação, backup pré-restauração, e grava pelo **"Salvar permissões" original** (marca as caixinhas da própria página e clica no botão; o + MEMED entra pelo listener de submit). Depois relê e confere, na hora ou quando a página recarregar (conferência guardada na aba por 10 min). Recusa quando a tela tem mudanças não salvas. **Sem restaurar em massa. A validar no Feegow real.**
- **Correção:** o nome do cadastro na confirmação do Reaplicar (e no aviso final) trazia o texto dos selos "Regra atual" e "+ MEMED" (desde a 1.9.0).
- Suite e Core não mudam. Os botões das listas podem ser desligados com `data-hoc-cfg-btn-backup-pessoas="0"` no `<html>`.

### Reaplicar Permissões 1.9.0 e 1.10.0 (07/12/2026): selo "Regra atual" e opção "+ MEMED"

- **1.9.0:** na aba Permissões do cadastro (funcionário e profissional), à esquerda do **Backup das regras**, aparece o selo verde **Regra atual: <nome>** (a regra com ✓ verde), ou o cinza **Sem regra aplicada**. Só leitura.
- **1.10.0, permissões ocultas extras ("+ MEMED"):** o Feegow aceita permissões que não aparecem como caixinha na tela (`memedV` = "Memed (Visualizar)" e `relatoriosprescricoesmemedV` = "Prescrições Memed (Visualizar)", provadas no Histórico de Ações). O Salvar do Feegow só manda as caixinhas, por isso salvar **apaga** essas permissões. Com a opção ligada, o módulo acrescenta `<input type="hidden" name="Permissoes" value="|id|">`:
  - no **Salvar permissões** original do cadastro, no `submit` (o POST normal da página; Ajax, `fetch` e iframe não gravam);
  - no **Salvar** do **Editar** de uma regra predefinida (`#FormEditaPermissoes`, salvo por `$.post(saveEditaPermissoes.asp, serialize())`);
  - no **Restaurar uma/todas** (`montarCorpo`).
- Selo **+ MEMED desligado / + MEMED ativo (2)** logo à esquerda do Salvar permissões. O clique abre a configuração (ligar e editar a lista de ids). A opção **vem desligada** e vale por navegador. Ao lado do Salvar do modal da regra aparece o selinho **+ MEMED (2)**. Nunca há repetidos, e um id que já for caixinha na tela não é acrescentado.
- **Backup e Comparar:** como as ocultas não aparecem na tela, elas não são lidas nem comparadas (sem diferença falsa). O backup registra só a opção (`extrasOcultos`). O **Restaurar** as mantém com a opção ligada, e a prévia avisa quando está desligada. O **Reaplicar** não muda: aplicar uma regra leva o que ela tem gravado, então a regra precisa ser salva com o MEMED antes.
- Suite e Core não mudam: a configuração fica no próprio módulo, sem item novo na engrenagem.

### Suite 4.9.21.2 (02/12/2026): a Suite parava quando a página já abria com aviso do Feegow
- **Causa:** ao fechar um aviso amarelo ou azul já presente na tela, a rotina chamava `log()` antes de `debugMode` existir (`ReferenceError`) e a Suite inteira parava. Acontecia sempre nos pacientes com esse aviso.
- **Correção:** `debugMode` declarado no topo. O Core não muda.

### Suite 4.9.21.1 (02/12/2026): a Suite não iniciava se a página já tinha carregado
- **Causa:** tudo começava em `window.onload`. Quando a página terminava de carregar antes de a Suite entrar, o evento já tinha passado e nada aparecia (botões, engrenagem e módulos). Não era a causa dos cadastros em que a falha era fixa (ver 4.9.21.2).
- **Correção:** se a página já carregou, a Suite parte na hora; senão espera o `load`, com reserva de 8 s se a página nunca terminar. Roda uma vez só por página. O Core não muda.

### Core 1.2.7.0, Suite 4.9.21.0 e Pedido OCI / APAC / AIH 1.0.0 (29/11/2026): novo módulo genérico, desligado por padrão

- Novo módulo **HOC Pedido OCI / APAC / AIH** (`hoc-oci.user.js`), carregado pela Suite como os outros (cópia guardada por até 60 min), mas só com o item **Pedido OCI / APAC / AIH** ligado na engrenagem. **Vem OFF** (quem nunca mexeu não tem valor guardado e cai no OFF; quem ligar à mão é respeitado), para não duplicar com outro módulo de pedido de OCI que o computador já use.
- Botões **PEDIDO APAC** e **PEDIDO AIH** ao lado do SALVAR do cadastro do paciente: laudo de OCI, de procedimento avulso (9 padrões com CIDs e limites, justificativa do OCT em menor de 18 anos, anamnese nas Observações), de AIH (esqueleto), médico solicitante pela última evolução, CEP geral e responsável por idade, filtro de médicos ativos no Feegow e validações de CPF/CNS/CEP/CID.
- **Genérico:** sem dados de clínica, sem médicos e sem assinaturas. O **assistente de configuração** (menu do Tampermonkey ou botão nas Configurações) tem: Dados da clínica (nome e CNES obrigatórios, CNPJ validado, endereço, diretor, município padrão, CEP geral), Médicos (CRM/UF, CNS e CPF com dígito verificador, RQE, trazer os ativos do Feegow), Assinaturas (foto PNG/JPG vira PNG transparente no navegador, prévia no quadro 45) e Backup (exportar/importar .json). Tudo fica só no navegador do PC.
- Guia com prints fictícios: [oci-generico.md](oci-generico.md).
- Core 1.2.7.0: só a versão e a descrição mudam, para os computadores baixarem a Suite nova na hora.

### Core 1.2.6.0, Suite 4.9.20.0 e Copiar Registro Cirúrgico 1.1.0 (28/11/2026): novo módulo

- Novo módulo **HOC Copiar Registro Cirúrgico** (`hoc-copiar-registro-cirurgico.user.js`), carregado pela Suite como os outros (cópia guardada por até 60 min). Item **Copiar Registro Cirúrgico** na engrenagem, **ON** por padrão; **Atualizar script** também baixa o módulo.
- Botão **Copiar de outro paciente** ao lado esquerdo de **Logs** (cabeçalho e rodapé) no formulário REGISTROS CIRÚRGICOS DE ENFERMAGEM. Pede o ID do paciente, lê a timeline dele (somente leitura) e preenche a tabela (PROCEDIMENTO até ENFERMEIRO RT) e os textos (SINAIS VITAIS, EVOLUÇÕES e assinatura). NOME, PRONTUÁRIO, DATA DE NASCIMENTO, DATA e CONVÊNIO do paciente atual não mudam.
- Core 1.2.6.0: só a versão e a descrição mudam, para os computadores baixarem a Suite nova na hora.

### Core 1.2.5.0 e Suite 4.9.19.0 (27/11/2026): novo padrão das notificações do Feegow (só verde e vermelho)

- Novo padrão: **Mostrar confirmações verdes (sucesso)** ON, **Mostrar erros vermelhos** ON; **Mostrar avisos amarelos**, **Mostrar avisos de PREPARO** e **Mostrar avisos azuis** OFF.
- Migração única (chave `mig_pnotify_49190`): grava esses valores uma vez em todos os PCs; depois a escolha de cada PC na engrenagem vale.

### Core 1.2.4.0 e Suite 4.9.18.0 (27/11/2026): mostrar/ocultar notificações do Feegow por tipo

- Cinco opções novas na engrenagem, todas **ON por padrão** (substituído na 4.9.19.0): **Mostrar confirmações verdes (sucesso)**, **Mostrar avisos amarelos (ex.: PREPARO)**, **Mostrar avisos de PREPARO** (sub-opção, vale com os amarelos ON), **Mostrar avisos azuis (informação)** e **Mostrar erros vermelhos**.
- OFF fecha e remove aquele tipo de notificação PNotify (`alert-success`, `alert-warning`, `alert-info`, `alert-danger`). Com tudo ON nada é tocado.

### Core 1.2.2.0, Suite 4.9.16.0 e Reaplicar Permissões 1.8.0 (26/11/2026): profissionais recebem a regra MÉDICOS ao reaplicar

Vale **só para profissionais** (página, ♻️ por linha e "♻️ Reaplicar em todos"):

- **Troca de regra:** se a regra marcada (✓) for "Permissão Médicos Padrão" ou "Perfil Padrão", o Reaplicar aplica a regra **MÉDICOS** no lugar (id lido da tabela de regras do próprio cadastro; nome comparado sem acento, caixa e espaços extras). Se a regra MÉDICOS não existir no cadastro, nada é aplicado e aparece o aviso.
- **Sem regra marcada:** profissional sem ✓ também recebe MÉDICOS.
- Funcionários não mudam: reaplicam sempre a própria regra marcada (mesmo "Perfil Padrão") e, sem ✓, nada é aplicado.
- Toast, confirmação e relatório mostram o que foi feito: "Permissão Médicos Padrão → MÉDICOS" ou "sem regra → MÉDICOS".
- Engrenagem: **Trocar regras ao reaplicar (só profissionais)** (ON), **Editar lista de trocas (só profissionais)** (formato `origem => destino ; origem => destino`; padrão `Permissão Médicos Padrão => MÉDICOS ; Perfil Padrão => MÉDICOS`) e **Profissional sem regra recebe MÉDICOS (só profissionais)** (ON). Atributos `data-hoc-cfg-trocas` e `data-hoc-cfg-prof-sem-regra`.
- Detalhe do Feegow: "Perfil Padrão" é uma **etiqueta** ao lado do nome do modelo padrão do tipo (em profissionais, "Permissão Médicos Padrão"; em funcionários, "Permissão Funcionários Padrão"). O módulo ignora as etiquetas ao comparar nomes.

### Core 1.2.1.0, Suite 4.9.15.0 e Reaplicar Permissões 1.7.0 (26/11/2026): permissões também em PROFISSIONAIS

- **Correção de premissa:** profissional TEM regras predefinidas de permissões, exatamente como funcionário. A aba Permissões do profissional usa as mesmas requisições, trocando `T=Funcionarios` por `T=Profissionais` (`ajxContent.asp?P=Permissoes&T=Profissionais&I=<id>&Pers=1&Div=divPermissoes`; leitura/gravação das regras em `EditaPermissoes.asp` / `saveEditaPermissoes.asp` com `T=Profissionais`). O `I` da linha da lista é o mesmo do `ajxContent`, e o `UsId` do botão Aplicar bate com o campo `e` do formulário.
- Na página do profissional: botão **Reaplicar regra atual** e as ferramentas **Backup das regras / Comparar com backup / Restaurar uma regra / Restaurar todas** (a lista de regras é a mesma; os backups continuam compatíveis).
- Na lista de profissionais: botão **♻️ Reaplicar** por linha (ativos) e **♻️ Reaplicar em todos (N)** habilitado, com a mesma confirmação, progresso, Parar e relatório (cada item usa o `T` do próprio cadastro).
- **Correção do link `&Aba=Permissoes`/`hocAba=1` em profissionais:** no cadastro do profissional três links usam `href="#divPermissoes"` (Procedimentos da Agenda, Permissões e Compartilhamento de Prontuário, com o mesmo id `gtPermissoes`). O módulo clicava no primeiro e abria "Procedimentos da Agenda". Agora a aba é reconhecida pelo `onclick` `ajxContent('Permissoes...')`.
- Removidos os textos "profissional não tem regras predefinidas" (tooltips, avisos e docs). A Suite 4.9.15.0 e o Core 1.2.1.0 só sobem de versão para o módulo novo ser baixado na hora.

### Core 1.2.0.0, Suite 4.9.14.0 e Reaplicar Permissões 1.6.0 (26/11/2026): listas mostram todos os cadastros, sem páginas

- Nas listas `?P=Funcionarios&Pers=Follow` e `?P=Profissionais&Pers=Follow`, aparecem **todos os cadastros de uma vez** (antes eram 20 por página). No lugar da paginação: "Mostrando todos: N cadastros".
- Técnica: o endpoint da lista (`accounts-bff.feegow.com/staff|professionals/view-data`) **ignora `pageSize`** (sempre 20) e o componente não re-renderiza se a propriedade `list` for trocada. Então o módulo instala um gancho no `fetch` da página: quando o componente pede a lista (com o filtro, a busca e a letra dele), o gancho busca as demais páginas pela mesma URL e os mesmos cabeçalhos, junta as linhas e devolve uma única resposta (`totalPages: 1`). Só GET (leitura), 4 pedidos em paralelo, teto de 1000 cadastros, sem duplicados; se qualquer página falhar, vale a resposta original (lista paginada normal).
- Funciona com o filtro "Ativo" (83 funcionários / 50 profissionais), "Todos os status", busca e letras. Os botões 🔐/♻️ por linha e o **♻️ Reaplicar em todos (N)** seguem iguais: N = funcionários ativos na tela; o botão fica desabilitado enquanto a lista carrega e a confirmação continua aparecendo ("... em N funcionários desta lista?").
- Engrenagem: **Mostrar todos os cadastros na lista (sem páginas)** (ON, migração para ficar ON em todos os PCs). Atributo `data-hoc-cfg-todos`.
- Corrigido o cabeçalho `@version` do script avulso (estava 1.4.0 no `.user.js`).
- Core 1.2.0.0 faz a Suite nova ser baixada na hora.

### Core 1.1.9.0, Suite 4.9.13.0 e Reaplicar Permissões 1.5.0 (26/11/2026): botão "Reaplicar em todos (N)" nas listas

- Na lista de funcionários, à direita do filtro de status, botão **♻️ Reaplicar em todos (N)**: reaplica a regra marcada (✓) em todos os funcionários **ativos que aparecem na tela** (N = linhas com ♻️), um por vez, com pausa de 500 ms, **sem abrir abas**.
- Para cada um, usa as mesmas requisições do Feegow: lê a aba (`POST ajxContent.asp?P=Permissoes&T=Funcionarios&I=<id>&Pers=1&q=&Div=divPermissoes`), extrai o `permissionProfileCsrf` do formulário e a regra com ✓ (mesma `regraAtual()`), e envia o mesmo corpo do `permissoesAcao` (`AplicaRegra`, `UsId`, `permissionProfileCsrf`) para `ajxContent.asp?P=Permissoes&T=Funcionarios&I=<id>&Pers=1&Div=divPermissoes`. A resposta é conferida (a regra segue marcada). Sem ✓: pula ("sem regra marcada"). Erro: registra e segue.
- Confirmação da Suite antes de começar ("Reaplicar a regra marcada em N funcionários desta página?"), painel com barra de progresso e botão **Parar**, e no fim "Reaplicado: X · Sem regra: Y · Erros: Z" com a lista por nome e **Copiar relatório**. Nada de `alert` do navegador.
- (Corrigido na 1.7.0: em profissionais o botão também funciona.)
- Engrenagem: **Botão Reaplicar em todos nas listas** (ON) e **Confirmar antes de reaplicar em todos** (ON), ambas ligadas em todos os PCs por migração. Atributos do `<html>`: `data-hoc-cfg-btn-massa`, `data-hoc-cfg-confirma-massa`.
- O botão se refaz com a paginação/filtro/busca (sem duplicar) e o N acompanha as linhas atuais.
- Core 1.1.9.0 faz a Suite nova ser baixada na hora.

### Core 1.1.8.0, Suite 4.9.12.0 e Reaplicar Permissões 1.4.0 (26/11/2026): listas abrem em Ativo e ♻️ espera a aba carregar

- Nas listas `?P=Funcionarios&Pers=Follow` e `?P=Profissionais&Pers=Follow`, o filtro de status ("Filtrar por status de acesso", dentro do shadow root) abre sempre em **Ativo**. O módulo acha o `<select>`, define `value="active"` e dispara `input` + `change` (bubbles + composed), que é o que o componente escuta (conferido na página real: a lista refaz pela API e cai de 299 para 83 funcionários e de 167 para 50 profissionais). Vale uma vez por carregamento; se a pessoa trocar o filtro, é respeitado. Se o componente for recriado por navegação interna e a pessoa não tiver mexido, aplica de novo. Os botões 🔐/♻️ seguem funcionando com a lista filtrada.
- Engrenagem: **Listas de funcionários/profissionais abrem em Ativo** (ON, migração para ficar ON em todos os PCs). Atributo `data-hoc-cfg-lista-ativo`.
- **♻️ Reaplicar**: corrigido o "Este cadastro não tem regra marcada" que aparecia cedo demais. Agora espera o `#divPermissoes` carregar por completo (`#frmPermissoes` + tabela de regras com `editaRegra(...)`/Aplicar, e nada mudando por 700 ms; limite de 25 s) antes de procurar a regra com ✓. "Sem regra marcada" só aparece se a tabela carregou e não há ✓; se estourar o tempo: "A aba Permissões demorou para carregar; tente de novo" (nada é aplicado). O ♻️ existe só na lista de funcionários (profissional não tem regras predefinidas).
- Core 1.1.8.0 faz a Suite nova ser baixada na hora.

### Core 1.1.7.0 e Suite 4.9.11.0 (26/11/2026): botões de permissão ON em todos os PCs

- Os três botões de permissão (Reaplicar regra atual, 🔐 Permissões e ♻️ Reaplicar nas listas) voltam a ficar ON uma vez em todos os PCs, mesmo onde tinham sido desligados. Depois disso, a escolha feita na engrenagem passa a valer.
- O Core novo faz a Suite ser baixada na hora.

### Core 1.1.6.0, Suite 4.9.10.0 e Reaplicar Permissões 1.3.0 (26/11/2026): botões Permissões e Reaplicar nas listas

- **Abrir aba pelo link (&Aba=Permissoes)** passa a vir **DESLIGADA** por padrão. Migração: a Suite lia `aba_link` com padrão ON; agora o padrão é OFF. Quem nunca mexeu não tem valor guardado e fica OFF; quem ligou ou desligou à mão tem `true`/`false` guardado e é respeitado. No módulo avulso (sem Suite) a opção também vem desligada.
- Nas listas `?P=Funcionarios&Pers=Follow` e `?P=Profissionais&Pers=Follow`, ao lado do nome de cada cadastro **ativo** (qualquer estado de acesso menos Inativo e Desabilitado), botão **🔐 Permissões**: abre em nova aba o cadastro já na aba Permissões. O link usa `&Aba=Permissoes&hocAba=1`; o `hocAba=1` é honrado SEMPRE, mesmo com a opção global desligada.
- Só na lista de funcionários, botão **♻️ Reaplicar** (tom verde): abre a nova aba (`&hocAcao=reaplicar`), espera a aba Permissões carregar e clica no próprio **Aplicar** da regra com o ✓ verde (mesma função `regraAtual()` do botão Reaplicar regra atual). **Sem confirmação** por padrão. O `hocAcao` sai da URL (`history.replaceState`) assim que é lido, então recarregar não reaplica. Sem regra marcada: não aplica e avisa. Depois espera o `#divPermissoes` recarregar e mostra o toast com a contagem de permissões marcadas (antes → depois).
- Engrenagem: **Botão Permissões nas listas de funcionários e profissionais** (ON), **Botão Reaplicar nas listas** (ON) e **Pedir confirmação antes de reaplicar pela lista** (OFF).
- As listas são web components do Feegow com shadow DOM aberto; o módulo observa cada shadow root (paginação, filtro, busca) e confere o id de cada linha a cada varredura, sem duplicar botões.
- Core 1.1.6.0 e a Suite nova forçam o download imediato do módulo novo.

### Core 1.1.5.0, Suite 4.9.9.0 e Reaplicar Permissões 1.2.0 (26/11/2026): link direto para as abas do funcionário

- O Feegow passou a ignorar o `&Aba=...` do endereço. Agora o módulo lê `&Aba=Permissoes` (ou `#divPermissoes`) ao abrir `?P=Funcionarios` / `?P=Profissionais`, espera a aba aparecer (até 15 s) e clica nela **uma única vez** (o clique dispara o carregamento do próprio Feegow). Aceita `Permissoes`/`Permissao`/`divPermissoes`, `Acesso`/`divAcesso` e `Cadastro`/`divCadastroFuncionario`, sem diferenciar maiúsculas e acentos. Se a pessoa clicar em outra aba antes, o link perde a vez.
- Botão **🔗 Copiar link das permissões** ao lado do título da página: copia `https://app.feegow.com/main/?P=Funcionarios&Pers=1&I=<número>&Aba=Permissoes`.
- Novo item **Abrir aba pelo link (&Aba=Permissoes)** na engrenagem, ON por padrão. A Suite passa as opções ao módulo e agora baixa o módulo também em Profissionais.
- Core 1.1.5.0 só força o download imediato da Suite nova.

### Reaplicar Permissões 1.1.0 (26/11/2026): backup e restauração dos modelos de permissão

- Quatro botões novos à esquerda do **Reaplicar regra atual** (que não muda): **Backup das regras**, **Comparar com backup**, **Restaurar uma regra** e **Restaurar todas 🔒**. Mexem só nos MODELOS (regras predefinidas), nunca nas permissões do funcionário.
- **Backup** (só leitura): arquivo JSON datado no PC com todas as regras (marcadas e desmarcadas com rótulo, limites financeiros, "ocultar lançamento"); sai INCOMPLETO se não fechar N/N.
- **Comparar**: o que cada regra perdeu, ganhou e as permissões novas do Feegow.
- **Restaurar uma regra**: prévia, padrão "só repor o que falta", backup pré-restauração automático, releitura e conferência (vermelho se não bater).
- **Restaurar todas**: travado até haver backup completo e revisado e 10 restaurações individuais conferidas; pede `RESTAURAR TODAS` e para no 1º erro.
- Regras de desconto ficam fora (aviso nas janelas). Detalhes em [hoc-reaplicar-permissoes.md](hoc-reaplicar-permissoes.md).
- Chega pela Suite em até ~60 min (cache do módulo); não precisa atualizar o Core.

### Core 1.1.4.0 e Suite 4.9.8.0 (25/11/2026): sem pedido de notificações e sem popups de propaganda

- Novo item **Ocultar pedido de notificações do Feegow** (ON por padrão): o aviso "Gostaríamos de te notificar para ver nossas últimas atualizações" não aparece mais. A Suite clica em **Agora não** por você (o Feegow/Beamer grava a recusa) e remove o aviso; nunca clica em **Permitir**. Substitui o antigo "Pedir Notificações", com chave nova, então volta ligado para todos.
- Novo item **Ocultar propagandas e novidades do Feegow (popups)** (ON por padrão): popups como "Liberado: teste ... grátis" são fechados pelo **X** e removidos, sem clicar no botão da oferta.
- Os dois agem assim que o popup surge (CSS desde o carregamento + vigia leve dos elementos novos, sem polling).
- Core 1.1.4.0: só a versão muda, para o Tampermonkey atualizar e a Suite nova ser baixada na hora.

### Reaplicar Permissões 1.0.1 (25/11/2026): texto no botão

- O botão passa a mostrar **Reaplicar regra atual** ao lado do ícone (mesmas classes do histórico, numa linha só). A dica com o nome da regra continua. Desabilitado, o texto aparece esmaecido.
- Chega pela Suite em até ~60 min (cache do módulo); não precisa atualizar o Core.

### Core 1.1.3.0, Suite 4.9.7.0 e Reaplicar Permissões 1.0.0 (25/11/2026): novo módulo

- Novo **HOC Reaplicar Permissões**: no cadastro de funcionário (`?P=Funcionarios`, aba **Permissões**), botão 🔁 ao lado do histórico de permissões, no mesmo estilo dele. Reaplica a regra predefinida que a pessoa já tem (a linha com o check verde), depois de uma confirmação própria, clicando no próprio botão **Aplicar** da regra. Sem regra marcada, o botão fica desabilitado. Detalhes em [hoc-reaplicar-permissoes.md](hoc-reaplicar-permissoes.md).
- Carregado pela Suite (item **Reaplicar Permissões** na engrenagem, ON por padrão), só nessa tela.
- Core 1.1.3.0: só a versão muda, para o Tampermonkey atualizar e a Suite nova ser baixada na hora.

### Core 1.1.2.0, Suite 4.9.6.0 e Gastos para Excel 1.1.0 (24/11/2026): Gastos para Excel vem com o Core

- O **HOC Gastos para Excel** passa a ser carregado pela Suite (item **Gastos para Excel** na engrenagem, ON por padrão). Não precisa mais instalar avulso em cada PC.
- O avulso continua funcionando, mas, se o Core também estiver ativo, só um dos dois roda (marcador `data-hoc-gastos-excel-ativo` no `<html>`), sem botões duplicados. Recomendado: usar só o Core e desinstalar o avulso.
- Core 1.1.2.0: quando o Tampermonkey atualiza o Core, a Suite é baixada na hora, sem esperar o cache de 60 min.

### HOC Gastos para Excel 1.0.0 (24/11/2026): novo script

- Botão **📋 Copiar para Excel** em cada registro de gasto da linha do tempo do prontuário. Copia só os itens com quantidade (Item e Qtde; materiais e depois medicamentos), sem dados do paciente. Detalhes em [hoc-gastos-excel.md](hoc-gastos-excel.md).

### Suite 4.9.5.2 (23/11/2026): entrada com sessão ocupada volta a funcionar

- O Feegow trocou a tela de login por uma nova, em duas etapas (e-mail → Continuar → senha → Entrar), e o recurso de entrada com sessão ocupada tinha parado de funcionar. Agora ele funciona nas duas telas, a nova e a antiga.
- Tenta entrar de novo a cada 1,5 s, por cerca de 1 minuto. Se não conseguir, devolve a senha no campo para tentar na mão.
- **Senha errada é avisada na hora**: a Suite para e não fica tentando à toa.

### Propostas 1.4.11 (12/12/2026): nome de quem está fazendo a proposta

- O nome no final da folha agora é o do **usuário logado no Feegow**. Se a página aberta não trouxer o nome, o script o lê da página principal do Feegow. Sem ele, vale o "Criado por" da proposta.
- O final da folha **não usa mais o profissional**. Com o campo Profissional vazio, saía a médica padrão, mesmo em proposta de outro médico.
- O nome digitado na janela ou fixado nas Configurações do PC continua valendo.

### Propostas 1.4.10 (26/11/2026): desconto total dividido nos itens

- O "Desconto total (%)" do Feegow apaga os descontos de cada item e ignora o acréscimo, então a janela **não usa mais esse campo**: ele fica em 0 e o script calcula o **desconto de cada item em R$** para o **total do Feegow ficar exatamente igual ao total do documento**.
- **Divisão:** proporcional ao valor de cada item (todos recebem o mesmo percentual; itens maiores recebem mais reais). Em centavos: a sobra do arredondamento vai para o maior item, e o desconto de cada item é somado ao que ele já tinha. **Cortesia** (100% de desconto) e item sem valor ficam de fora, e nenhum item fica negativo. Se o desconto for maior que o valor dos itens, o script avisa e não aplica.
- **Conferência:** o script preenche os campos sem disparar um recálculo por campo (as respostas do Feegow chegam fora de ordem e deixavam linhas desatualizadas), dispara um recálculo único, confere o total com tolerância zero e **salva** (opção ligada por padrão). Se o total divergir, **não salva** e avisa em vermelho com os dois valores e o detalhe por item.
- Exemplo (proposta de teste, desconto de 10% sobre R$ 10.530,00 = R$ 1.053,00): itens de R$ 5.990,00, 900,00, 900,00, 900,00, 240,00 e 1.600,00 receberam R$ 599,00, 90,00, 90,00, 90,00, 24,00 e 160,00; total do Feegow R$ 9.477,00, igual ao do documento.

### Propostas 1.4.9 (26/11/2026): profissional com CRM e RQE

- No campo **Profissional** da folha sai o tratamento, o nome completo, o CRM e o RQE, por exemplo "DRA. NOME COMPLETO · CRM 123456/SP · RQE 654321". Os dados são lidos na hora do cadastro do profissional no próprio Feegow (mesma sessão, sem token) e **não ficam gravados no script**.
- "Dr." ou "Dra." vem do tratamento cadastrado (ou do sexo, se o tratamento estiver vazio). Se a proposta não tiver profissional, usa a Dra. Linda.
- **Desconto total:** o desconto informado no editor é aplicado no campo "Desconto total (%)" da proposta do Feegow aberta (em R$, vira % sobre o subtotal), com o recálculo do Feegow, e o script confere o total. **Depois de o Feegow recalcular, se o total do Feegow ficou igual ao do documento o script **salva a proposta** (mesmo salvar do botão SALVAR), confere a resposta e mostra um aviso verde "Desconto salvo na proposta do Feegow" (ou vermelho com o erro); se o total for diferente, **não salva** e avisa em vermelho com os dois valores. A opção "Salvar a proposta no Feegow ao aplicar o desconto" (engrenagem) vem ligada. Atenção: o Feegow aplica o desconto total item a item (sobre o valor unitário, sem o acréscimo), por isso em propostas com acréscimo ou descontos por item o total pode divergir e então nada é salvo. Ao abrir o editor, o desconto atual do Feegow já aparece no campo. (Quando itens também são editados, vale o salvamento automático dos itens, como na 1.3.7.)
- Se faltar CRM, RQE ou tratamento no cadastro, o script mostra só o que existe e a janela avisa o que falta abaixo do campo. O campo continua editável; o que for digitado à mão não é sobrescrito.

### Propostas 1.4.8 (26/11/2026): valor atual, busca e inserir na proposta

- **Ordem do Investimento (final):** valor da proposta > investimento do script (fixo ou "a partir de R$ X": os valores que o script já tem são mantidos) > **valor atual do Feegow** (lido na hora) > tabela embutida (reserva). Valor 0 = sem valor.
- **Valor atual:** quando o item vem sem valor e o script também não tem valor (ou o item não casa com nenhuma entrada), o script lê o campo "Valor" da página do procedimento no próprio Feegow (mesma sessão, sem token), guarda em cache na sessão e a prévia/impressão já saem com ele. Se a leitura falhar, usa a tabela embutida da 1.4.7.
- **Gerenciar descrições, "Buscar procedimento no Feegow":** busca enquanto digita (como o campo Procedimento do Feegow, até 20 resultados) e mostra se cada procedimento "tem descrição" (e qual) ou está "sem descrição", com **Criar descrição** (nome já preenchido) ou **Editar descrição**.
- **Inserir na proposta:** na tela da proposta de um paciente, a mesma busca tem **Inserir na proposta** (um) e seleção múltipla ("Inserir selecionados"), usando o mecanismo do próprio Feegow (`itens('S','I',id)`), um de cada vez. **Não salva**: clique em SALVAR no Feegow.

### Propostas 1.4.7 (26/11/2026): Investimento sem vazio

- O "Investimento" saía vazio quando o item da proposta estava sem valor (valor unitário 0) e a descrição do catálogo também não tinha valor; item sem descrição e sem valor saía como "R$ 0,00".
- Agora, **item sem valor na proposta usa o valor do procedimento no Feegow** (pelo ID do item ou pelo nome exato; a partir da 1.4.8 o investimento do próprio script vem antes). O valor negociado da própria proposta continua valendo primeiro. Valor 0 no Feegow = sem valor (nada de "R$ 0,00"), e item de cortesia (100% de desconto) não ganha o valor do catálogo.
- **46 entradas do catálogo** que estavam sem investimento receberam o valor da API; onde as variantes têm preços diferentes (sessões, frascos, complexidade) aparece "a partir de R$ X". Ficam sem valor 7 entradas, que não têm procedimento correspondente no Feegow ou têm valor 0.
- Os valores vêm de uma tabela no script gerada da API em 26/11/2026; se os preços do Feegow mudarem, a tabela precisa ser regenerada (o valor da proposta sempre tem prioridade).

### Propostas 1.4.6 (26/11/2026)

- Título corrigido para **"BACCIO LIP | REVITALIZAÇÃO LABIAL"** (dois C); também reconhece "BACCIO LÁBIOS".
- Depois dos renomes dos procedimentos de dermatologia no Feegow (padrão " | " e zero à esquerda), conferi um a um com a lista atual da API: todos os que tinham descrição continuam com a mesma descrição, sem ajustes.

### Propostas 1.4.5 (26/11/2026): falsos positivos

- A sigla **ECG** deixou de reconhecer eletrocoagulação (o Feegow já usa o nome por extenso). Eletrocardiograma, teste ergométrico e o pacote de consulta com ECG não recebem mais a descrição de eletrocoagulação.
- **Anestesista e 1º auxiliar**: linhas de equipe não recebem descrição de nenhum procedimento (valia só para alguns).
- Blefaroplastia não pega mais tumor/biópsia nem Plasma IQ; "LIP" não pega LIP oftalmo nem LIP Glow; ácido hialurônico não pega a infiltração de quadril; exérese de cisto não cai mais na de lesão de baixa complexidade.

### Propostas 1.4.4 (26/11/2026)

- A descrição "FIOS APTOS | ROSTO" passa a se chamar **"APTOS ROSTO"** (texto igual) e também reconhece nomes com "aptos rosto", como "LIFTING APTOS | FIO ROSTO". Os "fios lisos" não entram nela.

### Propostas 1.4.3 (26/11/2026)

- **7 descrições novas**: crioterapia, curetagem com ou sem eletrocauterização, curetagem de molusco (vence a genérica), correção de ectrópio ou entrópio, fios lisos (glabela e pálpebras inferiores) e Harmonyca. A hialuronidase já existia com o mesmo texto. Curetagem uterina/ginecológica e crioterapia conjuntival ficam de fora; Harmonyca não cai no preenchimento com ácido hialurônico genérico.

### Propostas 1.4.2 (26/11/2026)

- **Exérese de corpo e de rosto** (baixa, média e alta complexidade) passam a usar a mesma descrição, a de "EXÉRESE DE LESÃO | MÉDIA COMPLEXIDADE". Antes, baixa e média usavam textos diferentes e a alta ficava sem descrição. As outras exéreses (cisto, lipoma, calázio, cisto de Moll) não mudam.

### Propostas 1.4.1 (26/11/2026)

- O procedimento do Feegow **"ANATOMOPATOLÓGICO (2 FRASCO)"** usa a mesma descrição de "ANATOMOPATOLÓGICO | MAIS DE 02 FRASCOS" (2 frascos e mais de 2). "1 frasco" continua na própria descrição.

### Propostas 1.4.0 (26/11/2026): Gerenciar descrições

- Novo botão **Gerenciar descrições**, ao lado de "Imprimir HOC Derma" (e no menu do Tampermonkey). Lista todos os procedimentos (padrão e personalizados) com busca; permite **adicionar**, **editar**, **excluir** e **"Restaurar o padrão"** de cada item.
- As personalizações ficam gravadas **neste PC** e valem por cima da lista padrão do script, sem se perder nas atualizações.
- **Procedimentos do Feegow sem descrição**: lê a lista de procedimentos da própria página do Feegow (só leitura) e mostra os que nenhuma descrição reconhece, com **Criar descrição** já preenchendo o nome. Também aceita lista colada ou arquivo CSV/TXT.
- **Backup**: "Fazer backup" baixa um JSON datado; "Restaurar backup" valida o arquivo, mostra a prévia (novos, alterados e removidos) e aplica com "Juntar com o atual" ou "Substituir tudo", guardando antes o estado atual ("Desfazer a última restauração").
- **Enviar para a lista padrão**: gera o JSON e o trecho pronto no formato do catálogo para o coordenador incorporar ao script oficial. Não envia nada pela internet.

### Propostas 1.3.12 (26/11/2026)

- **16 descrições novas** na lista padrão: dacriocistorrinostomia, exérese de calázio, exérese de cisto de Moll, infiltração intralesional, ressecção de tumores palpebrais, peeling ácido retinóico com Jessner (1 sessão), anatomopatológico (1 frasco e mais de 2 frascos), bioimpedância, biópsia por punch (1, 2 e 3 pontos), blefaroplastia superior e inferior + ptose, blefaroplastia superior + ptose, cantopexia, cantoplastia tarsal strip, cauterização química e clipping ungueal.
- Título e texto da **correção de ptose** atualizados. Nas blefaroplastias com ptose, sai uma descrição só (a da combinação), em vez de duas.

### Propostas 1.3.11 (26/11/2026)

- O procedimento do Feegow **"LIFTING DE SUPERCÍLIO - BROW LIFT - CASTANHARES"** (e o "CASTANHARES (LIFT DE SUPERCÍLIO) - BILATERAL") usa a mesma descrição de "LIFTING DE SUPERCÍLIOS | TÉCNICA DE CASTANHARES". Palavras novas: "brow lift" e "castanhares supercílio".

### Propostas 1.3.10 (26/11/2026)

- **Procedimentos como no Feegow.** A folha mostrava o título do modelo de texto (por exemplo "TERÇO SUPERIOR" para o item "TERÇO SUPERIOR + INFERIOR FEMININO") e juntava itens repetidos num bloco só, na ordem do catálogo. Agora sai **um bloco por item da proposta, na ordem do Feegow**, com o **nome do item como está no Feegow**, a descrição do modelo (texto intacto) e o **Investimento daquele item** (quantidade, valor, desconto e acréscimo). Item sem descrição, com a tabela oculta, sai na mesma ordem com nome e valor, e não mais agrupado em "Outros itens".

### Propostas 1.3.9 (24/11/2026)

- No "Padrão Poppins" (o padrão inicial), os **títulos dos procedimentos** voltam à fonte de antes; o resto continua em Poppins. Quem já tinha mudado a fonte ou o tamanho do título mantém a escolha.

### Propostas 1.3.8 (24/11/2026)

- O aviso do topo da janela ficou curto, numa faixa fina própria, e a barra superior voltou à altura de antes.

### Propostas 1.3.7 (24/11/2026)

- **O que muda na janela vai para o Feegow**: quantidade, valor unitário, desconto e acréscimo de cada item da proposta são gravados na linha real e a proposta é salva (1,5 s depois da última tecla ou ao sair do campo). O total é conferido.
- **Fontes**: a janela e a folha passam a usar a **Poppins** (embutida no script, funciona sem internet). O botão "Aa Tamanho das fontes" permite escolher a fonte e o tamanho de cada parte da folha, com mudança na hora na prévia e na impressão e gravação neste PC. Os botões "Padrão Poppins" e "Padrão original" (fontes e tamanhos da 1.3.6) substituem tudo, depois de uma confirmação.

### Propostas 1.3.6 (24/11/2026)

- **"＋ Feegow" na linha nova da janela**: o procedimento entra na proposta real do Feegow, como no campo "Procedimento" (o ID é achado pelo nome; quando há dúvida, aparece uma lista para escolher), com quantidade e valores preenchidos, e em seguida a proposta é salva. Não usa "criar procedimento novo" nem "Seleção Rápida".
- **Desconto total** da janela (em % ou R$) passa para o "Desconto total" do Feegow, que é salvo em seguida. O script confere se o total bate e avisa quando não bate.

### Propostas 1.3.5 (24/11/2026)

- **Imprimir HOC Derma salva a proposta antes**: clica no SALVAR do Feegow e abre o editor na hora, sem esperar o salvamento. Sem o botão SALVAR na tela, abre o editor como antes.
- Os **8 procedimentos "a revisar"** (blefaroplastias, fotobiomodulação pós-blefaro, laser de CO2, lifting de supercílios, peeling superficial, ptose) viraram procedimentos normais, sem selo. Textos e valores iguais.

### Propostas 1.3.0 a 1.3.4 (21/11/2026)

| Versão | Mudança |
| :--- | :--- |
| 1.3.4 | Versão de produção: logs de depuração desligados por padrão, correção na API de console e guia completo em [hoc-derma-propostas.md](hoc-derma-propostas.md). |
| 1.3.3 | Prévia do editor sem barra de rolagem interna em qualquer zoom. |
| 1.3.2 | Item adicionado sem recarregar a página entra na impressão. |
| 1.3.1 | Com "Mostrar validade", some a frase de validade duplicada do Feegow. |
| 1.3.0 | Tabela de itens oculta por padrão, nome de quem gerou no fim da folha, tela de configurações. |

### Core 1.1.1.0 · Suite 4.9.5.1

- O Core só aceita resposta válida do GitHub (HTTP 200 e cabeçalho de userscript) e usa o cache vencido quando não há rede.

### Suite 4.9.5.0 · Propostas 1.0.x (20/11/2026)

- Novo módulo **Propostas HOC Derma** carregado em cascata, com item próprio na engrenagem.

### Timbrador 3.1.0

- Exportação de **PDF nativo com texto selecionável** (pdf-lib embutido).

### Timbrador 3.0.0 a 3.0.7 (11/2026)

- 3.0.0: janela dentro do próprio Feegow e ajuste vertical manual.
- 3.0.4: pdf.js embutido no próprio script (sem depender de download).
- 3.0.5: acesso pela pílula **PDF HOC Derma** na barra superior e esticamento separado de topo e base.
- 3.0.6: **AUTO** encaixa o conteúdo exatamente entre os timbres.
- 3.0.7: ajuste **por página**, com navegação entre páginas.
- Suite 4.9.4.8: atalho vermelho **PDF HOC Derma** à esquerda da engrenagem e carregamento automático do Timbrador.

### Outubro de 2026

- Primeira versão do **PDF HOC Derma (Timbrador)**.

### Julho de 2026

- Criação do **Core** (injetor com cache), armazenamento persistente das preferências no Tampermonkey e ancoragem dinâmica do menu de configurações na barra superior.
- Botão de acesso ao **prontuário dentro da Agenda**.

### Suite 4.9.1.x a 4.9.2.0 (fevereiro de 2026)

- 4.9.2.0: fim do recarregamento da página no login com sessão ocupada e nova tela de carregamento.
- Atualizações periódicas da relação de profissionais e especialidades.

### 2025

- Primeiras versões do script de verificação do DR. EXAMES na Lista de Espera.
- Remoção de elementos desnecessários da tela, lista inferior que só aparece quando a superior sai de vista, links e visualização aprimorados.
