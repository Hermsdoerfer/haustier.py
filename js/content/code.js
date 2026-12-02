// Python-Bausteine der Sequenz (identisch mit den Unterrichtsmaterialien)

export const KLASSE_DS2 = `class Haustier:
    """Bauplan für virtuelle Haustiere."""

    def __init__(self, name):
        # Konstruktor: wird beim Erzeugen eines Objekts ausgeführt
        self.name = name
        self.hunger = 30      # 0 = satt, 100 = sehr hungrig
        self.energie = 70     # 0 = erschöpft, 100 = ausgeruht
        self.laune = 60       # 0 = traurig, 100 = glücklich

    def fuettern(self):
        self.hunger = self.hunger - 30
        self.laune = self.laune + 5
        print(self.name, "frisst.")

    def spielen(self):
        self.hunger = self.hunger + 10
        self.energie = self.energie - 15
        self.laune = self.laune + 20
        print(self.name, "spielt.")

    def schlafen(self):
        self.hunger = self.hunger + 10
        self.energie = self.energie + 40
        print(self.name, "schläft.")

    def zeit_vergeht(self):
        self.hunger = self.hunger + 8
        self.energie = self.energie - 5
        self.laune = self.laune - 5

    def status(self):
        print(self.name, "| Hunger:", self.hunger,
              "| Energie:", self.energie, "| Laune:", self.laune)`;

export const KLASSE_DS3 = `class Haustier:
    """Bauplan für virtuelle Haustiere (mit Kapselung)."""

    def __init__(self, name):
        self.name = name
        self.__hunger = 30
        self.__energie = 70
        self.__laune = 60

    # ---------- lesender Zugriff (get-Methoden) ----------
    def get_hunger(self):
        return self.__hunger

    def get_energie(self):
        return self.__energie

    def get_laune(self):
        return self.__laune

    # ---------- interne Hilfsmethoden ----------
    def __begrenzen(self, wert):
        # Werte bleiben immer zwischen 0 und 100
        if wert < 0:
            return 0
        if wert > 100:
            return 100
        return wert

    def _aendern(self, hunger=0, energie=0, laune=0):
        # Die einzige Stelle, an der Werte geändert werden
        self.__hunger = self.__begrenzen(self.__hunger + hunger)
        self.__energie = self.__begrenzen(self.__energie + energie)
        self.__laune = self.__begrenzen(self.__laune + laune)

    # ---------- Methoden für das Hauptprogramm ----------
    def fuettern(self):
        print(self.name, "frisst.")
        self._aendern(hunger=-30, laune=5)

    def spielen(self):
        if self.__energie < 15:
            print(self.name, "ist zu müde zum Spielen.")
        else:
            print(self.name, "spielt.")
            self._aendern(hunger=10, energie=-15, laune=20)

    def schlafen(self):
        print(self.name, "schläft.")
        self._aendern(hunger=10, energie=40)

    def zeit_vergeht(self):
        self._aendern(hunger=8, energie=-5, laune=-5)

    def status(self):
        print(self.name, "| Hunger:", self.__hunger,
              "| Energie:", self.__energie, "| Laune:", self.__laune)`;

export const KLASSE_DS4 = KLASSE_DS3
  .replace('"""Bauplan für virtuelle Haustiere (mit Kapselung)."""', '"""Oberklasse für alle virtuellen Haustiere."""')
  .replace(`    # ---------- Methoden für das Hauptprogramm ----------
    def fuettern(self):
        print(self.name, "frisst.")`, `    # ---------- Methoden für das Hauptprogramm ----------
    def laut_geben(self):
        return "..."

    def fuettern(self):
        print(self.name, "frisst.", self.laut_geben())`)
  .replace(`            print(self.name, "spielt.")
            self._aendern(hunger=10, energie=-15, laune=20)`, `            print(self.name, "spielt.", self.laut_geben())
            self._aendern(hunger=10, energie=-15, laune=20)`);

export const HUND = `class Hund(Haustier):
    """Ein Hund ist ein Haustier, das viel Bewegung braucht."""

    def laut_geben(self):
        return "Wuff!"

    def spielen(self):
        # überschrieben: Gassi gehen statt normal spielen
        if self.get_energie() < 20:
            print(self.name, "ist zu müde für einen Spaziergang.")
        else:
            print("Du gehst mit", self.name, "Gassi.", self.laut_geben())
            self._aendern(hunger=15, energie=-20, laune=30)

    def zeit_vergeht(self):
        # erweitert: erst das Verhalten der Oberklasse, dann zusätzlich
        super().zeit_vergeht()
        self._aendern(laune=-3)    # Hunde langweilen sich schneller`;

export const KATZE = `class Katze(Haustier):
    """Eine Katze ist ein Haustier, das gern schläft."""

    def laut_geben(self):
        return "Miau."

    def schlafen(self):
        print(self.name, "rollt sich ein und schnurrt.")
        self._aendern(hunger=5, energie=50, laune=5)`;

export const HAMSTER = `class Hamster(Haustier):
    """Ein Hamster ist ein Haustier, das schnell hungrig wird."""

    def laut_geben(self):
        return "Fiep!"

    def zeit_vergeht(self):
        super().zeit_vergeht()
        self._aendern(hunger=4)`;

export const SPIELSCHLEIFE = `def spiel(tier, tage=7):
    for tag in range(1, tage + 1):
        print("----- Tag", tag, "-----")
        tier.status()
        aktion = input("(f) füttern  (s) spielen  (z) schlafen: ")
        if aktion == "f":
            tier.fuettern()
        elif aktion == "s":
            tier.spielen()
        else:
            tier.schlafen()
        tier.zeit_vergeht()
    print("===== Woche geschafft =====")
    tier.status()



# Spiel starten: diese Zeile steht immer ganz unten im Programm.
# spiel(Haustier("Bello"))`;

// Notfall-Gerüst für Kapitel 2 (entspricht dem Live-Coding der Lehrkraft). Wird nur auf ausdrücklichen Wunsch in ein leeres Programm eingefügt.
export const STARTGERUEST = `# Mein virtuelles Haustier
# Dieses Programm entwickelst du in allen Stunden weiter.

class Haustier:
    """Bauplan für mein virtuelles Haustier."""

    def __init__(self, name):
        self.name = name
        self.hunger = 30
        self.energie = 70
        self.laune = 60

    def fuettern(self):
        self.hunger = self.hunger - 30
        self.laune = self.laune + 5
        print(self.name, "frisst.")

    # Schreibe hier spielen() nach dem Muster von fuettern():
    # Hunger +10, Energie -15, Laune +20, Ausgabe "... spielt."

    def status(self):
        print(self.name, "| Hunger:", self.hunger,
              "| Energie:", self.energie, "| Laune:", self.laune)


bello = Haustier("Bello")
bello.fuettern()
bello.status()
`;


// Baustein für Kapitel 2: zeit_vergeht() wird am Cursor eingefügt (eingerückt für die Klasse).
export const BAUSTEIN_ZEIT = `    def zeit_vergeht(self):
        self.hunger = self.hunger + 8
        self.energie = self.energie - 5
        self.laune = self.laune - 5
`;
