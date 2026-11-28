# HOC Copiar Registro Cirúrgico (userscript do Feegow)

[Voltar ao README](../README.md)

**Versão atual: 1.1.0** · arquivo [`hoc-copiar-registro-cirurgico.user.js`](../hoc-copiar-registro-cirurgico.user.js)

## Instalação

**Recomendado: só o [Core](https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/core.user.js).** Desde o Core 1.2.6.0 / Suite 4.9.20.0 o módulo vem junto, ligado por padrão (item **Copiar Registro Cirúrgico** na engrenagem).

> Se você instalar também o [avulso](https://raw.githubusercontent.com/Nicker2/Feegow-Enhanced-Suite/main/hoc-copiar-registro-cirurgico.user.js), não há botões duplicados: quem rodar primeiro marca a página (`data-hoc-copiar-registro-cirurgico-ativo`) e o outro sai. O avulso serve só para quem não usa o Core.

## O que faz

No formulário **REGISTROS CIRÚRGICOS DE ENFERMAGEM** (aba **Anamnese e Evoluções** do prontuário), aparece o botão **Copiar de outro paciente** ao lado esquerdo de **Logs**, no cabeçalho e no rodapé.

1. Clique no botão e informe o **ID do paciente** que tem os dados (o número depois de `I=` na URL do prontuário). O último ID usado fica sugerido.
2. O módulo lê a **linha do tempo** desse paciente (somente leitura) e escolhe o **registro mais recente que esteja ativo** e seja do **mesmo modelo** de formulário.
3. Uma confirmação mostra o **nome** e a **data** do registro de origem e quais textos serão trocados.
4. Ao confirmar, o formulário aberto é preenchido e o Feegow salva pelo autosave de sempre.

### O que é copiado

| Parte | Comportamento |
| :--- | :--- |
| Tabela: PROCEDIMENTO, CID, DIAGNÓSTICO, ANESTESIA, LIO, MICRO, CIRURGIÃO, ANESTESIOLOGISTA, MÉDICO AUXILIAR, TÉCNICOS, ENFERMEIRO RT e os CRM/COREN | Copiados. As linhas são casadas pelo rótulo (não pela posição). |
| NOME, PRONTUÁRIO, DATA DE NASCIMENTO, DATA e CONVÊNIO | **Ficam como estão** (os do paciente atual). |
| SINAIS VITAIS, EVOLUÇÃO ENFERMAGEM INTRAOPERATÓRIO, EVOLUÇÃO MÉDICA | Copiados pelo título do campo. Se o registro de origem não tem o bloco, o campo atual não é apagado. |
| Assinatura (campo sem título no fim do formulário) | Copiada do bloco sem título da origem. **Revise antes de salvar:** ela traz o circulante e o médico do outro registro. |

- Registros **inativados** (chave desligada na timeline) e de **outro modelo** de formulário são ignorados.
- O HTML copiado dos textos é limpo (`script`, `iframe`, atributos `on*` e `javascript:` saem).
- Só conta como copiado o que realmente mudou; copiar duas vezes o mesmo registro avisa que não houve alteração.

## O que não faz

- Não grava nada no paciente de origem.
- Não salva o formulário sozinho além do autosave normal do Feegow.
- Não escolhe o paciente: o ID é sempre informado por você.

## Detalhes técnicos

- Lê `timelineloadmore.asp` (`Tipo=|AE|`, `PacienteID=<ID>`), a mesma chamada que o próprio prontuário usa, e segue a paginação (`LoadMore`) por até 8 páginas.
- Os textos vão para o editor de cada campo (`CKEDITOR.instances[...].setData`) e para o textarea escondido que o Feegow envia ao salvar.
- Funções da página (`alt`, `CKEDITOR`, `PNotify`) são chamadas por `unsafeWindow`, com reserva por `<script>` na página quando a sandbox do Tampermonkey não enxerga esses globais.
