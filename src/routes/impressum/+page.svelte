<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';

	// Die E-Mail-Adresse steht bewusst nicht als zusammenhängende Zeichenkette im
	// Markup, damit sie nicht direkt aus dem ausgelieferten HTML abgegriffen werden
	// kann. Sie wird erst im Browser zusammengesetzt; ohne JavaScript bleibt die
	// umschriebene Form stehen, die für Menschen und Screenreader lesbar ist.
	// Bewusst `onMount` statt `$derived`: Letzteres würde beim SSR mitlaufen und die
	// fertige Adresse doch wieder ins ausgelieferte HTML schreiben.
	const mailUser: string = 'dominik.hellweg';
	const mailHost: string = 'protonmail.com';

	let mailAddress: string | undefined = $state(undefined);

	onMount(() => {
		mailAddress = `${mailUser}@${mailHost}`;
	});
</script>

<article>
	<h2 data-testid="imprint-heading">Impressum</h2>

	<!-- Bewusst ohne Postanschrift: Festival ist ein privates Testprojekt ohne
	     Gewinnabsicht und ohne Kundschaft, also kein geschäftsmäßiger Dienst nach
	     § 5 DDG. Bekommt es echte Nutzerinnen und Nutzer, gehört eine ladungsfähige
	     Anschrift wieder hierher – dann über eine c/o-Adresse, nicht die Wohnung. -->
	<section>
		<h3>Wer dahintersteckt</h3>
		<address>
			Dominik Hellweg<br />
			E-Mail:
			{#if mailAddress}
				<a href="mailto:{mailAddress}">{mailAddress}</a>
			{:else}
				<span>{mailUser} (at) {mailHost}</span>
			{/if}
		</address>
	</section>

	<section>
		<h3>Was das hier ist</h3>
		<p>
			Festival ist ein privates Bastelprojekt: entstanden aus Spaß an der Sache, betrieben ohne Gewinnabsicht, ohne
			Werbung und ohne Kundschaft. Im Moment ist es vor allem eine Testumgebung – es kann also hier und da knirschen,
			und manches sieht morgen schon anders aus als heute.
		</p>
		<p>
			Wer trotzdem neugierig geworden ist, mitplanen möchte, einen Fehler gefunden oder eine Idee hat: Schreib mir
			einfach eine E-Mail an die Adresse oben. Ich freue mich über jede Nachricht.
		</p>
	</section>

	<section>
		<h3>Haftung für Inhalte</h3>
		<p>
			Die Inhalte dieser Seiten wurden mit größter Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und
			Aktualität der Inhalte kann ich jedoch keine Gewähr übernehmen. Als Diensteanbieter bin ich gemäß § 7 Abs. 1 DDG
			für eigene Inhalte auf diesen Seiten nach den allgemeinen Gesetzen verantwortlich. Nach §§ 8 bis 10 DDG bin ich
			als Diensteanbieter jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde Informationen zu überwachen
			oder nach Umständen zu forschen, die auf eine rechtswidrige Tätigkeit hinweisen. Bei Bekanntwerden entsprechender
			Rechtsverletzungen entferne ich diese Inhalte umgehend.
		</p>
	</section>

	<section>
		<h3>Nutzerinhalte</h3>
		<p>
			Festivals, Kommentare, Gruppen- und Profilangaben stammen von den angemeldeten Nutzerinnen und Nutzern. Für diese
			fremden Inhalte bin ich als Betreiber erst ab Kenntnis einer konkreten Rechtsverletzung verantwortlich. Hinweise
			auf rechtswidrige Inhalte nehme ich über die oben genannte E-Mail-Adresse entgegen.
		</p>
	</section>

	<section>
		<p>
			Informationen zur Verarbeitung personenbezogener Daten finden sich in der
			<a href={resolve('/datenschutz')}>Datenschutzerklärung</a>.
		</p>
	</section>
</article>
