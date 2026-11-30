// Kapitel 5: Ideen, Bewertungskriterien, Projektplan, Peer-Test. Meilensteine und Sicherung.
import { el, leeren, knopf, marke, toast, inline } from "../ui.js";
import { store } from "../store.js";
import { IDEEN } from "../content/werkstatt.js";
import { werkzeugRahmen } from "./labore.js";
import { pruefeModell1 } from "./modell.js";
import { TESTS } from "../content/tests.js";
import { KAPITEL } from "../content/kapitel.js";

const plan = () => store.stand.projektplan;
function feld(schluessel, label, mehrzeilig = true, hinweis = "") {
  const wert = plan()[schluessel] || "";
  const e = mehrzeilig ? el("textarea", { "aria-label": label }, wert) : el("input", { type: "text", value: wert, "aria-label": label, style: { width: "100%" } });
  e.addEventListener("input", () => store.aendern(s => { s.projektplan[schluessel] = e.value; }));
  return el("label", { style: { display: "block", margin: "10px 0" } }, el("strong", null, label), hinweis ? el("div", { class: "klein" }, hinweis) : null, e);
}

export function ideen() {
  const gewaehlt = new Set(plan().ideen || []);
  return werkzeugRahmen("Erweiterungsideen", [marke("projekt")], [
    el("p", null, "Wähle eine oder mehrere Ideen aus oder entwickle eine eigene. Jede Idee soll objektorientierte Konzepte sinnvoll nutzen."),
    el("table", { class: "t" }, el("tr", null, el("th", null, ""), el("th", null, "Idee"), el("th", null, "Anspruch"), el("th", null, "OOP-Konzepte")),
      IDEEN.map(i => el("tr", null, el("td", null, el("input", { type: "checkbox", checked: gewaehlt.has(i.id) ? true : undefined, "aria-label": i.titel, style: { width: "20px", height: "20px" },
        onchange: (e) => store.aendern(s => { const g = new Set(s.projektplan.ideen || []); e.target.checked ? g.add(i.id) : g.delete(i.id); s.projektplan.ideen = [...g]; }) })),
        el("td", null, el("strong", null, i.titel), el("div", { class: "klein" }, i.text)), el("td", null, i.stufe), el("td", null, i.oop)))),
  ]);
}

export const BEWERTUNG = [
  ["Planung", "Projektplan vollständig; Modell passt zur Erweiterung; mindestens zwei sinnvolle Testfälle mit erwartetem Ergebnis", 3],
  ["Funktion", "Programm läuft ohne Abbruch; die gewählten Erweiterungen funktionieren wie geplant", 4],
  ["OOP-Konzepte", "Vererbung bzw. Überschreiben korrekt eingesetzt; Kapselung eingehalten; neue Methoden in der passenden Klasse", 4],
  ["Lesbarkeit", "aussagekräftige Namen; kurze Kommentare an den Erweiterungen", 2],
  ["Testen", "eigene Testfälle durchgeführt und dokumentiert; Peer-Test berücksichtigt", 2],
];
export function bewertung() {
  const selbst = plan().selbstBE || {};
  return werkzeugRahmen("Bewertungskriterien (15 BE)", [marke("diagnose")], [
    el("p", { class: "klein" }, "Die Bewertung nimmt die Lehrkraft vor. Die Lernumgebung vergibt keine Noten. Nutze die Kriterien zur Planung und schätze dich am Ende selbst ein. Zusatz: Eine sinnvoll umgesetzte anspruchsvolle Erweiterung kann fehlende BE ausgleichen (höchstens 15 BE insgesamt)."),
    el("table", { class: "t" }, el("tr", null, el("th", null, "Kriterium"), el("th", null, "Beschreibung"), el("th", null, "BE"), el("th", null, "Selbsteinschätzung")),
      BEWERTUNG.map(([k, b, be]) => el("tr", null, el("td", null, el("strong", null, k)), el("td", null, b), el("td", null, String(be)),
        el("td", null, (() => { const i = el("input", { type: "number", min: 0, max: be, step: 0.5, value: selbst[k] ?? "", "aria-label": "Selbsteinschätzung " + k, style: { width: "70px" } });
          i.addEventListener("input", () => store.aendern(s => { s.projektplan.selbstBE = { ...(s.projektplan.selbstBE || {}), [k]: i.value === "" ? null : Number(i.value) }; })); return i; })())))),
  ]);
}

