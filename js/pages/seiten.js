// Seiten: Start, Kapitel, Experimentierlabor, Modellierung, Wissensspeicher, Lernstand, Projektmappe, Sicherung, Info
import { el, leeren, md, inline, marke, knopf, toast, dialog, uhrzeit } from "../ui.js";
import { store, herunterladen, dateiWaehlen, zeitstempel } from "../store.js";
import { python } from "../python.js";
import { CONFIG } from "../config.js";
import { KAPITEL } from "../content/kapitel.js";
import { WISSEN, KOMPETENZEN } from "../content/wissen.js";
import { EXPERIMENTE, ABLAEUFE } from "../content/experimente.js";
import { WERKSTATT } from "../content/werkstatt.js";
import { TESTS } from "../content/tests.js";
import { renderAufgabe, codeBlock } from "../tools/aufgaben.js";
import { objektlabor, vorhersageTraining, rollenspiel, kapsellabor, klassenkarte, werkzeugRahmen } from "../tools/labore.js";
import { ablaufAnsicht } from "../tools/ablauf.js";
import { puzzleWerkzeug } from "../tools/puzzle.js";
import { sortieren, polymorph } from "../tools/vererbung.js";
import { modellWerkstatt, MODELLAUFGABEN, pruefeModell1, diagrammSVG } from "../tools/modell.js";
import { ideen, bewertung, projektplan, peer, meilensteinBlock, sicherungBlock, meilensteinStatus } from "../tools/projekt.js";
import { erzeugeEditor } from "../editor.js";
import { erzeugeKonsole, ausfuehrenMitKonsole } from "../tools/konsole.js";
import { regelnFuerPython } from "../config.js";
import { erzeugeDokumentation, erzeugeLehrkraftUebersicht, erzeugeLernblatt, kompetenzAuswertung } from "./export.js";

// ============================================================== Start
export function startSeite() {
  const s = store.stand;
  const letzte = KAPITEL.find(k => k.nr === s.nav.kapitel) || KAPITEL[0];
  const phase = letzte.phasen[s.nav.phase || 0] || letzte.phasen[0];
  const exportAlt = !s.letzteExportZeit || (Date.now() - new Date(s.letzteExportZeit).getTime() > 6 * 86400000);
  return el("div", { class: "seite" },
    el("div", { class: "start-kopf" }, el("h1", null, CONFIG.appName),
      el("p", { class: "lead" }, "In fünf Doppelstunden programmierst du ein Spiel mit einem virtuellen Haustier. Die App brauchst du zum Ausprobieren und Programmieren. Alles andere steht in deinem Hefter.")),
    el("div", { class: "weiter" }, el("div", null, el("div", { class: "klein", style: { color: "#C9D4EA" } }, Object.keys(s.antworten || {}).length ? "Zuletzt bearbeitet" : "Hier beginnst du"),
      el("strong", null, `Kapitel ${letzte.nr}: ${letzte.titel}`), el("div", null, `Phase: ${phase.titel}`)),
      el("a", { class: "btn", href: `#/kapitel/${letzte.nr}/${s.nav.phase || 0}` }, "Weiterarbeiten")),
    el("div", { class: "kapitelliste" }, KAPITEL.map(k => { const ms = (s.meilensteine[k.nr] || {}).erreicht;
      return el("a", { class: "kapitelkarte", href: `#/kapitel/${k.nr}` }, el("div", { class: "knr" }, `Doppelstunde ${k.nr}`), el("strong", null, k.titel), el("div", { class: "lf" }, k.leitfrage),
        el("div", { class: "ms " + (ms ? "ms-ok" : "ms-offen") }, ms ? "✓ Meilenstein erreicht" : "Meilenstein offen")); })),
    exportAlt ? el("div", { class: "abschnitt hinweis warn", style: { marginTop: "16px" } },
      el("p", null, `Letzter Export: ${uhrzeit(s.letzteExportZeit)}. Exportiere deinen Arbeitsstand am Ende jeder Stunde in deinen LernSax-Ordner.`),
      el("div", { class: "knopfreihe" }, el("a", { class: "btn btn-primaer btn-klein", href: "#/sicherung" }, "Jetzt sichern"))) : null);
}

