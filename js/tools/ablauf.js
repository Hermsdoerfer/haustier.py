// Ablauf-Visualisierung: Das Programm wird wirklich in Python ausgeführt; jeder Schritt wird aufgezeichnet.
import { el, leeren, knopf, marke } from "../ui.js";
import { python } from "../python.js";
import { tierSVG } from "./tier.js";
import { werkzeugRahmen } from "./labore.js";

export function ablaufAnsicht({ code, titel = "Ablauf ansehen", dateiname = "beispiel.py", automatisch = false }) {
  const box = el("div");
  const start = knopf("Ablauf aufzeichnen", () => aufzeichnen(), "btn btn-primaer btn-klein");
  box.appendChild(el("p", { class: "klein" }, "Das Programm wird in Python ausgeführt. Jeder Schritt wird aufgezeichnet; danach kannst du vor- und zurückgehen."));
  box.appendChild(el("div", { class: "knopfreihe" }, start));
  const flaeche = el("div"); box.appendChild(flaeche);
  async function aufzeichnen() {
    start.disabled = true; leeren(flaeche).appendChild(el("p", null, el("span", { class: "ladeanzeige" }), " Python führt das Programm aus …"));
    let r;
    try { r = await python.ablauf(code, { dateiname }); } catch (e) { leeren(flaeche).appendChild(el("div", { class: "hinweis fehler" }, String(e.message || e))); start.disabled = false; return; }
    start.disabled = false;
    zeige(r);
  }
  function zeige(r) {
    leeren(flaeche);
    const schritte = (r.schritte || []).filter(s => s.ereignis !== "return" || s.funktion !== "<module>");
    if (!schritte.length) { flaeche.appendChild(el("div", { class: "hinweis warn" }, r.fehler ? `${r.fehler.typ}: ${r.fehler.text}` : "Keine Schritte aufgezeichnet.")); return; }
    const kennung = new Map(); let n = 0;
    const kurz = (id) => { if (!kennung.has(id)) kennung.set(id, ++n); return "Objekt " + kennung.get(id); };
    const zeilen = code.split("\n");
    const pre = el("pre", { class: "code", style: { maxHeight: "420px", overflowY: "auto" } }, zeilen.map((z, i) => el("span", { class: "zl", "data-z": i + 1 }, el("span", { class: "zn" }, String(i + 1)), z || " ")));
    const info = el("div"); const objekte = el("div", { class: "karten-reihe" }); const ausgabe = el("div", { class: "konsole", style: { minHeight: "60px", maxHeight: "140px", borderRadius: "6px", marginTop: "8px" } });
    const regler = el("input", { type: "range", min: 0, max: schritte.length - 1, value: 0, style: { flex: 1 }, "aria-label": "Schritt" });
    const zaehler = el("span", { class: "klein" });
    let i = 0;
    function setze(k) {
      i = Math.max(0, Math.min(schritte.length - 1, k)); regler.value = i;
      const s = schritte[i];
      zaehler.textContent = `Schritt ${i + 1} von ${schritte.length}`;
      pre.querySelectorAll(".zl.aktiv").forEach(x => x.classList.remove("aktiv"));
      const z = pre.querySelector(`.zl[data-z="${s.zeile}"]`); if (z) { z.classList.add("aktiv"); z.scrollIntoView({ block: "nearest" }); }
      const fn = s.funktion === "<module>" ? null : s.funktion;
      const teile = fn ? fn.split(".") : [];
      const selbst = s.self ? s.objekte.find(o => o.id === s.self) : null;
      leeren(info).appendChild(el("div", { class: "schrittinfo" },
        el("div", null, s.ereignis === "call" ? "Aufruf: " : s.ereignis === "return" ? "Rückkehr aus: " : `Zeile ${s.zeile} wird ausgeführt `,
          fn ? [s.ereignis === "line" ? "in der Methode " : "", el("code", null, fn), teile.length > 1 ? [" (gefunden in der Klasse ", el("span", { class: "klasse" }, teile[0]), ")"] : null] : (s.ereignis === "line" ? "im Hauptprogramm" : "")),
        selbst ? el("div", null, "self verweist auf ", el("strong", null, (selbst.variable ? selbst.variable + " = " : "") + kurz(selbst.id)), selbst.name ? ` (name = "${selbst.name}")` : "") : null,
        Object.keys(s.lokal || {}).length ? el("div", { class: "klein" }, "lokale Variablen: ", Object.entries(s.lokal).map(([k, v]) => `${k} = ${v}`).join(", ")) : null));
      leeren(objekte);
      if (!s.objekte.length) objekte.appendChild(el("p", { class: "leer" }, "Noch keine Objekte vorhanden."));
      for (const o of s.objekte) {
        const istSelf = o.id === s.self;
        const hatWerte = ["hunger", "energie", "laune"].some(a => typeof o[a] === "number");
        objekte.appendChild(el("div", { class: "objekt-block" + (istSelf ? " markiert" : ""), style: { width: "250px" } },
          istSelf ? el("div", { class: "self-pfeil" }, "self") : null,
          hatWerte ? el("div", { class: "tierbild" }, tierSVG({ klasse: o.klasse, hunger: o.hunger ?? 50, energie: o.energie ?? 50, laune: o.laune ?? 50, groesse: 60 })) : null,
          el("div", { class: "karte", style: { minWidth: 0 } }, el("div", { class: "kk objekt" }, `${o.variable || kurz(o.id)} : ${o.klasse}`),
            el("div", { class: "kt" }, Object.keys(o.attribute).length ? Object.entries(o.attribute).map(([k, v]) => el("div", null, `${k} = ${v.wert}`, v.privat ? el("span", { class: "klein" }, " (privat)") : null)) : el("span", { class: "leer" }, "noch keine Attribute"))),
          o.oberklassen.length ? el("div", { class: "klein" }, "erbt von: " + o.oberklassen.join(", ")) : null));
      }
      ausgabe.textContent = s.ausgabe || "";
    }
    regler.addEventListener("input", () => setze(+regler.value));
    flaeche.append(
      el("div", { class: "knopfreihe" }, knopf("⏮", () => setze(0), "btn btn-klein", { "aria-label": "Anfang" }), knopf("◀ zurück", () => setze(i - 1), "btn btn-klein"),
        knopf("weiter ▶", () => setze(i + 1), "btn btn-primaer btn-klein"), knopf("⏭", () => setze(schritte.length - 1), "btn btn-klein", { "aria-label": "Ende" }), regler, zaehler),
      el("div", { class: "ablauf" }, pre, el("div", null, info, objekte, el("div", { class: "klein", style: { marginTop: "8px" } }, "Ausgabe bis hier:"), ausgabe)),
      r.abgeschnitten ? el("div", { class: "hinweis warn" }, "Die Aufzeichnung wurde nach der Höchstzahl an Schritten beendet.") : null,
      r.fehler ? el("div", { class: "hinweis fehler" }, `Das Programm endete mit ${r.fehler.typ}: ${r.fehler.text}${r.fehler.zeile ? " (Zeile " + r.fehler.zeile + ")" : ""}`) : null);
    setze(0);
  }
  if (automatisch) setTimeout(aufzeichnen, 50);
  return werkzeugRahmen(titel, [marke("python"), marke("PA")], box);
}
