// Code-Puzzles mit Einrückung. Bedienung: Antippen, Pfeiltasten-Knöpfe, Tastatur oder Ziehen.
import { el, leeren, knopf, marke, toast, inline } from "../ui.js";
import { store } from "../store.js";
import { python } from "../python.js";
import { PUZZLES } from "../content/puzzles.js";
import { regelnFuerPython } from "../config.js";
import { werkzeugRahmen } from "./labore.js";

function mischen(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export function puzzleWerkzeug({ ids, art }) {
  const liste = PUZZLES.filter(p => ids.includes(p.id));
  const box = el("div");
  const wahl = el("select", { "aria-label": "Puzzle wählen" }, liste.map(p => el("option", { value: p.id }, `${p.id}: ${p.titel}${(store.stand.puzzles[p.id] || {}).geloest ? " (gelöst)" : ""}`)));
  const flaeche = el("div");
  wahl.addEventListener("change", () => laden(wahl.value));
  box.append(el("div", { class: "knopfreihe" }, el("label", null, "Puzzle ", wahl)), flaeche);

  function laden(id) {
    const p = PUZZLES.find(x => x.id === id);
    let pool = mischen([...p.zeilen.map(([t]) => ({ t, e: 0, stoer: false })), ...p.stoer.map(([t]) => ({ t, e: 0, stoer: true }))]);
    let loesung = [];
    const poolBox = el("div", { class: "ablage", "aria-label": "Verfügbare Zeilen" });
    const lsgBox = el("div", { class: "ablage ziel", "aria-label": "Dein Programm" });
    const fb = el("div");
    let gezogen = null;
    function zeile(z, inLoesung) {
      const ein = Array.from({ length: z.e }, () => el("span", { class: "ein" }));
      const txt = el("span", { class: "txt", tabindex: 0, role: "button", "aria-label": (inLoesung ? "Zeile zurücklegen: " : "Zeile übernehmen: ") + z.t }, ein, z.t);
      const bewegen = () => { if (inLoesung) { loesung.splice(loesung.indexOf(z), 1); z.e = 0; pool.push(z); } else { pool.splice(pool.indexOf(z), 1); loesung.push(z); } zeichne(); };
      txt.addEventListener("click", bewegen);
      txt.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); bewegen(); }
        if (!inLoesung) return;
        const i = loesung.indexOf(z);
        if (e.key === "ArrowUp" && i > 0) { e.preventDefault(); [loesung[i - 1], loesung[i]] = [loesung[i], loesung[i - 1]]; zeichne(z); }
        if (e.key === "ArrowDown" && i < loesung.length - 1) { e.preventDefault(); [loesung[i + 1], loesung[i]] = [loesung[i], loesung[i + 1]]; zeichne(z); }
        if (e.key === "ArrowRight" || e.key === "Tab" && !e.shiftKey) { e.preventDefault(); z.e = Math.min(4, z.e + 1); zeichne(z); }
        if (e.key === "ArrowLeft" || e.key === "Tab" && e.shiftKey) { e.preventDefault(); z.e = Math.max(0, z.e - 1); zeichne(z); }
      });
      const zeileEl = el("div", { class: "pz-zeile", draggable: "true" }, txt,
        inLoesung ? [
          knopf("⇤", () => { z.e = Math.max(0, z.e - 1); zeichne(); }, "", { "aria-label": "Einrückung verringern", title: "Einrückung verringern" }),
          knopf("⇥", () => { z.e = Math.min(4, z.e + 1); zeichne(); }, "", { "aria-label": "Einrücken", title: "Einrücken" }),
          knopf("↑", () => { const i = loesung.indexOf(z); if (i > 0) { [loesung[i - 1], loesung[i]] = [loesung[i], loesung[i - 1]]; zeichne(); } }, "", { "aria-label": "nach oben" }),
          knopf("↓", () => { const i = loesung.indexOf(z); if (i < loesung.length - 1) { [loesung[i + 1], loesung[i]] = [loesung[i], loesung[i + 1]]; zeichne(); } }, "", { "aria-label": "nach unten" }),
        ] : null);
      zeileEl.addEventListener("dragstart", (e) => { gezogen = z; zeileEl.classList.add("gezogen"); e.dataTransfer.setData("text/plain", z.t); });
      zeileEl.addEventListener("dragend", () => zeileEl.classList.remove("gezogen"));
      zeileEl.addEventListener("dragover", (e) => { if (inLoesung) e.preventDefault(); });
      zeileEl.addEventListener("drop", (e) => {
        e.preventDefault(); e.stopPropagation(); if (!gezogen || gezogen === z) return;
        const quelle = pool.includes(gezogen) ? pool : loesung; quelle.splice(quelle.indexOf(gezogen), 1);
        loesung.splice(loesung.indexOf(z), 0, gezogen); gezogen = null; zeichne();
      });
      return zeileEl;
    }
    lsgBox.addEventListener("dragover", (e) => e.preventDefault());
    lsgBox.addEventListener("drop", (e) => { e.preventDefault(); if (!gezogen) return; const q = pool.includes(gezogen) ? pool : loesung; q.splice(q.indexOf(gezogen), 1); loesung.push(gezogen); gezogen = null; zeichne(); });
    poolBox.addEventListener("dragover", (e) => e.preventDefault());
    poolBox.addEventListener("drop", (e) => { e.preventDefault(); if (!gezogen || pool.includes(gezogen)) return; loesung.splice(loesung.indexOf(gezogen), 1); gezogen.e = 0; pool.push(gezogen); gezogen = null; zeichne(); });
    function zeichne(fokus) {
      leeren(poolBox); leeren(lsgBox); leeren(fb);
      pool.forEach(z => poolBox.appendChild(zeile(z, false)));
      loesung.forEach(z => lsgBox.appendChild(zeile(z, true)));
      if (!pool.length) poolBox.appendChild(el("p", { class: "leer" }, "Alle Zeilen verwendet."));
      if (!loesung.length) lsgBox.appendChild(el("p", { class: "leer" }, "Tippe links auf eine Zeile, um sie hier anzuhängen."));
      if (fokus) { const i = loesung.indexOf(fokus); const t = lsgBox.querySelectorAll(".txt")[i]; if (t) t.focus(); }
    }
    async function pruefen() {
      leeren(fb);
      if (!loesung.length) return toast("Lege zuerst Zeilen in dein Programm.");
      const code = loesung.map(z => "    ".repeat(z.e) + z.t).join("\n");
      const stoerDrin = loesung.some(z => z.stoer);
      const fehlt = pool.filter(z => !z.stoer).length;
      fb.appendChild(el("div", { class: "rueckmeldung info" }, el("span", { class: "ladeanzeige" }), " Python prüft dein Programm …"));
      let ok = false, text = [];
      try {
        if (p.ausgabe) {
          let aus = ""; const r = await python.ausfuehren(p.kontext + code + p.anhang, { onOut: (t) => { aus += t; }, dateiname: "puzzle.py" });
          if (!r.ok) text.push(`Python meldet ${r.fehler.typ}: ${r.fehler.text}`);
          else if (aus.trim() === p.ausgabe.trim()) ok = true;
          else text.push("Das Programm läuft, erzeugt aber eine andere Ausgabe:", el("pre", { class: "code" }, aus || "(keine Ausgabe)"));
        } else {
          const r = await python.testen(p.kontext + code + p.anhang, p.pruefung, regelnFuerPython());
          if (r.ladefehler) text.push(`Python meldet ${r.ladefehler.typ}: ${r.ladefehler.text}` + (r.ladefehler.typ.includes("Indent") ? " Prüfe die Einrückung." : ""));
          else { ok = r.ergebnisse.every(x => x.ok); r.ergebnisse.filter(x => !x.ok).forEach(x => text.push(`Erwartet: ${x.erwartet} Tatsächlich: ${x.tatsaechlich}`)); }
        }
      } catch (e) { text.push(String(e.message || e)); }
      leeren(fb);
      if (ok && !stoerDrin && !fehlt) { fb.appendChild(el("div", { class: "rueckmeldung gut" }, "Richtig. Das Programm ist vollständig und funktioniert. Auch andere Reihenfolgen können richtig sein, wenn sich das Verhalten nicht ändert."));
        store.aendern(s => { s.puzzles[p.id] = { geloest: true, versuche: ((s.puzzles[p.id] || {}).versuche || 0) + 1 }; }); }
      else {
        store.aendern(s => { s.puzzles[p.id] = { geloest: !!(s.puzzles[p.id] || {}).geloest, versuche: ((s.puzzles[p.id] || {}).versuche || 0) + 1 }; });
        if (stoerDrin) text.unshift("Eine Zeile in deinem Programm gehört nicht dazu.");
        if (fehlt) text.unshift(`Es fehlen noch ${fehlt} Zeile(n).`);
        fb.appendChild(el("div", { class: "rueckmeldung teil" }, text.map(t => typeof t === "string" ? el("div", null, t) : t)));
      }
    }
    leeren(flaeche).append(el("p", null, inline(p.auftrag)),
      p.kontext ? el("details", { class: "code-details" }, el("summary", null, "Vorhandener Code, an den dein Programm angehängt wird"), el("pre", { class: "code" }, p.kontext)) : null,
      el("div", { class: "puzzle" }, el("div", null, el("strong", null, "Zeilen"), poolBox), el("div", null, el("strong", null, "Dein Programm"), lsgBox)),
      el("p", { class: "klein" }, "Antippen übernimmt oder entfernt eine Zeile. ⇥ und ⇤ ändern die Einrückung, ↑ und ↓ die Reihenfolge. Tastatur: Enter, Pfeiltasten, Tab."),
      el("div", { class: "knopfreihe" }, knopf("Mit Python prüfen", pruefen, "btn btn-primaer btn-klein"), knopf("Neu mischen", () => laden(id), "btn btn-klein")), fb);
    zeichne();
  }
  laden(liste[0].id);
  return werkzeugRahmen("Code-Puzzle", [marke(art || "grundlagen"), marke("python")], box);
}