// ============================================================== Kapitel
const WERKZEUGE = {
  objektlabor: (b) => objektlabor(b), vorhersage: (b) => vorhersageTraining(b), rollenspiel: (b) => rollenspiel(b), kapsellabor: (b) => kapsellabor(b),
  sortieren: () => sortieren(), polymorph: () => polymorph(), ideen: () => ideen(), bewertung: () => bewertung(), projektplan: () => projektplan(), peer: () => peer(),
  ablauf: (b) => ablaufAnsicht({ code: ABLAEUFE[b.beispiel].code, titel: "Ablauf-Visualisierung: " + ABLAEUFE[b.beispiel].titel }),
  puzzle: (b) => puzzleWerkzeug(b),
  experiment: (b) => { const e = EXPERIMENTE.find(x => x.id === b.id); const st = store.stand.experimente[e.id] || {};
    return werkzeugRahmen(`Experiment ${e.id}: ${e.titel}`, [marke("python"), marke("PA")], [el("p", null, inline(e.vorhersage)),
      el("div", { class: "knopfreihe" }, el("a", { class: "btn btn-primaer btn-klein", href: "#/labor/" + e.id }, "Im Experimentierlabor öffnen"), st.vorhersage ? el("span", { class: "klein" }, "Vorhersage notiert") : null)]); },
  werkstatt: (b) => { const w = WERKSTATT[b.id]; const t = store.stand.tests[w.suite];
    return werkzeugRahmen(`Projektwerkstatt: ${w.titel}`, [marke("projekt"), marke("pflicht")], [el("p", null, w.ziel),
      el("ol", { class: "auftraege" }, w.schritte.map(x => el("li", null, x))),
      el("div", { class: "knopfreihe" }, el("a", { class: "btn btn-primaer", href: "#/werkstatt?auftrag=" + b.id }, "In der Projektwerkstatt bearbeiten"),
        el("span", { class: "klein" }, t ? `Letzter Testlauf: ${t.bestanden} von ${t.gesamt} bestanden (${uhrzeit(t.zeit)})` : "Noch keine Tests ausgeführt"))]); },
  modell: (b) => { const a = MODELLAUFGABEN[b.aufgabe]; const st = b.aufgabe === "m1" ? pruefeModell1() : null;
    return werkzeugRahmen("Modellierungswerkstatt: " + a.titel, [marke("PA"), marke(b.art || "pflicht")], [md(b.text || a.text),
      st ? el("div", { class: "hinweis " + (st.ok ? "gut" : "") }, st.ok ? "Die Struktur deines Modells ist vollständig. Prüfe mit deinem Partner, ob es fachlich stimmt." : el("ul", null, st.gruende.map(g => el("li", null, g)))) : null,
      el("div", { class: "knopfreihe" }, el("a", { class: "btn btn-primaer", href: "#/modell?aufgabe=" + b.aufgabe }, "Modellierungswerkstatt öffnen"))]); },
};

function renderBlock(b, k) {
  if (b.t === "text") return md(b.md);
  if (b.t === "analog") return el("div", { class: "analog" }, el("div", { class: "marken" }, marke(b.art)), el("div", { class: "titel" }, b.titel), md(b.md), b.material ? el("div", { class: "material" }, "Material: " + b.material) : null);
  if (b.t === "aufgabe") return renderAufgabe(b);
  if (b.t === "basis" || b.t === "zusatz") return el("details", { class: "stufe" }, el("summary", null, lhMarke(b.t === "basis" ? "hint" : "debug"), b.titel), el("div", { class: "stufe-inhalt" }, b.inhalt.map(x => renderBlock(x, k))));
  if (b.t === "code") return codeBlock(b);
  if (b.t === "ticket") return el("div", { class: "ticket" }, el("div", { class: "ticket-kopf" }, el("strong", null, b.art === "entry" ? "Entry-Ticket" : "Exit-Ticket"),
    el("span", { class: "klein" }, b.art === "entry" ? "Wiederholung und Hinführung" : "Was habe ich heute gelernt?")), b.items.map(i => renderAufgabe(i)));
  if (b.t === "wissen") return el("div", { style: { margin: "10px 0" } }, el("div", { class: "klein" }, "Im Wissensspeicher:"), el("div", { class: "chips" }, b.ids.map(id => { const w = WISSEN.find(x => x.id === id); return el("a", { class: "chip", href: "#/wissen/" + id }, w ? w.begriff : id); })));
  if (b.t === "reflexion") return el("div", { class: "abschnitt" }, el("h3", null, "Kurz nachdenken"), el("p", { class: "klein" }, "Deine Antworten landen in deiner Projektmappe."),
    b.prompts.map(p => { const t = el("textarea", { "aria-label": p.frage }, store.stand.reflexion[p.id] || ""); t.addEventListener("input", () => store.aendern(s => { s.reflexion[p.id] = t.value; })); return el("label", { style: { display: "block", margin: "8px 0" } }, el("strong", null, p.frage), t); }));
  if (b.t === "meilenstein") return meilensteinBlock(k.nr);
  if (b.t === "sicherung") return sicherungBlock(b.dokumentation);
  if (b.t === "tool") {
    const f = WERKZEUGE[b.tool]; if (!f) return el("p", null, "Werkzeug fehlt: " + b.tool);
    const w = f(b);
    return w;
  }
  return el("p", null, "");
}

// Lernhandlungen als kurze Code-Marken (Pixelwerkstatt)
const LH = { challenge: ["?!", "Challenge"], predict: ["->", "Predict"], explore: ["~>", "Explore"], build: [">_", "Build"], debug: ["!!", "Debug"], check: ["[x]", "Check"], reflect: ["..", "Reflect"], hint: ["??", "Hint"], deep: ["++", "Deep Dive"] };
export function lhMarke(art) { const [z, n] = LH[art] || LH.build; return el("span", { class: "lh lh-" + art }, el("b", null, z), n); }
function lhVon(ph) {
  if (ph.lh) return ph.lh;
  if (/Ticket|Abschluss/.test(ph.titel)) return "check";
  if (ph.bloecke.some(b => b.t === "tool" && b.tool === "werkstatt")) return "build";
  return "explore";
}

