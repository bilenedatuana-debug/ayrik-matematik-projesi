const $ = id => document.getElementById(id);
const RENK = ["#8fd3ff", "#a8e6a1", "#f6d365", "#ff8a80", "#d7b3ff"];

// Sekmeler
document.querySelectorAll("nav button").forEach(btn => btn.onclick = () => {
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("secili", b === btn));
  document.querySelectorAll("section").forEach(s => s.hidden = s.id !== btn.dataset.s);
});

// ---------- Kural okuyucu: 2x+1, x^2, 1/(x-1), floor(x/2), x mod 3, x! ----------
function oku(metin) {
  // x² → x^2, x** → x^, − → -
  const s = metin.toLowerCase()
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => "^" + [...m].map(c => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)).join(""))
    .replace(/\*\*/g, "^").replace(/−/g, "-").replace(/\s/g, "");
  let i = 0;
  const al = t => s.startsWith(t, i) ? (i += t.length, true) : false;
  const hata = () => { throw new Error("Kural anlaşılamadı: " + metin); };

  function toplam() {
    let f = carpim();
    while (true) {
      const l = f;
      if (al("+")) { const r = carpim(); f = x => l(x) + r(x); }
      else if (al("-")) { const r = carpim(); f = x => l(x) - r(x); }
      else return f;
    }
  }
  function carpim() {
    let f = isaretli();
    while (true) {
      const l = f;
      if (al("*")) { const r = isaretli(); f = x => l(x) * r(x); }
      else if (al("/")) { const r = isaretli(); f = x => { const p = r(x); return p === 0 ? NaN : l(x) / p; }; }
      else if (al("mod") || al("%")) { const r = isaretli(); f = x => { const a = l(x), m = r(x); return a - m * Math.floor(a / m); }; }
      else if (i < s.length && "x(fcas".includes(s[i])) { const r = isaretli(); f = x => l(x) * r(x); } // 2x
      else return f;
    }
  }
  function isaretli() {
    if (al("-")) { const g = isaretli(); return x => -g(x); }
    let f = temel();
    while (al("!")) { const l = f; f = x => faktoriyel(l(x)); }
    if (al("^")) { const l = f, r = isaretli(); return x => l(x) ** r(x); }
    return f;
  }
  function temel() {
    if (al("x")) return x => x;
    if (al("(")) { const f = toplam(); if (!al(")")) hata(); return f; }
    for (const ad of ["floor", "ceil", "abs", "sqrt"]) {
      if (al(ad)) { const g = temel(); return x => Math[ad](g(x)); }
    }
    const m = s.slice(i).match(/^\d+(\.\d+)?/);
    if (!m) hata();
    i += m[0].length;
    return () => Number(m[0]);
  }
  const f = toplam();
  if (i < s.length) hata();
  return f;
}

function faktoriyel(n) {
  if (n < 0 || !Number.isInteger(n) || n > 170) return NaN;
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r;
}

// ---------- Grafik ----------
const grafikler = {};
function ciz(id, datasets, logaritmik = false) {
  grafikler[id]?.destroy();
  if (!window.Chart) return;
  const eksen = { grid: { color: "#35574d" }, ticks: { color: "#f1efe4" } };
  grafikler[id] = new Chart($(id), {
    type: "scatter",
    data: { datasets },
    options: {
      maintainAspectRatio: false,
      scales: { x: eksen, y: { ...eksen, type: logaritmik ? "logarithmic" : "linear" } },
      plugins: { legend: { labels: { color: "#f1efe4", filter: l => !!l.text } } }
    }
  });
}
const seri = (label, data, renk, ek = {}) =>
  ({ label, data, borderColor: renk, backgroundColor: renk, pointRadius: 5, ...ek });

// ---------- 1. Fonksiyon analizi ----------
function analiz() {
  try {
    const f = oku($("kural").value);
    const [a, b, c, d] = ["a", "b", "c", "d"].map(k => Number($(k).value));
    if (![a, b, c, d].every(Number.isInteger) || a > b || c > d || b - a > 20 || d - c > 40)
      throw new Error("Tam sayı girin. A en çok 21, B en çok 41 elemanlı olmalı.");
    const noktalar = [], esleme = [], sorunlar = [], adimlar = [];
    for (let x = a; x <= b; x++) {
      const y = f(x);
      const yerine = $("kural").value.replace(/x/gi, `(${x})`);
      adimlar.push(`f(${x}) = ${yerine} = ${Number.isFinite(y) ? +y.toFixed(2) : "tanımsız"}`);
      if (!Number.isFinite(y)) { sorunlar.push(`f(${x}) tanımsız`); continue; }
      noktalar.push({ x, y });
      if (!Number.isInteger(y) || y < c || y > d) sorunlar.push(`f(${x}) = ${+y.toFixed(2)} B'de değil`);
      else esleme.push([x, y]);
    }
    $("adimlar").textContent = `f(x) = ${$("kural").value}\n\n` + adimlar.join("\n");
    // 4. tahta: sürekli eğri + A'daki ayrık noktalar
    const alt = a === b ? a - 3 : a, ust = a === b ? b + 3 : b;
    const egri = Array.from({ length: 201 }, (_, k) => {
      const x = alt + k * (ust - alt) / 200, y = f(x);
      return { x, y: Number.isFinite(y) ? y : null };
    });
    ciz("g4", [
      seri(`Grafik: ${$("kural").value}`, egri, RENK[2], { showLine: true, pointRadius: 0 }),
      seri("A'daki noktalar", noktalar, RENK[0])
    ]);
    ciz("g1", [seri("f(x)", noktalar, RENK[0])]);
    okCiz(a, b, c, d, esleme);
    if (sorunlar.length) {
      $("sonuc1").textContent = "f: A → B bir fonksiyon değil.\n" + sorunlar.join(", ");
      return;
    }
    const goruntu = new Set(esleme.map(e => e[1]));
    const birebir = goruntu.size === esleme.length, orten = goruntu.size === d - c + 1;
    $("sonuc1").textContent = `Birebir: ${birebir ? "evet" : "hayır"}   Örten: ${orten ? "evet" : "hayır"}   Tersi: ${birebir && orten ? "var" : "yok"}\nGörüntü kümesi: {${[...goruntu].sort((p, q) => p - q).join(", ")}}`;
  } catch (e) {
    $("sonuc1").textContent = e.message;
    grafikler.g1?.destroy();
    grafikler.g4?.destroy();
    $("ok").innerHTML = "";
    $("adimlar").textContent = "";
  }
}

