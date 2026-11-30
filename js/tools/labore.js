// Objekt-Labor, Vorhersage-Training, Rollenspiel-Protokoll und Kapselungslabor (didaktische Simulationen des Modells)
import { el, leeren, knopf, marke, toast, inline } from "../ui.js";
import { CONFIG } from "../config.js";
import { store } from "../store.js";
import { neuesTier, methodeAusfuehren, wendeAn } from "./modell-sim.js";
import { tierSVG } from "./tier.js";

const ATT = CONFIG.attribute;
export function werkzeugRahmen(titel, marken, inhalt) {
  return el("section", { class: "werkzeug" }, el("div", { class: "werkzeug-kopf" }, el("h3", null, titel), el("div", { class: "marken", style: { margin: 0 } }, marken)), el("div", { class: "werkzeug-inhalt" }, inhalt));
}
export function wertzeilen(t, praefix = "") {
  return ATT.map(a => {
    const w = t[a]; const ok = w >= CONFIG.grenzen.min && w <= CONFIG.grenzen.max;
    return el("div", { class: "wertzeile" + (ok ? "" : " ungueltig") }, el("span", null, praefix + a), el("span", { class: "balken" }, el("i", { style: { width: Math.max(0, Math.min(100, w)) + "%" } })), el("span", { class: "z" }, String(w) + (ok ? "" : " ?")));
  });
}
export function klassenkarte(name, attribute, methoden) {
  return el("div", { class: "karte" }, el("div", { class: "kk" }, name), el("div", { class: "kt" }, attribute.map(a => el("div", null, a))), el("div", { class: "kt" }, methoden.map(m => el("div", null, m))));
}

