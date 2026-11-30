// Klassenübersicht für die Lehrkraft: liest mehrere exportierte Arbeitsstände ein und fasst sie zusammen.
// Alles geschieht lokal in diesem Browser. Die eingelesenen Dateien werden nicht gespeichert.
import { el, leeren, md, toast } from "../ui.js";
import { pruefeImport, herunterladen, zeitstempel } from "../store.js";
import { KAPITEL } from "../content/kapitel.js";
import { KOMPETENZEN } from "../content/wissen.js";
import { TESTS } from "../content/tests.js";
import { WERKSTATT } from "../content/werkstatt.js";
import { alleAufgaben, kompetenzAuswertung } from "./export.js";

const SUITE = { 2: "w2", 3: "w3", 4: "w4", 5: "w5" };

function leseDateien(files) {
  return Promise.all([...files].map(f => new Promise(res => {
    const r = new FileReader();
    r.onload = () => { try { const o = JSON.parse(String(r.result)); const fe = pruefeImport(o); res(fe.length ? { name: f.name, fehler: fe } : { name: f.name, s: o }); } catch (e) { res({ name: f.name, fehler: ["keine gültige JSON-Datei"] }); } };
    r.onerror = () => res({ name: f.name, fehler: ["nicht lesbar"] });
    r.readAsText(f, "utf-8");
  })));
}

function anzeigeName(datei) { return datei.replace(/\.json$/i, "").replace(/^haustier[_-]?/i, ""); }

function ticketStand(s, kap, art) {
  const items = alleAufgaben().filter(a => a.kapitel === kap && a.ticket === art && a.format !== "offen");
  let bearb = 0, richtig = 0;
  for (const a of items) { const x = s.antworten && s.antworten[a.id]; if (x && (x.abgegeben || x.wert)) { bearb++; if (x.korrekt === true) richtig++; } }
  return { gesamt: items.length, bearb, richtig };
}

function auswerten(liste) {
  const zeilen = liste.map(({ name, s }) => {
    const ms = KAPITEL.map(k => !!(s.meilensteine && s.meilensteine[k.nr] && s.meilensteine[k.nr].erreicht));
    const tests = KAPITEL.map(k => { const t = s.tests && s.tests[SUITE[k.nr]]; return t ? (t.ladefehler ? "nicht ladbar" : `${Number(t.bestanden) || 0}/${Number(t.gesamt) || 0}`) : ""; });
    const exit = KAPITEL.map(k => ticketStand(s, k.nr, "exit"));
    const hilfen = Object.keys(WERKSTATT).map(id => Math.max(0, Math.min(3, Number(s.hilfen && s.hilfen[id]) || 0)));
    const komp = kompetenzAuswertung(s);
    const d = s.letzteExportZeit ? new Date(s.letzteExportZeit) : null; const export_ = d && !isNaN(d) ? d.toLocaleString("de-DE") : "";
    return { name: anzeigeName(name), ms, tests, exit, hilfen, komp, export_ };
  });
  // Häufig nicht bestandene Tests
  const fehlTests = {};
  for (const { s } of liste) for (const [suite, t] of Object.entries(s.tests || {})) for (const e of t.ergebnisse || []) if (!e.ok) {
    const key = `${(TESTS[suite] || {}).titel || suite}: ${e.name}`; fehlTests[key] = (fehlTests[key] || 0) + 1;
  }
  // Kompetenzen mit Übungsbedarf
  const ueben = KOMPETENZEN.map(k => ({ k, n: zeilen.filter(z => { const a = z.komp.find(x => x.k.id === k.id); return a && a.ueben.length && !a.nachgewiesen.length; }).length }));
  return { zeilen, fehlTests: Object.entries(fehlTests).sort((a, b) => b[1] - a[1]), ueben };
}

function tabelleHTML(a) {
  const kopf = `<tr><th>Datei</th>${KAPITEL.map(k => `<th>M${k.nr}</th>`).join("")}${[2, 3, 4, 5].map(n => `<th>Tests K${n}</th>`).join("")}${KAPITEL.map(k => `<th>Exit K${k.nr}</th>`).join("")}${Object.keys(WERKSTATT).map(id => `<th>Hilfen ${id}</th>`).join("")}<th>letzter Export</th></tr>`;
  const zeilen = a.zeilen.map(z => `<tr><td>${esc(z.name)}</td>${z.ms.map(m => `<td>${m ? "ja" : ""}</td>`).join("")}${z.tests.slice(1).map(t => `<td>${esc(t)}</td>`).join("")}${z.exit.map(e => `<td>${e.bearb ? `${e.richtig}/${e.gesamt}` : ""}</td>`).join("")}${z.hilfen.map(h => `<td>${esc(h || "")}</td>`).join("")}<td>${esc(z.export_)}</td></tr>`).join("");
  return `<table>${kopf}${zeilen}</table>`;
}
function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

