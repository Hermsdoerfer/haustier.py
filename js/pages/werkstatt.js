// Persönliche Projektwerkstatt: eigenes Python-Projekt über alle Kapitel
import { el, leeren, knopf, toast, dialog, uhrzeit, marke } from "../ui.js";
import { store, herunterladen, dateiWaehlen, zeitstempel } from "../store.js";
import { python } from "../python.js";
import { erzeugeEditor } from "../editor.js";
import { erzeugeKonsole, ausfuehrenMitKonsole } from "../tools/konsole.js";
import { WERKSTATT } from "../content/werkstatt.js";
import { TESTS } from "../content/tests.js";
import { WISSEN } from "../content/wissen.js";
import { STARTGERUEST, SPIELSCHLEIFE, BAUSTEIN_ZEIT } from "../content/code.js";
import { regelnFuerPython } from "../config.js";
import { meilensteinAktualisieren } from "../tools/projekt.js";
import { ablaufAnsicht } from "../tools/ablauf.js";
import { tierSVG } from "../tools/tier.js";

// Zeilenvergleich (LCS)
export function zeilenDiff(a, b) {
  const x = a.split("\n"), y = b.split("\n");
  const n = x.length, m = y.length;
  if (n * m > 400000) return [{ art: "info", text: "Die Programme sind zu lang für einen Vergleich." }];
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) { if (x[i] === y[j]) { out.push({ art: "gleich", text: x[i] }); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) { out.push({ art: "weg", text: x[i++] }); } else { out.push({ art: "neu", text: y[j++] }); } }
  while (i < n) out.push({ art: "weg", text: x[i++] }); while (j < m) out.push({ art: "neu", text: y[j++] });
  return out;
}
export function diffAnsicht(alt, neu, titelAlt, titelNeu) {
  const d = zeilenDiff(alt, neu);
  const plus = d.filter(z => z.art === "neu").length, minus = d.filter(z => z.art === "weg").length;
  return el("div", null, el("p", { class: "klein" }, `Vergleich „${titelAlt}“ mit „${titelNeu}“: ${plus} Zeile(n) hinzugekommen, ${minus} Zeile(n) entfernt.`),
    el("pre", { class: "code", style: { maxHeight: "50vh" } }, d.map(z => el("div", { style: { background: z.art === "neu" ? "#EDF7F0" : z.art === "weg" ? "#FCEFEF" : "transparent" } },
      (z.art === "neu" ? "+ " : z.art === "weg" ? "− " : "  ") + z.text))));
}

