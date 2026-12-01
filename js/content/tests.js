// Automatisierte Python-Tests. Sie prüfen Verhalten (Ausführung), nicht den Wortlaut des Quellcodes.
// Verfügbar im Testcode: S (Namensraum des Schülerprogramms), test, erwarte, klasse, wert, R (Regeln aus config.js)

const VORSPANN = `
def neu(kl="Haustier", name="Test"):
    K = klasse(kl)
    try:
        return K(name)
    except TypeError as e:
        erwarte(False, f'{kl}("{name}") erzeugt ein Objekt.', f"TypeError: {e}", "Der Konstruktor braucht genau einen Parameter nach self: def __init__(self, name):")

def werte(o):
    return {a: wert(o, a) for a in ("hunger", "energie", "laune")}

def nach(start, *methoden, begrenzt=False):
    w = dict(start)
    for m in methoden:
        for a in ("hunger", "energie", "laune"):
            w[a] = w[a] + R["methoden"][m][a]
            if begrenzt:
                w[a] = max(R["grenzen"]["min"], min(R["grenzen"]["max"], w[a]))
    return w

def methode_da(K, m):
    erwarte(callable(getattr(K, m, None)), f"Die Klasse {K.__name__} hat eine Methode {m}().", f"{m}() fehlt.", f"Definiere die Methode mit def {m}(self): innerhalb der Klasse.")

def ruhig(f, *a):
    import io, sys
    alt = sys.stdout
    sys.stdout = io.StringIO()
    try:
        return f(*a)
    finally:
        sys.stdout = alt
`;

