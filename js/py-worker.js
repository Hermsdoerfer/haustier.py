// Python-Ausführung in einem eigenen Web Worker (Pyodide).
// Der Worker blockiert nie die Oberfläche. Er kann jederzeit beendet und neu gestartet werden.
/* global loadPyodide */
"use strict";

const BASIS = self.location.href.replace(/js\/py-worker\.js.*$/, "");
let pyodide = null;
let inputSAB = null, inputFlag = null, inputLen = null, inputBytes = null;
let laufId = null;
let vorgabeEingaben = [];

function post(m) { self.postMessage(m); }

// -------- Eingabe (input) --------
// Mit SharedArrayBuffer: echte, blockierende Eingabe über die Oberfläche.
// Ohne SharedArrayBuffer: vorab eingetragene Eingaben werden der Reihe nach verwendet.
self.luEingabe = function (prompt) {
  if (inputSAB) {
    Atomics.store(inputFlag, 0, 0);
    post({ type: "input-request", id: laufId, prompt: String(prompt) });
    Atomics.wait(inputFlag, 0, 0);
    const status = Atomics.load(inputFlag, 0);
    if (status === 2) return null;      // Abbruch
    const n = inputLen[0];
    const text = new TextDecoder().decode(inputBytes.slice(0, n));
    return text;
  }
  if (vorgabeEingaben.length) {
    const t = vorgabeEingaben.shift();
    post({ type: "stdout", id: laufId, text: String(prompt) + t + "\n", echo: true });
    return t;
  }
  return null;
};
self.luVisual = function (json) { post({ type: "visual", id: laufId, data: String(json) }); };