export function kapitelSeite(nr, phaseNr) {
  const k = KAPITEL.find(x => x.nr === nr) || KAPITEL[0];
  const p = Math.max(0, Math.min(k.phasen.length - 1, isNaN(phaseNr) ? (store.stand.nav.kapitel === k.nr ? store.stand.nav.phase || 0 : 0) : phaseNr));
  store.aendern(s => { s.nav.kapitel = k.nr; s.nav.phase = p; const b = new Set(s.phasen[k.nr] || []); b.add(p); s.phasen[k.nr] = [...b]; });
  const ph = k.phasen[p];
  const besucht = new Set(store.stand.phasen[k.nr] || []);
  return el("div", { class: "seite" },
    el("div", { class: "kapitel-kopf" },
      el("div", { class: "ds-kopf" }, el("span", { class: "ds-nr" }, `DS ${k.nr}`), el("span", null, k.titel), el("span", { class: "ds-linie" })),
      el("div", { class: "leitfrage" }, lhMarke("challenge"), " ", k.leitfrage)),
    el("nav", { class: "schritte", "aria-label": "Schritte dieser Stunde" },
      k.phasen.map((x, i) => el("a", { href: `#/kapitel/${k.nr}/${i}`, class: (i === p ? "aktiv " : "") + (besucht.has(i) ? "besucht" : ""), "aria-current": i === p ? "step" : undefined, "aria-label": `Schritt ${i + 1}: ${x.titel}`, title: x.titel }, String(i + 1))),
      el("span", { class: "zaehler" }, `Schritt ${p + 1} von ${k.phasen.length}`)),
    lhMarke(lhVon(ph)),
    el("div", { class: "phase-kopf" }, el("h2", null, ph.titel), el("span", { class: "dauer" }, `ca. ${ph.min} min`)),
    el("div", { class: "phase-art" }, ph.art), ph.bloecke.map(b => renderBlock(b, k)),
    el("div", { class: "phasen-nav" },
      p > 0 ? el("a", { class: "btn", href: `#/kapitel/${k.nr}/${p - 1}` }, "← " + k.phasen[p - 1].titel) : (k.nr > 1 ? el("a", { class: "btn", href: `#/kapitel/${k.nr - 1}/${KAPITEL[k.nr - 2].phasen.length - 1}` }, "← Kapitel " + (k.nr - 1)) : el("span")),
      p < k.phasen.length - 1 ? el("a", { class: "btn btn-primaer", href: `#/kapitel/${k.nr}/${p + 1}` }, "Weiter: " + k.phasen[p + 1].titel + " →") : (k.nr < 5 ? el("a", { class: "btn btn-primaer", href: `#/kapitel/${k.nr + 1}/0` }, "Kapitel " + (k.nr + 1) + " →") : el("a", { class: "btn btn-primaer", href: "#/sicherung" }, "Zum Sichern →"))));
}

function ohneKarte(ph) {
  return el("div", { class: "ohne-ipad" },
    el("div", { class: "ohne-titel" }, "iPad zuklappen"),
    el("p", null, ph.was),
    ph.hefter ? el("p", { class: "ohne-hefter" }, "Weiter im ", el("strong", null, ph.hefter)) : null);
}