// ---------------------------------------------------------------- Objekt-Labor
export function objektlabor(cfg = {}) {
  const tiere = [];
  const konsole = el("div", { class: "konsole", style: { minHeight: "110px", maxHeight: "200px", borderRadius: "6px" }, "aria-live": "polite" });
  const log = (t, art = "") => { konsole.appendChild(el("div", { class: art }, t)); konsole.scrollTop = konsole.scrollHeight; };
  const flaeche = el("div", { class: "karten-reihe" });
  const vorhersageModus = el("input", { type: "checkbox", id: "ol-vh" });
  const varFeld = el("input", { type: "text", value: "bello", size: 9, "aria-label": "Variablenname" });
  const nameFeld = el("input", { type: "text", value: "Bello", size: 9, "aria-label": "Name des Tiers" });
  const vorschlaege = ["mimi", "kruemel", "flocke", "luna", "rex"];

  function zeichnen() {
    leeren(flaeche);
    if (!tiere.length) flaeche.appendChild(el("p", { class: "leer" }, "Noch keine Objekte. Erzeuge links ein Objekt."));
    for (const t of tiere) {
      const block = el("div", { class: "objekt-block" },
        el("div", { class: "tierbild" }, tierSVG({ klasse: t.klasse, hunger: t.hunger, energie: t.energie, laune: t.laune, groesse: 84 })),
        el("div", { class: "karte", style: { minWidth: 0 } }, el("div", { class: "kk objekt" }, `${t.variable} : ${t.klasse}`),
          el("div", { class: "kt" }, el("div", null, `name = "${t.name}"`), wertzeilen(t))),
        el("div", { class: "knopfreihe" }, Object.keys(CONFIG.methoden).map(m => knopf(m + "()", () => aufruf(t, m), "btn btn-klein")),
          knopf("✕", () => { tiere.splice(tiere.indexOf(t), 1); log(`# Objekt ${t.variable} entfernt`, "k-hinweis"); zeichnen(); }, "btn btn-klein", { "aria-label": "Objekt entfernen", title: "Objekt entfernen" })),
        el("details", { class: "verlauf" }, el("summary", null, "Zustandstabelle (Verlauf)"),
          el("table", { class: "t" }, el("tr", null, el("th", null, "Aufruf"), ATT.map(a => el("th", null, a))),
            t.verlauf.map(v => el("tr", null, el("td", null, el("code", null, v.aufruf)), ATT.map(a => el("td", null, String(v[a]))))))));
      flaeche.appendChild(block);
    }
  }
  async function aufruf(t, m) {
    if (vorhersageModus.checked) {
      const { dialog } = await import("../ui.js");
      const felder = ATT.map(a => el("input", { type: "number", "aria-label": a, style: { width: "80px" } }));
      const ok = await dialog({ titel: `Vorhersage: ${t.variable}.${m}()`, text: `Aktuelle Werte: Hunger ${t.hunger}, Energie ${t.energie}, Laune ${t.laune}. Welche Werte erwartest du danach?`,
        inhalt: el("div", { class: "knopfreihe" }, ATT.map((a, i) => el("label", null, a + " ", felder[i]))), ok: "Ausführen" });
      if (!ok) return;
      const vorher = ATT.map(a => t[a]);
      methodeAusfuehren(t, m, cfg.stufe || "ohne");
      const falsch = ATT.filter((a, i) => Number(felder[i].value) !== t[a]);
      log(`${t.variable}.${m}()`, "k-code");
      log(falsch.length ? `# Vorhersage: ${3 - falsch.length} von 3 Werten richtig. Abweichung bei ${falsch.join(", ")} (vorher ${vorher.join(" | ")}).` : "# Vorhersage vollständig richtig.", "k-hinweis");
    } else {
      const r = methodeAusfuehren(t, m, cfg.stufe || "ohne");
      log(`${t.variable}.${m}()`, "k-code"); r.ausgaben.forEach(x => log(x));
    }
    if (ATT.some(a => t[a] < 0 || t[a] > 100)) log("# Ein Wert liegt außerhalb von 0 bis 100. Ist das sinnvoll?", "k-hinweis");
    zeichnen();
  }
  const erzeugen = () => {
    const v = varFeld.value.trim(); let n = nameFeld.value.trim();
    if (!/^[a-zäöü_][a-zäöüß0-9_]*$/.test(v)) return toast("Variablennamen klein, ohne Leerzeichen und nicht mit einer Ziffer beginnend.");
    if (!n) n = v[0].toUpperCase() + v.slice(1);
    const alt = tiere.findIndex(x => x.variable === v);
    if (alt >= 0) { tiere.splice(alt, 1); log(`# Die Variable ${v} verweist jetzt auf ein NEUES Objekt. Das alte Objekt ist nicht mehr erreichbar.`, "k-hinweis"); }
    tiere.push(neuesTier(v, n)); log(`${v} = Haustier("${n}")`, "k-code");
    const nv = vorschlaege.find(x => !tiere.some(t => t.variable === x)) || "tier" + tiere.length;
    varFeld.value = nv; nameFeld.value = nv[0].toUpperCase() + nv.slice(1).replace("ue", "ü");
    zeichnen();
  };
  zeichnen();
  const links = el("div", { style: { minWidth: "230px", flex: "0 0 240px" } },
    klassenkarte("Haustier", ["name", ...ATT], Object.keys(CONFIG.methoden).map(m => m + "()")),
    el("p", { class: "klein" }, "Klassenkarte: der Bauplan"),
    el("div", null, el("label", null, "Variable ", varFeld)), el("div", { style: { marginTop: "6px" } }, el("label", null, "Name ", nameFeld)),
    el("div", { class: "knopfreihe" }, knopf("Objekt erzeugen", erzeugen, "btn btn-primaer")),
    el("label", { class: "klein", style: { display: "flex", gap: "6px", alignItems: "center" } }, vorhersageModus, "vor jedem Aufruf vorhersagen"));
  return werkzeugRahmen("Objekt-Labor", [marke("simulation"), marke("PA")], [
    cfg.auftraege ? el("ol", { class: "auftraege" }, cfg.auftraege.map(a => el("li", null, inline(a)))) : null,
    el("div", { style: { display: "flex", gap: "16px", flexWrap: "wrap" } }, links, el("div", { style: { flex: "1 1 320px", minWidth: 0 } }, flaeche, konsole)),
  ]);
}

