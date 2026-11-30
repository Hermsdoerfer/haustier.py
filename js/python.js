// Steuerung des Python-Workers: Laden, Ausführen, Eingabe, Abbruch, Neustart, Tests, Ablauf.
import { CONFIG } from "./config.js";

export class PythonRunner {
  constructor() {
    this.worker = null;
    this.zustand = "aus";           // aus | laden | bereit | laeuft | fehler
    this.version = "";
    this.echteEingabe = false;
    this.beobachter = new Set();
    this.job = null;
    this.naechsteId = 1;
    this.bereitPromise = null;
  }
  beobachte(fn) { this.beobachter.add(fn); fn(this.info()); return () => this.beobachter.delete(fn); }
  info() { return { zustand: this.zustand, version: this.version, echteEingabe: this.echteEingabe, statusText: this.statusText || "" }; }
  melde(text) { if (text !== undefined) this.statusText = text; for (const f of this.beobachter) f(this.info()); }

  start() {
    if (this.bereitPromise) return this.bereitPromise;
    this.zustand = "laden"; this.melde("Python wird geladen …");
    this.worker = new Worker(new URL("./py-worker.js", import.meta.url));
    const msg = { type: "init" };
    if (self.crossOriginIsolated && typeof SharedArrayBuffer !== "undefined") {
      this.sab = new SharedArrayBuffer(12 + 8192);
      this.flag = new Int32Array(this.sab, 0, 2);
      this.len = new Int32Array(this.sab, 8, 1);
      this.bytes = new Uint8Array(this.sab, 12);
      this.interruptSab = new SharedArrayBuffer(1);
      this.interrupt = new Uint8Array(this.interruptSab);
      msg.sab = this.sab; msg.interrupt = this.interruptSab;
    } else { this.sab = null; this.interrupt = null; }
    this.bereitPromise = new Promise((resolve, reject) => {
      this.worker.onmessage = (ev) => this.nachricht(ev.data, resolve, reject);
      this.worker.onerror = (e) => { this.zustand = "fehler"; this.melde("Python konnte nicht geladen werden: " + (e.message || "")); reject(e); };
    });
    this.worker.postMessage(msg);
    return this.bereitPromise;
  }

  nachricht(m, resolve, reject) {
    if (!m || typeof m.type !== "string") return;
    if (m.type === "status") { this.melde(String(m.text)); return; }
    if (m.type === "ready") { this.zustand = "bereit"; this.version = String(m.version); this.echteEingabe = !!m.sab; this.melde("Python " + this.version + " bereit"); resolve(); return; }
    if (m.type === "init-error") { this.zustand = "fehler"; this.melde("Python konnte nicht geladen werden: " + m.text); reject(new Error(m.text)); return; }
    const j = this.job;
    if (!j || m.id !== j.id) return;
    if (m.type === "stdout") j.onOut && j.onOut(String(m.text), !!m.echo);
    else if (m.type === "stderr") j.onErr && j.onErr(String(m.text));
    else if (m.type === "visual") { try { j.onVisual && j.onVisual(JSON.parse(m.data)); } catch (e) { /* ungültig */ } }
    else if (m.type === "input-request") this.eingabeAnfordern(j, String(m.prompt));
    else if (m.type === "done") this.fertig(j, m.ergebnis);
  }

  async eingabeAnfordern(j, prompt) {
    j.wartetAufEingabe = true;
    let text = null;
    try { text = j.onInput ? await j.onInput(prompt) : null; } catch (e) { text = null; }
    j.wartetAufEingabe = false;
    j.start = Date.now();
    if (!this.sab || this.job !== j) return;
    if (text === null) { Atomics.store(this.flag, 0, 2); Atomics.notify(this.flag, 0); return; }
    const b = new TextEncoder().encode(String(text)).slice(0, this.bytes.length);
    this.bytes.set(b); this.len[0] = b.length;
    Atomics.store(this.flag, 0, 1); Atomics.notify(this.flag, 0);
  }

  fertig(j, ergebnisText) {
    clearInterval(j.waechter);
    this.job = null;
    if (this.zustand === "laeuft") this.zustand = "bereit";
    this.melde("Python " + this.version + " bereit");
    let e; try { e = JSON.parse(ergebnisText); } catch (x) { e = { ok: false, fehler: { typ: "Fehler", text: "Unlesbares Ergebnis" } }; }
    j.resolve(e);
  }

  async auftrag(typ, daten, rueckrufe = {}, grenzeSek = CONFIG.laufzeit.abbruchNachSek) {
    await this.start();
    if (this.job) throw new Error("Es läuft bereits ein Programm. Beende es zuerst.");
    const id = this.naechsteId++;
    if (this.interrupt) this.interrupt[0] = 0;
    return new Promise((resolve) => {
      const j = { id, resolve, ...rueckrufe, start: Date.now(), gewarnt: false, wartetAufEingabe: false };
      this.job = j; this.zustand = "laeuft"; this.melde("Programm läuft …");
      j.waechter = setInterval(() => {
        if (j.wartetAufEingabe) return;
        const s = (Date.now() - j.start) / 1000;
        if (!j.gewarnt && s > CONFIG.laufzeit.warnungNachSek) { j.gewarnt = true; j.onWarnung && j.onWarnung(); }
        if (s > grenzeSek) { j.onErr && j.onErr(`\nDas Programm wurde nach ${grenzeSek} Sekunden automatisch beendet. Prüfe, ob eine Schleife nie endet.\n`); this.stop(); }
      }, 500);
      this.worker.postMessage({ type: typ, id, ...daten });
    });
  }

