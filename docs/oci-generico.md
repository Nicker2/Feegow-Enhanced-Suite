# 🧾 HOC Pedido OCI / APAC / AIH (genérico)

> Voltar para o [README](../README.md). Módulo `hoc-oci.user.js`, **1.0.0**, carregado pela Suite. Vem **DESLIGADO** na engrenagem. Todos os dados e prints desta página são **fictícios**.

## O que é

Dois botões, **PEDIDO APAC** e **PEDIDO AIH**, aparecem à esquerda do **SALVAR** no cadastro do paciente do Feegow (`?P=pacientes&I=<número>`). Eles leem os dados do paciente da tela, conferem tudo e geram o laudo em PDF no formulário oficial:

- **OCI** (pacote de exames, sugerido pela idade, com CID conferido contra a tabela do SUS);
- **procedimento avulso (não OCI)**, com 9 padrões, CIDs e limites do mês, justificativa do OCT em menor de 18 anos e a **anamnese** do prontuário nas Observações;
- **AIH** (laudo de internação, esqueleto).

Conferências: CPF e CNS com dígito verificador, CEP x município, raça/cor, nomes como o APAC grava, idade x OCI, médico ativo. Erros bloqueiam o PDF; avisos trazem botão **Aplicar**. Nada é gravado no Feegow.

**Esta versão é genérica:** não traz dados de nenhuma clínica, nenhum médico e nenhuma assinatura. Cada clínica preenche os seus no **assistente de configuração**, e tudo fica **só no navegador daquele computador**.

> [!WARNING]
> Se o seu computador já usa outro módulo de pedido de OCI, não ligue os dois: aparecem dois botões iguais. O módulo desligado por padrão existe justamente para isso.

## Ligar o módulo

1. Engrenagem da Suite (barra superior do Feegow) → **Pedido OCI / APAC / AIH: OFF** → clique para virar **ON** (a página recarrega).
2. Abra o cadastro de um paciente. Os botões **PEDIDO APAC** e **PEDIDO AIH** aparecem ao lado de **SALVAR**.
3. Na primeira vez, o botão abre o **assistente de configuração** em vez do pedido, porque ainda faltam os dados da clínica.

O assistente também fica no menu do Tampermonkey (**Assistente de configuração do OCI**) e em **Configurações do pedido de OCI → Abrir o assistente**.

## Configurar do zero, passo a passo

### 1. Dados da clínica

![Assistente, aba Dados da clínica, vazia](img/oci-generico/1_assistente_clinica_vazio.png)

Obrigatórios: **nome do estabelecimento** e **CNES** (7 dígitos). Opcionais: CNPJ (conferido pelo dígito verificador), diretor(a) técnico(a), endereço, município padrão, IBGE e UF. O formulário oficial de APAC não tem campos para CNPJ, endereço e diretor: eles ficam guardados (e no backup) para uso futuro. O município padrão só entra quando o paciente não tem município no cadastro. A opção **Bloquear CEP geral da cidade** barra CEP genérico que não existe na base do DATASUS.

![Dados da clínica preenchidos com valores fictícios](img/oci-generico/2_assistente_clinica_preenchido.png)

Clique em **Salvar dados da clínica**.

### 2. Médicos

![Aba Médicos](img/oci-generico/3_assistente_medicos.png)

- **+ Adicionar médico**: nome como sai no laudo, nome completo, CRM e UF, **CNS** (15 dígitos) e/ou **CPF** (11 dígitos), RQE (opcional) e sexo.
- O CNS e o CPF são conferidos pelo dígito verificador: o campo fica vermelho se estiver errado e o botão **Salvar médicos** não grava enquanto houver erro. Cada médico precisa de CNS **ou** CPF.
- **Trazer profissionais ativos do Feegow**: lê a lista da tela Profissionais (somente leitura, na sessão já logada) e adiciona só quem ainda não está na lista. Complete CRM e CNS/CPF de cada um e remova quem não é médico (setores, enfermagem...). A coluna **Feegow** mostra quem está ativo e, nos pedidos, a lista mostra só os médicos ativos (Configurações do pedido: "Mostrar só médicos ativos no Feegow").
- A coluna **Assin.** mostra quem já tem assinatura (próximo passo).

### 3. Assinaturas dos médicos

![Aba Assinaturas: foto processada](img/oci-generico/4_assistente_assinatura.png)

1. Assine com caneta **preta ou azul** num **papel branco liso**, sem linhas de caderno nem sombra. Faça só a assinatura: o nome e o CRM do médico saem impressos sozinhos embaixo dela, a partir do cadastro do médico. Se a sua foto já tem o carimbo, marque a opção **"A imagem já mostra o carimbo..."** para não imprimir a linha duas vezes.
2. Fotografe ou escaneie (veja as dicas abaixo).
3. Recorte a foto deixando só a assinatura, com uma pequena margem branca. Salve como **PNG ou JPG**.
4. Escolha o médico (ele precisa estar salvo na aba 2) e envie o arquivo. O navegador deixa o fundo **transparente**, apara as bordas e ajusta o tamanho (até 500 px de largura) sozinho; nada é enviado a nenhum servidor.
5. Veja o resultado (o xadrez é a parte transparente). Se ficou fraca ou com sujeira, mexa na **Sensibilidade** (mais alta pega traços mais claros; mais baixa ignora sombras) ou use **Girar 90°**.
6. **Ver no laudo** mostra um pedido fictício com a sua assinatura no quadro 45. Quando estiver bom, **Salvar assinatura**.