export function projektplan() {
  const box = el("div");
  const zeichne = () => {
    leeren(box);
    const p = plan();
    const testfaelle = p.testfaelle || [];
    const entscheidungen = p.entscheidungen || [];
    const aufgaben = p.aufgaben || [];
    box.append(
      feld("idee", "Meine Erweiterungsidee", true, "Was soll dein Spiel zusätzlich können?"),
      feld("ziel", "Ziel", true, "Woran erkennt man am Ende, dass die Erweiterung funktioniert?"),
      el("div", { class: "hinweis" }, "Modellierung: Zeichne die betroffenen Klassen in der ", el("a", { href: "#/modell" }, "Modellierungswerkstatt"), ". Markiere, was neu oder überschrieben ist."),
      feld("klassen", "Geplante Klassen und Methoden", true, "Welche Klassen änderst oder ergänzt du? Welche Methoden? Öffentlich oder privat?"),
      feld("erfolg", "Persönliche Erfolgskriterien", true, "Was willst du für dich erreichen? z. B. „Ich setze super() sinnvoll ein.“"),
      el("strong", null, "Aufgabenliste (optional)"),
      el("div", null, aufgaben.map((a, i) => el("div", { class: "eintrag", style: { display: "flex", gap: "6px", margin: "4px 0", alignItems: "center" } },
        el("input", { type: "checkbox", checked: a.erledigt ? true : undefined, style: { width: "20px", height: "20px" }, "aria-label": "erledigt", onchange: (e) => store.aendern(s => { s.projektplan.aufgaben[i].erledigt = e.target.checked; }) }),
        (() => { const t = el("input", { type: "text", value: a.text, style: { flex: 1 }, "aria-label": "Aufgabe" }); t.addEventListener("input", () => store.aendern(s => { s.projektplan.aufgaben[i].text = t.value; })); return t; })(),
        knopf("✕", () => { store.aendern(s => { s.projektplan.aufgaben.splice(i, 1); }); zeichne(); }, "mini", { "aria-label": "Aufgabe löschen" })))),
      knopf("+ Aufgabe", () => { store.aendern(s => { s.projektplan.aufgaben = [...(s.projektplan.aufgaben || []), { text: "", erledigt: false }]; }); zeichne(); }, "btn btn-klein"),
      el("h3", null, "Testfälle"),
      el("p", { class: "klein" }, "Plane mindestens zwei Testfälle, bevor du programmierst. Setze sie zusätzlich als Testfunktionen test_… in deinem Programm um."),
      el("table", { class: "t" }, el("tr", null, el("th", null, "Nr."), el("th", null, "Ausgangslage und Aktion"), el("th", null, "erwartetes Ergebnis"), el("th", null, "tatsächliches Ergebnis"), el("th", null, "")),
        testfaelle.map((t, i) => el("tr", null, el("td", null, "E" + (i + 1)), ...["aktion", "erwartet", "ergebnis"].map(f => el("td", null, (() => { const x = el("textarea", { style: { minHeight: "50px" }, "aria-label": f }, t[f] || ""); x.addEventListener("input", () => store.aendern(s => { s.projektplan.testfaelle[i][f] = x.value; })); return x; })())),
          el("td", null, knopf("✕", () => { store.aendern(s => { s.projektplan.testfaelle.splice(i, 1); }); zeichne(); }, "mini", { "aria-label": "Testfall löschen" }))))),
      knopf("+ Testfall", () => { store.aendern(s => { s.projektplan.testfaelle = [...(s.projektplan.testfaelle || []), { aktion: "", erwartet: "", ergebnis: "" }]; }); zeichne(); }, "btn btn-klein"),
      el("h3", null, "Entwurfsentscheidungen"),
      el("p", { class: "klein" }, "Halte wichtige Entscheidungen mit Begründung fest, z. B. „buersten() gehört in die Oberklasse, weil …“."),
      el("div", null, entscheidungen.map((e, i) => el("div", { style: { display: "grid", gridTemplateColumns: "1fr 1.4fr auto", gap: "6px", margin: "6px 0" } },
        ...["entscheidung", "begruendung"].map(f => { const x = el("textarea", { style: { minHeight: "50px" }, placeholder: f === "entscheidung" ? "Entscheidung" : "Begründung", "aria-label": f }, e[f] || ""); x.addEventListener("input", () => store.aendern(s => { s.projektplan.entscheidungen[i][f] = x.value; })); return x; }),
        knopf("✕", () => { store.aendern(s => { s.projektplan.entscheidungen.splice(i, 1); }); zeichne(); }, "mini", { "aria-label": "Entscheidung löschen" })))),
      knopf("+ Entscheidung", () => { store.aendern(s => { s.projektplan.entscheidungen = [...(s.projektplan.entscheidungen || []), { entscheidung: "", begruendung: "" }]; }); zeichne(); }, "btn btn-klein"),
    );
  };
  zeichne();
  return werkzeugRahmen("Projektplan", [marke("projekt"), marke("PA")], box);
}

