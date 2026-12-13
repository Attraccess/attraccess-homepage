import { pathFor } from '../lib/routes';
import { GuideTable, GuideTemplate } from './GuideTable';

// Every legal statement was checked against the linked official text on 2026-12-13. Check it again before changing one.
const LINKS = {
  betrsichv12: 'https://www.gesetze-im-internet.de/betrsichv_2015/__12.html',
  arbschg12: 'https://www.gesetze-im-internet.de/arbschg/__12.html',
  jarbschg29: 'https://www.gesetze-im-internet.de/jarbschg/__29.html',
  dguv1: 'https://publikationen.dguv.de/regelwerk/dguv-vorschriften/2909/grundsaetze-der-praevention',
  dguv1New: 'https://publikationen.dguv.de/regelwerk/dguv-vorschriften/5316/grundsaetze-der-praevention',
  trbs1116: 'https://vorschriften.bgn-branchenwissen.de/daten/tr/trbs1116/3.htm',
};

const TEMPLATE = `Nachweis: Unterweisung und Maschineneinweisung

Maschine (Bezeichnung, Nummer, Standort):

Anlass
[ ] Erste Nutzung
[ ] Jährliche Wiederholung
[ ] Änderung an der Maschine
[ ] Nach Unfall oder Beinaheunfall

Inhalte
[ ] Gefährdungen an dieser Maschine und am Arbeitsplatz
[ ] Schutzeinrichtungen, Not-Halt, persönliche Schutzausrüstung
[ ] Rüsten, Einschalten, Arbeiten, Abschalten, Reinigen
[ ] Was nicht erlaubt ist (Materialien, Arbeitsgänge)
[ ] Verhalten bei Störung, Unfall und Erster Hilfe
[ ] Betriebsanweisung gezeigt, Fundort bekannt
[ ] Selbst unter Aufsicht gearbeitet

Datum:
Unterwiesene Person:
Unterweisende Person:
Nächste Unterweisung spätestens am:
Bemerkungen / Einschränkungen:
Unterschriften:`;