function csv(a) {
  const q = v => `"${String(v).replace(/"/g, '""')}"`;
  const kopf = ["Datei", ...KAPITEL.map(k => "Meilenstein " + k.nr), ...[2, 3, 4, 5].map(n => "Tests K" + n), ...KAPITEL.map(k => "Exit K" + k.nr + " richtig"), ...KAPITEL.map(k => "Exit K" + k.nr + " Aufgaben"), ...Object.keys(WERKSTATT).map(id => "Hilfestufe " + id), "letzter Export"];
  const zeilen = a.zeilen.map(z => [z.name, ...z.ms.map(m => m ? "ja" : "nein"), ...z.tests.slice(1).map(t => t ? "'" + t : ""), ...z.exit.map(e => e.bearb ? e.richtig : ""), ...z.exit.map(e => e.gesamt), ...z.hilfen, z.export_]);
  return "﻿" + [kopf, ...zeilen].map(r => r.map(q).join(";")).join("\r\n");
}

export function klassenSeite() {
  const ergebnis = el("div");
  const eingabe = el("input", { type: "file", accept: ".json,application/json", multiple: true, "aria-label": "Arbeitsstände auswählen" });
  eingabe.addEventListener("change", async () => {
    const gelesen = await leseDateien(eingabe.files || []);
    const ok = gelesen.filter(g => g.s), fehl = gelesen.filter(g => g.fehler);
    zeichne(ok, fehl);
  });
  function zeichne(ok, fehl) {
    leeren(ergebnis);
    if (fehl.length) ergebnis.append(el("div", { class: "hinweis warn" }, el("strong", null, "Nicht eingelesen: "), fehl.map(f => `${f.name} (${f.fehler.join(", ")})`).join("; ")));
    if (!ok.length) return;
    const a = auswerten(ok);
    const tab = el("div", { style: { overflowX: "auto" } }); tab.innerHTML = tabelleHTML(a).replace("<table>", '<table class="t">');
    ergebnis.append(
      el("h2", null, `${ok.length} Arbeitsstände`),
      el("p", { class: "klein" }, "M = Meilenstein erreicht. Tests = bestandene von allen Tests beim letzten Testlauf. Exit = richtig gelöste von automatisch prüfbaren Exit-Ticket-Aufgaben (offene Antworten zählen nicht). Hilfen = höchste geöffnete Hilfestufe je Werkstattauftrag (0 bis 3)."),
      tab,
      el("div", { class: "raster-2", style: { marginTop: "16px" } },
        el("div", { class: "abschnitt" }, el("h3", null, "Häufig nicht bestandene Tests"), a.fehlTests.length ? el("ul", null, a.fehlTests.slice(0, 10).map(([n, c]) => el("li", null, `${n}: ${c}-mal`))) : el("p", { class: "klein" }, "keine")),
        el("div", { class: "abschnitt" }, el("h3", null, "Kompetenzen mit Übungsbedarf"), el("p", { class: "klein" }, "Anzahl der Stände, in denen zu einer Kompetenz nur fehlerhafte und keine richtigen automatisch geprüften Ergebnisse vorliegen."), (a.ueben.some(u => u.n) ? el("ul", null, a.ueben.filter(u => u.n).map(u => el("li", null, `${u.k.id} ${u.k.text}: ${u.n}`))) : el("p", { class: "klein" }, "keine")))),
      el("div", { class: "knopfreihe", style: { marginTop: "14px" } },
        el("button", { class: "btn btn-klein", onclick: () => herunterladen(`Klassenuebersicht_${zeitstempel()}.csv`, csv(a), "text/csv") }, "Als CSV speichern (Excel, Numbers)"),
        el("button", { class: "btn btn-klein", onclick: () => window.print() }, "Drucken")));
    toast(`${ok.length} Arbeitsstände ausgewertet`);
  }
  return el("div", { class: "seite breit" },
    el("h1", null, "Klassenübersicht für die Lehrkraft"),
    md("Wähle mehrere exportierte Arbeitsstände (JSON) gleichzeitig aus, zum Beispiel alle Dateien aus dem LernSax-Abgabeordner. Die Auswertung geschieht nur in diesem Browser. Die Dateien werden **nicht gespeichert** und der eigene Arbeitsstand auf diesem Gerät bleibt unverändert."),
    md("Die Übersicht zeigt automatisch erfasste Daten. Offene Antworten sieht man in der Dokumentation, die Schülerinnen und Schüler unter „Sichern“ erzeugen. Modelle und Reflexionen stehen im Hefter."),
    el("div", { class: "abschnitt" }, el("label", null, el("strong", null, "Arbeitsstände auswählen: "), eingabe)),
    ergebnis);
}