export const TESTS = {
  // ---------------------------------------------------------------- Kapitel 2
  w2: { titel: "Kapitel 2: eigene Haustierklasse", code: VORSPANN + `
@test("Es gibt eine Klasse Haustier", konzept="Klasse", wissen="klasse")
def _():
    klasse("Haustier")

@test("Der Konstruktor speichert den Namen", konzept="Konstruktor", wissen="konstruktor",
      hinweis="Der Konstruktor beginnt mit def __init__(self, name): und speichert den Namen mit self.name = name.")
def _():
    t = neu("Haustier", "Bello")
    erwarte(getattr(t, "name", None) == "Bello", 'Nach Haustier("Bello") gilt objekt.name == "Bello".', f"name ist {getattr(t, 'name', None)!r}")

@test("Startwerte: Hunger 30, Energie 70, Laune 60", konzept="Konstruktor", wissen="attributwert",
      hinweis="Alle Startwerte werden im Konstruktor mit self.attribut = wert festgelegt.")
def _():
    t = neu()
    erwarte(werte(t) == R["start"], f"Startwerte {R['start']}", f"Startwerte {werte(t)}")

@test("Die Methoden fuettern, spielen, schlafen und zeit_vergeht sind vorhanden", konzept="Methode", wissen="methode")
def _():
    K = klasse("Haustier")
    for m in ("fuettern", "spielen", "schlafen", "zeit_vergeht"):
        methode_da(K, m)

@test("fuettern() verändert die Attributwerte nach den Spielregeln", konzept="Methode", wissen="methode")
def _():
    t = neu(); s0 = werte(t); ruhig(t.fuettern)
    soll = nach(s0, "fuettern")
    erwarte(werte(t) == soll, f"nach fuettern(): {soll}", f"nach fuettern(): {werte(t)}", "Vergleiche deine Methode mit der Spielregel: Hunger −30, Laune +5.")

@test("spielen() verändert die Attributwerte nach den Spielregeln", konzept="Methode", wissen="methode")
def _():
    t = neu(); s0 = werte(t); ruhig(t.spielen)
    soll = nach(s0, "spielen")
    erwarte(werte(t) == soll, f"nach spielen(): {soll}", f"nach spielen(): {werte(t)}", "Spielregel: Hunger +10, Energie −15, Laune +20.")

@test("spielen() und danach schlafen() ergeben die erwarteten Werte", konzept="Zustand", wissen="zustand")
def _():
    t = neu(); s0 = werte(t); ruhig(t.spielen); ruhig(t.schlafen)
    soll = nach(s0, "spielen", "schlafen")
    erwarte(werte(t) == soll, f"nach spielen() und schlafen(): {soll}", f"{werte(t)}", "Spielregel schlafen(): Hunger +10, Energie +40.")

@test("zeit_vergeht() verändert die Attributwerte nach den Spielregeln", konzept="Methode", wissen="methode")
def _():
    t = neu(); s0 = werte(t); ruhig(t.zeit_vergeht)
    soll = nach(s0, "zeit_vergeht")
    erwarte(werte(t) == soll, f"nach zeit_vergeht(): {soll}", f"{werte(t)}", "Spielregel: Hunger +8, Energie −5, Laune −5.")

@test("Zwei Objekte sind unabhängig voneinander", konzept="Objekt", wissen="objekt",
      hinweis="Jedes Objekt speichert eigene Werte über self. Prüfe, ob du in einer Methode wirklich self.attribut veränderst.")
def _():
    a = neu("Haustier", "A"); b = neu("Haustier", "B")
    b0 = werte(b)
    ruhig(a.spielen); ruhig(a.spielen)
    erwarte(werte(b) == b0, "Objekt b behält seine Werte, wenn nur a spielt.", f"b hat {werte(b)}")

@test("Mindestens eine eigene Methode", konzept="Methode", wissen="methode",
      hinweis="Ergänze die eigene Methode von deiner Klassenkarte (Hefter, DS 1). Sie soll mindestens einen Attributwert verändern.")
def _():
    K = klasse("Haustier")
    eigene = [n for n, v in vars(K).items() if callable(v) and n not in R["standard"] and not n.startswith("__")]
    erwarte(eigene, "Die Klasse hat mindestens eine Methode, die nicht zu den vorgegebenen gehört.", "Keine eigene Methode gefunden.")
    import inspect
    t = neu()
    for n in eigene:
        f = getattr(t, n)
        try:
            if len(inspect.signature(f).parameters) == 0:
                ruhig(f)
        except TypeError:
            pass
`},

  // ---------------------------------------------------------------- Kapitel 3
  w3: { titel: "Kapitel 3: gekapselte Haustierklasse", code: VORSPANN + `
@test("Hunger, Energie und Laune sind privat", konzept="Kapselung", wissen="kapselung",
      hinweis="Private Attribute beginnen mit zwei Unterstrichen: self.__hunger. Ersetze alle Stellen in der Klasse.")
def _():
    t = neu()
    offen = [a for a in ("hunger", "energie", "laune") if a in vars(t)]
    erwarte(not offen, "Keines der drei Attribute ist von außen direkt unter seinem Namen erreichbar.", "Öffentlich sind noch: " + ", ".join(offen))

@test("get-Methoden liefern die Startwerte", konzept="get-Methode", wissen="getmethode",
      hinweis="Jede get-Methode gibt den Wert mit return zurück, z. B. return self.__laune.")
def _():
    t = neu()
    for a in ("hunger", "energie", "laune"):
        g = getattr(t, "get_" + a, None)
        erwarte(callable(g), f"Es gibt eine Methode get_{a}().", f"get_{a}() fehlt.")
        erwarte(g() == R["start"][a], f"get_{a}() liefert {R['start'][a]}.", f"get_{a}() liefert {g()!r}.")

@test("Der Name bleibt öffentlich lesbar", konzept="Schnittstelle", wissen="schnittstelle")
def _():
    t = neu("Haustier", "Mimi")
    erwarte(getattr(t, "name", None) == "Mimi", "objekt.name liefert den Namen.", f"{getattr(t, 'name', None)!r}")

@test("Dreimal füttern: Hunger bleibt bei 0", konzept="gültiger Zustand", wissen="zustand",
      hinweis="Begrenze die Werte nach jeder Änderung auf den Bereich 0 bis 100, z. B. mit einer Hilfsmethode __begrenzen().")
def _():
    t = neu()
    for _i in range(3): ruhig(t.fuettern)
    erwarte(wert(t, "hunger") == 0, "Hunger 0", f"Hunger {wert(t, 'hunger')}")

@test("Werte steigen nie über 100", konzept="gültiger Zustand", wissen="zustand")
def _():
    t = neu()
    ruhig(t.schlafen); ruhig(t.schlafen)
    for _i in range(3): ruhig(t.spielen)
    w = werte(t)
    erwarte(all(0 <= v <= 100 for v in w.values()), "Alle Werte liegen zwischen 0 und 100.", f"{w}")

@test("Spielen nur mit ausreichend Energie", konzept="Methode prüft Regeln", wissen="kapselung",
      hinweis="Prüfe in spielen() mit if, ob die Energie mindestens 15 beträgt. Sonst ändert sich nichts.")
def _():
    t = neu()
    for _i in range(10): ruhig(t.spielen)
    e = wert(t, "energie")
    erwarte(e is not None and e >= 0, "Energie bleibt gültig.", f"Energie {e}")
    vorher = werte(t)
    if vorher["energie"] < R["mindest"]:
        ruhig(t.spielen)
        erwarte(werte(t) == vorher, "Ein müdes Tier spielt nicht; die Werte bleiben gleich.", f"vorher {vorher}, nachher {werte(t)}")
    else:
        erwarte(False, f"Nach zehnmal Spielen ist die Energie unter {R['mindest']}.", f"Energie {vorher['energie']}")

@test("Schummeln von außen ändert den echten Wert nicht", konzept="Kapselung", wissen="kapselung")
def _():
    t = neu()
    vorher = t.get_laune()
    t.laune = 9999
    erwarte(t.get_laune() == vorher, f"get_laune() liefert weiterhin {vorher}.", f"get_laune() liefert {t.get_laune()!r}")

@test("Objekte bleiben unabhängig", konzept="Objekt", wissen="objekt")
def _():
    a = neu("Haustier", "A"); b = neu("Haustier", "B")
    b0 = werte(b)
    ruhig(a.fuettern)
    erwarte(werte(b) == b0, "b behält seine Werte, wenn nur a gefüttert wird.", f"b hat {werte(b)}")

@test("_aendern() ist die eine Stelle, an der Werte geändert werden", konzept="Hilfsmethode", wissen="kapselung",
      hinweis="def _aendern(self, hunger=0, energie=0, laune=0): addiert die Änderungen und begrenzt jeden Wert. Die Unterklassen in DS 4 brauchen diese Methode.")
def _():
    t = neu()
    f = getattr(t, "_aendern", None)
    erwarte(callable(f), "Es gibt eine Methode _aendern(hunger, energie, laune).", "_aendern() fehlt.")
    f(hunger=-100, energie=5, laune=100)
    erwarte(werte(t) == {"hunger": 0, "energie": 75, "laune": 100}, "_aendern(hunger=-100, energie=5, laune=100) ergibt 0, 75, 100.", f"{werte(t)}")
`},

  // ---------------------------------------------------------------- Kapitel 4
  w4: { titel: "Kapitel 4: Tierarten mit Vererbung", code: VORSPANN + `
ARTEN = ("Hund", "Katze", "Hamster")

@test("Hund, Katze und Hamster erben von Haustier", konzept="Vererbung", wissen="vererbung",
      hinweis="Eine Unterklasse nennt ihre Oberklasse in Klammern: class Katze(Haustier):")
def _():
    H = klasse("Haustier")
    for a in ARTEN:
        K = klasse(a)
        erwarte(issubclass(K, H), f"{a} ist Unterklasse von Haustier.", f"{a} erbt nicht von Haustier.")

@test("Gemeinsames wird geerbt, nicht kopiert", konzept="Vererbung", wissen="vererbung",
      hinweis="fuettern() steht nur in der Oberklasse. Lösche kopierte Methoden aus den Unterklassen, wenn sie unverändert sind.")
def _():
    for a in ARTEN:
        K = klasse(a)
        erwarte("fuettern" not in vars(K), f"{a} definiert fuettern() nicht neu, sondern erbt es.", f"{a} enthält eine eigene Kopie von fuettern().")

@test("laut_geben(): ..., Wuff!, Miau., Fiep!", konzept="Überschreiben", wissen="ueberschreiben")
def _():
    soll = {"Haustier": "...", "Hund": "Wuff!", "Katze": "Miau.", "Hamster": "Fiep!"}
    for k, s in soll.items():
        t = neu(k)
        erwarte(callable(getattr(t, "laut_geben", None)), f"{k} hat laut_geben().", "laut_geben() fehlt.")
        ist = t.laut_geben()
        erwarte(ist == s, f'{k}().laut_geben() liefert "{s}"', f"liefert {ist!r}", "laut_geben() gibt den Laut mit return zurück, nicht mit print.")

@test("Hund: spielen() ist überschrieben (Gassi)", konzept="Überschreiben", wissen="ueberschreiben")
def _():
    t = neu("Hund"); s = werte(t); ruhig(t.spielen)
    g = R["tierarten"]["Hund"]["eigene"]["spielen"]
    soll = {"hunger": s["hunger"] + g["hunger"], "energie": s["energie"] + g["energie"], "laune": min(100, s["laune"] + g["laune"])}
    erwarte(werte(t) == soll, f"nach Gassi: {soll}", f"{werte(t)}", "Gassi: Hunger +15, Energie −20, Laune +30.")

@test("Katze: schlafen() ist überschrieben", konzept="Überschreiben", wissen="ueberschreiben")
def _():
    t = neu("Katze"); s = werte(t); ruhig(t.schlafen)
    g = R["tierarten"]["Katze"]["eigene"]["schlafen"]
    soll = {a: max(0, min(100, s[a] + g[a])) for a in ("hunger", "energie", "laune")}
    erwarte(werte(t) == soll, f"nach schlafen(): {soll}", f"{werte(t)}", "Katze: Hunger +5, Energie +50, Laune +5; Werte begrenzen.")

@test("Hamster: zeit_vergeht() ist mit super() erweitert", konzept="super()", wissen="super",
      hinweis="Rufe zuerst super().zeit_vergeht() auf und ändere danach zusätzlich den Hunger um +4.")
def _():
    t = neu("Hamster"); s0 = werte(t); ruhig(t.zeit_vergeht)
    soll = nach(s0, "zeit_vergeht"); soll["hunger"] += 4
    erwarte(werte(t) == soll, f"nach zeit_vergeht(): {soll}", f"{werte(t)}")

@test("Hund: zeit_vergeht() ist mit super() erweitert", konzept="super()", wissen="super")
def _():
    t = neu("Hund"); s0 = werte(t); ruhig(t.zeit_vergeht)
    soll = nach(s0, "zeit_vergeht"); soll["laune"] -= 3
    erwarte(werte(t) == soll, f"nach zeit_vergeht(): {soll}", f"{werte(t)}")

@test("Polymorphie: derselbe Aufruf, unterschiedliche Reaktion", konzept="Polymorphie", wissen="polymorphie")
def _():
    tiere = [neu(a) for a in ARTEN]
    laute = [t.laut_geben() for t in tiere]
    erwarte(len(set(laute)) == 3, "Die drei Tierarten antworten auf laut_geben() unterschiedlich.", f"{laute}")
`},

  // ---------------------------------------------------------------- Kapitel 5
  w5: { titel: "Kapitel 5: eigenes Spiel", code: VORSPANN + `
@test("Das Programm lässt sich laden", konzept="Testen", wissen="testen",
      hinweis="Die Tests laden dein Programm bis zur ersten Eingabe mit input(). Klassen und Testfunktionen müssen deshalb über dem Spielstart stehen.")
def _():
    klasse("Haustier")

@test("Kapselung bleibt erhalten", konzept="Kapselung", wissen="kapselung")
def _():
    t = neu()
    for _i in range(4): ruhig(t.fuettern)
    erwarte(wert(t, "hunger") == 0 and "hunger" not in vars(t), "Hunger privat und nie unter 0.", f"{werte(t)}")

@test("Tierarten erben weiterhin von Haustier", konzept="Vererbung", wissen="vererbung")
def _():
    H = klasse("Haustier")
    unter = [n for n, v in S.items() if isinstance(v, type) and issubclass(v, H) and v is not H]
    erwarte(len(unter) >= 3, "Mindestens drei Unterklassen von Haustier.", f"gefunden: {unter}")

TESTFUNKTIONEN = sorted([n for n, v in S.items() if n.startswith("test_") and callable(v)])

@test(f"Eigene Testfälle vorhanden ({len(TESTFUNKTIONEN)} gefunden)", konzept="Testen", wissen="testen",
      hinweis="Schreibe eigene Testfunktionen, deren Name mit test_ beginnt, z. B. def test_hamster_frisst(): mit assert.")
def _():
    erwarte(len(TESTFUNKTIONEN) >= 2, "Mindestens zwei eigene Testfunktionen (test_...).", f"{len(TESTFUNKTIONEN)} gefunden")

for _name in TESTFUNKTIONEN:
    def _mache(n):
        @test(f"Eigener Test: {n}()", konzept="Testen", wissen="testen")
        def _():
            try:
                ruhig(S[n])
            except AssertionError as e:
                erwarte(False, f"{n}() läuft ohne fehlgeschlagene assert-Anweisung.", f"assert fehlgeschlagen {e}", "Vergleiche den erwarteten Wert in deinem Test mit dem tatsächlichen Verhalten deines Programms.")
    _mache(_name)
`},

  // ---------------------------------------------------------------- Transfer Schließfach
  schliessfach: { titel: "Transfer: Schließfach", code: `
def K():
    return klasse("Schliessfach")

@test("Ein Schließfach lässt sich erzeugen", konzept="Klasse", wissen="konstruktor")
def _():
    f = K()(17, "1234", "Sportzeug")
    erwarte(getattr(f, "nummer", None) == 17, "Die Nummer ist öffentlich lesbar.", f"{getattr(f, 'nummer', None)!r}")

@test("Code und Inhalt sind privat", konzept="Kapselung", wissen="kapselung", hinweis="self.__code und self.__inhalt")
def _():
    f = K()(17, "1234", "Sportzeug")
    erwarte("code" not in vars(f) and "inhalt" not in vars(f), "code und inhalt sind nicht direkt erreichbar.", f"öffentlich: {[a for a in ('code','inhalt') if a in vars(f)]}")

@test("oeffnen(): falscher Code wird abgelehnt", konzept="Schnittstelle", wissen="schnittstelle")
def _():
    f = K()(17, "1234", "Sportzeug")
    erwarte(f.oeffnen("0000") == "Falscher Code", 'oeffnen("0000") liefert "Falscher Code"', f"{f.oeffnen('0000')!r}", "Gib den Text mit return zurück.")

@test("oeffnen(): richtiger Code liefert den Inhalt", konzept="Schnittstelle", wissen="schnittstelle")
def _():
    f = K()(17, "1234", "Sportzeug")
    erwarte(f.oeffnen("1234") == "Sportzeug", 'oeffnen("1234") liefert "Sportzeug"', f"{f.oeffnen('1234')!r}")

@test("code_aendern(): nur mit altem Code und genau vier Zeichen", konzept="Methode prüft Regeln", wissen="kapselung")
def _():
    import io, sys
    f = K()(17, "1234", "Sportzeug")
    alt = sys.stdout; sys.stdout = io.StringIO()
    try:
        f.code_aendern("1234", "99")
        kurz_ok = f.oeffnen("1234") == "Sportzeug"
        f.code_aendern("0000", "5555")
        falsch_ok = f.oeffnen("1234") == "Sportzeug"
        f.code_aendern("1234", "4321")
        neu_ok = f.oeffnen("4321") == "Sportzeug"
    finally:
        sys.stdout = alt
    erwarte(kurz_ok, "Ein zu kurzer neuer Code wird abgelehnt.", "Der Code wurde trotzdem geändert.")
    erwarte(falsch_ok, "Mit falschem altem Code wird nichts geändert.", "Der Code wurde trotzdem geändert.")
    erwarte(neu_ok, "Mit richtigem altem Code und vier Zeichen wird der Code geändert.", "Der neue Code funktioniert nicht.")
`},

  // ---------------------------------------------------------------- Exit-Ticket Kapitel 2
  trinken: { titel: "Methode trinken()", code: VORSPANN + `
@test("trinken(): Hunger −5, Laune +2", konzept="Methode", wissen="methode", hinweis="def trinken(self): und darin self.hunger = self.hunger - 5")
def _():
    t = neu(); ruhig(getattr(t, "trinken"))
    erwarte(wert(t, "hunger") == 25 and wert(t, "laune") == 62, "Hunger 25, Laune 62", f"{werte(t)}")
`},

  // ---------------------------------------------------------------- Experimentierlabor: Modify-Aufgabe
  spielen25: { titel: "spielen() mit Laune +25", code: VORSPANN + `
@test("Beim Spielen steigt die Laune um 25", konzept="Methode", wissen="methode")
def _():
    t = neu(); ruhig(t.spielen)
    erwarte(wert(t, "laune") == 85, "Laune 85 nach einmal Spielen", f"Laune {wert(t, 'laune')}")
`},
};
