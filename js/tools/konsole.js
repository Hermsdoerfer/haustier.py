// Konsole mit Ausgabe, Fehlerhilfe und Eingabezeile für input()
import { el, leeren } from "../ui.js";
import { python, FEHLERHILFE } from "../python.js";

export function erzeugeKonsole({ hoehe } = {}) {
  const ausgabe = el("div", { class: "konsole", "aria-live": "polite", tabindex: 0, "aria-label": "Konsolenausgabe" });
  if (hoehe) ausgabe.style.height = hoehe;
  const feld = el("input", { type: "text", "aria-label": "Eingabe für input()", autocapitalize: "off", autocomplete: "off", spellcheck: "false" });
  const senden = el("button", { class: "btn btn-klein", type: "button" }, "Senden");
  const zeile = el("div", { class: "eingabezeile", style: { display: "none" } }, el("span", { style: { color: "#FDE68A", alignSelf: "center" }, class: "mono" }, ">"), feld, senden);
  const wurzel = el("div", { style: { display: "flex", flexDirection: "column", height: "100%" } }, ausgabe, zeile);
  let warte = null;
  const schreiben = (text, art = "") => {
    const letztes = ausgabe.lastChild;
    if (!art && letztes && letztes.dataset && letztes.dataset.roh === "1") letztes.textContent += text;
    else { const s = el("span", { class: art }, text); if (!art) s.dataset.roh = "1"; ausgabe.appendChild(s); }
    ausgabe.scrollTop = ausgabe.scrollHeight;
  };
  const abschicken = () => { if (!warte) return; const t = feld.value; feld.value = ""; schreiben(t + "\n", "k-eingabe"); zeile.style.display = "none"; const w = warte; warte = null; w(t); };
  senden.addEventListener("click", abschicken);
  feld.addEventListener("keydown", (e) => { if (e.key === "Enter") abschicken(); });
  return {
    el: wurzel, ausgabe, schreiben,
    leeren: () => leeren(ausgabe),
    eingabe: (prompt) => new Promise((resolve) => { schreiben(prompt, ""); warte = resolve; zeile.style.display = "flex"; setTimeout(() => feld.focus(), 30); }),
    abbrechen: () => { if (warte) { const w = warte; warte = null; zeile.style.display = "none"; w(null); } },
    fehler: (f, beiZeile) => {
      if (!f) return;
      if (f.traceback) schreiben("\n" + f.traceback, "k-fehler"); else schreiben(`\n${f.typ}: ${f.text}\n`, "k-fehler");
      const hilfe = FEHLERHILFE[f.typ];
      if (hilfe && f.typ !== "Abbruch" && f.typ !== "KeyboardInterrupt") schreiben(`Erklärung: ${hilfe}\n`, "k-hinweis");
      if (f.zeile) { schreiben(`Betroffene Zeile: ${f.zeile}`, "k-hinweis"); if (beiZeile) { const a = el("a", { href: "#", style: { color: "#A7F3D0", marginLeft: "8px" }, onclick: (e) => { e.preventDefault(); beiZeile(f.zeile); } }, "zur Zeile springen"); ausgabe.appendChild(a); } schreiben("\n", "k-hinweis"); }
    },
  };
}

// Ausführen mit Eingabe: echte Eingabe (SharedArrayBuffer) oder vorab eingetragene Eingaben
export async function ausfuehrenMitKonsole(code, kon, { vorab = [], beiZeile, onVisual, dateiname } = {}) {
  kon.schreiben(`▶ Programm startet (${new Date().toLocaleTimeString("de-DE")})\n`, "k-hinweis");
  const r = await python.ausfuehren(code, {
    eingaben: vorab, dateiname,
    onOut: (t, echo) => kon.schreiben(t, echo ? "k-eingabe" : ""),
    onErr: (t) => kon.schreiben(t, "k-fehler"),
    onInput: (p) => kon.eingabe(p),
    onVisual,
    onWarnung: () => kon.schreiben("\nDas Programm läuft schon länger. Falls es nicht auf eine Eingabe wartet, prüfe Schleifen und brich es mit „Stopp“ ab.\n", "k-hinweis"),
  });
  kon.abbrechen();
  if (r.ok) kon.schreiben("\n■ Programm beendet\n", "k-hinweis");
  else kon.fehler(r.fehler, beiZeile);
  return r;
}
