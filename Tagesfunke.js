// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: orange; icon-glyph: fire;

// Tagesfunke – personalisierbares Widget mit positiven Sprüchen für das iPhone
// https://github.com/dalipivaldrin/tagesfunke

// Starteinstellungen. Später änderst du alles im Menü (Skript in Scriptable antippen).
const START = {"sprache":"de","kategorie":"Alle","stunden":3,"farbe":"Nacht","name":""};

const QUELLE = "https://raw.githubusercontent.com/dalipivaldrin/tagesfunke/main/sprachen/";

const FARBEN = {
  Nacht: ["#101a3a", "#2b3f7a", "#ffffff"],
  Sonne: ["#ff8a3d", "#ffc15e", "#3a1c00"],
  Wald: ["#0f3d2e", "#2e7d5b", "#ffffff"],
  Beere: ["#4a1242", "#a23b72", "#ffffff"],
  Papier: ["#f6f1e7", "#e6dcc8", "#2b2620"],
};
const STUNDEN = [0.5, 1, 3, 6, 24];
const SPRACHEN = { de: "Deutsch", en: "English", fr: "Français", it: "Italiano", es: "Español", pt: "Português", sq: "Shqip", tr: "Türkçe", ru: "Русский", ar: "العربية", hi: "हिन्दी", zh: "中文" };