![Quadro 45 do laudo com a assinatura](img/oci-generico/7_quadro45_no_laudo.png)

#### Como tirar uma boa foto

- Luz do dia, perto de uma janela, **sem flash** e sem a sombra da mão ou do celular.
- Celular **paralelo** à folha (de cima), a assinatura ocupando boa parte da imagem.
- Papel **branco liso**; nada de linhas, quadriculado ou carimbo molhado manchando.
- Caneta de ponta fina, tinta **escura e bem marcada** (assinaturas a lápis ou muito claras somem).
- Se tiver scanner, use 300 dpi em cores. É melhor que a foto.
- Um arquivo por médico. Refaça quantas vezes quiser: salvar de novo substitui a anterior.

### 4. Backup (levar para outro PC)

![Aba Backup](img/oci-generico/5_assistente_backup.png)

**Exportar backup (.json)** grava as configurações, os médicos e as assinaturas. Em outro PC, ligue o módulo, abra o assistente, aba **Backup**, **Importar backup**. Importar **substitui** o que havia no PC. O arquivo tem CPF, CNS e assinaturas: guarde em local seguro, não envie por e-mail comum nem suba em repositório, e apague das pastas de download depois de usar.

## Gerar o pedido

![Janela do pedido com a prévia do PDF](img/oci-generico/6_pedido_modal.png)

1. No cadastro do paciente, **PEDIDO APAC** (ou **PEDIDO AIH**).
2. Confira os dados lidos da tela (a origem de cada campo aparece embaixo), o tipo de pedido (OCI ou procedimento avulso), o padrão de exames, o CID e o médico solicitante.
3. Marque **Conferi** quando o aviso de idade pedir, resolva os erros em vermelho e clique em **Imprimir** ou **Baixar PDF**.

No procedimento avulso há o botão para trazer o **final da anamnese** do prontuário para o campo Observações (com prévia editável e corte automático para caber no campo).

## Privacidade e LGPD

- Tudo (clínica, médicos com CPF/CNS, assinaturas) fica no armazenamento do Tampermonkey **daquele navegador** (`GM_setValue`). Nada vai para o GitHub, para o Feegow ou para a internet.
- Fica na internet só o que você mesmo ligar: a consulta de CEP no ViaCEP (desligada por padrão; envia apenas o CEP) e a API do Feegow para completar dados (desligada por padrão).
- O módulo só **lê** a tela do paciente, a lista de Profissionais e a anamnese; nunca grava no Feegow.
- Recomendações: use PC e conta do navegador **individuais**; bloqueie a sessão ao sair; faça backup só quando necessário e apague o arquivo depois; remova o módulo (ou limpe os dados do Tampermonkey) de PCs que saírem de uso; assinatura e CPF/CNS de médicos são dados pessoais: guarde só o necessário e com a autorização do titular.

## Limites desta versão

- O módulo **não traz tabela de municípios**: o **IBGE** do paciente vem do cadastro, do ViaCEP (opcional, nas Configurações do pedido) ou é digitado no pedido (o pedido avisa quando está vazio). Por isso o CEP só é conferido contra a cidade quando o ViaCEP está ligado.
- Os padrões de exames de cada OCI e os 9 procedimentos avulsos seguem a folha de uma clínica de oftalmologia e as tabelas do SUS (BDSIA 202610). Os avulsos podem ser editados nas Configurações do pedido.
- **AIH** é um esqueleto: o profissional dos campos 31 a 33 é configurado em Configurações do pedido e não leva assinatura.
- Os seletores do cadastro do paciente são os do Feegow atual; se a tela mudar, ajuste em Configurações → Avançado.

## Problemas comuns

| Sintoma | Causa provável | O que fazer |
| :--- | :--- | :--- |
| Os botões não aparecem | Módulo OFF, paciente novo (`I=N`) ou fora do cadastro do paciente | Ligue o item na engrenagem; abra um paciente já salvo |
| O botão abre o assistente | Falta nome/CNES da clínica ou nenhum médico | Preencha as abas 1 e 2 |
| "Salvar médicos" não grava | CNS/CPF inválido ou médico sem documento | Corrija o campo vermelho |
| "Não achei traços de tinta" | Foto escura, borrada ou assinatura muito clara | Aumente a **Sensibilidade**, refaça a foto com mais luz |
| Sobram manchas ou o papel aparece | Sombra ou papel com textura | Baixe a **Sensibilidade**, refaça a foto em papel liso |
| Nome e CRM aparecem duas vezes no quadro 45 | A foto já tem o carimbo | Marque "A imagem já mostra o carimbo..." e salve de novo |
| Lista de ativos vazia | Usuário sem permissão em Profissionais ou sessão expirada | Entre com usuário que veja Profissionais e clique de novo |
| IBGE vazio | Município fora da tabela | Digite o IBGE no pedido ou ligue o ViaCEP |
| Os dados sumiram | Limpou os dados do navegador/Tampermonkey | Importe o backup |
| Dois botões iguais | Outro módulo de pedido de OCI ligado | Deixe só um |