// ============================================================== Experimentierlabor
export function laborSeite(id) {
  const e = EXPERIMENTE.find(x => x.id === id);
  const liste = el("div", { class: "wissen-liste" }, [1, 2, 3, 4, 5].map(kap => { const xs = EXPERIMENTE.filter(x => x.kapitel === kap); if (!xs.length) return null;
    return [el("div", { class: "kap" }, "Kapitel " + kap), xs.map(x => el("a", { href: "#/labor/" + x.id, class: x.id === id ? "aktiv" : "" }, `${x.id} ${x.titel}`))]; }));
  if (!e) return el("div", { class: "seite" }, el("h1", null, "Experimentierlabor"),
    el("p", null, "Hier untersuchst du vorbereitete Python-Programme: vorhersagen, ausführen, untersuchen, verändern. Das Labor ist von deiner Projektwerkstatt getrennt; nichts hier verändert dein eigenes Programm."), liste);
  const st = store.stand.experimente[e.id] || {};
  const setze = (fn) => store.aendern(s => { s.experimente[e.id] = { ...(s.experimente[e.id] || {}) }; fn(s.experimente[e.id]); });
  const vorh = el("textarea", { "aria-label": "Vorhersage" }, st.vorhersage || "");
  const edBox = el("div");
  const kon = erzeugeKonsole({ hoehe: "220px" });
  const fb = el("div");
  let freigegeben = !!(st.vorhersage && st.vorhersage.trim()) || !!st.ohneVorhersage;
  const runBtn = knopf("▶ Ausführen", async () => { kon.leeren(); try { const r = await ausfuehrenMitKonsole(ed.code(), kon, { beiZeile: (z) => ed.markiere(z), dateiname: "beispiel.py", vorab: [] }); if (!r.ok && r.fehler && r.fehler.zeile) ed.markiere(r.fehler.zeile); } catch (x) { kon.schreiben(String(x.message || x), "k-fehler"); } }, "btn btn-primaer", { disabled: !freigegeben });
  vorh.addEventListener("input", () => { setze(x => { x.vorhersage = vorh.value; }); if (vorh.value.trim()) { freigegeben = true; runBtn.disabled = false; } });
  const ed = erzeugeEditor({ eltern: edBox, code: st.code ?? e.code, hoehe: "340px", beiAenderung: (c) => setze(x => { x.code = c; }) });
  const ablaufBox = el("div");
  const knoepfe = el("div", { class: "knopfreihe" }, runBtn, knopf("■ Stopp", () => python.stop(), "btn"),
    e.tests ? knopf("Tests ausführen", async () => {
      leeren(fb).appendChild(el("span", { class: "ladeanzeige" }));
      try { const r = await python.testen(ed.code(), TESTS[e.tests].code, regelnFuerPython()); leeren(fb);
        if (r.ladefehler) fb.appendChild(el("div", { class: "rueckmeldung falsch" }, `${r.ladefehler.typ}: ${r.ladefehler.text}`));
        else { const ok = r.ergebnisse.every(x => x.ok); store.aendern(s => { s.antworten["exp-" + e.id] = { abgegeben: true, korrekt: ok, zeit: new Date().toISOString() }; s.tests[e.tests] = { zeit: new Date().toISOString(), bestanden: r.ergebnisse.filter(x => x.ok).length, gesamt: r.ergebnisse.length, ergebnisse: r.ergebnisse.map(x => ({ name: x.name, ok: x.ok, konzept: x.konzept })) }; });
          fb.appendChild(el("ul", { class: "testliste", style: { border: "1px solid var(--linie)", borderRadius: "8px" } }, r.ergebnisse.map(x => el("li", null, el("div", { class: "tn" }, el("span", { class: x.ok ? "ok-zeichen" : "nein-zeichen" }, x.ok ? "✓" : "✗"), x.name), x.ok ? null : el("div", { class: "detail" }, `Erwartet: ${x.erwartet} · Tatsächlich: ${x.tatsaechlich}`, x.hinweis ? el("div", null, "Prüfe: " + x.hinweis) : null))))); }
      } catch (x) { leeren(fb).appendChild(el("div", { class: "rueckmeldung falsch" }, String(x.message || x))); }
    }, "btn") : null,
    e.ablauf ? knopf("Ablauf ansehen", () => { leeren(ablaufBox).appendChild(ablaufAnsicht({ code: ed.code(), titel: "Ablauf: " + e.titel, automatisch: true })); }, "btn") : null,
    knopf("Auf Ausgangszustand zurücksetzen", async () => { if (await dialog({ titel: "Beispiel zurücksetzen?", text: "Deine Änderungen an diesem Beispiel gehen verloren. Dein Projekt in der Werkstatt bleibt unverändert.", ok: "Zurücksetzen" })) { ed.setze(e.code); setze(x => { x.code = e.code; }); } }, "btn"));
  const kap = store.stand.nav.kapitel || e.kapitel;
  return el("div", { class: "seite" }, el("div", null,
      el("a", { class: "btn btn-klein", href: `#/kapitel/${kap}/${store.stand.nav.phase || 0}` }, "← zurück zum Kapitel"),
      el("h1", null, e.titel),
      el("p", { class: "klein" }, "Dieses Beispiel ist von deinem Projekt getrennt."),
      el("div", { class: "abschnitt" }, el("h3", null, "1. Vorhersagen"), el("p", null, inline(e.vorhersage)), vorh,
        !freigegeben ? el("div", { class: "klein" }, "Notiere zuerst deine Vorhersage. ", el("a", { href: "#", onclick: (x) => { x.preventDefault(); setze(y => { y.ohneVorhersage = true; }); freigegeben = true; runBtn.disabled = false; x.target.remove(); } }, "ohne Vorhersage fortfahren")) : null),
      el("div", { class: "abschnitt" }, el("h3", null, "2. Ausführen"), edBox, knoepfe, el("div", { style: { border: "1px solid var(--linie)", borderRadius: "8px", overflow: "hidden" } }, kon.el), fb, ablaufBox),
      el("div", { class: "abschnitt" }, el("h3", null, "3. Untersuchen"), e.untersuchen.slice(0, 2).map((q, i) => { const t = el("textarea", { "aria-label": q }, (store.stand.antworten[`${e.id}-u${i}`] || {}).wert || "");
        t.addEventListener("input", () => store.aendern(s => { s.antworten[`${e.id}-u${i}`] = { wert: t.value, abgegeben: !!t.value.trim(), korrekt: null, zeit: new Date().toISOString() }; }));
        return el("label", { style: { display: "block", margin: "8px 0" } }, el("strong", null, inline(q)), t); }),
        el("p", { class: "klein" }, "Vergleiche das Ergebnis mit deiner Vorhersage.")),
      e.veraendern ? el("div", { class: "abschnitt" }, el("h3", null, "4. Verändern"), el("p", null, inline(e.veraendern))) : null));
}

// ============================================================== Modellierung
export function modellSeite(params) {
  return el("div", { class: "seite" }, el("h1", null, "Modellierungswerkstatt"),
    el("p", null, "Erstelle Klassenkarten, Objektkarten, Zustandstabellen und Klassendiagramme. Die Übertragung in Python machst du selbst in der Projektwerkstatt."),
    el("div", { class: "knopfreihe" }, knopf("Modelle drucken oder als PDF sichern", () => window.print(), "btn btn-klein")),
    modellWerkstatt(params.get("aufgabe")));
}

