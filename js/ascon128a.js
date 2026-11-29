// Ascon-128a v1.2 (cifra autenticada), a variante usada no enlace.
// Versão didática para a demonstração do site. Não usar para proteger dados reais.
(function (raiz) {
  "use strict";
  const M = (1n << 64n) - 1n;
  const IV = 0x80800c0800000000n; // chave de 128 bits, taxa de 128 bits, 12 e 8 rodadas
  const rot = (x, n) => ((x >> BigInt(n)) | (x << BigInt(64 - n))) & M;

  function permutar(s, rodadas) {
    for (let r = 12 - rodadas; r < 12; r++) {
      let [a, b, c, d, e] = s;
      c ^= BigInt(((15 - r) << 4) | r);
      a ^= e; e ^= d; c ^= b;
      const t = [a ^ (~b & M & c), b ^ (~c & M & d), c ^ (~d & M & e), d ^ (~e & M & a), e ^ (~a & M & b)];
      t[1] ^= t[0]; t[0] ^= t[4]; t[3] ^= t[2]; t[2] = ~t[2] & M;
      s[0] = t[0] ^ rot(t[0], 19) ^ rot(t[0], 28);
      s[1] = t[1] ^ rot(t[1], 61) ^ rot(t[1], 39);
      s[2] = t[2] ^ rot(t[2], 1) ^ rot(t[2], 6);
      s[3] = t[3] ^ rot(t[3], 10) ^ rot(t[3], 17);
      s[4] = t[4] ^ rot(t[4], 7) ^ rot(t[4], 41);
    }
  }

  function ler(b, i) {
    let v = 0n;
    for (let k = 0; k < 8; k++) v = (v << 8n) | BigInt(b[i + k] || 0);
    return v;
  }
  function bytes(v) {
    const o = [];
    for (let k = 7; k >= 0; k--) o.push(Number((v >> BigInt(8 * k)) & 255n));
    return o;
  }
  // Bloco parcial com o preenchimento 0x80 00 ... 00
  function completar(b, i) {
    const o = Array.from(b.slice(i));
    o.push(0x80);
    while (o.length < 16) o.push(0);
    return o;
  }

  function iniciar(k, n, ad) {
    const k0 = ler(k, 0), k1 = ler(k, 8);
    const s = [IV, k0, k1, ler(n, 0), ler(n, 8)];
    permutar(s, 12);
    s[3] ^= k0; s[4] ^= k1;
    if (ad.length) {
      let i = 0;
      for (; i + 16 <= ad.length; i += 16) { s[0] ^= ler(ad, i); s[1] ^= ler(ad, i + 8); permutar(s, 8); }
      const u = completar(ad, i);
      s[0] ^= ler(u, 0); s[1] ^= ler(u, 8);
      permutar(s, 8);
    }
    s[4] ^= 1n;
    return s;
  }
  function finalizar(s, k) {
    const k0 = ler(k, 0), k1 = ler(k, 8);
    s[2] ^= k0; s[3] ^= k1;
    permutar(s, 12);
    return bytes(s[3] ^ k0).concat(bytes(s[4] ^ k1));
  }

  function cifrar(k, n, ad, m) {
    const s = iniciar(k, n, ad), c = [];
    let i = 0;
    for (; i + 16 <= m.length; i += 16) {
      s[0] ^= ler(m, i); s[1] ^= ler(m, i + 8);
      c.push(...bytes(s[0]), ...bytes(s[1]));
      permutar(s, 8);
    }
    const u = completar(m, i);
    s[0] ^= ler(u, 0); s[1] ^= ler(u, 8);
    c.push(...bytes(s[0]).concat(bytes(s[1])).slice(0, m.length - i));
    return Uint8Array.from(c.concat(finalizar(s, k)));
  }

  // Devolve os dados, ou null se a tag não conferir.
  function decifrar(k, n, ad, pacote) {
    if (pacote.length < 16) return null;
    const c = pacote.slice(0, -16), tag = pacote.slice(-16);
    const s = iniciar(k, n, ad), m = [];
    let i = 0;
    for (; i + 16 <= c.length; i += 16) {
      const c0 = ler(c, i), c1 = ler(c, i + 8);
      m.push(...bytes(s[0] ^ c0), ...bytes(s[1] ^ c1));
      s[0] = c0; s[1] = c1;
      permutar(s, 8);
    }
    const fluxo = bytes(s[0]).concat(bytes(s[1]));
    const resto = Array.from(c.slice(i)).map((x, j) => x ^ fluxo[j]);
    m.push(...resto);
    const u = completar(resto, 0);
    s[0] ^= ler(u, 0); s[1] ^= ler(u, 8);
    const t = finalizar(s, k);
    let dif = 0;
    for (let j = 0; j < 16; j++) dif |= t[j] ^ tag[j];
    return dif === 0 ? Uint8Array.from(m) : null;
  }

  raiz.Ascon128a = { cifrar, decifrar };
})(typeof window !== "undefined" ? window : globalThis);
