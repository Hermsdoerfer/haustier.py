// Zentrale Projektparameter. Alle Spielregeln, Startwerte, Grenzen und Begriffe stehen nur hier.
// Änderungen hier wirken auf Objekt-Labor, Vorhersage-Training, Kapselungslabor und Python-Tests.

export const CONFIG = {
  appName: "Mein virtuelles Haustier",
  untertitel: "vom ersten Objekt zum eigenen Spiel",
  schemaVersion: 1,
  pyodideVersion: "0.27.7",

  // Startwerte jedes neuen Haustiers (Konstruktor)
  start: { hunger: 30, energie: 70, laune: 60 },
  attribute: ["hunger", "energie", "laune"],
  attributInfo: {
    hunger: "0 = satt, 100 = sehr hungrig",
    energie: "0 = erschöpft, 100 = ausgeruht",
    laune: "0 = traurig, 100 = glücklich",
  },
  // Gültiger Wertebereich ab Kapitel 3 (Kapselung)
  grenzen: { min: 0, max: 100 },
  // Spielen nur möglich, wenn energie >= mindestEnergieSpielen (ab Kapitel 3)
  mindestEnergieSpielen: 15,

  // Wirkung der Methoden der Oberklasse Haustier
  methoden: {
    fuettern:     { hunger: -30, energie: 0,   laune: 5,  ausgabe: "frisst." },
    spielen:      { hunger: 10,  energie: -15, laune: 20, ausgabe: "spielt." },
    schlafen:     { hunger: 10,  energie: 40,  laune: 0,  ausgabe: "schläft." },
    zeit_vergeht: { hunger: 8,   energie: -5,  laune: -5, ausgabe: "" },
  },

  // Unterklassen (Kapitel 4)
  tierarten: {
    Haustier: { laut: "...", eigene: {} },
    Hund: {
      laut: "Wuff!",
      eigene: {
        spielen: { art: "überschrieben", hunger: 15, energie: -20, laune: 30, mindestEnergie: 20, ausgabe: "Du gehst mit {name} Gassi." },
        zeit_vergeht: { art: "erweitert", zusatz: { laune: -3 } },
      },
    },
    Katze: {
      laut: "Miau.",
      eigene: { schlafen: { art: "überschrieben", hunger: 5, energie: 50, laune: 5, ausgabe: "{name} rollt sich ein und schnurrt." } },
    },
    Hamster: {
      laut: "Fiep!",
      eigene: { zeit_vergeht: { art: "erweitert", zusatz: { hunger: 4 } } },
    },
  },

  // Bekannte Methodennamen (für die Prüfung "eigene Methode")
  standardMethoden: ["__init__", "fuettern", "spielen", "schlafen", "zeit_vergeht", "status", "laut_geben",
    "get_hunger", "get_energie", "get_laune", "_aendern", "__begrenzen", "_Haustier__begrenzen", "__str__", "__repr__"],

  // Ausführungsgrenzen
  laufzeit: { warnungNachSek: 8, abbruchNachSek: 60, testAbbruchNachSek: 12, traceMaxSchritte: 600 },
  autoVersionen: 30,

  // Unterstützungsangebote
  unterstuetzung: [
    { id: "grundlagen", name: "Grundlagen", text: "zusätzliche Erklärungen, ausgearbeitete Beispiele, Code-Puzzles" },
    { id: "standard", name: "Standard", text: "reguläre Aufgaben" },
    { id: "vertiefung", name: "Vertiefung", text: "anspruchsvollere Modellierung, Vergleich von Entwürfen, offene Transferaufgaben" },
  ],
};

// Hilfsfunktion: Regeln als JSON für Python-Tests
export function regelnFuerPython() {
  return JSON.stringify({ start: CONFIG.start, grenzen: CONFIG.grenzen, methoden: CONFIG.methoden,
    mindest: CONFIG.mindestEnergieSpielen, tierarten: CONFIG.tierarten, standard: CONFIG.standardMethoden });
}
