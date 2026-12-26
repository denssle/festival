/**
 * Deutsches Wörterbuch – die REFERENZ.
 *
 * Aus den Schlüsseln dieser Datei leitet sich `TranslationKey` ab; `en.ts` ist auf
 * `Record<TranslationKey, string>` typisiert. Ein hier ergänzter Schlüssel lässt also
 * den Type-Check fehlschlagen, solange die englische Entsprechung fehlt – das ersetzt
 * das Tooling, das eine i18n-Bibliothek mitbrächte (siehe TODO.md, Punkt Mehrsprachigkeit).
 *
 * Konvention für Schlüssel: `bereich.was`, flach statt verschachtelt (gibt in der IDE
 * eine vollständige Autovervollständigung und erspart getypte Pfad-Lookups).
 * Platzhalter in geschweiften Klammern: `'Organisiert von {nickname}'`.
 *
 * Sätze mit Links oder Hervorhebungen stehen am Stück im Wörterbuch, nicht in Fragmenten:
 * `'Das ist {mark:keine} Mitbringparty.'` rendert `RichText.svelte`, `{mark:keine}` wird
 * dort zum Snippet `mark` mit dem Text `keine`. Nur so kann eine Übersetzung die
 * Wortstellung ändern.
 */
export const de = {
	// Kopfzeile
	'nav.festivals': 'Festivals',
	'nav.groups': 'Gruppen',
	'nav.polls': 'Abstimmungen',
	'nav.updates': 'Updates',
	'nav.settings': 'Einstellungen',
	'nav.logout': 'Logout',
	'nav.login': 'Anmelden',
	'nav.register': 'Registrieren',

	// Fußzeile
	'footer.about': 'About',
	'footer.imprint': 'Impressum',
	'footer.privacy': 'Datenschutz',

	// Sprachumschalter. Die Sprachnamen stehen bewusst in BEIDEN Wörterbüchern gleich
	// (Endonyme): Wer die Oberfläche auf Englisch hat und zurück nach Deutsch will,
	// sucht nach "Deutsch", nicht nach "German".
	'language.label': 'Sprache',
	'language.de': 'Deutsch',
	'language.en': 'English',

	// Übergreifende Fehler. Bewusst geteilt statt pro Route dupliziert – vorher stand
	// dieselbe Aussage mehrfach im Code, teils auf Deutsch, teils auf Englisch.
	'error.notAuthenticated': 'Nicht angemeldet.',
	'error.nameRequired': 'Name ist erforderlich.',
	'error.nicknameInvalid': 'Ungültiger Nickname.',
	'error.missingData': 'Es fehlen Angaben.',
	'error.inputTooLong': 'Eine Eingabe ist zu lang (höchstens {max} Zeichen).',
	'error.internal': 'Interner Serverfehler.',
	'error.notFound': 'Nicht gefunden.',
	'error.forbidden': 'Dafür fehlt dir die Berechtigung.',
	'error.network': 'Keine Verbindung zum Server. Bist du online?',
	'error.tooLarge': 'Das ist zu groß.',
	'error.tooManyRequests': 'Zu viele Anfragen. Bitte versuch es gleich noch einmal.',

	// Anmeldung und Registrierung
	'auth.error.credentialsMissing': 'Nickname und/oder Passwort fehlen.',
	'auth.error.passwordInvalid': 'Passwort ungültig.',
	'auth.error.rateLimited': 'Zu viele Fehlversuche. Bitte später erneut versuchen.',
	'auth.error.passwordTooShort': 'Das Passwort muss mindestens {min} Zeichen lang sein.',
	'auth.error.passwordTooLong':
		'Das Passwort darf höchstens {max} Bytes lang sein – mit Umlauten oder Emojis sind das weniger Zeichen.',
	'auth.error.passwordEqualsNickname': 'Das Passwort darf nicht dein Nickname sein.',
	'auth.error.passwordTooCommon':
		'Dieses Passwort ist sehr verbreitet und wird bei Angriffen als Erstes probiert. Bitte nimm ein anderes.',
	'auth.error.userCreationFailed': 'Der Benutzer konnte nicht angelegt werden.',
	'auth.error.currentPasswordRequired': 'Bitte das aktuelle Passwort angeben.',
	'auth.error.newPasswordRequired': 'Bitte das neue Passwort und die Wiederholung angeben.',
	'auth.error.passwordsDoNotMatch': 'Die Passwörter stimmen nicht überein.',

	// Übersetzung der ChangeResult-Werte. Die Enumwerte selbst ('Not authorized', …) sind
	// Ergebniscodes und blieben bisher unübersetzt in der Oberfläche stehen.
	'changeResult.success': 'Erfolgreich.',
	'changeResult.notAuthorized': 'Dazu bist du nicht berechtigt.',
	'changeResult.dataMissing': 'Es fehlen Angaben.',
	'changeResult.alreadyInGroup': 'Du bist bereits Mitglied dieser Gruppe.',
	'changeResult.failure': 'Die Aktion ist fehlgeschlagen.',

	// Einstellungen
	'settings.password.changed': 'Passwort geändert.',
	'settings.password.changeFailed': 'Die Passwortänderung ist fehlgeschlagen.',
	'settings.password.currentIncorrect': 'Das aktuelle Passwort ist falsch.',
	'settings.account.deletionFailed': 'Die Löschung des Kontos ist fehlgeschlagen.',
	'settings.account.passwordRequired': 'Zum Löschen des Kontos ist das Passwort erforderlich.',

	// Profil
	'profile.updated': 'Profil aktualisiert.',
	'profile.error.updateFailed': 'Die Aktualisierung ist fehlgeschlagen.',
	'profile.error.emailInUse': 'Diese E-Mail-Adresse wird bereits verwendet.',

	// Festivals
	'festival.error.notFound': 'Festival nicht gefunden.',
	'festival.error.creationFailed': 'Das Festival konnte nicht angelegt werden.',
	'festival.error.missingIdOrName': 'Festival-ID oder Name fehlt.',

	// Gruppen
	'group.joined': 'Du bist der Gruppe erfolgreich beigetreten!',
	'group.left': 'Du hast die Gruppe verlassen.',
	'group.error.notFound': 'Gruppe nicht gefunden.',

	// Profil
	'profile.error.notFound': 'Benutzer nicht gefunden.',

	// Startseite
	'home.heading': 'Festivals',
	'home.welcome': 'Willkommen hier.',
	'home.newFestival': 'Neues Fest anlegen',
	'home.byAuthor': 'von {author}',
	'home.start': 'Start:',
	'home.guestCount': 'Bisherige Gäste: {count}',
	'home.empty': 'Hier erscheinen deine Feste und die deiner Freunde. Leg eins an oder füge Freunde hinzu!',

	// About
	'about.heading': 'Über diese Seite',
	'about.credits':
		'Diese Seite wurde erstellt mit {svelte}. Das Styling kommt von {simplecss} und die Daten werden gespeichert in einer {mariadb}.',
	'about.hosting': 'Die Seite ist gehostet auf {uberspace}.',
	'about.uberspaceAlt': 'uberspace-Banner',
	'about.version': 'Version: {version}',

	// Formularbausteine
	'form.nickname': 'Nickname',
	'form.password': 'Passwort',
	'form.passwordRepeat': 'Passwort Wiederholung',
	'form.go': 'Los gehts!',
	'form.save': 'Speichern',
	'form.cancel': 'Abbrechen',
	'form.back': 'Zurück',

	// Anmeldung
	'login.heading': 'Anmeldung',
	'login.noAccount': 'Noch nicht angemeldet? Dann',
	'login.registerLink': 'hier registrieren.',

	// Registrierung
	'registration.heading': 'Registrierung',
	'registration.haveAccount': 'Bereits ein Konto?',
	'registration.loginLink': 'Hier geht es zur Anmeldung.',

	// Allgemeine Aktionen
	'action.edit': 'Bearbeiten',
	'action.delete': 'Löschen',
	'common.areYouSure': 'Bist du dir sicher?',
	'error.unknown': 'Unbekannter Fehler',
	'table.name': 'Name',

	// Festival: Formular
	'festival.new.heading': 'Neue Veranstaltung anlegen',
	'festival.form.name': 'Name der Veranstaltung',
	'festival.form.description': 'Kurze Beschreibung',
	'festival.form.location': 'Ort',
	'festival.bringFood': 'Gäste sollen etwas zu Essen mitbringen.',
	'festival.bringDrink': 'Gäste sollen etwas zu trinken mitbringen.',

	// Festival: Detailseite
	'festival.organisedBy': 'Organisiert von',
	'festival.startDate': 'Startdatum:',
	'festival.description': 'Beschreibung:',
	'festival.where': 'Wo:',
	'festival.join': 'Zusagen',
	'festival.joinEdit': 'Zusage bearbeiten',
	'festival.decline': 'Absagen',
	'festival.declineEdit': 'Absage bearbeiten',
	'festival.maybe': 'Vielleicht',
	'festival.maybeEdit': 'Vielleicht bearbeiten',
	'festival.notYours': 'Das ist nicht dein Event.',
	'festival.error.deleteFailed': 'Löschen fehlgeschlagen.',
	'festival.error.joinFailed': 'Fehler beim Zusagen: {message}',
	'festival.error.declineFailed': 'Absagen fehlgeschlagen.',
	'festival.error.maybeFailed': 'Die Antwort „Vielleicht“ konnte nicht gespeichert werden.',

	// Festival: Gästelisten
	'festival.coming.heading': 'Zusagen:',
	'festival.coming.intro': 'Bisher haben sich angemeldet:',
	'festival.coming.food': 'Essen',
	'festival.coming.drink': 'Trinken',
	'festival.coming.otherGuests': 'Weitere Gäste',
	'festival.coming.total': 'Summe',
	'festival.coming.empty': 'Es hat noch niemand zugesagt.',
	'festival.notComing.heading': 'Absagen:',
	'festival.notComing.comment': 'Kommentar',
	'festival.notComing.empty': 'Es hat noch niemand abgesagt.',
	'festival.maybe.heading': 'Vielleicht:',
	'festival.maybe.empty': 'Es hat noch niemand mit „Vielleicht“ geantwortet.',

	// Festival: Zusage-Dialog
	'festival.joinDialog.confirm': 'Beitreten',
	'festival.joinDialog.heading': 'Bei dem Event bin ich dabei!',
	'festival.joinDialog.otherGuests': 'Ich bringe weitere Gäste mit (die hier nicht angemeldet sind):',
	'festival.joinDialog.food': 'Ich bringe etwas zu essen mit:',
	'festival.joinDialog.drink': 'Ich bringe etwas zu trinken mit:',
	'festival.joinDialog.byo': 'Hinweis: Das ist eine Mitbringparty.',
	'festival.joinDialog.notByo': 'Hinweis: Das ist {mark:keine} Mitbringparty.',

	// Festival: Absage-Dialog
	'festival.declineDialog.text': 'Leider bin ich / sind wir bei dem Event nicht dabei.',
	'festival.declineDialog.comment': 'Kommentar (optional):',
	'festival.maybeDialog.text': 'Ich weiß noch nicht sicher, ob ich / wir dabei sind.',

	// Gruppen: Übersicht
	'group.heading': 'Gruppen',
	'group.intro': 'Hier kannst du dich vernetzen.',
	'group.mine': 'Deine Gruppen',
	'group.mineEmpty': 'Du bist in keiner Gruppe.',
	'group.search.heading': 'Gruppen suchen',
	'group.search.placeholder': 'Gruppenname oder Beschreibung...',
	'group.search.submit': 'Suchen',
	'group.search.results': 'Suchergebnisse für "{term}"',
	'group.search.empty': 'Keine Gruppen gefunden.',
	'group.new.section': 'Neue Gruppe',
	'group.new.create': 'Neue Gruppe anlegen',

	// Gruppen: Detailseite
	'group.deleteConfirm':
		'Bist du sicher, dass du diese Gruppe löschen möchtest? Dies kann nicht rückgängig gemacht werden.',
	'group.delete': 'Gruppe löschen',
	'group.join': 'Beitreten',
	'group.leave': 'Gruppe verlassen',
	'group.members': 'Mitglieder',
	'group.owner': 'Besitzer',
	'group.membersEmpty': 'Keine Mitglieder in dieser Gruppe.',

	// Gruppen: Formular
	'group.edit.heading': 'Gruppe bearbeiten',
	'group.form.nameLabel': 'Name',
	'group.form.name': 'Name der Gruppe',
	'group.form.descriptionLabel': 'Beschreibung',
	'group.form.description': 'Kurze Beschreibung',
	'poll.heading': 'Terminabstimmungen',
	'poll.intro': 'Finde mit anderen den passenden Tag: Schlag ein paar Tage vor und schick den Link herum.',
	'poll.mine': 'Deine Abstimmungen',
	'poll.mineEmpty': 'Du hast noch keine Abstimmung angelegt.',
	'poll.closedBadge': 'geschlossen',
	'poll.new.section': 'Neue Abstimmung',
	'poll.new.create': 'Neue Abstimmung anlegen',
	'poll.form.titleLabel': 'Titel',
	'poll.form.title': 'Worum geht es?',
	'poll.form.descriptionLabel': 'Beschreibung',
	'poll.form.description': 'Optional: Details für alle, die abstimmen',
	'poll.form.days': 'Tage zur Wahl',
	'poll.form.daysHint': 'Bis zu {max} Tage. Leere Felder werden ignoriert.',
	'poll.form.addDay': 'Weiteren Tag hinzufügen',
	'poll.form.removeDay': 'Tag entfernen',
	'poll.form.deadline': 'Abstimmen möglich bis (optional)',
	'poll.form.deadlineHint': 'Ohne Uhrzeit gilt der ganze Tag.',
	'poll.error.titleRequired': 'Bitte gib einen Titel an.',
	'poll.error.daysNone': 'Bitte wähle mindestens einen Tag.',
	'poll.error.daysInvalid': 'Mindestens ein Tag ist ungültig.',
	'poll.error.daysPast': 'Vergangene Tage können nicht zur Wahl stehen.',
	'poll.error.daysTooMany': 'Höchstens {max} Tage.',
	'poll.error.deadlineInvalid': 'Die Frist ist ungültig.',
	'poll.error.deadlinePast': 'Die Frist muss in der Zukunft liegen.',
	'poll.error.notFound': 'Abstimmung nicht gefunden.',
	'poll.error.closed': 'Diese Abstimmung ist geschlossen.',
	'poll.error.voteInvalid': 'Bitte beantworte mindestens einen der Tage dieser Abstimmung.',
	'poll.byAuthor': 'Angelegt von {author}',
	'poll.deadline': 'Abstimmen bis {date}',
	'poll.closedInfo': 'Die Abstimmung ist geschlossen. Das Ergebnis bleibt sichtbar.',
	'poll.share': 'Link zum Teilen',
	'poll.share.copy': 'Kopieren',
	'poll.share.copied': 'Kopiert!',
	'poll.answer.yes': 'Ja',
	'poll.answer.maybe': 'Vielleicht',
	'poll.answer.no': 'Nein',
	'poll.yourAnswers': 'Deine Antworten',
	'poll.submit': 'Antworten speichern',
	'poll.saved': 'Deine Antworten sind gespeichert.',
	'poll.results': 'Ergebnis',
	'poll.best': 'passt am besten',
	'poll.noVotes': 'Noch hat niemand geantwortet.',
	'poll.participant': 'Wer',
	'poll.total': 'Summe',
	'poll.close': 'Abstimmung schließen',
	'poll.reopen': 'Wieder öffnen',
	'poll.closedMsg': 'Die Abstimmung ist geschlossen.',
	'poll.reopenedMsg': 'Die Abstimmung ist wieder offen.',
	'poll.delete': 'Abstimmung löschen',
	'poll.deleteConfirm': 'Willst du diese Abstimmung wirklich löschen? Alle Antworten gehen verloren.',

	// Profil
	'profile.heading': 'Benutzer',
	'profile.friends': 'Freunde:',
	'profile.friendsEmpty': 'Es sieht so aus, als hättest du keine Freunde hier.',
	'profile.friendsEmptyComfort': 'Das liegt bestimmt nicht an dir...',
	'profile.festivals': 'Festivals:',
	'profile.groups': 'Gruppen:',
	'profile.groupsEmptyOther': 'Dieser Benutzer ist in keiner Gruppe.',
	'profile.visiting.none': 'Zu nichts angemeldet.',
	'profile.visiting.intro': 'Angemeldet bei:',
	'profile.visiting.onlyFriends': 'Wo jemand zugesagt hat, sehen nur Freunde.',
	'profile.forename': 'Vorname:',
	'profile.lastname': 'Nachname:',
	'profile.notProvided': 'Nicht hinterlegt',

	// Profil: Formular
	'profile.form.nickname': 'Dein Nickname:',
	'profile.form.forename': 'Dein Vorname:',
	'profile.form.forenamePlaceholder': 'Vorname',
	'profile.form.lastname': 'Dein Nachname:',
	'profile.form.lastnamePlaceholder': 'Nachname',
	'profile.form.email': 'Deine Email:',
	'profile.form.emailPlaceholder': 'Email',

	// Profil: Bild
	'profile.avatar.onlyOwn': 'Leider kannst du nur dein eigenes Profil ändern.',
	'profile.avatar.tooLarge': 'Bild zu groß.',
	'profile.avatar.uploaded': 'Bild erfolgreich hochgeladen und gespeichert.',
	'profile.avatar.failed': 'Bildupload gescheitert.',
	'profile.avatar.error.malformed': 'Das ist kein lesbares Bild.',
	'profile.avatar.error.empty': 'Das Bild ist leer.',
	'profile.avatar.error.type': 'Bildtyp {mime} wird nicht unterstützt. Erlaubt sind PNG und JPG.',
	'profile.avatar.error.size': 'Das Bild ist zu groß (höchstens 1 MB).',
	'profile.avatar.upload': 'Bild hochladen',

	// Freundschaften
	'friend.add': 'Anfreunden',
	'friend.remove': 'Freund entfernen',
	'friend.requestSent': 'Freundschaftsanfrage wurde geschickt.',
	'friend.accepted': 'Ihr seid jetzt befreundet – die Anfrage lag schon bei dir.',
	'friend.alreadyRequested': 'Du hast schon angefragt. Jetzt ist die andere Seite dran.',
	'friend.alreadyFriends': 'Ihr seid schon befreundet.',
	'friend.self': 'Mit dir selbst bist du schon befreundet.',
	'friend.removed': 'Freundschaft gekündigt.',
	'updates.heading': 'Updates',
	'updates.received': 'Eingegangene Freundschaftsanfragen',
	'updates.sent': 'Ausstehende Freundschaftsanfragen',
	'updates.none': 'Keine Anfragen',
	'updates.accept': 'Annehmen',
	'updates.decline': 'Ablehnen',
	'updates.withdraw': 'Zurückziehen',

	// Dialoge
	'dialog.yes': 'Ja',
	'dialog.no': 'Nope',
	'dialog.ok': 'Okay',

	// Profilbild
	'profile.avatar.alt': 'Profilbild',

	// Kommentare
	'comment.label': 'Kommentar:',
	'comment.submit': 'Absenden',
	'comment.deleteConfirm': 'Kommentar löschen. Bist du dir sicher?',
	'comment.empty': 'Noch keine Kommentare. Schreib den ersten!',
	'comment.written': 'Geschrieben:',
	'comment.updated': 'Aktualisiert:',

	// Einstellungen
	'settings.heading': 'Einstellungen',
	'settings.password.section': 'Passwort',
	'settings.password.currentLabel': 'Aktuelles Passwort:',
	'settings.password.currentPlaceholder': 'Aktuelles Passwort',
	'settings.password.newLabel': 'Neues Passwort:',
	'settings.password.newPlaceholder': 'Neues Passwort',
	'settings.password.repeatLabel': 'Neues Passwort wiederholen:',
	'settings.password.repeatPlaceholder': 'Neues Passwort wiederholen',
	'settings.account.delete': 'Konto löschen',
	'settings.account.explanation':
		'Beim Löschen des Kontos werden alle zugehörigen Daten entfernt: Profil und Profilbild, die von dir angelegten Festivals samt Zu- und Absagen deiner Gäste, deine Gruppen, deine Kommentare sowie Freundschaften und offene Anfragen. Was du in fremden Festivals zugesagt hast, verschwindet ebenfalls. Der Vorgang lässt sich nicht rückgängig machen.',
	'settings.account.passwordLabel': 'Zur Bestätigung dein Passwort:',
	'settings.account.confirm':
		'Konto endgültig löschen? Damit verschwinden auch deine Festivals samt Zusagen, deine Gruppen, Kommentare und Freundschaften. Das lässt sich nicht rückgängig machen.',
	'settings.account.confirmYes': 'Endgültig löschen',

	// Adressbestätigung (Mail und Seite /verify-email)
	'mail.verify.subject': 'Bitte bestätige deine E-Mail-Adresse',
	'mail.verify.body':
		'Hallo {nickname},\n\nbitte bestätige deine E-Mail-Adresse für die Festival-App mit diesem Link:\n\n{link}\n\nDer Link ist {hours} Stunden gültig. Erst mit einer bestätigten Adresse kannst du ein vergessenes Passwort zurücksetzen.\n\nWenn du das nicht angefordert hast, kannst du diese Mail einfach ignorieren.',
	'profile.email.verified': 'Bestätigt.',
	'profile.email.unverified':
		'Noch nicht bestätigt. Ohne Bestätigung kannst du ein vergessenes Passwort nicht zurücksetzen.',
	'profile.email.sendLink': 'Bestätigungslink schicken',
	'profile.updatedVerificationSent': 'Profil aktualisiert. Wir haben dir einen Bestätigungslink an {email} geschickt.',
	'verifyEmail.heading': 'E-Mail-Adresse bestätigen',
	'verifyEmail.success': 'Danke! Deine E-Mail-Adresse ist bestätigt.',
	'verifyEmail.invalid':
		'Dieser Link ist ungültig, schon benutzt oder abgelaufen. In deinem Profil kannst du einen neuen anfordern.',
	'verifyEmail.sent': 'Wir haben dir einen Bestätigungslink an {email} geschickt. Er ist {hours} Stunden gültig.',
	'verifyEmail.noEmail': 'In deinem Profil ist keine E-Mail-Adresse hinterlegt.',
	'verifyEmail.rateLimited':
		'Du hast gerade schon mehrere Links angefordert. Bitte versuch es in einer Stunde noch einmal.',
	'verifyEmail.failed': 'Der Link konnte gerade nicht verschickt werden. Bitte versuch es später noch einmal.',
	'verifyEmail.toStart': 'Zur Startseite',

	// Passwort vergessen / zurücksetzen
	'mail.reset.subject': 'Dein Link zum Zurücksetzen des Passworts',
	'mail.reset.body':
		'Hallo {nickname},\n\njemand – hoffentlich du – möchte das Passwort deines Kontos in der Festival-App zurücksetzen. Mit diesem Link legst du ein neues fest:\n\n{link}\n\nDer Link ist eine Stunde gültig und funktioniert nur einmal. Wenn du das nicht angefordert hast, ignoriere diese Mail einfach – dein Passwort bleibt, wie es ist.',
	'login.forgotPassword': 'Passwort vergessen?',
	'forgotPassword.heading': 'Passwort vergessen',
	'forgotPassword.explanation':
		'Gib deinen Nickname oder deine E-Mail-Adresse ein. Ist in deinem Profil eine bestätigte E-Mail-Adresse hinterlegt, schicken wir dir einen Link, mit dem du ein neues Passwort festlegst.',
	'forgotPassword.identifier': 'Nickname oder E-Mail-Adresse',
	'forgotPassword.submit': 'Link anfordern',
	'forgotPassword.sent':
		'Wenn es dazu ein Konto mit bestätigter E-Mail-Adresse gibt, ist jetzt ein Link unterwegs. Er ist eine Stunde gültig – schau auch im Spam-Ordner nach.',
	'forgotPassword.rateLimited': 'Zu viele Anfragen. Bitte versuch es später noch einmal.',
	'resetPassword.heading': 'Neues Passwort festlegen',
	'resetPassword.newLabel': 'Neues Passwort:',
	'resetPassword.repeatLabel': 'Neues Passwort wiederholen:',
	'resetPassword.submit': 'Passwort speichern',
	'resetPassword.invalid': 'Dieser Link ist ungültig, schon benutzt oder abgelaufen.',
	'resetPassword.requestNew': 'Neuen Link anfordern',
	'resetPassword.success':
		'Dein Passwort ist geändert. Du wurdest überall abgemeldet und kannst dich jetzt mit dem neuen Passwort anmelden.',
	'resetPassword.toLogin': 'Zur Anmeldung'
} as const;
