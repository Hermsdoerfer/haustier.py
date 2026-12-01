// Inhalte der fünf Doppelstunden.
// Grundsatz: Die App enthält nur, was einen Rechner braucht. Phasen ohne iPad (Unplugged, Hefteintrag,
// Plenum) stehen im Hefter, auf den Folien und im Unterrichtsentwurf.
import { KLASSE_DS2 } from "./code.js";

const VORHERSAGE_DS2 = `class Haustier:
    def __init__(self, name):
        self.name = name
        self.hunger = 30

    def fuettern(self):
        self.hunger = self.hunger - 30
        print(self.name, "frisst.")


bello = Haustier("Bello")
bello.fuettern()
print(bello.hunger)`;

const mc = (id, frage, optionen, o = {}) => ({ t: "aufgabe", id, format: "mc", frage, optionen, ...o });
const wf = (id, frage, aussagen, o = {}) => ({ t: "aufgabe", id, format: "wf", frage, aussagen, ...o });
const zu = (id, frage, links, optionen, loesung, o = {}) => ({ t: "aufgabe", id, format: "zuordnung", frage, links, optionen, loesung, ...o });
const za = (id, frage, zeilen, spalten, loesung, o = {}) => ({ t: "aufgabe", id, format: "zahlen", frage, zeilen, spalten, loesung, ...o });
const of = (id, frage, kriterien, o = {}) => ({ t: "aufgabe", id, format: "offen", frage, kriterien, ...o });
const au = (id, frage, code, loesung, o = {}) => ({ t: "aufgabe", id, format: "ausgabe", frage, code, loesung, ...o });
const tool = (name, o = {}) => ({ t: "tool", tool: name, ...o });
const text = (md) => ({ t: "text", md });
// Phase ohne iPad: nur Titel, Dauer, Sozialform und Verweis auf Hefter bzw. Material
const ohne = (titel, min, sozial, was, hefter) => ({ titel, min, ohne: true, marken: [sozial], art: "ohne iPad", was, hefter, bloecke: [] });
const W = ["hunger", "energie", "laune"];

