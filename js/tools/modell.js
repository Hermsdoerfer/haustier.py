// Modellierungswerkstatt: Klassenkarten, Objektkarten, Zustandstabellen, Klassendiagramme mit Vererbung.
// Bewusst ohne automatische Übertragung in Python-Code: Diese Übertragung ist ein Lernziel.
import { el, leeren, knopf, toast, dialog } from "../ui.js";
import { store } from "../store.js";

const nid = () => Math.random().toString(36).slice(2, 9);
export const MODELLAUFGABEN = {
  m1: { titel: "Klassenkarte und Objektkarte deines Haustiers", text: "Lege die Klassenkarte Haustier mit Attributen und Methoden an, ergänze eine eigene Methode und lege eine Objektkarte für dein Haustier an." },
  m3: { titel: "Klassenkarte Schliessfach", text: "Nummer öffentlich, Code und Inhalt privat, Methoden oeffnen(eingabe) und code_aendern(alt, neu). Kennzeichne mit + und −." },
  m4: { titel: "Klassendiagramm mit Vererbung", text: "Haustier als Oberklasse, Hund, Katze, Hamster und deine eigene Tierart als Unterklassen. In Unterklassen nur Neues oder Geändertes eintragen." },
};

// Prüfung für Meilenstein 1 (nur Struktur, keine inhaltliche Bewertung)
export function pruefeModell1(m = store.stand.modelle) {
  const k = m.klassen.find(x => (x.name || "").trim().toLowerCase() === "haustier");
  const gruende = [];
  if (!k) gruende.push("Es gibt noch keine Klassenkarte mit dem Namen Haustier.");
  else {
    if (k.attribute.filter(a => a.name.trim()).length < 4) gruende.push("Die Klassenkarte Haustier hat weniger als vier Attribute.");
    if (k.methoden.filter(a => a.name.trim()).length < 5) gruende.push("Die Klassenkarte Haustier hat weniger als fünf Methoden (vier aus den Spielregeln und eine eigene).");
  }
  if (!m.objekte.some(o => (o.klasse || "").toLowerCase() === "haustier" && o.name.trim())) gruende.push("Es gibt noch keine Objektkarte der Klasse Haustier.");
  return { ok: !gruende.length, gruende };
}

function aendern(fn) { store.aendern(s => fn(s.modelle)); }
function alleAttribute(m, klasse) {
  const out = []; let k = klasse; const gesehen = new Set();
  while (k && !gesehen.has(k.id)) { gesehen.add(k.id); out.unshift(...k.attribute.filter(a => a.name.trim()).map(a => a.name.trim())); k = m.klassen.find(x => x.id === k.oberklasse); }
  return [...new Set(out)];
}

