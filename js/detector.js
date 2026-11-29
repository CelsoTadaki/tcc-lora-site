// Detector de desvios do RSSI: ARIMA(0,1,1) por canal, a mesma conta de detector_arima.h.
//   alarme   se |rssi - previsto| > limiar do canal
//   previsto = previsto + alfa * (rssi - previsto)
(function (raiz) {
  "use strict";

  function preparar(serie) {
    const n = serie.canal.length;
    const canal = new Uint8Array(n), rssi = new Int16Array(n), obs = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      canal[i] = serie.canal.charCodeAt(i) - 48;
      rssi[i] = serie.rssi.charCodeAt(i) - 65 - 115;
      obs[i] = serie.obs.charCodeAt(i) - 48;
    }
    return { n, canal, rssi, obs };
  }

  // desvio: { inicio, quadros, db } ou null. Só muda quadros que o gateway recebeu, como na avaliação.
  function rodar(s, p, desvio) {
    const prev = p.prev0.slice(), ultimo = new Array(8).fill(null);
    const r = { valor: new Float64Array(s.n), previsto: new Float64Array(s.n), alarme: new Uint8Array(s.n), noDesvio: new Uint8Array(s.n) };
    for (let i = 0; i < s.n; i++) {
      const c = s.canal[i];
      let x = s.rssi[i];
      if (s.obs[i]) {
        if (desvio && i >= desvio.inicio && i < desvio.inicio + desvio.quadros) { x += desvio.db; r.noDesvio[i] = 1; }
      } else if (ultimo[c] !== null) {
        x = ultimo[c]; // quadro não recebido: repete o último valor do canal
      }
      ultimo[c] = x;
      const erro = x - prev[c];
      r.valor[i] = x;
      r.previsto[i] = prev[c];
      r.alarme[i] = s.obs[i] && Math.abs(erro) > p.limiar[c] ? 1 : 0;
      prev[c] += p.alfa[c] * erro;
    }
    return r;
  }

  raiz.Detector = { preparar, rodar };
})(typeof window !== "undefined" ? window : globalThis);