export function peer() {
  const box = el("div");
  const p = () => store.stand.peer;
  const set = (k, v) => store.aendern(s => { s.peer[k] = v; });
  const zeichne = () => {
    leeren(box);
    const standard = [["S1", "Eine Woche spielen (sieben Aktionen)", "kein Programmabbruch"], ["S2", "Neue Erweiterung ausprobieren", "funktioniert wie im Projektplan beschrieben"], ["S3", "Dreimal hintereinander füttern", "Hunger bleibt bei 0"]];
    const eigene = (store.stand.projektplan.testfaelle || []).map((t, i) => ["E" + (i + 1), t.aktion || "(aus dem Projektplan)", t.erwartet || ""]);
    const zeilen = [...standard, ...eigene];
    const erg = p().ergebnisse || {};
    box.append(
      el("p", { class: "klein" }, "Diese Seite füllt die Testerin oder der Tester auf dem Gerät der Entwickler aus."),
      el("label", null, "Getestet von (Vorname genügt) ", (() => { const i = el("input", { type: "text", value: p().tester || "" }); i.addEventListener("input", () => set("tester", i.value)); return i; })()),
      el("table", { class: "t", style: { marginTop: "10px" } }, el("tr", null, el("th", null, "Nr."), el("th", null, "Testfall"), el("th", null, "erwartet"), el("th", null, "beobachtet"), el("th", null, "ok")),
        zeilen.map(([nr, fall, erw]) => el("tr", null, el("td", null, nr), el("td", null, fall), el("td", null, erw),
          el("td", null, (() => { const t = el("textarea", { style: { minHeight: "44px" }, "aria-label": "beobachtet " + nr }, (erg[nr] || {}).beobachtet || ""); t.addEventListener("input", () => store.aendern(s => { s.peer.ergebnisse = { ...(s.peer.ergebnisse || {}), [nr]: { ...((s.peer.ergebnisse || {})[nr] || {}), beobachtet: t.value } }; })); return t; })()),
          el("td", null, el("input", { type: "checkbox", style: { width: "20px", height: "20px" }, "aria-label": "ok " + nr, checked: (erg[nr] || {}).ok ? true : undefined, onchange: (e) => store.aendern(s => { s.peer.ergebnisse = { ...(s.peer.ergebnisse || {}), [nr]: { ...((s.peer.ergebnisse || {})[nr] || {}), ok: e.target.checked } }; }) }))))),
      el("div", { class: "raster-3", style: { marginTop: "12px" } }, [["stern1", "Stern 1: Das ist richtig gut gelungen …"], ["stern2", "Stern 2: Das hat mir als Nutzerin oder Nutzer gefallen …"], ["wunsch", "Wunsch: Das würde ich verbessern …"]].map(([k, l]) =>
        el("label", null, el("strong", null, l), (() => { const t = el("textarea", null, p()[k] || ""); t.addEventListener("input", () => set(k, t.value)); return t; })()))),
    );
  };
  zeichne();
  return werkzeugRahmen("Peer-Test", [marke("PA"), marke("diagnose")], box);
}

