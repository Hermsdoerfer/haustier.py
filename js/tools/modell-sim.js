// Didaktische Simulation des Klassenmodells (kein Python). Regeln stammen aus config.js.
import { CONFIG } from "../config.js";

export function neuesTier(variable, name, klasse = "Haustier") {
  return { variable, name, klasse, ...CONFIG.start, verlauf: [{ aufruf: `${variable} = ${klasse}("${name}")`, ...CONFIG.start }] };
}
const begr = (w) => Math.max(CONFIG.grenzen.min, Math.min(CONFIG.grenzen.max, w));

// stufe: "ohne" (Kapitel 1/2, keine Grenzen), "mit" (Kapitel 3, Kapselung), "vererbung" (Kapitel 4)
export function methodeAusfuehren(t, methode, stufe = "ohne") {
  const art = CONFIG.tierarten[t.klasse] || CONFIG.tierarten.Haustier;
  const eigen = art.eigene[methode];
  const basis = CONFIG.methoden[methode];
  const laut = art.laut;
  const ausgaben = [];
  let gefundenIn = eigen ? t.klasse : "Haustier";
  const aendern = (d) => {
    for (const a of CONFIG.attribute) {
      const w = t[a] + (d[a] || 0);
      t[a] = stufe !== "ohne" ? begr(w) : w;
    }
  };
  if (methode === "laut_geben") { ausgaben.push(`${t.name} sagt: ${laut}`); gefundenIn = t.klasse !== "Haustier" ? t.klasse : "Haustier"; }
  else if (eigen && eigen.art === "überschrieben") {
    const min = eigen.mindestEnergie;
    if (stufe !== "ohne" && min !== undefined && t.energie < min) ausgaben.push(`${t.name} ist zu müde.`);
    else { ausgaben.push(eigen.ausgabe.replace("{name}", t.name) + (methode === "spielen" ? " " + laut : "")); aendern(eigen); }
  } else if (basis) {
    if (methode === "spielen" && stufe !== "ohne" && t.energie < CONFIG.mindestEnergieSpielen) ausgaben.push(`${t.name} ist zu müde zum Spielen.`);
    else {
      if (basis.ausgabe) ausgaben.push(`${t.name} ${basis.ausgabe}` + (stufe === "vererbung" && (methode === "fuettern" || methode === "spielen") ? " " + laut : ""));
      aendern(basis);
    }
    if (eigen && eigen.art === "erweitert") { aendern(eigen.zusatz); gefundenIn = `${t.klasse} (ruft mit super() auch Haustier auf)`; }
  }
  t.verlauf.push({ aufruf: `${t.variable}.${methode}()`, hunger: t.hunger, energie: t.energie, laune: t.laune });
  return { ausgaben, gefundenIn };
}

export function gueltig(t) { return CONFIG.attribute.every(a => t[a] >= CONFIG.grenzen.min && t[a] <= CONFIG.grenzen.max); }

// Folge von Methoden auf Startwerte anwenden (ohne Grenzen, wie Kapitel 1/2)
export function wendeAn(start, folge, stufe = "ohne") {
  const t = { variable: "x", name: "x", klasse: "Haustier", ...start, verlauf: [] };
  return folge.map(m => { methodeAusfuehren(t, m, stufe); return { hunger: t.hunger, energie: t.energie, laune: t.laune }; });
}