function okCiz(a, b, c, d, esleme) {
  const yer = (i, son) => 40 + (son ? i * 340 / son : 170);
  let svg = `<defs><marker id="uc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8fd3ff"/></marker></defs>
    <text x="70" y="18">A</text><text x="320" y="18">B</text>`;
  for (let x = a; x <= b; x++) svg += `<text x="70" y="${yer(x - a, b - a) + 4}">${x}</text>`;
  for (let y = c; y <= d; y++) svg += `<text x="320" y="${yer(y - c, d - c) + 4}" font-size="11">${y}</text>`;
  for (const [x, y] of esleme)
    svg += `<line x1="100" y1="${yer(x - a, b - a)}" x2="312" y2="${yer(y - c, d - c)}" marker-end="url(#uc)"/>`;
  $("ok").setAttribute("viewBox", "0 0 400 400");
  $("ok").innerHTML = svg;
}

// ---------- 2. Özel fonksiyonlar ----------
function ozel() {
  const tur = $("tur").value, v = Number($("x").value), n = Number($("n").value);
  const yaz = t => $("sonuc2").textContent = t;
  const durdur = t => { yaz(t); grafikler.g2?.destroy(); };
  if ($("x").value === "" || Math.abs(v) > 1e6) return durdur("Geçerli bir x girin.");

  if (tur === "taban" || tur === "tavan") {
    const taban = tur === "taban", r = taban ? Math.floor(v) : Math.ceil(v);
    const basamaklar = [];
    for (let k = Math.floor(v) - 4; k <= Math.floor(v) + 4; k++) {
      const y = taban ? k : k + 1;
      // dolu daire: dahil, boş daire: dahil değil
      basamaklar.push(seri("", [{ x: k, y }, { x: k + 1, y }], RENK[0], {
        showLine: true, pointBackgroundColor: taban ? [RENK[0], "#1f3b34"] : ["#1f3b34", RENK[0]]
      }));
    }
    ciz("g2", [seri("Girilen x", [{ x: v, y: r }], RENK[3], { pointRadius: 8 }), ...basamaklar]);
    return yaz(taban ? `⌊${v}⌋ = ${r}` : `⌈${v}⌉ = ${r}`);
  }

  if (!Number.isInteger(v)) return durdur("Bu fonksiyon için x tam sayı olmalı.");
  const noktalar = [];
  let sonucY;
  if (tur === "mod") {
    if (!Number.isInteger(n) || n <= 0) return durdur("n pozitif tam sayı olmalı.");
    const mod = k => ((k % n) + n) % n;
    for (let k = v - 10; k <= v + 10; k++) noktalar.push({ x: k, y: mod(k) });
    sonucY = mod(v);
    yaz(`${v} mod ${n} = ${sonucY}`);
  } else {
    if (v < 0 || v > 18) return durdur("x! için 0 ile 18 arasında bir sayı girin.");
    for (let k = 0; k <= v + 2; k++) noktalar.push({ x: k, y: faktoriyel(k) });
    sonucY = faktoriyel(v);
    yaz(`${v}! = ${sonucY}`);
  }
  ciz("g2", [seri("Girilen x", [{ x: v, y: sonucY }], RENK[3], { pointRadius: 8 }), seri("Değerler", noktalar, RENK[0])]);
}

// ---------- 3. Büyüme ----------
function buyume() {
  const n = Number($("nn").value), log = $("log").checked;
  const fib = [0, 1];
  for (let k = 2; k <= n; k++) fib.push(fib[k - 1] + fib[k - 2]);
  const liste = [["log₂n", Math.log2], ["n", k => k], ["n²", k => k * k], ["2ⁿ", k => 2 ** k], ["Fib(n)", k => fib[k]]];
  const datasets = liste.map(([ad, f], i) => {
    // logaritmik eksende 0 gösterilemez (log₂1 = 0)
    const veri = Array.from({ length: n }, (_, k) => ({ x: k + 1, y: f(k + 1) })).filter(p => !log || p.y > 0);
    return seri(ad, veri, RENK[i], { showLine: true, pointRadius: 3 });
  });
  $("nDeger").textContent = n;
  $("sonuc3").textContent = liste.map(([ad, f]) => `${ad} = ${+f(n).toFixed(2)}`).join("    ");
  ciz("g3", datasets, log);
}

// Değer değiştikçe anında güncelle
$("s1").oninput = analiz;
$("s2").oninput = ozel;
$("s3").oninput = buyume;
analiz(); ozel(); buyume();