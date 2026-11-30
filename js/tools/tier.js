// Pixel-Haustiere im Stil Pixelwerkstatt. Der Zustand ist funktional sichtbar:
// Augen (Energie), Mund (Laune), Napf (Hunger). Ohren und Details unterscheiden die Klassen.
const NS = "http://www.w3.org/2000/svg";
const NAVY = "#1C2B45", SENF = "#E3A92B", PETROL = "#2E7A80", ZIEGEL = "#B8452F", PAPIER = "#FBFAF6";
function s(tag, attrs) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
function px(svg, x, y, w, h, fill) { svg.appendChild(s("rect", { x, y, width: w, height: h, fill })); }

// Kleines Logo: die Pixel-Katze der Lernumgebung
export function pixelKatze(groesse = 32, aufDunkel = false) {
  const k = aufDunkel ? PAPIER : NAVY, auge = SENF;
  const svg = s("svg", { viewBox: "0 0 24 22", width: groesse, height: groesse * 22 / 24, "aria-hidden": "true", "shape-rendering": "crispEdges" });
  px(svg, 5, 5, 14, 11, k); px(svg, 5, 3, 1, 2, k); px(svg, 6, 4, 1, 1, k); px(svg, 18, 3, 1, 2, k); px(svg, 17, 4, 1, 1, k);
  px(svg, 8, 8, 2, 2, auge); px(svg, 14, 8, 2, 2, auge); px(svg, 11, 11, 2, 1, auge);
  px(svg, 19, 15, 3, 1, k); px(svg, 21, 12, 1, 3, k); px(svg, 6, 16, 2, 2, k); px(svg, 16, 16, 2, 2, k);
  return svg;
}

export function tierSVG({ klasse = "Haustier", hunger = 30, energie = 70, laune = 60, groesse = 96 }) {
  const svg = s("svg", { viewBox: "0 0 30 26", width: groesse, height: groesse * 26 / 30, role: "img", "shape-rendering": "crispEdges",
    "aria-label": `${klasse}: Hunger ${hunger}, Energie ${energie}, Laune ${laune}` });
  // Schatten und Körper
  px(svg, 6, 7, 14, 12, PETROL); svg.lastChild.setAttribute("opacity", "0.3"); svg.lastChild.setAttribute("transform", "translate(1.5 1.5)");
  px(svg, 6, 7, 14, 12, NAVY);
  // Ohren je Klasse
  if (klasse === "Hund") { px(svg, 4, 7, 2, 6, NAVY); px(svg, 20, 7, 2, 6, NAVY); }
  else if (klasse === "Hamster") { px(svg, 6, 5, 3, 2, NAVY); px(svg, 17, 5, 3, 2, NAVY); px(svg, 7, 14, 2, 2, SENF); px(svg, 17, 14, 2, 2, SENF); }
  else { px(svg, 6, 4, 1, 3, NAVY); px(svg, 7, 5, 1, 2, NAVY); px(svg, 19, 4, 1, 3, NAVY); px(svg, 18, 5, 1, 2, NAVY); }
  if (!["Haustier", "Hund", "Katze", "Hamster"].includes(klasse)) { px(svg, 12, 3, 2, 4, SENF); }
  // Augen nach Energie
  const e = Math.max(0, Math.min(100, energie));
  for (const x of [9, 15]) {
    if (e < 10) px(svg, x, 11, 2, 1, PAPIER);
    else if (e < 30) px(svg, x, 10, 2, 1, PAPIER);
    else { px(svg, x, 10, 2, 2, PAPIER); px(svg, x + 1, 10, 1, 2, NAVY); }
  }
  // Mund nach Laune
  const l = Math.max(0, Math.min(100, laune));
  if (l >= 60) { px(svg, 11, 14, 4, 1, SENF); px(svg, 10, 13, 1, 1, SENF); px(svg, 15, 13, 1, 1, SENF); }
  else if (l >= 30) px(svg, 11, 14, 4, 1, SENF);
  else { px(svg, 11, 14, 4, 1, SENF); px(svg, 10, 15, 1, 1, SENF); px(svg, 15, 15, 1, 1, SENF); }
  // Füße und Schwanz
  px(svg, 7, 19, 2, 2, NAVY); px(svg, 17, 19, 2, 2, NAVY);
  if (klasse !== "Hamster") { px(svg, 20, 17, 2, 1, NAVY); px(svg, 21, 14, 1, 3, NAVY); }
  // Napf: Füllstand = 100 - Hunger
  const voll = Math.max(0, Math.min(100, 100 - hunger));
  px(svg, 23, 20, 6, 1, NAVY); px(svg, 23, 21, 1, 3, NAVY); px(svg, 28, 21, 1, 3, NAVY); px(svg, 23, 24, 6, 1, NAVY);
  const h = Math.round(voll / 100 * 3);
  if (h > 0) px(svg, 24, 24 - h, 4, h, SENF);
  // ungültiger Zustand
  if ([hunger, energie, laune].some(w => w < 0 || w > 100)) { px(svg, 1, 2, 2, 6, ZIEGEL); px(svg, 1, 9, 2, 2, ZIEGEL); }
  return svg;
}