// ---------------------------------------------------------------- Vorhersage-Training
export function vorhersageTraining(cfg = {}) {
  const id = cfg.id || "vt";
  const box = el("div");
  const methoden = Object.keys(CONFIG.methoden);
  let aufgabe;
  const neu = () => {
    const namen = ["luna", "rocky", "keks", "nugget", "pixel"];
    const v = namen[Math.floor(Math.random() * namen.length)];
    const folge = Array.from({ length: 3 + Math.floor(Math.random() * 2) }, () => methoden[Math.floor(Math.random() * methoden.length)]);
    const ergebnis = wendeAn(CONFIG.start, folge, cfg.stufe || "ohne");
    aufgabe = { v, folge, ergebnis: ergebnis[ergebnis.length - 1], schritte: ergebnis };
    zeichne();
  };
  const geloest = () => ((store.stand.antworten[id] || {}).geloest || 0);
  function zeichne() {
    leeren(box);
    const felder = ATT.map(a => el("input", { type: "number", inputmode: "numeric", "aria-label": a, style: { width: "86px" } }));
    const fb = el("div");
    box.append(el("pre", { class: "code" }, `${aufgabe.v} = Haustier("${aufgabe.v[0].toUpperCase() + aufgabe.v.slice(1)}")\n` + aufgabe.folge.map(m => `${aufgabe.v}.${m}()`).join("\n")),
      el("p", null, "Welche Attributwerte hat das Objekt am Ende?"),
      el("div", { class: "knopfreihe" }, ATT.map((a, i) => el("label", null, a + " ", felder[i])),
        knopf("Vorhersage abgeben", () => {
          if (felder.some(f => f.value === "")) return toast("Trage alle drei Werte ein.");
          const ok = ATT.every((a, i) => Number(felder[i].value) === aufgabe.ergebnis[a]);
          store.aendern(s => { const x = s.antworten[id] || {}; s.antworten[id] = { ...x, versuche: (x.versuche || 0) + 1, geloest: (x.geloest || 0) + (ok ? 1 : 0), abgegeben: true, korrekt: (x.geloest || 0) + (ok ? 1 : 0) >= (cfg.ziel || 3) ? true : null, zeit: new Date().toISOString() }; });
          leeren(fb);
          if (ok) fb.appendChild(el("div", { class: "rueckmeldung gut" }, `Richtig. Gelöste Aufgaben: ${geloest()}.`));
          else fb.appendChild(el("div", { class: "rueckmeldung teil" }, "Noch nicht ganz. So entwickeln sich die Werte Schritt für Schritt:",
            el("table", { class: "t", style: { marginTop: "6px" } }, el("tr", null, el("th", null, "nach"), ATT.map(a => el("th", null, a))),
              el("tr", null, el("td", null, "Start"), ATT.map(a => el("td", null, String(CONFIG.start[a])))),
              aufgabe.folge.map((m, i) => el("tr", null, el("td", null, el("code", null, m + "()")), ATT.map(a => el("td", null, String(aufgabe.schritte[i][a]))))))));
        }, "btn btn-primaer btn-klein"),
        knopf("Neue Aufgabe", neu, "btn btn-klein")), fb,
      el("p", { class: "klein" }, `Bisher richtig gelöst: ${geloest()}${cfg.ziel ? ` (Ziel: ${cfg.ziel})` : ""}`));
  }
  neu();
  return werkzeugRahmen("Vorhersage-Training", [marke("simulation"), marke("EA")], box);
}

// ---------------------------------------------------------------- Digitales Protokoll zum Rollenspiel
export const BOTSCHAFTEN = [["bello", "fuettern"], ["mimi", "spielen"], ["kruemel", "spielen"], ["flocke", "fuettern"], ["kruemel", "schlafen"], ["mimi", "spielen"],
  ["*", "zeit_vergeht"], ["flocke", "fliegen"], ["bello", "fuettern"], ["mimi", "spielen"], ["*", "zeit_vergeht"], ["*", "status"]];