const PY_SETUP = String.raw`
import sys, builtins, json, traceback, types, io

class _LUEingabeFehler(Exception):
    pass

import js as _lu_js_tmp
_lu_eingabe_js = _lu_js_tmp.luEingabe
del _lu_js_tmp

def _lu_input(prompt=""):
    sys.stdout.flush()
    r = _lu_eingabe_js(str(prompt))
    if r is None:
        raise EOFError("Keine Eingabe vorhanden. Programm wurde abgebrochen oder es wurden nicht genug Eingaben vorab eingetragen.")
    return str(r)

_lu_send_visual = None
def _lu_init_visual():
    global _lu_send_visual
    import js as _j
    f = _j.luVisual
    def send(daten):
        f(json.dumps(daten, ensure_ascii=False, default=str))
    _lu_send_visual = send
_lu_init_visual()

def _lu_wert(o, a):
    """Liest Attributwerte, auch private (Name Mangling), nur für Visualisierung und Tests."""
    d = getattr(o, "__dict__", {})
    if a in d:
        return d[a]
    for k, v in d.items():
        if k.endswith("__" + a) and k.startswith("_"):
            return v
    g = getattr(o, "get_" + a, None)
    if callable(g):
        try:
            return g()
        except Exception:
            pass
    return None

def _lu_ist_nutzerobjekt(o):
    t = type(o)
    return getattr(t, "__module__", "") in ("__main__", "lernumgebung_test", "beispiel") and hasattr(o, "__dict__") and not isinstance(o, type) and not isinstance(o, types.FunctionType)

def _lu_kurz(v):
    try:
        r = repr(v)
    except Exception:
        r = "<?>"
    return r if len(r) < 60 else r[:57] + "..."

def _lu_snapshot_objekt(o, name=None):
    attrs = {}
    for k, v in getattr(o, "__dict__", {}).items():
        sichtbar = k
        privat = False
        if k.startswith("_") and "__" in k[1:]:
            teil = k.split("__", 1)
            if len(teil) == 2 and teil[0].startswith("_"):
                sichtbar = "__" + teil[1]
                privat = True
        attrs[sichtbar] = {"wert": _lu_kurz(v), "privat": privat, "intern": k}
    return {"id": id(o), "variable": name, "klasse": type(o).__name__,
            "oberklassen": [c.__name__ for c in type(o).__mro__[1:] if c is not object],
            "attribute": attrs,
            "hunger": _lu_wert(o, "hunger"), "energie": _lu_wert(o, "energie"), "laune": _lu_wert(o, "laune"),
            "name": str(getattr(o, "name", "")) if hasattr(o, "name") else ""}

def _lu_objekte_in(ns):
    gefunden = {}
    for k, v in list(ns.items()):
        if k.startswith("_"):
            continue
        if _lu_ist_nutzerobjekt(v):
            gefunden.setdefault(id(v), _lu_snapshot_objekt(v, k))
        elif isinstance(v, (list, tuple)):
            for i, e in enumerate(v):
                if _lu_ist_nutzerobjekt(e):
                    gefunden.setdefault(id(e), _lu_snapshot_objekt(e, f"{k}[{i}]"))
        elif isinstance(v, dict):
            for kk, e in v.items():
                if _lu_ist_nutzerobjekt(e):
                    gefunden.setdefault(id(e), _lu_snapshot_objekt(e, f"{k}[{kk!r}]"))
    return list(gefunden.values())

# Modul "lernumgebung": optionale Schnittstelle zur grafischen Darstellung eigener Objekte
_lu_mod = types.ModuleType("lernumgebung")
def _zeige(*objekte, titel=""):
    """Zeigt Objekte in der Visualisierung der Lernumgebung an."""
    daten = {"titel": str(titel), "objekte": [_lu_snapshot_objekt(o, getattr(o, "name", None)) for o in objekte]}
    _lu_send_visual(daten)
_lu_mod.zeige = _zeige
sys.modules["lernumgebung"] = _lu_mod

_lu_letzter_ns = {}

def _lu_fehlerinfo(e, dateiname):
    info = {"typ": type(e).__name__, "text": str(e), "zeile": None, "traceback": ""}
    if isinstance(e, SyntaxError) and e.filename == dateiname:
        info["zeile"] = e.lineno
    tb = e.__traceback__
    while tb is not None:
        if tb.tb_frame.f_code.co_filename == dateiname:
            info["zeile"] = tb.tb_lineno
        tb = tb.tb_next
    lines = traceback.format_exception(type(e), e, e.__traceback__)
    # interne Rahmen der Lernumgebung ausblenden
    gefiltert = [l for l in lines if "<exec>" not in l and "_lu_" not in l and "pyodide" not in l]
    info["traceback"] = "".join(gefiltert)
    return info

def _lu_neuer_ns(name):
    return {"__name__": name, "__builtins__": builtins}

def _lu_ausfuehren(code, dateiname="haustier.py"):
    global _lu_letzter_ns
    builtins.input = _lu_input
    ns = _lu_neuer_ns("__main__")
    _lu_letzter_ns = ns
    try:
        exec(compile(code, dateiname, "exec"), ns)
        sys.stdout.flush()
        return json.dumps({"ok": True})
    except KeyboardInterrupt:
        sys.stdout.flush()
        return json.dumps({"ok": False, "abgebrochen": True, "fehler": {"typ": "KeyboardInterrupt", "text": "Programm wurde abgebrochen.", "zeile": None, "traceback": ""}})
    except BaseException as e:
        sys.stdout.flush()
        return json.dumps({"ok": False, "fehler": _lu_fehlerinfo(e, dateiname)})

def _lu_untersuchen():
    return json.dumps(_lu_objekte_in(_lu_letzter_ns), ensure_ascii=False, default=str)

# ---------------- Tests ----------------
class TestFehler(Exception):
    def __init__(self, erwartet, tatsaechlich, hinweis=""):
        super().__init__(erwartet)
        self.erwartet = erwartet
        self.tatsaechlich = tatsaechlich
        self.hinweis = hinweis

def _lu_tests(code, testcode, regeln_json):
    builtins_input_alt = builtins.input
    class _LuSpielStopp(BaseException):
        pass
    def _kein_input(prompt=""):
        # Beim Testen startet das Spiel nicht: an der ersten Eingabe endet das Hauptprogramm, die Klassen bleiben geladen.
        raise _LuSpielStopp()
    builtins.input = _kein_input
    ausgabe_puffer = io.StringIO()
    alt_out = sys.stdout
    ergebnisse = []
    S = _lu_neuer_ns("lernumgebung_test")
    try:
        sys.stdout = ausgabe_puffer
        try:
            exec(compile(code, "haustier.py", "exec"), S)
            ladefehler = None
        except _LuSpielStopp:
            ladefehler = None
        except BaseException as e:
            ladefehler = _lu_fehlerinfo(e, "haustier.py")
        regeln = json.loads(regeln_json)
        tests = []
        def test(name, konzept="", hinweis="", wissen=""):
            def deko(f):
                tests.append((name, konzept, hinweis, wissen, f))
                return f
            return deko
        def erwarte(bedingung, erwartet, tatsaechlich="", hinweis=""):
            if not bedingung:
                raise TestFehler(erwartet, tatsaechlich, hinweis)
        def klasse(n):
            k = S.get(n)
            if not isinstance(k, type):
                raise TestFehler(f"Es gibt eine Klasse {n}.", f"Keine Klasse mit dem Namen {n} gefunden.", "Prüfe die Schreibweise (Groß- und Kleinschreibung) und ob die Klasse mit class definiert ist.")
            return k
        T = _lu_neuer_ns("testdefinition")
        T.update({"S": S, "test": test, "erwarte": erwarte, "klasse": klasse, "wert": _lu_wert, "R": regeln, "TestFehler": TestFehler})
        if ladefehler is None:
            exec(compile(testcode, "<tests>", "exec"), T)
            for (name, konzept, hinweis, wissen, f) in tests:
                eintrag = {"name": name, "konzept": konzept, "wissen": wissen, "ok": False, "erwartet": "", "tatsaechlich": "", "hinweis": hinweis, "zeile": None}
                try:
                    f()
                    eintrag["ok"] = True
                except TestFehler as tf:
                    eintrag["erwartet"] = str(tf.erwartet)
                    eintrag["tatsaechlich"] = str(tf.tatsaechlich)
                    if tf.hinweis:
                        eintrag["hinweis"] = tf.hinweis
                except BaseException as e:
                    fi = _lu_fehlerinfo(e, "haustier.py")
                    eintrag["erwartet"] = "Der Test läuft ohne Fehler durch."
                    eintrag["tatsaechlich"] = f"{fi['typ']}: {fi['text']}" + (f" (Zeile {fi['zeile']} in deinem Programm)" if fi["zeile"] else "")
                    eintrag["zeile"] = fi["zeile"]
                ergebnisse.append(eintrag)
        return json.dumps({"ladefehler": ladefehler, "ergebnisse": ergebnisse, "ausgabe": ausgabe_puffer.getvalue()[-2000:]}, ensure_ascii=False, default=str)
    finally:
        sys.stdout = alt_out
        builtins.input = builtins_input_alt

# ---------------- Ablauf aufzeichnen (Trace) ----------------
def _lu_trace(code, max_schritte, dateiname="beispiel.py"):
    builtins.input = _lu_input
    ns = _lu_neuer_ns("__main__")
    schritte = []
    puffer = io.StringIO()
    alt_out = sys.stdout
    class _Genug(Exception):
        pass
    def snap(frame):
        objs = _lu_objekte_in(ns)
        selbst = frame.f_locals.get("self")
        lok = {}
        if frame.f_code.co_name != "<module>":
            for k, v in frame.f_locals.items():
                if k == "self":
                    continue
                lok[k] = _lu_kurz(v)
        sid = id(selbst) if selbst is not None and _lu_ist_nutzerobjekt(selbst) else None
        if sid is not None and not any(o["id"] == sid for o in objs):
            objs.append(_lu_snapshot_objekt(selbst, None))
        return objs, sid, lok
    def tracer(frame, event, arg):
        if frame.f_code.co_filename != dateiname:
            return None
        if "__qualname__" in frame.f_locals and "__module__" in frame.f_locals and frame.f_code.co_name != "<module>":
            return tracer   # Klassenrumpf nicht aufzeichnen
        if frame.f_lineno == 0:
            return tracer
        if event in ("line", "call", "return"):
            if len(schritte) >= max_schritte:
                raise _Genug()
            objs, sid, lok = snap(frame)
            schritte.append({"ereignis": event, "zeile": frame.f_lineno, "funktion": frame.f_code.co_qualname,
                             "self": sid, "lokal": lok, "objekte": objs, "ausgabe": puffer.getvalue()})
        return tracer
    fehler = None
    abgeschnitten = False
    try:
        sys.stdout = puffer
        sys.settrace(tracer)
        exec(compile(code, dateiname, "exec"), ns)
    except _Genug:
        abgeschnitten = True
    except BaseException as e:
        fehler = _lu_fehlerinfo(e, dateiname)
    finally:
        sys.settrace(None)
        sys.stdout = alt_out
    return json.dumps({"schritte": schritte, "fehler": fehler, "abgeschnitten": abgeschnitten, "ausgabe": puffer.getvalue()}, ensure_ascii=False, default=str)

# Zugriff auf JavaScript für Lernende sperren (keine vollständige Isolation, siehe Dokumentation)
sys.modules["js"] = None
sys.modules["pyodide_js"] = None
`;