// Reserve, falls beim ersten Start kein Internet da ist
const RESERVE = {
  sprache: "Sprache", thema: "Thema", alle: "Alle", wechsel: "Neuer Spruch", farbe: "Farbe",
  intervalle: ["Jede halbe Stunde", "Jede Stunde", "Alle 3 Stunden", "Alle 6 Stunden", "Einmal am Tag"],
  farben: Object.keys(FARBEN),
  menue: ["Vorschau", "Name", "Eigenen Spruch hinzufügen", "Eigene Sprüche löschen", "Eigene Sprüche", "Zurück", "Speichern", "Abbrechen", "Für {name}"],
  themen: { Anfangen: "Anfangen", Freude: "Freude" },
  sprueche: {
    Anfangen: ["Fang klein an. Aber fang an.", "Zehn Minuten sind mehr als gar nichts."],
    Freude: ["Schau hoch. Der Himmel ist gratis.", "Gute Laune darf grundlos sein."],
  },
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

// Jede Sprache höchstens einmal pro Woche neu laden, sonst aus dem Speicher
async function laden(sprache) {
  const lokal = lesen(`sprache-${sprache}`, null);
  const woche = 7 * 24 * 3600 * 1000;
  if (lokal && Date.now() - lokal.zeit < woche) return lokal.daten;
  try {
    const anfrage = new Request(`${QUELLE}${sprache}.json`);
    anfrage.timeoutInterval = 8;
    const daten = await anfrage.loadJSON();
    if (!daten.sprueche || !daten.themen) throw new Error("Unerwartetes Format");
    schreiben(`sprache-${sprache}`, { zeit: Date.now(), daten });
    return daten;
  } catch (e) {
    return lokal ? lokal.daten : RESERVE;
  }
}

// Thema darf der interne Name oder der Name in der gewählten Sprache sein
function auswahl(daten, eigene, wunsch) {
  if (wunsch === "Eigene" && eigene.length) return eigene;
  const thema = Object.keys(daten.themen).find((k) => k === wunsch || daten.themen[k] === wunsch);
  if (thema) return daten.sprueche[thema];
  return Object.values(daten.sprueche).flat().concat(eigene);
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

function bauen(spruch, einst, familie, daten) {
  const rechts = einst.sprache === "ar";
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
    if (rechts) t.rightAlignText();
    return w;
  }

  const [oben, unten, schrift] = FARBEN[einst.farbe] || FARBEN.Nacht;
  const verlauf = new LinearGradient();
  verlauf.colors = [new Color(oben), new Color(unten)];
  verlauf.locations = [0, 1];
  w.backgroundGradient = verlauf;
  w.setPadding(14, 14, 14, 14);

  if (einst.name) {
    const gruss = w.addText(daten.menue[8].replace("{name}", () => einst.name));
    gruss.font = Font.mediumSystemFont(12);
    gruss.textColor = new Color(schrift, 0.75);
    gruss.lineLimit = 1;
  }
  w.addSpacer();
  const t = w.addText(spruch);
  t.font = Font.boldRoundedSystemFont({ small: 17, medium: 21 }[familie] || 30);
  t.textColor = new Color(schrift);
  t.minimumScaleFactor = 0.5;
  if (rechts) t.rightAlignText();
  w.addSpacer();
  return w;
}

// Gibt die Nummer der gewählten Zeile zurück, -1 bei Abbruch
async function waehlen(titel, zeilen, zurueck) {
  const a = new Alert();
  a.title = titel;
  zeilen.forEach((z) => a.addAction(z));
  a.addCancelAction(zurueck);
  return a.presentSheet();
}

async function eingeben(titel, wert, daten) {
  const a = new Alert();
  a.title = titel;
  a.addTextField("", wert);
  a.addAction(daten.menue[6]);
  a.addCancelAction(daten.menue[7]);
  return (await a.presentAlert()) < 0 ? null : a.textFieldValue(0).trim();
}

const einstellungen = () => ({ ...START, ...lesen("einstellungen", {}) });
const aktuellerSpruch = (daten, einst, thema) =>
  spruchFuer(auswahl(daten, lesen("eigene", []), thema), zeitfenster(new Date(), einst.stunden));

async function menue() {
  for (;;) {
    const einst = einstellungen();
    const daten = await laden(einst.sprache);
    const eigene = lesen("eigene", []);
    const [vorschau, name, neu, loeschen, meine, zurueck] = daten.menue;
    const merken = (teil) => schreiben("einstellungen", { ...einst, ...teil });
    const themen = { Alle: daten.alle, ...daten.themen, ...(eigene.length ? { Eigene: meine } : {}) };
    const farben = Object.keys(FARBEN);

    const wahl = await waehlen("Tagesfunke", [
      vorschau,
      `${daten.sprache}: ${SPRACHEN[einst.sprache]}`,
      `${daten.thema}: ${themen[einst.kategorie] || daten.alle}`,
      `${daten.wechsel}: ${daten.intervalle[STUNDEN.indexOf(einst.stunden)]}`,
      `${daten.farbe}: ${daten.farben[farben.indexOf(einst.farbe)]}`,
      `${name}: ${einst.name || "–"}`,
      neu,
      `${loeschen} (${eigene.length})`,
    ], zurueck);

    if (wahl === -1) return;
    if (wahl === 0) {
      await bauen(aktuellerSpruch(daten, einst, einst.kategorie), einst, "medium", daten).presentMedium();
    } else if (wahl === 1) {
      const i = await waehlen(daten.sprache, Object.values(SPRACHEN), zurueck);
      if (i >= 0) merken({ sprache: Object.keys(SPRACHEN)[i] });
    } else if (wahl === 2) {
      const i = await waehlen(daten.thema, Object.values(themen), zurueck);
      if (i >= 0) merken({ kategorie: Object.keys(themen)[i] });
    } else if (wahl === 3) {
      const i = await waehlen(daten.wechsel, daten.intervalle, zurueck);
      if (i >= 0) merken({ stunden: STUNDEN[i] });
    } else if (wahl === 4) {
      const i = await waehlen(daten.farbe, daten.farben, zurueck);
      if (i >= 0) merken({ farbe: farben[i] });
    } else if (wahl === 5) {
      const text = await eingeben(name, einst.name, daten);
      if (text !== null) merken({ name: text });
    } else if (wahl === 6) {
      const text = await eingeben(neu, "", daten);
      if (text) schreiben("eigene", [...eigene, text]);
    } else if (wahl === 7 && eigene.length) {
      const i = await waehlen(loeschen, eigene, zurueck);
      if (i >= 0) schreiben("eigene", eigene.filter((_, n) => n !== i));
    }
  }
}

if (config.runsInWidget || config.runsInAccessoryWidget) {
  const einst = einstellungen();
  const daten = await laden(einst.sprache);
  const thema = (args.widgetParameter || einst.kategorie).trim(); // pro Widget ein eigenes Thema möglich
  Script.setWidget(bauen(aktuellerSpruch(daten, einst, thema), einst, config.widgetFamily || "small", daten));
} else {
  await menue();
}
Script.complete();
