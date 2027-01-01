// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: orange; icon-glyph: fire;

// Tagesfunke – personalisierbares Motivations-Widget für das iPhone
// https://github.com/dalipivaldrin/tagesfunke

// Starteinstellungen. Später änderst du alles im Menü (Skript in Scriptable antippen).
const START = {"kategorie":"Alle","stunden":3,"farbe":"Nacht","name":""};

const QUELLE = "https://raw.githubusercontent.com/dalipivaldrin/tagesfunke/main/sprueche.json";

const FARBEN = {
  Nacht: ["#101a3a", "#2b3f7a", "#ffffff"],
  Sonne: ["#ff8a3d", "#ffc15e", "#3a1c00"],
  Wald: ["#0f3d2e", "#2e7d5b", "#ffffff"],
  Beere: ["#4a1242", "#a23b72", "#ffffff"],
  Papier: ["#f6f1e7", "#e6dcc8", "#2b2620"],
};
const INTERVALLE = { "Jede Stunde": 1, "Alle 3 Stunden": 3, "Alle 6 Stunden": 6, "Einmal am Tag": 24 };

// Reserve, falls beim ersten Start kein Internet da ist
const RESERVE = {
  Anfangen: ["Fang klein an. Aber fang an.", "Zehn Minuten sind mehr als gar nichts."],
  Ruhe: ["Atme aus. Länger als ein.", "Eins nach dem anderen. Wirklich eins."],
};

const fm = FileManager.local();
const pfad = (name) => fm.joinPath(fm.documentsDirectory(), `tagesfunke-${name}.json`);

function lesen(name, standard) {
  try {
    if (fm.fileExists(pfad(name))) return JSON.parse(fm.readString(pfad(name)));
  } catch (e) { /* beschädigte Datei: Standard verwenden */ }
  return standard;
}
const schreiben = (name, wert) => fm.writeString(pfad(name), JSON.stringify(wert));

// Sprüche höchstens einmal pro Woche neu laden, sonst aus dem Speicher
async function sprueche() {
  const lokal = lesen("sprueche", null);
  const woche = 7 * 24 * 3600 * 1000;
  if (lokal && Date.now() - lokal.zeit < woche) return lokal.daten;
  try {
    const anfrage = new Request(QUELLE);
    anfrage.timeoutInterval = 8;
    const daten = await anfrage.loadJSON();
    if (!Array.isArray(daten.Anfangen)) throw new Error("Unerwartetes Format");
    schreiben("sprueche", { zeit: Date.now(), daten });
    return daten;
  } catch (e) {
    return lokal ? lokal.daten : RESERVE;
  }
}

function auswahl(daten, eigene, kategorie) {
  if (kategorie === "Eigene" && eigene.length) return eigene;
  if (daten[kategorie]) return daten[kategorie];
  return Object.values(daten).flat().concat(eigene);
}

const ggt = (a, b) => (b ? ggt(b, a % b) : a);

// Zeitfenster in Ortszeit, damit der Tageswechsel um Mitternacht passiert
function zeitfenster(jetzt, stunden) {
  const lokal = jetzt.getTime() - jetzt.getTimezoneOffset() * 60000;
  return Math.floor(lokal / (stunden * 3600 * 1000));
}

// Springt in einer festen Schrittweite durch die Liste:
// wirkt zufällig, aber jeder Spruch kommt einmal dran, bevor sich einer wiederholt.
function spruchFuer(liste, fenster) {
  const n = liste.length;
  let schritt = Math.max(1, Math.floor(n * 0.618));
  while (ggt(schritt, n) !== 1) schritt++;
  return liste[(fenster * schritt) % n];
}

function naechsterWechsel(jetzt, stunden) {
  const ende = (zeitfenster(jetzt, stunden) + 1) * stunden * 3600 * 1000;
  return new Date(ende + jetzt.getTimezoneOffset() * 60000);
}

