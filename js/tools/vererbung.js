// Karten sortieren (Generalisierung) und Polymorphie-Vorhersage
import { el, leeren, knopf, marke, toast } from "../ui.js";
import { store } from "../store.js";
import { CONFIG } from "../config.js";
import { python } from "../python.js";
import { werkzeugRahmen } from "./labore.js";
import { KLASSE_DS4, HUND, KATZE, HAMSTER } from "../content/code.js";

const ZIELE = ["Haustier", "Hund", "Katze", "Hamster", "passt zu keiner Tierart"];
const KARTEN = [
  ["name", 0], ["__hunger", 0], ["__energie", 0], ["__laune", 0], ["get_hunger()", 0], ["get_energie()", 0], ["get_laune()", 0],
  ["fuettern(): Hunger −30, Laune +5", 0], ["spielen(): Hunger +10, Energie −15, Laune +20", 0], ["spielen(): Gassi gehen", 1],
  ["schlafen(): Hunger +10, Energie +40", 0], ["schlafen(): schnurrt, besonders erholsam", 2],
  ["zeit_vergeht(): Hunger +8, Energie −5, Laune −5", 0], ["zeit_vergeht(): zusätzlich Laune −3", 1], ["zeit_vergeht(): zusätzlich Hunger +4", 3],
  ['laut_geben(): "..."', 0], ['laut_geben(): "Wuff!"', 1], ['laut_geben(): "Miau."', 2], ['laut_geben(): "Fiep!"', 3], ['laut_geben(): "Kikeriki!"', 4],
];
const STECKBRIEFE = [
  ["Hund", "Macht „Wuff!“. Statt normal zu spielen, geht man Gassi (Hunger +15, Energie −20, Laune +30; nur mit Energie ab 20). Langweilt sich schneller: Wenn Zeit vergeht, sinkt die Laune zusätzlich um 3. Sonst wie jedes Haustier."],
  ["Katze", "Macht „Miau.“. Schläft besonders erholsam: Hunger +5, Energie +50, Laune +5. Sonst wie jedes Haustier."],
  ["Hamster", "Macht „Fiep!“. Wird schneller hungrig: Wenn Zeit vergeht, steigt der Hunger zusätzlich um 4. Sonst wie jedes Haustier."],
];

