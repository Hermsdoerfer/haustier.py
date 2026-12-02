// Aufträge der Projektwerkstatt mit drei gestuften Hilfen (Denkimpuls, Erklärung, Teilhilfe)

export const WERKSTATT = {
  w2: {
    kapitel: 2, titel: "Meine Haustierklasse", suite: "w2", vorlage: true,
    ziel: "Übertrage die Regelkarte in Python: Klasse Haustier mit Konstruktor und den vier Methoden der Regelkarte. Prüfe danach, ob zwei Objekte unabhängig voneinander sind. Zusatz: deine eigene Methode von der Klassenkarte.",
    schritte: [
      "Konstruktor, fuettern() und status() mit der Lehrkraft mittippen (Driver tippt, Navigator prüft self.).",
      "Ausführen: Erscheint „Bello frisst.“?",
      "Rollen tauschen: spielen() nach dem Muster von fuettern() schreiben.",
      "Rollen tauschen: schlafen() schreiben, zeit_vergeht() als Baustein einfügen.",
      "Nach jeder Methode die Tests ausführen.",
      "Zwei Objekte a und b: Werte vorhersagen, ausführen, begründen.",
      "Zusatz: eigene Methode von deiner Klassenkarte ergänzen.",
    ],
    hilfen: [
      "Schau auf deine Klassenkarte im Hefter: Jedes Attribut wird im Konstruktor angelegt, jede Methode mit def geschrieben.",
      "In Methoden schreibt man Attribute mit self davor: self.hunger = self.hunger - 30. Eine Zuweisung ohne self. legt nur eine lokale Variable an; das Objekt ändert sich nicht, und Python meldet keinen Fehler.",
      "So beginnt spielen(), genau eingerückt wie fuettern():\n\n    def spielen(self):\n        self.hunger = self.hunger + 10\n        # Energie und Laune genauso\n        print(self.name, \"spielt.\")\n\nLäuft dein Konstruktor nicht? Bei leerem Programm kannst du unter „Weitere Funktionen“ Konstruktor und fuettern() als Notfall einfügen. Dort findest du auch zeit_vergeht() als Baustein.",
    ],
  },
  w3: {
    kapitel: 3, titel: "Schütze dein Haustier", suite: "w3",
    ziel: "Überarbeite dein eigenes Programm: Hunger, Energie und Laune werden privat, get-Methoden geben sie heraus, und alle Methoden halten die Werte zwischen 0 und 100. Ein müdes Tier (Energie unter 15) spielt nicht.",
    schritte: [
      "Sicherungspunkt anlegen.",
      "Attribute privat machen: self.hunger wird zu self.__hunger.",
      "get_hunger(), get_energie(), get_laune() ergänzen.",
      "Hilfsmethoden __begrenzen() und _aendern() anlegen; alle Methoden ändern Werte nur noch über _aendern().",
      "spielen() nur ab Energie 15.",
      "Hauptprogramm anpassen, Tests ausführen.",
    ],
    hilfen: [
      "Welche Stellen deines Programms verändern Werte? Jede davon muss die Grenzen einhalten.",
      "Zwei Unterstriche machen ein Attribut privat. Innerhalb der Klasse schreibst du weiter self.__hunger, von außen liest man den Wert nur noch mit get_hunger(). Die Grenzen prüfst du an einer einzigen Stelle: in der Hilfsmethode _aendern(), die alle anderen Methoden aufrufen.",
      "Die zwei Hilfsmethoden aus dem Hefter (S. 9):\n\ndef __begrenzen(self, wert):\n    if wert < 0:\n        return 0\n    if wert > 100:\n        return 100\n    return wert\n\ndef _aendern(self, hunger=0, energie=0, laune=0):\n    self.__hunger = self.__begrenzen(self.__hunger + hunger)\n    self.__energie = self.__begrenzen(self.__energie + energie)\n    self.__laune = self.__begrenzen(self.__laune + laune)\n\nDann zum Beispiel in fuettern():\n    self._aendern(hunger=-30, laune=5)",
    ],
  },
  w4: {
    kapitel: 4, titel: "Ein Tierheim voller Möglichkeiten", suite: "w4",
    ziel: "Erweitere dein Programm um die Unterklassen Hund, Katze und Hamster nach den Steckbriefen. Gemeinsames bleibt in der Oberklasse Haustier.",
    schritte: [
      "Sicherungspunkt anlegen.",
      "In der Oberklasse laut_geben() ergänzen (liefert \"...\").",
      "Hund, Katze, Hamster als Unterklassen nach dem Klassendiagramm im Hefter anlegen; nur Abweichungen programmieren.",
      "Eine Liste verschiedener Tiere anlegen und in einer Schleife laut_geben() aufrufen.",
      "Tests ausführen.",
    ],
    hilfen: [
      "Was ist bei allen Tierarten gleich, was ist bei einer Tierart anders? Nur das Andere gehört in die Unterklasse.",
      "Ersetzen oder ergänzen? Soll eine Methode das Verhalten der Oberklasse ersetzen, überschreibst du sie. Soll sie es ergänzen, rufst du zuerst super().methode() auf. Private Attribute der Oberklasse liest du in der Unterklasse mit get-Methoden und änderst sie mit self._aendern(...).",
      "Gerüst für den Hamster:\n\nclass Hamster(Haustier):\n    def laut_geben(self):\n        return \"Fiep!\"\n\n    def zeit_vergeht(self):\n        super().zeit_vergeht()\n        # zusätzlich: Hunger +4",
    ],
  },
  w5: {
    kapitel: 5, titel: "Dein Spiel, deine Ideen", suite: "w5",
    ziel: "Setze deine geplante Erweiterung um. Schreibe mindestens zwei eigene Testfunktionen (test_…) und halte Kapselung und Vererbung ein.",
    schritte: [
      "Sicherungspunkt „vor Projektstart“ anlegen.",
      "Erweiterung nach deinem Plan im Hefter umsetzen.",
      "Zwei eigene Testfunktionen schreiben (def test_...(): mit assert).",
      "Spiel ganz unten im Programm starten, darüber die Testfunktionen. Tests ausführen.",
    ],
    hilfen: [
      "Formuliere, was deine Erweiterung können soll, als Testfall: Ausgangslage, Aktion, erwartetes Ergebnis.",
      "Ein eigener Test ist eine Funktion ohne Parameter. Mit assert bedingung prüfst du das Ergebnis.\n\ndef test_hamster_wird_hungrig():\n    h = Hamster(\"K\")\n    h.zeit_vergeht()\n    assert h.get_hunger() == 42",
      "Gehört die Erweiterung in die Oberklasse (alle Tiere), in eine Unterklasse (eine Art) oder in eine neue Klasse? Beispiel für eine neue Klasse:\n\nclass Tierheim:\n    def __init__(self, name):\n        self.name = name\n        self.__tiere = []\n\n    def aufnehmen(self, tier):\n        self.__tiere.append(tier)",
    ],
  },
};