function bauen(spruch, einst, familie) {
  const w = new ListWidget();
  w.refreshAfterDate = naechsterWechsel(new Date(), einst.stunden);

  if (familie.startsWith("accessory")) { // Sperrbildschirm: iOS färbt selbst ein
    if (familie === "accessoryCircular") {
      w.addAccessoryWidgetBackground = true;
      const t = w.addText("🔥");
      t.centerAlignText();
      return w;
    }
    const t = w.addText(spruch);
    t.font = Font.semiboldSystemFont(14);
    t.minimumScaleFactor = 0.6;
    t.lineLimit = familie === "accessoryInline" ? 1 : 3;
    return w;
  }

  const [oben, unten, schrift] = FARBEN[einst.farbe] || FARBEN.Nacht;
  const verlauf = new LinearGradient();
  verlauf.colors = [new Color(oben), new Color(unten)];
  verlauf.locations = [0, 1];
  w.backgroundGradient = verlauf;
  w.setPadding(14, 14, 14, 14);

  if (einst.name) {
    const gruss = w.addText(`Für ${einst.name}`);
    gruss.font = Font.mediumSystemFont(12);
    gruss.textColor = new Color(schrift, 0.75);
    gruss.lineLimit = 1;
  }
  w.addSpacer();
  const t = w.addText(spruch);
  t.font = Font.boldRoundedSystemFont({ small: 17, medium: 21 }[familie] || 30);
  t.textColor = new Color(schrift);
  t.minimumScaleFactor = 0.5;
  w.addSpacer();
  return w;
}

async function waehlen(titel, optionen) {
  const a = new Alert();
  a.title = titel;
  optionen.forEach((o) => a.addAction(o));
  a.addCancelAction("Zurück");
  const i = await a.presentSheet();
  return i < 0 ? null : optionen[i];
}

async function eingeben(titel, hinweis, wert) {
  const a = new Alert();
  a.title = titel;
  a.message = hinweis;
  a.addTextField("", wert);
  a.addAction("Speichern");
  a.addCancelAction("Abbrechen");
  return (await a.presentAlert()) < 0 ? null : a.textFieldValue(0).trim();
}

async function menue(daten) {
  for (;;) {
    const einst = { ...START, ...lesen("einstellungen", {}) };
    const eigene = lesen("eigene", []);
    const wahl = await waehlen("Tagesfunke", [
      "Vorschau", `Thema: ${einst.kategorie}`, `Wechsel: alle ${einst.stunden} Std.`,
      `Farbe: ${einst.farbe}`, `Name: ${einst.name || "keiner"}`,
      "Eigenen Spruch hinzufügen", `Eigene Sprüche löschen (${eigene.length})`,
    ]);
    if (wahl === null) return;

    if (wahl === "Vorschau") {
      const s = spruchFuer(auswahl(daten, eigene, einst.kategorie), zeitfenster(new Date(), einst.stunden));
      await bauen(s, einst, "medium").presentMedium();
    } else if (wahl.startsWith("Thema")) {
      const k = await waehlen("Thema", ["Alle", ...Object.keys(daten), ...(eigene.length ? ["Eigene"] : [])]);
      if (k) schreiben("einstellungen", { ...einst, kategorie: k });
    } else if (wahl.startsWith("Wechsel")) {
      const k = await waehlen("Wie oft soll der Spruch wechseln?", Object.keys(INTERVALLE));
      if (k) schreiben("einstellungen", { ...einst, stunden: INTERVALLE[k] });
    } else if (wahl.startsWith("Farbe")) {
      const k = await waehlen("Farbe", Object.keys(FARBEN));
      if (k) schreiben("einstellungen", { ...einst, farbe: k });
    } else if (wahl.startsWith("Name")) {
      const k = await eingeben("Dein Name", "Steht klein über dem Spruch. Leer lassen für keinen Namen.", einst.name);
      if (k !== null) schreiben("einstellungen", { ...einst, name: k });
    } else if (wahl.startsWith("Eigenen")) {
      const k = await eingeben("Eigener Spruch", "Kurze Sätze passen am besten auf den Sperrbildschirm.", "");
      if (k) schreiben("eigene", [...eigene, k]);
    } else if (wahl.startsWith("Eigene Sprüche") && eigene.length) {
      const k = await waehlen("Welchen löschen?", eigene);
      if (k) schreiben("eigene", eigene.filter((x) => x !== k));
    }
  }
}

const daten = await sprueche();
if (config.runsInWidget || config.runsInAccessoryWidget) {
  const einst = { ...START, ...lesen("einstellungen", {}) };
  const thema = (args.widgetParameter || einst.kategorie).trim(); // pro Widget ein eigenes Thema möglich
  const liste = auswahl(daten, lesen("eigene", []), thema);
  Script.setWidget(bauen(spruchFuer(liste, zeitfenster(new Date(), einst.stunden)), einst, config.widgetFamily || "small"));
} else {
  await menue(daten);
}
Script.complete();
