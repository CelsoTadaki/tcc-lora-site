# Site do TCC

Site do Projeto de Formatura 2026 (Engenharia de Computação, PCS, Escola Politécnica da USP):

**Implementação de Segurança Integrada em Redes LoRaWAN: Detecção de Anomalias com ARIMA e Criptografia Leve Ascon**

Felipe Luis Korbes, Celso Tadaki Sinoka e João Victor Baréa e Silva. Orientador: Prof. Dr. Victor Takashi Hayashi.

Endereço: https://celsotadaki.github.io/tcc-lora-site/

## Arquivos

| Caminho | Conteúdo |
|---|---|
| `index.html` | textos, tabelas e diagrama do projeto |
| `css/estilo.css` | visual, versões para tablet e celular e animações |
| `js/site.js` | menu, animações, gráficos e demonstrações |
| `js/ascon128a.js` | Ascon-128a v1.2 para a demonstração (não usar para proteger dados reais) |
| `js/detector.js` | cálculo do detector ARIMA(0,1,1) por canal |
| `js/dados-detector.js` | série de teste e parâmetros do detector |
| `assets/` | figuras e foto |
| `dados/` | série de teste em CSV, com a descrição e a licença |

O site usa só HTML, CSS e JavaScript, sem etapa de compilação. O arquivo `.nojekyll` faz o GitHub Pages publicar os arquivos como estão. Não o apague.

## Ver no computador

Abra `index.html` no navegador ou, nesta pasta, rode:

```powershell
python -m http.server 8123
```

Depois, acesse http://localhost:8123.

## Atualizar

Cada envio para a branch `main` atualiza o site, em geral em poucos minutos. Antes de enviar, confira se os números são iguais aos da [monografia](https://github.com/jvbarea/monografia-tcc), do banner ou do press release.

## Dados e fontes

- A série em `dados/` e em `js/dados-detector.js` deriva do [Tour Perret LoRaWAN Frames Dataset](https://doi.org/10.18709/perscido.2023.06.ds395), da CampusIoT (Université Grenoble Alpes), e segue a [licença ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Veja `dados/LEIA-ME.md`.
- O código e os dados da infraestrutura, incluindo a foto do osciloscópio, estão em [tcc-lora-infra](https://github.com/jvbarea/tcc-lora-infra).
- As demais figuras vêm da monografia.