  ausfuehren(code, opt = {}) {
    return this.auftrag("run", { code, eingaben: opt.eingaben || [], dateiname: opt.dateiname || "haustier.py" },
      { onOut: opt.onOut, onErr: opt.onErr, onInput: opt.onInput, onVisual: opt.onVisual, onWarnung: opt.onWarnung });
  }
  testen(code, testcode, regeln) {
    return this.auftrag("test", { code, testcode, regeln }, {}, CONFIG.laufzeit.testAbbruchNachSek);
  }
  ablauf(code, opt = {}) {
    return this.auftrag("trace", { code, max: opt.max || CONFIG.laufzeit.traceMaxSchritte, dateiname: opt.dateiname || "beispiel.py", eingaben: opt.eingaben || [] },
      { onInput: opt.onInput }, CONFIG.laufzeit.testAbbruchNachSek * 2);
  }
  untersuchen() { return this.auftrag("inspect", {}, {}, 5); }

  // Abbruch: zuerst sanft (KeyboardInterrupt), sonst Worker beenden und neu starten.
  stop() {
    const j = this.job;
    if (!j) return;
    if (j.wartetAufEingabe && this.sab) { Atomics.store(this.flag, 0, 2); Atomics.notify(this.flag, 0); }
    if (this.interrupt) {
      this.interrupt[0] = 2;
      setTimeout(() => { if (this.job === j) this.neustart("Das Programm reagierte nicht. Python wurde neu gestartet."); }, 1500);
    } else {
      this.neustart("Programm abgebrochen. Python wurde neu gestartet.");
    }
  }
  neustart(grund = "Python wird neu gestartet.") {
    const j = this.job;
    if (this.worker) this.worker.terminate();
    this.worker = null; this.bereitPromise = null; this.job = null;
    if (j) { clearInterval(j.waechter); j.onErr && j.onErr("\n" + grund + "\n"); j.resolve({ ok: false, abgebrochen: true, fehler: { typ: "Abbruch", text: grund } }); }
    this.zustand = "aus";
    return this.start();
  }
}

export const python = new PythonRunner();

// Verständliche Erläuterungen häufiger Fehlermeldungen
export const FEHLERHILFE = {
  SyntaxError: "Python versteht eine Zeile nicht. Prüfe Doppelpunkte nach class, def, if, for, while sowie Klammern und Anführungszeichen. Der Fehler steht oft in der angegebenen Zeile oder kurz davor.",
  IndentationError: "Die Einrückung passt nicht. Alles, was zu einer Klasse, Methode, if oder Schleife gehört, wird gleich weit eingerückt (vier Leerzeichen je Ebene).",
  TabError: "Tabulatoren und Leerzeichen sind gemischt. Nutze für Einrückungen nur Leerzeichen.",
  NameError: "Ein Name ist unbekannt. Häufige Ursachen: Tippfehler, Variable noch nicht angelegt, oder in einer Methode fehlt self. vor dem Attribut.",
  AttributeError: "Das Objekt hat dieses Attribut oder diese Methode nicht. Prüfe die Schreibweise, ob das Attribut im Konstruktor angelegt wird und ob es privat ist (dann nur über eine Methode erreichbar).",
  TypeError: "Ein Wert hat den falschen Typ oder eine Methode wurde mit der falschen Anzahl von Argumenten aufgerufen. Fehlt self als erster Parameter in der Methodendefinition?",
  ValueError: "Ein Wert ist ungeeignet, z. B. int(\"abc\"). Prüfe Eingaben, bevor du sie umwandelst.",
  ZeroDivisionError: "Es wurde durch null geteilt.",
  IndexError: "Ein Listenindex liegt außerhalb der Liste. Listen beginnen bei Index 0.",
  KeyError: "Ein Schlüssel fehlt im Wörterbuch (dict).",
  RecursionError: "Eine Methode ruft sich endlos selbst auf. Häufige Ursache: In einer überschriebenen Methode fehlt super(), stattdessen ruft sie sich selbst auf.",
  UnboundLocalError: "Eine Variable wird benutzt, bevor sie in der Methode einen Wert hat. Meist fehlt self. vor einem Attribut.",
  EOFError: "input() hat keine Eingabe erhalten. Wurde das Programm abgebrochen, oder fehlen vorab eingetragene Eingaben?",
  KeyboardInterrupt: "Das Programm wurde abgebrochen.",
  Abbruch: "Das Programm wurde abgebrochen.",
};