// ============================================================== Wissensspeicher
function visualisierung(w) {
  const v = w.vis || {};
  if (v.typ === "klassenkarte") return klassenkarte("Haustier", ["name", "hunger", "energie", "laune"], ["fuettern()", "spielen()", "schlafen()", "zeit_vergeht()"]);
  if (v.typ === "objektkarten" || v.typ === "karten") return el("div", { class: "karten-reihe" }, v.typ === "karten" ? klassenkarte("Haustier", ["name", "hunger", "energie", "laune"], ["fuettern()", "spielen()", "…"]) : null,
    ...[["bello", "Bello", 0, 70, 65], ["mimi", "Mimi", 50, 40, 100]].map(([v2, n, h, e, l]) => el("div", { class: "karte" }, el("div", { class: "kk objekt" }, v2 + " : Haustier"), el("div", { class: "kt" }, `name = "${n}"`, el("br"), `hunger = ${h}`, el("br"), `energie = ${e}`, el("br"), `laune = ${l}`))));
  if (v.typ === "zustandstabelle") return el("table", { class: "t", style: { maxWidth: "420px" } }, el("tr", null, el("th", null, "Aufruf"), el("th", null, "hunger"), el("th", null, "energie"), el("th", null, "laune")),
    [["(neu)", 30, 70, 60], ["fuettern()", 0, 70, 65], ["spielen()", 10, 55, 85]].map(r => el("tr", null, r.map(x => el("td", null, String(x))))));
  if (v.typ === "kapselung") return klassenkarte("Haustier", ["+ name", "− __hunger", "− __energie", "− __laune"], ["+ get_laune()", "+ fuettern()", "…"]);
  if (v.typ === "diagramm") return diagrammSVG({ klassen: [{ id: "h", name: "Haustier", attribute: [{ name: "__hunger", sicht: "−" }, { name: "…", sicht: " " }], methoden: [{ name: "laut_geben()", sicht: "+" }, { name: "schlafen()", sicht: "+" }], oberklasse: null },
    { id: "k", name: "Katze", attribute: [], methoden: [{ name: "laut_geben()", sicht: "+" }, { name: "schlafen()", sicht: "+" }], oberklasse: "h" }, { id: "d", name: "Hund", attribute: [], methoden: [{ name: "laut_geben()", sicht: "+" }, { name: "spielen()", sicht: "+" }], oberklasse: "h" }] });
  if (v.typ === "ablauf") return el("details", null, el("summary", null, "Ablauf-Visualisierung öffnen"), ablaufAnsicht({ code: ABLAEUFE[v.beispiel].code, titel: ABLAEUFE[v.beispiel].titel }));
  return null;
}
export function wissenSeite(id) {
  if (id === "druck") return erzeugeLernblatt(true);
  const w = WISSEN.find(x => x.id === id) || WISSEN[0];
  const liste = el("nav", { class: "wissen-liste", "aria-label": "Begriffe" }, [1, 2, 3, 4, 5].map(k => [el("div", { class: "kap" }, "Kapitel " + k), WISSEN.filter(x => x.kapitel === k).map(x => el("a", { href: "#/wissen/" + x.id, class: x.id === w.id ? "aktiv" : "" }, x.begriff))]));
  return el("div", { class: "seite breit" }, el("div", { class: "wissen-raster" },
    el("div", null, el("h2", { style: { marginTop: 0 } }, "OOP-Wissensspeicher"), liste, el("div", { class: "knopfreihe" }, el("a", { class: "btn btn-klein", href: "#/wissen/druck" }, "Druckbares Lernblatt"))),
    el("article", null, el("div", { class: "klein" }, "Kapitel " + w.kapitel), el("h1", null, w.begriff),
      el("div", { class: "abschnitt" }, el("h3", null, "Definition"), md(w.definition)),
      el("div", { class: "raster-2" }, el("div", { class: "abschnitt" }, el("h3", null, "Beispiel aus dem Projekt"), md(w.beispiel)), el("div", { class: "abschnitt" }, el("h3", null, "In Python"), el("pre", { class: "code" }, w.python))),
      visualisierung(w) ? el("div", { class: "abschnitt" }, el("h3", null, "Darstellung"), visualisierung(w)) : null,
      el("div", { class: "abschnitt" }, el("h3", null, "Typische Fehlvorstellung"), md(w.fehl)),
      el("div", { class: "abschnitt" }, el("h3", null, "Prüfe dich"), md(w.frage), el("details", null, el("summary", null, "Antwort zeigen (erst selbst überlegen)"), md(w.antwort))),
      el("div", null, el("div", { class: "klein" }, "Verwandte Begriffe:"), el("div", { class: "chips" }, w.siehe.map(sid => { const x = WISSEN.find(y => y.id === sid); return x ? el("a", { class: "chip", href: "#/wissen/" + sid }, x.begriff) : null; }))))));
}

