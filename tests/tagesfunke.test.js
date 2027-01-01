// Führt das echte Skript mit nachgebauten Scriptable-Klassen aus.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ordner = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(ordner, 'Tagesfunke.js'), 'utf8');
const SPRUECHE = JSON.parse(fs.readFileSync(path.join(ordner, 'sprueche.json'), 'utf8'));
const alle = Object.values(SPRUECHE).flat();
const AsyncFunction = (async () => {}).constructor;

async function starten({ familie = 'small', widget = true, parameter = null, online = true, dateien = {}, antworten = [], text = '' } = {}) {
  let gesetzt = null, geladen = 0;
  class ListWidget {
    constructor() { this.texte = []; this.vorschau = 0; }
    addText(s) { const t = { text: s, centerAlignText() {} }; this.texte.push(t); return t; }
    addSpacer() {} setPadding() {}
    async presentMedium() { gesetzt = this; }
  }
  class Alert {
    constructor() { this.aktionen = []; }
    addAction(a) { this.aktionen.push(a); } addCancelAction() {} addTextField() {}
    textFieldValue() { return text; }
    async presentAlert() { return 0; }
    async presentSheet() { const w = antworten.shift(); return w === undefined ? -1 : this.aktionen.findIndex((a) => a.startsWith(w)); }
  }
  class Request { async loadJSON() { geladen++; if (!online) throw new Error('offline'); return SPRUECHE; } }
  const FileManager = { local: () => ({
    documentsDirectory: () => '', joinPath: (a, b) => b, fileExists: (p) => p in dateien,
    readString: (p) => dateien[p], writeString: (p, s) => { dateien[p] = s; },
  }) };
  const Font = new Proxy({}, { get: () => () => ({}) });
  const Script = { setWidget: (w) => { gesetzt = w; }, complete() {} };
  const config = { runsInWidget: widget, runsInAccessoryWidget: widget && familie.startsWith('accessory'), widgetFamily: familie };
  const namen = ['ListWidget', 'Alert', 'Request', 'FileManager', 'Font', 'Color', 'LinearGradient', 'Script', 'config', 'args'];
  const intern = await new AsyncFunction(...namen, code + '\nreturn { spruchFuer, zeitfenster, naechsterWechsel };')(
    ListWidget, Alert, Request, FileManager, Font, class {}, class {}, Script, config, { widgetParameter: parameter });
  return { w: gesetzt, geladen, dateien, intern };
}

test('Sprüche sind eindeutig und kurz genug', () => {
  assert.equal(new Set(alle).size, alle.length);
  assert.ok(alle.every((s) => s.length <= 75));
});
for (const familie of ['small', 'medium', 'large', 'accessoryRectangular', 'accessoryInline']) {
  test(`Widget ${familie} zeigt einen Spruch`, async () => {
    const { w } = await starten({ familie });
    assert.ok(alle.includes(w.texte.at(-1).text));
    assert.ok(w.refreshAfterDate > new Date());
  });
}
test('Jeder Spruch kommt einmal, bevor sich einer wiederholt', async () => {
  const { intern } = await starten();
  for (const n of [1, 2, 3, 50, alle.length]) {
    const liste = Array.from({ length: n }, (_, i) => i);
    const gesehen = new Set(liste.map((i) => intern.spruchFuer(liste, 9000 + i)));
    assert.equal(gesehen.size, n);
  }
});
test('Nächster Wechsel liegt genau auf der Fenstergrenze', async () => {
  const { intern } = await starten();
  const jetzt = new Date(2027, 0, 1, 10, 20);
  assert.equal(intern.naechsterWechsel(jetzt, 24).getTime(), new Date(2027, 0, 2).getTime());
  assert.equal(intern.naechsterWechsel(jetzt, 3).getTime(), new Date(2027, 0, 1, 12).getTime());
});
test('Ohne Internet läuft es mit Reserve oder gespeicherten Sprüchen', async () => {
  const a = await starten({ online: false });
  assert.ok(a.w.texte.at(-1).text.length > 0);
  const b = await starten({ dateien: a.dateien });
  const c = await starten({ online: false, dateien: b.dateien });
  assert.equal(c.geladen, 0);
});
test('Widget-Parameter wählt das Thema', async () => {
  const { w } = await starten({ parameter: 'Ruhe' });
  assert.ok(SPRUECHE.Ruhe.includes(w.texte.at(-1).text));
});
test('Menü speichert Farbe, Name und eigene Sprüche', async () => {
  const { dateien } = await starten({ widget: false, text: 'Alex', antworten: ['Farbe', 'Wald', 'Name', 'Eigenen', 'Thema', 'Eigene', 'Vorschau'] });
  const e = JSON.parse(dateien['tagesfunke-einstellungen.json']);
  assert.equal(e.farbe, 'Wald'); assert.equal(e.name, 'Alex'); assert.equal(e.kategorie, 'Eigene');
  const { w } = await starten({ dateien });
  assert.deepEqual(w.texte.map((t) => t.text), ['Für Alex', 'Alex']);
});