export function werkstattSeite(params) {
  const s = store.stand;
  const auftragsWahl = params.get("auftrag") || s.nav.werkstattAuftrag || ({ 1: "w2", 2: "w2", 3: "w3", 4: "w4", 5: "w5" }[s.nav.kapitel] || "w2");
  let auftrag = WERKSTATT[auftragsWahl] ? auftragsWahl : "w2";
  store.aendern(x => { x.nav.werkstattAuftrag = auftrag; });

  const wurzel = el("div", { class: "werkstatt" });
  const seitenpanel = el("aside", { class: "seitenpanel", "aria-label": "Auftrag und Hilfen" });
  const mitte = el("div", { class: "mitte" });
  wurzel.append(seitenpanel, mitte);

  // ---------- Editor ----------
  const kopfzeile = el("div", { class: "ws-leiste" });
  const edHuelle = el("div", { style: { display: "contents" } });
  mitte.append(kopfzeile, edHuelle);
  const editor = erzeugeEditor({ eltern: edHuelle, code: s.projekt.code, beiAenderung: (c) => { store.setzeCode(c); if (editor) editor.markiere(null); } });
  const sichern = () => { if (editor.code() !== store.stand.projekt.code) store.setzeCode(editor.code()); };

  // ---------- unterer Bereich ----------
  const unten = el("div", { class: "unten" });
  const reiter = el("div", { class: "reiter", role: "tablist" });
  const inhalt = el("div", { class: "reiter-inhalt" });
  unten.append(reiter, inhalt);
  mitte.appendChild(unten);
  const kon = erzeugeKonsole();
  const testBox = el("div"); const objektBox = el("div", { style: { padding: "10px" } }); const ablaufBox = el("div", { style: { padding: "6px 10px" } });
  const tabs = { konsole: ["Konsole", kon.el], tests: ["Testergebnisse", testBox], objekte: ["Objekte", objektBox], ablauf: ["Ablauf", ablaufBox] };
  let aktiv = "konsole";
  const sichtbar = new Set(["konsole", "tests"]);
  const zeigeTab = (t) => { aktiv = t; sichtbar.add(t); leeren(reiter); leeren(inhalt); for (const [k, [n]] of Object.entries(tabs)) if (sichtbar.has(k)) reiter.appendChild(el("button", { class: k === t ? "aktiv" : "", role: "tab", "aria-selected": String(k === t), onclick: () => zeigeTab(k) }, n)); inhalt.appendChild(tabs[t][1]); };
  zeigeTab("konsole");
  objektBox.appendChild(el("p", { class: "leer" }, "Nach dem Ausführen kannst du hier die Objekte deines Programms untersuchen. Mit lernumgebung.zeige(objekt) kannst du Objekte auch gezielt anzeigen."));

  // ---------- Eingaben vorab (ohne SharedArrayBuffer) ----------
  const vorabFeld = el("textarea", { placeholder: "Eingaben für input(), eine pro Zeile", "aria-label": "Eingaben vorab", style: { minHeight: "60px", fontFamily: "var(--mono)" } }, s.nav.vorab || "");
  vorabFeld.addEventListener("input", () => store.aendern(x => { x.nav.vorab = vorabFeld.value; }));
  const vorabBox = el("details", { class: "klein" }, el("summary", null, "Eingaben vorab eintragen"), el("p", null, "In diesem Browser kann input() nicht direkt nach einer Eingabe fragen. Trage die Eingaben deshalb hier vorab ein; sie werden der Reihe nach verwendet."), vorabFeld);

  // ---------- Werkzeugleiste ----------
  const runBtn = knopf("▶ Ausführen", () => ausfuehren(), "btn btn-primaer");
  const stopBtn = knopf("■ Stopp", () => python.stop(), "btn", { disabled: true });
  const suiteWahl = el("select", { "aria-label": "Testauswahl" }, Object.entries(WERKSTATT).map(([id, w]) => el("option", { value: w.suite, selected: id === auftrag ? true : undefined }, "Tests " + TESTS[w.suite].titel.split(":")[0])));
  const testBtn = knopf("Tests ausführen", () => testen(), "btn");
  const mehr = el("select", { "aria-label": "Weitere Funktionen", class: "btn", style: { minHeight: "44px" } },
    el("option", { value: "" }, "Weitere Funktionen …"), el("option", { value: "ablauf" }, "Ablauf ansehen (Schritt für Schritt)"), el("option", { value: "objekte" }, "Objekte untersuchen"),
    el("option", { value: "sichern" }, "Sicherungspunkt anlegen"), el("option", { value: "export" }, "Als .py-Datei exportieren"), el("option", { value: "import" }, "Python-Datei importieren"),
    el("option", { value: "geruest" }, "Notfall: Konstruktor und fuettern() einfügen (nur bei leerem Programm)"), el("option", { value: "zeit" }, "Baustein: zeit_vergeht() am Cursor einfügen"), el("option", { value: "schleife" }, "Baustein: Spielschleife einfügen"), el("option", { value: "seite" }, "Seitenleiste ein- oder ausblenden"),
    el("option", { value: "neustart" }, "Python neu starten"));
  mehr.addEventListener("change", () => { const v = mehr.value; mehr.value = ""; aktion(v); });
  kopfzeile.append(runBtn, stopBtn, suiteWahl, testBtn, mehr, el("span", { class: "klein", id: "ws-py" }));
  const pyInfo = kopfzeile.querySelector("#ws-py");
  const ab = python.beobachte((i) => {
    pyInfo.textContent = i.zustand === "laden" ? "Python lädt …" : i.zustand === "fehler" ? "Python nicht verfügbar" : "";
    const laeuft = i.zustand === "laeuft";
    runBtn.disabled = laeuft || i.zustand === "laden"; testBtn.disabled = laeuft || i.zustand === "laden"; stopBtn.disabled = !laeuft;
    if (i.zustand === "bereit" && !i.echteEingabe && !vorabBox.isConnected) kopfzeile.after(vorabBox);
  });
  python.start().catch(() => {});

  const vorab = () => python.echteEingabe ? [] : vorabFeld.value.split("\n").filter((z, i, a) => z.length || i < a.length - 1);
  async function ausfuehren() {
    sichern(); zeigeTab("konsole"); kon.leeren();
    const visuals = [];
    try {
      const r = await ausfuehrenMitKonsole(editor.code(), kon, { vorab: vorab(), beiZeile: (z) => editor.markiere(z), onVisual: (d) => { visuals.push(d); zeigeVisual(d); } });
      if (!r.ok && r.fehler && r.fehler.zeile) editor.markiere(r.fehler.zeile);
    } catch (e) { kon.schreiben(String(e.message || e) + "\n", "k-fehler"); }
  }
  function zeigeVisual(d) {
    leeren(objektBox);
    objektBox.appendChild(el("div", { class: "klein" }, el("strong", null, "lernumgebung.zeige()"), d.titel ? " · " + d.titel : "", " (Werte aus der echten Ausführung)"));
    objektBox.appendChild(objektKarten(d.objekte));
  }
  function objektKarten(objekte) {
    if (!objekte || !objekte.length) return el("p", { class: "leer" }, "Keine Objekte eigener Klassen gefunden. Objekte werden angezeigt, wenn sie in einer Variablen oder Liste des Hauptprogramms gespeichert sind.");
    return el("div", { class: "karten-reihe" }, objekte.map(o => {
      const zahlen = ["hunger", "energie", "laune"].every(a => typeof o[a] === "number");
      return el("div", { class: "objekt-block", style: { width: "240px" } },
        zahlen ? el("div", { class: "tierbild" }, tierSVG({ klasse: o.klasse, hunger: o.hunger, energie: o.energie, laune: o.laune, groesse: 64 })) : null,
        el("div", { class: "karte", style: { minWidth: 0 } }, el("div", { class: "kk objekt" }, `${o.variable || o.name || "objekt"} : ${o.klasse}`),
          el("div", { class: "kt" }, Object.entries(o.attribute).map(([k, v]) => el("div", null, `${k} = ${v.wert}`, v.privat ? el("span", { class: "klein" }, " (privat)") : null)))),
        o.oberklassen.length ? el("div", { class: "klein" }, "erbt von: " + o.oberklassen.join(", ")) : null);
    }));
  }

  async function testen() {
    sichern(); zeigeTab("tests"); leeren(testBox).appendChild(el("p", { style: { padding: "10px" } }, el("span", { class: "ladeanzeige" }), " Tests laufen in einem eigenen Durchlauf …"));
    const suite = suiteWahl.value;
    let r;
    try { r = await python.testen(editor.code(), TESTS[suite].code, regelnFuerPython()); } catch (e) { leeren(testBox).appendChild(el("div", { class: "hinweis fehler" }, String(e.message || e))); return; }
    // automatische Zwischensicherung, wenn sich der Code seit der letzten automatischen Version geändert hat
    const letzteAuto = store.stand.versionen.find(v => v.typ === "auto");
    if (store.stand.projekt.code.trim() && (!letzteAuto || letzteAuto.code !== store.stand.projekt.code)) store.version("automatisch beim Testen", "auto");
    leeren(testBox);
    if (r.ladefehler) {
      testBox.appendChild(el("div", { class: "hinweis fehler", style: { margin: "10px" } }, el("strong", null, "Dein Programm konnte für die Tests nicht geladen werden. "),
        `${r.ladefehler.typ}: ${r.ladefehler.text}`, r.ladefehler.zeile ? ` (Zeile ${r.ladefehler.zeile})` : ""));
      if (r.ladefehler.zeile) editor.markiere(r.ladefehler.zeile);
      store.aendern(x => { x.tests[suite] = { zeit: new Date().toISOString(), bestanden: 0, gesamt: 0, ladefehler: true, ergebnisse: [] }; });
      return;
    }
    const best = r.ergebnisse.filter(e => e.ok).length;
    store.aendern(x => { x.tests[suite] = { zeit: new Date().toISOString(), bestanden: best, gesamt: r.ergebnisse.length, ergebnisse: r.ergebnisse.map(e => ({ name: e.name, ok: e.ok, konzept: e.konzept })) }; });
    const kap = Object.values(WERKSTATT).find(w => w.suite === suite);
    if (kap) meilensteinAktualisieren(kap.kapitel);
    testBox.append(
      el("div", { style: { padding: "10px 12px", borderBottom: "1px solid var(--linie)" } }, el("strong", null, `${best} von ${r.ergebnisse.length} Tests bestanden`), " · ", TESTS[suite].titel,
        el("div", { class: "klein" }, "Tests prüfen ausgewählte Eigenschaften deines Programms durch Ausführung. Bestandene Tests sind kein vollständiger Nachweis deines Verständnisses.")),
      el("ul", { class: "testliste" }, r.ergebnisse.map(e => el("li", null,
        el("div", { class: "tn" }, el("span", { class: e.ok ? "ok-zeichen" : "nein-zeichen" }, e.ok ? "✓" : "✗"), e.name),
        e.ok ? null : el("div", { class: "detail" },
          el("div", null, el("strong", null, "Erwartet: "), e.erwartet), el("div", null, el("strong", null, "Tatsächlich: "), e.tatsaechlich),
          e.hinweis ? el("div", null, el("strong", null, "Prüfe: "), e.hinweis) : null,
          el("div", { class: "knopfreihe" }, e.zeile ? knopf(`Zeile ${e.zeile} anzeigen`, () => editor.markiere(e.zeile), "btn btn-klein") : null,
            null))))),
      best < r.ergebnisse.length ? el("div", { class: "hinweis", style: { margin: "10px" } }, "Nächster Schritt: Bearbeite zuerst den obersten nicht bestandenen Test. Wenn du nicht weiterkommst, nutze die nächste Hilfestufe im Reiter „Hilfen“.") :
        el("div", { class: "hinweis gut", style: { margin: "10px" } }, "Alle Tests bestanden. Erkläre einer Partnerin oder einem Partner, wie dein Programm die Anforderungen erfüllt."));
  }

  async function aktion(v) {
    if (v === "ablauf") { sichern(); zeigeTab("ablauf"); leeren(ablaufBox).appendChild(ablaufAnsicht({ code: editor.code(), titel: "Ablauf deines Programms", dateiname: "haustier.py", automatisch: true })); }
    if (v === "objekte") {
      zeigeTab("objekte"); leeren(objektBox).appendChild(el("p", null, el("span", { class: "ladeanzeige" }), " Objekte werden gelesen …"));
      try { const r = await python.untersuchen(); leeren(objektBox).append(el("div", { class: "klein" }, "Objekte nach der letzten Ausführung (echte Werte aus Python):"), objektKarten(Array.isArray(r) ? r : [])); }
      catch (e) { leeren(objektBox).appendChild(el("p", null, String(e.message || e))); }
    }
    if (v === "sichern") { const n = await dialog({ titel: "Sicherungspunkt anlegen", text: "Gib dem Sicherungspunkt einen Namen, z. B. „vor der Kapselung“.", eingabe: "", ok: "Anlegen" }); if (n !== false) { sichern(); store.version(String(n).trim() || "Sicherungspunkt", "manuell"); toast("Sicherungspunkt angelegt.", "gut"); zeichneSeite(); } }
    if (v === "export") { sichern(); herunterladen(`haustier_${zeitstempel()}.py`, editor.code(), "text/x-python"); }
    if (v === "import") {
      const f = await dateiWaehlen(".py,.txt,text/x-python,text/plain"); if (!f) return;
      if (!(await dialog({ titel: "Python-Datei importieren?", text: `„${f.name}“ ersetzt dein aktuelles Programm. Dein bisheriger Stand wird vorher als Version gesichert.`, ok: "Importieren" }))) return;
      sichern(); store.version("vor dem Import von " + f.name, "vor-import"); editor.setze(f.text); store.setzeCode(f.text); toast("Datei importiert.", "gut"); zeichneSeite();
    }
    if (v === "geruest") {
      if (editor.code().trim()) return dialog({ titel: "Programm ist nicht leer", text: "Der Notfall-Baustein wird nur in ein leeres Programm eingefügt, damit nichts überschrieben wird. Lege bei Bedarf eine neue Datei über Export und Leeren an.", abbrechen: null });
      editor.setze(STARTGERUEST); store.setzeCode(STARTGERUEST);
    }
    if (v === "zeit") {
      if (/def\s+zeit_vergeht\s*\(/.test(editor.code())) return dialog({ titel: "Schon vorhanden", text: "Dein Programm enthält bereits eine Methode zeit_vergeht().", abbrechen: null });
      editor.einfuegenAmCursor("\n" + BAUSTEIN_ZEIT); toast("zeit_vergeht() am Cursor eingefügt. Steht die Methode eingerückt in der Klasse?");
    }
    if (v === "schleife") { editor.einfuegenAmCursor("\n\n" + SPIELSCHLEIFE + "\n"); toast("Spielschleife am Cursor eingefügt. Passe sie an dein Programm an."); }
    if (v === "seite") wurzel.classList.toggle("ohne-seite");
    if (v === "neustart") { await python.neustart("Python wurde neu gestartet."); toast("Python neu gestartet."); }
  }

  // ---------- Seitenpanel ----------
  const panelReiter = ["Auftrag", "Hilfen", "Versionen"];
  let panelAktiv = "Auftrag";
  function zeichneSeite() {
    leeren(seitenpanel);
    const w = WERKSTATT[auftrag];
    seitenpanel.appendChild(el("div", { class: "reiter" }, panelReiter.map(r => el("button", { class: r === panelAktiv ? "aktiv" : "", onclick: () => { panelAktiv = r; zeichneSeite(); } }, r))));
    const teil = (...k) => el("div", { class: "panel-teil" }, ...k);
    if (panelAktiv === "Auftrag") {
      const wahl = el("select", { "aria-label": "Auftrag wählen", style: { width: "100%" } }, Object.entries(WERKSTATT).map(([id, x]) => el("option", { value: id, selected: id === auftrag ? true : undefined }, `Kapitel ${x.kapitel}: ${x.titel}`)));
      wahl.addEventListener("change", () => { auftrag = wahl.value; suiteWahl.value = WERKSTATT[auftrag].suite; store.aendern(x => { x.nav.werkstattAuftrag = auftrag; }); zeichneSeite(); });
      const erledigt = store.stand.antworten["ws-" + auftrag] || {};
      seitenpanel.append(teil(wahl), teil(el("div", { class: "marken" }, marke("projekt"), marke("pflicht")), el("strong", null, w.titel), el("p", null, w.ziel)),
        ...(w.schritte.length ? [teil(el("strong", null, "Arbeitsschritte"), el("div", { class: "kriterien" }, w.schritte.map((x, i) => el("label", null,
          el("input", { type: "checkbox", checked: (erledigt.schritte || [])[i] ? true : undefined, onchange: (e) => store.aendern(st => { const a = st.antworten["ws-" + auftrag] || {}; const sch = [...(a.schritte || [])]; sch[i] = e.target.checked; st.antworten["ws-" + auftrag] = { ...a, schritte: sch }; }) }), el("span", null, x)))))] : []),
        teil(el("div", { class: "klein" }, "Gespeichert wird automatisch. Dein Code wird nie durch eine Musterlösung ersetzt."),
          null));
    }
    if (panelAktiv === "Hilfen") {
      const stufe = store.stand.hilfen[auftrag] || 0;
      const namen = ["Denkimpuls", "Erklärung", "Teilhilfe"];
      const t = store.stand.tests[w.suite];
      const empfehlung = t && t.gesamt && t.bestanden < t.gesamt ? `Deine letzten Tests: ${t.bestanden} von ${t.gesamt} bestanden. ` + (stufe < namen.length ? `Empfehlung: Lies als Nächstes „${namen[stufe]}“.` : "Sprich mit deiner Partnerin, deinem Partner oder der Lehrkraft.") : "Nutze Hilfen erst, wenn du selbst nicht weiterkommst. Jede Stufe verrät etwas mehr.";
      seitenpanel.append(teil(el("p", { class: "klein" }, empfehlung),
        el("ol", { class: "hilfestufen" }, namen.map((n, i) => el("li", null, el("strong", null, n),
          i < stufe ? el("div", { class: "hilfe-text" + (w.hilfen[i].includes("\n    ") || w.hilfen[i].includes("def ") ? " code-artig" : "") }, w.hilfen[i]) :
            i === stufe ? el("div", null, knopf("anzeigen", () => { store.aendern(st => { st.hilfen[auftrag] = stufe + 1; }); zeichneSeite(); }, "btn btn-klein")) : el("div", { class: "klein" }, "erst nach der vorherigen Stufe")))),
        el("details", { class: "panel-teil" }, el("summary", null, "Häufige Fehler"), el("ul", null,
          el("li", null, "self fehlt als Parameter oder vor einem Attribut"), el("li", null, "Einrückung: Methode steht außerhalb der Klasse"),
          el("li", null, "privates Attribut von außen oder in einer Unterklasse direkt benutzt"), el("li", null, "Hauptprogramm benutzt ein Attribut, das es nicht mehr gibt (zum Beispiel bello.hunger nach der Kapselung)")))));
    }
    if (panelAktiv === "Versionen") {
      const vs = store.stand.versionen;
      const typName = { manuell: "Sicherungspunkt", meilenstein: "Meilenstein", auto: "automatisch", "vor-import": "vor Import", "vor-wiederherstellung": "vor Wiederherstellung" };
      seitenpanel.append(teil(knopf("Sicherungspunkt anlegen", () => aktion("sichern"), "btn btn-primaer btn-klein"),
        el("p", { class: "klein" }, "Beim Wiederherstellen wird dein aktueller Stand vorher automatisch gesichert.")),
        ...(vs.length ? vs.map(v => teil(el("strong", null, v.name), el("div", { class: "klein" }, `${typName[v.typ] || v.typ} · ${uhrzeit(v.zeit)} · ${v.code.split("\n").length} Zeilen`),
          el("div", { class: "knopfreihe" },
            knopf("Vergleichen", () => dialog({ titel: "Versionsvergleich", inhalt: diffAnsicht(v.code, editor.code(), v.name, "aktueller Stand"), abbrechen: null, ok: "Schließen" }), "btn btn-klein"),
            knopf("Wiederherstellen", async () => {
              if (!(await dialog({ titel: "Version wiederherstellen?", text: `Dein Programm wird durch „${v.name}“ ersetzt. Der aktuelle Stand wird vorher als Version gesichert.`, ok: "Wiederherstellen" }))) return;
              sichern(); store.wiederherstellen(v.id); editor.setze(store.stand.projekt.code); toast("Version wiederhergestellt.", "gut"); zeichneSeite();
            }, "btn btn-klein")))) : [teil(el("p", { class: "leer" }, "Noch keine Versionen."))]));
    }

  }
  zeichneSeite();
  return { el: wurzel, aufraeumen: () => { sichern(); ab(); } };
}