export function diagrammSVG(m) {
  const NS = "http://www.w3.org/2000/svg";
  const s = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt !== undefined) e.textContent = txt; return e; };
  const klassen = m.klassen.filter(k => k.name.trim());
  if (!klassen.length) return el("p", { class: "leer" }, "Noch keine Klassen angelegt.");
  const tiefe = (k, n = 0) => { const o = klassen.find(x => x.id === k.oberklasse); return o && n < 10 ? tiefe(o, n + 1) : n; };
  const ebenen = []; klassen.forEach(k => { const t = tiefe(k); (ebenen[t] = ebenen[t] || []).push(k); });
  const B = 190, Z = 17, P = 8, abstandX = 26, abstandY = 60;
  const hoehe = (k) => 30 + Math.max(1, k.attribute.filter(a => a.name.trim()).length) * Z + Math.max(1, k.methoden.filter(a => a.name.trim()).length) * Z + 4 * P;
  const breite = Math.max(...ebenen.map(e => (e || []).length)) * (B + abstandX) + 20;
  const pos = new Map(); let y = 10;
  ebenen.forEach((e) => { if (!e) return; const hMax = Math.max(...e.map(hoehe)); const start = (breite - e.length * (B + abstandX) + abstandX) / 2;
    e.forEach((k, i) => pos.set(k.id, { x: start + i * (B + abstandX), y, h: hoehe(k) })); y += hMax + abstandY; });
  const svg = s("svg", { viewBox: `0 0 ${breite} ${y - abstandY + 20}`, width: breite, height: y - abstandY + 20, role: "img", "aria-label": "Klassendiagramm" });
  for (const k of klassen) {
    const p = pos.get(k.id), o = klassen.find(x => x.id === k.oberklasse);
    if (o) { const q = pos.get(o.id); const ax = q.x + B / 2, ay = q.y + q.h;
      svg.appendChild(s("line", { x1: p.x + B / 2, y1: p.y, x2: ax, y2: ay + 14, stroke: "#1F3864", "stroke-width": 1.6 }));
      svg.appendChild(s("polygon", { points: `${ax},${ay} ${ax - 8},${ay + 14} ${ax + 8},${ay + 14}`, fill: "#fff", stroke: "#1F3864", "stroke-width": 1.6 })); }
  }
  for (const k of klassen) {
    const p = pos.get(k.id); const g = s("g", {});
    g.appendChild(s("rect", { x: p.x, y: p.y, width: B, height: p.h, fill: "#fff", stroke: "#1F3864", "stroke-width": 1.6 }));
    g.appendChild(s("rect", { x: p.x, y: p.y, width: B, height: 28, fill: "#1F3864" }));
    g.appendChild(s("text", { x: p.x + B / 2, y: p.y + 19, "text-anchor": "middle", fill: "#fff", "font-size": 14, "font-weight": 700, "font-family": "system-ui, sans-serif" }, k.name));
    let yy = p.y + 28 + P + 12;
    const at = k.attribute.filter(a => a.name.trim()), me = k.methoden.filter(a => a.name.trim());
    for (const a of at) { g.appendChild(s("text", { x: p.x + 8, y: yy, "font-size": 12, "font-family": "Menlo, Consolas, monospace", fill: "#1E2430" }, `${a.sicht} ${a.name}`)); yy += Z; }
    if (!at.length) yy += Z;
    const ly = yy - 12 + P / 2; g.appendChild(s("line", { x1: p.x, y1: ly, x2: p.x + B, y2: ly, stroke: "#1F3864", "stroke-width": 1 })); yy += P;
    for (const a of me) { g.appendChild(s("text", { x: p.x + 8, y: yy, "font-size": 12, "font-family": "Menlo, Consolas, monospace", fill: "#1E2430" }, `${a.sicht} ${a.name}`)); yy += Z; }
    svg.appendChild(g);
  }
  return svg;
}

