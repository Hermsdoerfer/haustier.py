// Lokale Datenhaltung mit IndexedDB: automatische Speicherung, Versionen, Sicherungen, Export und Import.
import { CONFIG } from "./config.js";

const DB_NAME = "haustier-lernumgebung";
const DB_VERSION = 1;
const FORMAT = "haustier-lernumgebung";

function leererStand() {
  const jetzt = new Date().toISOString();
  return {
    format: FORMAT, schema: CONFIG.schemaVersion, erstellt: jetzt, geaendert: jetzt,
    nav: { route: "start", kapitel: 1, phase: 0 },
    unterstuetzung: "standard",
    antworten: {},          // Aufgaben, Tickets, Vorhersagen: { id: { wert, abgegeben, korrekt, versuche, zeit } }
    selbst: {},             // Selbsteinschätzungen: { kompetenzId: 1..3 }
    projekt: { code: "", geaendert: null },
    versionen: [],          // { id, name, typ, zeit, code }
    experimente: {},        // { id: { code, vorhersage, notiz } }
    modelle: { klassen: [], objekte: [], tabellen: [] },
    tests: {},              // { suiteId: { zeit, bestanden, gesamt, ergebnisse:[{name, ok}] } }
    meilensteine: {},       // { kapitelNr: { erreicht, zeit, hinweis } }
    hilfen: {},             // { aufgabeId: genutzte Stufe }
    reflexion: {},          // { promptId: text }
    notizen: "",
    projektplan: {},        // Kapitel 5
    peer: {},               // Kapitel 5
    phasen: {},             // { kapitelNr: [besuchte Phasenindizes] }
    puzzles: {},            // { id: { geloest, versuche } }
    letzteExportZeit: null,
  };
}

function oeffneDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("daten")) db.createObjectStore("daten");
      if (!db.objectStoreNames.contains("sicherungen")) db.createObjectStore("sicherungen", { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function tx(db, store, modus, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, modus);
    const s = t.objectStore(store);
    let ergebnis;
    Promise.resolve(fn(s)).then(r => { ergebnis = r; });
    t.oncomplete = () => resolve(ergebnis);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}
const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

// Struktur ergänzen, falls ältere oder unvollständige Stände geladen werden
function vervollstaendigen(s) {
  const leer = leererStand();
  for (const k of Object.keys(leer)) if (s[k] === undefined) s[k] = leer[k];
  for (const k of ["klassen", "objekte", "tabellen"]) if (!Array.isArray(s.modelle[k])) s.modelle[k] = [];
  return s;
}

export function pruefeImport(obj) {
  const fehler = [];
  if (!obj || typeof obj !== "object") fehler.push("Die Datei enthält keine gültigen Daten.");
  else {
    if (obj.format !== FORMAT) fehler.push("Die Datei stammt nicht aus dieser Lernumgebung.");
    if (typeof obj.schema !== "number") fehler.push("Die Versionsangabe fehlt.");
    else if (obj.schema > CONFIG.schemaVersion) fehler.push("Die Datei stammt aus einer neueren Version der Lernumgebung.");
    if (!obj.projekt || typeof obj.projekt.code !== "string") fehler.push("Der Projektcode fehlt.");
    if (obj.versionen && !Array.isArray(obj.versionen)) fehler.push("Die Versionen sind beschädigt.");
  }
  return fehler;
}

class Store {
  constructor() {
    this.stand = null; this.db = null; this.dirty = false; this.timer = null;
    this.letzteSpeicherung = null; this.fehler = null; this.beobachter = new Set();
  }
  async laden() {
    try {
      this.db = await oeffneDB();
      const s = await tx(this.db, "daten", "readonly", (st) => reqP(st.get("stand")));
      this.stand = s ? vervollstaendigen(s) : leererStand();
      this.letzteSpeicherung = s ? new Date(s.geaendert) : null;
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    } catch (e) {
      this.fehler = "Lokaler Speicher nicht verfügbar (z. B. privater Modus). Bitte regelmäßig exportieren.";
      this.stand = leererStand();
    }
    setInterval(() => { if (this.dirty) this.speichern(); }, 30000);
    const sofort = () => { if (this.dirty) this.speichern(); };
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") sofort(); });
    window.addEventListener("pagehide", sofort);
    return this.stand;
  }
  beobachte(fn) { this.beobachter.add(fn); return () => this.beobachter.delete(fn); }
  melde() { for (const f of this.beobachter) f(this.status()); }
  status() { return { dirty: this.dirty, zeit: this.letzteSpeicherung, fehler: this.fehler }; }

  // Änderung durchführen und automatisch speichern
  aendern(fn, sofort = false) {
    fn(this.stand);
    this.stand.geaendert = new Date().toISOString();
    this.dirty = true; this.melde();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.speichern(), sofort ? 0 : 700);
  }
  async speichern() {
    clearTimeout(this.timer);
    if (!this.db) { this.melde(); return false; }
    try {
      const kopie = JSON.parse(JSON.stringify(this.stand));
      await tx(this.db, "daten", "readwrite", (st) => reqP(st.put(kopie, "stand")));
      this.dirty = false; this.letzteSpeicherung = new Date(); this.fehler = null;
    } catch (e) {
      this.fehler = "Speichern fehlgeschlagen: " + (e && e.message || e) + ". Bitte exportiere deinen Arbeitsstand.";
    }
    this.melde();
    return !this.fehler;
  }

  // ---------- Projektcode und Versionen ----------
  setzeCode(code) { this.aendern(s => { s.projekt.code = code; s.projekt.geaendert = new Date().toISOString(); }); }
  version(name, typ = "manuell", code = this.stand.projekt.code) {
    const v = { id: "v" + Date.now() + Math.random().toString(36).slice(2, 6), name, typ, zeit: new Date().toISOString(), code };
    this.aendern(s => {
      s.versionen.unshift(v);
      const auto = s.versionen.filter(x => x.typ === "auto");
      if (auto.length > CONFIG.autoVersionen) { const weg = new Set(auto.slice(CONFIG.autoVersionen).map(x => x.id)); s.versionen = s.versionen.filter(x => !weg.has(x.id)); }
    }, true);
    return v;
  }
  wiederherstellen(id) {
    const v = this.stand.versionen.find(x => x.id === id);
    if (!v) return false;
    this.version("Stand vor dem Wiederherstellen von „" + v.name + "“", "vor-wiederherstellung");
    this.aendern(s => { s.projekt.code = v.code; s.projekt.geaendert = new Date().toISOString(); }, true);
    return true;
  }

  // ---------- Sicherungen (vor Import) ----------
  async sicherungAnlegen(grund) {
    if (!this.db) return null;
    const eintrag = { id: "s" + Date.now(), grund, zeit: new Date().toISOString(), stand: JSON.parse(JSON.stringify(this.stand)) };
    await tx(this.db, "sicherungen", "readwrite", (st) => reqP(st.put(eintrag)));
    // nur die letzten 10 Sicherungen behalten
    const alle = await this.sicherungen();
    for (const alt of alle.slice(10)) await tx(this.db, "sicherungen", "readwrite", (st) => reqP(st.delete(alt.id)));
    return eintrag;
  }
  async sicherungen() {
    if (!this.db) return [];
    const alle = await tx(this.db, "sicherungen", "readonly", (st) => reqP(st.getAll()));
    return (alle || []).sort((a, b) => b.zeit.localeCompare(a.zeit));
  }
  async sicherungLaden(id) {
    const alle = await this.sicherungen();
    const e = alle.find(x => x.id === id);
    if (!e) return false;
    await this.sicherungAnlegen("vor dem Zurückholen einer Sicherung");
    this.stand = vervollstaendigen(e.stand); this.dirty = true; await this.speichern();
    return true;
  }

  // ---------- Export und Import ----------
  exportJSON() {
    this.aendern(s => { s.letzteExportZeit = new Date().toISOString(); }, true);
    return JSON.stringify(this.stand, null, 1);
  }
  async importJSON(text) {
    let obj;
    try { obj = JSON.parse(text); } catch (e) { return { ok: false, fehler: ["Die Datei ist keine gültige JSON-Datei."] }; }
    const fehler = pruefeImport(obj);
    if (fehler.length) return { ok: false, fehler };
    await this.sicherungAnlegen("vor dem Import einer Datei");
    this.stand = vervollstaendigen(obj);
    this.dirty = true; await this.speichern();
    return { ok: true };
  }
  async allesLoeschen() {
    await this.sicherungAnlegen("vor dem Zurücksetzen");
    this.stand = leererStand(); this.dirty = true; await this.speichern();
  }
  // Für gemeinsam genutzte Geräte: Arbeitsstand und alle internen Sicherungen löschen
  async endgueltigLoeschen() {
    await tx(this.db, "sicherungen", "readwrite", (st) => reqP(st.clear()));
    this.stand = leererStand(); this.dirty = true; await this.speichern();
  }
}

export const store = new Store();

// Datei herunterladen
export function herunterladen(name, inhalt, typ = "application/json") {
  const blob = new Blob([inhalt], { type: typ + ";charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
export function dateiWaehlen(accept) {
  return new Promise((resolve) => {
    const i = document.createElement("input");
    i.type = "file"; i.accept = accept;
    i.onchange = () => { const f = i.files && i.files[0]; if (!f) return resolve(null); const r = new FileReader(); r.onload = () => resolve({ name: f.name, text: String(r.result) }); r.readAsText(f, "utf-8"); };
    i.click();
  });
}
export function zeitstempel() { const d = new Date(); const z = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}`; }
