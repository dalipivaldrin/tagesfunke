# Tagesfunke 🔥

**Schöne Worte, jedes Mal, wenn du aufs Handy schaust.** Ein Gratis-Widget für das iPhone mit positiven Sprüchen auf dem Sperrbildschirm und dem Home-Bildschirm.

**▶ Anpassen und installieren:** https://dalipivaldrin.github.io/tagesfunke/

## Was es kann

- 1000 eigene, kurze Sprüche auf Deutsch in elf Themen: Liebe, Freundschaft, Guten Morgen, Freude, Selbstvertrauen, Anfangen, Dranbleiben, Ruhe, Lernen, Sport, Ziele
- Zwölf Sprachen: Deutsch, Englisch, Französisch, Italienisch, Spanisch, Portugiesisch, Albanisch, Türkisch, Russisch, Arabisch, Hindi, Chinesisch (je 110 Sprüche ausser Deutsch)
- Neuer Spruch jede halbe Stunde, jede Stunde, alle 3 oder 6 Stunden oder einmal am Tag
- Fünf Farben, dein Name und deine eigenen Sprüche
- Funktioniert auch ohne Internet, sobald die Sprüche einmal geladen sind
- Keine Werbung, kein Konto, keine Datensammlung. Einstellungen bleiben auf deinem iPhone.

## Installieren

1. [Scriptable](https://apps.apple.com/app/scriptable/id1405459188) gratis aus dem App Store laden
2. Auf der [Webseite](https://dalipivaldrin.github.io/tagesfunke/) dein Widget anpassen und kopieren
3. In Scriptable auf **+** tippen, einfügen, «Tagesfunke» nennen und starten
4. Auf dem Sperr- oder Home-Bildschirm ein Scriptable-Widget hinzufügen und «Tagesfunke» auswählen

Tipp: Mit dem Widget-Parameter (z. B. `Liebe`) bekommt jedes Widget sein eigenes Thema.

## Wie es funktioniert

- **Kein Spruch wiederholt sich,** bevor alle dran waren: Das Skript springt mit einer Schrittweite durch die Liste, die keinen gemeinsamen Teiler mit ihrer Länge hat.
- **Kein Server:** Der Spruch wird aus der Uhrzeit berechnet.
- **Getestet:** Die Tests führen das echte Skript mit nachgebauten Scriptable-Klassen aus.

```
node --test tests/tagesfunke.test.js
```

## Grenzen

Die Übersetzungen hat KI erstellt, Muttersprachler haben sie noch nicht geprüft. Korrekturen sind willkommen: Jede Sprache ist eine Datei in `sprachen/`.

iOS entscheidet selbst, wann ein Widget neu gezeichnet wird. Der Wechsel kann sich deshalb etwas verzögern. Sperrbildschirm-Widgets brauchen iOS 16 oder neuer.

Entwickelt von **Valdrin Dalipi** mit Unterstützung von KI (Claude).
