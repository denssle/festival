import { type PageServerLoad } from './$types';
import { PollService } from '$lib/services/poll.service';

export const load: PageServerLoad = async ({ locals }) => {
	const user = locals.currentUser ?? null;
	// Ohne Anmeldung kommt hier niemand an (hooks.server.ts); die Prüfung schützt nur vor einem
	// Umbau dort.
	return { polls: user ? await PollService.getPollsByOwner(user.id) : [] };
};
