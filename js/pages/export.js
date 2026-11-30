// Auswertung des Lernstands und lesbare Exporte (Dokumentation, Lehrkraftübersicht, Lernblatt)
import { el } from "../ui.js";
import { store, herunterladen, zeitstempel } from "../store.js";
import { KAPITEL } from "../content/kapitel.js";
import { KOMPETENZEN, WISSEN } from "../content/wissen.js";
import { TESTS } from "../content/tests.js";
import { meilensteinStatus } from "../tools/projekt.js";

const KONZEPT_ZU_K = { "Klasse": "K1", "Objekt": "K1", "Konstruktor": "K5", "Methode": "K6", "Zustand": "K4", "Kapselung": "K7", "get-Methode": "K7", "gültiger Zustand": "K7", "Methode prüft Regeln": "K7",
  "Schnittstelle": "K8", "Vererbung": "K9", "Überschreiben": "K9", "super()": "K9", "Polymorphie": "K10", "Testen": "K11" };
const WERKZEUG_K = { k1rs: ["K4"], k1vt: ["K4"], k4sort: ["K9", "K12"], k4poly: ["K10"] };
const PUZZLE_K = { P1: ["K5"], P2: ["K6"], P3: ["K7"], P4: ["K9"], P5: ["K10"] };

export function alleAufgaben() {
  const out = [];
  for (const k of KAPITEL) for (const [pi, p] of k.phasen.entries()) for (const b of p.bloecke) {
    const items = b.t === "ticket" ? b.items.map(i => ({ ...i, ticket: b.art })) : [b];
    for (const i of items) if (i.t === "aufgabe" && i.format !== "selbst") out.push({ ...i, kapitel: k.nr, phase: pi, phaseTitel: p.titel });
  }
  return out;
}

export function kompetenzAuswertung(s = store.stand) {
  const aufgaben = alleAufgaben();
  return KOMPETENZEN.map(k => {
    const bearbeitet = [], nachgewiesen = [], ueben = [];
    for (const a of aufgaben.filter(x => (x.k || []).includes(k.id))) {
      const ant = s.antworten[a.id];
      if (!ant || !(ant.abgegeben || (ant.wert && String(ant.wert).trim()))) continue;
      bearbeitet.push(a.id);
      const label = `Kap. ${a.kapitel}: ${a.frage.slice(0, 60)}${a.frage.length > 60 ? " …" : ""}`;
      if (ant.korrekt === true) nachgewiesen.push(label);
      else if (ant.korrekt === false) ueben.push(label);
    }
    for (const [id, ks] of Object.entries(WERKZEUG_K)) if (ks.includes(k.id) && s.antworten[id]) { bearbeitet.push(id); if (s.antworten[id].korrekt === true) nachgewiesen.push({ k1rs: "Rollenspiel-Protokoll", k1vt: "Vorhersage-Training", k4sort: "Karten sortieren", k4poly: "Polymorphie-Vorhersage" }[id]); }
    for (const [id, ks] of Object.entries(PUZZLE_K)) if (ks.includes(k.id) && s.puzzles[id]) { bearbeitet.push(id); if (s.puzzles[id].geloest) nachgewiesen.push("Code-Puzzle " + id); }
    for (const [suite, t] of Object.entries(s.tests)) for (const e of t.ergebnisse || []) if (KONZEPT_ZU_K[e.konzept] === k.id) { if (e.ok) nachgewiesen.push("Test: " + e.name); else ueben.push("Test: " + e.name); }
    const kennengelernt = (s.phasen[k.kapitel] || []).length > 0;
    const selbst = s.selbst[k.id] || null;
    let hinweis = null, hinweisArt = "";
    if (selbst === 3 && ueben.length && !nachgewiesen.length) { hinweis = "Du schätzt dich sicher ein, die überprüften Aufgaben zeigen aber noch Lücken. Vergleiche deine Lösungen mit den Rückmeldungen."; hinweisArt = "warn"; }
    else if (selbst === 1 && nachgewiesen.length >= 2) { hinweis = "Du schätzt dich unsicher ein, hast aber bereits mehrere Aufgaben richtig gelöst. Erkläre das Konzept jemandem; das stärkt die Sicherheit."; }
    else if (ueben.length) { hinweis = "Empfehlung: Lies im Wissensspeicher nach und bearbeite die Lernhilfen (Grundlagen) des Kapitels " + k.kapitel + "."; }
    else if (!bearbeitet.length && kennengelernt) { hinweis = "Noch keine Aufgabe zu diesem Ziel bearbeitet."; }
    return { k, kennengelernt, bearbeitet: [...new Set(bearbeitet)], nachgewiesen: [...new Set(nachgewiesen)], ueben: [...new Set(ueben)], selbst, hinweis, hinweisArt };
  });
}