function sperreWorkerFunktionen() {
  // Nach dem Laden von Pyodide brauchen wir weder Netzwerk noch Speicher im Worker.
  const sperren = ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "indexedDB", "caches", "importScripts", "Worker", "SharedWorker", "BroadcastChannel", "navigator"];
  // Auch auf den Prototypen sperren (z. B. WorkerGlobalScope.prototype.fetch), sonst wären sie über die Prototypkette erreichbar.
  const ebenen = [];
  for (let o = self; o; o = Object.getPrototypeOf(o)) ebenen.push(o);
  for (const n of sperren) {
    for (const o of ebenen) {
      if (o === self || Object.prototype.hasOwnProperty.call(o, n)) {
        try { Object.defineProperty(o, n, { value: undefined, configurable: false, writable: false }); } catch (e) { /* ignorieren */ }
      }
    }
  }
}

async function init(msg) {
  try {
    post({ type: "status", text: "Python wird geladen …" });
    importScripts(BASIS + "vendor/pyodide/pyodide.js");
    pyodide = await loadPyodide({ indexURL: BASIS + "vendor/pyodide/", fullStdLib: false });
    if (msg.sab) {
      inputSAB = msg.sab;
      inputFlag = new Int32Array(inputSAB, 0, 2);
      inputLen = new Int32Array(inputSAB, 8, 1);
      inputBytes = new Uint8Array(inputSAB, 12);
    }
    if (msg.interrupt) pyodide.setInterruptBuffer(new Uint8Array(msg.interrupt));
    pyodide.setStdout({ write: (buf) => { post({ type: "stdout", id: laufId, text: new TextDecoder().decode(buf) }); return buf.length; } });
    pyodide.setStderr({ write: (buf) => { post({ type: "stderr", id: laufId, text: new TextDecoder().decode(buf) }); return buf.length; } });
    pyodide.runPython(PY_SETUP);
    sperreWorkerFunktionen();
    post({ type: "ready", version: pyodide.version, sab: !!inputSAB });
  } catch (e) {
    post({ type: "init-error", text: String(e && e.message || e) });
  }
}