export function sortieren() {
  const id = "k4sort";
  const a = store.stand.antworten[id] || {};
  const wahl = KARTEN.map((k, i) => el("select", { "aria-label": "Klasse für " + k[0] }, el("option", { value: "" }, "Klasse wählen"), ZIELE.map((z, j) => el("option", { value: j, selected: a.wert && a.wert[i] === j ? true : undefined }, z))));
  const diagramm = el("div", { class: "raster-3", style: { gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" } });
  const fb = el("div");
  function zeichneDiagramm() {
    leeren(diagramm);
    ZIELE.slice(0, 4).forEach((z, j) => {
      const inhalt = KARTEN.filter((k, i) => wahl[i].value !== "" && +wahl[i].value === j).map(k => el("div", null, k[0]));
      diagramm.appendChild(el("div", { class: "karte" }, el("div", { class: "kk" }, z + (j ? " (Unterklasse)" : " (Oberklasse)")), el("div", { class: "kt", style: { minHeight: "60px" } }, inhalt.length ? inhalt : el("span", { class: "leer" }, "leer"))));
    });
  }
  wahl.forEach(w => w.addEventListener("change", () => { zeichneDiagramm(); store.aendern(s => { s.antworten[id] = { ...(s.antworten[id] || {}), wert: wahl.map(x => x.value === "" ? null : +x.value) }; }); }));
  const pruefen = () => {
    const w = wahl.map(x => x.value === "" ? null : +x.value);
    if (w.some(x => x === null)) return toast("Ordne zuerst alle Karten zu.");
    const falsch = KARTEN.map((k, i) => w[i] === k[1] ? null : i).filter(x => x !== null);
    wahl.forEach((x, i) => { x.style.borderColor = falsch.includes(i) ? "var(--fehler)" : "var(--gut)"; });
    store.aendern(s => { s.antworten[id] = { wert: w, abgegeben: true, korrekt: !falsch.length, zeit: new Date().toISOString() }; });
    leeren(fb).appendChild(el("div", { class: "rueckmeldung " + (falsch.length ? "teil" : "gut") }, falsch.length
      ? [`${KARTEN.length - falsch.length} von ${KARTEN.length} Karten richtig. Denkfrage für die rot markierten Karten: Gilt das für jedes Haustier? Dann gehört es in die Oberklasse. Gilt es nur für eine Tierart? Dann in deren Unterklasse.`]
      : "Alle Karten richtig zugeordnet. Gemeinsames steht einmal in der Oberklasse, die Unterklassen enthalten nur Abweichungen."));
  };
  zeichneDiagramm();
  return werkzeugRahmen("Karten sortieren: Oberklasse und Unterklassen", [marke("PA"), marke("pflicht")], [
    el("div", { class: "raster-3" }, STECKBRIEFE.map(([n, t]) => el("div", { class: "hinweis" }, el("strong", null, n), el("div", { class: "klein" }, t)))),
    el("table", { class: "t", style: { marginTop: "10px" } }, el("tr", null, el("th", null, "Karte"), el("th", null, "gehört in")), KARTEN.map((k, i) => el("tr", null, el("td", null, el("code", null, k[0])), el("td", null, wahl[i])))),
    el("h3", null, "Deine Klassenhierarchie"), diagramm,
    el("div", { class: "knopfreihe" }, knopf("Zuordnung prüfen", pruefen, "btn btn-primaer btn-klein")), fb,
    el("label", { class: "klein", style: { display: "block", marginTop: "8px" } }, "Begründe eine Entscheidung, bei der ihr in der Gruppe unterschiedlicher Meinung wart:",
      (() => { const t = el("textarea", null, (store.stand.antworten.k4sortb || {}).wert || ""); t.addEventListener("input", () => store.aendern(s => { s.antworten.k4sortb = { wert: t.value, abgegeben: !!t.value.trim(), korrekt: null, zeit: new Date().toISOString() }; })); return t; })()),
  ]);
}

// ---------------------------------------------------------------- Polymorphie-Vorhersage
export function polymorph() {
  const id = "k4poly";
  const tiere = [["bello", "Hund"], ["mimi", "Katze"], ["kruemel", "Hamster"], ["tier", "Haustier"]];
  const methoden = ["laut_geben", "schlafen", "fuettern", "zeit_vergeht"];
  const mWahl = el("select", { "aria-label": "Methode" }, methoden.map(m => el("option", { value: m }, m + "()")));
  const tab = el("div"); const fb = el("div"); const echt = el("div");
  const soll = (klasse, m) => {
    const e = CONFIG.tierarten[klasse] && CONFIG.tierarten[klasse].eigene[m];
    if (m === "laut_geben") return klasse;
    return e ? klasse : "Haustier";
  };
  function zeichne() {
    leeren(tab); leeren(fb); leeren(echt);
    const m = mWahl.value;
    tab.appendChild(el("pre", { class: "code" }, `tierheim = [Hund("Bello"), Katze("Mimi"), Hamster("Krümel"), Haustier("Unbekannt")]\nfor tier in tierheim:\n    tier.${m}()`));
    tab.appendChild(el("p", null, "In welcher Klasse findet Python die Methode für jedes Objekt? Sage es vorher."));
    const sel = tiere.map(([v, k]) => el("select", { "aria-label": `${v} : ${k}` }, el("option", { value: "" }, "wählen"), ["Hund", "Katze", "Hamster", "Haustier"].map(x => el("option", { value: x }, x))));
    tab.appendChild(el("table", { class: "t" }, el("tr", null, el("th", null, "Objekt"), el("th", null, "Methode gefunden in")), tiere.map(([v, k], i) => el("tr", null, el("td", null, el("code", null, `${v} : ${k}`)), el("td", null, sel[i])))));
    tab.append(el("div", { class: "knopfreihe" }, knopf("Vorhersage abgeben", () => {
      const w = sel.map(s => s.value); if (w.some(x => !x)) return toast("Wähle für jedes Objekt eine Klasse.");
      const falsch = tiere.map(([v, k], i) => w[i] === soll(k, m) ? null : i).filter(x => x !== null);
      sel.forEach((s, i) => { s.style.borderColor = falsch.includes(i) ? "var(--fehler)" : "var(--gut)"; });
      store.aendern(s => { const x = s.antworten[id] || {}; const r = { ...(x.runden || {}) }; r[m] = !falsch.length; s.antworten[id] = { runden: r, abgegeben: true, korrekt: Object.values(r).every(Boolean) && Object.keys(r).length >= 2, zeit: new Date().toISOString() }; });
      leeren(fb).appendChild(el("div", { class: "rueckmeldung " + (falsch.length ? "teil" : "gut") }, falsch.length
        ? "Noch nicht ganz. Regel: Python sucht zuerst in der Klasse des Objekts; nur wenn die Methode dort fehlt, in der Oberklasse. Prüfe mit echtem Python."
        : "Richtig vorhergesagt."));
      leeren(echt).appendChild(knopf("Mit echtem Python nachprüfen", async (e) => {
        e.target.disabled = true; const kon = el("div", { class: "konsole", style: { borderRadius: "6px" } }, "Python läuft …"); echt.appendChild(kon);
        const code = `${KLASSE_DS4}\n\n${HUND}\n\n${KATZE}\n\n${HAMSTER}\n\ntierheim = [Hund("Bello"), Katze("Mimi"), Hamster("Krümel"), Haustier("Unbekannt")]\nfor tier in tierheim:\n    for k in type(tier).__mro__:\n        if "${m}" in vars(k):\n            print(tier.name, "(" + type(tier).__name__ + "): ${m}() gefunden in", k.__name__)\n            break\n`;
        let t = ""; try { const r = await python.ausfuehren(code, { onOut: (x) => { t += x; kon.textContent = t; }, dateiname: "polymorphie.py" }); if (!r.ok) kon.textContent = t + "\n" + r.fehler.typ + ": " + r.fehler.text; } catch (x) { kon.textContent = String(x.message || x); }
        e.target.disabled = false;
      }, "btn btn-klein"));
    }, "btn btn-primaer btn-klein")), fb, echt);
  }
  mWahl.addEventListener("change", zeichne);
  zeichne();
  return werkzeugRahmen("Polymorphie: Welche Methode wird ausgeführt?", [marke("PA"), marke("python")], [
    el("p", null, "Wie im Tierheim-Chor: Dieselbe Botschaft geht an alle Tiere. Wähle eine Methode und sage vorher, wo Python sie findet. Bearbeite mindestens zwei Methoden."),
    el("div", { class: "knopfreihe" }, el("label", null, "Methode ", mWahl)), tab]);
}
