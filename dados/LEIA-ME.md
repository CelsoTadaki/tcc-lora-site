# Série de teste usada na demonstração

`serie_teste_tour_perret.csv` deriva do *The Tour Perret LoRaWAN Frames Dataset* (CampusIoT, Université Grenoble Alpes, https://doi.org/10.18709/perscido.2023.06.ds395), publicado sob a **Open Database License (ODbL) 1.0** (https://opendatacommons.org/licenses/odbl/1-0/). Este recorte segue a mesma licença.

São os 8.781 quadros do conjunto de teste (08/05/2022 a 08/06/2022) do nó `441a1ed9`, no gateway `17459c66`.

| Coluna | Significado |
|---|---|
| `i` | ordem do quadro no teste |
| `canal` | 0 a 7, de 867,1 a 868,5 MHz |
| `rssi_dbm` | RSSI. Quando `observado` é 0, repete o último valor do canal |
| `observado` | 1 se o gateway recebeu o quadro, 0 se não recebeu |