// ---------------------------------------------------------------- Meilensteine
export function meilensteinStatus(nr) {
  const s = store.stand;
  const suite = { 2: "w2", 3: "w3", 4: "w4", 5: "w5" }[nr];
  const kriterien = [];
  if (nr === 1) {
    const exit = KAPITEL[0].phasen.flatMap(p => p.bloecke).find(b => b.t === "ticket" && b.art === "exit");
    const ids = exit ? exit.items.filter(i => i.id).map(i => i.id) : [];
    const fertig = ids.filter(id => { const a = s.antworten[id]; return a && (a.abgegeben || a.wert); }).length;
    kriterien.push({ text: "Exit-Ticket bearbeitet", ok: ids.length > 0 && fertig === ids.length, detail: `${fertig} von ${ids.length} Aufgaben` });
  } else {
    const t = s.tests[suite];
    kriterien.push({ text: `Alle Tests „${TESTS[suite].titel}“ bestanden`, ok: !!(t && t.gesamt > 0 && t.bestanden === t.gesamt), detail: t ? `zuletzt ${t.bestanden} von ${t.gesamt}` : "noch nicht ausgeführt" });
  }
  return { ok: kriterien.every(k => k.ok), kriterien, erreicht: !!(s.meilensteine[nr] && s.meilensteine[nr].erreicht) };
}
export function meilensteinAktualisieren(nr) {
  const st = meilensteinStatus(nr);
  if (st.ok && !st.erreicht) {
    store.aendern(s => { s.meilensteine[nr] = { erreicht: true, zeit: new Date().toISOString() }; }, true);
    if (store.stand.projekt.code.trim()) store.version(`Meilenstein Kapitel ${nr}`, "meilenstein");
    toast(`Meilenstein Kapitel ${nr} erreicht. Eine Version deines Programms wurde gesichert.`, "gut");
  }
  return meilensteinStatus(nr);
}
export function meilensteinBlock(nr) {
  const k = KAPITEL.find(x => x.nr === nr);
  const box = el("div");
  const zeichne = () => {
    const st = meilensteinAktualisieren(nr);
    leeren(box).appendChild(el("div", { class: "hinweis " + (st.ok ? "gut" : "") },
      el("strong", null, `Projektmeilenstein Kapitel ${nr}`), el("div", null, k.meilenstein),
      el("ul", { class: "ohne-punkt" }, st.kriterien.map(c => el("li", null, el("span", { class: c.ok ? "ok-zeichen" : "nein-zeichen" }, c.ok ? "✓ " : "○ "), c.text, c.detail ? el("span", { class: "klein" }, " (" + c.detail + ")") : null))),
      el("div", { class: "knopfreihe" }, nr >= 2 ? el("a", { class: "btn btn-klein", href: `#/werkstatt` }, "Zur Projektwerkstatt") : null, knopf("Erneut prüfen", zeichne, "btn btn-klein"))));
  };
  zeichne();
  return box;
}
export function sicherungBlock(mitDoku) {
  return el("div", { class: "hinweis warn" },
    el("strong", null, "Arbeitsstand extern sichern"),
    el("p", null, "Exportiere deinen Arbeitsstand jetzt und lege die Datei in deinem LernSax-Ordner ab."),
    el("div", { class: "knopfreihe" }, el("a", { class: "btn btn-primaer", href: "#/sicherung" }, "Zur Sicherung (Export)"), mitDoku ? null : null));
}