// ============================================================== Lernstand
export function lernstandSeite() {
  const ausw = kompetenzAuswertung();
  return el("div", { class: "seite" }, el("h1", null, "Persönliche Kompetenzübersicht"),
    el("p", null, "Die Übersicht trennt bewusst: Was du bearbeitet hast, was automatisch überprüft wurde und wie du dich selbst einschätzt. Automatische Prüfungen erfassen nur einen Ausschnitt; offene Antworten und Gespräche gehören ebenso dazu. Es gibt keine Prozentwerte und keine Noten."),
    el("div", { class: "knopfreihe" }, knopf("Übersicht für die Lehrkraft exportieren", () => erzeugeLehrkraftUebersicht(), "btn btn-klein"), el("a", { class: "btn btn-klein", href: "#/sicherung" }, "Sicherung")),
    ausw.map(a => el("div", { class: "kompetenz" },
      el("div", { class: "kopfzeile" }, el("strong", null, `${a.k.id}: ${a.k.text}`), el("span", { class: "klein" }, `Kapitel ${a.k.kapitel}` + (a.kennengelernt ? " · kennengelernt" : " · noch nicht bearbeitet"))),
      el("div", { class: "spalten" },
        el("div", null, el("h4", null, "Bearbeitet"), a.bearbeitet.length ? `${a.bearbeitet.length} Aufgabe(n)` : el("span", { class: "leer" }, "noch nichts")),
        el("div", null, el("h4", null, "Automatisch überprüft"), a.nachgewiesen.length ? el("ul", { style: { margin: 0, paddingLeft: "1.1rem" } }, a.nachgewiesen.slice(0, 4).map(x => el("li", null, x))) : el("span", { class: "leer" }, "noch kein Nachweis")),
        el("div", null, el("h4", null, "Weiter üben"), a.ueben.length ? el("ul", { style: { margin: 0, paddingLeft: "1.1rem" } }, a.ueben.slice(0, 4).map(x => el("li", null, x))) : el("span", { class: "leer" }, "nichts offen")),
        el("div", null, el("h4", null, "Selbsteinschätzung"), a.selbst ? [el("span", { class: "punkte", "aria-label": `${a.selbst} von 3` }, [1, 2, 3].map(i => el("i", { class: i <= a.selbst ? "voll" : "" }))), " ", ["unsicher", "eher sicher", "sicher"][a.selbst - 1]] : el("span", { class: "leer" }, "noch keine"))),
      a.hinweis ? el("div", { class: "hinweis " + (a.hinweisArt || ""), style: { marginBottom: 0 } }, a.hinweis) : null,
      el("div", { class: "chips", style: { marginTop: "8px" } }, a.k.wissen.map(id => { const w = WISSEN.find(x => x.id === id); return el("a", { class: "chip", href: "#/wissen/" + id }, w ? w.begriff : id); }),
        el("a", { class: "chip", href: `#/kapitel/${a.k.kapitel}` }, "Kapitel " + a.k.kapitel)))));
}

// ============================================================== Projektmappe
export function mappeSeite() {
  const s = store.stand;
  const feld = (key, label) => { const t = el("textarea", { "aria-label": label }, s.reflexion[key] || ""); t.addEventListener("input", () => store.aendern(x => { x.reflexion[key] = t.value; })); return el("label", { style: { display: "block", margin: "8px 0" } }, el("strong", null, label), t); };
  const prompts = KAPITEL.flatMap(k => k.phasen.flatMap(p => p.bloecke.filter(b => b.t === "reflexion").flatMap(b => b.prompts.map(x => ({ ...x, kap: k.nr })))));
  const notiz = el("textarea", { "aria-label": "Notizen", style: { minHeight: "120px" } }, s.notizen || ""); notiz.addEventListener("input", () => store.aendern(x => { x.notizen = notiz.value; }));
  return el("div", { class: "seite" }, el("h1", null, "Projektmappe"),
    el("p", null, "Dein persönlicher Projekt- und Erkenntnisspeicher über alle Kapitel."),
    el("div", { class: "knopfreihe" }, knopf("Dokumentation exportieren (druckbar)", () => erzeugeDokumentation(), "btn btn-primaer btn-klein"), el("a", { class: "btn btn-klein", href: "#/werkstatt" }, "Projektwerkstatt")),
    el("div", { class: "abschnitt" }, el("h2", null, "Aktuelles Programm"), s.projekt.code.trim() ? el("details", null, el("summary", null, `${s.projekt.code.split("\n").length} Zeilen, zuletzt geändert ${uhrzeit(s.projekt.geaendert)}`), el("pre", { class: "code" }, s.projekt.code)) : el("p", { class: "leer" }, "Noch kein Programm."),
      el("p", { class: "klein" }, `${s.versionen.length} gespeicherte Version(en); Meilenstein-Versionen: ${s.versionen.filter(v => v.typ === "meilenstein").map(v => v.name).join(", ") || "keine"}`)),
    el("div", { class: "abschnitt" }, el("h2", null, "Modelle"), el("div", { class: "diagramm-svg" }, diagrammSVG(s.modelle)), el("a", { class: "btn btn-klein", href: "#/modell" }, "Bearbeiten")),
    el("div", { class: "abschnitt" }, el("h2", null, "Testergebnisse"), Object.keys(s.tests).length ? el("table", { class: "t" }, el("tr", null, el("th", null, "Tests"), el("th", null, "Ergebnis"), el("th", null, "Zeit")),
      Object.entries(s.tests).map(([k, t]) => el("tr", null, el("td", null, (TESTS[k] || {}).titel || k), el("td", null, t.ladefehler ? "Programm nicht ladbar" : `${t.bestanden} von ${t.gesamt}`), el("td", null, uhrzeit(t.zeit))))) : el("p", { class: "leer" }, "Noch keine Tests ausgeführt.")),
    el("div", { class: "abschnitt" }, el("h2", null, "Erweiterungsideen und Entwurfsentscheidungen"),
      s.projektplan.idee ? md("**Idee:** " + s.projektplan.idee) : el("p", { class: "leer" }, "Noch keine Idee eingetragen (Kapitel 5)."),
      (s.projektplan.entscheidungen || []).filter(e => e.entscheidung).map(e => el("p", null, el("strong", null, e.entscheidung), ": " + (e.begruendung || "")))),
    el("div", { class: "abschnitt" }, el("h2", null, "Fachliche Erkenntnisse (Reflexionen)"), prompts.map(p => feld(p.id, `Kapitel ${p.kap}: ${p.frage}`))),
    el("div", { class: "abschnitt" }, el("h2", null, "Offene Fragen und nächste Schritte"), feld("offene-fragen", "Offene Fragen"), feld("naechste-schritte", "Meine nächsten Arbeitsschritte")),
    el("div", { class: "abschnitt" }, el("h2", null, "Freie Notizen"), el("p", { class: "klein" }, "Freiwillig."), notiz));
}