const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const STIL = `body{font-family:Calibri,Carlito,"Segoe UI",Arial,sans-serif;color:#1E2430;max-width:860px;margin:24px auto;padding:0 20px;line-height:1.45}
h1{color:#1F3864;font-size:22pt;border-bottom:2px solid #1F3864;padding-bottom:4px}h2{color:#1F3864;font-size:15pt;margin-top:22px}h3{color:#1F3864;font-size:12pt}
table{border-collapse:collapse;width:100%;font-size:10.5pt}th,td{border:1px solid #C9D2E3;padding:4px 7px;text-align:left;vertical-align:top}th{background:#E8EDF5;color:#1F3864}
pre{font-family:Consolas,Menlo,monospace;font-size:9.5pt;background:#F4F6FA;border:1px solid #D6DCE6;padding:8px;white-space:pre-wrap}.klein{font-size:9.5pt;color:#555}
@media print{body{margin:0}h2{page-break-after:avoid}pre{page-break-inside:avoid}}`;
function htmlDatei(titel, koerper) { return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>${esc(titel)}</title><style>${STIL}</style></head><body>${koerper}</body></html>`; }
function wertText(a, ant) {
  if (!ant) return "";
  const w = ant.wert;
  if (a.format === "mc") return a.optionen[w] ? a.optionen[w].t : "";
  if (a.format === "zuordnung") return (w || []).map((x, i) => `${a.links[i]} → ${a.optionen[x] ?? "?"}`).join("; ");
  if (a.format === "wf") return (w || []).map((x, i) => `${a.aussagen[i].t}: ${x ? (a.labels || ["richtig"])[0] : (a.labels || ["", "falsch"])[1]}`).join("; ");
  if (a.format === "zahlen") return (w || []).map((z, i) => `${a.zeilen[i]}: ${z.join(" | ")}`).join("; ");
  return String(w ?? "");
}
const status = (ant) => !ant || !ant.abgegeben ? "offen" : ant.korrekt === true ? "richtig (automatisch geprüft)" : ant.korrekt === false ? "noch nicht richtig (automatisch geprüft)" : "selbst geprüft";

export function erzeugeDokumentation() {
  const s = store.stand;
  const aufgaben = alleAufgaben();
  let h = `<h1>Lern- und Projektdokumentation: Mein virtuelles Haustier</h1><p class="klein">Erstellt am ${new Date().toLocaleString("de-DE")} aus der Lernumgebung.</p>`;
  h += `<h2>Projektmeilensteine</h2><table><tr><th>Kapitel</th><th>Meilenstein</th><th>Status</th></tr>${KAPITEL.map(k => { const m = meilensteinStatus(k.nr); return `<tr><td>${k.nr}</td><td>${esc(k.meilenstein)}</td><td>${m.erreicht || m.ok ? "erreicht" : "offen"}</td></tr>`; }).join("")}</table>`;
  h += `<h2>Mein Programm</h2><pre>${esc(s.projekt.code || "(leer)")}</pre>`;
  h += `<h2>Testergebnisse</h2>${Object.keys(s.tests).length ? `<table><tr><th>Tests</th><th>Ergebnis</th></tr>${Object.entries(s.tests).map(([k, t]) => `<tr><td>${esc((TESTS[k] || {}).titel || k)}</td><td>${t.ladefehler ? "Programm nicht ladbar" : `${Number(t.bestanden) || 0} von ${Number(t.gesamt) || 0}`}</td></tr>`).join("")}</table>` : "<p>keine</p>"}`;
  h += `<p class="klein">Automatische Tests prüfen ausgewählte Programmeigenschaften; sie sind kein vollständiger Nachweis fachlichen Verständnisses.</p>`;
  const m = s.modelle;
  h += `<h2>Modelle</h2>${m.klassen.map(k => `<h3>Klasse ${esc(k.name)}${k.oberklasse ? " (erbt von " + esc((m.klassen.find(x => x.id === k.oberklasse) || {}).name) + ")" : ""}</h3><p>Attribute: ${k.attribute.filter(a => a.name).map(a => esc(a.sicht + " " + a.name)).join(", ") || "keine"}<br>Methoden: ${k.methoden.filter(a => a.name).map(a => esc(a.sicht + " " + a.name)).join(", ") || "keine"}</p>`).join("") || "<p>keine</p>"}`;
  h += m.objekte.map(o => `<p>Objektkarte <u>${esc(o.name)} : ${esc(o.klasse)}</u>: ${o.werte.map(w => esc(w.attr + " = " + w.wert)).join(", ")}</p>`).join("");
  const p = s.projektplan;
  if (p.idee) h += `<h2>Projektplan</h2><p><b>Idee:</b> ${esc(p.idee)}</p><p><b>Ziel:</b> ${esc(p.ziel)}</p><p><b>Klassen und Methoden:</b> ${esc(p.klassen)}</p><p><b>Erfolgskriterien:</b> ${esc(p.erfolg)}</p>` +
    `<h3>Testfälle</h3><table><tr><th>Nr.</th><th>Aktion</th><th>erwartet</th><th>Ergebnis</th></tr>${(p.testfaelle || []).map((t, i) => `<tr><td>E${i + 1}</td><td>${esc(t.aktion)}</td><td>${esc(t.erwartet)}</td><td>${esc(t.ergebnis)}</td></tr>`).join("")}</table>` +
    `<h3>Entwurfsentscheidungen</h3>${(p.entscheidungen || []).map(e => `<p><b>${esc(e.entscheidung)}</b>: ${esc(e.begruendung)}</p>`).join("")}`;
  if (s.peer.stern1 || s.peer.wunsch) h += `<h2>Peer-Test</h2><p>Getestet von: ${esc(s.peer.tester)}</p><p>Stern 1: ${esc(s.peer.stern1)}<br>Stern 2: ${esc(s.peer.stern2)}<br>Wunsch: ${esc(s.peer.wunsch)}</p>`;
  h += `<h2>Reflexionen</h2>${KAPITEL.flatMap(k => k.phasen.flatMap(ph => ph.bloecke.filter(b => b.t === "reflexion").flatMap(b => b.prompts))).map(q => `<p><b>${esc(q.frage)}</b><br>${esc(s.reflexion[q.id] || "")}</p>`).join("")}`;
  h += `<p><b>Offene Fragen:</b> ${esc(s.reflexion["offene-fragen"] || "")}</p><p><b>Nächste Schritte:</b> ${esc(s.reflexion["naechste-schritte"] || "")}</p>`;
  h += `<h2>Aufgaben und Tickets</h2>`;
  for (const k of KAPITEL) {
    const as = aufgaben.filter(a => a.kapitel === k.nr);
    h += `<h3>Kapitel ${k.nr}: ${esc(k.titel)}</h3><table><tr><th>Aufgabe</th><th>Antwort</th><th>Status</th></tr>${as.map(a => { const ant = s.antworten[a.id]; return `<tr><td>${a.ticket ? (a.ticket === "entry" ? "Entry: " : "Exit: ") : ""}${esc(a.frage)}</td><td>${esc(wertText(a, ant))}</td><td>${status(ant)}</td></tr>`; }).join("")}</table>`;
  }
  if (s.notizen) h += `<h2>Notizen</h2><pre>${esc(s.notizen)}</pre>`;
  herunterladen(`haustier_dokumentation_${zeitstempel()}.html`, htmlDatei("Lern- und Projektdokumentation", h), "text/html");
}

export function erzeugeLehrkraftUebersicht() {
  const s = store.stand;
  const ausw = kompetenzAuswertung();
  const aufgaben = alleAufgaben().filter(a => a.ticket);
  let h = `<h1>Lernstandsübersicht für die Lehrkraft</h1><p class="klein">Export vom ${new Date().toLocaleString("de-DE")}. Name bitte beim Abgeben im Dateinamen oder hier ergänzen: ______________________</p>`;
  h += `<h2>Meilensteine und Tests</h2><table><tr><th>Kapitel</th><th>Meilenstein</th><th>Letzter Testlauf</th></tr>${KAPITEL.map(k => { const t = s.tests[{ 2: "w2", 3: "w3", 4: "w4", 5: "w5" }[k.nr]]; return `<tr><td>${k.nr}</td><td>${(s.meilensteine[k.nr] || {}).erreicht ? "erreicht" : "offen"}</td><td>${t ? (t.ladefehler ? "nicht ladbar" : (Number(t.bestanden) || 0) + " von " + (Number(t.gesamt) || 0)) : "nicht ausgeführt"}</td></tr>`; }).join("")}</table>`;
  h += `<h2>Kompetenzen</h2><table><tr><th>Kompetenz</th><th>bearbeitet</th><th>automatisch überprüft richtig</th><th>weiter üben</th><th>Selbsteinschätzung</th></tr>${ausw.map(a => `<tr><td>${esc(a.k.id + " " + a.k.text)}</td><td>${a.bearbeitet.length}</td><td>${a.nachgewiesen.length}</td><td>${a.ueben.length}</td><td>${a.selbst ? ["unsicher", "eher sicher", "sicher"][a.selbst - 1] : ""}</td></tr>`).join("")}</table>`;
  h += `<h2>Entry- und Exit-Tickets</h2><table><tr><th>Kap.</th><th>Ticket</th><th>Aufgabe</th><th>Antwort</th><th>Status</th></tr>${aufgaben.map(a => { const ant = s.antworten[a.id]; return `<tr><td>${a.kapitel}</td><td>${a.ticket}</td><td>${esc(a.frage.slice(0, 90))}</td><td>${esc(wertText(a, ant)).slice(0, 400)}</td><td>${status(ant)}</td></tr>`; }).join("")}</table>`;
  h += `<p class="klein">Hinweis: Die Übersicht enthält keine Noten. Automatische Prüfungen erfassen nur auswertbare Formate; offene Antworten sind ungeprüft wiedergegeben.</p>`;
  herunterladen(`haustier_lernstand_${zeitstempel()}.html`, htmlDatei("Lernstandsübersicht", h), "text/html");
  const csv = ["Kompetenz;bearbeitet;ueberprueft_richtig;weiter_ueben;selbst", ...ausw.map(a => `${a.k.id};${a.bearbeitet.length};${a.nachgewiesen.length};${a.ueben.length};${a.selbst || ""}`)].join("\n");
  setTimeout(() => herunterladen(`haustier_lernstand_${zeitstempel()}.csv`, "﻿" + csv, "text/csv"), 600);
}

export function erzeugeLernblatt(alsSeite) {
  const zeilen = WISSEN.map(w => `<tr><td><b>${esc(w.begriff)}</b></td><td>${esc(w.definition).replace(/`([^`]+)`/g, "<code>$1</code>")}</td><td><pre style="margin:0">${esc(w.python)}</pre></td></tr>`).join("");
  const h = `<h1>OOP-Übersicht: Mein virtuelles Haustier</h1><table><tr><th>Begriff</th><th>Bedeutung</th><th>Python</th></tr>${zeilen}</table>`;
  if (!alsSeite) return h;
  const box = el("div", { class: "seite" });
  box.appendChild(el("div", { class: "knopfreihe" }, el("button", { class: "btn btn-primaer btn-klein", onclick: () => window.print() }, "Drucken oder als PDF sichern"),
    el("button", { class: "btn btn-klein", onclick: () => herunterladen("OOP_Lernblatt.html", htmlDatei("OOP-Lernblatt", h), "text/html") }, "Als HTML-Datei speichern"), el("a", { class: "btn btn-klein", href: "#/wissen" }, "zurück")));
  box.appendChild(el("h1", null, "OOP-Übersicht"));
  box.appendChild(el("table", { class: "t" }, el("tr", null, el("th", null, "Begriff"), el("th", null, "Bedeutung"), el("th", null, "Python")),
    WISSEN.map(w => el("tr", null, el("td", null, el("strong", null, w.begriff)), el("td", null, w.definition.replace(/`/g, "")), el("td", null, el("pre", { class: "code", style: { margin: 0, fontSize: ".78rem" } }, w.python))))));
  return box;
}
