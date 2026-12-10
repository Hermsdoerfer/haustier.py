// Aufgabenformate mit Speicherung und lernförderlicher Rückmeldung.
// Automatische Bewertung nur bei eindeutig auswertbaren Formaten; offene Antworten werden selbst geprüft.
import { el, md, inline, marke, knopf, toast } from "../ui.js";
import { store } from "../store.js";
import { python } from "../python.js";
import { KOMPETENZEN, WISSEN } from "../content/wissen.js";
import { TESTS } from "../content/tests.js";
import { regelnFuerPython } from "../config.js";
import { erzeugeEditor } from "../editor.js";

export function antwort(id) { return store.stand.antworten[id]; }
function speichere(id, daten) {
  store.aendern(s => {
    const alt = s.antworten[id] || { versuche: 0 };
    const neu = { ...alt, ...daten, zeit: new Date().toISOString() };
    if (daten.abgegeben && !alt.abgegeben) neu.erstKorrekt = daten.korrekt;
    if (daten.abgegeben) neu.versuche = (alt.versuche || 0) + 1;
    s.antworten[id] = neu;
  });
}
const norm = (t) => String(t ?? "").replace(/\r/g, "").split("\n").map(z => z.replace(/\s+$/g, "").replace(/\s+/g, " ").trim()).filter(z => z.length).join("\n");

function naechsterSchritt(item) {
  return null; // Wissensspeicher entfällt; Nachlesen im Hefter
  const ids = new Set();
  for (const k of item.k || []) { const kk = KOMPETENZEN.find(x => x.id === k); if (kk) kk.wissen.forEach(w => ids.add(w)); }
  if (!ids.size) return null;
  return el("div", { class: "klein", style: { marginTop: "6px" } }, "Nächster sinnvoller Schritt: im Wissensspeicher nachlesen: ",
    [...ids].slice(0, 3).map((w, i) => { const e = WISSEN.find(x => x.id === w); return [i ? ", " : "", el("a", { href: "#/wissen/" + w }, e ? e.begriff : w)]; }));
}

export function renderAufgabe(item, ctx = {}) {
  if (item.t === "text") return md(item.md);
  if (item.t === "code") return codeBlock(item);
  const box = el("div", { class: "aufgabe art-" + (item.art || "pflicht"), id: "a-" + item.id });
  const meta = [item.afb ? "AFB " + item.afb : null, item.sozial || null].filter(Boolean).join(" · ");
  if (meta) box.appendChild(el("span", { class: "meta" }, meta));
  if (item.art && item.art !== "pflicht") box.appendChild(el("div", { class: "marken" }, marke(item.art)));
  if (item.frage) box.appendChild(el("div", { class: "frage" }, inline(item.frage)));
  const f = FORMATE[item.format];
  if (!f) { box.appendChild(el("p", null, "Unbekanntes Aufgabenformat.")); return box; }
  f(item, box, ctx);
  return box;
}

export function codeBlock(item) {
  const zeilen = String(item.code).split("\n");
  const pre = el("pre", { class: "code" }, zeilen.map((z, i) => [item.zeilennummern ? el("span", { class: "zn" }, String(i + 1)) : null, z, "\n"]));
  if (item.titel && zeilen.length > 16) return el("details", { class: "code-details", open: item.offen ? true : undefined }, el("summary", null, item.titel + " (" + zeilen.length + " Zeilen)"), pre);
  return el("div", null, item.titel ? el("div", { class: "klein" }, item.titel) : null, pre);
}

// Programm nur ausführen (ohne Eingabefeld): Die Vorhersage steht im Hefter.
export function ausfuehrBlock(item) {
  const aus = el("div");
  const knopfAus = knopf("In Python ausführen", async (e) => {
    e.target.disabled = true; aus.textContent = "";
    const kon = el("div", { class: "konsole" }); aus.appendChild(kon);
    kon.textContent = "Python wird gestartet …\n";
    let text = "";
    try {
      const r = await python.ausfuehren((item.kontext ? item.kontext + "\n\n" : "") + item.code, { onOut: (t) => { text += t; kon.textContent = text; } });
      if (!r.ok && r.fehler) kon.textContent = text + `\n${r.fehler.typ}: ${r.fehler.text}`;
    } catch (x) { kon.textContent = String(x.message || x); }
    e.target.disabled = false;
  }, "btn btn-primaer btn-klein");
  return el("div", { class: "aufgabe", id: item.id ? "a-" + item.id : undefined }, codeBlock({ code: item.code, zeilennummern: true }), el("div", { class: "knopfreihe" }, knopfAus), aus);
}

