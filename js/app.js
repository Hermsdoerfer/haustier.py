// Einstieg: Grundgerüst, Navigation, Statusanzeigen, Service Worker
import { el, leeren, toast, uhrzeit } from "./ui.js";
import { store } from "./store.js";
import { python } from "./python.js";
import { CONFIG } from "./config.js";
import { KAPITEL } from "./content/kapitel.js";
import { startSeite, kapitelSeite, laborSeite, modellSeite, wissenSeite, lernstandSeite, mappeSeite, sicherungSeite, infoSeite } from "./pages/seiten.js";
import { klassenSeite } from "./pages/klasse.js";
import { pixelKatze } from "./tools/tier.js";
import { werkstattSeite } from "./pages/werkstatt.js";

// ---------- Service Worker: Offline-Nutzung und Cross-Origin-Isolation (für input() und Abbruch) ----------
async function serviceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.register("./sw.js");
    // Beim allerersten Laden kontrolliert der Service Worker die Seite noch nicht. Einmal neu laden, damit
    // die Kopfzeilen für SharedArrayBuffer gesetzt sind. Schutz gegen Endlosschleifen über sessionStorage.
    if (!window.crossOriginIsolated && !sessionStorage.getItem("coi-neu-geladen")) {
      const neuLaden = () => { sessionStorage.setItem("coi-neu-geladen", "1"); location.reload(); };
      if (navigator.serviceWorker.controller) neuLaden();
      else navigator.serviceWorker.addEventListener("controllerchange", neuLaden, { once: true });
    }
    reg.addEventListener("updatefound", () => toast("Eine neue Version der Lernumgebung wird geladen. Sie ist nach dem nächsten Öffnen aktiv."));
  } catch (e) { /* Offline-Funktionen nicht verfügbar */ }
}

const NAV = [
  ["Übersicht", [["#/start", "Startseite", "start"]]],
  ["Kapitel", KAPITEL.map(k => [`#/kapitel/${k.nr}`, k.titel, "kapitel/" + k.nr, k.nr])],
  ["Arbeiten", [["#/werkstatt", "Projektwerkstatt", "werkstatt"], ["#/sicherung", "Sichern", "sicherung"]]],
  ["Weiteres", [["#/info", "Hinweise und Technik", "info"], ["#/klasse", "Klassenübersicht (Lehrkraft)", "klasse"]]],
];

let aufraeumen = null;
const haupt = el("main", { class: "haupt", id: "haupt", tabindex: "-1" });
const leiste = el("nav", { class: "leiste", "aria-label": "Hauptnavigation" });
const ort = el("span", { class: "ort" });
const speicherChip = el("span", { class: "status-chip", role: "status" });
const pyChip = el("span", { class: "status-chip", title: "Python-Interpreter" });

function zeichneLeiste(route) {
  leeren(leiste);
  for (const [gruppe, eintraege] of NAV) {
    leiste.appendChild(el("div", { class: "gruppe" }, gruppe));
    for (const [href, text, schluessel, nr] of eintraege) {
      const aktiv = route === schluessel || route.startsWith(schluessel + "/") || (schluessel !== "start" && route.split("?")[0] === schluessel);
      const ms = nr && (store.stand.meilensteine[nr] || {}).erreicht;
      leiste.appendChild(el("a", { href, class: aktiv ? "aktiv" : "", "aria-current": aktiv ? "page" : undefined, onclick: () => leiste.classList.remove("offen") },
        nr ? el("span", { class: "nr" + (ms ? " erreicht" : ""), title: ms ? "Meilenstein erreicht" : "" }, ms ? "✓" : String(nr)) : null, text));
    }
  }
}