function aufruf(fn, args) {
  const f = pyodide.globals.get(fn);
  try { return f(...args); } finally { f.destroy && f.destroy(); }
}

self.onmessage = async (ev) => {
  const m = ev.data || {};
  if (m.type === "init") return init(m);
  if (!pyodide) return post({ type: "done", id: m.id, ergebnis: JSON.stringify({ ok: false, fehler: { typ: "Fehler", text: "Python ist noch nicht bereit." } }) });
  laufId = m.id;
  vorgabeEingaben = Array.isArray(m.eingaben) ? m.eingaben.slice() : [];
  let ergebnis;
  try {
    if (m.type === "run") ergebnis = aufruf("_lu_ausfuehren", [m.code, m.dateiname || "haustier.py"]);
    else if (m.type === "test") ergebnis = aufruf("_lu_tests", [m.code, m.testcode, m.regeln]);
    else if (m.type === "trace") ergebnis = aufruf("_lu_trace", [m.code, m.max || 600, m.dateiname || "beispiel.py"]);
    else if (m.type === "inspect") ergebnis = aufruf("_lu_untersuchen", []);
    else ergebnis = JSON.stringify({ ok: false });
  } catch (e) {
    ergebnis = JSON.stringify({ ok: false, fehler: { typ: "InternerFehler", text: String(e && e.message || e) } });
  }
  post({ type: "done", id: m.id, ergebnis });
};