// ============================================================== Sicherung
export function sicherungSeite() {
  const s = store.stand;
  const st = store.status();
  const sicherungsListe = el("div", null, el("p", { class: "leer" }, "wird geladen …"));
  store.sicherungen().then(list => { leeren(sicherungsListe); if (!list.length) sicherungsListe.appendChild(el("p", { class: "leer" }, "Keine internen Sicherungen vorhanden."));
    list.forEach(x => sicherungsListe.appendChild(el("div", { class: "knopfreihe" }, el("span", null, `${uhrzeit(x.zeit)}: ${x.grund}`),
      knopf("Zurückholen", async () => { if (await dialog({ titel: "Sicherung zurückholen?", text: "Der aktuelle Arbeitsstand wird durch diese Sicherung ersetzt. Vorher wird der aktuelle Stand ebenfalls gesichert.", ok: "Zurückholen" })) { await store.sicherungLaden(x.id); toast("Sicherung zurückgeholt.", "gut"); location.hash = "#/start"; location.reload(); } }, "btn btn-klein")))); });
  const offline = el("span", { class: "klein" }, "wird geprüft …");
  pruefeOffline().then(t => { offline.textContent = t; });
  return el("div", { class: "seite" }, el("h1", null, "Sichern, Exportieren, Importieren"),
    el("div", { class: "abschnitt" }, el("h2", null, "Speicherstatus"),
      el("p", null, st.fehler ? st.fehler : `Automatisch gespeichert in diesem Browser (IndexedDB). Letzte Speicherung: ${uhrzeit(st.zeit)}.`),
      el("p", null, `Letzter Export: ${uhrzeit(s.letzteExportZeit)}.`),
      el("p", { class: "klein" }, "Es gibt keine automatische Synchronisation mit anderen Geräten oder der Lehrkraft. Zum Gerätewechsel exportierst du den Arbeitsstand und importierst ihn auf dem anderen Gerät."),
      el("div", { class: "knopfreihe" }, knopf("Jetzt speichern", async () => { await store.speichern(); toast("Gespeichert.", "gut"); }, "btn btn-klein")), el("p", { class: "klein" }, "Offline-Verfügbarkeit: ", offline)),
    el("div", { class: "abschnitt" }, el("h2", null, "Vollständiger Arbeitsstand"),
      el("p", null, "Enthält Programm, Versionen, Antworten, Modelle, Tests, Projektplan, Reflexionen und Notizen. Lege die Datei in deinem LernSax-Ordner ab."),
      el("div", { class: "knopfreihe" }, knopf("Arbeitsstand exportieren (JSON)", () => { herunterladen(`haustier_arbeitsstand_${zeitstempel()}.json`, store.exportJSON()); toast("Export erstellt.", "gut"); }, "btn btn-primaer"),
        knopf("Arbeitsstand importieren", async () => {
          const f = await dateiWaehlen(".json,application/json"); if (!f) return;
          if (!(await dialog({ titel: "Arbeitsstand importieren?", text: `„${f.name}“ ersetzt deinen aktuellen Arbeitsstand. Der aktuelle Stand wird vorher intern gesichert und kann hier unten zurückgeholt werden.`, ok: "Importieren" }))) return;
          const r = await store.importJSON(f.text);
          if (!r.ok) return dialog({ titel: "Import nicht möglich", text: r.fehler.join("\n\n"), abbrechen: null });
          toast("Import erfolgreich.", "gut"); location.hash = "#/start"; location.reload();
        }, "btn"))),
    el("div", { class: "abschnitt" }, el("h2", null, "Einzelne Exporte"),
      el("div", { class: "knopfreihe" },
        knopf("Programm als .py", () => herunterladen(`haustier_${zeitstempel()}.py`, s.projekt.code, "text/x-python"), "btn btn-klein"),
        el("a", { class: "btn btn-klein", href: "#/werkstatt" }, "Python-Datei importieren (in der Werkstatt)"),
        knopf("Lern- und Projektdokumentation (HTML, druckbar)", () => erzeugeDokumentation(), "btn btn-klein"),
        knopf("Lernstandsübersicht für die Lehrkraft", () => erzeugeLehrkraftUebersicht(), "btn btn-klein"),
        el("a", { class: "btn btn-klein", href: "#/wissen/druck" }, "OOP-Lernblatt"))),
    el("div", { class: "abschnitt" }, el("h2", null, "Interne Sicherungen"), el("p", { class: "klein" }, "Werden automatisch vor jedem Import und vor dem Zurücksetzen angelegt (die letzten zehn)."), sicherungsListe),
    el("div", { class: "abschnitt" }, el("h2", null, "Zurücksetzen"), el("p", null, "Löscht den gesamten Arbeitsstand in diesem Browser. Vorher wird eine interne Sicherung angelegt."),
      knopf("Alles zurücksetzen", async () => { if (await dialog({ titel: "Wirklich alles zurücksetzen?", text: "Exportiere vorher deinen Arbeitsstand. Der aktuelle Stand wird intern gesichert.", ok: "Zurücksetzen", gefahr: true })) { await store.allesLoeschen(); location.hash = "#/start"; location.reload(); } }, "btn btn-gefahr btn-klein"),
      knopf("Gerät freigeben: alles endgültig löschen", async () => { if (await dialog({ titel: "Alles endgültig löschen?", text: "Für gemeinsam genutzte Geräte: Arbeitsstand und alle internen Sicherungen werden gelöscht und lassen sich nicht zurückholen. Exportiere vorher deinen Arbeitsstand.", ok: "Endgültig löschen", gefahr: true })) { await store.endgueltigLoeschen(); location.hash = "#/start"; location.reload(); } }, "btn btn-gefahr btn-klein")));
}
export async function pruefeOffline() {
  try {
    if (!("caches" in window)) return "nicht unterstützt";
    const namen = await caches.keys(); const c = namen.find(n => n.startsWith("haustier-"));
    if (!c) return "noch nicht eingerichtet (Seite einmal mit Internet laden und neu öffnen)";
    const cache = await caches.open(c); const r = await fetch("./precache.json").catch(() => null);
    const liste = r && r.ok ? await r.json() : null;
    if (!liste) return "eingerichtet";
    let fehlt = 0; for (const u of liste.dateien) { if (!(await cache.match(new URL(u, location.href).href))) fehlt++; }
    return fehlt ? `${liste.dateien.length - fehlt} von ${liste.dateien.length} Dateien gespeichert` : "alle Dateien gespeichert, Nutzung ohne Internet möglich";
  } catch (e) { return "unbekannt"; }
}