function route() {
  if (aufraeumen) { try { aufraeumen(); } catch (e) { /* ignorieren */ } aufraeumen = null; }
  const hash = location.hash.replace(/^#\/?/, "") || "start";
  const [pfad, query] = hash.split("?");
  const params = new URLSearchParams(query || "");
  const teile = pfad.split("/");
  document.body.classList.toggle("ansicht-werkstatt", teile[0] === "werkstatt");
  leiste.classList.remove("offen");
  let seite, ortText = "";
  try {
    switch (teile[0]) {
      case "kapitel": { const nr = +teile[1] || 1; seite = kapitelSeite(nr, teile[2] !== undefined ? +teile[2] : NaN); const k = KAPITEL.find(x => x.nr === nr); ortText = `Kapitel ${nr} · ${k ? k.titel : ""}`; break; }
      case "werkstatt": { const w = werkstattSeite(params); seite = w.el; aufraeumen = w.aufraeumen; ortText = "Projektwerkstatt"; break; }
      case "labor": seite = laborSeite(teile[1]); ortText = "Experimentierlabor"; break;
      case "sicherung": seite = sicherungSeite(); ortText = "Sichern"; break;
      case "info": seite = infoSeite(); ortText = "Hinweise und Technik"; break;
      case "klasse": seite = klassenSeite(); ortText = "Klassenübersicht"; break;
      default: seite = startSeite(); ortText = "Startseite";
    }
  } catch (e) {
    console.error(e);
    seite = el("div", { class: "seite" }, el("div", { class: "hinweis fehler" }, "Diese Seite konnte nicht angezeigt werden: " + (e.message || e)), el("a", { class: "btn", href: "#/start" }, "Zur Startseite"));
  }
  if (teile[0] !== "kapitel" && teile[0] !== "werkstatt") store.aendern(s => { s.nav.route = pfad; });
  leeren(haupt).appendChild(seite);
  haupt.scrollTop = 0;
  ort.textContent = ortText;
  document.title = `${ortText} · ${CONFIG.appName}`;
  zeichneLeiste(pfad);
}

async function start() {
  await store.laden();
  const menue = el("button", { class: "menue-knopf", type: "button", "aria-label": "Navigation öffnen", onclick: () => leiste.classList.toggle("offen") }, "☰ Menü");
  const app = el("div", { class: "app" },
    el("a", { href: "#haupt", class: "sr-only" }, "Zum Inhalt springen"),
    el("header", { class: "kopf" }, menue, el("a", { href: "#/start", class: "marke-app", style: { color: "#fff", textDecoration: "none" } }, pixelKatze(28, true), "haustier.py", el("small", null, "OOP Grundkurs")), ort,
      el("div", { class: "rechts" }, pyChip, speicherChip)),
    leiste, haupt);
  document.body.appendChild(app);
  const speicherAnzeige = (st) => {
    speicherChip.className = "status-chip" + (st.fehler ? " fehler" : "");
    speicherChip.textContent = st.fehler ? "Speichern fehlgeschlagen" : st.dirty ? "Speichert …" : st.zeit ? "Gespeichert " + new Date(st.zeit).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : "Noch nichts gespeichert";
    speicherChip.title = st.fehler || "Automatische Speicherung in diesem Browser. Letzte Speicherung: " + uhrzeit(st.zeit);
  };
  store.beobachte(speicherAnzeige); speicherAnzeige(store.status());
  if (store.fehler) toast(store.fehler, "fehler");
  python.beobachte((i) => {
    pyChip.className = "status-chip" + (i.zustand === "fehler" ? " fehler" : i.zustand === "laden" ? " warn" : "");
    pyChip.textContent = { aus: "Python: nicht gestartet", laden: "Python lädt …", bereit: "Python bereit", laeuft: "Python läuft", fehler: "Python: Fehler" }[i.zustand] || "";
    pyChip.title = i.statusText + (i.zustand === "bereit" ? (i.echteEingabe ? " · input() direkt in der Konsole" : " · input() über vorab eingetragene Eingaben") : "");
  });
  window.addEventListener("hashchange", route);
  route();
  // Python im Hintergrund laden, damit es beim ersten Ausführen bereit ist
  setTimeout(() => python.start().catch(() => {}), 1200);
}

serviceWorker();
start();
