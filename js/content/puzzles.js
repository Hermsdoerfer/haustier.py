// Code-Puzzles (Parsons Problems) mit Einrückung. Geprüft wird durch echte Ausführung in Python.
import { KLASSE_DS2, KLASSE_DS3, KLASSE_DS4, HUND, KATZE, HAMSTER } from "./code.js";

const OHNE_SPIELEN = KLASSE_DS3.replace(/    def spielen\(self\):[\s\S]*?self\._aendern\(hunger=10, energie=-15, laune=20\)\n/, "");

export const PUZZLES = [
  { id: "P1", kapitel: 2, titel: "Konstruktor der Klasse Haustier",
    auftrag: "Baue die Klasse Haustier mit Konstruktor. Ein neues Tier hat Hunger 30, Energie 70 und Laune 60. Achte auf die Einrückung.",
    kontext: "", anhang: "",
    zeilen: [["class Haustier:", 0], ["def __init__(self, name):", 1], ["self.name = name", 2], ["self.hunger = 30", 2], ["self.energie = 70", 2], ["self.laune = 60", 2]],
    stoer: [],
    pruefung: `
@test("Klasse und Konstruktor funktionieren")
def _():
    t = klasse("Haustier")("T")
    erwarte(getattr(t, "name", None) == "T", "Der Name wird gespeichert.", "Name fehlt.")
    erwarte({a: wert(t, a) for a in ("hunger", "energie", "laune")} == R["start"], "Startwerte 30, 70, 60", "andere Startwerte")
` },
  { id: "P2", kapitel: 2, titel: "Methode spielen()",
    auftrag: "Baue die Methode spielen(): Ausgabe „… spielt.“, Hunger +10, Energie −15, Laune +20. Eine Zeile gehört nicht dazu. Danach tippst du die Methode in dein Programm.",
    kontext: KLASSE_DS2.replace(/    def spielen\(self\):[\s\S]*?print\(self\.name, "spielt\."\)\n/, "") + "\n\n", anhang: "",
    zeilen: [["def spielen(self):", 1], ["self.hunger = self.hunger + 10", 2], ["self.energie = self.energie - 15", 2], ["self.laune = self.laune + 20", 2], ['print(self.name, "spielt.")', 2]],
    stoer: [["laune = laune + 20", 2]],
    pruefung: `
@test("spielen() wirkt nach der Regelkarte")
def _():
    import io, sys
    t = klasse("Haustier")("T")
    alt = sys.stdout; sys.stdout = io.StringIO()
    try:
        t.spielen()
    finally:
        sys.stdout = alt
    ist = (wert(t, "hunger"), wert(t, "energie"), wert(t, "laune"))
    erwarte(ist == (40, 55, 80), "Hunger 40, Energie 55, Laune 80", f"Hunger {ist[0]}, Energie {ist[1]}, Laune {ist[2]}")
` },
  { id: "P3", kapitel: 3, titel: "Gekapselte Methode spielen()",
    auftrag: "Die Methode spielen() prüft zuerst, ob das Tier genug Energie hat. Eine Zeile gehört nicht dazu.",
    kontext: OHNE_SPIELEN + "\n\n", anhang: "",
    zeilen: [["def spielen(self):", 1], ["if self.__energie < 15:", 2], ['print(self.name, "ist zu müde zum Spielen.")', 3], ["else:", 2], ['print(self.name, "spielt.")', 3], ["self._aendern(hunger=10, energie=-15, laune=20)", 3]],
    stoer: [["self.laune = 9999", 3]],
    pruefung: `
@test("spielen() verändert Werte nur mit genug Energie")
def _():
    import io, sys
    t = klasse("Haustier")("T")
    alt = sys.stdout; sys.stdout = io.StringIO()
    try:
        t.spielen()
        erste = (t.get_hunger(), t.get_energie(), t.get_laune())
        for _i in range(6): t.spielen()
    finally:
        sys.stdout = alt
    erwarte(erste == (40, 55, 80), "Nach einmal Spielen: 40, 55, 80", f"{erste}")
    erwarte(t.get_energie() >= 0 and t.get_energie() < 15, "Ein müdes Tier spielt nicht weiter.", f"Energie {t.get_energie()}")
` },
  { id: "P4", kapitel: 4, titel: "Unterklasse Katze",
    auftrag: "Die Klasse Katze erbt von Haustier und überschreibt laut_geben() und schlafen(). Eine Zeile gehört nicht dazu.",
    kontext: KLASSE_DS4 + "\n\n\n", anhang: "",
    zeilen: [["class Katze(Haustier):", 0], ["def laut_geben(self):", 1], ['return "Miau."', 2], ["def schlafen(self):", 1], ['print(self.name, "rollt sich ein und schnurrt.")', 2], ["self._aendern(hunger=5, energie=50, laune=5)", 2]],
    stoer: [["class Katze:", 0]],
    pruefung: `
@test("Katze erbt und überschreibt")
def _():
    import io, sys
    K = klasse("Katze")
    erwarte(issubclass(K, klasse("Haustier")), "Katze erbt von Haustier.", "Keine Vererbung.")
    t = K("M")
    alt = sys.stdout; sys.stdout = io.StringIO()
    try:
        t.schlafen()
    finally:
        sys.stdout = alt
    erwarte(t.laut_geben() == "Miau.", 'laut_geben() liefert "Miau."', repr(t.laut_geben()))
    erwarte(t.get_energie() == 100 and t.get_laune() == 65, "Energie 100, Laune 65", f"{t.get_energie()}, {t.get_laune()}")
` },
  { id: "P5", kapitel: 4, titel: "Polymorphie im Tierheim",
    auftrag: "Erzeuge eine Liste mit drei verschiedenen Tieren und lass jedes Tier seinen Laut ausgeben. Eine Zeile gehört nicht dazu.",
    kontext: KLASSE_DS4 + "\n\n\n" + HUND + "\n\n\n" + KATZE + "\n\n\n" + HAMSTER + "\n\n\n", anhang: "",
    zeilen: [['tierheim = [Hund("Bello"), Katze("Mimi"), Hamster("Krümel")]', 0], ["for tier in tierheim:", 0], ['print(tier.name, "sagt:", tier.laut_geben())', 1]],
    stoer: [["print(Hund.laut_geben())", 1]],
    ausgabe: "Bello sagt: Wuff!\nMimi sagt: Miau.\nKrümel sagt: Fiep!" },
];