// ============================================================== Info
export function infoSeite() {
  return el("div", { class: "seite" }, el("h1", null, "Hinweise zur Lernumgebung"),
    el("div", { class: "abschnitt" }, el("h2", null, "So arbeitest du"), md("- Die **Kapitel** führen durch die fünf Doppelstunden. Du kannst jederzeit vor- und zurückspringen.\n- In der **Projektwerkstatt** entsteht dein eigenes Programm. Es wird automatisch gespeichert und nie durch eine Musterlösung ersetzt.\n- Im **Experimentierlabor** untersuchst du vorbereitete Beispiele, ohne dein Projekt zu verändern.\n- Die **Modellierungswerkstatt** ist für Klassenkarten, Objektkarten, Zustandstabellen und Klassendiagramme.\n- Oben rechts wählst du die **Unterstützung**: Grundlagen zeigt Lernhilfen geöffnet an, Vertiefung zeigt zusätzliche Aufgaben geöffnet an. Alles bleibt in jeder Stufe erreichbar.\n- Am Ende jeder Doppelstunde: **Arbeitsstand exportieren** und im LernSax-Ordner ablegen.")),
    el("div", { class: "abschnitt" }, el("h2", null, "Python in der Lernumgebung"), md(`- Python 3.12 (Pyodide ${CONFIG.pyodideVersion}) läuft vollständig in deinem Browser. Es werden keine Programme an einen Server geschickt.\n- **input()** funktioniert direkt in der Konsole, wenn der Browser das erlaubt. Sonst trägst du die Eingaben vorab ein.\n- Starte dein Spiel unter \`if __name__ == "__main__":\`. Dann können die Tests dein Programm laden, ohne dass das Spiel startet.\n- **Stopp** bricht laufende Programme ab, z. B. Endlosschleifen.\n- Eigene Objekte zeigst du mit \`from lernumgebung import zeige\` und \`zeige(bello)\` grafisch an. Die Anzeige liest die echten Werte aus Python.`)),
    el("div", { class: "abschnitt" }, el("h2", null, "Datenschutz"), md("Es gibt keine Anmeldung, kein Tracking und keine Übertragung von Daten an Dritte. Alle Daten bleiben in diesem Browser, bis du sie selbst exportierst.")),
    technikStatus(),
    el("div", { class: "abschnitt" }, el("h2", null, "Grenzen"), md("- Daten im Browser können durch Löschen der Websitedaten verloren gehen. Exportiere regelmäßig.\n- Automatische Tests prüfen nur ausgewählte Eigenschaften. Sie sind kein Nachweis vollständigen Verständnisses.\n- Die Empfehlungen für Lernhilfen sind regelbasiert. Es gibt keine KI-Auswertung deines Lernprozesses.\n- Die Ablauf-Visualisierung ist kein vollständiger Debugger.")));
}

function technikStatus() {
  const zeilen = el("tbody");
  const zeile = (k, v) => zeilen.append(el("tr", null, el("th", { style: { width: "34%" } }, k), el("td", null, v)));
  zeile("Cross-Origin-Isolation", self.crossOriginIsolated ? "aktiv: input() direkt in der Konsole, sanfter Abbruch" : "nicht aktiv: Eingaben vorab eintragen, Stopp startet Python neu");
  zeile("Service Worker", navigator.serviceWorker && navigator.serviceWorker.controller ? "aktiv" : "nicht aktiv");
  const off = el("span", null, "wird geprüft …"); zeile("Offline-Dateien", off);
  pruefeOffline().then(t => { off.textContent = t; });
  const dauer = el("span", null, "wird geprüft …"); zeile("Dauerhafter Speicher", dauer);
  (navigator.storage && navigator.storage.persisted ? navigator.storage.persisted() : Promise.resolve(null))
    .then(p => { dauer.textContent = p === null ? "unbekannt" : p ? "vom Browser zugesichert" : "nicht zugesichert: regelmäßig exportieren"; }).catch(() => { dauer.textContent = "unbekannt"; });
  zeile("Als App gestartet", (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone ? "ja (Home-Bildschirm)" : "nein (im Browser)");
  zeile("Python", `Pyodide ${CONFIG.pyodideVersion} (Python 3.12)`);
  return el("div", { class: "abschnitt" }, el("h2", null, "Technischer Status dieses Geräts"), el("table", { class: "t" }, zeilen));
}