function rueck(art, inhalt) { return el("div", { class: "rueckmeldung " + art, role: "status" }, inhalt); }

const FORMATE = {
  mc(item, box) {
    const a = antwort(item.id) || {};
    const name = "mc-" + item.id;
    const opts = el("div", { class: "optionen", role: "radiogroup" }, item.optionen.map((o, i) =>
      el("label", null, el("input", { type: "radio", name, value: i, checked: a.wert === i ? true : undefined }), el("span", null, inline(o.t)))));
    const fb = el("div");
    const zeige = (wert) => {
      fb.textContent = "";
      const o = item.optionen[wert]; if (!o) return;
      fb.appendChild(rueck(o.ok ? "gut" : "falsch", [o.ok ? "Richtig. " : "Noch nicht. ", inline(o.fb || "")]));
      if (!o.ok) { const n = naechsterSchritt(item); if (n) fb.appendChild(n); }
    };
    box.append(opts, el("div", { class: "knopfreihe" }, knopf("Antwort prüfen", () => {
      const sel = opts.querySelector("input:checked"); if (!sel) return toast("Wähle zuerst eine Antwort.");
      const w = +sel.value; speichere(item.id, { wert: w, abgegeben: true, korrekt: !!item.optionen[w].ok }); zeige(w);
    }, "btn btn-primaer btn-klein")), fb);
    if (a.abgegeben) zeige(a.wert);
  },

  wf(item, box) {
    const a = antwort(item.id) || {};
    const labels = item.labels || ["richtig", "falsch"];
    const tab = el("table", { class: "t" }, el("tr", null, el("th", null, "Aussage"), el("th", null, labels[0]), el("th", null, labels[1])),
      item.aussagen.map((x, i) => el("tr", null, el("td", null, inline(x.t)),
        ...[true, false].map(v => el("td", { style: { textAlign: "center" } }, el("input", { type: "radio", name: `wf-${item.id}-${i}`, value: String(v), "aria-label": `${x.t}: ${v ? labels[0] : labels[1]}`, checked: a.wert && a.wert[i] === v ? true : undefined, style: { width: "20px", height: "20px" } }))))));
    const fb = el("div");
    const zeige = (w) => {
      fb.textContent = "";
      const fehler = item.aussagen.map((x, i) => w[i] === x.wahr ? null : x).filter(Boolean);
      fb.appendChild(rueck(fehler.length ? (fehler.length < item.aussagen.length ? "teil" : "falsch") : "gut",
        fehler.length ? [`${item.aussagen.length - fehler.length} von ${item.aussagen.length} richtig.`, el("ul", null, fehler.map(x => el("li", null, inline(x.t + ": " + x.fb))))] : "Alles richtig."));
      if (fehler.length) { const n = naechsterSchritt(item); if (n) fb.appendChild(n); }
    };
    box.append(tab, el("div", { class: "knopfreihe" }, knopf("Antworten prüfen", () => {
      const w = item.aussagen.map((_, i) => { const s = tab.querySelector(`input[name="wf-${item.id}-${i}"]:checked`); return s ? s.value === "true" : null; });
      if (w.some(x => x === null)) return toast("Beurteile zuerst alle Aussagen.");
      const ok = w.every((x, i) => x === item.aussagen[i].wahr);
      speichere(item.id, { wert: w, abgegeben: true, korrekt: ok }); zeige(w);
    }, "btn btn-primaer btn-klein")), fb);
    if (a.abgegeben) zeige(a.wert);
  },

  zuordnung(item, box) {
    const a = antwort(item.id) || {};
    const selects = item.links.map((l, i) => {
      const s = el("select", { "aria-label": "Zuordnung für " + l }, el("option", { value: "" }, "bitte wählen"), item.optionen.map((o, j) => el("option", { value: j, selected: a.wert && a.wert[i] === j ? true : undefined }, o)));
      return s;
    });
    box.appendChild(el("div", null, item.links.map((l, i) => el("div", { class: "zuordnung-zeile" }, el("div", null, item.code ? el("code", null, l) : inline(l)), selects[i]))));
    const fb = el("div");
    const zeige = (w) => {
      fb.textContent = "";
      const falsch = w.map((x, i) => x === item.loesung[i] ? null : i).filter(x => x !== null);
      selects.forEach((s, i) => { s.style.borderColor = falsch.includes(i) ? "var(--fehler)" : "var(--gut)"; });
      fb.appendChild(rueck(falsch.length ? "teil" : "gut", falsch.length ? `${w.length - falsch.length} von ${w.length} richtig. Rot markierte Zuordnungen nochmals prüfen.` : "Alle Zuordnungen sind richtig."));
      if (falsch.length) { const n = naechsterSchritt(item); if (n) fb.appendChild(n); }
    };
    box.append(el("div", { class: "knopfreihe" }, knopf("Zuordnung prüfen", () => {
      const w = selects.map(s => s.value === "" ? null : +s.value);
      if (w.some(x => x === null)) return toast("Ordne zuerst alles zu.");
      speichere(item.id, { wert: w, abgegeben: true, korrekt: w.every((x, i) => x === item.loesung[i]) }); zeige(w);
    }, "btn btn-primaer btn-klein")), fb);
    if (a.abgegeben) zeige(a.wert);
  },

  zahlen(item, box) {
    const a = antwort(item.id) || {};
    const felder = [];
    const tab = el("table", { class: "t zahlen-tab" }, el("tr", null, el("th", null, ""), item.spalten.map(s => el("th", null, s))),
      item.zeilen.map((z, i) => el("tr", null, el("td", null, el("code", null, z)), item.spalten.map((s, j) => {
        const inp = el("input", { type: "number", inputmode: "numeric", "aria-label": `${z}, ${s}`, value: a.wert && a.wert[i] && a.wert[i][j] !== null && a.wert[i][j] !== undefined ? a.wert[i][j] : "" });
        felder.push({ i, j, inp }); return el("td", null, inp);
      }))));
    if (item.vorhersage) box.appendChild(el("p", { class: "klein" }, "Vorhersage: Trage alle Werte ein. Erst nach dem Abgeben siehst du das Ergebnis."));
    box.appendChild(el("div", { style: { overflowX: "auto" } }, tab));
    const fb = el("div");
    const zeige = (w) => {
      fb.textContent = ""; let falsch = 0, ersteFalsche = null;
      for (const { i, j, inp } of felder) {
        const td = inp.parentElement; td.className = ""; const alt = td.querySelector(".soll"); if (alt) alt.remove();
        if (w[i][j] === item.loesung[i][j]) td.className = "ok";
        else { td.className = "nein"; falsch++; if (ersteFalsche === null) ersteFalsche = i; td.appendChild(el("span", { class: "soll" }, "richtig: " + item.loesung[i][j])); }
      }
      if (!falsch) fb.appendChild(rueck("gut", "Alle Werte stimmen."));
      else {
        fb.appendChild(rueck(falsch === felder.length ? "falsch" : "teil", [`${felder.length - falsch} von ${felder.length} Werten stimmen. `,
          `Die erste Abweichung steht in der Zeile ${item.zeilen[ersteFalsche]}. Prüfe, ob du die Werte der vorherigen Zeile als Ausgangspunkt genommen hast und ob die Methode wirklich diese Werte verändert.`]));
        const n = naechsterSchritt(item); if (n) fb.appendChild(n);
      }
    };
    box.append(el("div", { class: "knopfreihe" }, knopf(item.vorhersage ? "Vorhersage abgeben" : "Prüfen", () => {
      const w = item.zeilen.map((_, i) => item.spalten.map((_, j) => { const f = felder.find(x => x.i === i && x.j === j); return f.inp.value === "" ? null : Number(f.inp.value); }));
      if (w.flat().some(x => x === null)) return toast("Trage zuerst alle Werte ein.");
      const ok = w.every((z, i) => z.every((x, j) => x === item.loesung[i][j]));
      speichere(item.id, { wert: w, abgegeben: true, korrekt: ok }); zeige(w);
    }, "btn btn-primaer btn-klein")), fb);
    if (a.abgegeben) zeige(a.wert);
  },

  ausgabe(item, box) {
    const a = antwort(item.id) || {};
    if (item.code) box.appendChild(codeBlock({ code: item.code, titel: item.code.split("\n").length > 16 ? "Programm" : "", offen: true }));
    const ta = el("textarea", { "aria-label": "Erwartete Ausgabe", placeholder: "Erwartete Ausgabe, Zeile für Zeile", spellcheck: "false", style: { fontFamily: "var(--mono)" } }, a.wert || "");
    box.append(el("p", { class: "klein" }, "Vorhersage: Notiere die Ausgabe, bevor du sie überprüfst."), ta);
    const fb = el("div"); const aus = el("div");
    const zeige = (w) => {
      fb.textContent = "";
      const soll = norm(item.loesung).split("\n"), ist = norm(w).split("\n");
      const ok = norm(w) === norm(item.loesung);
      if (ok) fb.appendChild(rueck("gut", "Deine Vorhersage stimmt."));
      else {
        const nr = soll.findIndex((z, i) => z !== ist[i]);
        fb.appendChild(rueck("teil", [`Abweichung ab Zeile ${nr + 1} der Ausgabe. Erwartet wird:`, el("pre", { class: "code" }, item.loesung), "Vergleiche Schritt für Schritt: Welche Zeile des Programms erzeugt diese Ausgabe?"]));
        const n = naechsterSchritt(item); if (n) fb.appendChild(n);
      }
      if (item.ausfuehrbar) fb.appendChild(el("div", { class: "knopfreihe" }, knopf("In Python ausführen", async (e) => {
        e.target.disabled = true; aus.textContent = "";
        const kon = el("div", { class: "konsole" }); aus.appendChild(kon);
        kon.textContent = "Python wird gestartet …\n";
        let text = "";
        try {
          const r = await python.ausfuehren((item.kontext ? item.kontext + "\n\n" : "") + item.code, { onOut: (t) => { text += t; kon.textContent = text; } });
          if (!r.ok && r.fehler) kon.textContent = text + `\n${r.fehler.typ}: ${r.fehler.text}`;
        } catch (x) { kon.textContent = String(x.message || x); }
        e.target.disabled = false;
      }, "btn btn-klein")));
    };
    box.append(el("div", { class: "knopfreihe" }, knopf("Vorhersage abgeben", () => {
      if (!ta.value.trim()) return toast("Notiere zuerst deine Vorhersage.");
      speichere(item.id, { wert: ta.value, abgegeben: true, korrekt: norm(ta.value) === norm(item.loesung) }); zeige(ta.value);
    }, "btn btn-primaer btn-klein")), fb, aus);
    if (a.abgegeben) zeige(a.wert);
  },

  offen(item, box) {
    const a = antwort(item.id) || {};
    const ta = el("textarea", { "aria-label": item.frage }, a.wert || "");
    ta.addEventListener("input", () => speichere(item.id, { wert: ta.value }));
    box.appendChild(ta);
    const krit = el("div");
    const zeigeKriterien = () => {
      krit.textContent = "";
      const haken = (a2) => (antwort(item.id) || {}).selbstcheck || [];
      krit.appendChild(el("div", { class: "rueckmeldung info" }, el("div", null, el("strong", null, "Prüfe deine Antwort selbst. "), "Was enthält sie?"),
        el("div", { class: "kriterien" }, item.kriterien.map((k, i) => el("label", null, el("input", { type: "checkbox", checked: haken()[i] ? true : undefined, onchange: (e) => {
          const h = [...haken()]; h[i] = e.target.checked; speichere(item.id, { selbstcheck: h });
        } }), el("span", null, inline(k))))),
        el("div", { class: "klein" }, "Offene Antworten werden nicht automatisch bewertet. Besprich sie mit deinem Partner oder deiner Lehrkraft.")));
    };
    box.append(el("div", { class: "knopfreihe" }, knopf("Antwort speichern und prüfen", () => {
      if (!ta.value.trim()) return toast("Schreibe zuerst eine Antwort.");
      speichere(item.id, { wert: ta.value, abgegeben: true, korrekt: null }); zeigeKriterien(); toast("Gespeichert.");
    }, "btn btn-klein")), krit);
    if (a.abgegeben) zeigeKriterien();
  },

  code(item, box) {
    const a = antwort(item.id) || {};
    const ed = el("div");
    box.appendChild(ed);
    const editor = erzeugeEditor({ eltern: ed, code: a.wert || item.vorlage || "", hoehe: "150px", beiAenderung: (c) => speichere(item.id, { wert: c }) });
    const fb = el("div");
    box.append(el("div", { class: "knopfreihe" }, knopf("Mit Python prüfen", async (e) => {
      e.target.disabled = true; fb.textContent = ""; fb.appendChild(rueck("info", [el("span", { class: "ladeanzeige" }), " Python prüft …"]));
      let schueler = editor.code();
      let gesamt = schueler;
      if (item.einsetzen === "klasse") gesamt = item.kontext + "\n\n" + schueler.split("\n").map(z => "    " + z).join("\n") + "\n";
      try {
        const r = await python.testen(gesamt, TESTS[item.suite].code, regelnFuerPython());
        fb.textContent = "";
        if (r.ladefehler) { fb.appendChild(rueck("falsch", `Python meldet ${r.ladefehler.typ}: ${r.ladefehler.text}. Prüfe Einrückung und Doppelpunkte.`)); speichere(item.id, { wert: schueler, abgegeben: true, korrekt: false }); }
        else {
          const ok = r.ergebnisse.every(x => x.ok);
          speichere(item.id, { wert: schueler, abgegeben: true, korrekt: ok });
          fb.appendChild(rueck(ok ? "gut" : "teil", ok ? "Die geprüften Anforderungen sind erfüllt." : r.ergebnisse.filter(x => !x.ok).map(x => el("div", null, `Erwartet: ${x.erwartet} Tatsächlich: ${x.tatsaechlich}`))));
        }
      } catch (x) { fb.textContent = ""; fb.appendChild(rueck("falsch", String(x.message || x))); }
      e.target.disabled = false;
    }, "btn btn-primaer btn-klein")), fb);
    if (a.abgegeben) fb.appendChild(rueck(a.korrekt ? "gut" : "teil", a.korrekt ? "Zuletzt geprüft: Anforderungen erfüllt." : "Zuletzt geprüft: noch nicht alle Anforderungen erfüllt."));
  },

  selbst(item, box) {
    box.appendChild(el("div", { class: "frage" }, "Selbsteinschätzung: Wie sicher fühlst du dich?"));
    const stufen = ["unsicher", "eher sicher", "sicher"];
    box.appendChild(el("table", { class: "t selbst-tab" }, el("tr", null, el("th", null, "Ich kann …"), stufen.map(s => el("th", null, s))),
      item.k.map(k => { const kk = KOMPETENZEN.find(x => x.id === k);
        return el("tr", null, el("td", null, kk ? kk.text : k), [1, 2, 3].map(v => el("td", null, el("input", { type: "radio", name: `s-${item.id}-${k}`, "aria-label": `${kk ? kk.text : k}: ${stufen[v - 1]}`, checked: store.stand.selbst[k] === v ? true : undefined,
          onchange: () => store.aendern(s => { s.selbst[k] = v; s.antworten[item.id] = { ...(s.antworten[item.id] || {}), abgegeben: true, zeit: new Date().toISOString(), korrekt: null }; }) })))); })));
    box.appendChild(el("p", { class: "klein" }, "Deine Einschätzung erscheint in der Kompetenzübersicht neben den überprüften Ergebnissen."));
  },
};
