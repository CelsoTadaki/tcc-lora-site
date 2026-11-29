(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const num = (v, casas) => v.toFixed(casas).replace(".", ",").replace("-", "−");
  const grupo = (i) => (i < 2 ? "cab" : i < 6 ? "cont" : i < 10 ? "dado" : "tag");
  const NOMES = { cab: "cabeçalho", cont: "contador", dado: "dados cifrados", tag: "tag" };

  /* Menu: destaca a seção visível */
  const links = new Map($$("nav a:not(.marca)").map((a) => [a.getAttribute("href").slice(1), a]));
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.removeAttribute("aria-current"));
      const a = links.get(e.target.id);
      if (a) a.setAttribute("aria-current", "true");
    }), { rootMargin: "-30% 0px -65% 0px" });
    $$("main section").forEach((s) => obs.observe(s));
  }

  /* Progresso da leitura */
  const progresso = $("#progresso");
  function medirProgresso() {
    const total = document.documentElement.scrollHeight - innerHeight;
    progresso.style.transform = `scaleX(${total > 0 ? Math.min(1, scrollY / total) : 0})`;
  }
  document.addEventListener("scroll", medirProgresso, { passive: true });
  medirProgresso();

  /* Cada bloco aparece uma vez, ao entrar na tela */
  if (document.documentElement.classList.contains("anima")) {
    const aparecer = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      aparecer.unobserve(e.target);
      e.target.classList.add("visivel");
      const mov = $("animateMotion", e.target);
      if (mov && mov.beginElement) setTimeout(() => mov.beginElement(), 2600); // depois que as caixas surgem
    }), { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
    $$(".revela").forEach((el) => aparecer.observe(el));
  }

  /* Referências: abre a lista antes de ir para um item */
  function abrirReferencia() {
    if (/^#r\d+$/.test(location.hash) && $(location.hash)) {
      $("#referencias").open = true;
      $(location.hash).scrollIntoView();
    }
  }
  window.addEventListener("hashchange", abrirReferencia);
  abrirReferencia();

  /* Dica dos gráficos */
  const dica = $("#dica");
  document.addEventListener("pointermove", (ev) => {
    const alvo = ev.target.closest && ev.target.closest("[data-dica]");
    if (!alvo) { dica.hidden = true; return; }
    dica.textContent = alvo.getAttribute("data-dica");
    dica.hidden = false;
    const r = dica.getBoundingClientRect();
    dica.style.left = Math.max(8, Math.min(ev.clientX + 14, innerWidth - r.width - 8)) + "px";
    dica.style.top = (ev.clientY - r.height - 12 < 8 ? ev.clientY + 18 : ev.clientY - r.height - 12) + "px";
  });
  document.addEventListener("scroll", () => { dica.hidden = true; }, { passive: true });

  /* Os 26 bytes do desenho inicial */
  const CORES = { cab: "#8ca6b0", cont: "#ffb238", dado: "#39b2d4", tag: "#8fe3ef" };
  let x = 136, celulas = "";
  for (let i = 0; i < 26; i++) {
    if (i === 2 || i === 6 || i === 10) x += 10;
    celulas += `<rect x="${x}" y="50" width="22" height="32" rx="3" fill="${CORES[grupo(i)]}" style="--i:${25 - i}"/>`;
    x += 25;
  }
  $("#celulas-topo").innerHTML = celulas;

  /* 1. Situações e verificações */
  const PASSA = ["passa", "Aceita"], FORA = ["fora", "Não chega a esta etapa"];
  const ALERTA = ["alerta", "Pode dar alarme"];
  const SITUACOES = [
    { nome: "Quadro adulterado", texto: "Alguém altera o quadro no caminho.", r: [["rejeita", "Rejeita"], FORA, FORA],
      prova: "Testado: foram 4.907 alterações em cada placa, e todas foram rejeitadas." },
    { nome: "Quadro repetido", texto: "Alguém grava um quadro que já chegou ao gateway e o envia de novo.", r: [PASSA, ["rejeita", "Rejeita"], FORA],
      prova: "Os testes do quadro na placa incluem repetição. Conferimos no código que o contador é salvo, para continuar valendo após o gateway reiniciar." },
    { nome: "Chave copiada", texto: "Alguém copia a chave e usa outro aparelho, com um contador que ainda não foi usado.", r: [PASSA, PASSA, ALERTA],
      prova: "O alarme só é possível se o RSSI mudar o suficiente. Não testamos um clone real." },
    { nome: "Retransmissão de outro lugar", texto: "Alguém bloqueia o quadro original e o retransmite de outro lugar.", r: [PASSA, PASSA, ALERTA],
      prova: "O conteúdo não muda, mas o RSSI pode mudar. Não fizemos esse ataque na bancada." },
    { nome: "Sensor mexido", texto: "Alguém muda o sensor de lugar ou mexe na antena.", r: [PASSA, PASSA, ALERTA],
      prova: "A mudança pode aparecer no sinal. O detector ainda não foi testado com um evento físico." },
    { nome: "Impostor com potência ajustada", texto: "Alguém usa a chave copiada e ajusta a potência para imitar o RSSI esperado.", r: [PASSA, PASSA, ["passa", "Pode não perceber"]],
      prova: "As três verificações podem falhar. Um próximo passo é comparar o sinal em mais de um gateway." },
  ];
  const VERIFICACOES = ["1. Tag", "2. Contador", "3. Sinal"];
  const opcoes = $("#demo-ataques .opcoes"), portoes = $("#demo-ataques .portoes");
  function mostrarSituacao(k) {
    const s = SITUACOES[k];
    $$("button", opcoes).forEach((b, i) => b.setAttribute("aria-pressed", String(i === k)));
    portoes.innerHTML = `<p>${s.texto}</p><ol>` + s.r.map((v, i) =>
      `<li class="${v[0]}"><b>${VERIFICACOES[i]}</b><strong>${v[1]}</strong></li>`).join("") + `</ol><p>${s.prova}</p>`;
  }
  SITUACOES.forEach((s, k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = s.nome;
    b.addEventListener("click", () => mostrarSituacao(k));
    opcoes.append(b);
  });
  mostrarSituacao(0);

  /* 2. Quadro de 26 bytes com o Ascon-128a */
  const CHAVE = Uint8Array.from([0x4c, 0x6f, 0x52, 0x61, 0x20, 0x64, 0x65, 0x6d, 0x6f, 0x20, 0x6b, 0x65, 0x79, 0x20, 0x30, 0x31]);
  const PREFIXO = Uint8Array.from([0x70, 0x72, 0x65, 0x66, 0x69, 0x78, 0x6f, 0x2d, 0x64, 0x65, 0x6d, 0x6f]);
  const CABECALHO = [3, 1]; // versão e identificador do nó
  let contador = 1189, ultimoAceito = 1188, original = [], quadro = [];
  const areaBytes = $("#demo-quadro .bytes"), veredito = $("#demo-quadro .veredito");
  const deU32 = (v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
  const paraU32 = (b) => ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0;
  const nonce = (c4) => Uint8Array.from([...PREFIXO, ...c4]);

  function novoQuadro() {
    const t = 2350 + (contador % 7) * 10, lux = 500 + (contador % 5) * 8; // valores de exemplo
    const dados = Uint8Array.from([t & 255, t >> 8, lux & 255, lux >> 8]);
    const c4 = deU32(contador);
    original = [...CABECALHO, ...c4, ...Ascon128a.cifrar(CHAVE, nonce(c4), Uint8Array.from(CABECALHO), dados)];
    quadro = original.slice();
  }
  function desenharByte(b, i) {
    const h = quadro[i].toString(16).padStart(2, "0").toUpperCase(), mudou = quadro[i] !== original[i];
    b.textContent = h;
    b.setAttribute("aria-pressed", String(mudou));
    b.setAttribute("aria-label", `Byte ${i + 1}, ${NOMES[grupo(i)]}, valor ${h}${mudou ? ", alterado" : ""}`);
  }
  function desenharBytes() { $$("button", areaBytes).forEach(desenharByte); }
  function dizer(classe, titulo, texto) {
    veredito.className = "veredito " + classe;
    veredito.innerHTML = (titulo ? `<b>${titulo}</b>` : "") + texto;
  }
  for (let i = 0; i < 26; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "b-" + grupo(i);
    b.setAttribute("data-dica", `Byte ${i + 1}: ${NOMES[grupo(i)]}`);
    b.addEventListener("click", () => {
      quadro[i] = quadro[i] === original[i] ? original[i] ^ 1 : original[i];
      desenharByte(b, i);
      const n = quadro.filter((v, j) => v !== original[j]).length;
      dizer("", "", n ? `${n} ${n === 1 ? "byte alterado" : "bytes alterados"}. Envie o quadro para ver o resultado.` : "O quadro está sem alterações.");
    });
    areaBytes.append(b);
  }
  const ACOES_QUADRO = {
    enviar() {
      const c4 = quadro.slice(2, 6), c = paraU32(c4);
      const dados = Ascon128a.decifrar(CHAVE, nonce(c4), Uint8Array.from(quadro.slice(0, 2)), Uint8Array.from(quadro.slice(6)));
      if (!dados) return dizer("rejeitado", "Rejeitado: a tag não confere", "O quadro foi alterado. O gateway não libera os dados nem muda o contador salvo.");
      if (c <= ultimoAceito) return dizer("rejeitado", "Rejeitado: quadro repetido", `A tag confere, mas o contador ${c} não é maior que o último aceito (${ultimoAceito}).`);
      ultimoAceito = c;
      const t = ((dados[0] | (dados[1] << 8)) << 16) >> 16, lux = dados[2] | (dados[3] << 8);
      dizer("aceito", "Aceito", `A tag confere e o contador ${c} é novo. Dados de exemplo: ${num(t / 100, 1)} °C e ${lux} lux. Agora, tente enviar o mesmo quadro outra vez.`);
    },
    restaurar() { quadro = original.slice(); desenharBytes(); dizer("", "", "As alterações foram desfeitas."); },
    novo() { contador++; novoQuadro(); desenharBytes(); dizer("", "", `Novo quadro criado, com o contador ${contador}.`); },
  };
  $$("#demo-quadro [data-acao]").forEach((b) => b.addEventListener("click", () => ACOES_QUADRO[b.dataset.acao]()));
  novoQuadro();
  desenharBytes();

  /* 3. Detector com os dados reais de teste */
  const serie = Detector.preparar(window.SERIE_TESTE), par = window.PARAMETROS;
  // Porcentagem de desvios detectados, da tabela da monografia
  const TAXAS = {
    12: { 1: { 1: 24, 2: 72, 3: 94, 5: 100, 8: 100, 10: 100 }, "-1": { 1: 28, 2: 72, 3: 99, 5: 100, 8: 100, 10: 100 } },
    1: { 1: { 1: 2, 2: 13, 3: 42, 5: 91, 8: 100, 10: 100 }, "-1": { 1: 3, 2: 17, 3: 44, 5: 92, 8: 100, 10: 100 } },
  };
  const demo = $("#demo-detector"), area = $(".grafico", demo), placar = $(".placar", demo), tabela = $(".tabela-trecho", demo);
  const campo = (c) => Number($(`[data-c="${c}"]`, demo).value);
  let inicioDesvio = 864, desvio = null, largura = 0;

  function desenharDetector() {
    const r = Detector.rodar(serie, par, desvio);
    largura = Math.max(300, Math.round(area.clientWidth));
    const estreito = largura < 600, n = estreito ? 36 : 60, antes = estreito ? 10 : 20;
    const i0 = Math.max(0, Math.min(inicioDesvio - antes, serie.n - n));
    const W = largura, H = estreito ? 300 : 340, E = 48, D = 8, T = 14, B = 42;
    let lo = Infinity, hi = -Infinity;
    for (let i = i0; i < i0 + n; i++) {
      const lim = par.limiar[serie.canal[i]];
      lo = Math.min(lo, r.previsto[i] - lim, serie.obs[i] ? r.valor[i] : Infinity);
      hi = Math.max(hi, r.previsto[i] + lim, serie.obs[i] ? r.valor[i] : -Infinity);
    }
    lo = Math.floor((lo - 1) / 5) * 5; hi = Math.ceil((hi + 1) / 5) * 5;
    const passo = (W - E - D) / n;
    const X = (i) => E + (i - i0 + 0.5) * passo, Y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - B);
    let s = "";
    if (desvio) s += `<rect x="${X(desvio.inicio) - passo / 2}" y="${T}" width="${passo * desvio.quadros}" height="${H - T - B}" fill="#fff0d1" stroke="#dfb565"/>`;
    for (let v = lo; v <= hi; v += 5) {
      s += `<line x1="${E}" x2="${W - D}" y1="${Y(v)}" y2="${Y(v)}" stroke="#dde7eb"/><text x="${E - 8}" y="${Y(v) + 5}" text-anchor="end">${num(v, 0)}</text>`;
    }
    let linhas = "", marcas = "", alarmes = 0, recebidos = 0, fora = 0;
    const larg = Math.min(8, passo * 0.62), raio = Math.min(4.5, Math.max(3.4, passo * 0.42));
    for (let i = i0; i < i0 + n; i++) {
      const c = serie.canal[i], lim = par.limiar[c], p = r.previsto[i], v = r.valor[i];
      const mhz = num(par.khz[c] / 1000, 1);
      const dicaTxt = serie.obs[i]
        ? `Quadro ${i + 1}, ${mhz} MHz. RSSI: ${num(v, 0)} dBm. Previsto: ${num(p, 1)} dBm. Limite: ${num(lim, 1)} dB.${r.alarme[i] ? " Alarme." : ""}`
        : `Quadro ${i + 1}, ${mhz} MHz. O gateway não recebeu este quadro.`;
      s += `<rect x="${X(i) - larg / 2}" y="${Y(p + lim)}" width="${larg}" height="${Y(p - lim) - Y(p + lim)}" rx="2" fill="#bfdfe9"/>`;
      if (serie.obs[i]) {
        marcas += r.alarme[i]
          ? `<path d="M${X(i)} ${Y(v) - 8}l7.5 13h-15z" fill="#b3261e" stroke="#fff" stroke-width="1.5"/>`
          : `<circle cx="${X(i)}" cy="${Y(v)}" r="${raio}" fill="#0081a8" stroke="#fff" stroke-width="1.5"/>`;
      }
      marcas += `<rect x="${X(i) - passo / 2}" y="${T}" width="${passo}" height="${H - T - B}" fill="transparent" data-dica="${dicaTxt}"/>`;
      if (r.noDesvio[i]) { recebidos++; alarmes += r.alarme[i]; } else fora += r.alarme[i];
      linhas += `<tr><td class="n">${i + 1}</td><td class="n">${mhz}</td><td class="n">${serie.obs[i] ? num(v, 0) : "não recebido"}</td><td class="n">${num(p, 1)}</td><td class="n">${num(lim, 1)}</td><td>${r.noDesvio[i] ? "sim" : "não"}</td><td>${r.alarme[i] ? "sim" : "não"}</td></tr>`;
    }
    const rotulo = `Quadros ${i0 + 1} a ${i0 + n}` + (estreito ? " do teste" : " do teste (cerca de 5 min entre eles)");
    area.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="RSSI em dBm, faixa sem alarme e alarmes. Os valores estão na tabela abaixo." font-size="15" fill="#4d626c">${s}${marcas}<text x="${E}" y="${H - 8}">${rotulo}</text><text x="4" y="${H - B + 20}">dBm</text></svg>`;
    tabela.innerHTML = `<table><thead><tr><th class="n">Quadro</th><th class="n">Canal (MHz)</th><th class="n">RSSI (dBm)</th><th class="n">Previsto (dBm)</th><th class="n">Limite (dB)</th><th>Com desvio</th><th>Alarme</th></tr></thead><tbody>${linhas}</tbody></table>`;

    if (!desvio) {
      placar.innerHTML = `Sem desvio. Neste trecho, o detector deu <b>${fora} ${fora === 1 ? "alarme" : "alarmes"}</b>.`;
    } else {
      const taxa = TAXAS[desvio.quadros][desvio.db > 0 ? 1 : -1][Math.abs(desvio.db)];
      const sentido = desvio.db > 0 ? "aumento" : "queda";
      const tipo = desvio.quadros === 1 ? "em um quadro" : "por 12 quadros";
      placar.innerHTML = `<b>${alarmes} de ${recebidos}</b> ${recebidos === 1 ? "quadro com desvio gerou" : "quadros com desvio geraram"} alarme. Fora do desvio, houve <b>${fora}</b> ${fora === 1 ? "alarme" : "alarmes"} neste trecho. ` +
        `Na avaliação completa, ${sentido} de ${Math.abs(desvio.db)} dB ${tipo}: <b>${taxa}%</b> dos casos tiveram pelo menos um alarme.`;
    }
  }
  function trechoValido(i, n) {
    for (let k = i; k < i + n; k++) if (serie.obs[k]) return n > 1 || serie.obs[i] === 1;
    return false;
  }
  const ACOES_DETECTOR = {
    injetar() {
      const quadros = campo("quadros");
      while (!trechoValido(inicioDesvio, quadros)) inicioDesvio++;
      desvio = { inicio: inicioDesvio, quadros, db: campo("db") * campo("sinal") };
    },
    limpar() { desvio = null; },
    trecho() {
      do { inicioDesvio = 40 + Math.floor(Math.random() * (serie.n - 120)); } while (!trechoValido(inicioDesvio, 1));
      if (desvio) desvio = Object.assign({}, desvio, { inicio: inicioDesvio });
    },
  };
  $$("[data-acao]", demo).forEach((b) => b.addEventListener("click", () => { ACOES_DETECTOR[b.dataset.acao](); desenharDetector(); }));
  $$("select", demo).forEach((s) => s.addEventListener("change", () => { if (desvio) { ACOES_DETECTOR.injetar(); desenharDetector(); } }));
  desenharDetector();

  /* 4. Curva de detecção */
  function desenharCurva() {
    const W = Math.max(300, Math.round($("#curva").clientWidth)), H = 300, E = 46, D = 20, T = 18, B = 46;
    const X = (v) => E + ((v - 1) / 9) * (W - E - D), Y = (v) => T + ((100 - v) / 100) * (H - T - B);
    const dbs = [1, 2, 3, 5, 8, 10];
    let s = "";
    [0, 50, 100].forEach((v) => { s += `<line x1="${E}" x2="${W - D}" y1="${Y(v)}" y2="${Y(v)}" stroke="#dde7eb"/><text x="${E - 8}" y="${Y(v) + 5}" text-anchor="end">${v}%</text>`; });
    dbs.forEach((v) => { s += `<text x="${X(v)}" y="${H - 24}" text-anchor="middle">${v}</text>`; });
    [[12, "#0081a8", "12 quadros"], [1, "#c26a00", "1 quadro"]].forEach(([q, cor, nome]) => {
      const t = TAXAS[q][1];
      s += `<polyline points="${dbs.map((v) => X(v) + "," + Y(t[v])).join(" ")}" fill="none" stroke="${cor}" stroke-width="2" stroke-linejoin="round"/>`;
      dbs.forEach((v) => { s += `<circle cx="${X(v)}" cy="${Y(t[v])}" r="5" fill="${cor}" stroke="#fff" stroke-width="2"/><circle cx="${X(v)}" cy="${Y(t[v])}" r="14" fill="transparent" data-dica="${nome}, aumento de ${v} dB: ${t[v]}% detectados"/>`; });
    });
    s += `<text x="${X(5) + 10}" y="${Y(91) + 22}" fill="#15272f">91%</text><text x="${X(2) - 10}" y="${Y(72) - 8}" text-anchor="end" fill="#15272f">72%</text>`;
    $("#curva").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="A detecção cresce com o tamanho do desvio. Com 5 dB, chega a 100% em 12 quadros e a 91% em um quadro." font-size="15.5" fill="#50646d">${s}<text x="${(E + W - D) / 2}" y="${H - 4}" text-anchor="middle">tamanho do desvio (dB)</text></svg>`;
  }
  desenharCurva();

  /* 5. Abas: mostra uma demonstração por vez */
  const abas = $$(".abas [role=tab]");
  function abrirAba(k, focar) {
    abas.forEach((b, i) => {
      b.setAttribute("aria-selected", String(i === k));
      b.tabIndex = i === k ? 0 : -1;
      document.getElementById(b.getAttribute("aria-controls")).hidden = i !== k;
    });
    if (focar) abas[k].focus();
    if (area.clientWidth) desenharDetector();
  }
  abas.forEach((b, i) => {
    b.addEventListener("click", () => abrirAba(i));
    b.addEventListener("keydown", (ev) => {
      const para = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: abas.length - 1 }[ev.key];
      if (para === undefined) return;
      ev.preventDefault();
      abrirAba((para + abas.length) % abas.length, true);
    });
  });
  $(".abas").hidden = false;
  abrirAba(0);

  let espera;
  window.addEventListener("resize", () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (area.clientWidth && Math.round(area.clientWidth) !== largura) desenharDetector();
      desenharCurva();
      medirProgresso();
    }, 150);
  });
})();
