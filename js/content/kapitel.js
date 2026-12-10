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
mimi = Haustier("Mimi")
bello.fuettern()
print(bello.hunger)
print(mimi.hunger)`;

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
        { t: "hefter", ort: "S. 3 und 4", text: "Danach geht es im Hefter weiter: Rollenspiel (A1 bis A3), Hefteintrag Klasse und Objekt, B1 und B2." },
      ] },
      { titel: "Objekt-Labor", art: "Ausprobieren", min: 15, marken: ["PA"], bloecke: [
        text("Das Objekt-Labor ist eine **Simulation des Modells**. Jeder Klick zeigt die passende Python-Schreibweise. Bearbeite die drei Aufträge."),
        tool("objektlabor", { modus: "offen", auftraege: [
          "Erzeuge zwei Objekte mit eigenen Namen.",
          "Rufe bei einem Objekt mehrere Methoden auf. Verändert sich das andere Objekt?",
          "Füttere ein Objekt mehrmals. Was fällt dir auf?",
        ] }),
        { t: "hefter", ort: "S. 5, C1 bis C3", text: "Nach dem Labor: eigene Klassenkarte und Objektkarte entwerfen, Vorhersage zu luna notieren." },
        { t: "zusatz", titel: "Schon fertig? Werte vorhersagen trainieren.", inhalt: [tool("vorhersage")] },
      ] },
      { titel: "Exit-Ticket", art: "Was habe ich gelernt?", min: 8, marken: ["EA"], bloecke: [
        { t: "ticket", art: "exit", items: [
          zu("k1x1", "Ordne zu.", ["Haustier", "mimi", "laune", "75", "spielen()"], ["Klasse", "Objekt", "Attribut", "Attributwert", "Methode"], [0, 1, 2, 3, 4], { afb: "I", k: ["K1", "K2"] }),
          za("k1x2", "Das Objekt rex hat Hunger 50, Energie 40 und Laune 70. Gib die Werte an.", ["nach rex.spielen()", "danach rex.zeit_vergeht()"], W, [[60, 25, 90], [68, 20, 85]], { afb: "II", k: ["K4"], vorhersage: true }),
        ] },
        { t: "meilenstein" }, { t: "sicherung" },
      ] },
    ] },

  // =====================================================================================
  { nr: 2, titel: "Vom Bauplan zum Python-Programm", leitfrage: "Woher weiß Python, was füttern heißt?",
    meilenstein: "Eigene Haustierklasse mit den vier Methoden der Regelkarte; alle Tests von Kapitel 2 bestanden.",
    phasen: [
      { titel: "Entry-Ticket", lh: "check", art: "Erst allein überlegen, dann gemeinsam eingeben", min: 5, marken: ["EA", "PA"], bloecke: [
        { t: "ticket", art: "entry", items: [
          zu("k2e4", "Ordne jedem Begriff aus DS 1 die passende Beschreibung zu.", ["Objekt", "Klasse", "Attribut", "Methode", "Zustand"],
            ["Bauplan für gleichartige Objekte", "Fähigkeit, die Werte verändert, z. B. fuettern()", "einzelnes Exemplar mit eigenen Werten, z. B. bello", "aktuelle Werte aller Attribute eines Objekts", "Eigenschaft, z. B. hunger"],
            [2, 0, 4, 1, 3], { afb: "I", k: ["K1"] }),
          za("k2e2", "luna wurde gerade neu erzeugt (30, 70, 60). Gib die Werte an.", ["nach luna.fuettern()", "danach luna.spielen()"], W, [[0, 70, 65], [10, 55, 85]], { afb: "II", k: ["K4"], vorhersage: true }),
        ] },
      ] },
      { titel: "Vorhersagen", lh: "predict", art: "Erst allein im Hefter notieren, dann vergleichen, dann ausführen", min: 8, marken: ["EA", "PA"], bloecke: [
        text("Im Programm gibt es zwei Haustiere, aber nur eines wird gefüttert."),
        { t: "hefter", ort: "S. 6, A1 und A2", text: "Notiere zuerst allein, was das Programm ausgibt. Vergleicht eure Vorhersagen. Führt erst dann aus." },
        { t: "ausfuehren", id: "k2p1", code: VORHERSAGE_DS2 },
      ] },
      { titel: "Untersuchen", lh: "explore", art: "Schritt für Schritt: Was tut Python?", min: 10, marken: ["PA"], bloecke: [
        text("Geht den Ablauf Schritt für Schritt durch. Bevor ihr auf „Weiter“ klickt, sagt eine Person voraus, welche Zeile als Nächstes ausgeführt wird."),
        { t: "hefter", ort: "S. 6, B1", text: "Wohin springt Python bei `bello = Haustier(\"Bello\")`? Wofür steht `self` bei `bello.fuettern()`, wofür bei `mimi.fuettern()`?" },
        tool("ablauf", { beispiel: "T1" }),
      ] },
      { titel: "Mittippen und verändern", lh: "build", art: "Klasse gemeinsam schreiben, nach Muster erweitern", min: 22, marken: ["PA"], bloecke: [
        text("**Mittippen:** Die Lehrkraft schreibt die Klasse am Beamer. Ihr schreibt gleichzeitig in der Projektwerkstatt mit: Konstruktor, `fuettern()` und `status()`.\n\n- **Driver** tippt.\n- **Navigator** vergleicht mit der Klassenkarte und achtet auf jedes `self.`\n\nFührt das Programm aus. Erscheint „Bello frisst.“?"),
        { t: "hefter", ort: "S. 6, B2", text: "Nach dem Mittippen: Ordnet die Zeilen des Programms den Bestandteilen der Klassenkarte zu." },
        text("**Rollen tauschen.** Schreibt dann `spielen()` nach demselben Muster wie `fuettern()`: Hunger +10, Energie −15, Laune +20, Ausgabe „… spielt.“ Die Tests zeigen euch, wie weit ihr seid."),
        tool("werkstatt", { id: "w2" }),
        { t: "basis", titel: "Unsicher? Erst puzzeln, dann tippen.", inhalt: [tool("puzzle", { ids: ["P2"] })] },
      ] },
      { titel: "Erweitern und prüfen", lh: "build", art: "Eigenständig programmieren, dann die Klasse prüfen", min: 19, marken: ["PA"], bloecke: [
        text("**Rollen tauschen.** Ergänzt in eurem Programm:\n\n1. `schlafen()`: Hunger +10, Energie +40, Ausgabe „… schläft.“\n2. `zeit_vergeht()`: Fügt die Methode als fertigen Baustein ein (in der Werkstatt unter „Weitere Funktionen“, Cursor vorher in eine leere Zeile innerhalb der Klasse setzen). Vergleicht sie mit der Regelkarte.\n\nFührt danach die Tests aus."),
        tool("werkstatt", { id: "w2" }),
        text("**Funktioniert eure Klasse wirklich?** Ein grüner Test zeigt, dass sich Werte richtig ändern. Prüft jetzt selbst, ob zwei Haustiere unabhängig voneinander sind: Schreibt ins Hauptprogramm `a = Haustier(\"A\")`, `b = Haustier(\"B\")`, `a.spielen()`, danach `a.status()` und `b.status()`."),
        { t: "hefter", ort: "S. 7, D1 und D2", text: "Notiert vor dem Ausführen die erwarteten Werte von a und b. Führt dann aus, vergleicht und begründet, warum sich b nicht verändern darf." },
        { t: "zusatz", titel: "Schon fertig? Eigene Methode und Fehler finden", inhalt: [text("1. Ergänzt die eigene Methode von eurer Klassenkarte aus DS 1 (Hefter S. 5), zum Beispiel `baden()`. Sie soll mindestens einen Attributwert verändern.\n2. Angenommen, in `schlafen()` fehlt vor `energie` das `self.`. Schreibt ein kurzes Hauptprogramm, dessen Ausgabe diesen Fehler sichtbar machen würde. Probiert es aus, indem ihr das `self.` kurz entfernt."), tool("experiment", { id: "E4" }), tool("experiment", { id: "E5" })] },
      ] },
      { titel: "Sichern", lh: "check", art: "Merksätze festhalten, Arbeitsstand sichern", min: 8, marken: ["plenum", "PA"], bloecke: [
        { t: "hefter", ort: "S. 7, E", text: "Die Merksätze formuliert ihr gemeinsam in der Klasse und tragt sie in die Tabelle ein. Das Exit-Ticket bearbeitet jede Person allein auf dem Zettel." },
        text("Sichert danach euren Arbeitsstand."),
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
        { t: "hefter", ort: "S. 8", text: "Danach im Hefter: Tier im Umschlag (A1, A2) und Hefteintrag Kapselung." },
        tool("experiment", { id: "E6" }),
      ] },
      { titel: "Dein Haustier schützen", art: "Programmieren", min: 30, marken: ["PA"], bloecke: [
        text("Du überarbeitest **dein eigenes Programm** aus Kapitel 2. Lege vorher einen Sicherungspunkt an."),
        tool("werkstatt", { id: "w3" }),
        { t: "basis", titel: "Unsicher? Erst ansehen, dann puzzeln, dann tippen.", inhalt: [tool("ablauf", { beispiel: "T2" }), tool("puzzle", { ids: ["P3"] })] },
        { t: "hefter", ort: "S. 9, B1", text: "Welche Zugriffe auf ein gekapseltes Objekt sind erlaubt? Tabelle ausfüllen und begründen." },
        { t: "zusatz", titel: "Schon fertig? Ist privat wirklich privat? Danach: das Schließfach.", inhalt: [tool("experiment", { id: "E7" }), tool("experiment", { id: "E8" })] },
      ] },
      { titel: "Exit-Ticket", art: "Was habe ich gelernt?", min: 7, marken: ["EA"], bloecke: [
        { t: "ticket", art: "exit", items: [
          za("k3x2", "Ein Objekt der gekapselten Klasse hat Hunger 20, Energie 10, Laune 95. Gib die Werte an.", ["nach t.spielen()", "danach t.fuettern()"], W, [[20, 10, 95], [0, 10, 100]], { afb: "II", k: ["K7"], vorhersage: true }),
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
        { t: "hefter", ort: "S. 10, A1 und B1", text: "Zuerst im Hefter: Klassendiagramm Hund, Katze, Hamster und der Tierheim-Chor." },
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
        ] },
        { t: "hefter", ort: "S. 11, C", text: "Hefteintrag Vererbung und Polymorphie, dann C1: Ausgabe der Schleife angeben und Polymorphie daran erklären." },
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
        { t: "hefter", ort: "S. 12, A1 bis A3", text: "Vor dem Programmieren: Erweiterung wählen, Klassenkarte skizzieren, zwei Testfälle festlegen." },
        tool("werkstatt", { id: "w5" }),
        { t: "hefter", ort: "S. 13, B", text: "Peer-Test: Tauscht die Geräte und prüft das Programm der anderen mit ihren Testfällen." },
        { t: "zusatz", titel: "Schon fertig? Spielschleife mit Eingabe, dann: Was kostet die App?", inhalt: [tool("experiment", { id: "E12" }), tool("experiment", { id: "E13" })] },
      ] },
      { titel: "Abschluss", art: "Was habe ich gelernt?", min: 5, marken: ["EA"], bloecke: [
        { t: "ticket", art: "exit", items: [
          of("k5x2", "Welches OOP-Konzept hat dein Programm am meisten verbessert? Begründe an deinem Code.", ["Ein Konzept benannt (Kapselung, Vererbung, Polymorphie).", "Konkrete Stelle im eigenen Programm.", "Nutzen begründet."], { afb: "III", k: ["K12"] }),
        ] },
        { t: "hefter", ort: "S. 13, C1 und C2", text: "Zum Abschluss im Hefter: Plüsch-Hamster und App vergleichen, Geld verdienen mit virtuellen Haustieren." },
        { t: "meilenstein" }, { t: "sicherung", dokumentation: true },
      ] },
    ] },
];