function rollenspielWerte() {
  const t = {}; for (const n of ["bello", "mimi", "kruemel", "flocke"]) t[n] = { ...CONFIG.start };
  const nach = [];
  for (const [o, m] of BOTSCHAFTEN) {
    for (const n of (o === "*" ? Object.keys(t) : [o])) { const d = CONFIG.methoden[m]; if (d) for (const a of ATT) t[n][a] += d[a]; }
    nach.push(JSON.parse(JSON.stringify(t)));
  }
  return nach;
}
export function rollenspiel(cfg = {}) {
  const id = cfg.id || "rs";
  const werte = rollenspielWerte();
  const a = store.stand.antworten[id] || {};
  const wahl = el("select", { "aria-label": "Objekt" }, ["bello", "mimi", "kruemel", "flocke"].map(n => el("option", { value: n, selected: a.objekt === n ? true : undefined }, n)));
  const karten = [7, 11];
  const felder = {};
  const tab = el("table", { class: "t zahlen-tab" }, el("tr", null, el("th", null, "nach Botschaftskarte"), ATT.map(x => el("th", null, x))),
    karten.map(k => el("tr", null, el("td", null, `${k}: ${BOTSCHAFTEN[k - 1][0] === "*" ? "Alle Tiere: " : BOTSCHAFTEN[k - 1][0] + "."}${BOTSCHAFTEN[k - 1][1]}()`),
      ATT.map(x => { const i = el("input", { type: "number", "aria-label": `Karte ${k} ${x}`, value: a.wert && a.wert[k] ? a.wert[k][x] : "" }); felder[k + x] = i; return el("td", null, i); }))));
  const fb = el("div");
  const pruefen = () => {
    const o = wahl.value; const w = {}; let falsch = 0;
    for (const k of karten) { w[k] = {}; for (const x of ATT) { const f = felder[k + x]; const v = f.value === "" ? null : Number(f.value); w[k][x] = v; const soll = werte[k - 1][o][x];
      f.parentElement.className = v === soll ? "ok" : "nein"; const alt = f.parentElement.querySelector(".soll"); if (alt) alt.remove();
      if (v !== soll) { falsch++; f.parentElement.appendChild(el("span", { class: "soll" }, "richtig: " + soll)); } } }
    store.aendern(s => { s.antworten[id] = { objekt: o, wert: w, abgegeben: true, korrekt: falsch === 0, zeit: new Date().toISOString() }; });
    leeren(fb); fb.appendChild(el("div", { class: "rueckmeldung " + (falsch ? "teil" : "gut") }, falsch ? `${6 - falsch} von 6 Werten stimmen. Vergleiche mit eurem Protokoll im Rollenspiel.` : "Euer Protokoll stimmt mit dem Modell überein."));
    if (werte[10][o].hunger < 0 || werte[10][o].laune > 100) fb.appendChild(el("div", { class: "hinweis warn" }, "Bei diesem Objekt entstehen ungültige Werte. Notiert das für den Themenspeicher."));
  };
  return werkzeugRahmen("Beobachtungsbogen digital (optional)", [marke("diagnose"), marke("EA")], [
    el("p", null, "Wähle das Objekt, das du im Rollenspiel protokolliert hast, und trage die Werte nach den Karten 7 und 11 ein. Format: so wie auf eurer Objektkarte."),
    el("div", { class: "knopfreihe" }, el("label", null, "Objekt ", wahl)), tab,
    el("div", { class: "knopfreihe" }, knopf("Mit dem Modell vergleichen", pruefen, "btn btn-primaer btn-klein")), fb,
    el("details", null, el("summary", null, "Die zwölf Botschaftskarten"), el("ol", null, BOTSCHAFTEN.map(([o, m]) => el("li", null, el("code", null, o === "*" ? `Alle Tiere: ${m}()` : `${o}.${m}()`))))),
  ]);
}

