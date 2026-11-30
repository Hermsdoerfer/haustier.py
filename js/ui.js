// Kleine DOM-Hilfen. Alle Texte werden als Text eingefügt, nie als HTML.

export function el(tag, attrs, ...kinder) {
  const e = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
    else if (k === "style" && typeof v === "object") Object.assign(e.style, v);
    else if (k === "dataset") Object.assign(e.dataset, v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kinder.flat(3)) {
    if (k === null || k === undefined || k === false) continue;
    e.appendChild(typeof k === "string" || typeof k === "number" ? document.createTextNode(String(k)) : k);
  }
  return e;
}
export function leeren(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }

// Inline-Auszeichnung: **fett**, `code`, [[begriff|Text]] (Link in den Wissensspeicher)
export function inline(text) {
  const frag = document.createDocumentFragment();
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\[\[[^\]]+\]\])/g;
  let last = 0, m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
    const s = m[0];
    if (s.startsWith("**")) frag.appendChild(el("strong", null, s.slice(2, -2)));
    else if (s.startsWith("`")) frag.appendChild(el("code", null, s.slice(1, -1)));
    else {
      const [id, label] = s.slice(2, -2).split("|");
      frag.appendChild(el("a", { href: "#/wissen/" + id, class: "begriff" }, label || id));
    }
    last = m.index + s.length;
  }
  if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
  return frag;
}
// Blöcke: Absätze (Leerzeile), Listen ("- "), nummerierte Listen ("1. ")
export function md(text) {
  const box = el("div", { class: "md" });
  const bloecke = String(text).trim().split(/\n\s*\n/);
  for (const b of bloecke) {
    const zeilen = b.split("\n");
    if (zeilen.every(z => z.startsWith("- "))) box.appendChild(el("ul", null, zeilen.map(z => el("li", null, inline(z.slice(2))))));
    else if (zeilen.every(z => /^\d+\. /.test(z))) box.appendChild(el("ol", null, zeilen.map(z => el("li", null, inline(z.replace(/^\d+\. /, ""))))));
    else box.appendChild(el("p", null, inline(zeilen.join(" "))));
  }
  return box;
}

const MARKEN = {
  plenum: ["Gemeinsame Phase", "m-plenum"], unplugged: ["Unplugged", "m-unplugged"], EA: ["Einzelarbeit", "m-sozial"], PA: ["Partnerarbeit", "m-sozial"],
  GA: ["Gruppenarbeit", "m-sozial"], pflicht: ["Kernaufgabe", "m-pflicht"], hilfe: ["Lernhilfe", "m-hilfe"], vertiefung: ["Vertiefung", "m-vertiefung"],
  projekt: ["Projektarbeit", "m-projekt"], grundlagen: ["Grundlagen", "m-hilfe"], diagnose: ["Diagnose", "m-diagnose"], simulation: ["Simulation des Modells", "m-sim"],
  python: ["echtes Python", "m-python"],
};
export function marke(id, text) { const m = MARKEN[id] || [id, "m-sozial"]; return el("span", { class: "marke " + m[1] }, text || m[0]); }

let toastTimer;
export function toast(text, art = "info") {
  let t = document.getElementById("toast");
  if (!t) { t = el("div", { id: "toast", role: "status", "aria-live": "polite" }); document.body.appendChild(t); }
  t.className = "toast " + art; t.textContent = text; t.style.display = "block";
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.style.display = "none"; }, 3500);
}

// Dialog mit Bestätigung. Gibt Promise<boolean|string> zurück.
export function dialog({ titel, text, inhalt, ok = "OK", abbrechen = "Abbrechen", eingabe = null, gefahr = false }) {
  return new Promise((resolve) => {
    const hintergrund = el("div", { class: "dialog-hg" });
    const feld = eingabe !== null ? el("input", { type: "text", value: eingabe, class: "dialog-eingabe", "aria-label": titel }) : null;
    const schliessen = (w) => { hintergrund.remove(); resolve(w); };
    const box = el("div", { class: "dialog", role: "dialog", "aria-modal": "true", "aria-label": titel },
      el("h2", null, titel), text ? md(text) : null, inhalt || null, feld,
      el("div", { class: "dialog-knoepfe" },
        abbrechen ? el("button", { class: "btn", onclick: () => schliessen(false) }, abbrechen) : null,
        el("button", { class: "btn " + (gefahr ? "btn-gefahr" : "btn-primaer"), onclick: () => schliessen(feld ? feld.value : true) }, ok)));
    hintergrund.appendChild(box); document.body.appendChild(hintergrund);
    hintergrund.addEventListener("keydown", (e) => { if (e.key === "Escape") schliessen(false); if (e.key === "Enter" && feld) schliessen(feld.value); });
    setTimeout(() => { const f = feld || box.querySelector(".btn-primaer, .btn-gefahr, button"); if (f) f.focus(); }, 30);
  });
}

export function uhrzeit(d) { if (!d) return "noch nicht"; const x = new Date(d); return x.toLocaleDateString("de-DE") + ", " + x.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); }
export function knopf(text, onclick, klasse = "btn", attrs = {}) { return el("button", { class: klasse, onclick, type: "button", ...attrs }, text); }
