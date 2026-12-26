<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<article>
	<h2 data-testid="privacy-heading">Datenschutzerklärung</h2>

	<section>
		<h3>Verantwortlicher</h3>
		<p>
			Verantwortlich für die Verarbeitung personenbezogener Daten auf dieser Seite ist Dominik Hellweg, erreichbar per
			E-Mail an die Adresse im <a href={resolve('/impressum')}>Impressum</a>.
		</p>
		<p>
			Dies ist eine private, nicht kommerzielle Anwendung zur Planung von Festivals und Feiern im Bekanntenkreis. Es
			findet weder Werbung noch Tracking oder eine Weitergabe von Daten zu Werbezwecken statt.
		</p>
	</section>

	<section>
		<h3>Welche Daten verarbeitet werden</h3>
		<p>Die Nutzung setzt ein Benutzerkonto voraus. Gespeichert werden dabei:</p>
		<ul>
			<li>
				<strong>Kontodaten:</strong> Nickname (Pflichtangabe, dient der Anmeldung) sowie – jeweils freiwillig – Vorname, Nachname
				und E-Mail-Adresse, bei einer E-Mail-Adresse zusätzlich, ob und wann sie bestätigt wurde. Das Passwort wird ausschließlich
				als bcrypt-Hash gespeichert, nie im Klartext.
			</li>
			<li>
				<strong>Profilbild:</strong> ein optional hochgeladenes Bild, gespeichert in der Datenbank.
			</li>
			<li>
				<strong>Festivals:</strong> Name, Beschreibung, Ort, Datum und Angaben zur Verpflegung der von Nutzenden angelegten
				Veranstaltungen.
			</li>
			<li>
				<strong>Zu- und Absagen:</strong> Teilnahmestatus, Anzahl mitgebrachter Gäste, mitgebrachte Speisen und Getränke sowie
				ein freier Kommentar.
			</li>
			<li>
				<strong>Terminabstimmungen:</strong> Titel, Beschreibung, die zur Wahl gestellten Tage und eine optionale Frist sowie
				je Teilnehmendem die Antwort (Ja, Vielleicht, Nein) zu jedem Tag.
			</li>
			<li>
				<strong>Kommentare:</strong> Text, Verfasser und Bezug (Festival oder Profil) samt Zeitpunkt.
			</li>
			<li>
				<strong>Soziale Verknüpfungen:</strong> Gruppen samt Mitgliedschaften sowie Freundschaften und offene Freundschaftsanfragen.
			</li>
			<li>
				<strong>Sitzungsdaten:</strong> ein zufälliger Sitzungstoken, der die Anmeldung aufrechterhält.
			</li>
			<li>
				<strong>Einmal-Links:</strong> für Links zur Bestätigung der E-Mail-Adresse und zum Zurücksetzen des Passworts ein
				Prüfwert (Hash) des Links, sein Zweck, die betroffene Adresse und der Ablaufzeitpunkt – nicht der Link selbst.
			</li>
		</ul>
		<p>
			Zu allen genannten Datensätzen werden technisch bedingt Erstellungs- und Änderungszeitpunkt gespeichert. Eine
			automatisierte Entscheidungsfindung oder ein Profiling findet nicht statt.
		</p>
	</section>

	<section>
		<h3>Zweck und Rechtsgrundlage</h3>
		<p>
			Sämtliche Daten dienen allein dem Betrieb der Anwendung: der Anmeldung, der Darstellung von Festivals und Profilen
			gegenüber anderen angemeldeten Nutzenden und der Planung von Veranstaltungen. Rechtsgrundlage ist Art. 6 Abs. 1
			lit. b DSGVO (Erfüllung des Nutzungsverhältnisses) für Konto- und Veranstaltungsdaten sowie Art. 6 Abs. 1 lit. f
			DSGVO (berechtigtes Interesse an einem funktionsfähigen und missbrauchssicheren Betrieb) für Sitzungsdaten und
			Server-Protokolle. Freiwillige Angaben wie Vorname, Nachname, E-Mail-Adresse und Profilbild beruhen auf Art. 6
			Abs. 1 lit. a DSGVO (Einwilligung) und können jederzeit in den
			<a href={resolve('/settings')}>Einstellungen</a> geändert oder entfernt werden.
		</p>
		<p>
			Eine hinterlegte E-Mail-Adresse wird ausschließlich genutzt, um einen Link zu ihrer Bestätigung zu schicken und –
			nur an bestätigte Adressen und nur auf Anforderung – einen Link zum Zurücksetzen des Passworts. Werbung,
			Newsletter oder sonstige Benachrichtigungen werden nicht verschickt.
		</p>
	</section>

	<section>
		<h3>Sichtbarkeit für andere Nutzende</h3>
		<p>
			Diese Anwendung ist ein geschlossener Bereich: Ohne Anmeldung sind keine Inhalte zugänglich. Angemeldete Nutzende
			können die Profile anderer samt der Kommentare darauf sehen. Ein Festival mit seinen Zu- und Absagen und
			Kommentaren sehen nur, wer es angelegt hat, dessen Freunde und alle, die darauf schon geantwortet haben. Eine
			Terminabstimmung samt aller Antworten und der Nicknames der Antwortenden sieht jede angemeldete Person, der der
			Link dazu vorliegt. Angaben, die nicht geteilt werden sollen, sollten deshalb nicht hinterlegt werden –
			insbesondere die freiwilligen Profilfelder. Die E-Mail-Adresse ist für andere nicht sichtbar.
		</p>
	</section>

	<section>
		<h3>Cookies</h3>
		<p>Es werden höchstens zwei Cookies gesetzt, beide technisch notwendig oder ausdrücklich gewünscht:</p>
		<ul>
			<li>
				<strong><code>session</code></strong> – nach der Anmeldung. Es enthält keinen Namen und keine Profildaten, sondern
				nur einen zufälligen Token, über den die Sitzung serverseitig zugeordnet wird. Es läuft spätestens nach 30 Tagen ab
				und wird beim Logout gelöscht.
			</li>
			<li>
				<strong><code>lang</code></strong> – nur, wenn jemand über den Umschalter die Sprache wechselt. Es enthält
				allein die gewählte Sprache (<code>de</code> oder <code>en</code>), damit sie beim nächsten Besuch erhalten
				bleibt, und läuft nach einem Jahr ab.
			</li>
		</ul>
		<p>
			Es gibt keine Analyse-, Werbe- oder Drittanbieter-Cookies. Eine Einwilligung ist für beide nach § 25 Abs. 2 TDDDG
			nicht erforderlich: Das eine braucht die Anmeldung, das andere speichert eine Einstellung, die die Person selbst
			vorgenommen hat.
		</p>
	</section>

	<section>
		<h3>Server-Protokolle und Missbrauchsschutz</h3>
		<p>
			Beim Aufruf der Seite fallen beim Hoster technische Protokolldaten an (unter anderem IP-Adresse, Zeitpunkt,
			aufgerufene Adresse, Browsertyp). Sie dienen dem sicheren Betrieb und der Fehlersuche.
		</p>
		<p>
			Zum Schutz vor dem automatisierten Durchprobieren von Passwörtern wird bei fehlgeschlagenen Anmeldeversuchen die
			IP-Adresse zusammen mit dem verwendeten Nickname für 15 Minuten im Arbeitsspeicher des Servers vorgehalten. Diese
			Angaben werden nicht in der Datenbank gespeichert und verfallen automatisch. Ebenso wird die Zahl der für ein
			Konto angeforderten E-Mails eine Stunde lang im Arbeitsspeicher gezählt, damit sich darüber kein fremdes Postfach
			zuschütten lässt.
		</p>
	</section>

	<section>
		<h3>Hosting</h3>
		<p>
			Die Anwendung wird bei der uberspace.de GmbH (Sonnenberger Straße 16, 65193 Wiesbaden) betrieben. Der Hoster
			verarbeitet die Daten ausschließlich weisungsgebunden als Auftragsverarbeiter nach Art. 28 DSGVO. Die Server
			stehen in Deutschland; eine Übermittlung in Drittländer findet nicht statt. Auch die E-Mails der Anwendung werden
			über den Mailserver des Hosters verschickt.
		</p>
	</section>

	<section>
		<h3>Speicherdauer</h3>
		<p>
			Konto- und Inhaltsdaten werden gespeichert, solange das Benutzerkonto besteht. Das Konto lässt sich jederzeit
			selbst in den <a href={resolve('/settings')}>Einstellungen</a> löschen; dabei werden alle verknüpften Daten unwiderruflich
			mitgelöscht: Profil und Profilbild, die eigenen Festivals samt der Zu- und Absagen aller Gäste, die eigenen Gruppen,
			sämtliche Kommentare – die selbst geschriebenen ebenso wie die, die andere auf dem eigenen Profil und an den eigenen
			Festivals hinterlassen haben –, Freundschaften, offene Freundschaftsanfragen, die Zusagen zu fremden Festivals sowie
			die eigenen Terminabstimmungen samt aller Antworten darauf und die eigenen Antworten in fremden Abstimmungen. Wer eine
			Abstimmung angelegt hat, kann sie auch einzeln löschen. Sitzungstoken verfallen spätestens nach 30 Tagen. Einmal-Links
			werden mit dem Einlösen gelöscht und gelten höchstens 24 Stunden (Bestätigung) bzw. eine Stunde (Passwort); abgelaufene
			Einträge werden bei der nächsten Ausgabe eines Links entfernt. Zur Löschdauer der Server-Protokolle gelten die Fristen
			des Hosters.
		</p>
	</section>

	<section>
		<h3>Rechte der betroffenen Personen</h3>
		<p>
			Es besteht das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der
			Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) sowie Widerspruch gegen Verarbeitungen auf Grundlage
			berechtigter Interessen (Art. 21). Erteilte Einwilligungen können jederzeit mit Wirkung für die Zukunft widerrufen
			werden; die Rechtmäßigkeit der bis dahin erfolgten Verarbeitung bleibt unberührt.
		</p>
		<p>
			Die wichtigsten dieser Rechte lassen sich unmittelbar in der Anwendung ausüben: Profilangaben und Passwort sind in
			den <a href={resolve('/settings')}>Einstellungen</a> änderbar, eigene Festivals und Kommentare dort löschbar, wo
			sie angezeigt werden, und das gesamte Konto lässt sich in den Einstellungen unter „Konto löschen“ selbst entfernen
			– ohne Umweg über eine Anfrage. Für alles Weitere, etwa eine Auskunft nach Art. 15 DSGVO, genügt eine Nachricht an
			die im <a href={resolve('/impressum')}>Impressum</a> genannte Adresse.
		</p>
		<p>
			Zudem besteht ein Beschwerderecht bei einer Datenschutz-Aufsichtsbehörde, für den Verantwortlichen zuständig ist
			die Landesbeauftragte für Datenschutz und Informationsfreiheit Nordrhein-Westfalen.
		</p>
	</section>

	<section>
		<h3>Datensicherheit</h3>
		<p>
			Die Übertragung erfolgt verschlüsselt über HTTPS. Passwörter werden ausschließlich als Hash gespeichert. Ein
			lückenloser Schutz von Daten bei der Übertragung im Internet ist gleichwohl nicht möglich.
		</p>
	</section>
</article>