// ---------------------------------------------------------------- Kapselungslabor
export function kapsellabor(cfg = {}) {
  let modus = "ohne", mimi, extra;
  const konsole = el("div", { class: "konsole", style: { minHeight: "140px", maxHeight: "240px", borderRadius: "6px" } });
  const log = (t, art = "") => { konsole.appendChild(el("div", { class: art }, t)); konsole.scrollTop = konsole.scrollHeight; };
  const objekt = el("div"); const karte = el("div"); const knoepfe = el("span");
  const neu = () => { mimi = neuesTier("mimi", "Mimi"); extra = {}; log('mimi = Haustier("Mimi")', "k-code"); };
  const p = () => modus === "mit" ? "__" : "";
  function zeichne() {
    leeren(karte).appendChild(klassenkarte("Haustier",
      modus === "mit" ? ["+ name", "− __hunger", "− __energie", "− __laune"] : ["+ name", "+ hunger", "+ energie", "+ laune"],
      [...(modus === "mit" ? ["+ get_hunger()", "+ get_energie()", "+ get_laune()"] : []), "+ fuettern()", "+ spielen()", "+ schlafen()", "+ zeit_vergeht()"]));
    karte.appendChild(el("p", { class: "klein" }, modus === "mit" ? "− bedeutet privat. Alle Methoden halten die Werte zwischen 0 und 100." : "+ bedeutet öffentlich: von überall erreichbar und veränderbar."));
    leeren(objekt).appendChild(el("div", { class: "objekt-block", style: { width: "auto", maxWidth: "380px" } },
      el("div", { class: "tierbild" }, tierSVG({ hunger: mimi.hunger, energie: mimi.energie, laune: mimi.laune, groesse: 76 })),
      el("div", { class: "karte" }, el("div", { class: "kk objekt" }, "mimi : Haustier"), el("div", { class: "kt" }, el("div", null, 'name = "Mimi"'), wertzeilen(mimi, p()),
        Object.entries(extra).map(([k, v]) => el("div", { style: { color: "#6B7280" } }, `${k} = ${v}  (neues, bedeutungsloses Attribut)`))))));
    leeren(knoepfe);
    const ms = [...Object.keys(CONFIG.methoden), ...(modus === "mit" ? ["get_hunger", "get_energie", "get_laune"] : [])];
    for (const m of ms) knoepfe.appendChild(knopf(m + "()", () => methode(m), "btn btn-klein", { style: { fontFamily: "var(--mono)", margin: "2px" } }));
  }
  function methode(m) {
    if (m.startsWith("get_")) { log(`print(mimi.${m}())`, "k-code"); log(String(mimi[m.slice(4)])); return; }
    log(`mimi.${m}()`, "k-code");
    const r = methodeAusfuehren(mimi, m, modus === "mit" ? "mit" : "ohne"); r.ausgaben.forEach(x => log(x));
    zeichne();
  }
  const attr = el("select", { "aria-label": "Attribut" }, ATT.map(a => el("option", { selected: a === "laune" ? true : undefined }, a)));
  const wert = el("input", { type: "number", value: 9999, style: { width: "100px" }, "aria-label": "Wert" });
  const lesen = () => {
    const a = attr.value; log(`print(mimi.${a})`, "k-code");
    if (modus === "ohne") log(String(mimi[a]));
    else if (extra[a] !== undefined) log(`${extra[a]}   # Achtung: nur das selbst angelegte Attribut, nicht der echte Wert`, "k-hinweis");
    else { log(`AttributeError: 'Haustier' object has no attribute '${a}'`, "k-fehler"); log(`# privat: nutze mimi.get_${a}()`, "k-hinweis"); }
  };
  const schreiben = () => {
    const a = attr.value, w = parseInt(wert.value, 10); if (isNaN(w)) return;
    log(`mimi.${a} = ${w}`, "k-code");
    if (modus === "ohne") { mimi[a] = w; if (w < 0 || w > 100) log("# Kein Fehler, aber der Zustand ist jetzt ungültig.", "k-hinweis"); }
    else { extra[a] = w; log(`# Python legt ein neues Attribut '${a}' an. Der echte Wert __${a} bleibt ${mimi[a]}.`, "k-hinweis"); }
    zeichne();
  };
  const umschalter = el("div", { class: "knopfreihe", role: "radiogroup" }, [["ohne", "ohne Kapselung (Stand Kapitel 2)"], ["mit", "mit Kapselung (Stand Kapitel 3)"]].map(([v, t]) =>
    el("label", { style: { display: "flex", gap: "6px", alignItems: "center", minHeight: "40px" } }, el("input", { type: "radio", name: "kl-modus", value: v, checked: v === "ohne" ? true : undefined, onchange: () => { modus = v; konsole.textContent = ""; log(`# Modus: ${t}`, "k-hinweis"); neu(); zeichne(); } }), t)));
  neu(); zeichne();
  return werkzeugRahmen("Kapselungslabor", [marke("simulation"), marke("PA")], [
    cfg.auftraege ? el("ol", { class: "auftraege" }, cfg.auftraege.map(a => el("li", null, inline(a)))) : null,
    umschalter,
    el("div", { class: "raster-2" }, el("div", null, karte), el("div", null, objekt,
      el("h3", null, "Hauptprogramm"), el("div", null, knoepfe),
      el("div", { class: "knopfreihe" }, "Direkter Zugriff: ", attr, knopf("lesen", lesen, "btn btn-klein"), " = ", wert, knopf("schreiben", schreiben, "btn btn-klein"), knopf("Mimi neu erzeugen", () => { neu(); zeichne(); }, "btn btn-klein")),
      konsole)),
    el("p", { class: "klein" }, "Hinweis: In echtem Python wird __laune intern zu _Haustier__laune umbenannt (Name Mangling). Ein Zugriff über diesen Namen wäre möglich, ist aber ein bewusster Regelverstoß. Probiere es im Experiment E7 mit echtem Python aus."),
  ]);
}