// Erweiterungsideen für Kapitel 5 (Anspruch und OOP-Bezug)
export const IDEEN = [
  { id: "art", titel: "Zusätzliche Tierart", stufe: "Basis", oop: "Vererbung, Überschreiben", text: "Eine neue Unterklasse mit eigenem Laut und mindestens einer überschriebenen Methode." },
  { id: "zustand", titel: "Neuer Zustand", stufe: "Standard", oop: "Kapselung", text: "Ein weiteres privates Attribut, z. B. Sauberkeit oder Gesundheit, mit Grenzen und get-Methode." },
  { id: "verhalten", titel: "Individuelle Verhaltensweisen", stufe: "Standard", oop: "Polymorphie", text: "Eine neue Methode, die jede Tierart anders ausführt, z. B. tricks()." },
  { id: "tagesablauf", titel: "Tagesablauf", stufe: "Standard", oop: "Methoden, Zustand", text: "Alter, Tageszeit oder Tageszähler als privates Attribut; das Verhalten hängt von der Tageszeit ab." },
  { id: "inventar", titel: "Inventarsystem", stufe: "Vertiefung", oop: "Beziehung zwischen Objekten, Kapselung", text: "Klasse Futter oder Spielzeug; ein Inventar verwaltet Vorräte, die beim Füttern verbraucht werden." },
  { id: "interaktion", titel: "Interaktionen zwischen Tieren", stufe: "Vertiefung", oop: "Objekte als Parameter", text: "Eine Methode spielen_mit(anderes_tier), die beide Objekte verändert." },
  { id: "ereignis", titel: "Ereignissystem", stufe: "Vertiefung", oop: "Polymorphie", text: "Zufällige Ereignisse (Gewitter, Besuch) als eigene Klassen mit einer gemeinsamen Methode wirken_auf(tier)." },
  { id: "tierheim", titel: "Tierheimverwaltung", stufe: "Vertiefung", oop: "Beziehungen, Kapselung, Polymorphie", text: "Klasse Tierheim mit privater Liste, aufnehmen(), alle_versorgen(), bericht()." },
];