export function modellWerkstatt(aufgabeId) {
  const seite = el("div");
  const m = () => store.stand.modelle;
  function zeichne() {
    leeren(seite);
    const auf = MODELLAUFGABEN[aufgabeId];
    if (auf) seite.appendChild(el("div", { class: "hinweis" }, el("strong", null, "Auftrag: " + auf.titel), el("div", null, auf.text)));
    // Klassenkarten
    seite.appendChild(el("div", { class: "abschnitt" }, el("h2", null, "Klassenkarten"),
      el("p", { class: "klein" }, "+ öffentlich, − privat. Bei Unterklassen nur eintragen, was neu oder anders ist."),
      el("div", { class: "modell-karten" }, m().klassen.map(klassenKarte)),
      el("div", { class: "knopfreihe" }, knopf("Klassenkarte hinzufügen", () => { aendern(mm => mm.klassen.push({ id: nid(), name: "", attribute: [{ name: "", sicht: "+" }], methoden: [{ name: "", sicht: "+" }], oberklasse: null })); zeichne(); }, "btn btn-klein"),
        !m().klassen.some(k => k.name.toLowerCase() === "haustier") ? knopf("Vorlage: Klasse Haustier nach den Spielregeln", () => {
          aendern(mm => mm.klassen.push({ id: nid(), name: "Haustier", attribute: ["name", "hunger", "energie", "laune"].map(n => ({ name: n, sicht: "+" })), methoden: ["fuettern()", "spielen()", "schlafen()", "zeit_vergeht()"].map(n => ({ name: n, sicht: "+" })), oberklasse: null })); zeichne();
        }, "btn btn-klein") : null)));
    // Diagramm
    seite.appendChild(el("div", { class: "abschnitt" }, el("h2", null, "Klassendiagramm"), el("p", { class: "klein" }, "Wird aus deinen Klassenkarten gezeichnet. Vererbung legst du bei der Klassenkarte unter „erbt von“ fest."),
      el("div", { class: "diagramm-svg" }, diagrammSVG(m()))));
    // Objektkarten
    seite.appendChild(el("div", { class: "abschnitt" }, el("h2", null, "Objektkarten"),
      el("div", { class: "modell-karten" }, m().objekte.map(objektKarte)),
      el("div", { class: "knopfreihe" }, knopf("Objektkarte hinzufügen", () => {
        const k = m().klassen.find(x => x.name.trim());
        aendern(mm => mm.objekte.push({ id: nid(), name: "", klasse: k ? k.name : "", werte: k ? alleAttribute(mm, k).map(a => ({ attr: a, wert: "" })) : [] })); zeichne();
      }, "btn btn-klein"))));
    // Zustandstabellen
    seite.appendChild(el("div", { class: "abschnitt" }, el("h2", null, "Zustandstabellen"),
      m().tabellen.map(zustandsTabelle),
      el("div", { class: "knopfreihe" }, knopf("Zustandstabelle hinzufügen", () => { aendern(mm => mm.tabellen.push({ id: nid(), titel: "", spalten: ["hunger", "energie", "laune"], zeilen: [{ aufruf: "(neu erzeugt)", werte: ["", "", ""] }] })); zeichne(); }, "btn btn-klein"))));
  }
  function eintragZeile(liste, i, kId, art) {
    const e = liste[i];
    const sicht = el("select", { "aria-label": "Sichtbarkeit" }, ["+", "−"].map(v => el("option", { selected: e.sicht === v ? true : undefined }, v)));
    const name = el("input", { type: "text", value: e.name, placeholder: art === "attribute" ? "attribut" : "methode()", "aria-label": art === "attribute" ? "Attribut" : "Methode", autocapitalize: "off", spellcheck: "false" });
    sicht.addEventListener("change", () => aendern(mm => { mm.klassen.find(k => k.id === kId)[art][i].sicht = sicht.value; }));
    name.addEventListener("change", () => { aendern(mm => { mm.klassen.find(k => k.id === kId)[art][i].name = name.value; }); zeichne(); });
    return el("div", { class: "eintrag" }, sicht, name, knopf("✕", () => { aendern(mm => { mm.klassen.find(k => k.id === kId)[art].splice(i, 1); }); zeichne(); }, "mini", { "aria-label": "Eintrag löschen" }));
  }
  function klassenKarte(k) {
    const name = el("input", { type: "text", value: k.name, placeholder: "Klassenname", "aria-label": "Klassenname", autocapitalize: "off" });
    name.addEventListener("change", () => { aendern(mm => { const kk = mm.klassen.find(x => x.id === k.id); const alt = kk.name; kk.name = name.value; mm.objekte.forEach(o => { if (o.klasse === alt) o.klasse = name.value; }); }); zeichne(); });
    const ober = el("select", { "aria-label": "erbt von" }, el("option", { value: "" }, "keine Oberklasse"), m().klassen.filter(x => x.id !== k.id && x.name.trim()).map(x => el("option", { value: x.id, selected: k.oberklasse === x.id ? true : undefined }, x.name)));
    ober.addEventListener("change", () => { aendern(mm => { mm.klassen.find(x => x.id === k.id).oberklasse = ober.value || null; }); zeichne(); });
    return el("div", { class: "mk" },
      el("div", { class: "mk-kopf" }, name, knopf("✕", async () => { if (await dialog({ titel: "Klassenkarte löschen?", text: `Die Klassenkarte „${k.name || "ohne Namen"}“ wird gelöscht.`, ok: "Löschen", gefahr: true })) { aendern(mm => { mm.klassen = mm.klassen.filter(x => x.id !== k.id); mm.klassen.forEach(x => { if (x.oberklasse === k.id) x.oberklasse = null; }); }); zeichne(); } }, "mini", { "aria-label": "Klassenkarte löschen", style: { background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,.4)" } })),
      el("div", { class: "mk-teil" }, el("div", { class: "klein" }, "Attribute"), k.attribute.map((_, i) => eintragZeile(k.attribute, i, k.id, "attribute")),
        knopf("+ Attribut", () => { aendern(mm => mm.klassen.find(x => x.id === k.id).attribute.push({ name: "", sicht: "+" })); zeichne(); }, "btn btn-klein")),
      el("div", { class: "mk-teil" }, el("div", { class: "klein" }, "Methoden"), k.methoden.map((_, i) => eintragZeile(k.methoden, i, k.id, "methoden")),
        knopf("+ Methode", () => { aendern(mm => mm.klassen.find(x => x.id === k.id).methoden.push({ name: "", sicht: "+" })); zeichne(); }, "btn btn-klein")),
      el("div", { class: "mk-teil" }, el("label", { class: "klein" }, "erbt von ", ober)));
  }
  function objektKarte(o) {
    const name = el("input", { type: "text", value: o.name, placeholder: "objektname", "aria-label": "Objektname", autocapitalize: "off" });
    const kl = el("select", { "aria-label": "Klasse" }, el("option", { value: "" }, "Klasse"), m().klassen.filter(x => x.name.trim()).map(x => el("option", { value: x.name, selected: o.klasse === x.name ? true : undefined }, x.name)));
    name.addEventListener("change", () => aendern(mm => { mm.objekte.find(x => x.id === o.id).name = name.value; }));
    kl.addEventListener("change", () => { aendern(mm => { const oo = mm.objekte.find(x => x.id === o.id); oo.klasse = kl.value; const k = mm.klassen.find(x => x.name === kl.value); if (k) { const alt = new Map(oo.werte.map(w => [w.attr, w.wert])); oo.werte = alleAttribute(mm, k).map(a => ({ attr: a, wert: alt.get(a) || "" })); } }); zeichne(); });
    return el("div", { class: "mk objekt" },
      el("div", { class: "mk-kopf" }, name, el("span", null, ":"), kl, knopf("✕", () => { aendern(mm => { mm.objekte = mm.objekte.filter(x => x.id !== o.id); }); zeichne(); }, "mini", { "aria-label": "Objektkarte löschen" })),
      el("div", { class: "mk-teil" }, o.werte.length ? o.werte.map((w, i) => { const inp = el("input", { type: "text", value: w.wert, "aria-label": "Wert von " + w.attr });
        inp.addEventListener("change", () => aendern(mm => { mm.objekte.find(x => x.id === o.id).werte[i].wert = inp.value; }));
        return el("div", { class: "eintrag" }, el("code", { style: { minWidth: "90px" } }, w.attr + " ="), inp); }) : el("p", { class: "leer" }, "Wähle eine Klasse; die Attribute werden übernommen.")));
  }
  function zustandsTabelle(t) {
    const titel = el("input", { type: "text", value: t.titel, placeholder: "Objekt, z. B. luna", "aria-label": "Titel der Zustandstabelle" });
    titel.addEventListener("change", () => aendern(mm => { mm.tabellen.find(x => x.id === t.id).titel = titel.value; }));
    const tab = el("table", { class: "t" }, el("tr", null, el("th", null, "Methodenaufruf"), t.spalten.map(s => el("th", null, s)), el("th", null, "")),
      t.zeilen.map((z, i) => el("tr", null,
        el("td", null, (() => { const x = el("input", { type: "text", value: z.aufruf, "aria-label": "Aufruf", style: { fontFamily: "var(--mono)", width: "100%" } }); x.addEventListener("change", () => aendern(mm => { mm.tabellen.find(y => y.id === t.id).zeilen[i].aufruf = x.value; })); return x; })()),
        t.spalten.map((s, j) => el("td", null, (() => { const x = el("input", { type: "text", inputmode: "numeric", value: z.werte[j] || "", "aria-label": s, style: { width: "70px" } }); x.addEventListener("change", () => aendern(mm => { mm.tabellen.find(y => y.id === t.id).zeilen[i].werte[j] = x.value; })); return x; })())),
        el("td", null, knopf("✕", () => { aendern(mm => { mm.tabellen.find(y => y.id === t.id).zeilen.splice(i, 1); }); zeichne(); }, "mini", { "aria-label": "Zeile löschen" })))));
    return el("div", { style: { marginBottom: "14px" } }, el("div", { class: "knopfreihe" }, titel,
      knopf("+ Zeile", () => { aendern(mm => mm.tabellen.find(y => y.id === t.id).zeilen.push({ aufruf: "", werte: t.spalten.map(() => "") })); zeichne(); }, "btn btn-klein"),
      knopf("Tabelle löschen", () => { aendern(mm => { mm.tabellen = mm.tabellen.filter(y => y.id !== t.id); }); zeichne(); }, "btn btn-klein")), el("div", { style: { overflowX: "auto" } }, tab));
  }
  zeichne();
  return seite;
}