export const KAPITEL = [
  // =====================================================================================
  { nr: 1, titel: "Vom Haustier zum Objekt", leitfrage: "Wie beschreibt man Dinge, die etwas wissen und etwas können?",
    meilenstein: "Exit-Ticket bearbeitet; Klassenkarte und Objektkarte im Hefter.",
    phasen: [
      { titel: "Entry-Ticket", art: "Wiederholung Datenmanagement", min: 7, marken: ["EA"], bloecke: [
        text("Ausschnitt aus einer Tierheim-Datenbank: `Tier(TierNr, Name, Art, Geburtsjahr)` mit den Datensätzen `(1, Bello, Hund, 2021)` und `(2, Mimi, Katze, 2023)`."),
        { t: "ticket", art: "entry", items: [
          zu("k1e1", "Ordne zu.", ["Tier", "Name", "Katze"], ["Entitätstyp", "Attribut", "Attributwert"], [0, 1, 2], { afb: "I", k: ["K2"] }),
          of("k1e2", "Bello soll ein virtuelles Haustier werden, das man füttern kann. Was kann die Tabelle dafür nicht leisten?",
            ["Die Tabelle speichert nur Daten (Zustand).", "Verhalten wie Fressen oder Spielen kann sie nicht abbilden."], { afb: "II", k: ["K2"] }),
        ] },
      ] },
      { titel: "Objekt-Labor", art: "Ausprobieren", min: 15, marken: ["PA"], bloecke: [
        text("Das Objekt-Labor ist eine **Simulation des Modells**. Jeder Klick zeigt die passende Python-Schreibweise. Bearbeite die drei Aufträge."),
        tool("objektlabor", { modus: "offen", auftraege: [
          "Erzeuge zwei Objekte mit eigenen Namen.",
          "Rufe bei einem Objekt mehrere Methoden auf. Verändert sich das andere Objekt?",
          "Füttere ein Objekt mehrmals. Was fällt dir auf?",
        ] }),
        { t: "zusatz", titel: "Schon fertig? Werte vorhersagen trainieren.", inhalt: [tool("vorhersage")] },
      ] },
      { titel: "Exit-Ticket", art: "Was habe ich gelernt?", min: 8, marken: ["EA"], bloecke: [
        { t: "ticket", art: "exit", items: [
          zu("k1x1", "Ordne zu.", ["Haustier", "mimi", "laune", "75", "spielen()"], ["Klasse", "Objekt", "Attribut", "Attributwert", "Methode"], [0, 1, 2, 3, 4], { afb: "I", k: ["K1", "K2"] }),
          za("k1x2", "Das Objekt rex hat Hunger 50, Energie 40 und Laune 70. Gib die Werte an.", ["nach rex.spielen()", "danach rex.zeit_vergeht()"], W, [[60, 25, 90], [68, 20, 85]], { afb: "II", k: ["K4"], vorhersage: true }),
          of("k1x3", "Erkläre, warum flocke.fliegen() nicht ausgeführt werden konnte.", ["Die Klasse Haustier enthält keine Methode fliegen().", "Objekte können nur Methoden ihrer Klasse ausführen."], { afb: "II", k: ["K1"] }),
        ] },
        { t: "meilenstein" }, { t: "sicherung" },
      ] },
    ] },

  // =====================================================================================
  { nr: 2, titel: "Vom Bauplan zum Python-Programm", leitfrage: "Woher weiß Python, was füttern heißt?",
    meilenstein: "Eigene Haustierklasse mit mindestens einer eigenen Methode; alle Tests von Kapitel 2 bestanden.",
    phasen: [
      { titel: "Entry-Ticket", lh: "check", art: "Ankommen", min: 5, marken: ["EA"], bloecke: [
        { t: "ticket", art: "entry", items: [
          za("k2e2", "luna wurde gerade neu erzeugt (30, 70, 60). Gib die Werte an.", ["nach luna.fuettern()", "danach luna.spielen()"], W, [[0, 70, 65], [10, 55, 85]], { afb: "II", k: ["K4"], vorhersage: true }),
          za("k2e3", "Wie viele Klassen und wie viele Objekte gab es im Rollenspiel?", ["Anzahl"], ["Klassen", "Objekte"], [[1, 4]], { afb: "I", k: ["K1"] }),
        ] },
      ] },
      { titel: "Vorhersagen", lh: "predict", art: "Erst allein notieren, dann mit dem Partner vergleichen, dann ausführen", min: 8, marken: ["EA", "PA"], bloecke: [
        au("k2p1", "Was gibt dieses Programm aus? Notiere deine Vorhersage, bevor du es ausführst.", VORHERSAGE_DS2,
          "Bello frisst.\n0", { afb: "II", k: ["K4", "K5"], ausfuehrbar: true }),
      ] },
      { titel: "Untersuchen", lh: "explore", art: "Schritt für Schritt: Was tut Python?", min: 10, marken: ["PA"], bloecke: [
        text("Gehe den Ablauf Schritt für Schritt durch und beantworte zwei Fragen:\n\n1. Wohin springt Python bei `bello = Haustier(\"Bello\")`?\n2. Wofür steht `self`, während `mimi.fuettern()` läuft?\n\nOrdne parallel im Hefter (Teil B) die Klassenkarte dem Code zu."),
        tool("ablauf", { beispiel: "T1" }),
        mc("k2u2", "Wofür steht `self`, während `mimi.fuettern()` ausgeführt wird?", [
          { t: "für die Klasse Haustier", ok: false, fb: "self ist kein Bauplan, sondern ein Objekt." },
          { t: "für mimi", ok: true, fb: "self ist das Objekt, dessen Methode gerade ausgeführt wird." },
          { t: "für alle Haustiere gleichzeitig", ok: false, fb: "Ein Methodenaufruf betrifft genau ein Objekt." },
        ], { afb: "II", k: ["K5"] }),
      ] },
      { titel: "Verändern", lh: "build", art: "Klasse abschreiben, nach Muster erweitern", min: 12, marken: ["PA"], bloecke: [
        text("Öffne die Projektwerkstatt. Schreibe die Klasse ab, die ihr gemeinsam am Beamer entwickelt habt: Konstruktor, `fuettern()` und `status()`. Führe sie aus.\n\nSchreibe dann `spielen()` nach demselben Muster wie `fuettern()`: Hunger +10, Energie −15, Laune +20, Ausgabe „… spielt.“ Die Tests zeigen dir, wie weit du bist."),
        tool("werkstatt", { id: "w2" }),
        { t: "basis", titel: "Unsicher? Erst puzzeln, dann tippen.", inhalt: [tool("puzzle", { ids: ["P2"] })] },
      ] },
      { titel: "Erweitern", lh: "build", art: "Eigenständig programmieren", min: 22, marken: ["PA"], bloecke: [
        text("Ergänze in deinem Programm:\n\n1. `schlafen()`: Hunger +10, Energie +40\n2. `zeit_vergeht()`: Hunger +8, Energie −5, Laune −5\n3. eine eigene Methode von deiner Klassenkarte (Hefter, DS 1)\n\nFühre nach jeder Methode die Tests aus. Hilfen findest du in der Werkstatt im Reiter „Hilfen“."),
        tool("werkstatt", { id: "w2" }),
        { t: "zusatz", titel: "Schon fertig? Finde den Fehler, dann viele Objekte in einer Liste.", inhalt: [tool("experiment", { id: "E4" }), tool("experiment", { id: "E5" })] },
      ] },
      { titel: "Exit-Ticket", lh: "check", art: "Was habe ich heute gelernt?", min: 7, marken: ["EA"], bloecke: [
        { t: "ticket", art: "exit", items: [
          za("k2x1", "a = Haustier(\"Ari\"), b = Haustier(\"Bo\"), dann a.spielen(), b.fuettern(), a.zeit_vergeht(). Gib die Werte an.", ["a", "b"], W, [[48, 50, 75], [0, 70, 65]], { afb: "II", k: ["K4", "K6"], vorhersage: true }),
          mc("k2x3", "In `fuettern()` steht `hunger = self.hunger - 30` (ohne `self.` vorn). Was passiert bei `bello.fuettern()`?", [
            { t: "Python meldet einen Fehler.", ok: false, fb: "Die Zeile ist gültiges Python: Sie legt eine lokale Variable an." },
            { t: "bello.hunger bleibt 30.", ok: true, fb: "Der neue Wert landet in einer lokalen Variablen. Das Objekt merkt sich nichts." },
            { t: "bello.hunger wird 0.", ok: false, fb: "Dafür müsste der Wert im Objekt gespeichert werden: self.hunger = …" },
          ], { afb: "II", k: ["K5"] }),
        ] },
        { t: "meilenstein" }, { t: "sicherung" },
      ] },
    ] },

  // =====================================================================================
  { nr: 3, titel: "Schütze dein Haustier", leitfrage: "Wie schützen wir unser Haustier vor ungültigen Zuständen?",
    meilenstein: "Gekapselte Haustierklasse mit gültigen Zuständen; alle Tests von Kapitel 3 bestanden.",
    phasen: [
      { titel: "Entry-Ticket", art: "Wiederholung und Problem", min: 7, marken: ["EA"], bloecke: [
        { t: "ticket", art: "entry", items: [
          au("k3e1", "Die Klasse ist so programmiert wie in Kapitel 2. Gib die Ausgabe an.", `t = Haustier("Tio")\nt.fuettern()\nt.fuettern()\nt.laune = 500\nt.status()`,
            "Tio frisst.\nTio frisst.\nTio | Hunger: -30 | Energie: 70 | Laune: 500", { afb: "II", k: ["K4"], kontext: KLASSE_DS2, ausfuehrbar: true }),
          of("k3e2", "Ist der Zustand von t am Ende sinnvoll? Begründe.", ["Hunger kann nicht negativ sein, Laune liegt über 100.", "Ursache: Methoden prüfen nicht, und von außen kann jeder Werte setzen."], { afb: "III", k: ["K7"] }),
        ] },
      ] },
      { titel: "Das Problem ausprobieren", art: "Ausprobieren", min: 5, marken: ["EA"], bloecke: [
        text("Probiere aus, wie leicht man ein ungeschütztes Haustier in einen unsinnigen Zustand bringt."),
        tool("experiment", { id: "E6" }),
      ] },
      { titel: "Dein Haustier schützen", art: "Programmieren", min: 30, marken: ["PA"], bloecke: [
        text("Du überarbeitest **dein eigenes Programm** aus Kapitel 2. Lege vorher einen Sicherungspunkt an."),
        tool("werkstatt", { id: "w3" }),
        { t: "basis", titel: "Unsicher? Erst ansehen, dann puzzeln, dann tippen.", inhalt: [tool("ablauf", { beispiel: "T2" }), tool("puzzle", { ids: ["P3"] })] },
        { t: "zusatz", titel: "Schon fertig? Ist privat wirklich privat? Danach: das Schließfach.", inhalt: [tool("experiment", { id: "E7" }), tool("experiment", { id: "E8" })] },
      ] },
      { titel: "Exit-Ticket", art: "Was habe ich gelernt?", min: 7, marken: ["EA"], bloecke: [
        { t: "ticket", art: "exit", items: [
          za("k3x2", "Ein Objekt der gekapselten Klasse hat Hunger 20, Energie 10, Laune 95. Gib die Werte an.", ["nach t.spielen()", "danach t.fuettern()"], W, [[20, 10, 95], [0, 10, 100]], { afb: "II", k: ["K7"], vorhersage: true }),
          mc("k3x3", "`print(t.__laune)` erzeugt eine Fehlermeldung. Wie fragt man die Laune richtig ab?", [
            { t: "print(t.laune)", ok: false, fb: "Ein öffentliches Attribut laune gibt es nicht mehr." },
            { t: "print(t.get_laune())", ok: true, fb: "Die get-Methode ist Teil der Schnittstelle." },
            { t: "print(Haustier.__laune)", ok: false, fb: "Attributwerte gehören zu Objekten, nicht zur Klasse." },
          ], { afb: "I", k: ["K8"] }),
          of("k3x1", "Erkläre, was Kapselung bedeutet und wozu sie dient.", ["Attribute sind privat.", "Zugriff nur über Methoden der Schnittstelle.", "Die Methoden sorgen für gültige Zustände."], { afb: "II", k: ["K7"] }),
        ] },
        { t: "meilenstein" }, { t: "sicherung" },
      ] },
    ] },

  // =====================================================================================
  { nr: 4, titel: "Ein Tierheim voller Möglichkeiten", leitfrage: "Wie programmieren wir drei Tierarten, ohne alles dreimal zu schreiben?",
    meilenstein: "Hund, Katze und Hamster als Unterklassen mit polymorphem Verhalten; alle Tests von Kapitel 4 bestanden.",
    phasen: [
      { titel: "Entry-Ticket", art: "Wiederholung", min: 7, marken: ["EA"], bloecke: [
        { t: "ticket", art: "entry", items: [
          wf("k4e1", "t ist ein Objekt der gekapselten Klasse Haustier. Ist die Anweisung im Hauptprogramm sinnvoll?", [
            { t: "t.fuettern()", wahr: true, fb: "Öffentliche Methode der Schnittstelle." },
            { t: "t.__hunger = 0", wahr: false, fb: "Legt nur ein neues, bedeutungsloses Attribut an." },
            { t: "print(t.get_laune())", wahr: true, fb: "Lesender Zugriff über die get-Methode." },
            { t: "print(t.laune)", wahr: false, fb: "Ein öffentliches Attribut laune gibt es nicht." },
          ], { afb: "I", k: ["K7", "K8"], labels: ["sinnvoll", "nicht sinnvoll"] }),
        ] },
      ] },
      { titel: "Vererbung in Python", art: "Beispiel untersuchen", min: 10, marken: ["PA"], bloecke: [
        tool("experiment", { id: "E9" }),
        mc("k4f3", "Python soll `rex.fuettern()` ausführen. Die Klasse Hund enthält kein fuettern(). Was passiert?", [
          { t: "Es gibt eine Fehlermeldung.", ok: false, fb: "Python sucht weiter in der Oberklasse." },
          { t: "Python findet fuettern() in der Oberklasse Haustier und führt es aus.", ok: true, fb: "Methodensuche: erst die Klasse des Objekts, dann die Oberklasse." },
        ], { afb: "II", k: ["K10"] }),
      ] },
      { titel: "Unterklassen programmieren", art: "Programmieren", min: 32, marken: ["PA"], bloecke: [
        tool("werkstatt", { id: "w4" }),
        { t: "basis", titel: "Unsicher? Erst die Katze puzzeln.", inhalt: [tool("puzzle", { ids: ["P4"] })] },
        { t: "zusatz", titel: "Schon fertig? Polymorphie im Tierheim, dann zwei Entwürfe bewerten.", inhalt: [tool("experiment", { id: "E10" }), tool("puzzle", { ids: ["P5"] }), tool("experiment", { id: "E11" })] },
      ] },
      { titel: "Exit-Ticket", art: "Was habe ich gelernt?", min: 8, marken: ["EA"], bloecke: [
        { t: "ticket", art: "exit", items: [
          { t: "text", md: "Gegeben ist `class Pferd(Haustier):` mit den Methoden `laut_geben()` (liefert \"Wieher!\") und `spielen()` (Ausreiten)." },
          zu("k4x1", "Ist die Methode in der Klasse Pferd geerbt oder überschrieben?", ["fuettern()", "spielen()", "laut_geben()", "schlafen()"], ["geerbt", "überschrieben"], [0, 1, 1, 0], { afb: "I", k: ["K9"], code: true }),
          au("k4x2", "Gib die Ausgabe an.", `for t in [Hund("A"), Katze("B"), Haustier("C")]:\n    print(t.laut_geben())`, "Wuff!\nMiau.\n...", { afb: "II", k: ["K10"] }),
          of("k4x3", "Erkläre an diesem Beispiel den Begriff Polymorphie.", ["Derselbe Aufruf laut_geben().", "Unterschiedliche Ausgaben je nach Klasse des Objekts."], { afb: "II", k: ["K10"] }),
        ] },
        { t: "meilenstein" }, { t: "sicherung" },
      ] },
    ] },

  // =====================================================================================
  { nr: 5, titel: "Dein Spiel, deine Ideen", leitfrage: "Wie machen wir aus unserem Programm ein besseres Spiel?",
    meilenstein: "Eigene Erweiterung mit mindestens zwei eigenen Testfunktionen; alle Tests von Kapitel 5 bestanden.",
    phasen: [
      { titel: "Entry-Ticket", art: "Wiederholung", min: 5, marken: ["EA"], bloecke: [
        { t: "ticket", art: "entry", items: [
          au("k5e2", "Gib die Ausgabe an.", 'class Katze(Haustier):\n    def laut_geben(self):\n        return "Miau."\n\ntiere = [Katze("Mimi"), Hund("Rex"), Haustier("Flocke")]\nfor tier in tiere:\n    print(tier.laut_geben())', "Miau.\nWuff!\n...", { afb: "II", k: ["K10"] }),
        ] },
      ] },
      { titel: "Umsetzen und testen", art: "Programmieren", min: 38, marken: ["PA"], bloecke: [
        tool("werkstatt", { id: "w5" }),
        { t: "zusatz", titel: "Schon fertig? Spielschleife mit Eingabe, dann: Was kostet die App?", inhalt: [tool("experiment", { id: "E12" }), tool("experiment", { id: "E13" })] },
      ] },
      { titel: "Abschluss", art: "Was habe ich gelernt?", min: 5, marken: ["EA"], bloecke: [
        { t: "ticket", art: "exit", items: [
          of("k5x2", "Welches OOP-Konzept hat dein Programm am meisten verbessert? Begründe an deinem Code.", ["Ein Konzept benannt (Kapselung, Vererbung, Polymorphie).", "Konkrete Stelle im eigenen Programm.", "Nutzen begründet."], { afb: "III", k: ["K12"] }),
        ] },
        { t: "meilenstein" }, { t: "sicherung", dokumentation: true },
      ] },
    ] },
];