export function GuideContentDe() {
  return (
    <>
      <h1>Unterweisung an Maschinen dokumentieren: Nachweis, Vorlage, Fristen</h1>
      <p className="mt-5 text-lg">
        Wer durfte wann an welche Maschine, und wer hat das erklärt? Nach einem Unfall oder im Audit muss die Antwort auf dem Tisch liegen. Dieser
        Ratgeber zeigt, was in den Nachweis gehört, wann eine Unterweisung fällig ist und woran Dokumentation in der Praxis scheitert.
      </p>

      <h2>Das Wichtigste in Kürze</h2>
      <ul>
        <li>Unterwiesen wird, bevor jemand eine Maschine zum ersten Mal benutzt, und danach mindestens einmal im Jahr.</li>
        <li>Festzuhalten sind mindestens das Datum und die Namen der Unterwiesenen. Der Inhalt gehört ebenfalls dazu.</li>
        <li>Der Nachweis darf elektronisch geführt werden.</li>
        <li>Für Jugendliche unter 18 gilt ein kürzerer Abstand: mindestens halbjährlich.</li>
      </ul>

      <h2>Unterweisung, Einweisung, Beauftragung</h2>
      <p>Im Alltag gehen die drei Begriffe durcheinander. Für den Nachweis lohnt es sich, sie zu trennen:</p>
      <ul>
        <li>
          <strong>Unterweisung:</strong> Gefährdungen, Schutzmaßnahmen und richtiges Verhalten, zugeschnitten auf die Tätigkeit. Sie wird regelmäßig
          wiederholt.
        </li>
        <li>
          <strong>Maschineneinweisung:</strong> die praktische Einführung an genau dieser Maschine, vom Einschalten bis zum Reinigen. Bei der ersten
          Unterweisung gehört sie in der Regel dazu.
        </li>
        <li>
          <strong>Beauftragung:</strong> die Entscheidung des Betriebs, dass eine bestimmte Person eine bestimmte Maschine benutzen soll. Bei
          Arbeitsmitteln mit besonderen Gefährdungen dürfen nur beauftragte Beschäftigte ran (<a href={LINKS.betrsichv12}>§&nbsp;12 Abs. 3 BetrSichV</a>).
        </li>
      </ul>

      <h2>Was die Vorschriften verlangen</h2>
      <h3>Betriebssicherheitsverordnung (BetrSichV)</h3>
      <p>
        <a href={LINKS.betrsichv12}>§&nbsp;12 Abs. 1 BetrSichV</a> verpflichtet Arbeitgeber, Beschäftigte tätigkeitsbezogen zu unterweisen, bevor sie ein
        Arbeitsmittel verwenden, und danach regelmäßig, mindestens jedoch einmal jährlich. Das Datum jeder Unterweisung und die Namen der
        Unterwiesenen sind schriftlich festzuhalten. Außerdem braucht es in der Regel eine schriftliche Betriebsanweisung an geeigneter Stelle; eine
        mitgelieferte Gebrauchs- oder Betriebsanleitung kann sie ersetzen, wenn sie die nötigen Informationen enthält (Abs. 2).
      </p>
      <h3>Arbeitsschutzgesetz (ArbSchG)</h3>
      <p>
        <a href={LINKS.arbschg12}>§&nbsp;12 ArbSchG</a> nennt die Anlässe: Einstellung, Veränderungen im Aufgabenbereich, neue Arbeitsmittel und neue
        Technologien, jeweils vor Aufnahme der Tätigkeit. Unterwiesen wird während der Arbeitszeit. Bei Leiharbeit trifft die Pflicht den Betrieb, in
        dem gearbeitet wird.
      </p>
      <h3>DGUV Vorschrift 1</h3>
      <p>
        Auch die Unfallversicherung verlangt in <a href={LINKS.dguv1}>§&nbsp;4 der DGUV Vorschrift 1</a> eine Unterweisung der Versicherten, mindestens
        einmal jährlich, und sie muss dokumentiert werden. Im Dezember 2026 hat die DGUV eine <a href={LINKS.dguv1New}>neue Fassung</a> beschlossen, die
        die Unfallversicherungsträger voraussichtlich ab April 2027 schrittweise einführen. Danach bleibt es grundsätzlich bei der jährlichen
        Unterweisung, Abweichungen sind aber je nach Gefährdungsbeurteilung möglich. Die jährliche Frist der BetrSichV gilt unabhängig davon.
      </p>
      <h3>Jugendarbeitsschutzgesetz (JArbSchG)</h3>
      <p>
        Jugendliche werden vor der ersten Arbeit an Maschinen über die besonderen Gefahren unterwiesen. Nach{' '}
        <a href={LINKS.jarbschg29}>§&nbsp;29 JArbSchG</a> ist das mindestens halbjährlich zu wiederholen. In Ausbildungswerkstätten wird das leicht
        übersehen.
      </p>
      <h3>Und im Verein?</h3>
      <p>
        BetrSichV und ArbSchG richten sich an Arbeitgeber. Welche Pflichten gegenüber Mitgliedern, Ehrenamtlichen oder Gästen einer offenen Werkstatt
        bestehen, hängt vom Einzelfall ab; die zuständige Unfallversicherung gibt dazu Auskunft. Sinnvoll ist der Nachweis überall, wo mehrere Leute
        dieselben Maschinen benutzen.
      </p>

      <h2>Maschineneinweisung: Was in den Nachweis gehört</h2>
      <GuideTable
        head={['Angabe', 'Warum']}
        rows={[
          ['Datum', 'Vorgeschrieben (§\u00a012 BetrSichV). Daraus ergibt sich die nächste Frist.'],
          ['Name der unter\u00adwiesenen Person', 'Vorgeschrieben (§\u00a012 BetrSichV). Bei Gruppen jede Person einzeln.'],
          ['Inhalt', 'Die TRBS 1116 nennt ihn ausdrücklich. „Sicherheit an der Maschine“ reicht als Stichwort nicht weit.'],
          ['Maschine', 'Hersteller, Typ und Standort, denn zwei Kreissägen können sich sehr verschieden verhalten.'],
          ['Unter\u00adweisende Person', 'Rückfragen landen bei der richtigen Person, auch Jahre später.'],
          ['Nächster Termin', 'Was kein Datum hat, wird vergessen.'],
          ['Einschrän\u00adkungen', 'Zum Beispiel „nur Längsschnitte“ oder „nur mit Aufsicht“.'],
        ]}
      />
      <p>
        Eine Unterschrift der Unterwiesenen verlangt der Wortlaut des §&nbsp;12 BetrSichV nicht. Sie ist trotzdem üblich, weil sie belegt, dass die Person
        dabei war.
      </p>

      <h2>Vorlage zum Übernehmen</h2>
      <p>Die Vorlage passt auf eine Seite und lässt sich für jede Maschine um eigene Punkte ergänzen.</p>
      <GuideTemplate label="Vorlage für den Nachweis">{TEMPLATE}</GuideTemplate>

      <h2>Wann eine neue Unterweisung fällig ist</h2>
      <ul>
        <li>vor der ersten Nutzung einer Maschine</li>
        <li>spätestens nach einem Jahr, bei Jugendlichen nach einem halben Jahr</li>
        <li>wenn sich Aufgabe, Maschine, Werkzeug oder Arbeitsablauf ändern</li>
      </ul>
      <p>
        Darüber hinaus hat sich bewährt, nach Unfällen und Beinaheunfällen neu zu unterweisen und nach langer Pause. Wer die Abkantpresse zuletzt vor
        zehn Monaten bedient hat, ist formal vielleicht noch unterwiesen, sicher ist er oder sie damit nicht.
      </p>

      <h2>Papier, Tabelle oder Software</h2>
      <p>
        Nach der Technischen Regel <a href={LINKS.trbs1116}>TRBS 1116, Abschnitt 3.4</a>, kann die Dokumentation auch elektronisch erfolgen. Welche Form
        passt, hängt vor allem davon ab, wie viele Leute und Maschinen es sind:
      </p>
      <ul>
        <li>
          <strong>Papier</strong> reicht für eine Handvoll Leute. Es warnt aber nicht vor Fristen und hängt selten dort, wo die Maschine steht.
        </li>
        <li>
          <strong>Eine Tabelle</strong> zeigt Fristen, solange sie jemand pflegt. Spätestens bei mehreren Unterweisenden gibt es zwei Versionen davon.
        </li>
        <li>
          <strong>Software</strong> lohnt sich, wenn viele Leute wechseln oder der Nachweis an der Maschine zählen soll und nicht nur im Büro.
        </li>
      </ul>

      <h2>Woran Nachweise in der Praxis scheitern</h2>
      <ul>
        <li>Es gibt eine Liste für den ganzen Betrieb, aber keine pro Maschine.</li>
        <li>Alle unterschreiben an einem Vormittag, und niemand hat die Maschine dabei gesehen.</li>
        <li>Neue Leute fangen im März an, unterwiesen wird immer im Januar.</li>
        <li>Die Liste stimmt, nur fragt an der Maschine niemand danach.</li>
      </ul>

      <h2>Vom Nachweis zur Freigabe</h2>
      <p>
        Ein Nachweis hält fest, wer unterwiesen ist. Er hält niemanden davon ab, die Maschine ohne Unterweisung einzuschalten. Diese Lücke schließt eine
        Zugangskontrolle an der Maschine: Attraccess speichert Einweisungen pro Person und Maschine, kann sie nach einer festgelegten Zahl von Tagen
        ablaufen lassen und prüft sie am RFID-Leser, bevor die Maschine freigegeben wird. Die Unterweisung selbst und ihre Verantwortung bleiben im
        Betrieb. Wie das aussieht, zeigen die Seiten zur <a href={pathFor('industry', 'de')}>Maschinenfreigabe in der Produktion</a>, für{' '}
        <a href={pathFor('workshop', 'de')}>kleine Werkstätten</a>, für <a href={pathFor('makerspace', 'de')}>Makerspaces und Vereine</a> und für{' '}
        <a href={pathFor('research', 'de')}>Hochschulen und Labore</a>.
      </p>

      <h2>Keine Rechtsberatung</h2>
      <p>
        Dieser Ratgeber fasst Vorschriften zusammen und ersetzt keine Rechtsberatung. Maßgeblich sind die verlinkten Texte in ihrer aktuellen Fassung und
        die eigene Gefährdungsbeurteilung. Bei Fragen helfen die Fachkraft für Arbeitssicherheit und die zuständige Berufsgenossenschaft oder
        Unfallkasse.
      </p>
    </>
  );
}
